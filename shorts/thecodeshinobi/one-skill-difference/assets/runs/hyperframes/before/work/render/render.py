#!/usr/bin/env python3
"""Render the branchsweep launch film: 1080x1080, 8 s, 30 fps -> out.mp4 (phone-first cut).

Timeline
  0.00-0.60  full-frame terminal already on screen, `branchsweep` typing
  0.45-1.30  status line, five branches drop in (3 stale)
  1.60-2.40  one sweep: stale branches turn red and get struck through
  2.50-3.20  they drop out, window closes up, "Deleted 3 stale branches"
  4.00-6.50  terminal out, brand in: mark, name, tagline, install line
  6.50-8.00  final frame, completely still

  python3 render/render.py                      # writes out.mp4 in the folder above
  python3 render/render.py --png DIR 0.5 3.6    # writes stills at those times
"""
import math
import os
import subprocess
import sys
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
S = 3            # supersampling factor
N = 1080
FPS = 30
DUR = 8.0
SETTLE = 6.5     # nothing moves after this

BG = (8, 11, 16); FG = (230, 237, 243); MUTE = (128, 141, 156); MINT = (94, 234, 212); SKY = (96, 165, 250)
GREEN = (63, 214, 143); AMBER = (245, 181, 74); RED = (255, 107, 107); LINE = (34, 43, 55)
PANEL = (15, 20, 27); EDGE = (40, 53, 70); WHITE = (255, 255, 255); TAGC = (170, 182, 196)


@lru_cache(None)
def mono(size, w=400):
    return ImageFont.truetype(f'{HERE}/fonts/jetbrains-mono-latin-{w}-normal.woff', round(size * S))


@lru_cache(None)
def inter(size, w):
    return ImageFont.truetype(f'{HERE}/fonts/inter-latin-{w}-normal.woff', round(size * S))


def clamp(x, a=0.0, b=1.0): return min(b, max(a, x))
def prog(t, a, b): return clamp((t - a) / (b - a))
def eo(x): return 1 - (1 - x) ** 3
def eio(x): return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def eob(x): c1 = 1.5; c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
def lerp(a, b, x): return a + (b - a) * x
def mix(c1, c2, x): return tuple(round(lerp(a, b, x)) for a, b in zip(c1, c2))
def P(v): return int(round(v * S))
def new(w, h): return Image.new('RGBA', (max(1, P(w)), max(1, P(h))), (0, 0, 0, 0))
def tw(font, s): return font.getlength(s) / S


def fade(img, op):
    if op >= 0.999:
        return img
    r, g, b, a = img.split()
    return Image.merge('RGBA', (r, g, b, a.point(lambda v: int(v * op + .5))))


def comp(dst, src, x, y, op=1.0):
    """Alpha-composite src onto dst at canvas pixel (x, y), with opacity; clips at all edges."""
    if op <= 0.003:
        return
    x, y = int(round(x)), int(round(y))
    sx, sy = max(0, -x), max(0, -y)
    if sx >= src.width or sy >= src.height or x >= dst.width or y >= dst.height:
        return
    if sx or sy:
        src = src.crop((sx, sy, src.width, src.height)); x += sx; y += sy
    dst.alpha_composite(fade(src, op), (x, y))


def runs(d, x, y, parts):
    """Draw text runs left to right, vertically centred on y (1x coords). Returns end x."""
    for s, f, c in parts:
        d.text((P(x), P(y)), s, font=f, fill=c, anchor='lm')
        x += tw(f, s)
    return x


def rrect(d, box, r, **kw):
    d.rounded_rectangle([P(box[0]), P(box[1]), P(box[2]) - 1, P(box[3]) - 1], radius=P(r), **kw)


# ---------------------------------------------------------------- background (1x, numpy)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + .5
dist = np.hypot(xx - N / 2, yy - N / 2)
far = math.hypot(N / 2, N / 2)
gridmask = np.clip((0.8 * far - dist) / (0.45 * far), 0, 1)
gridlines = (((xx - .5) % 54) < 1) | (((yy - .5) % 54) < 1)
BASE = np.empty((N, N, 3), np.float32); BASE[:] = BG
BASE += (gridlines * gridmask)[..., None] * (255 * .025 * .5)
VIG = (1 - .5 * np.clip((dist / far - .6) / .4, 0, 1) ** 1.4)[..., None]
DITHER = np.random.default_rng(7).uniform(-.6, .6, (N, N))[..., None]   # fixed, so held frames stay identical


