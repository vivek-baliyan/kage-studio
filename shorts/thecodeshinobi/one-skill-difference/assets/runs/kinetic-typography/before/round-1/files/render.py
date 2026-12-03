#!/usr/bin/env python3
"""Render "Ship it before it's perfect." to out.mp4 (1080x1080, 5 s, 30 fps).

Draws at 2x, averages 5 sub-frames per frame for motion blur, downsamples, adds fine grain,
pipes to ffmpeg. Same design and timeline as index.html.
Usage: python3 render.py <font_dir_inter_tight> <font_dir_jetbrains_mono> [out.mp4] [--frames a,b,c --png dir]
"""
import math, subprocess, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT_IT, FONT_JB = sys.argv[1], sys.argv[2]
args = sys.argv[3:]
OUT = args[0] if args and not args[0].startswith('--') else 'out.mp4'
ONLY = None; PNG_DIR = None
if '--frames' in args: ONLY = [int(v) for v in args[args.index('--frames') + 1].split(',')]
if '--png' in args: PNG_DIR = args[args.index('--png') + 1]

W = 1080; S = 2; CW = W * S
FPS = 30; DUR = 5.0; NF = int(DUR * FPS)
SUB = 10; SHUTTER = 0.5  # 180-degree shutter

BG = np.array([13, 13, 15], np.float32)
INK = (243, 239, 230); MUTE = (139, 135, 127); ACC = (255, 91, 31)

big = ImageFont.truetype(f'{FONT_IT}/inter-tight-latin-800-normal.woff', 206 * S)
mid = ImageFont.truetype(f'{FONT_IT}/inter-tight-latin-500-normal.woff', 116 * S)
mono = ImageFont.truetype(f'{FONT_JB}/jetbrains-mono-latin-500-normal.woff', 24 * S)
mono_s = ImageFont.truetype(f'{FONT_JB}/jetbrains-mono-latin-500-normal.woff', 21 * S)

# ---------- easing ----------
clamp = lambda x, a=0.0, b=1.0: min(b, max(a, x))
prog = lambda t, s, d: clamp((t - s) / d)
out_expo = lambda x: 1.0 if x >= 1 else 1 - 2 ** (-10 * x)
out_cubic = lambda x: 1 - (1 - x) ** 3
in_out_cubic = lambda x: 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def spring(x, f=18, z=7):
    return 0.0 if x <= 0 else 1 - math.exp(-z * x) * math.cos(f * x)

# ---------- layout (1080 units) ----------
LEFT = 104
EB_BASE = 284; L1_BASE = 494; L2_BASE = 638; L3_BASE = 828
ST_TEXT_BASE = 944; BAR_Y = 973; BAR_X0, BAR_X1 = 110, 970

def char_xs(text, font, track):
    """x offsets (2x px) of each char with kerning + tracking."""
    return [font.getlength(text[:i]) + i * track for i in range(len(text))]

def sprite(text, font, color, track, pad=40):
    """RGBA sprite of a word; returns (img, baseline_y_in_img, left_x_in_img)."""
    asc, desc = font.getmetrics()
    xs = char_xs(text, font, track)
    w = int(xs[-1] + font.getlength(text[-1]) + 2 * pad)
    h = asc + desc + 2 * pad
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for c, x in zip(text, xs):
        d.text((pad + x, pad + asc), c, font=font, fill=color + (255,), anchor='ls')
    return im, pad + asc, pad

# Line 1 / Line 2 words
TB = -0.045 * 206 * S; TM = -0.03 * 116 * S
w_ship = sprite('Ship', big, INK, TB)
w_it = sprite('it', big, INK, TB)
w_before = sprite('before', mid, MUTE, TM)
w_its = sprite('it’s', mid, MUTE, TM)
gap_big = 0.2 * 206 * S; gap_mid = 0.24 * 116 * S
x_ship = LEFT * S
x_it = x_ship + char_xs('Ship', big, TB)[-1] + big.getlength('p') + TB + gap_big
x_before = (LEFT + 4) * S
x_its = x_before + char_xs('before', mid, TM)[-1] + mid.getlength('e') + TM + gap_mid

# "perfect." per letter; each settles a touch crooked, on purpose. [rotate deg, y px]
PF = 'perfect.'
REST = [(-2.5, 4), (1.5, -3), (-1, 6), (3, -2), (-2, 3), (1, -5), (-3.5, 2), (0, 0)]
pf_xs = char_xs(PF, big, TB)
pf_sprites = [sprite(c, big, ACC, 0, pad=120) for c in PF]

