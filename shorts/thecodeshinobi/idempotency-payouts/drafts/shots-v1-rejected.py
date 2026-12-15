#!/usr/bin/env python3
"""idempotency-payouts shots: one persistent split screen (owner, from the script review, 2026-12-14).
Client code on the left, server code and its table on the right, request and reply arrows in the gutter,
the client's tries listed under its code. The diagram builds up line by line; nothing is replaced.
Two keyframes per shot (a = start, b = end). Times from timings.json (60.2 s)."""
import sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'engines/shots')); from kit import *

b = brand('thecodeshinobi')
OUT = ROOT / 'shorts/thecodeshinobi/idempotency-payouts/out/stills'
N = 5
T = {1: 'Paid twice', 2: 'The key', 3: 'The table', 4: 'The trap', 5: 'The race'}

# no provider named on screen (owner, 2026-12-13); full citations go in the description
BLOG = 'payment API eng. blog · 2017-02-22'
DOCS = 'payment API docs · read 2026-12-13'
BOTH = 'payment API blog + docs · 2017–2026'
WIKI = 'Wikipedia · Idempotence · read 2026-12-13'

STYLE = '''<style>
.hd{position:absolute;top:0;font:600 28px Data;letter-spacing:.14em;color:var(--m55)}
.code{position:absolute;top:44px;background:var(--mn12);border:2px solid var(--m22);border-radius:12px;padding:14px 16px;font:500 28px/40px Data;color:var(--m75);white-space:pre;font-variant-ligatures:none}
.code .l{display:block;padding-left:8px;margin-left:-8px;border-left:4px solid transparent}
.code .on{color:var(--ink);border-left-color:var(--ink);background:var(--m10)}
.code .off{opacity:.3}
.code .new{color:var(--ink);background:var(--m15)}
.tb{position:absolute;left:540px;width:348px;font:500 28px/48px Data}
.tb .th{color:var(--m55);display:flex;justify-content:space-between}
.tb .r{display:flex;justify-content:space-between;border-top:2px solid var(--m22);padding:0 12px;color:var(--ink)}
.tb .r.lk{background:var(--leak);color:var(--g);border-radius:6px}
.tb .r.hit{outline:4px solid var(--ink);outline-offset:-2px;border-radius:6px}
.tb .r.ghost{color:var(--m35);border-top-style:dashed}
.tries{position:absolute;left:120px;width:300px;font:500 28px/46px Data;color:var(--m75)}
.tries .t{display:flex;justify-content:space-between}
.tries .x{color:var(--m55)} .tries .nk{color:var(--leak)}
.tag{position:absolute;font:600 28px Data;color:var(--g);background:var(--ink);border-radius:8px;padding:2px 10px;white-space:nowrap}
.tag.ghost{background:none;color:var(--m55);outline:3px dashed var(--m35)}
.tag.lk{background:var(--leak)}
.mk{position:absolute;font:700 28px Data;color:var(--ink);white-space:nowrap}
.q{position:absolute;left:120px;width:300px;text-align:center;font:800 150px/1 Head;color:var(--ink)}
.dimd{opacity:.22;filter:blur(3px)}
.kw{position:absolute;left:120px;width:768px;text-align:center;font:800 96px/1 Head;letter-spacing:-.03em}
.sub{position:absolute;left:120px;width:768px;text-align:center;font:500 36px Data;color:var(--m75)}
.svg{position:absolute;left:0;top:0;width:1080px;height:550px;overflow:visible}
</style>'''

GOOD = ['key = uuid()', 'retry(() =>', '  pay(key))']
NOKEY = ['', 'retry(() =>', '  pay())']
TRAP = ['retry(() =>', '  pay(uuid()))']
SRV = ['saved = get(key)', 'if (saved)', '  return saved', 'r = pay()', 'save(key, r)']


def code(x, w, lines, on=(), off=(), new=(), top=44):
    ls = ''.join(f'<span class="l{" on" if i in on else ""}{" off" if i in off else ""}{" new" if i in new else ""}">{html.escape(t) or " "}</span>' for i, t in enumerate(lines))
    return f'<div class="code" style="left:{x}px;width:{w}px;top:{top}px">{ls}</div>'


