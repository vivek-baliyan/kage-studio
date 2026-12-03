#!/usr/bin/env python3
"""'Ship it before it's perfect.' — kinetic title card, 1080x1080, 30 fps, 5 s → out.mp4

Motion follows meaning:
  Ship it      launches up from below the frame, fast, stretched by its own speed.
  before it's  rushes in from the right, leaning forward, and brakes upright.
  perfect      letters arrive crooked and fuss toward alignment in small nudges...
  .            ...until the full stop stamps down and freezes them. The "t" never got fixed.
The finished card holds perfectly still from 4.0 s to 5.0 s.

Drawn with Pillow at 2x, motion-blurred by averaging sub-frames, piped to ffmpeg.
  python3 render.py                      render out.mp4
  python3 render.py --frames 0.3,1.0 DIR write PNG stills instead
"""
import math, os, subprocess, sys
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SANS = os.path.join(HERE, "fonts/inter-tight-latin-wght-normal.woff2")

W = H = 1080
S = 2                                  # supersample factor
FPS, DUR = 30, 5.0
NFRAMES = int(FPS * DUR)               # 150
INK, MUTE, ACCENT = (245, 241, 233), (128, 126, 134), (255, 86, 30)
TARGET_W = 936                         # every line's ink width (justified block)
TRACK = -0.035                         # em
STAMP = 3.15                           # the full stop lands
MOTION_END = 3.75                      # nothing moves after this

clamp = lambda x, a=0.0, b=1.0: min(b, max(a, x))
lerp = lambda a, b, k: a + (b - a) * k
prog = lambda t, a, d: clamp((t - a) / d)
expo_out = lambda x: 1.0 if x >= 1 else 1 - 2 ** (-10 * x)
cubic_out = lambda x: 1 - (1 - x) ** 3
quad_in = lambda x: x * x


# ---------------------------------------------------------------- fonts & layout
@lru_cache(maxsize=None)
def font(wght, size):
    f = ImageFont.truetype(SANS, max(1, round(size * S)))
    f.set_variation_by_axes([wght])
    return f


def layout(text, wght, size):
    """Pen x (1x px) of each char, with tracking; returns [(ch, x)], ink (x0, top, x1, bottom) rel. to baseline."""
    f = font(wght, size)
    out, x = [], 0.0
    x0 = top = x1 = bot = None
    for ch in text:
        out.append((ch, x))
        if ch != " ":
            bx0, by0, bx1, by1 = (v / S for v in f.getbbox(ch, anchor="ls"))
            x0 = x + bx0 if x0 is None else min(x0, x + bx0)
            x1 = x + bx1 if x1 is None else max(x1, x + bx1)
            top = by0 if top is None else min(top, by0)
            bot = by1 if bot is None else max(bot, by1)
        x += f.getlength(ch) / S + TRACK * size
    return out, (x0, top, x1, bot)


def fit(text, wght):
    """Font size so the line's ink is exactly TARGET_W wide."""
    size = 200.0
    for _ in range(3):
        _, (x0, _, x1, _) = layout(text, wght, size)
        size *= TARGET_W / (x1 - x0)
    return size


LINES = [("Ship it", 820, INK), ("before it’s", 300, MUTE), ("perfect.", 820, INK)]
SIZES = [fit(t, w) for t, w, _ in LINES]
INK_BOXES = [layout(t, w, s)[1] for (t, w, _), s in zip(LINES, SIZES)]

# stack baselines: gap from a line's baseline to the next line's ascender tops
GAP = [0.165, 0.11]
base = [0.0]
for i in (1, 2):
    base.append(base[-1] + GAP[i - 1] * SIZES[i - 1] - INK_BOXES[i][1])
block_top = base[0] + INK_BOXES[0][1]
block_bot = base[2] + INK_BOXES[2][3]
yoff = H / 2 - (block_top + block_bot) / 2 + 6       # optical centre, a hair low reads as centred
BASE = [b + yoff for b in base]
XOFF = [(W - TARGET_W) / 2 - box[0] for box in INK_BOXES]


def glyphs(li, chars=None):
    text, wght, color = LINES[li]
    lay, _ = layout(text, wght, SIZES[li])
    return [(ch, XOFF[li] + x, BASE[li]) for i, (ch, x) in enumerate(lay) if ch != " " and (chars is None or i in chars)]


