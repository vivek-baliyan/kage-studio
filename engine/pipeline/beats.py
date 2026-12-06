"""Beat grid for music cues: tempo, beats, bar lines, level per bar and the cue's own ending (master plan Phase 4,
engine-upgrade 3a). The mix arranges a cue on these bar lines (engine/src/audio.mjs arrangeCue).

Run: uv run --with librosa python engine/pipeline/beats.py [cue-id ...]      (no ids: every cue in cues.json)
     add --dry to print without writing.
Writes into the cue's entry in assets/music/cues.json:
  bpm       measured tempo
  beat      seconds per beat (a straight grid fitted to the tracked beats)
  firstBar  the first downbeat (track seconds): of the 4 beat phases, the one with the strongest onsets; check by ear
  bars      bar lines, 4 beats each (track seconds), from firstBar to the last whole bar
  barDb     RMS level of each bar in dBFS (a loudness proxy: the repeat rule compares neighbours, so the scale is
            what matters, not LUFS calibration)
  ending    the start of the last 2 loud bars (within 12 dB of the median bar)
  stop      the end of the last loud bar: the music stops there and rings out to the end of the file
  drift     90th percentile distance (s) of the tracked beats from the fitted grid
  grid      "tight" when the beats are steady enough to cut on (and an ACE-Step take is 112 ± 2 BPM), else "loose";
            a loose cue is mixed the old way (trimmed and faded)
  why       for a loose grid, the reason
"""
import argparse, json, sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
CUES = ROOT / "assets" / "music" / "cues.json"
ACE_BPM = 112          # music.py makes ACE-Step takes at this tempo
STEADY = 0.04          # beat intervals may vary by this fraction (coefficient of variation) and still be cut on
DRIFT = 0.035          # 90 % of tracked beats within this many seconds of the fitted grid


def grid(path, ace=False):
    import librosa
    y, sr = librosa.load(str(path), sr=22050, mono=True)
    dur = len(y) / sr
    onset = librosa.onset.onset_strength(y=y, sr=sr)
    tempo, frames = librosa.beat.beat_track(onset_envelope=onset, sr=sr, units="frames")
    beats = librosa.frames_to_time(frames, sr=sr)
    if len(beats) < 9:
        return {"grid": "loose", "why": f"only {len(beats)} beats found"}
    ibi = np.diff(beats)
    cv = float(np.std(ibi) / np.mean(ibi))
    # a straight grid fitted to the tracked beats (least squares over beat numbers): the median interval is rounded
    # to the 23 ms analysis frame and would drift seconds over a long take
    k = np.round((beats - beats[0]) / np.median(ibi))
    beat, t0 = (float(v) for v in np.linalg.lstsq(np.vstack([k, np.ones_like(k)]).T, beats, rcond=None)[0])
    resid = np.abs(beats - (k * beat + t0))
    drift = float(np.percentile(resid, 90))
    bpm = 60.0 / beat
    # downbeat: of the 4 phases, the one whose beats carry the most onset strength (bass hits and fills land there)
    strength = onset[np.minimum(frames, len(onset) - 1)]
    phase = int(np.argmax([strength[k % 4 == p].mean() if (k % 4 == p).any() else 0 for p in range(4)]))
    first = t0 + phase * beat
    while first - 4 * beat >= 0:
        first -= 4 * beat
    n = int((dur - first) // (4 * beat))
    bars = [round(first + i * 4 * beat, 3) for i in range(n + 1)]
    rms = []
    for a, b in zip(bars, bars[1:]):
        seg = y[int(a * sr):int(b * sr)]
        rms.append(round(float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)), 1))
    # the music's own ending: the last 2 bars within 12 dB of the median level; quieter bars after them are the ring-out
    med = float(np.median(rms)) if rms else 0.0
    last = max([i for i, v in enumerate(rms) if v >= med - 12] or [len(rms) - 1])
    out = {"bpm": round(bpm, 2), "beat": round(beat, 4), "firstBar": bars[0], "bars": bars, "barDb": rms,
           "ending": bars[max(0, last - 1)], "stop": bars[last + 1], "duration": round(dur, 3), "drift": round(drift, 3)}
    why = []
    if cv > STEADY:
        why.append(f"beat intervals vary {cv:.1%} (limit {STEADY:.0%})")
    if drift > DRIFT:
        why.append(f"beats sit {drift * 1000:.0f} ms off the grid (90th percentile; limit {DRIFT * 1000:.0f} ms)")
    if ace and abs(bpm - ACE_BPM) > 2:
        why.append(f"{bpm:.1f} BPM, not {ACE_BPM} ± 2")
    if len(bars) < 5:
        why.append(f"only {len(bars) - 1} whole bars")
    out["grid"] = "loose" if why else "tight"
    if why:
        out["why"] = "; ".join(why)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    cues = json.loads(CUES.read_text())
    todo = [c for c in cues if not a.ids or c["id"] in a.ids]
    if a.ids and len(todo) != len(set(a.ids)):
        sys.exit(f"unknown cue id(s): {', '.join(set(a.ids) - {c['id'] for c in todo})}")
    keys = ["stop", "drift", "bpm", "beat", "firstBar", "bars", "barDb", "ending", "duration", "grid", "why"]
    for c in todo:
        f = ROOT / c["file"]
        if not f.exists():
            print(f"{c['id']}: {c['file']} missing, skipped"); continue
        g = grid(f, ace="ACE-Step" in c.get("source", ""))
        for k in keys:
            c.pop(k, None)
        c.update(g)
        print(f"{c['id']}: {g['grid']}" + (f", {g['bpm']} BPM, {len(g['bars']) - 1} bars, first bar {g['firstBar']} s, ending {g['ending']} s" if "bpm" in g else "")
              + (f" ({g['why']})" if "why" in g else ""))
    if not a.dry:
        CUES.write_text(json.dumps(cues, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
