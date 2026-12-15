#!/usr/bin/env python3
"""Two staging directions for consistent-hashing: hook (line 1), turn (line 5), verdict (line 9), end states.
1 = our real terminal run is the through-line.  2 = one built object: a row of servers that bends into a ring.
Run from the repo root: python3 shorts/thecodeshinobi/consistent-hashing/assets/directions.py
"""
import math, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'engines/shots')); from kit import *

b = brand('thecodeshinobi')
OUT = ROOT / 'shorts/thecodeshinobi/consistent-hashing/out/directions'
CH = 3  # chapters: the problem, the ring, the verdict
RUN = 'our run, measure.py · 2026-12-13'

STYLE = '''<style>
.box{margin:0 120px;width:768px;height:100%;display:flex;flex-direction:column;justify-content:center;gap:28px}
.term{background:var(--mn12);border:2px solid var(--m22);border-radius:14px;padding:26px 28px;font:30px/1.5 Data;color:var(--m75)}
.term .bar{font:28px Data;color:var(--m55);border-bottom:2px solid var(--m15);padding-bottom:10px;margin-bottom:14px}
.term .hit{color:var(--ink);outline:3px solid var(--leak);outline-offset:6px;border-radius:4px}
.term .dim{opacity:.35}
.big{font:800 120px/1 Head;letter-spacing:-.04em}
.lbl{font:600 32px Data;color:var(--m55);letter-spacing:.06em}
.strike{text-decoration:line-through;text-decoration-thickness:5px;text-decoration-color:var(--ink);opacity:.45}
.row{display:flex;gap:18px;justify-content:center}
.srv{width:128px;height:128px;border:3px solid var(--m55);border-radius:16px;display:flex;align-items:center;justify-content:center;font:700 34px Data}
.srv.new{border-style:dashed;border-color:var(--ink)}
.keys{display:grid;grid-template-columns:repeat(10,1fr);gap:14px;margin:0 30px}
.k{height:44px;border-radius:8px;background:var(--ink)}
.k.stay{background:var(--m15)}
.ring{position:relative;width:768px;height:380px}
.ring svg{position:absolute;inset:0}
.tag{position:absolute;font:700 30px Data}
</style>'''


def term(lines, title='$ python3 measure.py'):
    return f'<div class="term"><div class="bar">{title}</div>{"<br>".join(lines)}</div>'


def ring(n, new=None, arc=None, keys=36, centre=''):
    """servers at fixed angles on a ring; `new` = index of a dashed new server; `arc` = (from, to) degrees lit in leak."""
    cx, cy, r = 384, 190, 140
    ang = [-90 + i * 360 / n + (17 if i % 2 else 0) for i in range(n)]
    pt = lambda a, rr=r: (cx + rr * math.cos(math.radians(a)), cy + rr * math.sin(math.radians(a)))
    s = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="var(--m35)" stroke-width="4"/>']
    if arc:
        (x0, y0), (x1, y1) = pt(arc[0]), pt(arc[1])
        s.append(f'<path d="M{x0:.0f},{y0:.0f} A{r},{r} 0 0 1 {x1:.0f},{y1:.0f}" fill="none" stroke="var(--leak)" stroke-width="12" stroke-linecap="round"/>')
    for i in range(keys):
        x, y = pt(i * 360 / keys + 5, r)
        s.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="6" fill="var(--m55)"/>')
    tags = ''
    for i, a in enumerate(ang):
        x, y = pt(a)
        dash = ' stroke-dasharray="8 6"' if i == new else ''
        s.append(f'<rect x="{x - 26:.0f}" y="{y - 26:.0f}" width="52" height="52" rx="10" fill="var(--g)" stroke="var(--ink)" stroke-width="4"{dash}/>')
        tx, ty = pt(a, r + 56)
        tags += f'<div class="tag" style="left:{tx - 22:.0f}px;top:{ty - 20:.0f}px">S{i + 1}</div>'
    mid = f'<div class="big" style="position:absolute;left:0;right:0;top:150px;font-size:64px;text-align:center">{centre}</div>' if centre else ''
    return f'<div class="ring"><svg viewBox="0 0 768 380">{"".join(s)}</svg>{tags}{mid}</div>'


frames = [
    # ---- direction 1: the real terminal run
    ('1-hook', frame(b, 1, CH, 'The problem', STYLE + '<div class="box"><div class="big">4 → 5 servers</div>' + term([
        '4 servers -> 5 servers, 100,000 keys',
        '<span class="hit">hash % N  moved 79,942 = 79.94%</span>']) + '</div>',
        caption('Now four out of five keys point at the wrong server.', 10, 100, key=2), RUN), 'line 1 · real run, the mod line boxed'),
    ('1-turn', frame(b, 2, CH, 'The ring', STYLE + '<div class="box">' + term([
        '<span class="dim">hash % N                 79.94%</span>',
        '<span class="hit">ring, 100 points/server  19.41%</span>',
        '<span class="dim">ideal (1/5)              20.00%</span>']) + '<div class="lbl">CONSISTENT HASHING</div></div>',
        caption('The fix is consistent hashing.', 5, 100, key=3), RUN), 'line 5 · same run, the ring line boxed'),
    ('1-verdict', frame(b, 3, CH, 'The verdict', STYLE + '<div class="box">' + term([
        '<span class="strike">return lambda k: h(k) % n</span>',
        '<span class="hit">i = bisect_right(hashes, h(k))</span>'], title='measure.py') + '<div class="big" style="font-size:84px">Key assignment</div></div>',
        caption('The way keys were assigned was the problem.', 7, 100, key=1), 'measure.py · 2026-12-13'), 'line 9 · our real code, % struck'),

    # ---- direction 2: one built object, a row of servers that bends into a ring
    ('2-hook', frame(b, 1, CH, 'The problem', STYLE + '<div class="box"><div class="keys">' + ''.join(
        f'<div class="k{" stay" if i % 5 == 0 else ""}"></div>' for i in range(20)) + '</div><div class="row">' + ''.join(
        f'<div class="srv{" new" if i == 4 else ""}">S{i + 1}</div>' for i in range(5)) + '</div><div class="lbl" style="text-align:center"><span class="leak">80%</span> MOVED</div></div>',
        caption('Now four out of five keys point at the wrong server.', 10, 100, key=2), RUN), 'line 1 · 16 of 20 keys lit (moved)'),
    ('2-turn', frame(b, 2, CH, 'The ring', STYLE + '<div class="box">' + ring(4) + '<div class="lbl" style="text-align:center">CONSISTENT HASHING</div></div>',
        caption('The fix is consistent hashing.', 5, 100, key=3), 'Dynamo, SOSP · 2007-10'), 'line 5 · the row has bent into a ring'),
    ('2-verdict', frame(b, 3, CH, 'The verdict', STYLE + '<div class="box">' + ring(5, new=4, arc=(160, 213), centre='<span class="strike">% N</span>') + '</div>',
        caption('The way keys were assigned was the problem.', 7, 100, key=1), 'Dynamo, SOSP · 2007-10'), 'line 9 · S5 added, only its arc lit'),
]

if __name__ == '__main__':
    build(b, OUT, frames, cols=3)
    print(OUT)
