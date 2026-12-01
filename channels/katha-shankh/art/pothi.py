#!/usr/bin/env python3
"""Katha Shankh channel art: the banner as a palm-leaf pothi on its red bandhani wrapper.

Writes banner.svg (2560x1440) and avatar.svg (800x800). Render to PNG with headless Chrome
(see channel.md). The phone shows only the centre 1546x423, desktop the full-width 423 band,
TV everything: the leaf fills the desktop band, the name and the conch sit inside the phone area,
and the bundle, the cord and the cloth fill the TV area.
"""
import math, random, pathlib, sys
HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE))
from make_art import RED, GOLD, OUTLINE, MOUTH, SUTURES, CHAKRA, DYE, FONT_HI, quad, field_pattern, hem

W, H = 2560, 1440
INK, RINK = '#24160c', '#a3271a'           # lampblack and red ink
LEAF, LEAF_EDGE = '#dcb56c', '#7a5022'

def pts(poly, s=1):
    return ' '.join(f'{x*s:.1f},{y*s:.1f}' for x, y in poly)

def smooth(P, closed=True):
    n = len(P); d = f'M{P[0][0]:.1f},{P[0][1]:.1f}'
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = P[i-1], P[i], P[(i+1) % n], P[(i+2) % n]
        if not closed:
            p0 = P[max(i-1, 0)]; p3 = P[min(i+2, n-1)]
        c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6); c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        d += f' C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}'
    return d + (' Z' if closed else '')

def wobble(rnd, amp):
    """A few slow sines: the uneven edge of a leaf cut by hand."""
    waves = [(rnd.uniform(1.5, 6), rnd.uniform(0, 6.3), amp * rnd.uniform(.4, 1)) for _ in range(3)]
    return lambda t: sum(a * math.sin(f * t * 6.283 + p) for f, p, a in waves)

def leaf_outline(L0, L1, T0, T1, seed, taper=10):
    """A palm leaf: long sides that wander a little, one end slightly narrower, rounded cut ends."""
    rnd = random.Random(seed); top, bot = wobble(rnd, 1.6), wobble(rnd, 1.6)
    mid = (T0 + T1) / 2; r = (T1 - T0) / 2; rx = r * .7
    def edge(t, side):                                         # side -1 top, +1 bottom
        return mid + side * (r - taper * t) + (top(t) if side < 0 else bot(t))
    xs = lambda t: L0 + rx + t * (L1 - L0 - 2*rx)
    P = [(xs(i/40), edge(i/40, -1)) for i in range(41)]
    ry = r - taper
    P += [(L1 - rx + rx * math.cos(a), mid + ry * math.sin(a)) for a in [-math.pi/2 + math.pi*i/10 for i in range(1, 10)]]
    P += [(xs(1 - i/40), edge(1 - i/40, 1)) for i in range(41)]
    P += [(L0 + rx + rx * math.cos(a), mid + r * math.sin(a)) for a in [math.pi/2 + math.pi*i/10 for i in range(1, 10)]]
    return smooth(P)

def fibres(L0, L1, T0, T1, seed, light='#f6dc9c', dark='#8d6128'):
    """Veins run the whole length of a palm leaf."""
    rnd = random.Random(seed); o = []; y = T0 + 3
    while y < T1 - 2:
        x0 = L0 + rnd.uniform(0, 200); x1 = L1 - rnd.uniform(0, 200); dy = rnd.uniform(-3, 3)
        o.append(f'<path d="M{x0:.0f},{y:.1f} Q{(x0+x1)/2:.0f},{y+dy:.1f} {x1:.0f},{y+rnd.uniform(-1,1):.1f}" fill="none" '
                 f'stroke="{dark if rnd.random() < .55 else light}" stroke-width="{rnd.uniform(.6, 1.8):.1f}" opacity="{rnd.uniform(.1, .32):.2f}"/>')
        y += rnd.uniform(2.5, 8)
    return ''.join(o)

FILTERS = (
    # long lengthwise streaks
    '<filter id="streak" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".0016 .09" numOctaves="4" seed="3"/>'
    '<feColorMatrix values="0 0 0 0 .40 0 0 0 0 .24 0 0 0 0 .07 0 0 0 2.2 -1.0"/></filter>'
    # foxing: soft brown blotches where the leaf has aged
    '<filter id="fox" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".0035 .011" numOctaves="3" seed="21"/>'
    '<feColorMatrix values="0 0 0 0 .45 0 0 0 0 .26 0 0 0 0 .08 0 0 0 2.6 -1.35"/></filter>'
    # pale sheen streaks
    '<filter id="sheen" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".001 .05" numOctaves="2" seed="8"/>'
    '<feColorMatrix values="0 0 0 0 1 0 0 0 0 .93 0 0 0 0 .74 0 0 0 2.4 -1.25"/></filter>'
    '<filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>'
    '<filter id="edge"><feGaussianBlur stdDeviation="9"/></filter>'
    '<filter id="fold" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="46"/></filter>')