def glow_sprite(size, a0):
    g = np.mgrid[0:size, 0:size].astype(np.float32) + .5
    r = np.hypot(g[0] - size / 2, g[1] - size / 2) / (size / 2)
    x = np.clip(1 - r / .95, 0, 1)
    return (a0 * x * x * (3 - 2 * x))[..., None]


G1, G2 = glow_sprite(820, .22), glow_sprite(880, .20)


def add_glow(img, spr, color, x, y):
    x, y = int(round(x)), int(round(y)); h, w = spr.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(N, x + w), min(N, y + h)
    if x0 >= x1 or y0 >= y1:
        return
    a = spr[y0 - y:y1 - y, x0 - x:x1 - x]
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a) + np.array(color, np.float32) * a


def background(t):
    t = min(t, SETTLE)
    img = BASE.copy()
    add_glow(img, G1, MINT, -260 + math.sin(t * .5) * 30, -300 + t * 8)
    add_glow(img, G2, SKY, 520 - t * 10, 520 + math.cos(t * .6) * 25)
    return img


# ---------------------------------------------------------------- terminal (fills the frame)
TW, TH, M = 1000, 960, 150          # terminal size; layer margin for its shadow
BX = 56                             # body left padding
BODY_W = TW - 2 * BX
ROW_H, ROWS_Y = 92, 296
CMD = 'branchsweep'
BRANCHES = [
    ('main',               '2 hours',  False),
    ('fix/old-login',      '94 days',  True),
    ('wip/dark-mode',      '211 days', True),
    ('release/3.0',        '1 day',    False),
    ('spike/graphql',      '163 days', True),
]
STALE_K = {}
for i, b in enumerate(BRANCHES):
    if b[2]:
        STALE_K[i] = len(STALE_K)
DIV_Y = ROWS_Y + ROW_H * len(BRANCHES) + 34     # divider above the result line


def make_term_static():
    L = new(TW + 2 * M, TH + 2 * M)
    sh = new(TW + 2 * M, TH + 2 * M)
    rrect(ImageDraw.Draw(sh), (M + 10, M + 40, M + TW - 10, M + TH + 16), 26, fill=(0, 0, 0, 190))
    L.alpha_composite(sh.filter(ImageFilter.GaussianBlur(P(40))))
    mask = Image.new('L', L.size, 0)
    rrect(ImageDraw.Draw(mask), (M, M, M + TW, M + TH), 26, fill=248)
    grad = np.zeros((L.height, L.width, 3), np.float32)
    ramp = np.clip((np.arange(L.height) - P(M)) / P(TH), 0, 1)[:, None]
    for c in range(3):
        grad[..., c] = lerp((21, 27, 37)[c], (13, 17, 23)[c], ramp)
    panel = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA'); panel.putalpha(mask)
    L.alpha_composite(panel)
    d = ImageDraw.Draw(L)
    rrect(d, (M, M, M + TW, M + TH), 26, outline=LINE + (255,), width=S)
    d.rectangle([P(M), P(M + 76), P(M + TW) - 1, P(M + 76) + S - 1], fill=LINE)
    for k in range(3):
        cx, cy = M + 40 + k * 32, M + 38
        d.ellipse([P(cx - 9), P(cy - 9), P(cx + 9), P(cy + 9)], fill=((255, 95, 87), (254, 188, 46), (40, 200, 64))[k])
    d.text((P(M + TW / 2), P(M + 38)), '~/acme-web', font=mono(28), fill=MUTE, anchor='mm')
    d.rectangle([P(M + BX), P(M + DIV_Y), P(M + TW - BX), P(M + DIV_Y) + S - 1], fill=LINE)
    return L


