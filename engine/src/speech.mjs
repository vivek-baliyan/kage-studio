// Speech check: did the voice say the script? (engine-upgrade Phase 1a, after Explainroo's missedWords / soundsClose.)
//   transcribe(wav, lang)            whisper-cli (ggml-small) word by word -> [{ text, start, end }] in seconds
//   missedWords(script, heard, opts) aligns script words ({ text, start, end, line } from timings.json) against heard
//                                    words within +-1.5 s; returns { missed, close, lines } (see below)
//   norm(word, lexicon)              the form both sides are compared in: lower case, no punctuation, numbers as
//                                    words, Devanagari romanised, then folded so spelling variants meet
//   soundsClose(a, b)                edit distance <= 1 for short words, <= 25 % for long ones
// Pure functions except transcribe. Whisper small is imperfect on Hindi, so a word counts as missed only when no close
// word is heard in its window, and only a line with 40 % or more missed is a hard failure.
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir, homedir } from 'node:os';

export const WHISPER_MODEL = join(homedir(), 'models', 'whisper', 'ggml-small.bin');
export const WINDOW = 1.5, LINE_FAIL = 0.4;

// ---- normalising --------------------------------------------------------------------------------------------------
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['', '', ...'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')];
export function numberWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numberWords(n % 100) : '');
  if (n < 1e6) return numberWords(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + numberWords(n % 1000) : '');
  return String(n);
}

// Devanagari to plain Latin, one table. Consonants carry an inherent 'a' unless a matra or virama follows.
const CONS = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh',
  स: 's', ह: 'h', ळ: 'l', 'क\u093C': 'q', 'ख\u093C': 'kh', 'ग\u093C': 'g', 'ज\u093C': 'z', 'ड\u093C': 'r', 'ढ\u093C': 'rh', 'फ\u093C': 'f', 'य\u093C': 'y' };
