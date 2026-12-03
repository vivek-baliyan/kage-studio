#!/usr/bin/env python3
"""Render "Ship it before it's perfect." to out.mp4 (1080x1080, 5 s, 30 fps).

Motion follows the words:
  Ship it      launched in from the left, leaning forward, snaps upright (pushed out the door)
  before it's  rises in early, before "Ship it" has finished landing
  perfect.     letters drop in and settle crooked, and stay crooked; the period lands last
Everything is still from 4.0 s to 5.0 s.

Draws at 2x, motion blur from sub-frames, static grain, pipes to ffmpeg.
Usage: python3 render.py <inter_tight_files_dir> [out.mp4] [--frames a,b,c --png dir]
"""
import math, subprocess, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT_IT = sys.argv[1]
args = sys.argv[2:]
OUT = args[0] if args and not args[0].startswith('--') else 'out.mp4'
ONLY = PNG_DIR = None
if '--frames' in args: ONLY = [int(v) for v in args[args.index('--frames') + 1].split(',')]
if '--png' in args: PNG_DIR = args[args.index('--png') + 1]

W = 1080; S = 2; CW = W * S
FPS = 30; DUR = 5.0; NF = int(DUR * FPS)
SETTLE = 4.0          # everything is final from here on
SHUTTER = 0.5         # 180-degree shutter

BG = np.array([13, 13, 15], np.float32)
INK = (243, 239, 230); MUTE = (150, 146, 138); ACC = (255, 91, 31)
F800 = f'{FONT_IT}/inter-tight-latin-800-normal.woff'
F500 = f'{FONT_IT}/inter-tight-latin-500-normal.woff'

clamp = lambda x, a=0.0, b=1.0: min(b, max(a, x))
prog = lambda t, s, d: clamp((t - s) / d)
out_expo = lambda x: 1.0 if x >= 1 else 1 - 2 ** (-10 * x)
in_out_cubic = lambda x: 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def spring(x, f=18, z=7, done=1.2):
    """damped spring 0 -> 1 whose leftover wobble fades to exactly zero by x = done."""
    if x <= 0: return 0.0
    if x >= done: return 1.0
    e = clamp((x - done * .5) / (done * .5)); e = e * e * (3 - 2 * e)
    return 1 - math.exp(-z * x) * math.cos(f * x) * (1 - e)

# ---------- type: each line fitted to the same width ----------
TARGET = 900 * S
PAD = 160

def layout(text, path, track_em, size):
    font = ImageFont.truetype(path, int(size))
    tr = track_em * size
    xs = [font.getlength(text[:i]) + i * tr + text[:i].count(' ') * .07 * size for i in range(len(text))]
    return font, xs

def ink_box(text, font, xs):
    l = min(xs[i] + font.getbbox(c, anchor='ls')[0] for i, c in enumerate(text) if c != ' ')
    r = max(xs[i] + font.getbbox(c, anchor='ls')[2] for i, c in enumerate(text) if c != ' ')
    t = min(font.getbbox(c, anchor='ls')[1] for c in text if c != ' ')
    b = max(font.getbbox(c, anchor='ls')[3] for c in text if c != ' ')
    return l, t, r, b

def fit(text, path, track_em, width):
    size = 200 * S
    for _ in range(4):
        font, xs = layout(text, path, track_em, size)
        l, t, r, b = ink_box(text, font, xs)
        size *= width / (r - l)
    font, xs = layout(text, path, track_em, size)
    return font, xs, ink_box(text, font, xs)

LINES = [('Ship it', F800, -0.045, TARGET, INK),
         ('before it’s', F500, -0.035, TARGET, MUTE),
         ('perfect.', F800, -0.045, TARGET, ACC)]
GAP = 22 * S
fitted = [fit(txt, p, tr, w) for txt, p, tr, w, _ in LINES]
heights = [b - t for _, _, (l, t, r, b) in fitted]
y = (CW - (sum(heights) + GAP * 2)) / 2
geo = []  # (font, xs, origin_x, baseline_y)
for (font, xs, (l, t, r, b)) in fitted:
    ox = (CW - (r - l)) / 2 - l
    geo.append((font, xs, ox, y - t))
    y += (b - t) + GAP

CLIP_Y = geo[1][3] + GAP * .6  # just under the baseline of "before it's"

