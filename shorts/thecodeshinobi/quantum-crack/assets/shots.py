#!/usr/bin/env python3
"""quantum-crack: shot bodies on top of engines/shots/kit.py. Run: python3 <this> [theme]; then engines/shots/render.sh out/stills."""
import sys, pathlib, random
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3] / 'engines/shots'))
from kit import brand, build, frame, caption, mix

b = brand('thecodeshinobi', sys.argv[1] if len(sys.argv) > 1 else None)
CH = [None, 'The crack', 'The rush', 'The lock', 'Why the rush', 'What moved']
def F(ch, body, cap, src, note=''): return frame(b, ch, 5, CH[ch], body, cap, src, note)
SA, BD = 'Scientific American · 2026-11-30', 'Breaking Defense · 2026-12-02'

# ---- 1 · L1 · spotlight-hero-card: the week's real headlines, the light finds one
HEAD = [('scientificamerican.com', 'NOV 30', 'Anthropic AI reveals major crack in encryption protection'),
        ('breakingdefense.com', 'DEC 2', 'NSA urges ‘immediate’ shift to post-quantum encryption'),
        ('nvlpubs.nist.gov', 'AUG 13, 2024', 'FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard'),
        ('ncsc.gov.uk · via BD', 'DEC 2', 'NCSC advises “urgent action” on PQC transition'),
        ('8 tech companies · via BD', 'DEC 2', '“accelerate the migration as soon as possible”'),
        ('Rob Joyce · via BD', 'DEC 3', '“There is no break of RSA.”')]
def hcard(u, d, t, cls=''): return f'<div class="hc {cls}"><div class="k">{u} · {d}</div><div class="t">{t}</div></div>'
s1a = F(1, '<div class="page dark" data-bg>' + ''.join(hcard(*h) for h in HEAD[1:5]) + '</div>'
        '<div class="hero lit">' + hcard(*HEAD[0]) + '</div><div class="beam" data-bg></div>',
        caption('An AI just found a crack', 1, 60), 'SciAm 11-30 · BD 12-02 · NIST 2024')
s1b = F(1, '<div class="page dark2" data-bg>' + ''.join(hcard(*h) for h in HEAD[1:5]) + '</div>'
        '<div class="hero up">' + hcard(*HEAD[0]) + '</div>'
        '<div class="say">A <span class="leak">crack</span>, confirmed<br>by cryptographers</div>',
        caption('An AI just found a crack', 5, 80, key=5), SA)

# ---- 2 · L1 · scan-bracket-sweep: the article's own sentence, the claim held
DOC = ('<div class="doc"><div class="bar">scientificamerican.com · NOV 30, 2026</div><div class="db">'
       '<p>According to a paper from AI company Anthropic, researchers have found an algorithm that solves a 14-year-old problem</p>'
       '<p class="{lit}">that underpins encryption schemes designed to withstand powerful quantum computers,</p>'
       '<p>to which bodies like the National Institute of Standards and Technology are trying to migrate existing schemes.</p></div>{scan}</div>')
BR = ''.join(f'<i class="br b{i}"></i>' for i in range(4))
s2a = F(1, '<div class="sc">' + DOC.format(lit='lit', scan='<div class="scan" style="top:330px" data-bg></div>') + BR + '</div>',
        caption('built to survive quantum computers', 2, 40), SA)
s2b = F(1, '<div class="sc">' + DOC.format(lit='hit', scan='') + BR + '</div>',
        caption('built to survive quantum computers', 4, 95, key=2), SA)

# ---- the through-line: one timeline, returns in 3, 4, 11, 12
TICKS = [(0, '2012'), (900, '2024'), (1500, 'NOV 30'), (1820, 'DEC 2'), (2700, '2027'), (3300, '2030')]
def axis(cam, cards, k=1.0, blur=0, dim=(), hide=()):
    """cam: axis x put at screen x 500. k: spacing (1 = close up, .3 = the whole run). cards: {date: (text, cls)}; cls 'l' sits left of its tick."""
    minor = ''.join(f'<i class="mn" style="left:{x * k:.0f}px"></i>' for x in range(0, 3400, 75))
    t = ''
    for x, d in TICKS:
        c = cards.get(d)
        t += (f'<div class="tk{" dim" if d in dim else ""}{" hide" if d in hide else ""}" style="left:{x * k:.0f}px"><div class="td">{d}</div>'
              + (f'<div class="tc {c[1]}">{c[0]}</div>' if c else '') + '</div>')
    return (f'<div class="axw" style="filter:blur({blur}px)"><div class="ax" style="transform:translateX({500 - cam * k:.0f}px)">'
            f'<div class="axl" data-bg></div><div data-bg>{minor}</div>{t}</div></div>')
