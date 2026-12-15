#!/usr/bin/env python3
"""python3 check.py video.mp4 [script.txt]  -> measures, compares to checks.json, lists manual questions."""
import json, re, subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__))
vid = sys.argv[1]; script = sys.argv[2] if len(sys.argv) > 2 else None

def run(*a): return subprocess.run(a, capture_output=True, text=True)
pr = json.loads(run("ffprobe","-v","error","-show_streams","-show_format","-of","json",vid).stdout)
v = next(s for s in pr["streams"] if s["codec_type"] == "video")
has_audio = any(s["codec_type"] == "audio" for s in pr["streams"])
dur = float(pr["format"]["duration"])
n, d = v["r_frame_rate"].split("/")
m = {"duration_s": dur, "size": f'{v["width"]}x{v["height"]}', "fps": int(n)/int(d)}

# one pass: every frame whose scene score > 0.02 (first change) and > 0.3 (a cut)
out = run("ffmpeg","-i",vid,"-vf","select='gt(scene,0.02)',metadata=print:file=-","-an","-f","null","-").stdout
pts = [(float(a), float(b)) for a, b in re.findall(r"pts_time:([\d.]+)\n.*?scene_score=([\d.]+)", out)]
m["first_change_s"] = min((t for t, s in pts if t > 0.05), default=None)
m["cuts_per_10s"] = round(sum(1 for t, s in pts if s > 0.3) / dur * 10, 2)

if has_audio:
    e = run("ffmpeg","-i",vid,"-af","ebur128=peak=true,silencedetect=n=-40dB:d=0.4","-vn","-f","null","-").stderr
    m["lufs"] = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])
    m["true_peak_db"] = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1])
    m["longest_silence_s"] = max([float(x) for x in re.findall(r"silence_duration: ([\d.]+)", e)] or [0])
if script:
    m["words_per_s"] = round(len(open(script).read().split()) / dur, 2)

checks = json.load(open(os.path.join(here, "checks.json")))["checks"]
manual = []
for c in checks:
    if c["kind"] == "manual": manual.append(c); continue
    val = m.get(c["metric"])
    if val is None: res = "n/a (not measured)"
    elif "equals" in c: res = "PASS" if val == c["equals"] else "FAIL"
    elif c.get("min") is None and c.get("max") is None: res = "unset threshold"
    else: res = "PASS" if (c.get("min") is None or val >= c["min"]) and (c.get("max") is None or val <= c["max"]) else "FAIL"
    print(f'{c["id"]:<13}{c["metric"]:<20}{str(val):<12}{res}')
print("\nAnswer yes/no on the finished Short:")
for c in manual: print(f' [ ] {c["id"]}: {c["ask"]}')