def glyph(c, font, color):
    """padded sprite for one glyph; returns (img, x of origin, y of baseline) inside sprite."""
    asc, desc = font.getmetrics()
    w = int(font.getlength(c)) + 2 * PAD
    im = Image.new('RGBA', (w, asc + desc + 2 * PAD), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((PAD, PAD + asc), c, font=font, fill=color + (255,), anchor='ls')
    return im, PAD, PAD + asc

def word_layer(text, idx, line):
    """canvas-size layer with chars [idx...] of a line drawn at their final place."""
    font, xs, ox, by = geo[line]
    L = Image.new('RGBA', (CW, CW), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    for i in idx:
        d.text((ox + xs[i], by), text[i], font=font, fill=LINES[line][4] + (255,), anchor='ls')
    return L

SHIP = word_layer('Ship it', range(0, 4), 0)
IT = word_layer('Ship it', range(5, 7), 0)
BEFORE = word_layer('before it’s', range(0, 6), 1)
ITS = word_layer('before it’s', range(7, 11), 1)

PF = 'perfect.'
pf_font, pf_xs, pf_ox, pf_by = geo[2]
PF_SPR = [glyph(c, pf_font, ACC) for c in PF]
# where each letter comes to rest: never quite straight. (rotate deg, y px at 1x)
REST = [(-4, 6), (3, -5), (-2, 9), (5, -3), (-3, 5), (2, -7), (-5, 3), (0, 0)]

# ---------- background (static) ----------
yy, xx = np.mgrid[0:W, 0:W].astype(np.float32)
d1 = np.sqrt(((xx - 0.5 * W) / 760) ** 2 + ((yy - 0.52 * W) / 600) ** 2)
glow_a = 0.085 * np.clip(1 - d1, 0, 1) ** 2
d2 = np.sqrt(((xx - 0.5 * W) / W) ** 2 + ((yy - 0.5 * W) / W) ** 2)
vig = 1 - 0.5 * np.clip((d2 - 0.42) / 0.35, 0, 1) ** 1.6
glow_full = (BG * (1 - glow_a[..., None]) + np.array(ACC, np.float32) * glow_a[..., None]) * vig[..., None]
flat = (BG * vig[..., None]).astype(np.float32)
GRAIN = np.random.default_rng(7).normal(0, 1, (W, W, 1)).astype(np.float32) * 3.0
del yy, xx, d1, d2

def paste(layer, im, x, y, alpha=1.0):
    x, y = int(round(x)), int(round(y))
    sx0, sy0 = max(0, -x), max(0, -y)
    sx1, sy1 = min(im.width, CW - x), min(im.height, CW - y)
    if sx1 <= sx0 or sy1 <= sy0: return
    part = im.crop((sx0, sy0, sx1, sy1))
    if alpha < 1:
        part.putalpha(part.getchannel('A').point(lambda v: int(v * alpha)))
    layer.alpha_composite(part, (x + sx0, y + sy0))

def launched(t, start):
    """x offset and forward lean for a word pushed in from the left."""
    p = out_expo(prog(t, start, .62))
    dx = -(1 - p) * 1500 * S
    lean = .34 * (1 - p) - .05 * math.sin(math.pi * prog(t, start + .28, .3))  # snap past upright, back
    return dx, lean

def shear(L, dx, lean, base_y):
    # out(x,y) = in(x + lean*(y - base_y) - dx, y): top leans forward (to the right) when lean > 0
    return L.transform((CW, CW), Image.AFFINE, (1, lean, -lean * base_y - dx, 0, 1, 0), Image.BILINEAR)

def comp(t):
    t = min(t, SETTLE)
    L = Image.new('RGBA', (CW, CW), (0, 0, 0, 0))

    # Ship it: pushed out the door
    by0 = geo[0][3]
    for layer, st in ((SHIP, .18), (IT, .18)):
        if t > st:
            dx, lean = launched(t, st)
            L.alpha_composite(shear(layer, dx, lean, by0) if (dx or lean) else layer)

    # before it's: rises early, while Ship it is still landing (clipped at its baseline)
    by1 = geo[1][3]; f1 = geo[1][0]
    asc, desc = f1.getmetrics()
    for layer, st in ((BEFORE, .52), (ITS, .62)):
        p = out_expo(prog(t, st, .7))
        if p <= 0: continue
        dy = (1 - p) * (asc + desc) * 1.05
        band = layer.crop((0, int(by1 - asc), CW, int(by1 + desc)))
        moved = Image.new('RGBA', band.size, (0, 0, 0, 0))
        moved.alpha_composite(band.crop((0, 0, CW, band.height - int(dy))) if dy < band.height else band.crop((0, 0, CW, 1)), (0, int(dy)))
        L.alpha_composite(moved, (0, int(by1 - asc)))

    # perfect.: letters fall in from behind a line just under "before it's" and settle crooked
    P = Image.new('RGBA', (CW, CW), (0, 0, 0, 0))
    for i, c in enumerate(PF):
        im, gx0, gy0 = PF_SPR[i]
        last = i == len(PF) - 1
        st = 2.38 if last else 1.12 + i * .11
        x = t - st
        if x <= 0: continue
        px = pf_ox + pf_xs[i] - gx0; py = pf_by - gy0
        cw = pf_font.getlength(c)
        if last:
            k = spring(x, 24, 10)  # overshoot = a thud
            sc = .25 + .75 * k if x < .05 else k
            cx, cy = gx0 + cw / 2, gy0 - cw * .35
            r = im.resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))), Image.BICUBIC)
            paste(P, r, px + cx - cx * sc, py + cy - cy * sc, alpha=clamp(x / .05))
            continue
        k = spring(x, 15, 6.5)
        rot, ry = REST[i]
        fy, fr = -200, (-22 if i % 2 else 22)
        ang = fr + (rot - fr) * k
        dy = (fy + (ry - fy) * k) * S
        piv = (gx0 + cw / 2, gy0)
        paste(P, im.rotate(-ang, resample=Image.BICUBIC, center=piv), px, py + dy, alpha=clamp(x / .1))

    clip_y = int(CLIP_Y)
    P.paste((0, 0, 0, 0), (0, 0, CW, clip_y))
    L.alpha_composite(P)

    # gentle push-in that comes to rest exactly at SETTLE
    push = in_out_cubic(prog(t, 0, SETTLE))
    s = 1 + .02 * push
    hit = t - 2.38
    shake = math.sin(hit * 75) * math.exp(-hit * 13) * 7 * S if 0 < hit < .4 else 0
    c = CW / 2
    L = L.transform((CW, CW), Image.AFFINE, (1 / s, 0, c - (c + shake * .3) / s, 0, 1 / s, c - (c + shake) / s), Image.BICUBIC)
    return L