CRACK, NSA = ('AI finds a crack', 'leak l'), ('NSA: “immediately accelerate”', '')

# ---- 3 · L2 · timeline-travel: sprint along the axis, brake between the two dates
s3a = F(2, axis(1500, {'NOV 30': CRACK}, blur=1.2) + '<div class="speed" data-bg></div>', caption('Two days later, the NSA', 0, 80), SA)
s3b = F(2, axis(1660, {'NOV 30': CRACK, 'DEC 2': NSA}) + '<div class="gap">+2 days</div>', caption('Two days later, the NSA', 4, 90, key=4), BD)

# ---- 4 · L3 · card-flip-reveal: the NSA card turns over to what it points at
s4a = F(2, axis(1660, {'NOV 30': CRACK, 'DEC 2': (NSA[0], 'flipping')}), caption('Sounds backwards.', 0, 70), BD)
s4b = F(2, axis(1660, {'NOV 30': CRACK, 'DEC 2': ('move to the cracked one', 'turned')}) + '<div class="arc" data-bg></div>', caption('Sounds backwards.', 1, 100), BD)

# ---- 5 · L4 · doc-park-left-pill-deal: the standard's real title parks, its facts deal out as pills
FIPS = '<div class="fips"><div class="k">nvlpubs.nist.gov · AUG 13, 2024</div><div class="ft">FIPS 203</div><div class="fs">Module-Lattice-Based Key-Encapsulation Mechanism Standard</div></div>'
s5a = F(3, FIPS, caption('The target: a lattice problem from 2012', 3, 50), 'NIST FIPS 203 · 2024-08-13')
s5b = F(3, FIPS.replace('class="fips"', 'class="fips parked"') + '<div class="pills"><b>lattice problem</b><b>from 2012</b><b>under the new standard</b></div>',
        caption('The target: a lattice problem from 2012', 6, 90, key=4), 'SciAm 2026-11-30 · NIST FIPS 203 2024-08-13')

# ---- 6 · L4 double tap · draw-svg-trace: a lattice; the lock is the hidden point nearest the target
def lattice(drawn, found):
    rnd = random.Random(4); pts = ''
    for i in range(-2, 9):
        for j in range(-2, 9):
            x, y = 120 + i * 96 + j * 38, 80 + j * 82 - i * 14
            if 80 < x < 1000 and 20 < y < 740: pts += f'<circle cx="{x}" cy="{y}" r="7" fill="var(--m55)" opacity="{min(1, drawn)}"/>'
    lines = ''.join(f'<line x1="120" y1="{80 + k * 82}" x2="{120 + 10 * 96}" y2="{80 + k * 82 - 140}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="{1 - drawn}"/>' for k in range(9))
    tgt = '<circle cx="560" cy="380" r="16" fill="none" stroke="var(--ink)" stroke-width="5"/><text x="590" y="372" class="lbl">target</text>'
    hit = '<line x1="560" y1="380" x2="618" y2="404" stroke="var(--ink)" stroke-width="5"/><circle cx="618" cy="404" r="14" fill="var(--ink)"/><text x="640" y="450" class="lbl">the secret</text>' if found else ''
    return f'<svg class="lat" viewBox="0 0 1080 760" data-bg><g stroke="var(--m22)" stroke-width="2" fill="none">{lines}</g>{pts}</svg><svg class="lat" viewBox="0 0 1080 760">{tgt}{hit}</svg>'
s6a = F(3, lattice(.45, False), caption('the math puzzle that makes the lock hard to pick', 2, 60), 'Plain-words repeat of line 4')
s6b = F(3, lattice(1, True), caption('the math puzzle that makes the lock hard to pick', 7, 90, key=6), 'Plain-words repeat of line 4')

# ---- 7 · L5 · title-demote-to-label: the condition lands big, then shrinks to a tag on the attack
s7a = F(3, '<div class="big"><div class="ill">NEEDS</div><span class="leak">quantum computer</span></div>', caption('But it needs a quantum computer', 4, 70, key=4), SA)
s7b = F(3, '<div class="tagged"><div class="tg">NEEDS · a quantum computer</div><div class="atk">the new attack</div></div>', caption('But it needs a quantum computer', 5, 100), SA)

# ---- 8 · L5 · chart-live-moves: a race with no numbers (the source gives none), only the order
def race(a, g):
    return (f'<div class="race"><div class="ln"><div class="nm">guessing (brute force)</div><div class="tr"><i style="width:{g}%"></i></div></div>'
            f'<div class="ln"><div class="nm">the new attack, at real sizes</div><div class="tr"><i class="slow" style="width:{a}%"></i></div></div>'
            '<div class="ill">ORDER ONLY · the source gives no numbers</div></div>')
