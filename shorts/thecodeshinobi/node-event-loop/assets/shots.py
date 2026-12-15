#!/usr/bin/env python3
"""node-event-loop shots: hybrid direction (owner 2026-12-13, "hybrid of both").
The loop is one built ring through the whole Short (direction 2); every claim line brings in the real artefact as a proof card (direction 1).
Two keyframes per shot (a = start, b = end). Times are estimates at 220 wpm until the voice exists."""
import sys, math, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'engines/shots')); from kit import *

b = brand('thecodeshinobi')
OUT = ROOT / 'shorts/thecodeshinobi/node-event-loop/out/stills'
N = 4
T = {1: 'One thread', 2: 'Hand off', 3: 'The freeze', 4: 'The rule'}

S1 = 'nodejs.org · Event Loop · 2026-04-02'
S2 = "nodejs.org · Don't Block · 2026-04-02"
SB = 'nodejs.org · both guides · 2026-04-02'
R1 = 'our run · Node 24 · M1 · 2026-12-13'

STYLE = '''<style>
.svg{position:absolute;left:120px;top:0;width:768px;height:550px;overflow:visible}
.lb{position:absolute;font:600 30px Data;color:var(--m75);white-space:nowrap}
.lb.ink{color:var(--ink)} .lb.big{font:800 64px/1 Head;color:var(--ink);letter-spacing:-.03em}
.chip{position:absolute;font:600 30px Data;color:var(--g);background:var(--ink);border-radius:8px;padding:4px 14px;white-space:nowrap}
.chip.ghost{background:none;color:var(--m55);outline:3px dashed var(--m35)}
.strip{position:absolute;left:120px;width:768px;background:var(--ink);color:var(--g);border-radius:10px;overflow:hidden;box-shadow:0 24px 50px var(--shade)}
.bar{background:var(--g);color:var(--m75);font:28px Data;padding:8px 16px;white-space:nowrap;overflow:hidden}
.q{font:500 32px/1.35 Head;padding:18px 24px 22px} .q.code{font:500 30px/1.45 Data}
.box{outline:5px solid var(--leak);outline-offset:3px;border-radius:4px}
.term{position:absolute;left:120px;width:768px;background:var(--mn12);border:2px solid var(--m22);border-radius:12px;font:30px/1.55 Data;padding:20px 26px}
.term .p,.term .dim{color:var(--m55)} .hit{color:var(--leak)}
.kw{position:absolute;left:120px;width:768px;font:800 84px/1 Head;letter-spacing:-.03em}
.ctr{position:absolute;text-align:center;font:800 72px/1 Head;letter-spacing:-.03em}
.dim{opacity:.35;filter:blur(1.5px)}
.svg g,.svg path,.svg circle,.svg rect{transform-box:fill-box;transform-origin:center}
.rc.jam{stroke-dasharray:6 22}
.osb,.poolb{position:absolute;width:298px;height:110px;border:4px solid var(--m55);border-radius:14px;background:var(--mn5);font:28px/1.3 Data;color:var(--m75);padding:14px 20px;box-sizing:border-box}
.osb b,.poolb b{font:600 30px Data;color:var(--ink)} .poolb{border-style:dashed;background:none;display:flex;gap:10px;align-items:center;padding:0 16px}
.poolb .th{width:22px;height:62px;border-radius:6px;background:var(--m75);flex:none} .poolb .pt{margin-left:10px}
.cbk{box-shadow:inset 0 -5px var(--g)}
.row{position:absolute;left:120px;width:768px;display:flex;align-items:center;gap:18px;font:28px Data;color:var(--m75)}
.row span:first-child{width:56px} .row i{display:block;height:28px;background:var(--ink);border-radius:4px} .u.wait{fill:var(--m22)}
</style>'''


