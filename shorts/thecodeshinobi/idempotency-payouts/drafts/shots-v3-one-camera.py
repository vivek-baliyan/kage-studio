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

shots = [
    # 01 · L1 · the slip goes through the slot; the reply breaks at the wall
    ('01a', F(1, W(scr(btn('Pay $40')), 'pay($40)', flying=in_slot('$40', '<small>to seller</small>')),
              cap('Your app pays a seller.', True, 2), BLOG), '0.0-5.2 L1 glow-flyline-moves: slip through the slot'),
    ('01b', F(1, W(scr(btn('Pay $40')), 'pay($40)', 'pay()', [('$40', '<small>paid</small>')], money='+$40', extra_svg=lost(), phone_svg=SPIN1),
              cap('But the reply? It never comes back.', key_=2), BLOG), 'speared on the spike, seller +$40; the reply breaks at the wall'),
    # 02 · L2a · the client can't see past the wall
    ('02a', F(1, W(scr(btn('Pay $40')), 'pay($40)', 'pay()', [('$40', '<small>paid</small>')], money='+$40', server_dark=True, phone_svg=SPIN1),
              cap('So… did it go through?', True, 2), BOTH), '5.2-7.6 L2 tension-camera-moves (pull-back): server side goes dark'),
    ('02b', F(1, W(scr(btn('Pay $40'), q()), 'pay($40)', 'pay()', [('$40', '<small>paid</small>')], money='+$40', server_dark=True),
              cap("You can't tell.", key_=2), BOTH), 'a "?" replaces the spinner; the server stays dark'),
    # 03 · L2b · retry: a second slip; the lights come up; the money doubles
    ('03a', F(1, W(scr(btn('Try again')), 'retry(pay($40))', 'pay()', [('$40', '<small>paid</small>')], money='+$40', server_dark=True,
                   flying=in_slot('$40', '<small>try 2</small>')),
              cap('So your code tries again,', True, 3), BOTH), '7.6-11.1 L2 slam-entrance-moves (score-slam): try 2 through the slot'),
    ('03b', F(1, W(scr(btn('Try again')), 'retry(pay($40))', 'pay()', [('$40', '<small>paid</small>'), ('$40', '<small>paid again</small>')], money='+$80', money_lk=True),
              cap('and now that seller got paid twice.', key_=6), BOTH), 'lights up: two slips on the spike; seller counts up to +$80 and shakes'),
    # 04 · L3a · the word
    ('04a', F(2, W(scr(btn('Try again')), spiked=[('$40', ''), ('$40', '')], money='+$80', dim=True),
              cap('The fix is a math idea', True, 4), WIKI), '11.5-14.7 L3 blur-slide: the world dims'),
    ('04b', F(2, W(spiked=[('$40', ''), ('$40', '')], money='+$80', dim=True) + '<div class="kw" style="top:170px">idempotency</div>',
              cap('called idempotency.', key_=1), WIKI), 'the word slides in'),
    # 05 · L3b · five times, one result; then the key (the voice's "receipt number")
    ('05a', F(2, W(dim=True) + '<div class="kw" style="top:130px">pay ×5</div><div class="sub" style="top:260px">= paid once</div>',
              cap('Once or five times… same result.', True, 3), WIKI), '14.7-19.1 L3 pill-slot-cycle: ×1 rolls to ×5, "paid once" stays'),
    ('05b', F(2, W(scr(s('key'), kbig(K, True)), money='$0'),
              cap('It starts with a receipt number.', key_=5), WIKI), 'the world comes back cleared; a key chip stamps onto the phone'),
    # 06 · L4 · one key before the first try, the same key on every try (nothing sent yet)
    ('06a', F(2, W(scr(s('key'), kbig(K, True)), 'key = uuid()', money='$0'),
              cap('Your app makes up one random key', True, 5), BOTH), '19.5-25.4 L4 row-embed: key = uuid(), the chip is made'),
    ('06b', F(2, W(scr(s('key'), kbig(K, True), tries(K, K, K)), 'retry(pay(key))', money='$0'),
              cap('same key on every retry.', key_=0), BOTH), 'three tries stack in the phone, each with the same chip'),
    # 07 · L5a · try 1 arrives; the server checks one thing
    ('07a', F(3, W(scr(s('key'), kbig(K), tries(K)), 'retry(pay(key))', 'saved = get(key)', money='$0', flying=in_slot('$40', key(K))),
              cap('Then the server checks one thing.', True, 1), DOCS), '25.7-29.2 L5 fui-hud-moves (reticle-lock-on): try 1 through the slot'),
    ('07b', F(3, W(scr(s('key'), kbig(K), tries(K)), 'retry(pay(key))', 'saved = get(key)', money='$0', extra_svg=reticle())
              + at(560, 236, f'{K} here?', 'say'),
              cap('Have I seen this key?', key_=4), DOCS), 'brackets lock on the spike: "7f3a here?"'),
    # 08 · L5b · no: pay, and spear the slip with its key
    ('08a', F(3, W(scr(s('key'), kbig(K), tries(K)), 'retry(pay(key))', 'saved = get(key)', money='$0', extra_svg=reticle()) + at(560, 236, 'not here', 'say'),
              cap('No? Then it pays,', True, 0), DOCS), '29.2-33.5 L5 row-embed: "not here"'),
    ('08b', F(3, W(scr(s('key'), kbig(K), tries(K)), 'retry(pay(key))', 'save(key, paid)', [('$40', key(K))], money='+$40', money_lk=True),
              cap('and writes the key down.', key_=3), DOCS), 'the slip with 7f3a is speared; seller +$40'),
    # 09 · L6a · the reply breaks again; try 2 with the same key is found
    ('09a', F(3, W(scr(s('key'), kbig(K), tries(K, K)), 'retry(pay(key))', 'saved = get(key)', [('$40', key(K))], money='+$40',
                   extra_svg=lost(), phone_svg=SPIN2),
              cap('So when the retry shows up,', True, 1), BOTH), '33.9-37.3 L6 fui-hud-moves: the reply breaks again, try 2 goes through the slot'),
    ('09b', F(3, W(scr(s('key'), kbig(K), tries(K, K)), 'retry(pay(key))', 'saved = get(key)', [('$40', key(K))], money='+$40', extra_svg=reticle(370, 510))
              + at(560, 236, 'seen it ✓', 'say'),
              cap('oh, I know this one,', key_=3), BOTH), 'brackets lock on the speared 7f3a: "seen it"'),
    # 10 · L6b · the saved answer goes back; the money does not move
    ('10a', F(3, W(scr(s('key'), kbig(K), tries(K, K)), 'retry(pay(key))', 'return saved', [('$40', key(K))], money='+$40'),
              cap('already paid,', True, 0), BOTH), '37.3-41.2 L6 glow-flyline-moves (reverse): return lit, seller stays +$40'),
    ('10b', F(3, W(scr(btn('Paid ✓'), tries(K, K, ok=True)), 'retry(pay(key))', 'return saved', [('$40', key(K))], money='+$40',
                   flying=in_slot('saved', '<small>paid ✓</small>')),
              cap('sends back the saved answer.', key_=4), BOTH), 'the saved answer comes back through the slot; phone: Paid ✓'),
    # 11 · L7a · the trap: the key moves inside the loop, a new key per try
    ('11a', F(4, W(scr(s('key'), kbig(K), tries(K)), 'key = uuid()', spiked=[('$40', key(K))], money='+$40'),
              cap("But here's the part that bites.", True, 4), DOCS), '41.5-46.1 L7 crash-zoom-punch: on key = uuid()'),
    ('11b', F(4, W(scr(s('new key'), s('each try'), tries(K, K2)), 'retry(pay(uuid()))', spiked=[('$40', key(K))], money='+$40'),
              cap('Make the key inside the loop,', key_=4), DOCS), 'uuid() moves inside the retry; try 2 gets its own chip, b91c'),
    # 12 · L7b · never seen: pays again
    ('12a', F(4, W(scr(s('new key'), s('each try'), tries(K, K2)), 'retry(pay(uuid()))', 'saved = get(key)', [('$40', key(K))], money='+$40',
                   flying=in_slot('$40', key(K2))),
              cap('every try gets a brand new one.', True, 4), DOCS), '46.1-50.2 L7 slam-entrance-moves (score-slam): b91c through the slot'),
    ('12b', F(4, W(scr(s('new key'), s('each try'), tries(K, K2)), 'retry(pay(uuid()))', 'pay()', [('$40', key(K)), ('$40', key(K2))], money='+$80', money_lk=True)
              + at(560, 236, 'never seen', 'say'),
              cap('Never seen it… so it pays again.', key_=6), DOCS), 'b91c is speared above 7f3a; seller counts up to +$80 and shakes'),
    # 13 · L8 · verdict
    ('13a', F(4, W(scr(s('key'), kbig(K), tries(K, K)), 'key = uuid()', spiked=[('$40', key(K))], money='+$40'),
              cap('So make the key once,', True, 3), BLOG), '50.7-54.0 L8 outline-word-fill: key back outside the loop, b91c gone'),
    ('13b', F(4, '<div class="kw one" style="top:-6px">Key once. Reuse it.</div>'
              + W(scr(kbig(K), tries(K, K, K, ok=True)), spiked=[('$40', key(K))], money='+$40', heads=False,
                  flying=in_slot('saved', '<small>paid ✓</small>')),
              cap('and reuse it on every retry.', key_=1), BLOG), 'the rule biggest; every try 7f3a, one slip on the spike, seller +$40'),
    # 14 · L9 · open loop: two slips at once, both miss the empty spike
    ('14a', F(5, W(scr(s('key'), kbig(K), tries(K, K, K)), 'retry(pay(key))', 'saved = get(key)', extra_svg=reticle())
              + slip('$40', key(K), 250, 520, -5) + slip('$40', key(K), 380, 520, 5) + at(560, 160, 'both: not here', 'say'),
              cap('two retries, the same second.', key_=0), DOCS), '54.3-59.0 L9 speed-ramp-freeze: two slips at once, both "not here", freeze'),
    ('14b', F(5, W(dim=True) + '<svg class="svg stamp" viewBox="-10 -10 20 20" style="left:370px;top:40px;width:340px;height:340px">'
              '<path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="var(--ink)"/><circle r="1.6" fill="var(--g)"/></svg>'
              + '<div class="sub" style="top:420px">part 2 · the race</div>',
              cap("Follow, and I'll show you.", key_=0)), '59.0-60.2 L9 shuriken stamp, hold 1.5 s'),
]

if __name__ == '__main__':
    build(b, OUT, shots)
    print(OUT)
