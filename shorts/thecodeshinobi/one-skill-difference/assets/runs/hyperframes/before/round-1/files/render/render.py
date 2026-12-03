#!/usr/bin/env python3
"""Render the branchsweep launch film: 1080x1080, 8 s, 30 fps -> out.mp4.

Same design and timeline as index.html, drawn with Pillow on a supersampled canvas.
  python3 render/render.py                      # writes out.mp4 next to index.html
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

BG = (8, 11, 16); FG = (230, 237, 243); MUTE = (110, 123, 138); MINT = (94, 234, 212); SKY = (96, 165, 250)
GREEN = (63, 214, 143); AMBER = (245, 181, 74); RED = (255, 107, 107); LINE = (29, 37, 48)
PANEL = (15, 20, 27); EDGE = (36, 48, 64); WHITE = (255, 255, 255); TAGC = (154, 167, 181)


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
gridmask = np.clip((0.75 * far - dist) / (0.45 * far), 0, 1)
gridlines = (((xx - .5) % 54) < 1) | (((yy - .5) % 54) < 1)
BASE = np.empty((N, N, 3), np.float32); BASE[:] = BG
BASE += (gridlines * gridmask)[..., None] * (255 * .025 * .5)
VIG = (1 - .55 * np.clip((dist / far - .55) / .45, 0, 1) ** 1.4)[..., None]


def glow_sprite(size, a0):
    g = np.mgrid[0:size, 0:size].astype(np.float32) + .5
    r = np.hypot(g[0] - size / 2, g[1] - size / 2) / (size / 2)
    x = np.clip(1 - r / .95, 0, 1)
    return (a0 * x * x * (3 - 2 * x))[..., None]          # smoothstep falloff ~ CSS gradient + blur


RNG = np.random.default_rng(7)
G1, G2 = glow_sprite(760, .22), glow_sprite(820, .20)


def add_glow(img, spr, color, x, y):
    x, y = int(round(x)), int(round(y)); h, w = spr.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(N, x + w), min(N, y + h)
    if x0 >= x1 or y0 >= y1:
        return
    a = spr[y0 - y:y1 - y, x0 - x:x1 - x]
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a) + np.array(color, np.float32) * a


def background(t):
    img = BASE.copy()
    add_glow(img, G1, MINT, -220 + math.sin(t * .5) * 30, -260 + t * 8)
    add_glow(img, G2, SKY, 540 - t * 10, 560 + math.cos(t * .6) * 25)
    return img


# ---------------------------------------------------------------- terminal
TW, TH, M = 900, 780, 170          # terminal size and layer margin (for its shadow)
BX, ROWS_Y = 44, 182               # body left, rows top (terminal coords)
CMD = 'branchsweep --older-than 60d'
BRANCHES = [
    ('main', '2h ago', 'protected'),
    ('feat/checkout-v3', '3d ago', 'active'),
    ('fix/login-redirect', '94d ago', 'stale'),
    ('wip/dark-mode', '211d ago', 'stale'),
    ('release/3.0', '1d ago', 'active'),
    ('spike/graphql', '163d ago', 'stale'),
    ('hotfix/2.4.1', '402d ago', 'stale'),
    ('test/flaky-ci', '127d ago', 'stale'),
    ('chore/deps-bump', '88d ago', 'stale'),
]
KIND = {'protected': SKY, 'active': GREEN, 'stale': AMBER}
STALE_K = {}
for i, b in enumerate(BRANCHES):
    if b[2] == 'stale':
        STALE_K[i] = len(STALE_K)


def make_term_static():
    L = new(TW + 2 * M, TH + 2 * M)
    sh = new(TW + 2 * M, TH + 2 * M)
    rrect(ImageDraw.Draw(sh), (M + 10, M + 50, M + TW - 10, M + TH + 20), 22, fill=(0, 0, 0, 170))
    L.alpha_composite(sh.filter(ImageFilter.GaussianBlur(P(48))))
    # panel with vertical gradient
    mask = Image.new('L', L.size, 0)
    rrect(ImageDraw.Draw(mask), (M, M, M + TW, M + TH), 22, fill=245)
    grad = np.zeros((L.height, L.width, 3), np.float32)
    ramp = np.clip((np.arange(L.height) - P(M)) / P(TH), 0, 1)[:, None]
    for c in range(3):
        grad[..., c] = lerp((20, 26, 35)[c], (13, 17, 23)[c], ramp)
    panel = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA'); panel.putalpha(mask)
    L.alpha_composite(panel)
    d = ImageDraw.Draw(L)
    rrect(d, (M, M, M + TW, M + TH), 22, outline=LINE + (255,), width=S)
    d.rectangle([P(M), P(M + 58), P(M + TW) - 1, P(M + 58) + S - 1], fill=LINE)
    for k in range(3):
        cx, cy = M + 29 + k * 24, M + 29
        d.ellipse([P(cx - 7), P(cy - 7), P(cx + 7), P(cy + 7)], fill=(42, 50, 61))
    d.text((P(M + TW / 2), P(M + 29)), '~/acme-web — zsh', font=mono(17), fill=MUTE, anchor='mm')
    d.rectangle([P(M + BX), P(M + 676), P(M + TW - BX), P(M + 676) + S - 1], fill=LINE)
    return L


def make_beam():
    W_, H_ = 200, 500
    b = new(W_, H_)
    for a, wd, blur in ((.18 * 255, 40, 60), (.55 * 255, 10, 18)):
        g = new(W_, H_)
        ImageDraw.Draw(g).rounded_rectangle([P(100 - wd / 2), P(25), P(100 + wd / 2), P(475)], radius=P(wd / 2), fill=MINT + (int(a),))
        b.alpha_composite(g.filter(ImageFilter.GaussianBlur(P(blur / 2))))
    core = np.zeros((P(H_), P(W_), 4), np.uint8)
    hh = P(450); y0 = P(25)
    for yv in range(hh):
        u = yv / hh
        col = mix(MINT, WHITE, 1 - abs(u - .5) * 2) if .15 < u < .85 else MINT
        al = clamp(min(u, 1 - u) / .15)
        core[y0 + yv, P(98):P(102)] = col + (int(255 * al),)
    b.alpha_composite(Image.fromarray(core, 'RGBA'))
    return b


TERM_STATIC = make_term_static()
BEAM = make_beam()


def chevron(d, x, y, c):
    d.line([(P(x + 2), P(y - 9)), (P(x + 10), P(y)), (P(x + 2), P(y + 9))], fill=c, width=P(3.4), joint='curve')


def tag_pill(d, right, yc, label, c):
    f = mono(16, 600); sp = 16 * .08
    label = label.upper()
    w = sum(tw(f, ch) for ch in label) + sp * (len(label) - 1) + 24
    rrect(d, (right - w, yc - 15, right, yc + 15), 8, outline=c, width=S, fill=c + (18,))
    x = right - w + 12
    for ch in label:
        d.text((P(x), P(yc + .5)), ch, font=f, fill=c, anchor='lm'); x += tw(f, ch) + sp


def row_sprite(i, t, beam_x):
    name, age, kind = BRANCHES[i]
    spr = new(812, 46); d = ImageDraw.Draw(spr); yc = 23
    f = mono(23)
    stale = kind == 'stale'
    hit = clamp((beam_x - 34) / tw(f, name)) if stale else 0
    if not stale:
        k = prog(t, 4.55, 5.1)
        if 0 < k < 1:
            rrect(d, (0, 2, 812, 44), 10, fill=GREEN + (int(26 * math.sin(k * math.pi)),))
    c = RED if hit >= 1 else KIND[kind]
    d.ellipse([P(0), P(yc - 5), P(10), P(yc + 5)], fill=c)
    d.text((P(34), P(yc)), name, font=f, fill=mix(FG, RED, hit) if stale else FG, anchor='lm')
    if hit > 0:
        w = (tw(f, name) + 12) * hit
        d.rectangle([P(28), P(yc) - S, P(28 + w), P(yc) + S - 1], fill=RED)
    d.text((P(636), P(yc)), age, font=f, fill=MUTE, anchor='rm')
    tag_pill(d, 812, yc, 'deleted' if hit >= 1 else kind, c)
    return spr


def collapse(i, t):
    """(fade, shrink) progress for a stale row: it fades and slides out first, then its slot closes."""
    if i not in STALE_K:
        return 0.0, 0.0
    a = 3.95 + STALE_K[i] * .09
    return eo(prog(t, a, a + .28)), eio(prog(t, a + .1, a + .5))


def shrink_at(t):
    return 46 * sum(collapse(i, t)[1] for i in range(len(BRANCHES)))


def term_frame(t):
    shrink = shrink_at(t)
    cut, gap = P(M + 400), P(shrink)
    W_, H_ = TERM_STATIC.size
    L = Image.new('RGBA', TERM_STATIC.size, (0, 0, 0, 0))
    L.paste(TERM_STATIC.crop((0, 0, W_, cut)), (0, 0))
    L.paste(TERM_STATIC.crop((0, cut + gap, W_, H_)), (0, cut))
    d = ImageDraw.Draw(L)
    ox = M + BX
    # prompt
    yc = M + 112
    chevron(d, ox, yc, MINT)
    n = int(clamp((t - .55) / .85) * len(CMD))
    x = runs(d, ox + 28, yc, [('acme-web ', mono(25), SKY), (CMD[:n], mono(25), FG)])
    typing = .55 < t < 1.45
    if t < 1.6 and (typing or int(t * 2.4) % 2 == 0):
        d.rectangle([P(x + 2), P(yc - 14), P(x + 15), P(yc + 14)], fill=FG)
    # scan line
    if t >= 1.6:
        s = new(812, 46); sd = ImageDraw.Draw(s); sy = 23; f = mono(21)
        if t < 2.05:
            a0 = (t * 720) % 360
            sd.arc([P(2), P(sy - 8), P(18), P(sy + 8)], a0, a0 + 270, fill=MINT, width=P(2.6))
            runs(sd, 30, sy, [('scanning 9 local branches…', f, MUTE)])
        else:
            sd.ellipse([P(5), P(sy - 6), P(17), P(sy + 6)], fill=MINT)
            runs(sd, 30, sy, [('9 branches · ', f, MUTE), ('6 stale', f, AMBER), (' (no commits in 60 days)', f, MUTE)])
        comp(L, s, P(ox), P(M + 132), eo(prog(t, 1.6, 1.8)))
    # rows
    bp = prog(t, 3.15, 3.85)
    beam_x = lerp(-40, 860, eio(bp))
    y = 0.0
    for i in range(len(BRANCHES)):
        rv = eo(prog(t, 2.05 + i * .085, 2.4 + i * .085))
        fo, hs = collapse(i, t)
        op = rv * (1 - fo)
        if op > .003:
            comp(L, row_sprite(i, t, beam_x), P(ox + (1 - rv) * -24 + fo * -70), P(M + ROWS_Y + y), op)
        y += 46 * (1 - hs)
    if 0 < bp < 1:
        comp(L, BEAM, P(ox + beam_x + 2 - 100), P(M + ROWS_Y - 10 - 25), math.sin(bp * math.pi) ** .4)
    # summary
    sp = eo(prog(t, 4.05, 4.3))
    if sp > 0:
        deleted = sum(1 for k in STALE_K.values() if t >= 4.15 + k * .09 + .03)
        s = new(812, 64); sd = ImageDraw.Draw(s); sy = 32
        sd.line([(P(2), P(sy)), (P(9), P(sy + 7)), (P(22), P(sy - 8))], fill=GREEN, width=P(3.4), joint='curve')
        f, fb = mono(24), mono(24, 600)
        runs(sd, 40, sy, [('Deleted ', f, FG), (str(deleted), fb, WHITE),
                          (f" stale branch{'' if deleted == 1 else 'es'} · kept 3 · ", f, FG), ('0.4s', f, MUTE)])
        comp(L, s, P(ox), P(M + 696 - shrink + (1 - sp) * 12), sp)
    return L


# ---------------------------------------------------------------- brand
MARK_K = 4      # mark is drawn at its own higher supersampling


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
    stamp(trunk, eo(prog(t, 6.0, 6.45)), 9, grad)
    stamp(branch, eo(prog(t, 6.2, 6.65)), 9, grad)
    stamp(quad((80, 118), (104, 112), (118, 92), 200), eo(prog(t, 6.55, 6.85)), 5, lambda x, y: (230, 237, 243, 230))
    stamp(quad((90, 128), (114, 120), (126, 104), 200), eo(prog(t, 6.62, 6.92)), 4, lambda x, y: (230, 237, 243, 128))
    for i, (cx, cy, c) in enumerate(((52, 38, MINT), (52, 112, MINT), (98, 46, SKY))):
        s = eob(prog(t, 6.1 + i * .12, 6.45 + i * .12))
        if s > 0:
            ro, ri = 14.5 * s, 7.5 * s
            d.ellipse([(cx - ro) * K, (cy - ro) * K, (cx + ro) * K, (cy + ro) * K], fill=c)
            d.ellipse([(cx - ri) * K, (cy - ri) * K, (cx + ri) * K, (cy + ri) * K], fill=PANEL)
    return img


WORD = 'branchsweep'
WF = inter(118, 800)
TRACK = -.045 * 118
WORD_W = tw(WF, WORD) + TRACK * (len(WORD) - 1)
WORD_X0 = 540 - WORD_W / 2
BASELINE = 560
PAD = 40


def make_letters():
    xs = [WORD_X0 + tw(WF, WORD[:i]) + TRACK * i for i in range(len(WORD))]
    sweep_x0, sweep_x1 = xs[6], xs[-1] + tw(WF, 'p')
    out = []
    for i, ch in enumerate(WORD):
        w = tw(WF, ch) + 2 * PAD; h = 118 + 2 * PAD
        mask = Image.new('L', (P(w), P(h)), 0)
        ImageDraw.Draw(mask).text((P(PAD), P(PAD + 90)), ch, font=WF, fill=255, anchor='ls')
        if i < 6:
            spr = Image.new('RGBA', mask.size, FG + (0,))
        else:
            gx = (xs[i] - PAD + (np.arange(mask.width) + .5) / S - sweep_x0) / (sweep_x1 - sweep_x0)
            gx = np.clip(gx, 0, 1)[None, :, None]
            row = np.array(MINT, np.float32) * (1 - gx) + np.array(SKY, np.float32) * gx
            arr = np.repeat(row, mask.height, axis=0).astype(np.uint8)
            spr = Image.fromarray(arr, 'RGB').convert('RGBA')
        spr.putalpha(mask)
        out.append((spr, xs[i] - PAD, BASELINE - 90 - PAD))
    return out


LETTERS = make_letters()

INSTALL = 'npm i -g branchsweep'
IF, IFB = mono(34), mono(34, 600)
PILL_W = 36 + tw(IFB, '$') + 18 + tw(IF, INSTALL) + 8 + 16 + 36
PILL_H, PILL_PAD, PILL_CY = 88, 70, 772


def make_pill_base():
    w, h = PILL_W + 2 * PILL_PAD, PILL_H + 2 * PILL_PAD
    base = new(w, h)
    sh = new(w, h)
    rrect(ImageDraw.Draw(sh), (PILL_PAD, PILL_PAD + 20, PILL_PAD + PILL_W, PILL_PAD + PILL_H + 20), 18, fill=(0, 0, 0, 115))
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(P(26))))
    d = ImageDraw.Draw(base)
    rrect(d, (PILL_PAD, PILL_PAD, PILL_PAD + PILL_W, PILL_PAD + PILL_H), 18, fill=PANEL + (235,), outline=EDGE, width=S)
    mask = Image.new('L', base.size, 0)
    rrect(ImageDraw.Draw(mask), (PILL_PAD + 1, PILL_PAD + 1, PILL_PAD + PILL_W - 1, PILL_PAD + PILL_H - 1), 17, fill=255)
    return base, np.asarray(mask, np.float32) / 255


PILL_BASE, PILL_MASK = make_pill_base()


def pill_sprite(t):
    img = PILL_BASE.copy(); d = ImageDraw.Draw(img)
    yc = PILL_PAD + PILL_H / 2
    x = PILL_PAD + 36
    x = runs(d, x, yc, [('$', IFB, MINT)]) + 18
    n = int(clamp((t - 7.0) / .55) * len(INSTALL))
    x = runs(d, x, yc, [(INSTALL[:n], IF, FG)])
    if not (7.62 < t < 7.80):
        d.rectangle([P(x + 6), P(yc - 17), P(x + 22), P(yc + 17)], fill=FG)
    sh = prog(t, 7.45, 7.95)
    if 0 < sh < 1:
        cx = PILL_PAD + lerp(-80, PILL_W + 80, eio(sh))
        xs = (np.arange(img.width) + .5) / S
        band = np.clip(1 - np.abs(xs - cx) / 60, 0, 1)[None, :] * .10 * PILL_MASK
        layer = np.zeros((img.height, img.width, 4), np.uint8)
        layer[..., :3] = 255; layer[..., 3] = (band * 255).astype(np.uint8)
        img.alpha_composite(Image.fromarray(layer, 'RGBA'))
    return img


def draw_brand(fg, t):
    # mark
    mk = eob(prog(t, 5.95, 6.6))
    mop = clamp(prog(t, 5.95, 6.3))
    if mop > 0:
        m = mark_sprite(t)
        scale = lerp(.6, 1, mk)
        size = max(2, P(150 * scale))
        m = m.resize((size, size), Image.LANCZOS)
        ang = (1 - mk) * 12
        if abs(ang) > .01:
            m = m.rotate(ang, Image.BICUBIC, expand=True)
        comp(fg, m, P(540) - m.width / 2, P(349) - m.height / 2, mop)
    # wordmark
    for i, (spr, x, y) in enumerate(LETTERS):
        p = eo(prog(t, 6.15 + i * .035, 6.65 + i * .035))
        if p <= 0:
            continue
        s = spr.filter(ImageFilter.GaussianBlur(P((1 - p) * 8))) if p < 1 else spr
        comp(fg, s, P(x), P(y + (1 - p) * 50), p)
    # tagline
    tg = eo(prog(t, 6.6, 7.05))
    if tg > 0:
        f = inter(32, 500); txt = 'Find and delete stale git branches. One command.'
        s = new(tw(f, txt) + 20, 60)
        ImageDraw.Draw(s).text((P(10), P(30)), txt, font=f, fill=TAGC, anchor='lm')
        comp(fg, s, P(540) - s.width / 2, P(647 - 30 + (1 - tg) * 16), tg)
    # install pill
    ins = eo(prog(t, 6.85, 7.25))
    if ins > 0:
        p = pill_sprite(t)
        sc = .97 + .03 * ins
        if sc < .999:
            p = p.resize((round(p.width * sc), round(p.height * sc)), Image.BICUBIC)
        comp(fg, p, P(540) - p.width / 2, P(PILL_CY + (1 - ins) * 20) - p.height / 2, ins)


# ---------------------------------------------------------------- frame
def frame(t):
    bg = background(t)
    fg = Image.new('RGBA', (N * S, N * S), (0, 0, 0, 0))
    tin = eo(prog(t, 0, .6)); tout = eio(prog(t, 5.55, 6.25))
    top = tin * (1 - tout)
    if top > .003:
        sc = (.96 + .04 * tin) * (1 - .1 * tout) * (1 + .018 * eio(prog(t, .6, 5.5)))
        dy = (1 - tin) * 40 - tout * 30
        L = term_frame(t)
        L = L.resize((round(L.width * sc), round(L.height * sc)), Image.BICUBIC)
        if tout > 0:
            L = L.filter(ImageFilter.GaussianBlur(P(tout * 14)))
        cx, cy = (M + TW / 2) * S * sc, (M + (TH - shrink_at(t)) / 2) * S * sc
        comp(fg, L, P(540) - cx, P(540 + dy) - cy, top)
    if t >= 5.9:
        draw_brand(fg, t)
    small = fg.convert('RGBa').resize((N, N), Image.LANCZOS).convert('RGBA')
    a = np.asarray(small, np.float32) / 255
    out = bg * (1 - a[..., 3:]) + a[..., :3] * 255 * a[..., 3:]
    out *= VIG
    out += RNG.uniform(-.6, .6, out.shape[:2])[..., None]   # dither against banding in dark gradients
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
    for i in range(n):
        ff.stdin.write(frame(i / FPS).tobytes())
        if i % 30 == 0:
            print(f'frame {i}/{n}', flush=True)
    ff.stdin.close(); ff.wait()
    print('wrote', out)


if __name__ == '__main__':
    main()
