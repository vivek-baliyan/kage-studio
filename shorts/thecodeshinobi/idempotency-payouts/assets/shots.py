#!/usr/bin/env python3
"""idempotency-payouts shots, direction 1 · the wall (owner pick, 2026-12-14; see directions.md). v3 after a cold review.
One world for the whole Short: your app (a phone) on the left, a brick wall with one slot, the server on the right.
A payment is a $40 slip pushed through the slot; the server spears every slip it pays on a receipt spike (its table);
the seller card counts the money. The client can't see past the wall, so the server side goes dark while the phone waits.
The key is one chip (key glyph + 7f3a) that looks the same on the phone, on every slip and on the spike.
One line of code per side, the line running now. Two keyframes per shot (a = start, b = end). Times from timings.json."""
import sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'engines/shots')); from kit import *

b = brand('thecodeshinobi')
OUT = ROOT / 'shorts/thecodeshinobi/idempotency-payouts/out/stills'
N = 5
T = {1: 'Paid twice', 2: 'The key', 3: 'The check', 4: 'The trap', 5: 'The race'}

# no provider named on screen (owner, 2026-12-13); full citations go in the description
BLOG = 'payment API eng. blog · 2017-02-22'
DOCS = 'payment API docs · read 2026-12-13'
BOTH = 'payment API blog + docs · 2017–2026'
WIKI = 'Wikipedia · Idempotence · read 2026-12-13'

# stage coordinates (stage y 0 = frame y 470); captions are kept to two lines, so the world may use y 100-560
PH = (120, 110, 220, 430)          # phone x, y, w, h
WX, WW = 430, 70                   # wall x, width
SLOT = (282, 382)                  # slot y range (a slip is 96 tall)
SX = 730                           # spike x
SP = (232, 520)                    # spike tip y, base y
ON = (404, 284)                    # y of the first and second slip on the spike (first is lowest)

STYLE = '''<style>
.svg{position:absolute;left:0;top:0;width:1080px;height:560px;overflow:visible}
.lb{position:absolute;font:600 28px Data;color:var(--m75);white-space:nowrap}
.lb.ink{color:var(--ink)} .lb.hd{letter-spacing:.14em;color:var(--m55)}
.say{position:absolute;font:700 34px Head;color:var(--ink);white-space:nowrap;text-shadow:0 0 12px var(--g),0 0 4px var(--g)}
.code{position:absolute;top:36px;font:500 28px/1 Data;color:var(--ink);background:var(--mn12);border:2px solid var(--m35);border-left:6px solid var(--ink);border-radius:8px;padding:10px 14px;white-space:pre;font-variant-ligatures:none}
.slip{position:absolute;width:200px;height:96px;background:var(--ink);color:var(--g);border-radius:6px;font:800 36px/1 Data;display:flex;flex-direction:column;justify-content:center;gap:8px;padding-left:18px;box-shadow:0 8px 16px #00000059}
.slip small{font:600 28px/1 Data;opacity:.7;white-space:nowrap}
.slip.hole::before{content:'';position:absolute;left:94px;top:-2px;width:12px;height:12px;border-radius:50%;background:var(--g)}
.kc{display:inline-flex;align-items:center;gap:6px;font:700 28px/1 Data;padding:4px 10px 4px 8px;border-radius:8px;border:2px solid currentColor;white-space:nowrap;width:max-content}
.kc svg{width:24px;height:24px}
.kc.big{font-size:40px;padding:6px 14px 6px 10px} .kc.big svg{width:32px;height:32px}
.kc.lk{color:var(--leak)}
.scr{position:absolute;left:135px;width:190px;display:flex;flex-direction:column;align-items:center;gap:10px;color:var(--ink)}
.scr .btn{font:700 32px Head;background:var(--ink);color:var(--g);border-radius:12px;padding:10px 22px}
.scr .s{font:500 28px Data;color:var(--m75)} .scr .q{font:800 170px/1 Head}
.mini{display:flex;align-items:center;gap:10px;width:176px;background:var(--m15);border-radius:6px;padding:6px 10px;font:600 28px Data;color:var(--m75)}
.mini .kc{color:var(--ink)} .mini.ok{background:none;outline:2px solid var(--m35)}
.seller{position:absolute;left:640px;top:100px;width:248px;border:2px solid var(--m35);border-radius:12px;padding:8px 16px;background:var(--mn5)}
.seller div{font:600 28px Data;color:var(--m55);letter-spacing:.12em} .seller b{font:800 48px/1.1 Data;color:var(--ink)} .seller b.lk{color:var(--leak)}
.kw{position:absolute;left:120px;width:768px;text-align:center;font:800 96px/1 Head;letter-spacing:-.03em}
.kw.one{font-size:76px}
.sub{position:absolute;left:120px;width:768px;text-align:center;font:500 36px Data;color:var(--m75)}
.dark{opacity:.12;filter:blur(6px)} .dimd{opacity:.2;filter:blur(3px)}
</style>'''

