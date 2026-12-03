#!/usr/bin/env python3
"""Render the 'Ship it before it's perfect.' title card to out.mp4 (1080x1080, 30fps, 5s).

Same timeline as index.html, drawn frame by frame with Pillow at 2x and downsampled.
Usage: python3 render.py [--frames t1,t2,...]   (the flag writes PNG stills instead of the video)
"""
import math, os, subprocess, sys
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SANS = os.path.join(HERE, "fonts/inter-tight-latin-wght-normal.woff2")
MONO = os.path.join(HERE, "fonts/jetbrains-mono-latin-wght-normal.woff2")

W = H = 1080
S = 2                      # supersample
FPS, DUR = 30, 5.0
INK, MUTE, ACCENT = (243, 239, 232), (125, 123, 128), (255, 91, 31)
TRACK_RGB = (42, 42, 47)

EM = 172                   # headline size
TRACK = -0.045 * EM
LEFT = 112
LINE_STEP = EM - 0.08 * EM          # line-height 1, lines overlap .08em
BLOCK_H = 3 * EM - 2 * 0.08 * EM
TOP = H / 2 - BLOCK_H / 2
BASE_IN_LINE = 0.863 * EM           # baseline offset in a 1em line box (Inter Tight metrics)
MASK_TOP, MASK_BOT = -0.06 * EM, 1.14 * EM

# ---------- easing ----------
clamp = lambda x, a=0.0, b=1.0: min(b, max(a, x))
expo_out = lambda x: 1.0 if x >= 1 else 1 - 2 ** (-10 * x)
quart_out = lambda x: 1 - (1 - x) ** 4
in_out = lambda x: 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
back_out = lambda x, s=2.2: 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2
prog = lambda t, a, d: clamp((t - a) / d)
lerp = lambda a, b, k: a + (b - a) * k


@lru_cache(maxsize=None)
def sans(wght, size=EM):
    f = ImageFont.truetype(SANS, size * S)
    f.set_variation_by_axes([wght])
    return f


@lru_cache(maxsize=None)
def mono(wght=450, size=19):
    f = ImageFont.truetype(MONO, size * S)
    f.set_variation_by_axes([wght])
    return f


def adv(font, ch):
    return font.getlength(ch) / S


# ---------- static background (radial gradient + vignette) ----------
def make_bg():
    yy, xx = np.mgrid[0:H * S, 0:W * S].astype(np.float32) / S
    d = np.sqrt(((xx - 0.30 * W) / (1.20 * W)) ** 2 + ((yy - 0.35 * H) / (0.90 * H)) ** 2)
    stops = [(0.0, (26, 26, 30)), (0.6, (13, 13, 15)), (1.0, (7, 7, 8))]
    out = np.zeros((H * S, W * S, 3), np.float32)
    for c in range(3):
        out[..., c] = np.interp(d, [s[0] for s in stops], [s[1][c] for s in stops])
    return Image.fromarray(out.clip(0, 255).astype(np.uint8), "RGB")


rng = np.random.default_rng(7)
GRAIN = [rng.normal(0, 1, (H, W)).astype(np.float32) for _ in range(6)]


# ---------- drawing helpers ----------
def text_layer(size_wh):
    return Image.new("RGBA", size_wh, (0, 0, 0, 0))


def draw_glyphs(layer, items, origin_y):
    """items: list of (x, dy, text, font, color, alpha, rot_deg, scale). x/dy in 1x px, relative to layer."""
    for x, dy, txt, font, color, alpha, rot, scale in items:
        if alpha <= 0:
            continue
        if rot == 0 and scale == 1:
            d = ImageDraw.Draw(layer)
            d.text((x * S, (origin_y + dy) * S), txt, font=font, fill=color + (int(255 * alpha),), anchor="ls")
            continue
        # draw into its own tile, transform around the glyph centre, composite
        bx0, by0, bx1, by1 = font.getbbox(txt, anchor="ls")
        pad = 40 * S
        tile = Image.new("RGBA", (bx1 - bx0 + 2 * pad, by1 - by0 + 2 * pad), (0, 0, 0, 0))
        ImageDraw.Draw(tile).text((pad - bx0, pad - by0), txt, font=font, fill=color + (int(255 * alpha),), anchor="ls")
        if scale != 1:
            nw, nh = max(1, round(tile.width * scale)), max(1, round(tile.height * scale))
            tile = tile.resize((nw, nh), Image.LANCZOS)
        if rot:
            tile = tile.rotate(-rot, resample=Image.BICUBIC, expand=False)
        cx = x * S + (bx0 + bx1) / 2
        cy = (origin_y + dy) * S + (by0 + by1) / 2
        layer.alpha_composite(tile, (round(cx - tile.width / 2), round(cy - tile.height / 2)))


