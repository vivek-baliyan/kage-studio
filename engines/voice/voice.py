#!/usr/bin/env python3
"""Voice engine: approved script -> narration (out/voice.wav) + word times (timings.json). Spec: docs/superpowers/specs/2026-12-09-voice-engine-design.md
Run with PY=~/.venvs/kage-voice/bin/python (torch, torchaudio, numpy, soundfile).
  ~/.venvs/kokoro/bin/python engines/voice/voice.py preview <dir>  # free: local Kokoro reads the unapproved script -> out/voice/preview.wav
  $PY engines/voice/voice.py take  <dir> <id> [--lines a-b] [--go]  # ElevenLabs call (credits!): prints the characters, calls only with --go
  $PY engines/voice/voice.py align <dir> <id>                        # local forced alignment -> takes/<id>.words.json
  $PY engines/voice/voice.py build <dir> "<id>:1-10 [<id2>:2-3 ...]" # cut, trim, beat, tempo, loudness -> out/voice.wav, timings.json, voice.md
  $PY engines/voice/voice.py check <dir>
  $PY engines/voice/voice.py selftest
"""
import io, json, os, re, subprocess, sys, urllib.request, base64
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
SR = 44100

def profile(d):
    v = json.loads((ROOT / 'assets/voices/voices.json').read_text())[d.parent.name]
    v['lex'] = json.loads((ROOT / 'assets/voices' / v.get('lexicon', 'lexicon-en.json')).read_text())
    return v

TAG = re.compile(r'\s*\[[^\]]*\]\s*')  # [curious] etc.: delivery tags for ElevenLabs, never spoken words

def script_lines(d, gate=True, tags=False):  # same table read as engines/motion/check.mjs scriptLines
    md = (d / 'script.md').read_text()
    if gate and not re.search(r'Status:\s*APPROVED', md): sys.exit('script.md is not APPROVED: the owner approves the script before voice')
    L = {int(m[1]): m[2].strip() for m in re.finditer(r'^\|\s*(\d+)\s*\|([^|]*)\|', md, re.M)}
    return L if tags else {n: TAG.sub(' ', s).strip() for n, s in L.items()}

def header(d, key):  # "Verdict line: 9" in script.md: the script is the one file that says what is spoken and how
    return re.findall(rf'^{key}:\s*(.+)$', (d / 'script.md').read_text(), re.M)

def voice_line(d, v, n, line):
    s = line
    for a, b in v['lex'].items(): s = re.sub(rf'\b{re.escape(a)}\b', b, s)
    return s

def verdict(d, L):
    b = header(d, 'Verdict line')
    return int(b[0]) if b else max(L) - 1

def env():
    for l in (ROOT / '.env').read_text().splitlines():
        if '=' in l and not l.lstrip().startswith('#'): k, x = l.split('=', 1); os.environ.setdefault(k.strip(), x.strip().strip('"\''))

def preview_text(d, v, L):
    return '\n'.join(voice_line(d, v, n, L[n]) for n in sorted(L))

def take(d, tid, lines=None, go=False):
    v, L, LT = profile(d), script_lines(d), script_lines(d, tags=True)
    p = d / 'out/voice/preview.txt'
    if not p.exists() or p.read_text() != preview_text(d, v, L):
        sys.exit('the free preview does not match this script: run `preview` and let the owner hear it before any credits')
    a, b = (map(int, lines.split('-')) if lines else (min(L), max(L)))
    ctx = [n for n in L if a - 1 <= n <= b + 1] if lines else [n for n in L if a <= n <= b]  # a redo reads its neighbours too
    text = ' '.join(voice_line(d, v, n, L[n]) for n in ctx)  # the words, for alignment
    full = (v['tag'] + ' ' if v.get('tag') else '') + ' '.join(voice_line(d, v, n, LT[n]) for n in ctx)  # with the script's [tags]
    print(f'{tid}: {len(full)} characters, model {v["model"]}, lines {ctx[0]}-{ctx[-1]}' + ('' if go else ' (dry run: add --go to spend them)'))
    if not go: return
    env(); vid = os.environ[v['voice_id_env']]
    if v['model'].startswith('eleven_v4'):  # v4 is served by the Text to Dialogue API (elevenlabs.io/docs/models, read 2026-12-13)
        url, body = 'https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128', {'inputs': [{'text': full, 'voice_id': vid}], 'model_id': v['model'], 'settings': v['settings']}
    else:
        url, body = f'https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=mp3_44100_128', {'text': full, 'model_id': v['model'], 'voice_settings': v['settings']}
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY'], 'content-type': 'application/json'})
    import ssl  # python.org Python ships no CA certificates; macOS has them here
    ctx_ssl = ssl.create_default_context(cafile='/etc/ssl/cert.pem') if Path('/etc/ssl/cert.pem').exists() else None
    o = d / 'out/voice/takes'; o.mkdir(parents=True, exist_ok=True)
    (o / f'{tid}.mp3').write_bytes(urllib.request.urlopen(req, context=ctx_ssl).read())
    (o / f'{tid}.json').write_text(json.dumps({'id': tid, 'model': v['model'], 'settings': v['settings'], 'tag': v.get('tag'), 'lines': ctx, 'text': text, 'sent': full}, indent=1))
    print('saved', o / f'{tid}.mp3')

