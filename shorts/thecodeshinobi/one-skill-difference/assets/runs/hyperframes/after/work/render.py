#!/usr/bin/env python3
"""Render the branchsweep launch film to out.mp4 (1080x1080, 30 fps, 8 s).

Built for a phone: the terminal fills the frame, no text under 28 px, one clear action,
and the end card is fully landed by 6.2 s and holds dead still to 8 s.
Same design and timings as index.html. Every frame is a pure function of t.
Usage: python3 render.py [out.mp4]      python3 render.py <dir> --frames 0.2,3.1   (PNG stills)
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W = 1080; SS = 2; FPS = 30; DUR = 8.0

def F(name, px): return ImageFont.truetype(os.path.join(HERE, 'fonts', name), int(round(px * SS)))
MONO = lambda px: F('JetBrainsMono_400Regular.ttf', px)
MONOB = lambda px: F('JetBrainsMono_700Bold.ttf', px)
f50, f50b, f40, f28, f52 = MONO(54), MONOB(54), MONO(42), MONO(28), MONO(52)
def _fit(px=200, target=950):   # the name fills ~88% of the frame width
    f = F('Inter_800ExtraBold.ttf', px); w = sum(f.getlength(c) / SS - px * .03 for c in 'branchsweep')
    return int(px * target / w)
WORD_PX = _fit(); fword = F('Inter_800ExtraBold.ttf', WORD_PX); ftag = F('Inter_500Medium.ttf', 44)

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
BG, TERM, EDGE, BAR = hexc('0a0c10'), hexc('10131a'), hexc('232937'), hexc('0d1016')
INK, DIM, GREEN, AMBER, WHITE = hexc('d7dde6'), hexc('7b8494'), hexc('6ee7a0'), hexc('ffb547'), hexc('f3f5f8')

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

# ---------- content + timing (mirrors index.html) ----------
ROWS = [  # name, tag, keep
    ('main', 'protected', True), ('fix/hotfix-1123', '241d', False), ('feat/login-v2', '2d', True),
    ('wip/try-redux', '412d', False), ('spike/graphql', '521d', False), ('test/ci-matrix', '133d', False)]
CMD = 'branchsweep'
T_TYPE, D_TYPE = 0.12, 0.68      # typing
T_ENTER = 0.92                   # command line rises to the top
S0, STEP = 1.30, 0.18            # scan: row i tagged at S0 + i*STEP
X0 = 2.35                        # strike
T_OUT = 2.75                     # stale rows leave
T_CLOSE = 3.05                   # kept rows close up
T_SUM = 3.40                     # result line
W0, WD = 4.75, 0.60              # wipe to end card

# terminal geometry (stage px): fills the frame
TX = TY = 28; TS = 1024
PAD = 64; BARH = 72; LH = 108; TOP = 64
def line_y(i): return BARH + TOP + i * LH          # term-local top of line i
def cy(i, dy=0): return line_y(i) + LH / 2 + dy

# ---------- precomputed ----------
def background():
    y, x = np.mgrid[0:W * SS, 0:W * SS].astype(np.float32) / SS
    img = np.zeros((W * SS, W * SS, 3), np.float32) + np.array(BG, np.float32)
    def rad(cx, cy_, r, col, a):
        d = np.sqrt((x - cx) ** 2 + (y - cy_) ** 2) / r
        return (np.clip(1 - d, 0, 1) ** 2 * a)[..., None] * (np.array(col, np.float32) - img)
    img += rad(540, 420, 700, AMBER, .06)
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBA')
BGIMG = background()
TMASK = Image.new('L', (TS * SS, TS * SS), 0)
ImageDraw.Draw(TMASK).rounded_rectangle([0, 0, TS * SS - 1, TS * SS - 1], 28 * SS, fill=255)
TMASK_A = np.array(TMASK)

# ---------- drawing helpers ----------
def text(d, xy, s, font, col, a=1.0, anchor='lm'):
    d.text((xy[0] * SS, xy[1] * SS), s, font=font, fill=rgba(col, a), anchor=anchor)
    return d.textlength(s, font=font) / SS

def tick(d, x, c, col, a=1.0, k=1.6):
    pts = [(x + 2 * k, c + 1 * k), (x + 8 * k, c + 7 * k), (x + 19 * k, c - 8 * k)]
    d.line([(px * SS, py * SS) for px, py in pts], fill=rgba(col, a), width=int(3.4 * k * SS), joint='curve')

def cross(d, x, c, col, a=1.0, k=1.6):
    for (x1, y1, x2, y2) in ((x + 3, c - 7, x + 17, c + 7), (x + 3, c + 7, x + 17, c - 7)):
        d.line([((x + (x1 - x) * k) * SS, (c + (y1 - c) * k) * SS), ((x + (x2 - x) * k) * SS, (c + (y2 - c) * k) * SS)],
               fill=rgba(col, a), width=int(3.4 * k * SS))

def cursor(d, x, c, w, h, col, a=1.0):
    d.rectangle([x * SS, (c - h / 2) * SS, (x + w) * SS, (c + h / 2) * SS], fill=rgba(col, a))

def with_alpha(img, a):
    if a >= 1: return img
    img.putalpha(img.getchannel('A').point(lambda v: int(v * a))); return img

# ---------- the terminal ----------
def term_layer(t):
    L = Image.new('RGBA', (TS * SS, TS * SS), rgba(TERM)); d = ImageDraw.Draw(L)
    d.rectangle([0, 0, TS * SS, BARH * SS], fill=rgba(BAR))
    d.line([(0, BARH * SS), (TS * SS, BARH * SS)], fill=rgba(EDGE), width=SS)
    for k in range(3):
        cx = 36 + k * 30
        d.ellipse([(cx - 9) * SS, (BARH / 2 - 9) * SS, (cx + 9) * SS, (BARH / 2 + 9) * SS], fill=rgba(hexc('2a303c')))
    text(d, (TS / 2, BARH / 2), '~/payments-api', f28, DIM, 1, 'mm')

    # line 0: "$ git branch" leaves when the new command rises into its place
    pe = tw(t, T_ENTER, .12, 'power2.out')
    if pe < 1:
        c = cy(0, -16 * pe); x = PAD + text(d, (PAD, c), '$ ', f50, GREEN, 1 - pe)
        text(d, (x, c), 'git branch', f50, INK, 1 - pe)
    # the command: typed on line 7; on Enter the screen redraws with it on line 0
    oa = 1 - tw(t, T_ENTER, .12)
    if oa > 0:
        c = cy(7); x = PAD + text(d, (PAD, c), '$ ', f50, GREEN, oa)
        n = round(len(CMD) * clamp((t - T_TYPE) / D_TYPE))
        x += text(d, (x, c), CMD[:n], f50, INK, oa)
        if t < T_ENTER: cursor(d, x + 3, c, 28, 60, INK)
    ia = tw(t, T_ENTER + .14, .35, 'expo.out')
    if ia > 0:
        c = cy(0, 24 * (1 - ia)); x = PAD + text(d, (PAD, c), '$ ', f50, GREEN, ia)
        text(d, (x, c), CMD, f50b, AMBER, ia)
    # stale counter at the right of line 0
    ca = tw(t, 1.2, .2) * (1 - tw(t, 3.0, .2))
    if ca > 0:
        ns = sum(1 for i, r in enumerate(ROWS) if not r[2] and t >= S0 + i * STEP)
        right = TS - PAD
        w = text(d, (right, cy(0)), f'{ns} stale', f40, AMBER, ca, 'rm')

    # scan bar under the rows
    sa = tw(t, S0 - .08, .1) * (1 - tw(t, S0 + 5 * STEP + .05, .18))
    if sa > 0:
        sy = lerp(line_y(1), line_y(6), clamp((t - S0) / (5 * STEP)))
        bw = TS - 2 * 32
        arr = np.zeros((LH * SS, bw * SS, 4), np.uint8); arr[..., :3] = AMBER
        arr[..., 3] = (np.linspace(0, .16, LH * SS)[:, None] * 255 * sa).astype(np.uint8)
        glow = Image.new('RGBA', (bw * SS, (LH + 80) * SS), (0, 0, 0, 0))
        ImageDraw.Draw(glow).rectangle([0, (LH + 4) * SS, bw * SS, (LH + 12) * SS], fill=rgba(AMBER, .4 * sa))
        L.alpha_composite(glow.filter(ImageFilter.GaussianBlur(14 * SS)), (32 * SS, int((sy - 8) * SS)))
        L.alpha_composite(Image.fromarray(arr), (32 * SS, int(sy * SS)))
        d = ImageDraw.Draw(L)
        d.rectangle([32 * SS, int((sy + LH - 3) * SS), (TS - 32) * SS, int((sy + LH) * SS)], fill=rgba(AMBER, sa))

    # rows
    ki = sk = 0
    for i, (name, tag, keep) in enumerate(ROWS):
        ts = S0 + i * STEP; tp = tw(t, ts, .18)
        y0 = line_y(i + 1); dx = 0; a = 1; blur = 0
        if keep:
            y0 = lerp(line_y(i + 1), line_y(ki + 1), tw(t, T_CLOSE, .45, 'power3.inOut')); ki += 1
        else:
            ex = tw(t, T_OUT + sk * .05, .3, 'power3.in'); dx = 140 * ex; a = 1 - ex; blur = 6 * ex
        if a > 0.003:
            R = Image.new('RGBA', (TS * SS, LH * SS), (0, 0, 0, 0)); rd = ImageDraw.Draw(R)
            c = LH / 2; x = PAD + dx
            if t >= ts: (tick if keep else cross)(rd, x, c, GREEN if keep else AMBER, 1, 1.75)
            elif i == 0: text(rd, (x, c), '*', f50, GREEN)
            ncol = GREEN if i == 0 else (INK if keep else lerpc(INK, AMBER, tp))
            text(rd, (x + 76, c), name, f50, ncol)
            text(rd, (TS - PAD + dx, c), tag, f40, GREEN if keep else AMBER, tp, 'rm')
            if not keep:
                sp = tw(t, X0 + sk * .06, .25, 'power2.inOut')
                if sp > 0:
                    x1 = x + 76; x2 = x1 + (TS - PAD - x1 + dx) * sp
                    rd.rectangle([x1 * SS, (c - 2) * SS, x2 * SS, (c + 2) * SS], fill=rgba(AMBER))
            if blur > 0: R = R.filter(ImageFilter.GaussianBlur(blur * SS))
            L.alpha_composite(with_alpha(R, a), (0, int(y0 * SS)))
        if not keep: sk += 1
    d = ImageDraw.Draw(L)

    # the result
    sp = tw(t, T_SUM, .45, 'expo.out')
    if sp > 0:
        c = cy(4, 18 * (1 - sp)); x = PAD
        tick(d, x, c, GREEN, sp, 1.75); x += 76
        n = str(round(4 * tw(t, T_SUM, .4, 'power1.out')))
        x += text(d, (x, c), n, f50b, AMBER, sp)
        text(d, (x, c), ' stale branches deleted', f50, GREEN, sp)
    if t >= T_SUM + .3:
        x = PAD + text(d, (PAD, cy(5)), '$ ', f50, GREEN); cursor(d, x + 3, cy(5), 28, 60, INK)

    d.rounded_rectangle([0, 0, TS * SS - 1, TS * SS - 1], 28 * SS, outline=rgba(EDGE), width=SS)
    L.putalpha(Image.fromarray(np.minimum(np.array(L.getchannel('A')), TMASK_A)))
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

B1 = bez((40, 76), (60, 76), (60, 22), (90, 22)) + [(120, 22)]
B2 = bez((100, 76), (120, 76), (120, 40), (145, 40)) + [(165, 40)]
B3 = bez((140, 76), (160, 76), (160, 14), (190, 14)) + [(200, 14)]
MK = 1.4                                   # mark scale (220x96 viewBox -> 308x134)
MARK_Y, WORD_Y, TAG_Y, PILL_Y = 214, 400, 600, 712   # tops, stage px
PILL_H = 132
MX = 540 - 110 * MK

def mpt(x, y, ox=0): return ((MX + (x + ox) * MK) * SS, (MARK_Y + y * MK) * SS)
def stroke(d, pts, col, a=1.0):
    if len(pts) < 2: return
    P = [mpt(x, y) for x, y in pts]
    d.line(P, fill=rgba(col, a), width=int(7 * MK * SS), joint='curve'); r = 3.5 * MK * SS
    for px, py in (P[0], P[-1]): d.ellipse([px - r, py - r, px + r, py + r], fill=rgba(col, a))
def dots(d, pts, col, a, ox=0):
    L = plen(pts); s = 0; r = 3.5 * MK * SS
    while s <= L:
        x, y = ptrim(pts, s + 1)[-1]; px, py = mpt(x, y, ox)
        d.ellipse([px - r, py - r, px + r, py + r], fill=rgba(col, a)); s += 15

def end_layer(t):
    L = Image.new('RGBA', (W * SS, W * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    tp = tw(t, W0 + .2, .45, 'power2.inOut')
    if tp > 0: stroke(d, ptrim([(10, 76), (210, 76)], 200 * tp), WHITE)
    for k, B in enumerate((B1, B2)):
        a = tw(t, W0 + .3, .12); ex = tw(t, W0 + .75 + k * .06, .3, 'power3.in')
        if a * (1 - ex) > 0: dots(d, B, AMBER, a * (1 - ex), 26 * ex)
    bp = tw(t, W0 + .5, .35, 'power2.out')
    if bp > 0: stroke(d, ptrim(B3, plen(B3) * bp), GREEN)
    # name: the biggest thing on screen, tracked -6px
    word = [(ch, WHITE) for ch in 'branch'] + [(ch, AMBER) for ch in 'sweep']
    trk = WORD_PX * .03
    widths = [d.textlength(ch, font=fword) / SS - trk for ch, _ in word]
    x = 540 - (sum(widths) + trk) / 2
    for (ch, col), w in zip(word, widths):
        d.text((x * SS, (WORD_Y + WORD_PX / 2) * SS), ch, font=fword, fill=rgba(col), anchor='lm'); x += w
    ta = tw(t, W0 + .65, .5, 'expo.out')
    if ta > 0: text(d, (540, TAG_Y + 26 + 20 * (1 - ta)), 'Find and delete stale git branches.', ftag, hexc('a3acba'), ta, 'mm')
    pa = tw(t, W0 + .85, .6, 'expo.out')
    if pa > 0:
        P = Image.new('RGBA', L.size, (0, 0, 0, 0)); pd = ImageDraw.Draw(P)
        cw = pd.textlength('n', font=f52) / SS
        pw = 52 + cw + 26 + cw * 20 + 10 + 28 + 52
        px, py = 540 - pw / 2, PILL_Y + 20 * (1 - pa)
        pd.rounded_rectangle([px * SS, py * SS, (px + pw) * SS, (py + PILL_H) * SS], 22 * SS,
                             fill=rgba(hexc('151a24')), outline=rgba(hexc('323a4a')), width=2 * SS)
        c = py + PILL_H / 2; x = px + 52
        text(pd, (x, c), '$', f52, GREEN); x += cw + 26
        x += text(pd, (x, c), 'npm i -g branchsweep', f52, WHITE)
        cursor(pd, x + 10, c, 28, 60, AMBER)
        L.alpha_composite(with_alpha(P, pa))
    return L

# ---------- frame ----------
def frame(t):
    img = BGIMG.copy()
    wp = tw(t, W0, WD, 'power2.inOut'); edge = lerp(-40, 1120, wp)
    if t < W0 + WD:
        T = term_layer(t)
        sc = lerp(1.035, 1, tw(t, 0, .7, 'expo.out'))   # already moving on frame 0
        if sc != 1: T = T.resize((round(TS * SS * sc), round(TS * SS * sc)), Image.LANCZOS)
        o = TX + TS / 2 - TS * sc / 2
        lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); lay.alpha_composite(T, (int(o * SS), int(o * SS)))
        if wp > 0:
            a = np.array(lay.getchannel('A')); a[:, :max(0, int(edge * SS))] = 0; lay.putalpha(Image.fromarray(a))
        img.alpha_composite(lay)
    if wp > 0:
        En = end_layer(t)
        if wp < 1:
            a = np.array(En.getchannel('A')); a[:, max(0, int(edge * SS)):] = 0; En.putalpha(Image.fromarray(a))
        img.alpha_composite(En)
        ba = 1 - tw(t, W0 + WD - .08, .1)
        if ba > 0 and wp < 1:
            G = Image.new('RGBA', img.size, (0, 0, 0, 0))
            ImageDraw.Draw(G).rectangle([int((edge - 16) * SS), 0, int((edge + 16) * SS), W * SS], fill=rgba(AMBER, .5 * ba))
            G = G.filter(ImageFilter.GaussianBlur(30 * SS))
            ImageDraw.Draw(G).rectangle([int((edge - 4) * SS), 0, int((edge + 4) * SS), W * SS], fill=rgba(AMBER, ba))
            img.alpha_composite(G)
    return img.convert('RGB').resize((W, W), Image.LANCZOS)

if __name__ == '__main__':
    args = sys.argv[1:]
    if '--frames' in args:
        for t in [float(x) for x in args[args.index('--frames') + 1].split(',')]:
            frame(t).save(os.path.join(args[0], f'{t:05.2f}.png'))
        sys.exit()
    out = args[0] if args else os.path.join(HERE, 'out.mp4')
    n = int(DUR * FPS)
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{W}', '-r', str(FPS),
                           '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
                          stdin=subprocess.PIPE)
    for f in range(n):
        ff.stdin.write(frame(f / FPS).tobytes())
    ff.stdin.close(); ff.wait(); print('wrote', out)