def leaf(d, cid, box, seed, base=LEAF, extra=''):
    L0, L1, T0, T1 = box
    return (f'<clipPath id="{cid}"><path d="{d}"/></clipPath>'
            f'<path d="{d}" fill="{base}"/>'
            f'<g clip-path="url(#{cid})">'
            f'<rect x="{L0}" y="{T0-20}" width="{L1-L0}" height="{T1-T0+40}" filter="url(#sheen)" opacity=".7"/>'
            f'<rect x="{L0}" y="{T0-20}" width="{L1-L0}" height="{T1-T0+40}" filter="url(#streak)" opacity=".75"/>'
            f'<rect x="{L0}" y="{T0-20}" width="{L1-L0}" height="{T1-T0+40}" filter="url(#fox)" opacity=".8"/>'
            + fibres(L0, L1, T0, T1, seed) + extra +
            f'<path d="{d}" fill="none" stroke="#6b4418" stroke-width="36" opacity=".38" filter="url(#edge)"/></g>'
            f'<path d="{d}" fill="none" stroke="{LEAF_EDGE}" stroke-width="2.4"/>')

def conch_ink(cx, cy, s, rot):
    sut = [[(x*s, y*s) for x, y in quad(*q, 16)] for q in SUTURES]
    line = lambda p, **kw: ('<polyline points="' + ' '.join(f'{x:.1f},{y:.1f}' for x, y in p) + '" fill="none" '
                            + ' '.join(f'{k.replace("_", "-")}="{v}"' for k, v in kw.items()) + '/>')
    return (f'<g transform="translate({cx},{cy}) rotate({rot})">'
            f'<path d="{smooth([(x*s, y*s) for x, y in OUTLINE])}" fill="#f3e0b4" fill-opacity=".85" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
            f'<path d="{smooth([(x*s, y*s) for x, y in MOUTH])}" fill="{RED}" stroke="{INK}" stroke-width="3.5"/>'
            + ''.join(line(q, stroke=RINK, stroke_width=5, stroke_linecap='round') for q in sut)
            + ''.join(line(q, stroke=INK, stroke_width=1.6) for q in sut) + '</g>')

def chakra_ink(cx, cy, s):
    return (f'<g transform="translate({cx},{cy})"><polygon points="{pts(CHAKRA[0], s)}" fill="none" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
            f'<circle r="{66*s:.1f}" fill="none" stroke="{RINK}" stroke-width="5"/>'
            f'<circle r="{26*s:.1f}" fill="{RINK}" stroke="{INK}" stroke-width="3"/></g>')

def hole(x, y):
    """The binding hole, with the small ruled circle scribes left blank around it."""
    return (f'<circle cx="{x}" cy="{y}" r="44" fill="none" stroke="{RINK}" stroke-width="2.6" opacity=".85"/>'
            f'<circle cx="{x}" cy="{y}" r="36" fill="none" stroke="{RINK}" stroke-width="1.4" opacity=".7"/>'
            f'<circle cx="{x}" cy="{y}" r="13" fill="#3a0b08" stroke="{LEAF_EDGE}" stroke-width="2.5"/>')

def cord(x, y, end):
    """Twisted cotton cord from the binding hole, loose on the cloth, ending in a knot and tassel."""
    ex, ey = end
    d = f'M{x},{y} C{x-20},{y+120} {x-150},{y+190} {x-170},{y+300} S{ex+80},{ey-140} {ex},{ey}'
    tassel = ''.join(f'<line x1="{ex}" y1="{ey}" x2="{ex + dx}" y2="{ey + 70 + abs(dx)*.2}" stroke="#c99a3a" stroke-width="3" stroke-linecap="round"/>'
                     for dx in range(-16, 17, 4))
    return (f'<path d="{d}" stroke="#2a0806" stroke-width="12" fill="none" opacity=".35" transform="translate(4,7)" filter="url(#soft)"/>'
            f'<path d="{d}" stroke="#c99a3a" stroke-width="9" fill="none" stroke-linecap="round"/>'
            f'<path d="{d}" stroke="#7a5418" stroke-width="9" fill="none" stroke-dasharray="2 7" opacity=".6"/>'
            f'<path d="{d}" stroke="#f1d38a" stroke-width="2" fill="none" stroke-dasharray="4 5" stroke-dashoffset="3" opacity=".7"/>'
            + tassel + f'<circle cx="{ex}" cy="{ey}" r="11" fill="#b5852f" stroke="#7a5418" stroke-width="2"/>'
            f'<circle cx="{x}" cy="{y}" r="9" fill="#c99a3a" stroke="#7a5418" stroke-width="2"/>')