# ---------- background ----------
yy, xx = np.mgrid[0:CW, 0:CW].astype(np.float32) / S
d1 = np.sqrt(((xx - 0.30 * W) / 900) ** 2 + ((yy - 0.55 * W) / 700) ** 2)
glow_a = 0.10 * np.clip(1 - d1 / 0.6, 0, 1) ** 2
d2 = np.sqrt(((xx - 0.5 * W) / 1200) ** 2 + ((yy - 0.5 * W) / 900) ** 2)
vig_a = 0.55 * np.clip((d2 - 0.55) / 0.45, 0, 1) ** 1.5
bg_full = BG * (1 - glow_a[..., None]) + np.array(ACC, np.float32) * glow_a[..., None]
bg_full = bg_full * (1 - vig_a[..., None])
bg_flat = np.broadcast_to(BG, bg_full.shape).astype(np.float32)
del yy, xx, d1, d2

def paste(layer, im, x, y, clip=None, alpha=1.0):
    """alpha-composite im at float (x,y) in 2x px, optionally clipped to (y0, y1)."""
    x, y = int(round(x)), int(round(y))
    sx0, sy0, sx1, sy1 = 0, 0, im.width, im.height
    if clip:
        y0, y1 = clip
        sy0 = max(sy0, y0 - y); sy1 = min(sy1, y1 - y)
    sx0 = max(sx0, -x); sy0 = max(sy0, -y)
    sx1 = min(sx1, CW - x); sy1 = min(sy1, CW - y)
    if sx1 <= sx0 or sy1 <= sy0: return
    part = im.crop((sx0, sy0, sx1, sy1))
    if alpha < 1:
        a = part.getchannel('A').point(lambda v: int(v * alpha))
        part.putalpha(a)
    layer.alpha_composite(part, (x + sx0, y + sy0))

def rise(layer, spr, x, base, t, start, dur, mask):
    im, by, lx = spr
    p = out_expo(prog(t, start, dur))
    h = mask[1] - mask[0]
    paste(layer, im, x - lx, base * S - by + (1 - p) * h * 1.1, clip=mask)

def draw_check(d, x, y, size, color, width):
    d.line([(x, y + size * .55), (x + size * .38, y + size * .9), (x + size, y + size * .1)], fill=color, width=width, joint='curve')

def frame_layers(t):
    """Return (block_layer, top_layer, glow_opacity, block_affine, shake_px)."""
    block = Image.new('RGBA', (CW, CW), (0, 0, 0, 0))
    top = Image.new('RGBA', (CW, CW), (0, 0, 0, 0))
    d = ImageDraw.Draw(block)

    # eyebrow types in, cursor blinks then fades
    eb = '// NOTE TO SELF'
    n = int(clamp((t - .15) / .04, 0, len(eb)))
    xs = char_xs(eb, mono, 0.14 * 24 * S)
    for i in range(n):
        col = ACC if i < 2 else MUTE
        d.text(((LEFT + 6) * S + xs[i], EB_BASE * S), eb[i], font=mono, fill=col + (255,), anchor='ls')
    cur_x = (LEFT + 6) * S + (xs[n] if n < len(xs) else xs[-1] + mono.getlength('F') + 0.14 * 24 * S) + 4 * S
    blink = (1.0 if int(t / .26) % 2 == 0 else 0.15) if t < 1.4 else 1 - prog(t, 1.4, .3)
    if blink > 0:
        cur = Image.new('RGBA', (12 * S, 26 * S), ACC + (int(255 * blink),))
        paste(block, cur, cur_x, (EB_BASE - 21) * S)

    # Ship it, then before it's: words rise out of masks
    m1 = ((L1_BASE - 200) * S, (L1_BASE + 56) * S)
    m2 = ((L2_BASE - 112) * S, (L2_BASE + 32) * S)
    rise(block, w_ship, x_ship, L1_BASE, t, .35, .75, m1)
    rise(block, w_it, x_it, L1_BASE, t, .50, .75, m1)
    rise(block, w_before, x_before, L2_BASE, t, 1.15, .7, m2)
    rise(block, w_its, x_its, L2_BASE, t, 1.27, .7, m2)

    # perfect. letters drop in, land a little crooked; the period punches in
    for i, c in enumerate(PF):
        im, by, lx = pf_sprites[i]
        last = i == len(PF) - 1
        s0 = 2.72 if last else 1.82 + i * .07
        x = t - s0
        if x < 0: continue
        gx = LEFT * S + pf_xs[i] - lx; gy = L3_BASE * S - by
        cw = big.getlength(c)
        if last:
            k = spring(x, 22, 9)
            if k <= 0.01: continue
            cx, cy = lx + cw / 2, by - 0.06 * 206 * S
            r = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.BICUBIC)
            paste(block, r, gx + cx - cx * k, gy + cy - cy * k, alpha=clamp(x / .06))
            continue
        k = spring(x, 17, 7.5)
        rot, ry = REST[i]
        fy, fr = -90, (14 if i % 2 else -14)
        ang = fr + (rot - fr) * k
        dy = (fy + (ry - fy) * k) * S
        piv = (lx + cw / 2, by - 0.15 * 206 * S)  # ~50% 85%
        rim = im.rotate(-ang, resample=Image.BICUBIC, center=piv)
        paste(block, rim, gx, gy + dy, alpha=clamp(x / .12))

    # status: the build ships at 82%
    so = out_cubic(prog(t, 2.95, .45))
    if so > 0:
        td = ImageDraw.Draw(top)
        a = int(255 * so)
        stx = char_xs('BUILD v0.1', mono_s, 0.12 * 21 * S)
        for c, x in zip('BUILD v0.1', stx):
            td.text((BAR_X0 * S + x, ST_TEXT_BASE * S), c, font=mono_s, fill=MUTE + (a,), anchor='ls')
        bp = out_cubic(prog(t, 3.05, 1.05)) * .82
        if t < 4.15:
            label, col = f'{round(bp * 100)}%', MUTE
            la = a
        else:
            label, col = 'SHIPPED AT 82%', ACC
            la = int(255 * clamp(prog(t, 4.15, .5) * 4))
        lx = char_xs(label, mono_s, 0.12 * 21 * S)
        lw = lx[-1] + mono_s.getlength(label[-1])
        x0 = BAR_X1 * S - lw
        for c, x in zip(label, lx):
            td.text((x0 + x, ST_TEXT_BASE * S), c, font=mono_s, fill=col + (la,), anchor='ls')
        if t >= 4.15:
            ck = 18 * S
            draw_check(td, x0 - ck - 14 * S, (ST_TEXT_BASE - 16) * S, ck, ACC + (la,), 3 * S)
        td.rectangle([BAR_X0 * S, BAR_Y * S, BAR_X1 * S, (BAR_Y + 3) * S], fill=INK + (int(0.12 * a),))
        if bp > 0:
            td.rectangle([BAR_X0 * S, BAR_Y * S, BAR_X0 * S + (BAR_X1 - BAR_X0) * S * bp, (BAR_Y + 3) * S], fill=ACC + (a,))
            # bright tick at the end of the bar where it stopped
            ex = BAR_X0 * S + (BAR_X1 - BAR_X0) * S * bp
            td.rectangle([ex - 2 * S, (BAR_Y - 6) * S, ex, (BAR_Y + 9) * S], fill=ACC + (a,))

    # slow push-in on the block
    push = in_out_cubic(prog(t, 0, DUR))
    s = 1 + push * .035
    ty = (1 - push) * 8 * S
    ox, oy = LEFT * S, 540 * S
    hit = t - 2.72
    shake = math.sin(hit * 70) * math.exp(-hit * 14) * 5 * S if 0 < hit < .35 else 0
    return block, top, out_cubic(prog(t, 0, 1.2)), (s, ox, oy, ty), shake

