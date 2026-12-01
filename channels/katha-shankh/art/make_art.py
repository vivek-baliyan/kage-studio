#!/usr/bin/env python3
"""Channel art for Katha Shankh: the bandhani drop curtain that opens every episode,
with a conch tied into it in dots. Writes banner.svg (2560x1440) and avatar.svg (800x800).
Colors come from engine/src/kit/draw.js so the art matches the videos."""
import math, random, pathlib

HERE = pathlib.Path(__file__).parent
RED, GOLD, CREAM, INK, DEEP = '#b3201b', '#e8b33a', '#fff2d6', '#1a0f0a', '#7d1210'

# conch outline (spire up, mouth to the right), unit = px at scale 1, centred on (0,0)
LEFT = [(0,-300),(-20,-262),(-13,-252),(-46,-216),(-37,-206),(-82,-166),(-70,-156),(-124,-112),
        (-150,-62),(-156,0),(-142,70),(-104,150),(-62,222),(-26,286),(0,322)]
RIGHT = [(14,292),(44,238),(112,170),(170,92),(192,4),(178,-66),(142,-108),(70,-156),(82,-166),
         (37,-206),(46,-216),(13,-252),(20,-262)]
OUTLINE = LEFT + RIGHT
MOUTH = [(58,-96),(132,-60),(160,6),(148,82),(110,150),(58,214),(28,246),(20,170),(30,60),(34,-30)]
SUTURES = [[(-46,-216),(0,-204),(46,-216)], [(-82,-166),(0,-148),(82,-166)],
           [(-124,-112),(-20,-86),(58,-96)], [(-150,-40),(-60,-30),(34,-30)]]

def inside(p, poly):
    x, y = p; c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i-1]
        if (y1 > y) != (y2 > y) and x < (x2-x1)*(y-y1)/(y2-y1)+x1: c = not c
    return c

def quad(a, c, b, n=24):
    return [((1-t)**2*a[0]+2*(1-t)*t*c[0]+t*t*b[0], (1-t)**2*a[1]+2*(1-t)*t*c[1]+t*t*b[1]) for t in [i/n for i in range(n+1)]]

def seg_dist(p, a, b):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx-ax, by-ay; L = dx*dx+dy*dy or 1
    t = max(0, min(1, ((px-ax)*dx+(py-ay)*dy)/L))
    return math.hypot(px-ax-t*dx, py-ay-t*dy)

def near(p, line, d):
    return any(seg_dist(p, line[i], line[i+1]) < d for i in range(len(line)-1))

def resample(poly, step, closed=True):
    pts = poly + ([poly[0]] if closed else []); out = []
    for i in range(len(pts)-1):
        (x1, y1), (x2, y2) = pts[i], pts[i+1]; n = max(1, int(math.hypot(x2-x1, y2-y1)/step))
        out += [(x1+(x2-x1)*k/n, y1+(y2-y1)*k/n) for k in range(n)]
    return out

def dot(x, y, r, rnd, fill=CREAM, pinch=GOLD):
    """One tied dot: never round, a little dye bleed, the pinch where the thread was."""
    rx, ry, a = r*rnd.uniform(.85, 1.15), r*rnd.uniform(.75, 1.05), rnd.uniform(0, 180)
    o = f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" transform="rotate({a:.0f} {x:.1f} {y:.1f})" fill="{fill}" opacity="{rnd.uniform(.82,1):.2f}"/>'
    if pinch and r > 2.2:
        o += f'<circle cx="{x+rnd.uniform(-.4,.4)*r:.1f}" cy="{y+rnd.uniform(-.4,.4)*r:.1f}" r="{r*.32:.1f}" fill="{pinch}" opacity=".85"/>'
    return o