def ring(cx=384, cy=275, r=190, users='on', jam=False, bead=-60, n=14, extra=''):
    """the loop. users: on | wait (grey + clock) | none. jam: dashed, no flow. bead: angle of the one thread, None = hidden."""
    p = [f'<circle class="rc{" jam" if jam else ""}" cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="var(--m35)" stroke-width="{max(6, r // 19)}"/>']
    if not jam:
        for a in range(0, 360, 45):
            t = math.radians(a); x, y = cx + r * math.cos(t), cy + r * math.sin(t)
            p.append(f'<path class="arw" d="M-8,-9 L6,0 L-8,9" fill="none" stroke="var(--m55)" stroke-width="4" transform="translate({x:.0f} {y:.0f}) rotate({a + 90})"/>')
    if users != 'none':
        R = r + max(48, r * .36)
        for i in range(n):
            t = math.radians(i * 360 / n + 8); x, y = cx + R * math.cos(t), cy + R * math.sin(t)
            if users == 'on':
                p.append(f'<circle class="u" cx="{x:.0f}" cy="{y:.0f}" r="{max(9, r // 13)}" fill="var(--ink)"/>')
            else:
                p.append(f'<circle class="u wait" cx="{x:.0f}" cy="{y:.0f}" r="{max(9, r // 13)}" fill="var(--ink)"/><path class="clk" d="M{x:.0f},{y - 6:.0f} V{y:.0f} H{x + 5:.0f}" stroke="var(--g)" stroke-width="3" fill="none"/>')
    if bead is not None and not jam:
        t = math.radians(bead); p.append(f'<circle class="bead" cx="{cx + r * math.cos(t):.0f}" cy="{cy + r * math.sin(t):.0f}" r="{max(12, r // 9)}" fill="var(--ink)"/>')
    return '<g class="ringg">' + ''.join(p) + '</g>' + extra


def svg(*parts):
    return f'<svg class="svg" viewBox="0 0 768 550">{"".join(parts)}</svg>'


def at(x, y, html_, cls='lb', style=''):
    """an HTML label at stage coordinates (x, y from the stage's top-left inside the safe box)."""
    return f'<div class="{cls}" style="left:{120 + x}px;top:{y}px;{style}">{html_}</div>'


def pool(x, y, lit=False):
    bars = ''.join(f'<rect x="{x + 18 + i * 44}" y="{y + 24}" width="30" height="62" rx="6" fill="var(--m{"75" if lit else "55"})"/>' for i in range(3))
    return f'<g class="pool"><rect x="{x}" y="{y}" width="170" height="110" rx="14" fill="none" stroke="var(--m55)" stroke-width="4" stroke-dasharray="10 8"/>{bars}</g>'


def osbox(x, y):
    return f'<rect class="os" x="{x}" y="{y}" width="170" height="110" rx="14" fill="var(--mn5)" stroke="var(--m55)" stroke-width="4"/>'


def curve(x1, y1, x2, y2, dash=True, cls='cv'):
    mx = (x1 + x2) / 2
    return f'<path class="{cls}" d="M{x1},{y1} C{mx},{y1} {mx},{y2} {x2},{y2}" fill="none" stroke="var(--m55)" stroke-width="4" {"stroke-dasharray=" + chr(34) + "4 10" + chr(34) if dash else ""}/>'


def OSB():
    """the operating system as a box: network work goes here."""
    return at(470, 40, '<b>network</b><br>→ OS kernel', 'osb')


def POOLB():
    """libuv's thread pool as a dashed box with three threads: file work goes here (no size given in the sources)."""
    return at(470, 290, '<span class="th"></span><span class="th"></span><span class="th"></span><span class="pt"><b>files</b><br>→ pool</span>', 'poolb')


def KITCHEN():
    return at(540, 40, '<b>kitchen</b><br>OS · pool', 'osb kit', 'width:228px')


def cap(text, part=False, key=None):
    n = len(text.split())
    return caption(text, 1 if part else n, 60 if part else 0, key)


def F(ch, body, c, src=''):
    return frame(b, ch, N, T[ch], STYLE + body, c, src)


# chapter 02 layout: ring left, the two places slow work goes on the right
L2 = dict(cx=200, cy=250, r=130, n=10)