def make_beam(height):
    W_, H_ = 240, height + 60
    b = new(W_, H_)
    for a, wd, blur in ((.20 * 255, 56, 70), (.6 * 255, 14, 20)):
        g = new(W_, H_)
        ImageDraw.Draw(g).rounded_rectangle([P(120 - wd / 2), P(30), P(120 + wd / 2), P(H_ - 30)], radius=P(wd / 2), fill=MINT + (int(a),))
        b.alpha_composite(g.filter(ImageFilter.GaussianBlur(P(blur / 2))))
    core = np.zeros((P(H_), P(W_), 4), np.uint8)
    hh = P(height); y0 = P(30)
    for yv in range(hh):
        u = yv / hh
        col = mix(MINT, WHITE, 1 - abs(u - .5) * 2) if .12 < u < .88 else MINT
        al = clamp(min(u, 1 - u) / .12)
        core[y0 + yv, P(117):P(123)] = col + (int(255 * al),)
    b.alpha_composite(Image.fromarray(core, 'RGBA'))
    return b


TERM_STATIC = make_term_static()
BEAM_H = ROW_H * len(BRANCHES) + 20
BEAM = make_beam(BEAM_H)


def chevron(d, x, y, c, s=1.0):
    d.line([(P(x + 2 * s), P(y - 14 * s)), (P(x + 15 * s), P(y)), (P(x + 2 * s), P(y + 14 * s))], fill=c, width=P(5 * s), joint='curve')


def row_sprite(i, t, beam_x):
    name, age, stale = BRANCHES[i]
    spr = new(BODY_W, ROW_H); d = ImageDraw.Draw(spr); yc = ROW_H / 2
    f, fa = mono(42), mono(34)
    hit = clamp((beam_x - 40) / (tw(f, name) + 10)) if stale else 0
    if not stale:
        k = prog(t, 2.9, 3.6)
        if 0 < k < 1:
            rrect(d, (-14, 8, BODY_W + 14, ROW_H - 8), 14, fill=GREEN + (int(30 * math.sin(k * math.pi)),))
    dot = (RED if hit >= 1 else AMBER) if stale else GREEN
    d.ellipse([P(2), P(yc - 9), P(20), P(yc + 9)], fill=dot)
    d.text((P(44), P(yc)), name, font=f, fill=mix(FG, RED, hit) if stale else FG, anchor='lm')
    if hit > 0:
        w = (tw(f, name) + 16) * hit
        d.rectangle([P(36), P(yc) - P(1.6), P(36 + w), P(yc) + P(1.6)], fill=RED)
    agec = (mix(AMBER, RED, hit) if stale else MUTE)
    d.text((P(BODY_W), P(yc)), age, font=fa, fill=agec, anchor='rm')
    return spr


def collapse(i, t):
    """(fade, shrink) progress for a stale row: it fades and drops out first, then its slot closes."""
    if i not in STALE_K:
        return 0.0, 0.0
    a = 2.5 + STALE_K[i] * .1
    return eo(prog(t, a, a + .3)), eio(prog(t, a + .12, a + .55))


def shrink_at(t):
    return ROW_H * sum(collapse(i, t)[1] for i in range(len(BRANCHES)))