def preview(d):  # free local read (Kokoro, ~/models/kokoro) so the owner hears the script before approving it; not the channel's voice
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    v, L = profile(d), script_lines(d, gate=False); vl = verdict(d, L)
    voice = v.get('preview_voice', 'am_michael'); lang = {'a': 'en-us', 'b': 'en-gb', 'h': 'hi'}[voice[0]]
    m = Path.home() / 'models/kokoro'; k = Kokoro(str(m / 'kokoro-v1.0.onnx'), str(m / 'voices-v1.0.bin'))
    out, sr = [], 24000
    for n in sorted(L):
        a, sr = k.create(voice_line(d, v, n, L[n]), voice=voice, speed=1.0, lang=lang)
        out += [np.zeros(int(sr * (0.6 if n == vl else 0.15))), a]
    o = d / 'out/voice'; o.mkdir(parents=True, exist_ok=True)
    sf.write(o / 'preview.wav', np.concatenate(out), sr); (o / 'preview.txt').write_text(preview_text(d, v, L))
    print('saved', o / 'preview.wav', f'({sum(map(len, out)) / sr:.1f} s, voice {voice})')

# ---- alignment: torchaudio wav2vec2 CTC, one entry per voice-text word ----
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def say(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if 2010 <= n < 2100: return 'twenty ' + say(n % 100)  # years: 2027 -> twenty twenty seven
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + say(n % 100))
    return say(n // 1000) + ' thousand' + ('' if n % 1000 == 0 else ' ' + say(n % 1000))

def spoken(w):  # a word -> the letter groups the model hears
    core = re.sub(r"[^A-Za-z0-9'\-]", '', w)
    if core.isdigit(): return say(int(core)).upper().split()
    return [c for p in core.split('-') if p for c in (list(p) if p.isupper() and 1 < len(p) <= 5 else [p.upper()])]

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'wav', '-'], capture_output=True, check=True).stdout
    import soundfile as sf
    return sf.read(io.BytesIO(raw))[0]

def align_words(path, text):
    import torch, torchaudio
    words = text.split(); y = decode(path)
    y16 = torchaudio.functional.resample(torch.tensor(y, dtype=torch.float32), SR, 16000)[None]
    B = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H; model = B.get_model(); ix = {c: i for i, c in enumerate(B.get_labels())}
    with torch.inference_mode(): em = torch.log_softmax(model(y16)[0], -1)
    toks, owner = [], []
    for k, w in enumerate(words):
        for p, piece in enumerate(spoken(w)):
            if toks: toks.append(ix['|']); owner.append(-1)
            for c in piece:
                if c in ix: toks.append(ix[c]); owner.append(k)
    ali = torchaudio.functional.forced_align(em, torch.tensor([toks]), blank=0)[0][0].tolist()
    sec = y16.shape[1] / 16000 / em.shape[1]; out = [{'w': w, 's': None, 'e': None} for w in words]; t = 0
    for f, a in enumerate(ali):
        if a == 0: continue
        while toks[t] != a: t += 1
        k = owner[t]
        if k >= 0:
            if out[k]['s'] is None: out[k]['s'] = round(f * sec, 3)
            out[k]['e'] = round((f + 1) * sec, 3)
        if f + 1 < len(ali) and ali[f + 1] != a: t += 1
    return out

def align(d, tid):
    o = d / 'out/voice/takes'; meta = json.loads((o / f'{tid}.json').read_text()); L = script_lines(d)
    ws = align_words(o / f'{tid}.mp3', meta['text'])
    script = [(n, w) for n in meta['lines'] for w in L[n].split()]
    assert len(script) == len(ws), 'voice text and script differ in word count'
    for x, (n, w) in zip(ws, script): x['w'], x['line'] = w, n
    (o / f'{tid}.words.json').write_text(json.dumps(ws))
    print(tid, len(ws), 'words aligned,', sum(x['s'] is None for x in ws), 'missing')