KEYSVG = '<svg viewBox="0 0 24 24"><circle cx="7" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 12h10M18 12v4M21 12v3" stroke="currentColor" stroke-width="3" fill="none"/></svg>'


def key(k, cls=''):
    return f'<span class="kc {cls}">{KEYSVG}{k}</span>'


def svgp(*p):
    return f'<svg class="svg" viewBox="0 0 1080 560">{"".join(p)}</svg>'


def at(x, y, h, cls='lb', st=''):
    return f'<div class="{cls}" style="left:{x}px;top:{y}px;{st}">{h}</div>'


def wall(slot=SLOT, y0=100, y1=560):
    """a brick column with one slot: 70x28 bricks in courses, lighter mortar, a dark inside and a lit lower lip."""
    p = []
    for i, y in enumerate(range(y0, y1, 28)):
        h = min(28, y1 - y)
        if y + h <= slot[0] or y >= slot[1]:
            off = 0 if i % 2 else -35
            for x in (WX + off, WX + off + 70):
                l, r = max(x, WX), min(x + 70, WX + WW)
                if r > l:
                    p.append(f'<rect x="{l + 1}" y="{y + 1}" width="{r - l - 2}" height="{h - 2}" rx="2" fill="var(--m22)"/>')
    p.append(f'<rect x="{WX}" y="{y0}" width="{WW}" height="{slot[0] - y0}" fill="none" stroke="var(--m35)" stroke-width="2"/>'
             f'<rect x="{WX}" y="{slot[1]}" width="{WW}" height="{y1 - slot[1]}" fill="none" stroke="var(--m35)" stroke-width="2"/>'
             f'<rect x="{WX}" y="{slot[0]}" width="{WW}" height="10" fill="#00000066"/>'
             f'<path d="M{WX},{slot[1]} H{WX + WW}" stroke="var(--m55)" stroke-width="3"/>')
    return ''.join(p)


def slot_back():
    """the dark inside of the slot, drawn under a slip passing through."""
    return f'<rect x="{WX}" y="{SLOT[0]}" width="{WW}" height="{SLOT[1] - SLOT[0]}" fill="var(--mn12)"/>'


def phone():
    x, y, w, h = PH
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="32" fill="var(--mn12)" stroke="var(--ink)" stroke-width="3"/>'
            f'<rect x="{x + w / 2 - 28}" y="{y + 14}" width="56" height="8" rx="4" fill="var(--m35)"/>')


def spike():
    return (f'<path d="M{SX - 4},{SP[1]} L{SX},{SP[0]} L{SX + 4},{SP[1]} Z" fill="var(--ink)"/>'
            f'<ellipse cx="{SX}" cy="{SP[1] + 4}" rx="88" ry="16" fill="var(--m22)" stroke="var(--m55)" stroke-width="3"/>')


def spinner(cx, cy):
    return (f'<circle cx="{cx}" cy="{cy}" r="34" fill="none" stroke="var(--m22)" stroke-width="8"/>'
            f'<path d="M{cx},{cy - 34} A34,34 0 0,1 {cx + 34},{cy}" fill="none" stroke="var(--ink)" stroke-width="8" stroke-linecap="round"/>')


def lost():
    y = sum(SLOT) // 2
    return (f'<path d="M620,{y} H{WX + WW + 30}" stroke="var(--m55)" stroke-width="4" stroke-dasharray="12 10"/>'
            f'<path d="M{WX + WW + 6},{y - 16} l24,32 M{WX + WW + 30},{y - 16} l-24,32" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>')


def reticle(y0=280, y1=510):
    x0, x1, k = SX - 120, SX + 120, 26
    c = [(x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)]
    return ''.join(f'<path d="M{x + sx * k},{y} H{x} V{y + sy * k}" fill="none" stroke="var(--ink)" stroke-width="4"/>' for x, y, sx, sy in c)


