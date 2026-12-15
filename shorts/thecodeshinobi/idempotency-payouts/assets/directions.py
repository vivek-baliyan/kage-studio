#!/usr/bin/env python3
"""idempotency-payouts directions after the owner rejected the code-box shots (2026-12-14: "no explanation in the visuals").
Both keep the split (client left, server right) and one line of code per side; the objects carry the meaning.
  1 · the wall: the split is a wall with a slot. The client cannot see through it ("you can't tell"); paid slips go on a spike, the seller gets a coin per slip.
  2 · torn tickets: the key is a ticket torn in two before the first try. The server pins halves on a board; same key = the torn edges match.
End states (b keyframes) of hook (line 2), turn (line 7) and verdict (line 8)."""
import sys, pathlib, random
ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'engines/shots')); from kit import *

b = brand('thecodeshinobi')
OUT = ROOT / 'shorts/thecodeshinobi/idempotency-payouts/out/directions'
BOTH = 'payment API blog + docs · 2017–2026'
DOCS = 'payment API docs · read 2026-12-13'
BLOG = 'payment API eng. blog · 2017-02-22'

STYLE = """<style>
.svg{position:absolute;left:0;top:0;width:1080px;height:550px;overflow:visible}
.lb{position:absolute;font:600 30px Data;color:var(--m75);white-space:nowrap}
.lb.ink{color:var(--ink)} .lb.hd{font-size:28px;letter-spacing:.14em;color:var(--m55)}
.code{position:absolute;font:500 32px/44px Data;color:var(--ink);background:var(--mn12);border:2px solid var(--m22);border-radius:10px;padding:10px 16px;white-space:pre;font-variant-ligatures:none}
.slip{position:absolute;width:220px;height:100px;background:var(--ink);color:var(--g);border-radius:6px;font:800 40px/1.05 Data;display:flex;flex-direction:column;justify-content:center;padding-left:18px;box-shadow:0 12px 28px var(--shade)}
.slip small{font:500 28px Data;opacity:.65}
.slip.lk{background:var(--leak)}
.slip.ghost{background:var(--m22);color:var(--m75);box-shadow:none}
.kw{position:absolute;left:120px;width:768px;text-align:center;font:800 92px/1 Head;letter-spacing:-.03em}
.big{position:absolute;font:800 170px/1 Head;color:var(--ink)}
.note{position:absolute;font:700 36px Head;color:var(--ink);white-space:nowrap}
.ntf{position:absolute;left:560px;width:328px;font:700 36px Head;padding:18px 22px;border-radius:16px;border:2px solid var(--m35);color:var(--ink)}
.ntf small{display:block;font:500 28px Data;color:var(--m55)}
.ntf.lk{background:var(--leak);border-color:var(--leak);color:var(--g)} .ntf.lk small{color:var(--g)}
</style>"""


def svg(*p):
    return f'<svg class="svg" viewBox="0 0 1080 550">{"".join(p)}</svg>'


def at(x, y, h, cls='lb', st=''):
    return f'<div class="{cls}" style="left:{x}px;top:{y}px;{st}">{h}</div>'


def F(ch, n, topic, body, cap, src=''):
    return frame(b, ch, n, topic, STYLE + body, cap, src)


def cap(t, key=None):
    return caption(t, len(t.split()), 0, key)


HEADS = at(120, 0, 'YOUR APP', 'lb hd') + at(560, 0, 'SERVER', 'lb hd')


# ---------- direction 1: the wall
def wall(slot, y0=50, y1=490):
    p = [f'<rect x="452" y="{y0}" width="44" height="{slot[0] - y0}" fill="var(--m22)"/>', f'<rect x="452" y="{slot[1]}" width="44" height="{y1 - slot[1]}" fill="var(--m22)"/>']
    for i, y in enumerate(range(y0, y1, 28)):
        if slot[0] <= y < slot[1]: continue
        x = 452 + (14 if i % 2 else 28)
        p.append(f'<path d="M452,{y} H496 M{x},{y} V{min(y + 28, y1)}" stroke="var(--m35)" stroke-width="2"/>')
    return ''.join(p)


def phone(x=140, y=60, w=200, h=340):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="30" fill="var(--mn12)" stroke="var(--ink)" stroke-width="5"/>'
            f'<rect x="{x + w / 2 - 28}" y="{y + 16}" width="56" height="9" rx="4" fill="var(--m35)"/>')


def spike(x=700, top=110, base=440):
    return (f'<path d="M{x},{base} V{top}" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>'
            f'<path d="M{x},{top - 22} L{x - 7},{top + 4} H{x + 7}Z" fill="var(--ink)"/>'
            f'<ellipse cx="{x}" cy="{base + 6}" rx="80" ry="18" fill="var(--m22)" stroke="var(--m55)" stroke-width="3"/>')


def lost_reply(y=108):
    return (f'<path d="M640,{y} H530" stroke="var(--m55)" stroke-width="5" stroke-dasharray="12 10"/>'
            f'<path d="M506,{y - 16} l22,32 M528,{y - 16} l-22,32" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>')


def d1_hook():
    body = (svg(wall((80, 136)), phone(), spike(), lost_reply()) + HEADS
            + at(170, 120, 'Pay $40', 'note') + at(196, 190, '?', 'big')
            + at(590, 160, '$40<small>try 1</small>', 'slip', 'transform:rotate(-3deg)')
            + at(596, 280, '$40<small>try 2</small>', 'slip lk', 'transform:rotate(3deg)')
            + at(560, 470, 'seller got $80', 'lb ink'))
    return F(1, 3, 'Paid twice', body, cap('and now that seller got paid twice.', 6), BOTH)


