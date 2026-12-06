"""Hindi narration with Kokoro-82M (Apache-2.0), one phrase at a time for exact phrase timings.

Reads  <video>/lines.json  (from `node engine/src/cli.mjs lines <slug>`) and scenes.json (for `intro`).
Writes <video>/out/voice.wav (24 kHz mono) and <video>/timings.json: [{text, line, start, end}] in absolute video seconds.
Words split on whitespace only, so punctuation stays attached — the same rule as src/script.js splitWords.

Run: uv run --python 3.12 --with "kokoro>=0.9" --with soundfile python engine/pipeline/voice.py <slug>
"""
import json, re, shutil, sys
from pathlib import Path

GAP_COMMA, GAP_LINE, GAP_SECTION = 0.16, 0.45, 0.8
SR = 24000


def spread_words(text, start, dur):
    """Words of one phrase spread across [start, start+dur], weighted by character length."""
    ws = text.split()
    total = sum(len(w) for w in ws) or 1
    out, c = [], 0
    for w in ws:
        out.append({"text": w, "start": round(start + dur * c / total, 3), "end": round(start + dur * (c + len(w)) / total, 3)})
        c += len(w)
    return out


def apply_lexicon(text, lex):
    """Spoken form only: replace names with their pronunciation spelling. Timings keep the written words."""
    for k in sorted(lex, key=len, reverse=True):
        text = text.replace(k, lex[k])
    return text


def phrases(line):
    """Split a narration line after each comma; the comma stays with its phrase."""
    return [p for p in re.split(r"(?<=,)\s+", line.strip()) if p]


def main(slug, voice="hm_omega", speed=0.92):
    import numpy as np
    import soundfile as sf
    if voice[0] not in "ab" and not shutil.which("espeak-ng"):  # English (a, b) phonemises without it
        sys.exit("espeak-ng missing: brew install espeak-ng")
    from kokoro import KPipeline

    from paths import ASSETS, video_dir, out_dir
    vdir = video_dir(slug)
    lines = json.loads((vdir / "lines.json").read_text())
    intro = json.loads((vdir / "scenes.json").read_text()).get("intro", 2.6) if (vdir / "scenes.json").exists() else 2.6
    lexf = ASSETS / "voices" / "lexicon.json"
    lex = json.loads(lexf.read_text()) if lexf.exists() else {}
    pipe = KPipeline(lang_code=voice[0], repo_id="hexgrad/Kokoro-82M")  # Kokoro voice names start with their language: h Hindi, a US English, b UK English

    def speak(text):
        audio = np.concatenate([r.audio.numpy() for r in pipe(apply_lexicon(text, lex), voice=voice, speed=speed)])
        loud = np.where(np.abs(audio) > 0.01)[0]
        return audio[max(0, loud[0] - 240): loud[-1] + 480] if len(loud) else audio

    out, words, t = [], [], 0.0
    for k, ln in enumerate(lines):
        ps = phrases(ln["text"])
        for j, ph in enumerate(ps):
            a = speak(ph)
            dur = len(a) / SR
            for w in spread_words(ph, intro + t, dur):
                words.append({**w, "line": ln["i"]})
            out.append(a); t += dur
            last_of_line = j == len(ps) - 1
            nxt = lines[k + 1]["section"] if k + 1 < len(lines) else None
            gap = GAP_COMMA if not last_of_line else (GAP_SECTION if nxt and nxt != ln["section"] else GAP_LINE)
            out.append(np.zeros(int(gap * SR), dtype=np.float32)); t += gap
    expected = sum(len(l["text"].split()) for l in lines)
    if len(words) != expected:
        for l in lines:
            got = sum(1 for w in words if w["line"] == l["i"])
            if got != len(l["text"].split()):
                sys.exit(f"word count mismatch on line {l['i']}: {got} timed vs {len(l['text'].split())} written")
    voice_audio = np.concatenate(out)
    sf.write(out_dir(vdir) / "voice.wav", voice_audio / max(1e-6, float(np.abs(voice_audio).max())) * 0.9, SR)
    (vdir / "timings.json").write_text(json.dumps(words, ensure_ascii=False))
    print(f"voice.wav {len(voice_audio) / SR:.2f}s, {len(words)} words, narration ends at {intro + len(voice_audio) / SR:.2f}s")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: voice.py <slug> [voice] [speed]")
    main(sys.argv[1], *(sys.argv[2:3] or []), *(map(float, sys.argv[3:4]) if len(sys.argv) > 3 else []))