shots = [
    # 01 · L1 · hook: one bead, a crowd, the doc's own words
    ('01a', F(1, svg(ring(cy=200, r=130, users='none', bead=-90)),
              cap('Node runs your JavaScript on one thread,', True, 6), S1), '0.0-4.6 L1 spotlight-hero-card: lone bead'),
    ('01b', F(1, svg(ring(cy=170, r=120, bead=-30)) +
              '<div class="strip" style="top:390px"><div class="q">…despite the fact that <span class="box">a single JavaScript thread</span> is used by default</div></div>',
              cap('handles a crowd of users at once.', key=2), S1), 'users fill the ring, doc phrase boxed'),
    # 02 · L2 · turn: the slashes jam it
    ('02a', F(1, svg(ring(bead=40)) + at(270, 238, '<span style="opacity:.5">////…\\n</span>', 'lb', 'font:700 48px Data;left:-420px'),
              cap('But forty slashes in a single request', True, 2), S2), '4.6-7.9 L2 slam-entrance-moves: block flies in'),
    ('02b', F(1, svg(ring(users='wait', jam=True)) + at(266, 236, '<span class="leak">////…\\n</span>', 'lb slash', 'font:700 48px Data') + at(352, 312, '× 40', 'lb x40'),
              cap('can freeze all of them.', key=1), S2), 'ring jams, every user waits'),
    # 03 · L3a · one thing at a time, slow work leaves
    ('03a', F(2, svg(ring(**L2, bead=-90)) + at(20, 10, 'fetch()', 'chip') + at(190, 10, 'readFile()', 'chip ghost'),
              cap('One thread does one thing at a time,', True, 5), SB), '7.9-10.6 L3 element-body-moves: two jobs on the bead'),
    ('03b', F(2, svg(ring(**L2, bead=-90), curve(330, 250, 560, 120), curve(330, 250, 560, 400)) + at(410, 80, 'fetch()', 'chip c-fetch') + at(390, 420, 'readFile()', 'chip c-read'),
              cap('so slow work is handed off:', key=5), SB), 'the jobs leave the ring on two paths'),
    # 04 · L3b · where they go: the OS (and how it watches) and the pool (and who uses it)
    ('04a', F(2, svg(ring(**L2, bead=0), curve(330, 250, 470, 95)) + OSB(),
              cap('network to the operating system,', key=3), SB), '10.6-15.3 L3 bezier-source-converge-merge (reversed): OS box'),
    ('04b', F(2, svg(ring(**L2, bead=60), curve(330, 250, 470, 95), curve(330, 250, 470, 345)) + OSB() + POOLB() +
              at(410, 162, 'epoll · kqueue · IOCP', 'lb osnote', 'font-size:28px') + at(365, 412, 'fs · dns · crypto · zlib', 'lb poolnote', 'font-size:28px'),
              cap('files to a small pool of helper threads.', key=5), SB), 'pool lands; what each one uses, from the guide'),
    # 05 · L4 · done comes back as a callback; the real line of code it lives in
    ('05a', F(2, svg(ring(**L2, bead=120), curve(470, 95, 330, 250, False)) + OSB() + POOLB() + at(330, 150, '✓ done', 'lb ink'),
              cap('When one finishes,', True, 1), SB), '15.3-19.7 L4 draw-svg-trace: done flies back'),
    ('05b', F(2, svg(ring(**L2, bead=-90), curve(470, 95, 330, 250, False, 'ret')) + OSB() + POOLB() + at(130, 30, 'callback()', 'chip c-cb') +
              '<div class="strip codeln" style="top:455px"><div class="q code">fs.readFile(\'/path/to/file\', <span class="cbk">callback</span>);</div></div>',
              cap('the bit of your code waiting for it.', key=4), S1), 'callback on the bead; the guide\'s own readFile line, callback marked'),
    # 06 · L5 · the waiter: tables, a ticket, the kitchen (the OS and the pool)
    ('06a', F(2, svg(ring(cx=290, cy=290, r=160, bead=-90, n=8)) + at(232, 272, 'waiter', 'lb ink'),
              cap("It's a waiter", True, 2)), '19.7-23.8 L5 glow-flyline-moves B: bead = waiter'),
    ('06b', F(2, svg(ring(cx=290, cy=290, r=160, bead=0, n=8), curve(450, 290, 540, 100)) + at(232, 272, 'waiter', 'lb ink l-waiter') +
              at(412, 172, 'order', 'chip c-order') + KITCHEN(),
              cap('and serves the next table.', key=3)), 'ticket rides to the kitchen, bead moves on'),
    # 07 · L6 · your code runs on the waiter: the ring stops and a queue builds
    ('07a', F(3, svg(ring(cx=290, cy=280, r=170, bead=-90)) + at(190, 258, 'your code', 'chip'),
              cap('But your code runs on the waiter,', True, 2), S2), '23.8-28.4 L6 tension-camera-moves: heavy callback on the bead'),
    ('07b', F(3, svg(ring(cx=290, cy=280, r=170, users='wait', jam=True)) + at(159, 258, 'busy callback', 'chip c-busy') +
              at(596, 20, 'waiting', 'lb qh') + ''.join(at(596, 72 + i * 62, 'request', 'chip ghost q') for i in range(5)),
              cap('nobody else gets served.', key=1), S2), 'ring stops, users wait, a queue of requests builds'),
    # 08 · L7a · proof: the guide's regex and what the guide says it does
    ('08a', F(3, svg(ring(cy=90, r=70, users='none', jam=True)) +
              '<div class="strip" style="top:190px"><div class="bar">nodejs.org/en/learn/…/dont-block-the-event-loop</div>'
              '<div class="q code">app.get(\'/redos-me\', …)<br>  if (filePath.match(/(\\/.+)+$/))</div></div>',
              cap("We ran the bad regex from Node's own guide", True, 3), S2), '28.4-31.6 L7 scan-bracket-sweep: the guide page'),
    ('08b', F(3, svg(ring(cy=90, r=70, users='none', jam=True)) +
              '<div class="strip" style="top:190px"><div class="bar">nodejs.org/en/learn/…/dont-block-the-event-loop</div>'
              '<div class="q code">app.get(\'/redos-me\', …)<br>  if (filePath.match(<span class="box">/(\\/.+)+$/</span>))</div></div>'
              '<div class="strip quote" style="top:400px"><div class="q">“…then the Event Loop will take effectively forever, blocking the Event Loop.”</div></div>',
              cap('on forty slashes and a newline,', key=1), S2), 'regex boxed; the guide\'s own warning under it'),
    # 09 · L7b · proof: our run, and the two times side by side
    ('09a', F(3, '<div class="term" style="top:20px"><span class="p">$</span> node stall.mjs 40<br><span class="dim">timer due at 10 ms …</span></div>',
              cap('and a timer due in ten milliseconds', True, 4), R1), '31.6-35.5 L7 typewriter-moves: our terminal'),
    ('09b', F(3, '<div class="term" style="top:20px"><span class="p">$</span> node stall.mjs 40<br><span class="t2">40 slashes: loop held 13791 ms</span><br><span class="t3">timer due at 10 ms ran at</span><br><span class="hit">13819 ms</span></div>' +
              '<div class="row duerow" style="top:330px"><span>due</span><i style="width:6px"></i><span>10 ms</span></div>'
              '<div class="row ranrow" style="top:420px"><span>ran</span><i class="ranbar" style="width:470px"></i><span>13.8 s</span></div>',
              cap('waited over two seconds.', key=2), R1), 'the late time types out; due and ran as two bars'),
    # 10 · L8 · verdict
    ('10a', F(4, svg(ring(cy=330, r=120, users='wait', jam=True)) + at(318, 316, 'heavy work', 'chip'),
              cap('So never block the loop:', True, 2), S2), '35.5-39.6 L8 outline-word-fill: jammed ring'),
    ('10b', F(4, '<div class="kw" style="top:30px">Never block<br>the loop.</div>' +
              svg(ring(cx=260, cy=360, r=95, bead=-40, n=12), pool(560, 300, True), curve(355, 360, 560, 355)) + at(565, 420, 'heavy work', 'lb ink l-heavy'),
              cap('and move heavy work off it.', key=3), S2), 'verdict big, ring flows, work in the pool'),
    # 11 · L9 · CTA + end stamp
    ('11a', F(4, svg(ring(cx=384, cy=275, r=150, bead=-90, users='none')) + at(210, 236, 'Follow', 'lb big'),
              cap('Follow for the next line', True, 1)), '39.6-42.1 L9 logo-shrink-wordmark-lockup'),
    ('11b', F(4, '<svg class="svg stamp" viewBox="-10 -10 20 20" style="left:334px;top:120px;width:340px;height:340px">'
                 '<path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="var(--ink)"/><circle r="1.6" fill="var(--g)"/></svg>',
              cap('that freezes a server.', key=1)), 'shuriken stamp, hold 1.5 s'),
]

if __name__ == '__main__':
    build(b, OUT, shots)
    print(OUT)