def term_frame(t):
    shrink = shrink_at(t)
    cut, gap = P(M + 420), P(shrink)
    W_, H_ = TERM_STATIC.size
    L = Image.new('RGBA', TERM_STATIC.size, (0, 0, 0, 0))
    L.paste(TERM_STATIC.crop((0, 0, W_, cut)), (0, 0))
    L.paste(TERM_STATIC.crop((0, cut + gap, W_, H_)), (0, cut))
    d = ImageDraw.Draw(L)
    ox = M + BX
    # prompt: typing starts on frame 0
    yc = M + 156
    chevron(d, ox, yc, MINT, 1.25)
    n = min(len(CMD), 1 + int(t / .05))
    x = runs(d, ox + 46, yc, [(CMD[:n], mono(60, 600), FG)])
    if t < .6:
        d.rectangle([P(x + 6), P(yc - 32), P(x + 36), P(yc + 32)], fill=MINT)
    # status line
    if t >= .45:
        s = new(BODY_W, 60); sd = ImageDraw.Draw(s); sy = 30; f = mono(32)
        if t < .62:
            a0 = (t * 720) % 360
            sd.arc([P(2), P(sy - 12), P(26), P(sy + 12)], a0, a0 + 270, fill=MINT, width=P(3.5))
            runs(sd, 44, sy, [('scanning…', f, MUTE)])
        else:
            sd.ellipse([P(5), P(sy - 8), P(21), P(sy + 8)], fill=MINT)
            runs(sd, 44, sy, [('5 branches · ', f, MUTE), ('3 untouched 60+ days', f, AMBER)])
        comp(L, s, P(ox), P(M + 206), eo(prog(t, .45, .6)))
    # rows
    bp = prog(t, 1.6, 2.4)
    beam_x = lerp(-60, BODY_W + 60, eio(bp))
    y = 0.0
    for i in range(len(BRANCHES)):
        rv = eo(prog(t, .6 + i * .08, .95 + i * .08))
        fo, hs = collapse(i, t)
        op = rv * (1 - fo)
        if op > .003:
            comp(L, row_sprite(i, t, beam_x), P(ox + (1 - rv) * -30), P(M + ROWS_Y + y + (1 - rv) * 14 + fo * 40), op)
        y += ROW_H * (1 - hs)
    if 0 < bp < 1:
        comp(L, BEAM, P(ox + beam_x - 120), P(M + ROWS_Y - 10 - 30), math.sin(bp * math.pi) ** .35)
    # result line
    sp = eo(prog(t, 2.75, 3.1))
    if sp > 0:
        s = new(BODY_W, 100); sd = ImageDraw.Draw(s); sy = 50
        sd.line([(P(2), P(sy)), (P(14), P(sy + 12)), (P(36), P(sy - 13))], fill=GREEN, width=P(5.5), joint='curve')
        f, fb = mono(44), mono(44, 600)
        runs(sd, 62, sy, [('Deleted ', f, FG), ('3', fb, GREEN), (' stale branches', f, FG)])
        comp(L, s, P(ox), P(M + DIV_Y + 22 - shrink + (1 - sp) * 16), sp)
    return L, shrink


# ---------------------------------------------------------------- brand
MARK_K = 4
MARK_SIZE, MARK_CY = 176, 300