s8a = F(3, race(14, 30), caption('at real sizes it’s slower than guessing', 2, 50), SA)
s8b = F(3, race(31, 88), caption('at real sizes it’s slower than guessing', 6, 100, key=5), SA)

# ---- 9 · L6 · marker-underline-title: the quote as text, the name as plain text
Q = '<div class="quote">“There is no {m}break of RSA.{e}”</div><div class="who">Rob Joyce · former NSA cybersecurity director</div>'
s9a = F(3, Q.format(m='', e=''), caption('“There is no break of RSA.”', 3, 60), 'Rob Joyce via Breaking Defense · 2026-12-03')
s9b = F(3, Q.format(m='<span class="mu">', e='</span>'), caption('“There is no break of RSA.”', 5, 100, key=3), 'Rob Joyce via Breaking Defense · 2026-12-03')

# ---- 10 · L7 · research-card-stack-scroll: captured sessions pile up, unread
def stack(n):
    rnd = random.Random(11); out = ''
    for j in range(n):
        d = n - 1 - j
        hexs = ''.join(f'<div class="hx">{"".join(rnd.choice("0123456789abcdef") for _ in range(30))}</div>' for _ in range(3)) if d == 0 else ''
        out += (f'<div class="sw" style="transform:translate({-d * 20}px,{-d * 66}px);filter:blur({min(1, d / 3) * 4:.1f}px);opacity:{max(0, 1 - max(0, d - 3) * .5):.2f};z-index:{100 - d}"{" data-bg" if d else ""}>'
                f'<div class="cc{" focus" if d == 0 else ""}"><div class="k">TLS SESSION · 09:41:{10 + j:02d}</div><div class="t">saved, unread</div>{hexs}</div></div>')
    return f'<div class="stk">{out}</div><div class="badge">ILLUSTRATIVE · saved today, read later</div>'
s10a = F(4, stack(3), caption('Attackers are already saving it', 2, 50), 'NSA via Breaking Defense · 2026-12-02')
s10b = F(4, stack(6), caption('Attackers are already saving it', 4, 90, key=3), 'NSA via Breaking Defense · 2026-12-02')

# ---- 11 · L8 · timeline-travel (through-line): travel on to 2027
s11a = F(5, axis(2000, {'DEC 2': NSA}, blur=1.2, hide=('NOV 30',)) + '<div class="speed" data-bg></div>', caption('New US security systems must switch', 3, 60), BD)
s11b = F(5, axis(2600, {'2027': ('new systems must comply', 'leak')}), caption('must switch starting 2027', 3, 100, key=3), BD)

# ---- 12 · L9 · timeline-travel (through-line): pull back to the whole axis
s12a = F(5, axis(2100, {'NOV 30': ('crack', 'l sm'), '2027': ('switch', 'sm')}, k=.3, hide=('DEC 2',)), caption('Nothing broke this week.', 2, 70), SA + ' · BD 12-02')
s12b = F(5, axis(2100, {'NOV 30': ('crack', 'l sm'), '2027': ('switch', 'leak sm')}, k=.3, dim=('NOV 30', '2012', '2024'), hide=('DEC 2',)),
         caption('The clock sped up.', 3, 100, key=1), BD, 'line 9 wording open')

# ---- 13 · L10 · logo-shrink-wordmark-lockup: the mark grows, then locks up with the name
STAR = '<svg viewBox="-10 -10 20 20" class="star"><path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="var(--ink)"/><circle r="1.6" fill="var(--g)"/></svg>'
s13a = F(5, f'<div class="end">{STAR}</div>', caption('Follow, and I’ll tell you when a crack is real', 1, 60), '')
s13b = F(5, f'<div class="end lock">{STAR}<div class="wm">{b["wordmark"]}</div><div class="fl">a crack, only when it’s real</div></div>',
         caption('Follow, and I’ll tell you when a crack is real', 8, 100, key=6), '')

