#!/usr/bin/env python3
"""Two banner roughs to compare with the odhni banner (../banner.png).
palm.svg:   the banner as a palm-leaf pothi, wrapped in red cloth.
styles.svg: one conch drawn in four state styles, the name in the middle panel."""
import math, random, sys, pathlib
HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from make_art import (RED, GOLD, CREAM, INK, DEEP, OUTLINE, MOUTH, SUTURES, CHAKRA, DYE, FONT_HI,
                      quad, conch, field_pattern, hem, dot, resample)

W, H = 2560, 1440
SX, SY, SW, SH = (W-1546)//2, (H-423)//2, 1546, 423

def pts(poly, s=1, dx=0, dy=0, jit=0, rnd=None):
    return ' '.join(f'{x*s+dx+(rnd.uniform(-jit,jit) if rnd else 0):.1f},{y*s+dy+(rnd.uniform(-jit,jit) if rnd else 0):.1f}' for x, y in poly)

def smooth_path(poly, s, closed=True):
    """Catmull-Rom through the outline so ink and leather shapes are curves, not dots."""
    P = [(x*s, y*s) for x, y in poly]; n = len(P); d = f'M{P[0][0]:.1f},{P[0][1]:.1f}'
    rng = range(n) if closed else range(n-1)
    for i in rng:
        p0, p1, p2, p3 = P[i-1], P[i], P[(i+1) % n], P[(i+2) % n]
        if not closed:
            p0 = P[max(i-1, 0)]; p2 = P[min(i+1, n-1)]; p3 = P[min(i+2, n-1)]
        c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6); c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        d += f' C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}'
    return d + (' Z' if closed else '')

def sutures(s):
    return [[(x*s, y*s) for x, y in quad(*q, 16)] for q in SUTURES]

def polyline(p, **kw):
    a = ' '.join(f'{k.replace("_","-")}="{v}"' for k, v in kw.items())
    return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" {a}/>'

# ---------------------------------------------------------------- palm leaf
def palm():
    rnd = random.Random(5)
    L0, L1, T0, T1 = 70, 2490, 522, 918          # the leaf: fills the desktop band, ~6:1 like a real pothi leaf
    mid = (T0 + T1) / 2
    leaf = (f'M{L0+90},{T0} L{L1-90},{T0+4} Q{L1},{T0+10} {L1},{mid} Q{L1},{T1-8} {L1-90},{T1-2} '
            f'L{L0+90},{T1} Q{L0},{T1-10} {L0},{mid} Q{L0},{T0+8} {L0+90},{T0} Z')
    fibres = []
    y = T0 + 6
    while y < T1 - 4:
        x0 = L0 + rnd.uniform(20, 300); x1 = L1 - rnd.uniform(20, 300)
        fibres.append(f'<path d="M{x0:.0f},{y:.1f} Q{(x0+x1)/2:.0f},{y+rnd.uniform(-2,2):.1f} {x1:.0f},{y+rnd.uniform(-1.5,1.5):.1f}" '
                      f'stroke="{"#8d6128" if rnd.random()<.6 else "#f3d48f"}" stroke-width="{rnd.uniform(.8,2.2):.1f}" opacity="{rnd.uniform(.12,.3):.2f}" fill="none"/>')
        y += rnd.uniform(5, 13)
    holes = [330, 2230]
    ink, rink = '#24160c', '#a3271a'
    s = .52; ccx, ccy = 640, mid + 6
    conch_ink = (f'<g transform="translate({ccx},{ccy}) rotate(-14)">'
                 f'<path d="{smooth_path(OUTLINE, s)}" fill="#f4e2b8" stroke="{ink}" stroke-width="4.5"/>'
                 f'<path d="{smooth_path(MOUTH, s)}" fill="{RED}" stroke="{ink}" stroke-width="3.5"/>'
                 + ''.join(polyline(q, stroke=rink, stroke_width=5, stroke_linecap='round') for q in sutures(s))
                 + ''.join(polyline(q, stroke=ink, stroke_width=1.6) for q in sutures(s)) + '</g>')
    chak = (f'<g transform="translate(1975,{mid})"><polygon points="{pts(CHAKRA[0], .62)}" fill="none" stroke="{ink}" stroke-width="4"/>'
            f'<circle r="{66*.62:.0f}" fill="none" stroke="{rink}" stroke-width="5"/><circle r="{26*.62:.0f}" fill="{rink}" stroke="{ink}" stroke-width="3"/></g>')
    rules = ''.join(f'<line x1="{x}" y1="{T0+26}" x2="{x}" y2="{T1-26}" stroke="{rink}" stroke-width="3" opacity=".8"/>' for x in [450, 462, 2098, 2110])
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>', DYE, field_pattern(11),
         '<linearGradient id="leaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c69548"/><stop offset=".18" stop-color="#ddb469"/>'
         '<stop offset=".6" stop-color="#e2bb72"/><stop offset="1" stop-color="#bf8c42"/></linearGradient>',
         '<filter id="age"><feTurbulence type="fractalNoise" baseFrequency=".006 .03" numOctaves="3" seed="9"/>'
         '<feColorMatrix values="0 0 0 0 .45 0 0 0 0 .27 0 0 0 0 .08 0 0 0 1.3 -.55"/><feComposite in2="SourceGraphic" operator="in"/></filter>',
         '<filter id="shadow"><feGaussianBlur stdDeviation="10"/></filter>',
         f'<clipPath id="leafclip"><path d="{leaf}"/></clipPath></defs>',
         # the red wrapping cloth the pothi is kept in
         f'<rect width="{W}" height="{H}" fill="{RED}"/><rect width="{W}" height="{H}" fill="{RED}" filter="url(#dye)"/>',
         f'<rect width="{W}" height="{H}" fill="url(#field)" opacity=".55"/>',
         f'<path d="{leaf}" transform="translate(6,14)" fill="#2a0806" opacity=".55" filter="url(#shadow)"/>',
         f'<path d="{leaf}" fill="url(#leaf)"/>',
         f'<g clip-path="url(#leafclip)">{"".join(fibres)}<rect width="{W}" height="{H}" fill="#000" filter="url(#age)"/></g>',
         f'<path d="{leaf}" fill="none" stroke="#7a5022" stroke-width="3"/>',
         rules,
         ''.join(f'<circle cx="{x}" cy="{mid}" r="15" fill="#5b130f" stroke="#7a5022" stroke-width="3"/>' for x in holes),
         # the binding cord through the first hole, falling off the leaf
         f'<path d="M{holes[0]},{mid} C{holes[0]-30},{mid+140} {holes[0]-120},{T1+60} {holes[0]-90},{T1+260}" stroke="#e8b33a" stroke-width="7" fill="none" stroke-linecap="round"/>',
         f'<path d="M{holes[0]},{mid} C{holes[0]-30},{mid+140} {holes[0]-120},{T1+60} {holes[0]-90},{T1+260}" stroke="#9c6a12" stroke-width="2" stroke-dasharray="3 7" fill="none"/>',
         f'<text x="150" y="{mid+14}" font-family="{FONT_HI}" font-weight="600" font-size="40" fill="{ink}" opacity=".75">१</text>',
         conch_ink,
         f'<text x="1300" y="{T0+92}" text-anchor="middle" font-family="{FONT_HI}" font-weight="600" font-size="40" fill="{rink}">॥ श्री ॥</text>',
         f'<text x="1300" y="{mid+62}" text-anchor="middle" font-family="{FONT_HI}" font-weight="700" font-size="188" fill="{ink}">कथा शंख</text>',
         f'<text x="1300" y="{mid+150}" text-anchor="middle" font-family="{FONT_HI}" font-weight="600" font-size="44" fill="{rink}">हर कथा, मूल ग्रंथ से</text>',
         chak,
         hem(W, 0, False, 5), hem(W, H, True, 6), '</svg>']
    return '\n'.join(o)