def conch(cx, cy, scale, rot, spacing, r, seed):
    rnd = random.Random(seed)
    T = lambda p: (p[0]*scale, p[1]*scale)
    poly, mouth = [T(p) for p in OUTLINE], [T(p) for p in MOUTH]
    sut = [[T(q) for q in quad(*s)] for s in SUTURES]
    o = [f'<g transform="translate({cx},{cy}) rotate({rot})">',
         '<polygon points="' + ' '.join(f'{x:.0f},{y:.0f}' for x, y in mouth) + f'" fill="{DEEP}" opacity=".75"/>']
    ys = int(spacing*.87)
    for j, y in enumerate(range(int(-340*scale), int(340*scale), ys)):
        for x in range(int(-200*scale), int(220*scale), spacing):
            p = (x + (spacing/2 if j % 2 else 0) + rnd.uniform(-1.4, 1.4), y + rnd.uniform(-1.4, 1.4))
            if not inside(p, poly) or inside(p, mouth): continue
            if any(near(p, s, spacing*.62) for s in sut): continue
            if near(p, poly + [poly[0]], spacing*.7): continue
            o.append(dot(*p, r, rnd))
    for p in resample(poly, spacing*1.05):          # outline: bigger gold dots
        o.append(dot(p[0]+rnd.uniform(-1, 1), p[1]+rnd.uniform(-1, 1), r*1.25, rnd, GOLD, DEEP))
    for p in resample(mouth, spacing*1.1):          # lip of the mouth
        o.append(dot(p[0], p[1], r*1.05, rnd, GOLD, None))
    for s in sut:                                    # spiral seams: a thin row of small dots
        for p in resample(s, spacing*.8, closed=False)[1:]:
            o.append(dot(p[0], p[1], r*.55, rnd, GOLD, None))
    o.append('</g>')
    return ''.join(o)

def field_pattern(seed, tile=168, step=42):
    """Bandhani field: four-dot flowers and single dots, each one tied by hand, so no two sit alike."""
    rnd = random.Random(seed); o = [f'<pattern id="field" width="{tile}" height="{tile}" patternUnits="userSpaceOnUse">']
    for gy in range(0, tile, step):
        for gx in range(0, tile, step):
            x, y = gx + rnd.uniform(-3, 3) + 10, gy + rnd.uniform(-3, 3) + 10
            for dx, dy in [(-4.5, 0), (4.5, 0), (0, -4.5), (0, 4.5)]:
                o.append(dot(x+dx, y+dy, 2.6, rnd, CREAM, None))
            o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.5" fill="{GOLD}"/>')
            o.append(dot(x + step/2 + rnd.uniform(-2, 2), y + step/2 + rnd.uniform(-2, 2), 2.5, rnd, CREAM, None))
    o.append('</pattern>'); return ''.join(o)

DYE = ('<filter id="dye" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0025 .004" numOctaves="3" seed="7"/>'
       '<feColorMatrix values="0 0 0 0 .32 0 0 0 0 .02 0 0 0 0 .02 0 0 0 1.1 -.45"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
       '<filter id="weave"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="3"/>'
       '<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .16 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>')

def creases(w, h, n, seed):
    """The cloth comes off the knots crinkled: long soft folds, lighter on top, darker under."""
    rnd = random.Random(seed); o = []
    for _ in range(n):
        x0 = rnd.uniform(-.1, 1.1)*w; dx = rnd.uniform(-.25, .25)*w
        d = f'M{x0:.0f},-20 Q{x0+dx*.5+rnd.uniform(-80,80):.0f},{h/2:.0f} {x0+dx:.0f},{h+20}'
        o.append(f'<path d="{d}" stroke="#ffd9c8" stroke-width="{rnd.uniform(2,5):.1f}" fill="none" opacity=".07"/>')
        o.append(f'<path d="{d}" transform="translate(5,0)" stroke="#3a0605" stroke-width="{rnd.uniform(5,10):.1f}" fill="none" opacity=".12"/>')
    return ''.join(o)

def hem(w, y, flip, seed):
    """Gold border stitched along the curtain's edge, the same zigzag as the stage."""
    rnd = random.Random(seed); band = 46; top = y if not flip else y - band
    o = [f'<rect x="0" y="{top}" width="{w}" height="{band}" fill="{DEEP}"/>']
    pts = []; x = 0
    while x <= w + 20:
        pts.append(f'{x:.0f},{top + (8 if (len(pts) % 2) else band-8) + rnd.uniform(-1.5,1.5):.1f}'); x += 22 + rnd.uniform(-2, 2)
    o.append(f'<polyline points="{" ".join(pts)}" fill="none" stroke="{GOLD}" stroke-width="4"/>')
    return ''.join(o)


# ---- middle layer: elephants tied in gold dots (the haathi is a classic bandhani motif) ----
_E = [(20,60),(34,30),(70,14),(115,10),(150,18),(165,14),(185,18),(200,32),(208,52),(212,80),(214,110),
      (216,138),(222,152),(232,156),(236,148),(242,152),(238,164),(222,168),(206,158),(199,134),(195,108),(191,92),
      (184,96),(178,100),(172,112),(174,170),(152,170),(150,130),(128,134),(100,136),(76,132),(72,170),(50,170),
      (46,124),(30,112),(20,88)]