def to_rgb(acc_rgba, t):
    """acc_rgba: float premultiplied (H,W,4) at 2x -> uint8 1080 frame."""
    a = acc_rgba.reshape(W, S, W, S, 4).mean(axis=(1, 3))  # 2x2 box downsample, premultiplied
    al = a[..., 3:4] / 255
    g = out_expo(prog(t, 0, 1.4)) if t < 1.4 else 1.0
    bg = flat + (glow_full - flat) * g
    out = bg * (1 - al) + a[..., :3] + GRAIN
    return np.clip(out + .5, 0, 255).astype(np.uint8)

def premul(L):
    a = np.asarray(L, np.float32)
    a[..., :3] *= a[..., 3:4] / 255
    return a

def subs(t):
    if t >= SETTLE or t < .18: return 1
    return 64 if t < .6 else (24 if t < 1.0 else 12)

_hold = None
def render(fi):
    global _hold
    t0 = fi / FPS
    if t0 >= SETTLE and _hold is not None: return _hold
    n = subs(t0)
    acc = np.zeros((CW, CW, 4), np.float32)
    for k in range(n):
        tt = t0 + SHUTTER / FPS * (k / n - .5 + .5 / n) if n > 1 else t0
        acc += premul(comp(tt))
    acc /= n
    # premultiplied -> straight for PIL resize: keep premultiplied, then composite as premul
    fr = to_rgb(acc, t0)
    if t0 >= SETTLE: _hold = fr
    return fr

if ONLY is not None:
    os.makedirs(PNG_DIR, exist_ok=True)
    for fi in ONLY:
        Image.fromarray(render(fi)).save(f'{PNG_DIR}/f{fi:04d}.png')
    sys.exit(0)

ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{W}',
                       '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15',
                       '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
for fi in range(NF):
    ff.stdin.write(render(fi).tobytes())
    if fi % 15 == 0: print('frame', fi, flush=True)
ff.stdin.close(); ff.wait()
print('done', OUT)