def render(t, bg):
    frame = bg.copy().convert("RGBA")
    head = text_layer((W * S, H * S))

    # ---- line 1 & 2: word mask-up with a small tilt ----
    lines = [
        (0, [("Ship", 0.35), ("it", 0.47)], 780, INK),
        (1, [("before", 0.86), ("it’s", 0.96)], 300, MUTE),
    ]
    for li, words, wght, color in lines:
        f = sans(wght)
        line_top = TOP + li * LINE_STEP
        base = line_top + BASE_IN_LINE
        layer = text_layer((W * S, H * S))
        x = LEFT
        space = adv(f, " ") + TRACK
        items = []
        for word, start in words:
            k = expo_out(prog(t, start, 0.8))
            dy = lerp(1.35, 0, k) * EM
            rot = lerp(6, 0, k)
            # tracked word: lay out per char, draw as one unit when settled, else as one tilted tile
            wx = x
            if rot < 0.01:
                for ch in word:
                    items.append((wx, dy, ch, f, color, 1.0, 0, 1))
                    wx += adv(f, ch) + TRACK
            else:
                # approximate tracking inside the tile by drawing chars individually into a word tile
                wl = text_layer((W * S, H * S))
                for ch in word:
                    draw_glyphs(wl, [(wx, 0, ch, f, color, 1.0, 0, 1)], base)
                    wx += adv(f, ch) + TRACK
                bb = wl.getbbox()
                if bb:
                    tile = wl.crop(bb)
                    cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
                    tile = tile.rotate(-rot, resample=Image.BICUBIC, expand=True)
                    layer.alpha_composite(tile, (round(cx - tile.width / 2), round(cy + dy * S - tile.height / 2)))
            x = wx + space - TRACK
        draw_glyphs(layer, items, base)
        mask_box = (0, round((line_top + MASK_TOP) * S), W * S, round((line_top + MASK_BOT) * S))
        clip = Image.new("L", layer.size, 0)
        ImageDraw.Draw(clip).rectangle(mask_box, fill=255)
        head.alpha_composite(Image.composite(layer, text_layer(layer.size), clip))

    # ---- line 3: "perfect" rises char by char, hairline -> heavy; then the accent period lands ----
    line_top = TOP + 2 * LINE_STEP
    base = line_top + BASE_IN_LINE
    layer = text_layer((W * S, H * S))
    x = LEFT
    items = []
    for i, ch in enumerate("perfect"):
        s = 1.35 + i * 0.045
        k = expo_out(prog(t, s, 0.75))
        wk = in_out(prog(t, s + 0.05, 0.85))
        wght = round(lerp(120, 780, wk))
        f = sans(wght)
        items.append((x, lerp(1.12, 0, k) * EM, ch, f, INK, 1.0, 0, 1))
        x += adv(f, ch) + TRACK
    PT = 2.45
    pk = prog(t, PT, 0.55)
    if pk > 0:
        dy = lerp(-1.4, 0, quart_out(clamp(pk * 1.6))) * EM
        items.append((x, dy, ".", sans(780), ACCENT, 1.0, 0, lerp(0.2, 1, back_out(pk))))
    draw_glyphs(layer, items, base)
    clip = Image.new("L", layer.size, 0)
    ImageDraw.Draw(clip).rectangle((0, round((line_top + MASK_TOP) * S), W * S, round((line_top + MASK_BOT) * S)), fill=255)
    head.alpha_composite(Image.composite(layer, text_layer(layer.size), clip))

    # ---- slow push-in of the whole headline about its left-centre ----
    sc = lerp(0.97, 1.0, in_out(prog(t, 0, DUR)))
    ox, oy = LEFT * S, H / 2 * S
    head = head.transform(head.size, Image.AFFINE, (1 / sc, 0, ox - ox / sc, 0, 1 / sc, oy - oy / sc), resample=Image.BICUBIC)
    frame.alpha_composite(head)

    # ---- meta rows ----
    meta = text_layer((W * S, H * S))
    md = ImageDraw.Draw(meta)
    fm = mono(450)
    fmb = mono(560)

    def tracked(x, y, txt, font, color, alpha, right=False):
        tr = 0.14 * 19
        widths = [font.getlength(c) / S + tr for c in txt]
        if right:
            x -= sum(widths) - tr
        for c, w in zip(txt, widths):
            md.text((x * S, y * S), c, font=font, fill=color + (int(255 * alpha),), anchor="ls")
            x += w

    mt = expo_out(prog(t, 0.1, 0.9))
    y_top = 104 + 19 * 0.8 + lerp(-14, 0, mt)
    r = 4.5
    md.ellipse(((LEFT) * S, (y_top - 6.5 - r) * S, (LEFT + 2 * r) * S, (y_top - 6.5 + r) * S), fill=ACCENT + (int(255 * mt),))
    tracked(LEFT + 23, y_top, "RULE 01", fm, MUTE, mt)
    tracked(W - LEFT, y_top, "NOTES TO SELF", fm, MUTE, mt, right=True)

    mb = expo_out(prog(t, 0.25, 0.9))
    y_bot = H - 104 - 19 * 0.2 + lerp(14, 0, mb)
    tracked(LEFT, y_bot, "BUILD 0.9", fm, MUTE, mb)
    bar_x1 = W - LEFT
    bar_x0 = bar_x1 - 280
    bar_y = y_bot - 7
    md.rounded_rectangle((bar_x0 * S, (bar_y - 1.5) * S, bar_x1 * S, (bar_y + 1.5) * S), radius=2 * S, fill=TRACK_RGB + (int(255 * mb),))
    bk = quart_out(prog(t, 0.4, PT - 0.4))
    v = round(92 * bk)
    shipped = t >= PT + 0.05
    fill_col = ACCENT if shipped else INK
    if v > 0:
        fx1 = bar_x0 + 280 * v / 100
        if shipped:  # glow pulse at the ship moment
            flash = 1 - prog(t, PT + 0.05, 0.6)
            if flash > 0:
                glow = text_layer((W * S, H * S))
                ImageDraw.Draw(glow).rounded_rectangle((bar_x0 * S, (bar_y - 4) * S, fx1 * S, (bar_y + 4) * S), radius=4 * S, fill=ACCENT + (int(200 * flash),))
                from PIL import ImageFilter
                meta.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10 * S)))
                md = ImageDraw.Draw(meta)
        md.rounded_rectangle((bar_x0 * S, (bar_y - 1.5) * S, fx1 * S, (bar_y + 1.5) * S), radius=2 * S, fill=fill_col + (int(255 * mb),))
    label = "SHIPPED" if shipped else f"{v}%"
    tracked(bar_x0 - 24, y_bot, label, fmb, ACCENT if shipped else INK, mb, right=True)
    frame.alpha_composite(meta)

    # ---- downsample + grain ----
    out = frame.convert("RGB").resize((W, H), Image.LANCZOS)
    a = np.asarray(out).astype(np.float32)
    g = GRAIN[int(t * FPS) % len(GRAIN)]
    a += g[..., None] * 3.2
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGB")


def main():
    bg = make_bg()
    if "--frames" in sys.argv:
        ts = [float(x) for x in sys.argv[sys.argv.index("--frames") + 1].split(",")]
        outdir = sys.argv[sys.argv.index("--frames") + 2] if len(sys.argv) > sys.argv.index("--frames") + 2 else "."
        for t in ts:
            render(t, bg).save(os.path.join(outdir, f"still-{t:.2f}.png"))
        return
    n = int(DUR * FPS)         # 150 frames; the last one is exactly t=5.0, the held final state
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow",
                           "-crf", "14", "-pix_fmt", "yuv420p", "-movflags", "+faststart", os.path.join(HERE, "out.mp4")],
                          stdin=subprocess.PIPE)
    for i in range(n):
        ff.stdin.write(render(i * DUR / (n - 1), bg).tobytes())
        if i % 30 == 0:
            print(f"frame {i}/{n}", flush=True)
    ff.stdin.close()
    ff.wait()


if __name__ == "__main__":
    main()
