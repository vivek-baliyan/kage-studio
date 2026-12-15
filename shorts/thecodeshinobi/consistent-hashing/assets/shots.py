#!/usr/bin/env python3
"""Shots for consistent-hashing, picked direction: hybrid (owner, 2026-12-13).
The built object (server row that bends into a ring) carries the mechanism; our real measure.py run carries every number.
Two keyframes per shot (a = start, b = end). Run from the repo root:
    python3 shorts/thecodeshinobi/consistent-hashing/assets/shots.py
    engines/shots/render.sh shorts/thecodeshinobi/consistent-hashing/out/stills
"""
import math, sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); from directions import *   # brand b, kit, STYLE, term()

OUT = ROOT / 'shorts/thecodeshinobi/consistent-hashing/out/stills'
RUN = 'our run, measure.py · 2026-12-13'
KARGER = 'Karger et al., STOC · 1997-05'
DYN = 'Dynamo, SOSP · 2007-10'
X = STYLE + '''<style>
.code{font:700 44px/1.3 Data;text-align:center}
.code .r{color:var(--m55)}
.chip{display:inline-block;font:700 34px Data;border:3px solid var(--ink);border-radius:10px;padding:4px 14px}
.bars{display:flex;gap:22px;align-items:flex-end;justify-content:center;height:80px}
.lb{width:90px;background:var(--ink);border-radius:8px 8px 0 0}
.bars.dim .lb{background:var(--m35)}
.cols{display:flex;gap:40px;justify-content:center}
.cols>div{text-align:center}
.box{justify-content:flex-start;padding-top:50px}
.end{display:flex;flex-direction:column;align-items:center;gap:30px}
.end svg{width:300px;height:300px}
</style>'''

L = {  # spoken lines (script.md, approved 2026-12-13)
    1: 'You have four cache servers, and you add a fifth to handle the load. Now four out of five keys point at the wrong server.',
    2: 'The usual way is hash of the key, mod the number of servers, and the remainder is the server.',
    3: 'We tried a hundred thousand keys. Mod four to mod five moved eighty percent of them.',
    4: 'So most of the cache is suddenly useless.',
    5: 'The fix is consistent hashing: servers and keys on one ring, like a clock face.',
    6: 'Each key walks clockwise and belongs to the first server it meets.',
    7: 'On a ring, a new server takes only the keys just behind it. Nineteen percent moved, and every one went to the new server.',
    8: "Amazon's Dynamo gives each server many spots on the ring, so the load stays even.",
    9: 'The new server was fine. The way keys were assigned was the problem.',
    10: 'Follow for the next one, tested for real.',
}


def cap(n, upto, key=None, words=None):
    """caption: the part of line n on screen in this shot (words[0]:words[1]), read up to word `upto` of that part."""
    w = L[n].split(); a, z = words or (0, len(w))
    part = ' '.join(w[a:z])
    return caption(part, min(upto, z - a - 1), 100, key)


def row(n=4, new=False, lit=0, chips=True, grey=False):
    keys = ''.join(f'<div class="k{" stay" if (i % 5 == 0 or i >= lit and lit) or grey else ""}"></div>' for i in range(20)) if chips else ''
    if chips and not lit and not grey: keys = ''.join('<div class="k" style="opacity:.55"></div>' for _ in range(20))
    srv = ''.join(f'<div class="srv">S{i + 1}</div>' for i in range(n)) + ('<div class="srv new">S5</div>' if new else '')
    return f'<div class="keys">{keys}</div><div class="row">{srv}</div>'


def ring2(n, new=None, arc=None, walk=None, centre='', spots=1, keys=36, h=380, label=True):
    """the ring: n servers (spots marks each), optional new server, a lit arc in leak, a key walk (from, to) in ink."""
    cx, cy, r = 384, h / 2, h / 2 - 50
    base = [-90, 30, 120, 215, 165][:n]  # S1..S5 fixed angles; S5 lands between S3 and S4
    pt = lambda a, rr=r: (cx + rr * math.cos(math.radians(a)), cy + rr * math.sin(math.radians(a)))
    s = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="var(--m35)" stroke-width="4"/>']
    for i in range(keys):
        x, y = pt(i * 360 / keys + 5)
        s.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="6" fill="var(--m55)"/>')
    if arc:
        (x0, y0), (x1, y1) = pt(arc[0]), pt(arc[1])
        s.append(f'<path d="M{x0:.0f},{y0:.0f} A{r},{r} 0 0 1 {x1:.0f},{y1:.0f}" fill="none" stroke="var(--leak)" stroke-width="12" stroke-linecap="round" class="arc"/>')
    if walk:
        (x0, y0), (x1, y1) = pt(walk[0]), pt(walk[1])
        s.append(f'<path d="M{x0:.0f},{y0:.0f} A{r},{r} 0 0 1 {x1:.0f},{y1:.0f}" fill="none" stroke="var(--ink)" stroke-width="8" stroke-dasharray="2 14" stroke-linecap="round" class="walk"/>')
        s.append(f'<circle cx="{x1 if walk[2] else x0:.0f}" cy="{y1 if walk[2] else y0:.0f}" r="15" fill="var(--ink)" class="dot"/>')
    tags = ''
    for i, a in enumerate(base):
        for j in range(spots):
            aa = a + j * 360 / spots
            x, y = pt(aa)
            big = j == 0
            dash = ' stroke-dasharray="8 6"' if i == new else ''
            sz = 52 if spots == 1 else 26
            s.append(f'<rect x="{x - sz / 2:.0f}" y="{y - sz / 2:.0f}" width="{sz}" height="{sz}" rx="{sz // 5}" fill="var(--g)" stroke="var(--ink)" stroke-width="4"{dash} class="s s{i}{" sp" if j else ""}"/>')
        if spots == 1 and label:
            tx, ty = pt(a, r + 40)
            tags += f'<div class="tag" style="left:{tx - 22:.0f}px;top:{ty - 20:.0f}px">S{i + 1}</div>'
    mid = f'<div class="mid" style="position:absolute;left:0;right:0;top:{h / 2 - 24:.0f}px;text-align:center">{centre}</div>' if centre else ''
    return f'<div class="ring" style="height:{h}px"><svg viewBox="0 0 768 {h}">{"".join(s)}</svg>{tags}{mid}</div>'


