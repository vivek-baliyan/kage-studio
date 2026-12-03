#!/usr/bin/env python3
"""Render the branchsweep launch film to out.mp4 (1080x1080, 30 fps, 8 s).

Same design and timings as index.html. Every frame is a pure function of t.
Usage: python3 render.py [out.mp4] [--frames 0.5,3.2,...]   (the second form writes PNG stills)
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W = 1080; SS = 2; FPS = 30; DUR = 8.0
LH = 46; TOP = 34

def F(name, px): return ImageFont.truetype(os.path.join(HERE, 'fonts', name), int(px * SS))
MONO = lambda px: F('JetBrainsMono_400Regular.ttf', px)
MONOB = lambda px: F('JetBrainsMono_700Bold.ttf', px)
SANS5 = lambda px: F('Inter_500Medium.ttf', px)
SANS8 = lambda px: F('Inter_800ExtraBold.ttf', px)
f28, f28b, f24, f22, f20, f40 = MONO(28), MONOB(28), MONO(24), MONO(22), MONO(20), MONO(40)
fword, ftag = SANS8(124), SANS5(34)

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
BG, TERM, EDGE, BAR = hexc('0a0c10'), hexc('10131a'), hexc('232937'), hexc('0d1016')
INK, DIM, GREEN, AMBER, WHITE = hexc('d7dde6'), hexc('687180'), hexc('6ee7a0'), hexc('ffb547'), hexc('f3f5f8')

# ---------- easing / tween ----------
clamp = lambda x: max(0.0, min(1.0, x))
E = {
    'none': lambda p: p,
    'expo.out': lambda p: 1 if p >= 1 else 1 - 2 ** (-10 * p),
    'power1.out': lambda p: 1 - (1 - p) ** 2,
    'power2.out': lambda p: 1 - (1 - p) ** 3,
    'power3.out': lambda p: 1 - (1 - p) ** 4,
    'power3.in': lambda p: p ** 4,
    'power2.inOut': lambda p: 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2,
    'power3.inOut': lambda p: 8 * p ** 4 if p < .5 else 1 - (-2 * p + 2) ** 4 / 2,
}
def tw(t, t0, d, ease='power3.out'): return E[ease](clamp((t - t0) / d))
lerp = lambda a, b, p: a + (b - a) * p
def lerpc(a, b, p): return tuple(int(round(lerp(x, y, p))) for x, y in zip(a, b))
def rgba(c, a=1.0): return (*c, int(round(255 * clamp(a))))

# ---------- content ----------
ROWS = [  # name, tag, keep
    ('main', 'protected', True), ('develop', 'protected', True), ('fix/hotfix-1123', '241d · merged', False),
    ('feat/checkout-v2', '2d · active', True), ('feat/old-onboarding', '198d · merged', False),
    ('wip/try-redux', '412d · idle', False), ('test/ci-matrix', '133d · merged', False),
    ('feat/dark-mode-v1', '302d · merged', False), ('feat/payments-retry', '5d · active', True),
    ('chore/bump-deps-3', '167d · merged', False), ('fix/typo-readme', '380d · merged', False),
    ('spike/graphql', '521d · idle', False), ('release/2024.03', '610d · merged', False),
    ('tmp/debug-logs', '288d · idle', False)]
CMD1, CMD2 = 'git branch', 'branchsweep --older-than 90d'
S0, SD = 2.3, 1.15; STEP = SD / 13; X0 = S0 + SD + 0.12; W0, WD = 5.15, 0.62

# terminal geometry (stage px)
TX, TY, TW, TH = 60, 96, 960, 888
LX = 44  # line left inside term
def line_y(i): return 64 + TOP + i * LH  # term-local top of line i

def blinks(t, start, until):
    """cursor visibility for the blink() helper in index.html"""
    if t < start: return True
    s = start
    while s < until - 0.25:
        if s + 0.27 <= t < s + 0.53: return False
        s += 0.53
    return True

# ---------- precomputed layers ----------
def background():
    y, x = np.mgrid[0:W * SS, 0:W * SS].astype(np.float32) / SS
    img = np.zeros((W * SS, W * SS, 3), np.float32) + np.array(BG, np.float32)
    def rad(cx, cy, rx, ry, col, a):
        d = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
        k = np.clip(1 - d / 0.6, 0, 1) * a
        return k[..., None] * (np.array(col, np.float32) - img)
    img += rad(194, 86, 900, 700, AMBER, .07)
    img += rad(972, 1080, 800, 800, GREEN, .05)
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBA')

def round_mask(w, h, r):
    m = Image.new('L', (w * SS, h * SS), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * SS - 1, h * SS - 1], r * SS, fill=255)
    return m

def shadow_layer():
    pad = 200
    sh = Image.new('L', ((TW + 2 * pad) * SS, (TH + 2 * pad) * SS), 0)
    ImageDraw.Draw(sh).rounded_rectangle([pad * SS, (pad + 40) * SS, (pad + TW) * SS, (pad + TH + 40) * SS], 20 * SS, fill=int(255 * .55))
    sh = sh.filter(ImageFilter.GaussianBlur(60 * SS / 2))
    lay = Image.new('RGBA', sh.size, (0, 0, 0, 0)); lay.putalpha(sh)
    return lay, pad

BGIMG = background(); TMASK = round_mask(TW, TH, 20); SHADOW, SPAD = shadow_layer()

# ---------- drawing helpers ----------
def text(d, xy, s, font, col, a=1.0, anchor='lm'):
    d.text((xy[0] * SS, xy[1] * SS), s, font=font, fill=rgba(col, a), anchor=anchor)
    return d.textlength(s, font=font) / SS

def tick(d, x, cy, col, a):  # check mark, ~ a glyph in a 28px mono cell
    pts = [(x + 2, cy + 1), (x + 8, cy + 7), (x + 19, cy - 8)]
    d.line([(px * SS, py * SS) for px, py in pts], fill=rgba(col, a), width=int(3.2 * SS), joint='curve')

def cross(d, x, cy, col, a):
    for (x1, y1, x2, y2) in ((x + 3, cy - 7, x + 17, cy + 7), (x + 3, cy + 7, x + 17, cy - 7)):
        d.line([(x1 * SS, y1 * SS), (x2 * SS, y2 * SS)], fill=rgba(col, a), width=int(3.2 * SS))

def cursor(d, x, cy, w, h, col, a=1.0):
    d.rectangle([x * SS, (cy - h / 2) * SS, (x + w) * SS, (cy + h / 2) * SS], fill=rgba(col, a))

def prompt(d, x, cy, a):
    x += text(d, (x, cy), 'payments-api ', f28, GREEN, a)
    x += text(d, (x, cy), '$ ', f28, DIM, a)
    return x

# ---------- the terminal ----------
def term_layer(t):
    L = Image.new('RGBA', (TW * SS, TH * SS), rgba(TERM))
    d = ImageDraw.Draw(L)
    d.rectangle([0, 0, TW * SS, 64 * SS], fill=rgba(BAR))
    d.line([(0, 64 * SS), (TW * SS, 64 * SS)], fill=rgba(EDGE), width=SS)
    for k in range(3):
        cx = 26 + 7 + k * 24
        d.ellipse([(cx - 7) * SS, (32 - 7) * SS, (cx + 7) * SS, (32 + 7) * SS], fill=rgba(hexc('2a303c')))
    text(d, (TW / 2, 32), '~/code/payments-api — zsh', f20, DIM, 1, 'mm')

    def cy(i, dy=0): return line_y(i) + LH / 2 + dy

    # p1: git branch prompt, leaves at 2.06
    pe = tw(t, 2.06, .18, 'power3.in')
    if pe < 1:
        a = 1 - pe; c = cy(0, -24 * pe)
        x = prompt(d, LX, c, a)
        n = round(len(CMD1) * clamp((t - .18) / .4))
        x += text(d, (x, c), CMD1[:n], f28, INK, a)
        if t < .62: cursor(d, x + 2, c, 15, 32, INK, a)
    # header
    hp = tw(t, 2.14, .35, 'expo.out')
    if hp > 0:
        c = cy(0, 20 * (1 - hp))
        x = LX + text(d, (LX, c), 'branchsweep', f28b, AMBER, hp)
        text(d, (x, c), '  scanning 14 branches', f28, DIM, hp)
        ca = hp * (1 - tw(t, X0 + .5, .15, 'power3.out'))
        if ca > 0:
            ns = sum(1 for i, r in enumerate(ROWS) if not r[2] and t >= S0 + i * STEP + .02)
            nstr = str(ns)
            right = TW - LX
            w2 = d.textlength('/14', font=f28) / SS; w1 = d.textlength(nstr, font=f28) / SS
            text(d, (right - w2, c), '/14', f28, DIM, ca)
            text(d, (right - w2 - w1, c), nstr, f28, AMBER, ca)
            text(d, (right - w2 - w1, c), 'stale ', f28, DIM, ca, 'rm')
    # scan bar (drawn under the rows)
    sa = tw(t, S0 - .05, .12, 'power3.out') * (1 - tw(t, S0 + SD + .02, .18, 'power3.out'))
    if sa > 0:
        sy = line_y(1) + (line_y(14) - line_y(1)) * clamp((t - S0) / SD)
        g = Image.new('RGBA', ((TW - 48) * SS, LH * SS), (0, 0, 0, 0))
        ga = np.linspace(0, .13, LH * SS)[:, None] * np.ones((1, (TW - 48) * SS))
        arr = np.zeros(((LH) * SS, (TW - 48) * SS, 4), np.uint8); arr[..., :3] = AMBER; arr[..., 3] = (ga * 255 * sa).astype(np.uint8)
        g = Image.fromarray(arr)
        glow = Image.new('RGBA', ((TW - 48) * SS, (LH + 80) * SS), (0, 0, 0, 0))
        ImageDraw.Draw(glow).rectangle([0, (LH + 6) * SS, (TW - 48) * SS, (LH + 14) * SS], fill=rgba(AMBER, .35 * sa))
        glow = glow.filter(ImageFilter.GaussianBlur(14 * SS))
        L.alpha_composite(glow, (24 * SS, int((sy - 10) * SS)))
        L.alpha_composite(g, (24 * SS, int(sy * SS)))
        ImageDraw.Draw(L).rectangle([24 * SS, int((sy + LH - 2) * SS), (TW - 24) * SS, int((sy + LH) * SS)], fill=rgba(AMBER, sa))
        d = ImageDraw.Draw(L)

    # rows
    keep_i = 0; stale_k = 0
    for i, (name, tag, keep) in enumerate(ROWS):
        a = tw(t, .64 + i * .04, .18, 'power2.out'); dx = -10 * (1 - a)
        y0 = line_y(i + 1)
        ts = S0 + i * STEP + .02; tp = tw(t, ts, .15, 'power3.out')
        blur = 0
        if keep:
            y0 = lerp(line_y(i + 1), line_y(keep_i + 1), tw(t, X0 + .5, .45, 'power3.inOut')); keep_i += 1
        else:
            ex = tw(t, X0 + .3 + stale_k * .022, .26, 'power3.in')
            dx += 70 * ex; a *= 1 - ex; blur = 4 * ex
        if a <= 0.003:
            if not keep: stale_k += 1
            continue
        R = Image.new('RGBA', (TW * SS, LH * SS), (0, 0, 0, 0)); rd = ImageDraw.Draw(R)
        c = LH / 2; x = LX + dx
        base = GREEN if i == 0 else INK
        ncol = lerpc(base, AMBER, tp) if not keep else base
        if t >= ts:
            (tick if keep else cross)(rd, x, c, GREEN if keep else AMBER, 1)
        elif i == 0:
            text(rd, (x, c), '*', f28, GREEN)
        text(rd, (x + 40, c), name, f28, ncol)
        tcol = lerpc(DIM, GREEN if keep else AMBER, tp)
        text(rd, (TW - LX + dx, c), tag, f24, tcol, tp, 'rm')
        if not keep:
            sp = tw(t, X0 + stale_k * .025, .22, 'power2.inOut')
            if sp > 0:
                x1 = x + 40; x2 = x1 + (TW - LX - LX - 40) * sp
                rd.rectangle([x1 * SS, (c - 1) * SS, x2 * SS, (c + 1) * SS], fill=rgba(AMBER))
            stale_k += 1
        if blur > 0: R = R.filter(ImageFilter.GaussianBlur(blur * SS))
        if a < 1:
            al = R.getchannel('A').point(lambda v, a=a: int(v * a)); R.putalpha(al)
        L.alpha_composite(R, (0, int(y0 * SS)))
    d = ImageDraw.Draw(L)

    # p2: the branchsweep command
    if 1.26 <= t:
        a = 1 - tw(t, 2.06, .15, 'power3.out')
        if a > 0:
            c = cy(15); x = prompt(d, LX, c, a)
            n = round(len(CMD2) * clamp((t - 1.32) / .62))
            x += text(d, (x, c), CMD2[:n], f28, INK, a)
            if t < 2.04: cursor(d, x + 2, c, 15, 32, INK, a)
    fa = tw(t, 2.16, .3, 'power3.out') * (1 - tw(t, X0 + .3, .15, 'power3.out'))
    if fa > 0: text(d, (LX, cy(15)), 'merged or idle > 90 days  ·  main and develop protected', f22, DIM, fa)
    # summary + new prompt
    sp = tw(t, X0 + .85, .4, 'expo.out')
    if sp > 0:
        c = cy(6, 14 * (1 - sp)); x = LX
        tick(d, x, c, GREEN, sp); x += 17 + 17
        n = str(round(10 * tw(t, X0 + .85, .4, 'power1.out')))
        for s, f, col in (('swept ', f28, GREEN), (n, f28b, AMBER), (' stale branches ', f28, GREEN), ('·', f28, DIM), (' 4 kept', f28, GREEN)):
            x += text(d, (x, c), s, f, col, sp)
    if t >= X0 + 1.1:
        c = cy(7); x = prompt(d, LX, c, 1)
        if blinks(t, X0 + 1.1, 5.2): cursor(d, x + 2, c, 15, 32, INK)
    # border + rounded clip
    d.rounded_rectangle([0, 0, TW * SS - 1, TH * SS - 1], 20 * SS, outline=rgba(EDGE), width=SS)
    al = Image.fromarray(np.minimum(np.array(L.getchannel('A')), np.array(TMASK))); L.putalpha(al)
    return L

# ---------- end card ----------
def bez(p0, p1, p2, p3, n=40):
    return [tuple((1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * b + 3 * (1 - s) * s ** 2 * c + s ** 3 * e
                  for a, b, c, e in zip(p0, p1, p2, p3)) for s in np.linspace(0, 1, n)]
def plen(pts): return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))
def ptrim(pts, L):
    out = [pts[0]]; acc = 0
    for a, b in zip(pts, pts[1:]):
        seg = math.dist(a, b)
        if acc + seg >= L:
            k = (L - acc) / seg if seg else 0; out.append((lerp(a[0], b[0], k), lerp(a[1], b[1], k))); return out
        acc += seg; out.append(b)
    return out
def ppoint(pts, L): return ptrim(pts, L)[-1]

B1 = bez((40, 76), (60, 76), (60, 22), (90, 22)) + [(120, 22)]
B2 = bez((100, 76), (120, 76), (120, 40), (145, 40)) + [(165, 40)]
B3 = bez((140, 76), (160, 76), (160, 14), (190, 14)) + [(200, 14)]
MX, MY = 540 - 110, 300; WORD_Y, TAG_Y, PILL_Y = 430, 580, 685

def stroke(d, pts, col, a, ox=0):
    if len(pts) < 2: return
    P = [((MX + x + ox) * SS, (MY + y) * SS) for x, y in pts]
    d.line(P, fill=rgba(col, a), width=int(7 * SS), joint='curve')
    r = 3.5 * SS
    for px, py in (P[0], P[-1]): d.ellipse([px - r, py - r, px + r, py + r], fill=rgba(col, a))

def dots(d, pts, col, a, ox=0):  # stroke-dasharray "2 13" with round caps
    L = plen(pts); s = 0; r = 3.5 * SS
    while s <= L:
        x, y = ppoint(pts, s + 1)
        d.ellipse([(MX + x + ox) * SS - r, (MY + y) * SS - r, (MX + x + ox) * SS + r, (MY + y) * SS + r], fill=rgba(col, a))
        s += 15

def end_layer(t):
    L = Image.new('RGBA', (W * SS, W * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    # mark
    tp = tw(t, W0 + .2, .5, 'power2.inOut')
    if tp > 0: stroke(d, ptrim([(10, 76), (210, 76)], 200 * tp), WHITE, 1)
    for k, B in enumerate((B1, B2)):
        a = tw(t, W0 + .3, .12, 'power3.out'); ex = tw(t, W0 + .78 + k * .06, .3, 'power3.in')
        if a * (1 - ex) > 0: dots(d, B, AMBER, a * (1 - ex), 26 * ex)
    bp = tw(t, W0 + .5, .4, 'power2.out')
    if bp > 0: stroke(d, ptrim(B3, plen(B3) * bp), GREEN, 1)
    # wordmark with -4px tracking
    word = [(ch, WHITE) for ch in 'branch'] + [(ch, AMBER) for ch in 'sweep']
    widths = [d.textlength(ch, font=fword) / SS - 4 for ch, _ in word]
    x = 540 - (sum(widths) + 4) / 2
    for (ch, col), w in zip(word, widths):
        d.text((x * SS, (WORD_Y + 62) * SS), ch, font=fword, fill=rgba(col), anchor='lm'); x += w
    # tagline
    ta = tw(t, W0 + .6, .5, 'expo.out')
    if ta > 0: text(d, (540, TAG_Y + 20 + 18 * (1 - ta)), 'Find and delete stale git branches.', ftag, hexc('9aa3b1'), ta, 'mm')
    # install pill
    pa = tw(t, W0 + .78, .55, 'expo.out')
    if pa > 0:
        oy = 18 * (1 - pa)
        cw = d.textlength('n', font=f40) / SS
        inner = cw + 22 + cw * 20 + 8 + 20
        pw, ph = inner + 72, 96
        px, py = 540 - pw / 2, PILL_Y + oy
        P = Image.new('RGBA', L.size, (0, 0, 0, 0)); pd = ImageDraw.Draw(P)
        pd.rounded_rectangle([px * SS, py * SS, (px + pw) * SS, (py + ph) * SS], 16 * SS, fill=rgba(hexc('141821')), outline=rgba(hexc('2b3240')), width=SS)
        c = py + ph / 2; x = px + 36
        text(pd, (x, c), '$', f40, DIM); x += cw + 22
        x += text(pd, (x, c), 'npm i -g branchsweep', f40, INK)
        if blinks(t, W0 + 1.0, DUR): cursor(pd, x + 8, c, 20, 44, AMBER)
        if pa < 1: P.putalpha(P.getchannel('A').point(lambda v: int(v * pa)))
        L.alpha_composite(P)
    return L

# ---------- frame ----------
def frame(t):
    img = BGIMG.copy()
    # wipe edge in stage px; bar travels just past both edges
    wp = tw(t, W0, WD, 'power2.inOut'); edge = lerp(-40, 1120, wp)
    # terminal with entrance move
    ep = tw(t, 0, .55, 'expo.out')
    if t < W0 + WD:
        T = term_layer(t)
        sc = lerp(.975, 1, ep); dy = 26 * (1 - ep)
        sh = SHADOW
        if sc != 1:
            T = T.resize((round(TW * SS * sc), round(TH * SS * sc)), Image.LANCZOS)
        ox = TX + TW / 2 - TW * sc / 2; oy = TY + TH * .6 - TH * .6 * sc + dy
        lay = Image.new('RGBA', img.size, (0, 0, 0, 0))
        lay.alpha_composite(sh, (int((TX - SPAD) * SS), int((TY - SPAD + dy) * SS)))
        lay.alpha_composite(T, (int(ox * SS), int(oy * SS)))
        a = lay.getchannel('A')
        if ep < 1: a = a.point(lambda v: int(v * ep))
        if wp > 0:
            m = Image.new('L', img.size, 255); ImageDraw.Draw(m).rectangle([0, 0, max(0, int(edge * SS)), W * SS], fill=0)
            a = Image.fromarray(np.minimum(np.array(a), np.array(m)))
        lay.putalpha(a); img.alpha_composite(lay)
    if wp > 0:
        E_ = end_layer(t)
        if wp < 1:
            m = Image.new('L', img.size, 0); ImageDraw.Draw(m).rectangle([0, 0, max(0, int(edge * SS)), W * SS], fill=255)
            E_.putalpha(Image.fromarray(np.minimum(np.array(E_.getchannel('A')), np.array(m))))
        img.alpha_composite(E_)
        ba = 1 - tw(t, W0 + WD - .08, .1, 'power3.out')
        if ba > 0 and wp < 1:
            G = Image.new('RGBA', img.size, (0, 0, 0, 0)); gd = ImageDraw.Draw(G)
            gd.rectangle([int((edge - 14) * SS), 0, int((edge + 14) * SS), W * SS], fill=rgba(AMBER, .5 * ba))
            G = G.filter(ImageFilter.GaussianBlur(30 * SS))
            ImageDraw.Draw(G).rectangle([int((edge - 3) * SS), 0, int((edge + 3) * SS), W * SS], fill=rgba(AMBER, ba))
            img.alpha_composite(G)
    return img.convert('RGB').resize((W, W), Image.LANCZOS)

if __name__ == '__main__':
    args = sys.argv[1:]
    if '--frames' in args:
        ts = [float(x) for x in args[args.index('--frames') + 1].split(',')]
        outdir = args[0]
        for t in ts: frame(t).save(os.path.join(outdir, f'{t:05.2f}.png'))
        sys.exit()
    out = args[0] if args else os.path.join(HERE, 'out.mp4')
    n = int(DUR * FPS)
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{W}', '-r', str(FPS),
                           '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
                          stdin=subprocess.PIPE)
    for f in range(n):
        ff.stdin.write(frame(f / FPS).tobytes())
        if f % 30 == 0: print(f'{f}/{n}', flush=True)
    ff.stdin.close(); ff.wait(); print('wrote', out)
