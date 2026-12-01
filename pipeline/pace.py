"""Tighten narration pacing after voicing: shorten long gaps between words, then speed up without changing pitch.

Reads videos/<slug>/voice-raw.wav + timings-raw.json (made from voice.wav/timings.json on first run, so
re-running never compounds), writes voice.wav + timings.json. Settings come from scenes.json "voiceSettings":
  "maxGap": longest silence kept between two words, in seconds (e.g. 0.22)
  "tempo":  playback speed, pitch kept (ffmpeg atempo, e.g. 1.12)

Run: uv run --python 3.12 --with numpy --with soundfile python pipeline/pace.py <slug>
"""
import json, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def cut_plan(words, intro, max_gap):
    """Spans of voice.wav (seconds from its start) to drop: the middle part of every gap longer than max_gap."""
    cuts = []
    for a, b in zip(words, words[1:]):
        gap = b["start"] - a["end"]
        if gap > max_gap:
            mid = (a["end"] + b["start"]) / 2 - intro
            half = (gap - max_gap) / 2
            cuts.append((mid - half, mid + half))
    return cuts


def shift(t, cuts):
    """Where time t (seconds from voice start) lands once the cuts are removed."""
    return t - sum(min(e, max(s, t)) - s for s, e in cuts)


def main(slug):
    import numpy as np
    import soundfile as sf

    vdir = ROOT / "videos" / slug
    scenes = json.loads((vdir / "scenes.json").read_text())
    vs, intro = scenes.get("voiceSettings", {}), scenes.get("intro", 2.6)
    max_gap, tempo = vs.get("maxGap"), vs.get("tempo", 1.0)
    raw_w, raw_t = vdir / "voice-raw.wav", vdir / "timings-raw.json"
    if not raw_w.exists():
        shutil.copy(vdir / "voice.wav", raw_w); shutil.copy(vdir / "timings.json", raw_t)
    audio, sr = sf.read(raw_w, dtype="float32")
    words = json.loads(raw_t.read_text())

    cuts = cut_plan(words, intro, max_gap) if max_gap else []
    keep, pos = [], 0
    for s, e in cuts:
        keep.append(audio[pos:int(s * sr)]); pos = int(e * sr)
    keep.append(audio[pos:])
    tight = np.concatenate(keep)
    for w in words:
        w["start"], w["end"] = intro + shift(w["start"] - intro, cuts), intro + shift(w["end"] - intro, cuts)

    out = vdir / "voice.wav"
    if tempo != 1.0:
        with tempfile.TemporaryDirectory() as d:
            src = Path(d) / "in.wav"; sf.write(src, tight, sr)
            r = subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(src), "-af", f"atempo={tempo}", str(out)],
                               capture_output=True, text=True)
            if r.returncode != 0:
                sys.exit(f"atempo failed: {r.stderr}")
        for w in words:
            w["start"], w["end"] = intro + (w["start"] - intro) / tempo, intro + (w["end"] - intro) / tempo
    else:
        sf.write(out, tight, sr)
    for w in words:
        w["start"], w["end"] = round(w["start"], 3), round(w["end"], 3)
    (vdir / "timings.json").write_text(json.dumps(words, ensure_ascii=False))
    span = words[-1]["end"] - words[0]["start"]
    print(f"pace: {len(cuts)} gap(s) cut to {max_gap}s, tempo {tempo}; {len(audio) / sr:.2f}s -> {sf.info(out).duration:.2f}s, "
          f"{len(words) / span:.2f} words/s")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: pace.py <slug>")
    main(sys.argv[1])