# ---------------------------------------------------------------- tiles & placement
@lru_cache(maxsize=None)
def tile(key, wght, size, color, items):
    """Render glyph items [(ch, x, baseline)] into a tight RGBA tile; returns (img, left, top) in 1x px."""
    f = font(wght, size)
    boxes = [f.getbbox(ch, anchor="ls") for ch, _, _ in items]
    pad = 6
    L = min(x * S + b[0] for (_, x, _), b in zip(items, boxes)) - pad
    T = min(y * S + b[1] for (_, _, y), b in zip(items, boxes)) - pad
    R = max(x * S + b[2] for (_, x, _), b in zip(items, boxes)) + pad
    B = max(y * S + b[3] for (_, _, y), b in zip(items, boxes)) + pad
    L, T = math.floor(L), math.floor(T)
    img = Image.new("RGBA", (math.ceil(R) - L, math.ceil(B) - T), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for ch, x, y in items:
        d.text((x * S - L, y * S - T), ch, font=f, fill=color + (255,), anchor="ls")
    return img, L / S, T / S


def place(canvas, src, left, top, dx=0, dy=0, sx=1, sy=1, rot=0, shear=0, alpha=1.0):
    """Composite src (whose untransformed top-left is left,top in 1x px) transformed about its centre."""
    if alpha <= 0:
        return
    w, h = src.size
    cx, cy = left * S + w / 2 + dx * S, top * S + h / 2 + dy * S
    if (sx, sy, rot, shear) == (1, 1, 0, 0) and abs(cx - round(cx)) < 1e-6 and abs(cy - round(cy)) < 1e-6:
        out = src
    else:
        c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        # M = R · Shear · Scale
        a, b = c * sx, (c * shear - s) * sy
        d_, e = s * sx, (s * shear + c) * sy
        corners = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        xs = [a * x + b * y for x, y in corners]
        ys = [d_ * x + e * y for x, y in corners]
        ox0, oy0 = math.floor(cx + min(xs)) - 1, math.floor(cy + min(ys)) - 1
        ow, oh = math.ceil(cx + max(xs)) + 1 - ox0, math.ceil(cy + max(ys)) + 1 - oy0
        det = a * e - b * d_
        ia, ib, id_, ie = e / det, -b / det, -d_ / det, a / det
        # out pixel (u,v) -> rel (u+ox0-cx, v+oy0-cy) -> src = Minv·rel + (w/2,h/2)
        ux, uy = ox0 - cx, oy0 - cy
        data = (ia, ib, ia * ux + ib * uy + w / 2, id_, ie, id_ * ux + ie * uy + h / 2)
        out = src.transform((ow, oh), Image.AFFINE, data, resample=Image.BICUBIC)
        cx, cy = ox0 + ow / 2, oy0 + oh / 2
    if alpha < 1:
        out = out.copy()
        out.putalpha(out.getchannel("A").point(lambda v: round(v * alpha)))
    x0, y0 = round(cx - out.width / 2), round(cy - out.height / 2)
    # clip to canvas (alpha_composite needs dest inside)
    sx0, sy0 = max(0, -x0), max(0, -y0)
    sx1, sy1 = min(out.width, canvas.width - x0), min(out.height, canvas.height - y0)
    if sx1 <= sx0 or sy1 <= sy0:
        return
    canvas.alpha_composite(out.crop((sx0, sy0, sx1, sy1)), (x0 + sx0, y0 + sy0))


# ---------------------------------------------------------------- the timeline
SHIP_WORDS = [((0, 1, 2, 3), 0.10), ((5, 6), 0.24)]           # Ship, it
BEFORE_WORDS = [((0, 1, 2, 3, 4, 5), 0.86), ((7, 8, 9, 10), 0.98)]   # before, it's

# "perfect": crooked starting pose per letter (dx em, dy em, rot deg, wght); nudge period, nudge factor
PERFECT = [
    (-0.05, 0.10, -14, 300),
    (0.04, -0.13, 17, 900),
    (0.00, 0.17, -22, 200),
    (-0.03, -0.09, 11, 620),
    (0.03, 0.15, -16, 250),
    (-0.02, -0.16, 23, 900),
    (0.06, -0.12, -34, 820),     # t: same weight, just never straightened
]
P_START = 1.50
P_STEP = 0.075


def nudged(tau, period, factor):
    """1 -> 0 in discrete nudges: holds, then a quick 0.11 s correction, every `period` seconds."""
    if tau <= 0:
        return 1.0
    k = int(tau // period)
    e = cubic_out(clamp((tau - k * period) / 0.11))
    return factor ** k * (1 - (1 - factor) * e)


def perfect_pose(i, t):
    t = min(t, STAMP)                                     # the stamp freezes everything
    start = P_START + i * P_STEP
    tau = t - start
    if i == 6:
        r = nudged(tau - 0.25, 0.42, 0.62)                # the t is slow to fix
    else:
        r = nudged(tau - 0.12, 0.16 + 0.015 * (i % 3), 0.5)
    alpha = expo_out(prog(t, start, 0.22))
    return r, alpha


def shake(t):
    tau = t - STAMP
    if tau < 0 or tau > 0.45:
        return 0.0, 0.0
    env = math.exp(-tau * 14)
    return 1.0 * env * math.sin(tau * 95), 5.0 * env * math.cos(tau * 70)


def draw(t):
    canvas = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    shx, shy = shake(t)

    # 1. Ship it — lift-off
    for idx, start in SHIP_WORDS:
        k = expo_out(prog(t, start, 0.62))
        if k <= 0:
            continue
        img, l, tp = tile(("ship", idx), LINES[0][1], SIZES[0], LINES[0][2], tuple(glyphs(0, idx)))
        speed = (1 - k)                                    # expo-out velocity ∝ remaining distance
        place(canvas, img, l, tp, dx=shx, dy=lerp(1050, 0, k) + shy,
              sx=1 - 0.10 * speed, sy=1 + 0.45 * speed)

    # 2. before it's — in a hurry, leaning into it, then braking upright
    for idx, start in BEFORE_WORDS:
        k = expo_out(prog(t, start, 0.5))
        if k <= 0:
            continue
        img, l, tp = tile(("before", idx), LINES[1][1], SIZES[1], LINES[1][2], tuple(glyphs(1, idx)))
        speed = 1 - k
        brake = math.sin(math.pi * clamp((k - 0.7) / 0.3)) * 0.06     # a slight backward rock as it stops
        place(canvas, img, l, tp, dx=lerp(1150, 0, k) + shx, dy=shy, shear=0.42 * speed ** 1.4 - brake)

    # 3. perfect — fussing toward alignment
    size = SIZES[2]
    letters = glyphs(2)
    for i, (ch, x, y) in enumerate(letters[:7]):
        r, alpha = perfect_pose(i, t)
        if alpha <= 0:
            continue
        pdx, pdy, prot, pw = PERFECT[i]
        wght = round(lerp(820, pw, r) / 10) * 10
        f = font(wght, size)
        f_final = font(820, size)
        # keep each letter centred on its final advance, whatever weight it is wearing
        shift = (f_final.getlength(ch) - f.getlength(ch)) / 2 / S
        img, l, tp = tile(("p", i, wght), wght, size, INK, ((ch, x + shift, y),))
        place(canvas, img, l, tp, dx=pdx * size * r + shx, dy=pdy * size * r + shy, rot=prot * r, alpha=alpha)

    # 4. the full stop — dropped from above, stamps, squashes, settles
    ch, x, y = letters[7]
    img, l, tp = tile(("dot",), 820, size, ACCENT, ((ch, x, y),))
    fall = prog(t, STAMP - 0.17, 0.17)
    if fall > 0:
        if t < STAMP:
            dy, sx, sy = lerp(-1150, 0, quad_in(fall)), 0.8, 1.35
        else:
            tau = t - STAMP
            env = math.exp(-tau * 11)
            squash = 0.42 * env * math.cos(tau * 34)
            dy, sx, sy = 0.0, 1 + squash, 1 - squash * 0.8
            # squash about the baseline, not the centre
            dy += (img.height / S) * (1 - sy) / 2
        place(canvas, img, l, tp, dx=shx, dy=dy + shy, sx=sx, sy=sy)
    return canvas


# ---------------------------------------------------------------- background, grain, output
def make_bg():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (0.95 * W)) ** 2 + ((yy - H * 0.46) / (0.95 * H)) ** 2)
    stops = [(0.0, (24, 24, 28)), (0.55, (13, 13, 15)), (1.0, (6, 6, 7))]
    bg = np.zeros((H, W, 3), np.float32)
    for c in range(3):
        bg[..., c] = np.interp(d, [s[0] for s in stops], [s[1][c] for s in stops])
    grain = np.random.default_rng(7).normal(0, 1, (H, W)).astype(np.float32)[..., None] * 2.6
    return bg, grain           # grain is fixed, so the held frame is truly still