def mark_sprite(t):
    K = MARK_K; sz = 150 * K
    img = Image.new('RGBA', (sz, sz), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.rounded_rectangle([3 * K, 3 * K, 147 * K, 147 * K], radius=36 * K, fill=PANEL, outline=EDGE, width=2 * K)

    def grad(x, y): return mix(MINT, SKY, clamp((x + y - 60) / 160))

    def stamp(pts, frac, width, colfn):
        k = int(len(pts) * frac); r = width / 2
        for x, y in pts[:k]:
            c = colfn(x, y); d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=c)

    def cubic(p0, p1, p2, p3, n):
        return [tuple((1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * e
                      for a, b, c, e in zip(p0, p1, p2, p3)) for u in (i / (n - 1) for i in range(n))]

    def quad(p0, p1, p2, n):
        return [tuple((1 - u) ** 2 * a + 2 * (1 - u) * u * b + u * u * c for a, b, c in zip(p0, p1, p2))
                for u in (i / (n - 1) for i in range(n))]

    trunk = [(52, 112 - 74 * i / 299) for i in range(300)]
    branch = cubic((52, 92), (52, 70), (98, 74), (98, 50), 300)
    stamp(trunk, eo(prog(t, 4.3, 4.7)), 9, grad)
    stamp(branch, eo(prog(t, 4.45, 4.85)), 9, grad)
    stamp(quad((80, 118), (104, 112), (118, 92), 200), eo(prog(t, 4.75, 5.05)), 5, lambda x, y: (230, 237, 243, 230))
    stamp(quad((90, 128), (114, 120), (126, 104), 200), eo(prog(t, 4.82, 5.12)), 4, lambda x, y: (230, 237, 243, 128))
    for i, (cx, cy, c) in enumerate(((52, 38, MINT), (52, 112, MINT), (98, 46, SKY))):
        s = eob(prog(t, 4.35 + i * .1, 4.7 + i * .1))
        if s > 0:
            ro, ri = 14.5 * s, 7.5 * s
            d.ellipse([(cx - ro) * K, (cy - ro) * K, (cx + ro) * K, (cy + ro) * K], fill=c)
            d.ellipse([(cx - ri) * K, (cy - ri) * K, (cx + ri) * K, (cy + ri) * K], fill=PANEL)
    return img


WORD = 'branchsweep'
TARGET_W = 960
_f100 = inter(100, 800)
_w100 = tw(_f100, WORD) - .04 * 100 * (len(WORD) - 1)
WSIZE = int(100 * TARGET_W / _w100)
WF = inter(WSIZE, 800)
TRACK = -.04 * WSIZE
WORD_W = tw(WF, WORD) + TRACK * (len(WORD) - 1)
WORD_X0 = 540 - WORD_W / 2
BASELINE = 560
PAD = 50
ASC = int(WSIZE * .8)


def make_letters():
    xs = [WORD_X0 + tw(WF, WORD[:i]) + TRACK * i for i in range(len(WORD))]
    sweep_x0, sweep_x1 = xs[6], xs[-1] + tw(WF, 'p')
    out = []
    for i, ch in enumerate(WORD):
        w = tw(WF, ch) + 2 * PAD; h = WSIZE + 2 * PAD
        mask = Image.new('L', (P(w), P(h)), 0)
        ImageDraw.Draw(mask).text((P(PAD), P(PAD + ASC)), ch, font=WF, fill=255, anchor='ls')
        if i < 6:
            spr = Image.new('RGBA', mask.size, FG + (0,))
        else:
            gx = (xs[i] - PAD + (np.arange(mask.width) + .5) / S - sweep_x0) / (sweep_x1 - sweep_x0)
            gx = np.clip(gx, 0, 1)[None, :, None]
            row = np.array(MINT, np.float32) * (1 - gx) + np.array(SKY, np.float32) * gx
            arr = np.repeat(row, mask.height, axis=0).astype(np.uint8)
            spr = Image.fromarray(arr, 'RGB').convert('RGBA')
        spr.putalpha(mask)
        out.append((spr, xs[i] - PAD, BASELINE - ASC - PAD))
    return out


LETTERS = make_letters()

TAGLINE = 'Delete stale git branches in one command.'
TAG_SIZE, TAG_CY = 38, 652

INSTALL = 'npm i -g branchsweep'
IF, IFB = mono(50), mono(50, 600)
PILL_W = 48 + tw(IFB, '$') + 26 + tw(IF, INSTALL) + 48
PILL_H, PILL_PAD, PILL_CY = 118, 70, 800


def make_pill_base():
    w, h = PILL_W + 2 * PILL_PAD, PILL_H + 2 * PILL_PAD
    base = new(w, h)
    sh = new(w, h)
    rrect(ImageDraw.Draw(sh), (PILL_PAD, PILL_PAD + 20, PILL_PAD + PILL_W, PILL_PAD + PILL_H + 20), 24, fill=(0, 0, 0, 120))
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(P(26))))
    d = ImageDraw.Draw(base)
    rrect(d, (PILL_PAD, PILL_PAD, PILL_PAD + PILL_W, PILL_PAD + PILL_H), 24, fill=(17, 23, 31, 245), outline=(52, 70, 92), width=P(1.5))
    mask = Image.new('L', base.size, 0)
    rrect(ImageDraw.Draw(mask), (PILL_PAD + 1, PILL_PAD + 1, PILL_PAD + PILL_W - 1, PILL_PAD + PILL_H - 1), 23, fill=255)
    return base, np.asarray(mask, np.float32) / 255


PILL_BASE, PILL_MASK = make_pill_base()


def pill_sprite(t):
    img = PILL_BASE.copy(); d = ImageDraw.Draw(img)
    yc = PILL_PAD + PILL_H / 2
    x = runs(d, PILL_PAD + 48, yc, [('$', IFB, MINT)]) + 26
    n = int(clamp((t - 5.55) / .5) * len(INSTALL))
    runs(d, x, yc, [(INSTALL[:n], IF, FG)])
    sh = prog(t, 6.05, 6.45)
    if 0 < sh < 1:
        cx = PILL_PAD + lerp(-80, PILL_W + 80, eio(sh))
        xs = (np.arange(img.width) + .5) / S
        band = np.clip(1 - np.abs(xs - cx) / 70, 0, 1)[None, :] * .12 * PILL_MASK
        layer = np.zeros((img.height, img.width, 4), np.uint8)
        layer[..., :3] = 255; layer[..., 3] = (band * 255).astype(np.uint8)
        img.alpha_composite(Image.fromarray(layer, 'RGBA'))
    return img