def d1_turn():
    body = (svg(wall((80, 136)), spike()) + HEADS
            + at(150, 60, '7f3a<small>try 1</small>', 'slip ghost') + at(170, 180, 'b91c<small>try 2</small>', 'slip')
            + at(120, 316, 'retry(() =>\n  pay(uuid()))', 'code')
            + at(590, 160, '7f3a<small>paid</small>', 'slip', 'transform:rotate(-3deg)')
            + at(596, 280, 'b91c<small>never seen</small>', 'slip lk', 'transform:rotate(3deg)')
            + at(560, 470, 'seller got $80', 'lb ink'))
    return F(2, 3, 'The trap', body, cap("The server's never seen it… so it pays again.", 8), DOCS)


def d1_verdict():
    body = ('<div class="kw" style="top:0">Key once.<br>Reuse it.</div>'
            + svg(wall((300, 356), 210, 480), spike(700, 270, 450),
                  '<path d="M640,328 H520" stroke="var(--ink)" stroke-width="5"/><path d="M536,314 l-16,14 l16,14" fill="none" stroke="var(--ink)" stroke-width="5"/>')
            + at(130, 236, '7f3a<small>try 1</small>', 'slip ghost') + at(150, 296, '7f3a<small>try 2</small>', 'slip ghost')
            + at(170, 356, '7f3a<small>try 3</small>', 'slip')
            + at(590, 350, '7f3a<small>paid</small>', 'slip', 'transform:rotate(-3deg)')
            + at(560, 210, 'already paid ✓', 'lb ink'))
    return F(3, 3, 'The rule', body, cap('So make the key once, and reuse it on every retry.', 3), BLOG)


# ---------- direction 2: torn tickets
def tear(x, y, seed, side, fill, w=180, h=110):
    """one half of a ticket. The torn edge comes from the key, so the same key gives the same edge on both halves."""
    r = random.Random(seed); ex = x + w if side == 'L' else x
    edge = ' '.join(f'L{ex + r.uniform(-18, 18):.0f},{y + i * h / 10:.0f}' for i in range(11))
    back = x if side == 'L' else x + w
    return f'<path d="M{back},{y} {edge} L{back},{y + h} Z" fill="{fill}"/>'


def pin(x, y):
    return f'<circle cx="{x}" cy="{y}" r="9" fill="var(--m75)" stroke="var(--g)" stroke-width="3"/>'


DIV = '<path d="M520,40 V490" stroke="var(--m22)" stroke-width="3" stroke-dasharray="6 10"/>'


def d2_hook():
    body = (svg(DIV) + at(120, 0, 'YOUR APP', 'lb hd') + at(560, 0, "SELLER'S PHONE", 'lb hd')
            + at(120, 60, 'pay($40)', 'code') + at(130, 150, 'no reply…', 'lb') + at(120, 210, 'pay($40)', 'code') + at(130, 300, 'retry, no key', 'lb')
            + '<div class="ntf" style="top:60px">+ $40 received<small>just now</small></div>'
            + '<div class="ntf lk" style="top:200px">+ $40 received<small>just now</small></div>')
    return F(1, 3, 'Paid twice', body, cap('and now that seller got paid twice.', 6), BOTH)


def d2_turn():
    body = (svg(DIV, tear(120, 160, 11, 'L', 'var(--m55)'), tear(120, 300, 29, 'L', 'var(--ink)'),
                tear(600, 160, 11, 'R', 'var(--ink)'), pin(800, 180), tear(600, 300, 29, 'R', 'var(--leak)'), pin(800, 320)) + HEADS
            + at(120, 50, 'pay(uuid())', 'code') + at(330, 190, 'try 1', 'lb') + at(330, 330, 'try 2', 'lb ink')
            + at(560, 80, 'new edge: pays', 'lb ink') + at(560, 440, 'paid twice', 'lb ink'))
    return F(2, 3, 'The trap', body, cap("The server's never seen it… so it pays again.", 8), DOCS)


def d2_verdict():
    body = ('<div class="kw" style="top:0">Key once.<br>Reuse it.</div>'
            + svg(DIV.replace('M520,40', 'M520,220'), tear(150, 260, 11, 'L', 'var(--ink)'), tear(600, 260, 11, 'R', 'var(--ink)'), pin(800, 280),
                  '<path d="M350,315 H580" stroke="var(--m55)" stroke-width="4" stroke-dasharray="4 10"/>')
            + at(130, 400, 'one tear, every try', 'lb') + at(560, 400, 'edges match: paid', 'lb ink'))
    return F(3, 3, 'The rule', body, cap('So make the key once, and reuse it on every retry.', 3), BLOG)


frames = [
    ('1-hook', d1_hook(), '1 · the wall: hook (line 2 end)'), ('1-turn', d1_turn(), '1 · the wall: turn (line 7 end)'), ('1-verdict', d1_verdict(), '1 · the wall: verdict (line 8)'),
    ('2-hook', d2_hook(), '2 · torn tickets: hook'), ('2-turn', d2_turn(), '2 · torn tickets: turn'), ('2-verdict', d2_verdict(), '2 · torn tickets: verdict'),
]

if __name__ == '__main__':
    build(b, OUT, frames, cols=3)
    print(OUT)