def arrow(y, d, kind='full', c='var(--ink)'):
    """d: 'req' left to right, 'rep' right to left. kind: full | half (still flying) | snap (broken halfway)."""
    x0, x1 = (424, 536) if d == 'req' else (536, 424)
    if kind == 'half':
        x1 = 480
    s = f'stroke="{c}" stroke-width="5" fill="none" stroke-linecap="round"'
    if kind == 'snap':
        return (f'<path d="M{x0},{y} H492" {s}/><path d="M484,{y - 14} L496,{y - 2} L486,{y + 6}" {s} stroke-width="4"/>'
                f'<path d="M474,{y + 8} L462,{y + 14}" {s} stroke-width="4" opacity=".5"/>')
    sg = 1 if x1 > x0 else -1
    return f'<path d="M{x0},{y} H{x1}" {s}/><path d="M{x1 - 14 * sg},{y - 12} L{x1},{y} L{x1 - 14 * sg},{y + 12}" {s}/>'


def tag(x, y, t, cls='tag'):
    return f'<div class="{cls}" style="left:{x}px;top:{y}px">{html.escape(t)}</div>'


def table(rows, top=300, mark=''):
    """rows: (key, result, cls) with cls '' | lk | hit | ghost."""
    rs = ''.join(f'<div class="r {c}"><span>{html.escape(k)}</span><span>{html.escape(v)}</span></div>' for k, v, c in rows)
    return f'<div class="tb" style="top:{top}px"><div class="th"><span>table</span><span>{html.escape(mark)}</span></div>{rs}</div>'


def tries(ts, top=210):
    return f'<div class="tries" style="top:{top}px">' + ''.join(
        f'<div class="t"><span>{html.escape(a)}</span><span class="{c}">{html.escape(k)}</span></div>' for a, k, c in ts) + '</div>'


def D(cl=GOOD, con=(), coff=(), cnew=(), son=(), soff=(), rows=(), mark='', arrows=(), tags='', tr=(), extra='', dim=False):
    """the one diagram. Client panel x 120-420, gutter 420-540, server panel x 540-888."""
    body = ('<div class="hd" style="left:120px">CLIENT</div><div class="hd" style="left:540px">SERVER</div>'
            + code(120, 300, cl, con, coff, cnew) + code(540, 348, SRV, son, soff) + table(rows, mark=mark)
            + (tries(tr, 44 + 28 + 40 * len(cl) + 24) if tr else '')
            + f'<svg class="svg" viewBox="0 0 1080 550">{"".join(arrows)}</svg>' + tags + extra)
    return f'<div class="{"dimd" if dim else ""}">{body}</div>'


def cap(text, part=False, key=None):
    n = len(text.split())
    return caption(text, 1 if part else n, 60 if part else 0, key)


def F(ch, body, c, src=''):
    return frame(b, ch, N, T[ch], STYLE + body, c, src)


ALL = range(5)
K = '7f3a…'; K2 = 'b91c…'
REQ, REP = 110, 190          # arrow rows in the gutter (stage y)
PAID = [('—', 'paid', '')]