CSS = f'''<style>
.k{{font:600 28px Data;letter-spacing:.04em;color:var(--m35)}}
.page{{position:absolute;left:72px;top:0;width:940px;display:grid;grid-template-columns:1fr 1fr;gap:26px}}
.hc{{background:var(--ink);color:var(--g);border-radius:18px;padding:24px 26px;min-height:210px}} .hc .t{{font:800 36px/1.12 Head;margin-top:12px}}
.page.dark .hc{{opacity:.09}} .page.dark2 .hc{{opacity:.08;filter:blur(3px)}}
.page .hc:first-child{{visibility:hidden}} .page{{grid-auto-flow:dense}}
.hero{{position:absolute;left:72px;top:0;width:430px;z-index:3}} .hero.lit{{box-shadow:0 0 0 3px var(--ink);border-radius:18px}}
.hero.up{{left:110px;top:-40px;width:760px;transform:perspective(1200px) rotateY(-12deg) rotateX(4deg);filter:drop-shadow(-30px 40px 40px #000c)}} .hero.up .t{{font-size:58px}}
.beam{{position:absolute;left:160px;top:-460px;width:300px;height:560px;background:linear-gradient(transparent,{mix(b, 75)}22);filter:blur(14px);transform:rotate(14deg)}}
.say{{position:absolute;left:72px;top:440px;font:800 66px/1.12 Head;letter-spacing:-.02em;z-index:4}}
.sc{{position:absolute;left:110px;top:0;width:800px}}
.doc{{position:relative;background:var(--ink);color:var(--g);border-radius:22px;overflow:hidden}} .doc .bar{{background:var(--m75);color:var(--m22);font:28px Data;padding:16px 28px}}
.db{{padding:30px 36px 34px}} .db p{{font:36px/1.4 Head;margin:0 0 20px;color:var(--m35)}} .db p.lit{{color:var(--g)}} .db p.hit{{color:var(--g);font-weight:700;box-shadow:inset 6px 0 var(--g);padding-left:22px;margin-left:-28px}}
.scan{{position:absolute;left:0;right:0;height:3px;background:var(--g)}}
.br{{position:absolute;width:60px;height:60px;border:0 solid var(--ink)}} .b0{{left:-18px;top:-18px;border-width:4px 0 0 4px}} .b1{{right:-18px;top:-18px;border-width:4px 4px 0 0}} .b2{{left:-18px;bottom:-18px;border-width:0 0 4px 4px}} .b3{{right:-18px;bottom:-18px;border-width:0 4px 4px 0}}
.axw{{position:absolute;inset:0;transform-origin:500px 420px}} .ax{{position:absolute;left:0;top:420px;width:3400px}}
.axl{{position:absolute;left:0;right:0;height:4px;background:var(--m55)}} .mn{{position:absolute;top:-6px;width:4px;height:16px;background:var(--m35)}}
.tk{{position:absolute;top:-30px;width:0}} .tk:before{{content:"";position:absolute;left:-3px;width:6px;height:64px;background:var(--ink)}} .tk.dim{{opacity:.35}}
.td{{position:absolute;top:84px;transform:translateX(-50%);font:600 36px Data;white-space:nowrap}}
.tc{{position:absolute;bottom:56px;left:14px;width:250px;padding:22px 24px;border-radius:18px;background:var(--m15);border:2px solid var(--m35);font:800 36px/1.15 Head}}
.tc.leak{{background:var(--leak);border-color:var(--leak);color:var(--g)}} .tc.l{{left:-264px}} .tc.sm{{width:200px}} .tc.l.sm{{left:-214px}} .tk.hide{{visibility:hidden}} .tc.flipping{{transform:perspective(900px) rotateY(-62deg);transform-origin:left}} .tc.turned{{background:var(--ink);color:var(--g)}}
.speed{{position:absolute;left:0;right:0;top:150px;height:400px;background:repeating-linear-gradient(90deg,transparent 0 140px,{mix(b, 75)}10 140px 142px)}}
.gap{{position:absolute;left:72px;width:858px;top:600px;text-align:center;font:800 84px Head}}
.flip{{position:absolute;left:520px;top:110px;width:330px;padding:22px 24px;border-radius:18px;background:var(--ink);color:var(--g);font:800 44px/1.1 Head;transform:perspective(900px) rotateY(-38deg)}}
.arc{{position:absolute;left:250px;top:470px;width:420px;height:120px;border:5px solid var(--ink);border-top:0;border-radius:0 0 210px 210px}}
.fips{{position:absolute;left:90px;top:40px;width:820px;padding:40px;border-radius:22px;background:var(--ink);color:var(--g)}} .ft{{font:800 110px Head;margin:12px 0}} .fs{{font:600 40px/1.2 Head}}
.fips.parked{{transform:translate(-20px,-30px) scale(.78);transform-origin:left top;opacity:.85}}
.pills{{position:absolute;left:120px;top:430px;display:flex;flex-direction:column;gap:22px;align-items:flex-start}} .pills b{{font:700 44px Head;padding:14px 30px;border-radius:40px;border:3px solid var(--ink)}}
.lat{{position:absolute;left:0;top:0;width:1080px;height:760px}} .lbl{{font:600 32px Data;fill:var(--ink)}}
.big{{position:absolute;left:72px;top:120px;font:800 84px/1.05 Head;letter-spacing:-.03em}} .big .leak{{display:inline-block;margin-top:14px}}
.tagged{{position:absolute;left:110px;top:160px}} .tg{{display:inline-block;font:600 30px Data;padding:10px 20px;border-radius:30px;background:var(--leak);color:var(--g)}} .atk{{font:800 84px Head;margin-top:24px}}
.race{{position:absolute;left:72px;width:858px;top:80px}} .ln{{margin-bottom:60px}} .nm{{font:700 40px Head;margin-bottom:16px}}
.tr{{height:44px;border-radius:22px;background:var(--m10)}} .tr i{{display:block;height:100%;border-radius:22px;background:var(--ink)}} .tr i.slow{{background:var(--m55)}}
.ill{{font:600 28px Data;color:var(--m55);letter-spacing:.06em}}
.quote{{position:absolute;left:72px;width:858px;top:120px;font:800 96px/1.08 Head;letter-spacing:-.03em}} .mu{{box-shadow:inset 0 -18px var(--m35)}}
.who{{position:absolute;left:72px;width:858px;top:520px;font:500 30px/1.3 Data;color:var(--m75)}}
.stk{{position:absolute;left:150px;top:300px;width:720px}} .sw{{position:absolute;left:0;top:0;width:720px}}
.cc{{background:var(--m15);border:2px solid var(--m35);border-radius:20px;padding:24px 28px}} .cc .t{{font:800 42px Head;margin-top:8px}} .cc.focus{{background:var(--m22);border-color:var(--ink)}}
.hx{{font:28px/1.5 Data;color:var(--m55)}} .badge{{position:absolute;left:150px;top:640px;font:600 28px Data;letter-spacing:.06em;color:var(--m55)}}
.end{{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}} .star{{width:420px;height:420px}}
.end.lock .star{{width:170px;height:170px}} .wm{{font:700 60px Data;letter-spacing:.12em;margin-top:30px}} .fl{{font:500 36px Data;color:var(--m75);margin-top:18px}}
</style>'''