_TAIL = [(22,68),(10,84),(8,114),(14,114),(16,88),(24,78)]
_EAR = [(168,30),(148,50),(150,82),(170,96)]
_JHOOL = [(66,18),(146,20),(144,84),(124,104),(104,110),(84,104),(66,84)]
_TUSK = [(190,98),(204,110),(216,108)]
ELEPHANT = dict(shapes=[[(x-120, y-90) for x, y in _E], [(x-120, y-90) for x, y in _TAIL]],
                seams=[[(x-120, y-90) for x, y in _EAR], [(x-120, y-90) for x, y in _JHOOL + _JHOOL[:1]]],
                tusk=[(x-120, y-90) for x, y in _TUSK], eye=(180-120, 46-90))

def elephant(cx, cy, scale, flip, spacing, r, seed):
    rnd = random.Random(seed); T = lambda p: (p[0]*scale, p[1]*scale)
    shapes = [[T(q) for q in sh] for sh in ELEPHANT['shapes']]
    seams = [[T(q) for q in sm] for sm in ELEPHANT['seams']]
    o = [f'<g transform="translate({cx},{cy}) scale({-1 if flip else 1},1)">']
    ys = int(spacing*.87)
    for j, y in enumerate(range(int(-100*scale), int(100*scale), ys)):
        for x in range(int(-130*scale), int(130*scale), spacing):
            p = (x + (spacing/2 if j % 2 else 0) + rnd.uniform(-1.2, 1.2), y + rnd.uniform(-1.2, 1.2))
            if not any(inside(p, sh) for sh in shapes): continue
            if any(near(p, sm, spacing*.6) for sm in seams): continue
            if any(near(p, sh + [sh[0]], spacing*.7) for sh in shapes): continue
            if rnd.random() < .55: continue
            o.append(dot(*p, r*.6, rnd, GOLD, None))
    for sh in shapes:
        for q in resample(sh, spacing*1.05):
            o.append(dot(q[0]+rnd.uniform(-1, 1), q[1]+rnd.uniform(-1, 1), r*1.15, rnd, GOLD, DEEP))
    for sm in seams:
        for q in resample(sm, spacing*.8, closed=False):
            o.append(dot(q[0], q[1], r*.5, rnd, GOLD, None))
    for q in resample([T(q) for q in ELEPHANT['tusk']], spacing*.7, closed=False):
        o.append(dot(q[0], q[1], r*.9, rnd, CREAM, None))
    ex, ey = T(ELEPHANT['eye']); o.append(f'<circle cx="{ex:.1f}" cy="{ey:.1f}" r="{r*1.1:.1f}" fill="{DEEP}"/>')
    o.append('</g>'); return ''.join(o)

def elephant_reserve(cx, cy, scale, flip, pad):
    """Mask shape: keeps the field dots off the elephant, the way a tied motif sits in clear cloth."""
    pts = ' '.join(f'{x*scale:.0f},{y*scale:.0f}' for x, y in ELEPHANT['shapes'][0])
    return (f'<g transform="translate({cx},{cy}) scale({-1 if flip else 1},1)"><polygon points="{pts}" fill="#000" '
            f'stroke="#000" stroke-width="{pad}" stroke-linejoin="round"/></g>')

# ---- back layer: weapons from the stories as second-dye-bath silhouettes ----
def _circle(cx, cy, r, n=48):
    return [(cx + r*math.cos(2*math.pi*k/n), cy + r*math.sin(2*math.pi*k/n)) for k in range(n)]
GADA = [_circle(0, -80, 64), _circle(0, -152, 16), [(-10,-24),(10,-24),(10,150),(-10,150)], _circle(0, 160, 18)]
BOW = [quad((0,-165),(-190,0),(0,165), 40) + list(reversed(quad((10,-150),(-120,0),(10,150), 40))), [(-74,-22),(-52,-22),(-52,22),(-74,22)],
       [(-2,-160),(3,-160),(3,160),(-2,160)]]
PARASHU = [[(-9,-160),(9,-160),(9,165),(-9,165)],
           [(9,-128),(52,-142),(100,-156)] + quad((100,-156),(142,-70),(100,14), 24)[1:] + [(52,-6),(9,-26)],
           [(-9,-108),(-48,-86),(-9,-62)]]
