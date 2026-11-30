// THROWAWAY SPIKE: Hindi narration via ElevenLabs with word timings.
// Reads ELEVENLABS_API_KEY (and optional ELEVENLABS_VOICE_ID) from ../.env
// Writes voice.mp3 and timings.json ([{start,end}] per word, shifted by OFFSET so the voice starts after the curtain).
import { readFileSync, writeFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n')
  .filter(l => l.includes('=') && !l.trim().startsWith('#')).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const KEY = env.ELEVENLABS_API_KEY; if (!KEY) throw new Error('ELEVENLABS_API_KEY missing in .env');
const H = { 'xi-api-key': KEY, 'content-type': 'application/json' };
const OFFSET = 2.6;
const TEXT = ['सुनो सुनो, कथा पुरानी, आज सुनाएँ एक कहानी।', 'फरसे वाले परशुराम, क्रोध था जिनका अपार,', 'फिर क्यों उनके हाथों से, न हुआ रावण-संहार?'].join(' ');

let voice = env.ELEVENLABS_VOICE_ID;
if (!voice) {
  const { voices } = await (await fetch('https://api.elevenlabs.io/v1/voices', { headers: H })).json();
  for (const v of voices) console.log(v.voice_id, '|', v.name, '|', JSON.stringify(v.labels));
  const hi = voices.find(v => JSON.stringify(v.labels || {}).toLowerCase().includes('hindi'));
  if (!hi) { console.log('\nNo Hindi voice in your account. Add one from the Voice Library and set ELEVENLABS_VOICE_ID in .env.'); process.exit(1); }
  voice = hi.voice_id; console.log('\nusing', hi.name);
}
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
  method: 'POST', headers: H,
  body: JSON.stringify({ text: TEXT, model_id: 'eleven_multilingual_v2', language_code: 'hi',
    voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.45, speed: 0.9 } }),
});
if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
const j = await r.json();
writeFileSync(new URL('./voice.mp3', import.meta.url), Buffer.from(j.audio_base64, 'base64'));
// characters -> words (split on spaces, same as the page does)
const { characters: ch, character_start_times_seconds: st, character_end_times_seconds: en } = j.alignment;
const words = []; let cur = null;
ch.forEach((c, i) => {
  if (c === ' ') { if (cur) words.push(cur); cur = null; return; }
  if (!cur) cur = { start: st[i] + OFFSET, end: en[i] + OFFSET }; else cur.end = en[i] + OFFSET;
});
if (cur) words.push(cur);
writeFileSync(new URL('./timings.json', import.meta.url), JSON.stringify(words));
console.log(`voice.mp3 ${(en.at(-1)).toFixed(2)}s, ${words.length} words (page expects ${TEXT.split(' ').length})`);