# ---- build: cut the chosen lines, trim gaps, beat before the verdict, tempo, loudness ----
def cut(seq, maxgap, beat_at, beat):
    """seq: [(audio, word)] in spoken order. Each gap is kept up to maxgap (beat before index beat_at);
    a gap between two sources is silence. Returns (audio, word times in the output)."""
    import numpy as np
    F = int(0.008 * SR); fade = lambda s: s * np.r_[np.linspace(0, 1, F), np.ones(len(s) - 2 * F), np.linspace(1, 0, F)] if len(s) > 2 * F else s
    out, t, tim = [], 0.0, []
    for i, (y, w) in enumerate(seq):
        same_p = i and seq[i - 1][0] is y; same_n = i + 1 < len(seq) and seq[i + 1][0] is y
        pg = w['s'] - seq[i - 1][1]['e'] if same_p else 0.3   # natural gap before / after inside one source
        ng = seq[i + 1][1]['s'] - w['e'] if same_n else 0.3
        wp = (beat if i == beat_at else maxgap) / 2; wn = (beat if i + 1 == beat_at else maxgap) / 2
        s0, s1 = max(0.0, w['s'] - min(wp, max(pg / 2, 0))), min(len(y) / SR, w['e'] + min(wn, max(ng / 2, 0)))  # never before the take's start (a negative index reads from its end)
        if i and (i == beat_at or not same_p):
            p = max(0, wp - max(pg / 2, 0)); out.append(np.zeros(int(p * SR))); t += p
        seg = fade(y[int(s0 * SR):int(s1 * SR)]); out.append(seg)
        tim.append({'w': w['w'], 'line': w['line'], 's': t + w['s'] - s0, 'e': t + w['e'] - s0}); t += len(seg) / SR
        if i + 1 < len(seq) and (i + 1 == beat_at or not same_n):
            p = max(0, wn - max(ng / 2, 0)); out.append(np.zeros(int(p * SR))); t += p
    return np.concatenate(out), tim

def lufs(path):
    # measured as it is played: a mono file plays on both stereo channels (+3 dB); measuring it as one channel made Shorts 3 dB loud (idempotency-payouts render, 2026-12-15)
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true:dualmono=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])