def slip(top, bottom, y, x=None, rot=0, cls='slip'):
    """a slip; on the spike when x is None (pierced, with a hole)."""
    if x is None:
        x, cls = SX - 100, cls + ' hole'
    return at(x, y, f'<span>{top}</span>{bottom}', cls, f'transform:rotate({rot}deg)')


def in_slot(top, bottom):
    return slip(top, bottom, sum(SLOT) // 2 - 48, WX + WW // 2 - 100)


def seller(amount, lk=False):
    return f'<div class="seller"><div>SELLER</div><b class="{"lk" if lk else ""}">{amount}</b></div>'


def W(screen='', ccode=None, scode=None, spiked=(), flying='', money=None, money_lk=False, extra_svg='', extra='',
      server_dark=False, dim=False, heads=True, phone_svg=''):
    """the one world. spiked: [(top, bottom)] first is lowest; flying: a slip in the slot; money: seller amount."""
    client = ((at(120, 0, 'YOUR APP', 'lb hd') if heads else '') + (at(120, 36, html.escape(ccode), 'code') if ccode else '')
              + at(135, PH[1] + 44, screen, 'scr'))
    srv = (svgp(spike()) + ''.join(slip(t, bt, ON[i], rot=-2 if i % 2 == 0 else 2) for i, (t, bt) in enumerate(spiked))
           + (at(560, 36, html.escape(scode), 'code') if scode else '') + (seller(money, money_lk) if money else ''))
    body = (svgp(phone(), phone_svg, slot_back()) + client + (at(560, 0, 'SERVER', 'lb hd') if heads else '')
            + f'<div class="{"dark" if server_dark else ""}">{srv}</div>' + flying + svgp(wall(), extra_svg) + extra)
    return f'<div class="{"dimd" if dim else ""}">{body}</div>'


def scr(*parts):
    return ''.join(parts)


def btn(t): return f'<div class="btn">{t}</div>'
def s(t): return f'<div class="s">{t}</div>'
def q(): return '<div class="q">?</div>'
def kbig(k, lk=False): return key(k, 'big' + (' lk' if lk else ''))


def tries(*ks, ok=False):
    return ''.join(f'<div class="mini{" ok" if ok else ""}">{i + 1}{key(k)}</div>' for i, k in enumerate(ks))


def cap(text, part=False, key_=None):
    n = len(text.split())
    return caption(text, 1 if part else n, 60 if part else 0, key_)


def F(ch, body, c, src=''):
    return frame(b, ch, N, T[ch], STYLE + body, c, src)


K, K2 = '7f3a', 'b91c'
PC = PH[0] + PH[2] // 2             # phone centre x
SPIN1 = spinner(PC, 300)            # under the Pay button (chapter 1)
SPIN2 = spinner(PC, 480)            # under the tries list

# ---- v4: the camera moves through the one world (owner, 2026-12-14: "why the same shots in the whole video").
# Same objects every time (phone, wall + slot, slips, receipt spike, SELLER card, key chip); each shot frames them differently.
STYLE2 = '''<style>
.z{position:absolute} .btn{font:700 32px Head;background:var(--ink);color:var(--g);border-radius:12px;padding:10px 22px;white-space:nowrap} .z>div{display:flex;flex-direction:column;align-items:center;gap:10px}
.slipf{position:relative;width:200px;height:96px;background:var(--ink);color:var(--g);border-radius:6px;font:800 36px/1 Data;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:8px;padding-left:18px;box-shadow:0 8px 16px #00000059}
.slipf small{font:600 28px/1 Data;opacity:.7;white-space:nowrap}
.slipf.hole::before{content:'';position:absolute;left:94px;top:-2px;width:12px;height:12px;border-radius:50%;background:var(--g)}
.slipf.ghost{background:var(--m22);color:var(--m75);box-shadow:none}
.bigcode{position:absolute;left:120px;width:768px;font:500 46px/1.5 Data;color:var(--m75);background:var(--mn12);border:2px solid var(--m35);border-radius:14px;padding:24px 30px;white-space:pre;font-variant-ligatures:none}
.bigcode .on{color:var(--ink)} .bigcode .box{outline:4px solid var(--ink);outline-offset:4px;border-radius:4px;color:var(--ink)}
.word{position:absolute;left:120px;width:768px;text-align:center;font:800 112px/1 Head;letter-spacing:-.04em}
.word.ghost{opacity:.18;filter:blur(6px)}
.poster{position:absolute;left:120px;width:768px;text-align:center;font:800 124px/.98 Head;letter-spacing:-.04em}
.vs{position:absolute;font:800 96px/1 Head;color:var(--ink)}
.tilt{transform:perspective(900px) rotateX(28deg);transform-origin:50% 0}
</style>'''


def Fv(ch, body, c, src=''):
    return frame(b, ch, N, T[ch], STYLE + STYLE2 + body, c, src)


def Z(x, y, z, inner, st=''):
    """inner (in flow) at stage (x, y), enlarged by z with CSS zoom so text and its box grow together."""
    return f'<div class="z" style="left:{x}px;top:{y}px;{st}"><div style="zoom:{z}">{inner}</div></div>'


def slipf(top, bottom, cls='', rot=0):
    return f'<div class="slipf {cls}" style="transform:rotate({rot}deg)"><span>{top}</span>{bottom}</div>'


def bricks(x0, x1, y0, y1, bw=120, bh=46, hole=None):
    """a wall face seen head-on; hole = (x0, y0, x1, y1) is the slot, dark with a shadowed top and a lit lip."""
    p = []
    for i, y in enumerate(range(y0, y1, bh)):
        off = 0 if i % 2 else -bw // 2
        for x in range(x0 + off, x1, bw):
            l, r, h = max(x, x0), min(x + bw, x1), min(bh, y1 - y)
            if r - l > 4:
                p.append(f'<rect x="{l + 2}" y="{y + 2}" width="{r - l - 4}" height="{h - 4}" rx="3" fill="var(--m22)"/>')
    if hole:
        hx0, hy0, hx1, hy1 = hole
        p.append(f'<rect x="{hx0 - 8}" y="{hy0 - 8}" width="{hx1 - hx0 + 16}" height="{hy1 - hy0 + 16}" rx="6" fill="var(--m35)"/>'
                 f'<rect x="{hx0}" y="{hy0}" width="{hx1 - hx0}" height="{hy1 - hy0}" rx="4" fill="#050a12"/>'
                 f'<rect x="{hx0}" y="{hy0}" width="{hx1 - hx0}" height="18" fill="#00000088"/>'
                 f'<path d="M{hx0},{hy1} H{hx1}" stroke="var(--m75)" stroke-width="4"/>')
    return svgp(*p)


def bigphone(x, y, w, h):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="44" fill="var(--mn12)" stroke="var(--ink)" stroke-width="4"/>'
            f'<rect x="{x + w / 2 - 40}" y="{y + 18}" width="80" height="10" rx="5" fill="var(--m35)"/>')