_teeth = [(130 if k % 2 == 0 else 100) for k in range(40)]
CHAKRA = [[(t*math.cos(2*math.pi*k/40), t*math.sin(2*math.pi*k/40)) for k, t in enumerate(_teeth)],
          list(reversed(_circle(0, 0, 66))), _circle(0, 0, 26)]   # evenodd: rim, hole, hub

BLEED = ('<filter id="bleed" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" '
         'baseFrequency=".035" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>')

def silhouette(shapes, cx, cy, scale, rot, fill='#7e1411'):
    d = ' '.join('M' + ' L'.join(f'{x*scale:.1f},{y*scale:.1f}' for x, y in sh) + ' Z' for sh in shapes)
    return f'<path d="{d}" transform="translate({cx},{cy}) rotate({rot})" fill="{fill}" fill-rule="evenodd" opacity=".9" filter="url(#bleed)"/>'

def weapon_rows(W, H, seed):
    rnd = random.Random(seed); kinds = [GADA, BOW, PARASHU, CHAKRA]; o = []
    for row, (y, off) in enumerate([(282, 0), (1158, 180)]):
        for i in range(8):
            x = 130 + off + i*360
            if x > W - 60: continue
            k = kinds[(i + row*2) % 4]
            sc = (.95 if k is CHAKRA else 1.12) * rnd.uniform(.94, 1.04)
            o.append(silhouette(k, x, y, sc, rnd.uniform(-9, 9) + (0 if k is CHAKRA else (12 if i % 2 else -12))))
    return ''.join(o)

FONT_HI = "'Kohinoor Devanagari','Devanagari Sangam MN',sans-serif"