# ---------------------------------------------------------------- one conch, many hands
def panel_frame(x, y, w, h, color, inner):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{color}" stroke-width="6"/>'
            f'<rect x="{x+14}" y="{y+14}" width="{w-28}" height="{h-28}" fill="none" stroke="{inner}" stroke-width="2"/>')

def kathputli_panel(x, y, w, h):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{RED}"/>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{RED}" filter="url(#dye)"/>'
            + conch(x + w/2 - 8, y + h/2 - 6, .45, -14, 8, 3.1, 21) + panel_frame(x, y, w, h, GOLD, GOLD))

def tholu_panel(x, y, w, h):
    """Leather puppet against the lamp-lit screen: translucent dyed hide, punched holes letting light through."""
    s = .45; cx, cy = x + w/2 - 6, y + h/2 - 6; rnd = random.Random(3)
    holes = ''.join(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="3.2" fill="#ffe6a8"/>'
                    for q in sutures(s) for px, py in resample(q, 13, closed=False)[1:])
    inner = [(px*.86, py*.86) for px, py in OUTLINE]
    holes += ''.join(f'<circle cx="{px*s:.1f}" cy="{py*s:.1f}" r="2.6" fill="#ffe6a8"/>' for px, py in resample(inner, 22))
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="url(#lamp)"/>'
            f'<g transform="translate({cx},{cy}) rotate(-10)">'
            f'<path d="{smooth_path(OUTLINE, s)}" fill="#c8551d" opacity=".9" stroke="#3b1406" stroke-width="5"/>'
            f'<path d="{smooth_path(MOUTH, s)}" fill="#8a2a10" opacity=".9" stroke="#3b1406" stroke-width="4"/>'
            f'{holes}</g>' + panel_frame(x, y, w, h, '#3b1406', '#3b1406'))