const VOW = { अ: 'a', आ: 'aa', इ: 'i', ई: 'ii', उ: 'u', ऊ: 'uu', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o' };
const MATRA = { 'ा': 'aa', 'ि': 'i', 'ी': 'ii', 'ु': 'u', 'ू': 'uu', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o' };
const NUKTA = '़', VIRAMA = '्';
export function romanise(s) {
  let out = '';
  const cs = [...s.normalize('NFD')];
  for (let i = 0; i < cs.length; i++) {
    let c = cs[i];
    if (cs[i + 1] === NUKTA) { c += NUKTA; i++; }
    if (CONS[c] !== undefined) {
      out += CONS[c];
      const nx = cs[i + 1];
      if (nx === VIRAMA) i++;
      else if (MATRA[nx] !== undefined) { out += MATRA[nx]; i++; }
      else out += 'a';
    } else if (VOW[c] !== undefined) out += VOW[c];
    else if (MATRA[c] !== undefined) out += MATRA[c];
    else if (c === 'ं' || c === 'ँ') out += 'n';
    else if (c === 'ः') out += 'h';
    else if (/[०-९]/.test(c)) out += String(c.charCodeAt(0) - 0x966);
    else out += c;
  }
  return out;
}

// Folds spelling variants of the same sound together (krishna / krsna / kRishn, shiv / shiva, dhanush / dhanus).
// It is lossy on purpose: both sides are folded the same way, and the +-1.5 s window keeps unrelated words apart.
const fold = w => w.replace(/aa/g, 'a').replace(/ii|ee/g, 'i').replace(/uu|oo/g, 'u').replace(/w/g, 'v').replace(/sh|ss/g, 's')
  .replace(/ph/g, 'f').replace(/([bcdgjkpt])h/g, '$1').replace(/ri/g, 'r').replace(/(.)\1+/g, '$1').replace(/(..)a$/, '$1')
  // Hindi drops the inherent a between consonants (परशुराम is said parshuram): drop it on both sides
  .replace(/([^aeiou])a(?=[^aeiou])/g, '$1');

// One written word -> the list of comparable tokens it is spoken as ("21" -> ["twenty", "one"]).
export function norm(word, lexicon = {}) {
  let w = lexicon[word] ?? word;
  w = romanise(w).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
  w = w.replace(/(\d+)%/g, '$1 percent').replace(/(\d),(\d{3})/g, '$1$2');
  w = w.replace(/\d+/g, d => ` ${numberWords(Number(d))} `);
  return w.split(/[^a-z0-9']+/).map(t => t.replace(/'/g, '')).filter(Boolean).map(fold);
}

// Splits multi-word lexicon keys out of a line of text ("शिव धनुष" -> "शिव-धनुष") before words are split.
export function applyLexicon(text, lexicon = {}) {
  for (const [k, v] of Object.entries(lexicon).sort((a, b) => b[0].length - a[0].length)) text = text.split(k).join(v);
  return text;
}

export function editDistance(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return d[b.length];
}
export const soundsClose = (a, b) => a === b || editDistance(a, b) <= (Math.max(a.length, b.length) <= 5 ? 1 : Math.floor(Math.max(a.length, b.length) * 0.25));

// ---- alignment ----------------------------------------------------------------------------------------------------
// script: [{ text, start, end, line }] (timings.json). heard: [{ text, start, end }] on the same clock.
// Each script word is matched, in order, to the first unused heard word in [start - window, end + window] with the
// same normalised form, else to a close one ("check this"), else it is missed. A heard token is used once.
// Returns { missed: [{ text, t, line, nearest }], close: [{ text, heard, t, line }], lines: [{ line, words, missed, rate, fail }] }.
export function missedWords(script, heard, { lexicon = {}, window = WINDOW, lineFail = LINE_FAIL } = {}) {
  const H = heard.flatMap(h => norm(h.text, lexicon).map(n => ({ n, raw: h.text, t: h.start, end: h.end ?? h.start, used: false })));
  const missed = [], close = [], perLine = new Map();
  for (const w of script) {
    const toks = norm(w.text, lexicon);
    if (!toks.length) continue;
    const L = perLine.get(w.line) ?? { line: w.line, words: 0, missed: 0 }; perLine.set(w.line, L); L.words++;
    const inWin = H.filter(h => !h.used && h.end >= w.start - window && h.t <= w.end + window);
    let ok = true, isClose = false, heardAs = [];
    for (const tok of toks) {
      const exact = inWin.find(h => !h.used && h.n === tok);
      const near = exact ?? inWin.find(h => !h.used && soundsClose(h.n, tok));
      // a compound heard as one word ("shivdhanus" for "shiv dhanus") or a word heard in two pieces
      const joined = !near && inWin.find(h => !h.used && (h.n.includes(tok) || (tok.length > 3 && tok.includes(h.n) && h.n.length > 2)));
      const m = near ?? joined;
      if (!m) { ok = false; break; }
      if (!exact) { isClose = true; heardAs.push(m.raw.trim()); }
      if (!joined || joined.n.length <= tok.length) m.used = true;
    }
    if (!ok) {
      L.missed++;
      const nearest = H.reduce((b, h) => (!b || Math.abs(h.t - w.start) < Math.abs(b.t - w.start) ? h : b), null);
      missed.push({ text: w.text, t: w.start, line: w.line, nearest: nearest?.raw.trim() ?? null });
    } else if (isClose) close.push({ text: w.text, heard: heardAs.join(' '), t: w.start, line: w.line });
  }
  const lines = [...perLine.values()].map(l => ({ ...l, rate: l.missed / l.words, fail: l.words >= 2 && l.missed / l.words >= lineFail }));
  return { missed, close, lines };
}

// ---- whisper ------------------------------------------------------------------------------------------------------
export function whisperAvailable() {
  return !spawnSync('whisper-cli', ['--help']).error && existsSync(WHISPER_MODEL);
}

// Word-by-word transcript of a wav (any rate; converted to 16 kHz mono). offset is added to every time (the video's
// intro, so the words line up with timings.json).
export function transcribe(wav, lang = 'en', { offset = 0, model = WHISPER_MODEL } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'kage-speech-'));
  try {
    const w16 = join(dir, 'v16.wav');
    let r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-ar', '16000', '-ac', '1', w16], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`ffmpeg failed on ${wav}: ${r.stderr}`);
    r = spawnSync('whisper-cli', ['-m', model, '-l', lang, '-oj', '-ml', '1', '-sow', '-np', '-of', join(dir, 'w'), '-f', w16], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (r.error) throw new Error('whisper-cli not found — brew install whisper-cpp');
    if (r.status !== 0) throw new Error(`whisper-cli failed: ${r.stderr.slice(-400)}`);
    return parseWhisper(readFileSync(join(dir, 'w.json'), 'utf8'), offset);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const ms = x => Math.round(x * 1000) / 1000;
export function parseWhisper(json, offset = 0) {
  return JSON.parse(json).transcription
    .map(s => ({ text: s.text.trim(), start: ms(s.offsets.from / 1000 + offset), end: ms(s.offsets.to / 1000 + offset) }))
    .filter(w => w.text && !/^\[.*\]$/.test(w.text));
}