shots = [
    # 01 · L1 · hook: the payment goes, the reply snaps
    ('01a', F(1, D(NOKEY, con=(1, 2), soff=ALL, arrows=[arrow(REQ, 'req', 'half')], tags=tag(438, REQ - 50, 'pay')),
              cap('Your app pays a seller.', True, 3), BLOG), '0.0-5.2 L1 glow-flyline-moves (flyline-arc): pay flies'),
    ('01b', F(1, D(NOKEY, son=(3,), soff=(0, 1, 2, 4), rows=PAID, arrows=[arrow(REQ, 'req', c='var(--m55)'), arrow(REP, 'rep', 'snap')]),
              cap('But the reply? It never comes back.', key=2), BLOG), 'row "paid" lands, reply snaps halfway'),
    # 02 · L2 first half · the client cannot tell
    ('02a', F(1, D(NOKEY, son=(3,), soff=(0, 1, 2, 4), rows=PAID, arrows=[arrow(REQ, 'req', c='var(--m35)'), arrow(REP, 'rep', 'snap', 'var(--m55)')],
                   tr=[('try 1', 'no reply', 'x')]),
              cap('So… did it go through?', True, 2), BOTH), '5.2-7.6 L2 icon-performance-moves (attention-bounce)'),
    ('02b', F(1, D(NOKEY, son=(3,), soff=(0, 1, 2, 4), rows=PAID, arrows=[arrow(REQ, 'req', c='var(--m35)'), arrow(REP, 'rep', 'snap', 'var(--m55)')],
                   tr=[('try 1', 'no reply', 'x')]) + '<div class="q" style="top:330px">?</div>',
              cap("You can't tell.", key=2), BOTH), '"?" bounces over the client'),
    # 03 · L2 second half · the retry pays again
    ('03a', F(1, D(NOKEY, con=(1, 2), soff=ALL, rows=PAID, arrows=[arrow(REQ, 'req', 'half')], tags=tag(430, REQ - 50, 'retry'),
                   tr=[('try 1', 'no reply', 'x'), ('try 2', '…', 'x')]),
              cap('So your code tries again,', True, 3), BOTH), '7.6-11.1 L2 list-stack-press: retry flies'),
    ('03b', F(1, D(NOKEY, son=(3,), soff=(0, 1, 2, 4), rows=PAID + [('—', 'paid ×2', 'lk')], arrows=[arrow(REQ, 'req', c='var(--m55)')],
                   tr=[('try 1', 'no reply', 'x'), ('try 2', 'paid', '')]),
              cap('and now that seller got paid twice.', key=6), BOTH), 'second row presses up in the leak colour, counter ×2'),
    # 04 · L3 first half · the word
    ('04a', F(2, D(NOKEY, rows=PAID * 2, dim=True),
              cap('The fix is a math idea', True, 4), WIKI), '11.5-14.7 L3 blur-slide: diagram dims'),
    ('04b', F(2, D(NOKEY, rows=PAID * 2, dim=True) + '<div class="kw" style="top:150px">idempotency</div><div class="sub" style="top:280px">math · 1870</div>',
              cap('called idempotency.', key=1), WIKI), 'the word slides in, "math · 1870" under it'),
    # 05 · L3 second half · once or five times, then the receipt number
    ('05a', F(2, D(NOKEY, rows=PAID * 2, dim=True) + '<div class="kw" style="top:120px">pay ×5</div><div class="sub" style="top:250px">= one payment</div>',
              cap('Once or five times… same result.', True, 3), WIKI), '14.7-19.1 L3 pill-slot-cycle: ×1 rolls to ×5, result stays'),
    ('05b', F(2, D(NOKEY, soff=ALL, arrows=[arrow(REQ, 'req', 'half')]) + tag(430, REQ - 50, f'#{K}', 'tag lk') + tag(438, REQ + 22, 'pay', 'tag ghost'),
              cap('In code, it starts with a receipt number.', key=6), WIKI), 'diagram clears, a receipt stub drops onto the arrow'),
    # 06 · L4 · the client makes one key, before the first try
    ('06a', F(2, D(NOKEY, con=(1, 2), soff=ALL),
              cap('Your app makes up one random key', True, 5), BOTH), '19.5-25.4 L4 row-embed: empty slot above the loop'),
    ('06b', F(2, D(GOOD, con=(0,), cnew=(0,), soff=ALL, arrows=[arrow(REQ, 'req')], tr=[('try 1', K, ''), ('try 2', K, ''), ('try 3', K, '')])
              + tag(430, REQ - 50, K, 'tag lk'),
              cap('and sends that same key on every retry.', key=4), BOTH), 'key = uuid() embeds; every try carries 7f3a…'),
    # 07 · L5 first half · the server checks one thing
    ('07a', F(3, D(GOOD, soff=ALL, arrows=[arrow(REQ, 'req')], tr=[('try 1', K, '')]) + tag(430, REQ - 50, K),
              cap('Then the server, before it pays anyone,', True, 1), DOCS), '25.7-29.2 L5 scanline-annotate-focus: key arrives'),
    ('07b', F(3, D(GOOD, son=(0,), soff=(1, 2, 3, 4), mark=f'{K} ?', rows=[('', '', 'ghost')], arrows=[arrow(REQ, 'req', c='var(--m55)')], tr=[('try 1', K, '')]),
              cap('checks one thing. Have I seen this key?', key=7), DOCS), 'brackets lock on saved = get(key); the table is asked'),
    # 08 · L5 second half · no: pay, then write it down
    ('08a', F(3, D(GOOD, son=(0,), soff=(1, 2, 3, 4), mark='miss', rows=[('', '', 'ghost')], tr=[('try 1', K, '')]),
              cap('No? Then it pays,', True, 0), DOCS), '29.2-33.5 L5 row-embed: miss'),
    ('08b', F(3, D(GOOD, son=(3, 4), soff=(1, 2), rows=[(K, 'paid', 'lk')], tr=[('try 1', K, '')]),
              cap('and writes the key down with the result.', key=3), DOCS), 'pay() then save() light; row 7f3a… → paid embeds'),
    # 09 · L6 first half · the retry, same key, is found
    ('09a', F(3, D(GOOD, soff=ALL, rows=[(K, 'paid', '')], arrows=[arrow(REQ, 'req', 'half')], tr=[('try 1', 'no reply', 'x'), ('try 2', K, '')]) + tag(430, REQ - 50, K),
              cap('So when the retry shows up with the same key,', True, 1), BOTH), '33.9-37.3 L6 fui-hud-moves (reticle-lock-on): retry flies'),
    ('09b', F(3, D(GOOD, son=(0,), soff=(3, 4), mark='hit', rows=[(K, 'paid', 'hit')], tr=[('try 1', 'no reply', 'x'), ('try 2', K, '')]),
              cap('the server goes, oh, I know this one,', key=6), BOTH), 'reticle locks on the row: hit'),
    # 10 · L6 second half · sends back the saved answer, still one row
    ('10a', F(3, D(GOOD, son=(1, 2), soff=(3, 4), rows=[(K, 'paid', 'hit')], tr=[('try 1', 'no reply', 'x'), ('try 2', K, '')]),
              cap('already paid,', True, 0), BOTH), '37.3-41.2 L6 glow-flyline-moves: return lights (arrows are the through-line)'),
    ('10b', F(3, D(GOOD, son=(2,), soff=(3, 4), mark='1 row', rows=[(K, 'paid', '')], arrows=[arrow(REP, 'rep')],
                   tr=[('try 1', 'no reply', 'x'), ('try 2', 'paid ✓', '')]) + tag(430, REP + 20, 'paid'),
              cap('and just sends back the saved answer.', key=5), BOTH), 'saved answer flies back intact; table still one row'),
    # 11 · L7 first half · the trap: the key moves inside the loop
    ('11a', F(4, D(GOOD, con=(0,), soff=ALL, rows=[(K, 'paid', '')]),
              cap("But here's the part that bites.", True, 4), DOCS), '41.5-46.1 L7 crash-zoom-punch: on key = uuid()'),
    ('11b', F(4, D(TRAP, con=(1,), soff=ALL, rows=[(K, 'paid', '')], tr=[('try 1', K, ''), ('try 2', K2, 'nk')]),
              cap('Make the key inside your retry loop,', key=4), DOCS), 'uuid() slides into the loop; try 2 gets b91c…'),
    # 12 · L7 second half · never seen: pays again
    ('12a', F(4, D(TRAP, soff=ALL, rows=[(K, 'paid', '')], arrows=[arrow(REQ, 'req', 'half')], tr=[('try 1', K, ''), ('try 2', K2, '')]) + tag(430, REQ - 50, K2),
              cap('and every try gets a brand new one.', True, 4), DOCS), '46.1-50.2 L7 slam-entrance-moves (score-slam): b91c… flies'),
    ('12b', F(4, D(TRAP, son=(3, 4), soff=(1, 2), mark='miss', rows=[(K, 'paid', ''), (K2, 'paid', 'lk')], tr=[('try 1', K, ''), ('try 2', K2, '')]),
              cap("The server's never seen it… so it pays again.", key=8), DOCS), 'miss; second row slams in, leak'),
    # 13 · L8 · verdict
    ('13a', F(4, D(GOOD, con=(0,), cnew=(0,), soff=ALL, rows=[(K, 'paid', '')], tr=[('try 1', K, ''), ('try 2', K, '')]),
              cap('So make the key once,', True, 3), BLOG), '50.7-54.0 L8 outline-word-fill: uuid() back above the loop'),
    ('13b', F(4, D(GOOD, rows=[(K, 'paid', '')], dim=True) + '<div class="kw" style="top:90px;font-size:104px">Key once.<br>Reuse it.</div>'
              + code(366, 276, GOOD, on=(0,), top=330),
              cap('and reuse it on every retry.', key=1), BLOG), 'verdict fills in, biggest; the right client code under it'),
    # 14 · L9 · open loop, then the stamp
    ('14a', F(5, D(GOOD, son=(0,), soff=(1, 2, 3, 4), mark='miss ×2', rows=[('', '', 'ghost')],
                   arrows=[arrow(REQ - 20, 'req'), arrow(REQ + 30, 'req')], tr=[('try 2', K, ''), ('try 3', K, '')]),
              cap('when two retries land in the same second.', key=1), DOCS), '54.3-59.0 L9 speed-ramp-freeze: two land together, both miss, freeze'),
    ('14b', F(5, D(GOOD, son=(0,), soff=(1, 2, 3, 4), mark='miss ×2', rows=[('', '', 'ghost')], dim=True)
              + '<svg class="svg stamp" viewBox="-10 -10 20 20" style="left:370px;top:40px;width:340px;height:340px">'
                '<path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="var(--ink)"/><circle r="1.6" fill="var(--g)"/></svg>'
              + '<div class="sub" style="top:420px">part 2 · the race</div>',
              cap('Follow, and I\'ll show you.', key=0)), '59.0-60.2 L9 shuriken stamp, hold 1.5 s'),
]

if __name__ == '__main__':
    build(b, OUT, shots)
    print(OUT)