def madhubani_panel(x, y, w, h):
    """Double outline, fine parallel hatching (kachni), a border of small triangles."""
    s = .45; cx, cy = x + w/2 - 6, y + h/2 - 4; ink = '#1b1410'
    hatch = ''.join(f'<line x1="{i}" y1="-200" x2="{i+120}" y2="200" stroke="#b3201b" stroke-width="2.2"/>' for i in range(-260, 200, 9))
    tri = ''.join(f'<polygon points="{tx},{y+16} {tx+9},{y+30} {tx+18},{y+16}" fill="{ink}"/><polygon points="{tx},{y+h-16} {tx+9},{y+h-30} {tx+18},{y+h-16}" fill="{ink}"/>'
                  for tx in range(x+18, x+w-30, 22))
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#f2c94c"/>'
            f'<clipPath id="mclip"><path d="{smooth_path(OUTLINE, s)}"/></clipPath>'
            f'<g transform="translate({cx},{cy}) rotate(-14)">'
            f'<g clip-path="url(#mclip)">{hatch}</g>'
            f'<path d="{smooth_path(MOUTH, s)}" fill="#f2c94c" stroke="{ink}" stroke-width="3"/>'
            f'<path d="{smooth_path(OUTLINE, s)}" fill="none" stroke="{ink}" stroke-width="3.5"/>'
            f'<path d="{smooth_path(OUTLINE, s*1.07)}" fill="none" stroke="{ink}" stroke-width="3.5"/>'
            + ''.join(polyline(q, stroke=ink, stroke_width=3) + polyline([(a, b+7) for a, b in q], stroke=ink, stroke_width=3) for q in sutures(s))
            + f'</g>{tri}' + panel_frame(x, y, w, h, ink, ink))

def patta_panel(x, y, w, h):
    """Pattachitra: indigo ground, white body, black line, red bands, a dotted ochre border."""
    s = .45; cx, cy = x + w/2 - 6, y + h/2 - 6; ink = '#111'
    dots = ''.join(f'<circle cx="{dx}" cy="{y+10}" r="3" fill="#fff"/><circle cx="{dx}" cy="{y+h-10}" r="3" fill="#fff"/>' for dx in range(x+12, x+w, 16))
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#d9822b"/>'
            f'<rect x="{x+22}" y="{y+22}" width="{w-44}" height="{h-44}" fill="#22306a"/>'
            f'<g transform="translate({cx},{cy}) rotate(-14)">'
            f'<path d="{smooth_path(OUTLINE, s)}" fill="#f7f1e4" stroke="{ink}" stroke-width="5"/>'
            f'<path d="{smooth_path(MOUTH, s)}" fill="#c0281d" stroke="{ink}" stroke-width="4"/>'
            + ''.join(polyline(q, stroke='#c0281d', stroke_width=9, stroke_linecap='round') + polyline(q, stroke=ink, stroke_width=2) for q in sutures(s))
            + f'</g>{dots}' + panel_frame(x, y, w, h, ink, '#f7f1e4'))

def styles():
    py, ph, pw = 516, 360, 360
    xs = {'patta': 120, 'kath': 540, 'tholu': 1660, 'madhu': 2080}
    labels = {'patta': 'पट्टचित्र · ओडिशा', 'kath': 'कठपुतली · राजस्थान', 'tholu': 'तोलु बोम्मलाटा · आंध्र', 'madhu': 'मधुबनी · बिहार'}
    ground = '#1b2350'     # the night backdrop of the puppet stage (stage-set.js)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>', DYE, '<radialGradient id="lamp" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#ffe3a0"/>'
         '<stop offset=".6" stop-color="#f0a850"/><stop offset="1" stop-color="#a8501c"/></radialGradient></defs>',
         f'<rect width="{W}" height="{H}" fill="{ground}"/>',
         ''.join(f'<circle cx="{random.Random(k).uniform(0,W):.0f}" cy="{random.Random(k+999).uniform(0,H):.0f}" r="{random.Random(k+7).uniform(1,2.4):.1f}" fill="#f4d58a" opacity="{random.Random(k+3).uniform(.2,.6):.2f}"/>' for k in range(160)),
         patta_panel(xs['patta'], py, pw, ph), kathputli_panel(xs['kath'], py, pw, ph),
         tholu_panel(xs['tholu'], py, pw, ph), madhubani_panel(xs['madhu'], py, pw, ph),
         ''.join(f'<text x="{xs[k]+pw/2}" y="{py+ph+38}" text-anchor="middle" font-family="{FONT_HI}" font-weight="600" font-size="28" fill="#f4d58a" opacity=".85">{labels[k]}</text>' for k in xs),
         f'<text x="1280" y="{py+118}" text-anchor="middle" font-family="Inter,Helvetica,sans-serif" font-weight="600" font-size="28" letter-spacing="14" fill="{GOLD}">KATHA SHANKH</text>',
         f'<text x="1280" y="{py+282}" text-anchor="middle" font-family="{FONT_HI}" font-weight="700" font-size="170" fill="{GOLD}">कथा शंख</text>',
         f'<text x="1280" y="{py+356}" text-anchor="middle" font-family="{FONT_HI}" font-weight="600" font-size="42" fill="{CREAM}">एक कथा, अनेक कलाएँ</text>',
         '</svg>']
    return '\n'.join(o)

if __name__ == '__main__':
    (HERE / 'palm.svg').write_text(palm()); (HERE / 'styles.svg').write_text(styles()); print('ok')