BG, GRAIN = make_bg()


def frame(t):
    if t < MOTION_END:         # 180° shutter: average sub-frames over half a frame
        n = 18 if (t < 1.45 or STAMP - 0.3 < t < STAMP + 0.05) else 8
        subs = [t - 0.5 / FPS * (j / (n - 1)) for j in range(n)]
    else:
        subs = [t]
    acc = None
    for st in subs:
        a = np.asarray(draw(max(0.0, st)).resize((W, H), Image.LANCZOS)).astype(np.float32) / 255.0
        pm = np.concatenate([a[..., :3] * a[..., 3:4], a[..., 3:4]], axis=-1)   # premultiplied
        acc = pm if acc is None else acc + pm
    acc /= len(subs)
    out = BG * (1 - acc[..., 3:4]) + acc[..., :3] * 255.0 + GRAIN
    return Image.fromarray(out.clip(0, 255).astype(np.uint8), "RGB")


def main():
    if "--frames" in sys.argv:
        i = sys.argv.index("--frames")
        outdir = sys.argv[i + 2] if len(sys.argv) > i + 2 else "."
        for t in (float(x) for x in sys.argv[i + 1].split(",")):
            frame(t).save(os.path.join(outdir, f"still-{t:.2f}.png"))
        return
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow",
                           "-crf", "14", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                           os.path.join(HERE, "out.mp4")], stdin=subprocess.PIPE)
    for n in range(NFRAMES):
        ff.stdin.write(frame(n / FPS).tobytes())
        if n % 30 == 0:
            print(f"frame {n}/{NFRAMES}", flush=True)
    ff.stdin.close()
    ff.wait()


if __name__ == "__main__":
    main()