def banner():
    L0, L1, T0, T1 = 80, 2480, 556, 884                     # ~7.3:1, inside the desktop band (508..931)
    mid = (T0 + T1) / 2
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>', DYE, field_pattern(11), FILTERS, '</defs>',
         # the red bandhani cloth the bundle is kept in, with soft folds
         f'<rect width="{W}" height="{H}" fill="{RED}"/><rect width="{W}" height="{H}" fill="{RED}" filter="url(#dye)"/>',
         f'<rect width="{W}" height="{H}" fill="url(#field)" opacity=".55"/>',
         '<g filter="url(#fold)">'
         '<path d="M-100,300 C600,240 1300,380 2700,250 L2700,330 C1400,450 600,330 -100,400 Z" fill="#4a0705" opacity=".16"/>'
         '<path d="M-100,1100 C700,1040 1500,1180 2700,1070 L2700,1150 C1500,1250 700,1130 -100,1180 Z" fill="#4a0705" opacity=".15"/>'
         '<path d="M-100,190 C800,150 1500,250 2700,160 L2700,215 C1500,300 800,210 -100,245 Z" fill="#ff9a7a" opacity=".06"/>'
         '</g>']
    # the bundle: a lacquered wooden cover at the bottom, then older leaves, each a little out of line
    cover = leaf_outline(L0 - 30, L1 + 34, T0 - 14, T1 + 34, 90, taper=4)
    o.append(f'<path d="{cover}" transform="translate(8,22)" fill="#2a0806" opacity=".6" filter="url(#soft)"/>')
    o.append(f'<path d="{cover}" fill="#5c100d" stroke="#2e0705" stroke-width="3"/>')
    o.append(f'<path d="{leaf_outline(L0 - 14, L1 + 18, T0 + 2, T1 + 20, 90, taper=4)}" fill="none" stroke="{GOLD}" stroke-width="4" stroke-dasharray="1 13" stroke-linecap="round" opacity=".9"/>')
    for i, (dx, dy, c) in enumerate([(34, 18, '#b4863f'), (-30, 12, '#c2944c'), (16, 6, '#cfa45c')]):
        box = (L0 + dx, L1 + dx, T0 + dy, T1 + dy)
        d = leaf_outline(*box, 40 + i, taper=10)
        o.append(leaf(d, f'under{i}', box, 60 + i, base=c))
    box = (L0, L1, T0, T1); d = leaf_outline(*box, 7)
    o.append(f'<path d="{d}" transform="translate(3,6)" fill="#3a1a08" opacity=".35" filter="url(#soft)"/>')
    rules = ''.join(f'<line x1="{x}" y1="{T0+24}" x2="{x}" y2="{T1-24}" stroke="{RINK}" stroke-width="3" opacity=".8"/>'
                    for x in [455, 467, 2093, 2105])
    o.append(leaf(d, 'top', box, 7, extra=rules))
    o += [hole(330, mid + 4), hole(2232, mid + 6),
          f'<text x="168" y="{mid+16}" font-family="{FONT_HI}" font-weight="600" font-size="42" fill="{INK}" opacity=".75">१</text>',
          conch_ink(660, mid + 8, .43, -14),
          f'<text x="1290" y="{T0+74}" text-anchor="middle" font-family="{FONT_HI}" font-weight="600" font-size="36" fill="{RINK}">॥ श्री ॥</text>',
          f'<text x="1290" y="{mid+58}" text-anchor="middle" font-family="{FONT_HI}" font-weight="700" font-size="176" fill="{INK}" opacity=".93">कथा शंख</text>',
          f'<text x="1290" y="{mid+132}" text-anchor="middle" font-family="{FONT_HI}" font-weight="600" font-size="42" fill="{RINK}">हर कथा, मूल ग्रंथ से</text>',
          chakra_ink(1940, mid + 4, .58),
          cord(330, mid + 4, (250, 1250)),
          hem(W, 0, False, 5), hem(W, H, True, 6), '</svg>']
    return '\n'.join(o)

def avatar():
    """A square of the same leaf, the inked conch on it, a red cloth ring where YouTube crops the circle."""
    S = 800; d = f'M0,0 H{S} V{S} H0 Z'
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">',
         '<defs>', DYE, field_pattern(11), FILTERS, '</defs>',
         leaf(d, 'sq', (0, S, 0, S), 3),
         conch_ink(S/2 - 22, S/2 + 6, 1.0, -14),
         f'<circle cx="{S/2}" cy="{S/2}" r="{S/2 - 18}" fill="none" stroke="{RED}" stroke-width="38"/>',
         f'<circle cx="{S/2}" cy="{S/2}" r="{S/2 - 18}" fill="none" stroke="{GOLD}" stroke-width="5" stroke-dasharray="1 16" stroke-linecap="round"/>',
         '</svg>']
    return '\n'.join(o)

if __name__ == '__main__':
    (HERE / 'banner.svg').write_text(banner())
    (HERE / 'avatar.svg').write_text(avatar())
    for f in ['banner.svg', 'avatar.svg']:
        print(f, (HERE / f).stat().st_size // 1024, 'KB')