def bigspike(x, top, base):
    return (f'<path d="M{x - 6},{base} L{x},{top} L{x + 6},{base} Z" fill="var(--ink)"/>'
            f'<ellipse cx="{x}" cy="{base + 6}" rx="150" ry="24" fill="var(--m22)" stroke="var(--m55)" stroke-width="3"/>')


def sliver_wall(x=120, w=60, dark=False):
    """the edge of the wall at the side of a close-up, so the viewer keeps their bearings."""
    return f'<div class="{"dark" if dark else ""}">' + svgp(wall_part(x, w)) + '</div>'


def wall_part(x, w, y0=40, y1=540):
    return ''.join(f'<rect x="{x + 1}" y="{y + 1}" width="{w - 2}" height="26" rx="2" fill="var(--m22)"/>' for y in range(y0, y1, 28))


def seller_big(x, y, amount, lk=False, z=1.3):
    return Z(x, y, z, seller(amount, lk).replace('class="seller"', 'class="seller" style="position:static"'))


def header(left='', right=''):
    """the line of code running on each side, kept in every view."""
    return ((at(120, 0, html.escape(left), 'code', 'top:0') if left else '') + (at(560, 0, html.escape(right), 'code', 'top:0') if right else ''))


def spike_close(slips, money, lk=False, incoming=None, extra=''):
    """the spike close-up: a tall needle, slips 1.5x, the seller card big, the wall's edge on the left."""
    out = sliver_wall() + svgp(bigspike(560, 110, 500)) + seller_big(606, 60, money, lk, 1.1)
    for i, (t, bt, cls) in enumerate(slips):
        out += Z(410, 360 - i * 165, 1.5, slipf(t, bt, 'hole ' + cls, -2 if i % 2 == 0 else 2))
    if incoming:
        out += Z(200, 120, 1.3, slipf(*incoming, rot=-10))
    return out + extra