shots = [('01a', s1a), ('01b', s1b), ('02a', s2a), ('02b', s2b), ('03a', s3a), ('03b', s3b), ('04a', s4a), ('04b', s4b),
         ('05a', s5a), ('05b', s5b), ('06a', s6a), ('06b', s6b), ('07a', s7a), ('07b', s7b), ('08a', s8a), ('08b', s8b),
         ('09a', s9a), ('09b', s9b), ('10a', s10a), ('10b', s10b), ('11a', s11a), ('11b', s11b), ('12a', s12a), ('12b', s12b),
         ('13a', s13a), ('13b', s13b)]
out = HERE.parent / 'out' / ('stills' if len(sys.argv) < 2 else f'stills-{sys.argv[1]}')
# time in the Short and the recipe beat, for the board (matches shots.md)
LBL = {'01a': '0:00.8 · spotlight-hero-card · light finds the card', '01b': '0:02.6 · lift, hold 1 s',
       '02a': '0:03.6 · scan-bracket-sweep · scan reads', '02b': '0:05.0 · claim held 1 s',
       '03a': '0:06.0 · timeline-travel · sprint', '03b': '0:08.3 · brake, +2 days',
       '04a': '0:09.7 · card-flip-reveal · turning', '04b': '0:10.6 · back face, arc',
       '05a': '0:11.4 · doc-park-left-pill-deal · title', '05b': '0:14.0 · parked, pills dealt',
       '06a': '0:15.5 · draw-svg-trace · lattice drawing', '06b': '0:18.0 · nearest point found',
       '07a': '0:19.4 · title-demote-to-label · big', '07b': '0:20.6 · demoted to tag',
       '08a': '0:21.4 · chart-live-moves · race starts', '08b': '0:23.0 · guessing ahead',
       '09a': '0:24.6 · marker-underline-title · quote', '09b': '0:27.5 · underline, hold 1.5 s',
       '10a': '0:29.8 · research-card-stack-scroll · 3', '10b': '0:33.5 · 6, top sharp',
       '11a': '0:35.4 · timeline-travel · sprint', '11b': '0:37.0 · brake on 2027',
       '12a': '0:38.4 · timeline pull back · whole run', '12b': '0:39.8 · 2027 lit',
       '13a': '0:41.3 · logo-shrink-wordmark-lockup · mark', '13b': '0:43.0 · lockup · end 0:44'}
if __name__ == '__main__':
    print(build(b, out, [(n, CSS + s, LBL[n]) for n, s in shots]))