def shot_keys(d, lines):
    """Per-shot words in the format render/sound read, split the motion engine's way; None if motion.json is for another script."""
    if not (d / 'motion.json').exists(): return None, 'no motion.json yet'
    js = """import fs from 'node:fs'; import path from 'node:path'; import { scriptLines } from './engines/motion/check.mjs'; import { shotWords } from './engines/motion/words.mjs';
const d = process.argv[1], plan = JSON.parse(fs.readFileSync(path.join(d, 'motion.json'), 'utf8'));
const r = shotWords(plan, scriptLines(fs.readFileSync(path.join(d, 'script.md'), 'utf8')), fs.readFileSync(path.join(d, 'shots.md'), 'utf8'), path.join(d, 'out/stills'));
console.log(JSON.stringify(plan.shots.map(s => ({ shot: s.shot, line: [].concat(s.line)[0], n: r[s.shot].words.length, hold: s.hold ?? 1, on: s.steps.map(x => x.on.split(' ')[0]) }))));"""
    try: plan = json.loads(subprocess.run(['node', '--input-type=module', '-e', js, str(d)], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    except subprocess.CalledProcessError as e: return None, 'motion split failed: ' + e.stderr.strip().splitlines()[-1]
    n = lambda w: re.sub(r'[^a-z0-9]', '', w.lower()); pos = {l['n']: 0 for l in lines}; byl = {l['n']: l['words'] for l in lines}; shots = []
    for s in plan:
        ws = byl[s['line']][pos[s['line']]:pos[s['line']] + s['n']]; pos[s['line']] += s['n']
        miss = [o for o in s['on'] if n(o) not in map(n, (w['w'] for w in ws))]
        if miss: return None, f'motion.json is for another script (shot {s["shot"]} fires on {miss}, not in its words): redo /motion, then build again'
        shots.append((s, ws))
    out, end = {}, lines[-1]['words'][-1]['e']
    starts = [0.0] + [(shots[k - 1][1][-1]['e'] + shots[k][1][0]['s']) / 2 for k in range(1, len(shots))]
    for k, (s, ws) in enumerate(shots):
        a = starts[k]; b = starts[k + 1] if k + 1 < len(shots) else end + s['hold']
        out[str(s['shot'])] = {'words': [{'w': w['w'], 't': round(w['s'] - a, 3)} for w in ws], 'len': round(b - a, 3), 'start': round(a, 3)}
    return out, None

def build(d, spec):
    v, L = profile(d), script_lines(d); o = d / 'out/voice/takes'; e = v['edit']; src = {}
    for part in spec.split():  # "id:1-10" or "id:1,8"
        tid, rng = part.split(':')
        for r in rng.split(','):
            a, b = (list(map(int, r.split('-'))) * 2)[:2]
            for n in range(a, b + 1): src[n] = tid
    assert sorted(src) == sorted(L), f'every line needs one take: have {sorted(src)}, script has {sorted(L)}'
    cache, seq = {}, []
    for n in sorted(L):
        tid = src[n]
        if tid not in cache: cache[tid] = (decode(o / f'{tid}.mp3'), json.loads((o / f'{tid}.words.json').read_text()))
        y, ws = cache[tid]; seq += [(y, w) for w in ws if w['line'] == n]
    vl = verdict(d, L); beat_at = next(i for i, (_, w) in enumerate(seq) if w['line'] == vl)
    z, tim = cut(seq, e['maxgap'], beat_at, e['beat'])
    import soundfile as sf
    (d / 'out').mkdir(exist_ok=True); tmp = d / 'out/voice.tmp.wav'; sf.write(tmp, z, SR)
    # gain to the target, then a peak limiter 0.5 dB under the true-peak cap; a second gain pass corrects what the limiter took
    sped = d / 'out/voice.sped.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(tmp), '-af', f"atempo={e['tempo']}", '-ar', '48000', str(sped)], check=True)
    lim = 10 ** ((e['true_peak'] - 0.5) / 20); g = 0.0
    for _ in range(3):
        g += e['lufs'] - lufs(sped if _ == 0 else d / 'out/voice.wav')[0]
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(sped), '-af', f'volume={g:.2f}dB,alimiter=limit={lim:.4f}:level=false:attack=1:release=50', str(d / 'out/voice.wav')], check=True)
        if abs(lufs(d / 'out/voice.wav')[0] - e['lufs']) < 0.2: break
    sped.unlink()
    tmp.unlink()
    for w in tim: w['s'], w['e'] = round(w['s'] / e['tempo'], 3), round(w['e'] / e['tempo'], 3)
    lines = [{'n': n, 's': ws[0]['s'], 'e': ws[-1]['e'], 'words': [{k: w[k] for k in ('w', 's', 'e')} for w in ws]} for n in sorted(L) for ws in [[w for w in tim if w['line'] == n]]]
    I, tp = lufs(d / 'out/voice.wav'); dur = len(z) / SR / e['tempo']; wpm = round(len(tim) / (tim[-1]['e'] - tim[0]['s']) * 60)
    T = {'voice': {'file': 'out/voice.wav', 'dur': round(dur, 3), 'lufs': I, 'true_peak': tp, 'wpm': wpm, 'takes': spec, 'beat_before': vl}, 'lines': lines}
    shots, why = shot_keys(d, lines)
    if shots: T.update(shots)
    (d / 'timings.json').write_text(json.dumps(T, indent=1))
    fails = check(d)
    (d / 'voice.md').write_text(f"""# Voice: {d.name}

Voice {v['voice_name']}, `{v['model']}`, settings {json.dumps(v['settings'])}, tag `{v.get('tag')}`. Takes: `{spec}` (in `out/voice/takes/`).
Edit: gaps ≤{e['maxgap']} s, {e['beat']} s beat before line {vl} (verdict), x{e['tempo']}, loudness {e['lufs']} LUFS.

| | value |
|---|---|
| length | {dur:.1f} s |
| pace | {wpm} wpm |
| loudness | {I} LUFS, true peak {tp} dBTP |
| per-shot timings | {'written for ' + str(len(shots)) + ' shots' if shots else 'not written: ' + why} |
| check | {'pass' if not fails else 'FAIL: ' + '; '.join(fails)} |

Files: `out/voice.wav`, `timings.json`. Hear it before approving.

Status: AWAITING APPROVAL
""")
    print(f'out/voice.wav {dur:.1f} s, {wpm} wpm, {I} LUFS, TP {tp}; shot keys: {len(shots) if shots else why}'); [print('FAIL', f) for f in fails]