def comp(t):
    block, top, go, (s, ox, oy, ty), shake = frame_layers(t)
    dy = shake; dx = shake * .4
    block = block.transform((CW, CW), Image.AFFINE,
                            (1 / s, 0, ox - (ox + dx) / s, 0, 1 / s, oy - (oy + ty + dy) / s), Image.BICUBIC)
    if shake:
        top = top.transform((CW, CW), Image.AFFINE, (1, 0, -dx, 0, 1, -dy), Image.BICUBIC)
    base = bg_flat + (bg_full - bg_flat) * go
    for L in (block, top):
        arr = np.asarray(L, np.float32)
        a = arr[..., 3:4] / 255
        base = base * (1 - a) + arr[..., :3] * a
    return base

rng = np.random.default_rng(7)
grains = [rng.normal(0, 1, (W, W, 1)).astype(np.float32) for _ in range(6)]

def render(fi):
    t0 = fi / FPS
    acc = np.zeros((CW, CW, 3), np.float32)
    sub = SUB if 0 < t0 < 4.75 else 1  # nothing moves at the very start or end
    for k in range(sub):
        acc += comp(min(DUR, t0 + SHUTTER / FPS * (k / sub - .5 + .5 / sub)) if sub > 1 else t0)
    acc /= sub
    img = Image.fromarray(np.clip(acc + .5, 0, 255).astype(np.uint8)).resize((W, W), Image.LANCZOS)
    a = np.asarray(img, np.float32) + grains[(fi // 2) % len(grains)] * 3.2
    return np.clip(a + .5, 0, 255).astype(np.uint8)

if ONLY is not None:
    os.makedirs(PNG_DIR, exist_ok=True)
    for fi in ONLY:
        Image.fromarray(render(fi)).save(f'{PNG_DIR}/f{fi:04d}.png')
    sys.exit(0)

ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{W}',
                       '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
                       '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
for fi in range(NF):
    ff.stdin.write(render(fi).tobytes())
    if fi % 30 == 0: print('frame', fi, flush=True)
ff.stdin.close(); ff.wait()
print('done', OUT)
