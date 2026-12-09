#!/usr/bin/env python3
"""measure.py <clip> <t0> <t1> <x,y,w,h> <outdir>: follow one element of a reference through every frame of a range.

The box is the element at rest on the LAST frame (t1), in the clip's pixels. Multi-scale template matching finds it in
each frame: position and size, not rotation or opacity. Writes <outdir>/track.json (per frame: f, t, cx, cy as fractions
of the frame, scale vs the last frame, match score, edge = the box touches the frame edge) and <outdir>/strip.png (every
frame, the found box green, red when the score is under 0.5). Look at strip.png before fitting: a slipped track is thrown out.

Needs OpenCV:  python3 -m venv ~/.venvs/kage-motion && ~/.venvs/kage-motion/bin/pip install opencv-python-headless numpy
Run:           ~/.venvs/kage-motion/bin/python -I engines/motion/measure.py <clip> 3.6 4.5 285,960,520,380 <outdir>
Then:          node engines/motion/fit.mjs <outdir>/track.json
"""
import sys, json, pathlib, cv2, numpy as np

clip, t0, t1, box, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), [int(v) for v in sys.argv[4].split(',')], pathlib.Path(sys.argv[5])
out.mkdir(parents=True, exist_ok=True)
cap = cv2.VideoCapture(clip); fps = cap.get(cv2.CAP_PROP_FPS)
cap.set(cv2.CAP_PROP_POS_FRAMES, round(t0 * fps)); frames = []
for _ in range(round((t1 - t0) * fps) + 1):
    ok, f = cap.read()
    if not ok: break
    frames.append(f)
if not frames: sys.exit(f'no frames in {clip} between {t0} and {t1}')
H, W = frames[0].shape[:2]; x, y, w, h = box
gray = lambda f: cv2.GaussianBlur(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (3, 3), 0)
tpl = gray(frames[-1])[y:y + h, x:x + w]
rows = []
for i, f in enumerate(frames):
    im, best = gray(f), (-1, 0, 0, 1)
    for s in np.arange(0.4, 1.61, 0.02):  # ponytail: 61 scales per frame, fine for a ~1 s range; coarse-to-fine if ranges get long
        t = cv2.resize(tpl, None, fx=s, fy=s)
        if t.shape[0] >= im.shape[0] or t.shape[1] >= im.shape[1] or min(t.shape) < 8: continue
        _, v, _, p = cv2.minMaxLoc(cv2.matchTemplate(im, t, cv2.TM_CCOEFF_NORMED))
        if v > best[0]: best = (v, p[0], p[1], s)
    v, px, py, s = best; bw, bh = w * s, h * s
    rows.append({'f': i, 't': round(t0 + i / fps, 3), 'cx': round((px + bw / 2) / W, 4), 'cy': round((py + bh / 2) / H, 4),
                 'scale': round(s, 3), 'score': round(v, 3), 'edge': bool(px <= 1 or py <= 1 or px + bw >= W - 1 or py + bh >= H - 1)})
    cv2.rectangle(f, (px, py), (int(px + bw), int(py + bh)), (0, 200, 0) if v >= .5 else (0, 0, 255), max(2, W // 180))
    cv2.putText(f, f'{i} {v:.2f}', (20, H // 24), cv2.FONT_HERSHEY_SIMPLEX, W / 450, (0, 0, 255), max(2, W // 180))
json.dump({'clip': clip, 'fps': fps, 'size': [W, H], 'box': box, 'frames': rows}, open(out / 'track.json', 'w'), indent=0)
cells = [cv2.resize(f, (216, round(216 * H / W))) for f in frames]
cells += [np.zeros_like(cells[0])] * (-len(cells) % 10)
cv2.imwrite(str(out / 'strip.png'), np.vstack([np.hstack(cells[r:r + 10]) for r in range(0, len(cells), 10)]))
print(f'{len(rows)} frames, {sum(r["score"] >= .5 for r in rows)} found -> {out}/track.json, {out}/strip.png')