def pov(slip_html, y_slip=250, z=1.8, extra='', n=1):
    """from the server's side: the wall face fills the frame, the slip comes through the slot toward the camera."""
    return bricks(120, 888, 60, 540, hole=(250, 200, 758, 290)) + slip_html + extra


def box_brackets(x0, x1, y0, y1, k=30):
    c = [(x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)]
    return ''.join(f'<path d="M{x + sx * k},{y} H{x} V{y + sy * k}" fill="none" stroke="var(--ink)" stroke-width="4"/>' for x, y, sx, sy in c)


def compare(left, right, sign, word, lk_right=False):
    """two chips side by side, big: does the key match?"""
    return (Z(140, 150, 2.1, left) + f'<div class="vs" style="left:466px;top:180px">{sign}</div>'
            + Z(560, 150, 2.1, right) + at(120, 360, word, 'say', 'width:768px;text-align:center;font-size:52px'))


shots = [
    # 01 · L1 · WIDE: establish the world. The slip goes through the slot; the reply breaks at the wall.
    ('01a', F(1, W(scr(btn('Pay $40')), 'pay($40)', flying=in_slot('$40', '<small>to seller</small>')),
              cap('Your app pays a seller.', True, 2), BLOG), '0.0-5.2 L1 WIDE · glow-flyline-moves: slip through the slot'),
    ('01b', F(1, W(scr(btn('Pay $40')), 'pay($40)', 'pay()', [('$40', '<small>paid</small>')], money='+$40', extra_svg=lost(), phone_svg=SPIN1),
              cap('But the reply? It never comes back.', key_=2), BLOG), 'speared, SELLER +$40; the reply breaks at the wall'),
    # 02 · L2a · CLOSE ON THE PHONE: the server is a dark blur past the wall's edge
    ('02a', Fv(1, header('pay($40)') + svgp(bigphone(150, 70, 340, 470)) + Z(190, 130, 1.5, btn('Pay $40')) + svgp(spinner(320, 370).replace('r="34"', 'r="60"'))
              + sliver_wall(600, 80, True) + '<div class="dark">' + svgp(bigspike(800, 150, 470)) + '</div>',
              cap('So… did it go through?', True, 2), BOTH), '5.2-7.6 L2 CLOSE ON PHONE · crash-zoom-punch: from the wide shot into the phone'),
    ('02b', Fv(1, header('pay($40)') + svgp(bigphone(150, 70, 340, 470)) + Z(190, 130, 1.5, btn('Pay $40')) + at(232, 220, '?', 'vs', 'font-size:260px')
              + sliver_wall(600, 80, True) + '<div class="dark">' + svgp(bigspike(800, 150, 470)) + '</div>',
              cap("You can't tell.", key_=2), BOTH), 'the spinner becomes a giant "?"'),
    # 03 · L2b · SNAP TO THE SPIKE: try 2 slams on, the money doubles
    ('03a', Fv(1, header('retry(pay($40))', 'pay()') + spike_close([('$40', '<small>paid</small>', '')], '+$40', incoming=('$40', '<small>try 2</small>')),
              cap('So your code tries again,', True, 3), BOTH), '7.6-11.1 L2 SPIKE CLOSE · slam-entrance-moves (score-slam): try 2 flies in'),
    ('03b', Fv(1, header('retry(pay($40))', 'pay()') + spike_close([('$40', '<small>paid</small>', ''), ('$40', '<small>paid again</small>', '')], '+$80', True),
              cap('and now that seller got paid twice.', key_=6), BOTH), 'speared; SELLER counts to +$80 and shakes'),
    # 04 · L3a · TYPE ONLY: the word, nothing else
    ('04a', Fv(2, '<div class="word ghost" style="top:190px">idempotency</div>', cap('The fix is a math idea', True, 4), WIKI),
              '11.5-14.7 L3 TYPE · blur-slide: the world cuts away, the word blurs in'),
    ('04b', Fv(2, '<div class="word" style="top:190px">idempotency</div>', cap('called idempotency.', key_=1), WIKI), 'the word sets, full width'),
    # 05 · L3b · MACRO: five tries, one payment; then the key chip stamped, filling the frame
    ('05a', Fv(2, Z(150, 110, 1.2, ''.join(slipf('$40', f'<small>try {i}</small>', 'ghost') for i in range(1, 4)), 'gap:0')
              + at(430, 200, '×5 →', 'vs', 'font-size:72px') + Z(620, 210, 1.2, slipf('$40', '<small>paid once</small>')),
              cap('Once or five times… same result.', True, 3), WIKI), '14.7-19.1 L3 MACRO · pill-slot-cycle: tries pile up, one payment stays'),
    ('05b', Fv(2, Z(196, 150, 3.1, kbig(K, True)) + at(120, 390, 'one key, made by your app', 'say', 'width:768px;text-align:center'),
              cap('It starts with a receipt number.', key_=5), WIKI), 'the key chip stamps in, filling the frame'),
    # 06 · L4 · INSIDE THE PHONE: one key, the same chip on every try
    ('06a', Fv(2, header('key = uuid()') + svgp(bigphone(120, 70, 768, 500)) + Z(310, 170, 2.2, kbig(K, True)),
              cap('Your app makes up one random key', True, 5), BOTH), '19.5-25.4 L4 INSIDE THE PHONE · row-embed: key = uuid(), the chip is made'),
    ('06b', Fv(2, header('retry(pay(key))') + svgp(bigphone(120, 70, 768, 500),
                   '<path d="M380,178 V433" stroke="var(--m55)" stroke-width="3" fill="none"/>' + ''.join(f'<path d="M380,{y} H398" stroke="var(--m55)" stroke-width="3"/>' for y in (257, 345, 433)))
              + Z(360, 110, 1.2, kbig(K, True)) + Z(400, 220, 1.45, tries(K, K, K)),
              cap('same key on every retry.', key_=0), BOTH), 'three tries stack, each tied to the one key'),
    # 07 · L5a · FROM THE SERVER'S SIDE: the slip comes through the slot toward us
    ('07a', Fv(3, header('', 'saved = get(key)') + pov(Z(330, 150, 1.8, slipf('$40', key(K)), 'clip-path:inset(0 0 40% 0)')),
              cap('Then the server checks one thing.', True, 1), DOCS), '25.7-29.2 L5 SERVER POV · steep-tilt-glide: the slip pushes out of the slot'),
    ('07b', Fv(3, header('', 'saved = get(key)') + pov(Z(330, 250, 1.8, slipf('$40', key(K)), 'transform:rotate(-4deg)'))
              + at(120, 470, 'seen 7f3a?', 'say', 'width:768px;text-align:center;font-size:52px'),
              cap('Have I seen this key?', key_=4), DOCS), 'the slip in front of the wall; "seen 7f3a?"'),
    # 08 · L5b · ON THE SPIKE: empty, then speared with the key
    ('08a', Fv(3, header('', 'saved = get(key)') + spike_close([], '$0') + svgp(box_brackets(390, 730, 250, 530))
              + at(420, 290, 'not here', 'say', 'font-size:52px'),
              cap('No? Then it pays,', True, 0), DOCS), '29.2-33.5 L5 SPIKE CLOSE · row-embed: empty spike, "not here"'),
    ('08b', Fv(3, header('', 'save(key, paid)') + spike_close([('$40', key(K), '')], '+$40', True),
              cap('and writes the key down.', key_=3), DOCS), 'speared with its key; SELLER +$40'),
    # 09 · L6a · WIDE (the reply breaks again), then COMPARE: the two chips match
    ('09a', F(3, W(scr(s('key'), kbig(K), tries(K, K)), 'retry(pay(key))', 'saved = get(key)', [('$40', key(K))], money='+$40',
                   extra_svg=lost(), phone_svg=SPIN2),
              cap('So when the retry shows up,', True, 1), BOTH), '33.9-37.3 L6 WIDE → COMPARE · fui-hud-moves: the reply breaks again, try 2 goes through'),
    ('09b', Fv(3, header('', 'saved = get(key)') + at(140, 80, 'try 2', 'lb') + at(560, 80, 'on the spike', 'lb') + compare(key(K), key(K), '=', 'seen it ✓'),
              cap('oh, I know this one,', key_=3), BOTH), 'try 2\'s chip next to the speared chip: a match'),
    # 10 · L6b · REVERSE, FROM THE PHONE'S SIDE: the saved answer comes back; the money doesn't move
    ('10a', Fv(3, header('', 'return saved') + pov(Z(330, 150, 1.8, slipf('saved', '<small>paid ✓</small>'), 'clip-path:inset(0 0 40% 0)')),
              cap('already paid,', True, 0), BOTH), '37.3-41.2 L6 CLIENT POV · glow-flyline-moves (reverse): the reply pushes out of the slot'),
    ('10b', Fv(3, header('retry(pay(key))') + svgp(bigphone(150, 70, 340, 470)) + Z(176, 130, 1.4, btn('Paid ✓') + tries(K, K, ok=True))
              + seller_big(600, 150, '+$40', False, 1.0) + at(600, 290, 'still once', 'lb ink'),
              cap('sends back the saved answer.', key_=4), BOTH), 'close on the phone: Paid ✓; SELLER still +$40'),
    # 11 · L7a · THE CODE, FULL FRAME: the key moves inside the loop
    ('11a', Fv(4, '<div class="bigcode" style="top:70px"><span class="on">key = uuid()</span>\nretry(() =>\n  pay(key))</div>',
              cap("But here's the part that bites.", True, 4), DOCS), '41.5-46.1 L7 CODE FULL FRAME · crash-zoom-punch: key = uuid() lit'),
    ('11b', Fv(4, '<div class="bigcode" style="top:70px">retry(() =>\n  pay(<span class="box">uuid()</span>))</div>'
              + at(120, 330, 'a new key on every try', 'say', 'width:768px;text-align:center;font-size:44px'),
              cap('Make the key inside the loop,', key_=4), DOCS), 'uuid() slides inside the loop, boxed'),
    # 12 · L7b · COMPARE (no match), then the SPIKE CLOSE again: pays twice (rhymes with 03)
    ('12a', Fv(4, header('retry(pay(uuid()))', 'saved = get(key)') + at(140, 80, 'try 2', 'lb') + at(560, 80, 'on the spike', 'lb')
              + compare(key(K2), key(K), '≠', 'never seen'),
              cap('every try gets a brand new one.', True, 4), DOCS), '46.1-50.2 L7 COMPARE → SPIKE CLOSE · slam-entrance-moves: b91c ≠ 7f3a'),
    ('12b', Fv(4, header('retry(pay(uuid()))', 'pay()') + spike_close([('$40', key(K), ''), ('$40', key(K2), '')], '+$80', True),
              cap('Never seen it… so it pays again.', key_=6), DOCS), 'b91c speared above 7f3a; SELLER +$80, shakes (same framing as 03 on purpose)'),
    # 13 · L8 · WIDE (key back outside the loop), then POSTER
    ('13a', F(4, W(scr(s('key'), kbig(K), tries(K, K)), 'key = uuid()', spiked=[('$40', key(K))], money='+$40'),
              cap('So make the key once,', True, 3), BLOG), '50.7-54.0 L8 WIDE → POSTER · outline-word-fill: key back outside the loop'),
    ('13b', Fv(4, '<div class="poster" style="top:10px">Key once.<br>Reuse it.</div>' + Z(300, 300, 1.6, kbig(K)) + at(120, 440, 'every try · one payment', 'say', 'width:768px;text-align:center'),
              cap('and reuse it on every retry.', key_=1), BLOG), 'the rule as a poster, the key chip as its hero'),
    # 14 · L9 · SERVER POV: two slips through the slot at once; freeze; stamp
    ('14a', Fv(5, header('', 'saved = get(key)') + pov(Z(200, 230, 1.5, slipf('$40', key(K)), 'transform:rotate(-6deg)') + Z(500, 250, 1.5, slipf('$40', key(K)), 'transform:rotate(5deg)'))
              + at(120, 470, 'both: not here', 'say', 'width:768px;text-align:center;font-size:52px'),
              cap('two retries, the same second.', key_=0), DOCS), '54.3-59.0 L9 SERVER POV · speed-ramp-freeze: two slips at once, both "not here", freeze'),
    ('14b', Fv(5, '<div class="dimd">' + pov('') + '</div><svg class="svg stamp" viewBox="-10 -10 20 20" style="left:370px;top:40px;width:340px;height:340px">'
              '<path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="var(--ink)"/><circle r="1.6" fill="var(--g)"/></svg>'
              + '<div class="sub" style="top:420px">part 2 · the race</div>',
              cap("Follow, and I'll show you.", key_=0)), '59.0-60.2 L9 shuriken stamp, hold 1.5 s'),
]

if __name__ == '__main__':
    build(b, OUT, shots)
    print(OUT)