def rules(T, script, e, vl):
    f, ws = [], [w for l in T['lines'] for w in l['words']]
    n = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())
    if [n(w['w']) for w in ws] != [n(w) for w in script]: f.append('words differ from the script (missing, extra or out of order)')
    if any(w['s'] is None or w['e'] is None or w['e'] < w['s'] for w in ws): f.append('a word is not aligned')
    if any(ws[i + 1]['s'] < ws[i]['s'] for i in range(len(ws) - 1)): f.append('word times go backwards')
    first_v = next((i for i, l in enumerate(T['lines']) if l['n'] == vl), None)
    bi = sum(len(l['words']) for l in T['lines'][:first_v]) if first_v is not None else -1
    for i in range(len(ws) - 1):
        g = ws[i + 1]['s'] - ws[i]['e']
        if g > e['maxgap'] + 0.03 + 0.05 * (i + 1 == bi) + (e['beat'] / e['tempo'] if i + 1 == bi else 0): f.append(f'gap {g:.2f} s after "{ws[i]["w"]}"')
    wpm = T['voice']['wpm']
    lo, hi = e.get('wpm', [205, 230])
    if not lo <= wpm <= hi: f.append(f'pace {wpm} wpm, outside {lo}-{hi}')
    if abs(T['voice']['lufs'] - e['lufs']) > 0.5: f.append(f"loudness {T['voice']['lufs']} LUFS, want {e['lufs']} ±0.5")
    if T['voice']['true_peak'] > -1: f.append(f"true peak {T['voice']['true_peak']} dBTP above -1")
    by = {l['n']: [w['w'] for w in l['words']] for l in T['lines']}
    for k, s in T.items():
        if k.isdigit():
            got = [x['w'] for x in s['words']]
            if not any(got == by[l][i:i + len(got)] for l in by for i in range(len(by[l]))): f.append(f'shot {k}: words are not a run of one line')
    return f

def check(d):
    L = script_lines(d); T = json.loads((d / 'timings.json').read_text())
    return rules(T, [w for n in sorted(L) for w in L[n].split()], profile(d)['edit'], verdict(d, L))

def selftest():
    e = {'maxgap': 0.12, 'beat': 0.45, 'tempo': 1.1, 'lufs': -14}
    script = 'One two three four five six seven eight nine ten. Eleven twelve.'.split()
    def T(**k):
        ws, t = [], 0.0
        for i, w in enumerate(script):
            t += 0.41 if i == 10 else 0.05; ws.append({'w': w, 's': round(t, 3), 'e': round(t + 0.2, 3)}); t += 0.2
        ws = k.get('ws', ws)
        x = {'voice': {'wpm': k.get('wpm', 215), 'lufs': k.get('lufs', -14.1), 'true_peak': k.get('tp', -1.6)},
             'lines': [{'n': 1, 'words': ws[:10]}, {'n': 2, 'words': ws[10:]}]}
        x.update(k.get('shots', {})); return x
    ok = T()
    assert rules(ok, script, e, 2) == [], rules(ok, script, e, 2)
    bad = lambda **k: rules(T(**k), script, e, 2)
    ws = T()['lines'][0]['words'] + T()['lines'][1]['words']
    assert bad(ws=ws[:5] + ws[6:]), 'missing word'
    assert bad(ws=ws[:3] + [{**ws[3], 's': ws[3]['s'] + 0.5, 'e': ws[3]['e'] + 0.5}] + ws[4:]), 'long gap'
    assert bad(wpm=180) and bad(wpm=240), 'pace'
    assert bad(lufs=-16) and bad(tp=-0.5), 'loudness'
    assert bad(shots={'1': {'words': [{'w': 'two'}, {'w': 'one'}]}}), 'shot words out of order'
    assert not bad(shots={'1': {'words': [{'w': 'three'}, {'w': 'four'}]}}), 'shot words ok'
    assert rules(T(), script, e, 1), 'the beat before the wrong line is a long gap'
    assert TAG.sub(' ', '[curious] So... did it [deadpan] go').split() == ['So...', 'did', 'it', 'go'], 'tags are not words'
    assert say(2027) == 'twenty twenty seven' and say(21) == 'twenty one' and spoken('NSA') == ['N', 'S', 'A'] and spoken('post-quantum') == ['POST', 'QUANTUM']
    print('selftest ok')

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] not in ('preview', 'take', 'align', 'build', 'check', 'selftest'): sys.exit(__doc__)
    if a[0] == 'selftest': selftest(); sys.exit()
    d = (ROOT / a[1]).resolve() if not Path(a[1]).is_absolute() else Path(a[1])
    if a[0] == 'preview': preview(d)
    elif a[0] == 'take': take(d, a[2], a[a.index('--lines') + 1] if '--lines' in a else None, '--go' in a)
    elif a[0] == 'align': align(d, a[2])
    elif a[0] == 'build': build(d, a[2])
    elif a[0] == 'check': f = check(d); [print('FAIL', x) for x in f]; print('check ok' if not f else ''); sys.exit(1 if f else 0)