def kinar_pattern(seed, tile=96, step=32):
    """Border field: sparse single dots on the darker dye."""
    rnd = random.Random(seed); o = [f'<pattern id="kinar" width="{tile}" height="{tile}" patternUnits="userSpaceOnUse">']
    for gy in range(0, tile, step):
        for gx in range(0, tile, step):
            o.append(dot(gx + 8 + rnd.uniform(-2, 2) + (step/2 if (gy//step) % 2 else 0), gy + 8 + rnd.uniform(-2, 2), 2.1, rnd, CREAM, None))
    o.append('</pattern>'); return ''.join(o)

def dot_line(x0, x1, y, step, r, rnd, fill):
    o = []; x = x0
    while x <= x1:
        o.append(dot(x + rnd.uniform(-1, 1), y + rnd.uniform(-1.2, 1.2), r, rnd, fill, None)); x += step
    return ''.join(o)

def frieze(W, y, seed, flip=False):
    """Weapons in a steady row, upright, mirrored about a central chakra, a rosette between each."""
    rnd = random.Random(seed); o = []
    order = [GADA, BOW, PARASHU]
    gap = 300; n = 4
    xs = [W/2 + k*gap for k in range(-n, n + 1)]
    for k, x in zip(range(-n, n + 1), xs):
        if k == 0: kind, sc = CHAKRA, .78
        else:
            kind = order[(abs(k) - 1) % 3]; sc = .78 if kind is not BOW else .74
        rot = 180 if flip else 0
        path = silhouette(kind, x, y, sc, rot, fill='#a41c18')
        o.append(path if k >= 0 or kind is CHAKRA else f'<g transform="translate({2*x:.0f},0) scale(-1,1)">{path}</g>')
        if k < n:   # rosette between motifs
            rx = x + gap/2
            for dx, dy in [(-7, 0), (7, 0), (0, -7), (0, 7)]:
                o.append(dot(rx + dx, y + dy, 3.4, rnd, CREAM, None))
            o.append(f'<circle cx="{rx:.0f}" cy="{y}" r="2.2" fill="{GOLD}"/>')
    return ''.join(o)

def banner():
    W, H = 2560, 1440
    # YouTube safe area (all devices): 1546 x 423 centred; desktop shows the full-width 423 band
    sx, sy, sw, sh = (W-1546)//2, (H-423)//2, 1546, 423
    B0, B1 = 452, 988                      # red body; maroon kinar above and below (TV only)
    ccx, ccy = sx + 262, sy + sh//2 + 2
    tx = sx + 500
    cx0, cy0, cw, ch = sx - 20, sy + 8, sw + 40, sh - 16
    EL, ES = 258, 1.42
    rr = random.Random(8)
    clear = (f'<mask id="clear"><rect width="{W}" height="{H}" fill="#fff"/>'
             f'<rect x="{cx0}" y="{cy0}" width="{cw}" height="{ch}" rx="{ch//2}" fill="#000"/>'
             + elephant_reserve(EL, H//2 + 6, ES, False, 40) + elephant_reserve(W - EL, H//2 + 6, ES, True, 40) + '</mask>')
    frame = [(cx0 + ch/2 + (cw - ch) * i/150, cy0) for i in range(151)]
    frame += [(cx0 + cw - ch/2 + ch/2*math.cos(a), cy0 + ch/2 + ch/2*math.sin(a)) for a in [-math.pi/2 + math.pi*i/40 for i in range(41)]]
    frame += [(cx0 + cw - ch/2 - (cw - ch) * i/150, cy0 + ch) for i in range(151)]
    frame += [(cx0 + ch/2 - ch/2*math.cos(a), cy0 + ch/2 - ch/2*math.sin(a)) for a in [-math.pi/2 + math.pi*i/40 for i in range(41)]]
    border = ''.join(dot(x + rr.uniform(-1.5, 1.5), y + rr.uniform(-1.5, 1.5), 4.2, rr, GOLD, DEEP) for x, y in frame)
    KIN = '#5c100d'
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>', DYE, BLEED, field_pattern(11), kinar_pattern(12), clear,
         f'<clipPath id="body"><rect x="0" y="{B0}" width="{W}" height="{B1-B0}"/></clipPath></defs>',
         f'<rect width="{W}" height="{H}" fill="{KIN}"/>',
         f'<rect width="{W}" height="{H}" fill="url(#kinar)" opacity=".55"/>',
         frieze(W, (46 + B0)//2 + 4, 17), frieze(W, (B1 + H - 46)//2 - 4, 18, flip=True),
         f'<g clip-path="url(#body)"><rect width="{W}" height="{H}" fill="{RED}"/>',
         f'<rect width="{W}" height="{H}" fill="{RED}" filter="url(#dye)"/>',
         f'<rect width="{W}" height="{H}" fill="url(#field)" mask="url(#clear)" opacity=".7"/></g>',
         dot_line(10, W, B0 + 14, 14, 3.0, rr, GOLD), dot_line(10, W, B1 - 14, 14, 3.0, rr, GOLD),
         border,
         elephant(EL, H//2 + 6, ES, False, 9, 3.4, 41), elephant(W - EL, H//2 + 6, ES, True, 9, 3.4, 42),
         conch(ccx, ccy, .58, -14, 8, 2.9, 21),
         f'<text x="{tx}" y="{sy+118}" font-family="Inter,Helvetica,sans-serif" font-weight="600" font-size="34" letter-spacing="14" fill="{GOLD}">KATHA SHANKH</text>',
         f'<text x="{tx-8}" y="{sy+300}" font-family="{FONT_HI}" font-weight="700" font-size="196" fill="{GOLD}" stroke="{DEEP}" stroke-width="3" paint-order="stroke">कथा शंख</text>',
         f'<text x="{tx}" y="{sy+372}" font-family="{FONT_HI}" font-weight="600" font-size="46" fill="{CREAM}">हर कथा, मूल ग्रंथ से</text>',
         hem(W, 0, False, 5), hem(W, H, True, 6),
         f'<rect width="{W}" height="{H}" filter="url(#weave)" fill="#000"/>',
         '</svg>']
    return '\n'.join(o)

def avatar():
    S = 800
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">',
         '<defs>', DYE, '</defs>',
         f'<rect width="{S}" height="{S}" fill="{RED}"/>',
         f'<rect width="{S}" height="{S}" fill="{RED}" filter="url(#dye)"/>',
         conch(S/2 - 16, S/2 + 4, 1.08, -14, 16, 6.2, 33),
         f'<rect width="{S}" height="{S}" filter="url(#weave)" fill="#000"/>',
         '</svg>']
    return '\n'.join(o)

if __name__ == '__main__':
    (HERE / 'banner.svg').write_text(banner())
    (HERE / 'avatar.svg').write_text(avatar())
    for f in ['banner.svg', 'avatar.svg']:
        print(f, (HERE / f).stat().st_size // 1024, 'KB')
