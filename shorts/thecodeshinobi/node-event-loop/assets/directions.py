#!/usr/bin/env python3
"""node-event-loop: two directions, three moments each (hook, turn, verdict), end state only.
1 = the real pages and our real run. 2 = one built object: the loop as a ring that flows, jams, flows again."""
import sys, math, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'engines/shots')); from kit import *

b = brand('thecodeshinobi')
OUT = ROOT / 'shorts/thecodeshinobi/node-event-loop/out/directions'
N = 4  # chapters: 01 one thread · 02 hand off · 03 the freeze · 04 the rule

S1 = 'nodejs.org · Event Loop · 2026-04-02'
S2 = "nodejs.org · Don't Block · 2026-04-02"
R1 = 'our run · Node 24 · M1 · 2026-12-13'

STYLE = '''<style>
.sheet{position:absolute;left:120px;width:768px;background:var(--ink);color:var(--g);border-radius:10px;overflow:hidden;box-shadow:0 30px 60px var(--shade)}
.bar{background:var(--g);color:var(--m75);font:28px Data;padding:10px 18px;white-space:nowrap;overflow:hidden}
.q{font:500 36px/1.35 Head;padding:26px 30px 30px}
.box{outline:5px solid var(--leak);outline-offset:4px;border-radius:4px}
.kw{position:absolute;left:120px;width:768px;font:800 92px/1 Head;letter-spacing:-.03em}
.term{position:absolute;left:120px;width:768px;background:var(--mn12);border:2px solid var(--m22);border-radius:12px;font:30px/1.55 Data;padding:22px 26px}
.term .p{color:var(--m55)} .term .dim{color:var(--m55)}
.hit{color:var(--leak)}
.ring{position:absolute;left:120px;top:0;width:768px;height:550px}
.ctr{position:absolute;left:120px;width:768px;text-align:center;font:800 80px/1 Head;letter-spacing:-.03em}
.sub{position:absolute;left:120px;width:768px;text-align:center;font:600 30px Data;color:var(--m75)}
</style>'''


def ring(users_on=True, jam=False, off=False):
    """the loop: a ring, the one thread as a bright bead on it, users as small dots around it."""
    cx, cy, r = 384, 275, 190
    dash = 'stroke-dasharray="6 22"' if jam else ''
    parts = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="var(--m35)" stroke-width="10" {dash}/>']
    if not jam:  # flow arrows along the ring
        for a in range(0, 360, 45):
            t = math.radians(a); x, y = cx + r * math.cos(t), cy + r * math.sin(t)
            parts.append(f'<path d="M-9,-10 L7,0 L-9,10" fill="none" stroke="var(--m55)" stroke-width="5" transform="translate({x:.0f} {y:.0f}) rotate({a + 90})"/>')
    for i in range(14):  # users
        t = math.radians(i * 360 / 14 + 8); R = 258
        x, y = cx + R * math.cos(t), cy + R * math.sin(t) * .98
        op = 1 if users_on else .3
        parts.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="15" fill="var(--ink)" opacity="{op}"/>')
        if not users_on:
            parts.append(f'<path d="M{x:.0f},{y - 7:.0f} V{y:.0f} H{x + 6:.0f}" stroke="var(--g)" stroke-width="3" fill="none"/>')
    if not jam:  # the thread: one bead
        t = math.radians(-60); parts.append(f'<circle cx="{cx + r * math.cos(t):.0f}" cy="{cy + r * math.sin(t):.0f}" r="22" fill="var(--ink)"/>')
    if off:  # heavy work moved off the ring into a small pool
        parts.append('<rect x="640" y="430" width="120" height="96" rx="12" fill="none" stroke="var(--m55)" stroke-width="4" stroke-dasharray="10 8"/>')
        parts += [f'<rect x="{656 + i * 34}" y="452" width="22" height="52" rx="5" fill="var(--m55)"/>' for i in range(3)]
    return f'<svg class="ring" viewBox="0 0 768 550">{"".join(parts)}</svg>'


frames = [
    # ---- direction 1: the real pages and our real run
    ('1-hook', frame(b, 1, N, 'One thread',
        '<div class="kw" style="top:40px">1 thread.<br>Many users.</div>'
        '<div class="sheet" style="top:270px"><div class="bar">nodejs.org/en/learn/…/event-loop-timers-and-nexttick</div>'
        '<div class="q">…non-blocking I/O operations — despite the fact that '
        '<span class="box">a single JavaScript thread</span> is used by default —</div></div>',
        caption('handles a crowd of users at once.', 7, 0, key=2), S1),
     'D1 hook (line 1): the doc sentence, the one phrase boxed'),
    ('1-turn', frame(b, 1, N, 'One thread',
        '<div class="kw" style="top:40px;font-size:72px">40 slashes.</div>'
        '<div class="term" style="top:150px"><span class="p">$</span> node stall.mjs 40<br>'
        '<span class="dim">regex /(\\/.+)+$/ on "////…\\n"</span><br>'
        '40 slashes: loop held 13791 ms<br>timer due at 10 ms ran at<br><span class="hit">13819 ms</span></div>',
        caption('can freeze all of them.', 5, 0, key=1), R1),
     'D1 turn (line 2): our real terminal run, the late timer lit'),
    ('1-verdict', frame(b, 4, N, 'The rule',
        '<div class="kw" style="top:40px">Never block<br>the loop.</div>'
        '<div class="sheet" style="top:290px"><div class="bar">nodejs.org/en/learn/…/dont-block-the-event-loop</div>'
        '<div class="q">You should make sure you <span class="box">never block the Event Loop</span>. '
        'In other words, each of your JavaScript callbacks should complete quickly.</div></div>',
        caption('never block the loop.', 4, 0, key=1), S2),
     'D1 verdict (line 8): the guide says it in its own words'),

    # ---- direction 2: one built object, the loop ring
    ('2-hook', frame(b, 1, N, 'One thread',
        ring() + '<div class="ctr" style="top:236px">1</div><div class="sub" style="top:326px">THREAD</div>',
        caption('handles a crowd of users at once.', 7, 0, key=2), S1),
     'D2 hook (line 1): one bead runs the ring, users all round'),
    ('2-turn', frame(b, 1, N, 'One thread',
        ring(users_on=False, jam=True) +
        '<div class="ctr" style="top:226px;font:700 50px Data"><span class="leak">////…\\n</span></div><div class="sub" style="top:310px">× 40</div>',
        caption('can freeze all of them.', 5, 0, key=1), S2),
     'D2 turn (line 2): the slashes jam the ring, every user waits'),
    ('2-verdict', frame(b, 4, N, 'The rule',
        ring(off=True) + '<div class="ctr" style="top:196px;font-size:64px">Never block<br>the loop.</div>',
        caption('never block the loop.', 4, 0, key=1), S2),
     'D2 verdict (line 8): ring flows again, heavy work in a pool off it'),
]

if __name__ == '__main__':
    frames = [(n, f.replace('<div class="stage">', STYLE + '<div class="stage">', 1), l) for n, f, l in frames]
    build(b, OUT, frames, cols=3)
    print(OUT)