def box(inner):
    return X + f'<div class="box">{inner}</div>'


P, R, V = (1, 'The problem'), (2, 'The ring'), (3, 'The verdict')
T1 = '<div class="lbl" style="text-align:center">{}</div>'
MOD = term(['4 servers -> 5 servers, 100,000 keys, MD5', '<span class="dim">hash % N  moved 79,942 of 100,000</span>'])
MODHIT = term(['4 servers -> 5 servers, 100,000 keys, MD5', '<span class="hit">hash % N  moved 79,942 = 79.94%</span>'])
RINGRUN = term(['<span class="dim">hash % N                 79.94%</span>', '<span class="hit">ring, 100 points/server  19.41%</span>',
                'checks passed: every key that moved', 'on the ring went to the new server'])
CODE_A = '<div class="code">md5("user:42") <span class="r">% 4</span></div>'
CODE_B = '<div class="code">md5("user:42") % 4 = 0 → S1<br><span class="r">md5("user:42") % 5 = 3 → S4</span></div>'

SHOTS = [  # (id, chapter, body_a, body_b, line, caption words (from,to), src, board label)
    ('01', P, box(row()), box(row(new=True)), 1, (0, 14), '', '0.0-3.6 · 4 servers, 20 keys → S5 slides in (assemble-then-type-flyin)'),
    ('02', P, box(row(new=True)), box(row(new=True, lit=20) + T1.format('<span class="leak">79.94%</span> MOVED')), 1, (14, 25), RUN, '3.6-7.0 · 16 of 20 keys light as moved (unit-dot-swarm-regroup)'),
    ('03', P, box(CODE_A), box(CODE_B), 2, (0, 19), 'measure.py, MD5 · 2026-12-13', '7.0-12.3 · real hash of one key, % 4 then % 5 (document-typewriter-reveal)'),
    ('04', P, box(MOD), box(MODHIT), 3, (0, 16), RUN, '12.3-16.8 · real terminal, the mod line boxed (draw-svg-trace)'),
    ('05', P, box(row(new=True, lit=20)), box(row(new=True, grey=True) + T1.format('USELESS')), 4, (0, 8), KARGER, '16.8-19.1 · moved keys sink grey (element-body-moves)'),
    ('06', R, box(row(chips=False) + T1.format('CONSISTENT HASHING')), box(ring2(4, centre='<span class="lbl">CONSISTENT<br>HASHING</span>')), 5, (0, 15), DYN, '19.1-23.3 · the server row bends into a ring (line-carry-transition)'),
    ('07', R, box(ring2(4, walk=(50, 120, False))), box(ring2(4, walk=(50, 120, True), centre='<span class="lbl">CLOCKWISE</span>')), 6, (0, 12), DYN, '23.3-26.6 · one key walks clockwise to S3 (glow-flyline-moves: flyline-arc)'),
    ('08', R, box(ring2(4)), box(ring2(5, new=4, arc=(121, 164))), 7, (0, 12), DYN, '26.6-30.0 · S5 locks on, only the arc behind it lights (fui-hud-moves)'),
    ('09', R, box(RINGRUN.replace('class="hit"', 'class="dim"')), box(RINGRUN), 7, (12, 24), RUN, '30.0-33.4 · real terminal, the ring line boxed (draw-svg-trace, through-line)'),
    ('10', R, box(ring2(5, h=220, label=False) + '<div class="bars">' + ''.join(f'<div class="lb" style="height:{v / 34408 * 80:.0f}px"></div>' for v in (31778, 3920, 10163, 34408, 19731)) + '</div>'),
     box(ring2(5, spots=4, h=220) + '<div class="bars">' + ''.join(f'<div class="lb" style="height:{v / 34408 * 80:.0f}px"></div>' for v in (16828, 23341, 19747, 20678, 19406)) + '</div>'),
     8, (0, 15), 'Dynamo 2007-10 · our run 2026-12-13', '33.4-37.6 · each server clones into spots, load bars level (cloner-depth-echo)'),
    ('11', V, box(ring2(5, new=4, arc=(121, 164))), box(ring2(5, centre='<span class="big strike" style="font-size:40px;opacity:1;color:var(--m75);background:var(--g);padding:0 12px">h(k) % n</span>')), 9, (0, 13), 'measure.py · 2026-12-13', '37.6-41.2 · our real % line struck in the ring (outline-word-fill)'),
    ('12', V, box('<div class="end">' + MARK.replace('width="34" height="34"', '') + '</div>'), box('<div class="end">' + MARK.replace('width="34" height="34"', '') + '<div class="big" style="font-size:72px">Follow</div></div>'), 10, (0, 8), '', '41.2-43.5 · end stamp, held 1.5 s (channel end stamp)'),
]

frames = []
for sid, (ch, topic), a, bb, n, words, src, lbl in SHOTS:
    w = words[1] - words[0]
    frames.append((f'{sid}a', frame(b, ch, 3, topic, a, cap(n, 0, words=words), src), lbl))
    frames.append((f'{sid}b', frame(b, ch, 3, topic, bb, cap(n, w - 1, words=words), src), ''))

if __name__ == '__main__':
    build(b, OUT, frames, cols=8)
    print(OUT)