def draw_brand(fg, t):
    mk = eob(prog(t, 4.25, 4.85))
    mop = clamp(prog(t, 4.25, 4.55))
    if mop > 0:
        m = mark_sprite(t)
        size = max(2, P(MARK_SIZE * lerp(.6, 1, mk)))
        m = m.resize((size, size), Image.LANCZOS)
        ang = (1 - mk) * 12
        if abs(ang) > .01:
            m = m.rotate(ang, Image.BICUBIC, expand=True)
        comp(fg, m, P(540) - m.width / 2, P(MARK_CY) - m.height / 2, mop)
    for i, (spr, x, y) in enumerate(LETTERS):
        p = eo(prog(t, 4.45 + i * .03, 4.95 + i * .03))
        if p <= 0:
            continue
        s = spr.filter(ImageFilter.GaussianBlur(P((1 - p) * 10))) if p < 1 else spr
        comp(fg, s, P(x), P(y + (1 - p) * 60), p)
    tg = eo(prog(t, 5.05, 5.45))
    if tg > 0:
        f = inter(TAG_SIZE, 500)
        s = new(tw(f, TAGLINE) + 20, 70)
        ImageDraw.Draw(s).text((P(10), P(35)), TAGLINE, font=f, fill=TAGC, anchor='lm')
        comp(fg, s, P(540) - s.width / 2, P(TAG_CY - 35 + (1 - tg) * 18), tg)
    ins = eo(prog(t, 5.3, 5.7))
    if ins > 0:
        p = pill_sprite(t)
        sc = .96 + .04 * ins
        if sc < .999:
            p = p.resize((round(p.width * sc), round(p.height * sc)), Image.BICUBIC)
        comp(fg, p, P(540) - p.width / 2, P(PILL_CY + (1 - ins) * 24) - p.height / 2, ins)


# ---------------------------------------------------------------- frame
def frame(t):
    bg = background(t)
    fg = Image.new('RGBA', (N * S, N * S), (0, 0, 0, 0))
    tout = eio(prog(t, 3.95, 4.55))
    if tout < .997:
        tin = eo(prog(t, 0, .5))
        sc = (1.035 - .035 * tin) * (1 - .12 * tout)
        L, shrink = term_frame(t)
        L = L.resize((round(L.width * sc), round(L.height * sc)), Image.BICUBIC)
        if tout > 0:
            L = L.filter(ImageFilter.GaussianBlur(P(tout * 16)))
        cx, cy = (M + TW / 2) * S * sc, (M + (TH - shrink) / 2) * S * sc
        comp(fg, L, P(540) - cx, P(540 - tout * 30) - cy, 1 - tout)
    if t >= 4.2:
        draw_brand(fg, t)
    small = fg.convert('RGBa').resize((N, N), Image.LANCZOS).convert('RGBA')
    a = np.asarray(small, np.float32) / 255
    out = bg * (1 - a[..., 3:]) + a[..., :3] * 255 * a[..., 3:]
    out *= VIG
    out += DITHER
    return np.clip(out + .5, 0, 255).astype(np.uint8)


def main():
    args = sys.argv[1:]
    if args and args[0] == '--png':
        os.makedirs(args[1], exist_ok=True)
        for ts in args[2:]:
            Image.fromarray(frame(float(ts))).save(os.path.join(args[1], f't{float(ts):05.2f}.png'))
        return
    out = os.path.join(ROOT, 'out.mp4')
    n = int(round(DUR * FPS))
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{N}x{N}',
                           '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
                           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    held = None
    for i in range(n):
        t = i / FPS
        if t >= SETTLE and held is not None:
            ff.stdin.write(held); continue
        buf = frame(t).tobytes()
        if t >= SETTLE:
            held = buf
        ff.stdin.write(buf)
        if i % 30 == 0:
            print(f'frame {i}/{n}', flush=True)
    ff.stdin.close(); ff.wait()
    print('wrote', out)


if __name__ == '__main__':
    main()
