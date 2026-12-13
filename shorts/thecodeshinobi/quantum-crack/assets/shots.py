#!/usr/bin/env python3
"""quantum-crack: shot bodies on top of engines/shots/kit.py. Run: python3 <this> [theme]; then engines/shots/render.sh out/stills."""
import sys, pathlib, random
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3] / 'engines/shots'))
from kit import brand, build, frame, caption, mix

b = brand('thecodeshinobi', sys.argv[1] if len(sys.argv) > 1 else None)
CH = [None, 'The crack', 'The rush', 'The lock', 'The panel', 'What it means']
def F(ch, body, cap, src, note=''): return frame(b, ch, 5, CH[ch], body, cap, src, note)
SA, BD = 'Scientific American · 2026-11-30', 'Breaking Defense · 2026-12-02'

# ---- 1 · L1 · spotlight-hero-card: the week's real headlines, the light finds one
HEAD = [('scientificamerican.com', 'NOV 30', 'Anthropic AI reveals major crack in encryption protection'),
        ('breakingdefense.com', 'DEC 2', 'NSA urges ‘immediate’ shift to post-quantum encryption'),
        ('nvlpubs.nist.gov', 'AUG 13, 2024', 'FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard'),
        ('ncsc.gov.uk · via BD', 'DEC 2', 'NCSC advises “urgent action” on PQC transition'),
        ('8 tech companies · via BD', 'DEC 2', '“accelerate the migration as soon as possible”')]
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
s2a = F(1, '<div class="sc">' + DOC.format(lit='lit', scan='<div class="scan" style="top:250px" data-bg></div>') + BR + '</div>',
        caption('built to survive quantum computers', 2, 40), SA)
s2b = F(1, '<div class="sc">' + DOC.format(lit='hit', scan='') + BR + '</div>',
        caption('built to survive quantum computers', 4, 95, key=2), SA)

# ---- the through-line: one timeline, returns in 3, 4, 5, 16, 17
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

# ---- 5 · L4 · doc-park-left-pill-deal: the standard's real title parks, its facts deal out as pills
FIPS = '<div class="fips"><div class="k">nvlpubs.nist.gov · AUG 13, 2024</div><div class="ft">FIPS 203</div><div class="fs">Module-Lattice-Based Key-Encapsulation Mechanism Standard</div></div>'
s5a = F(3, FIPS, caption('The crack is in a lattice problem', 5, 50, key=5), 'NIST FIPS 203 · 2024-08-13')
s5b = F(3, FIPS.replace('class="fips"', 'class="fips parked"') + '<div class="pills"><b>lattice problem</b><b>from 2012</b><b>under the new standard</b></div>',
        caption('The crack is in a lattice problem', 6, 95, key=5), 'SciAm 2026-11-30 · FIPS 203 2024-08-13')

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
# ---- 7 · L5 · title-demote-to-label: the condition lands big, then shrinks to a tag on the attack
s10a = F(3, '<div class="big"><div class="ill">NEEDS</div><span class="leak">quantum computer</span></div>', caption('and only with a quantum computer', 4, 70, key=4), SA)
s10b = F(3, '<div class="tagged"><div class="tg">NEEDS · a quantum computer</div><div class="atk">the new attack</div></div>', caption('and only with a quantum computer', 5, 100), SA)

# ---- 10 · L7 · research-card-stack-scroll: captured sessions pile up, unread
def stack(n):
    rnd = random.Random(11); out = ''
    for j in range(n):
        d = n - 1 - j
        hexs = ''.join(f'<div class="hx">{"".join(rnd.choice("0123456789abcdef") for _ in range(30))}</div>' for _ in range(3)) if d == 0 else ''
        out += (f'<div class="sw" style="transform:translate({-d * 20}px,{-d * 50}px);filter:blur({min(1, d / 3) * 4:.1f}px);opacity:{max(0, 1 - max(0, d - 3) * .5):.2f};z-index:{100 - d}"{" data-bg" if d else ""}>'
                f'<div class="cc{" focus" if d == 0 else ""}"><div class="k">TLS SESSION · 09:41:{10 + j:02d}</div><div class="t">saved, unread</div>{hexs}</div></div>')
    return f'<div class="stk">{out}</div><div class="badge">ILLUSTRATIVE · saved today, read later</div>'
# ---- 18 · L10 · logo-shrink-wordmark-lockup: the mark grows, then locks up with the name
STAR = '<svg viewBox="-10 -10 20 20" class="star"><path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="var(--ink)"/><circle r="1.6" fill="var(--g)"/></svg>'
s18a = F(5, f'<div class="end">{STAR}</div>', caption('Follow, and I’ll tell you when a crack is real', 1, 60), '')
s18b = F(5, f'<div class="end lock">{STAR}<div class="wm">{b["wordmark"]}</div><div class="fl">a crack, only when it’s real</div></div>',
         caption('Follow, and I’ll tell you when a crack is real', 8, 100, key=6), '')


# =========== script v3, direction 1 (the real pages and dates). Shot numbers below are the shots.md rows.
# ---- 3 · L2 "That alone is unsettling." · timeline-travel (through-line): the crack card held on the axis
s3a = F(2, axis(1380, {'NOV 30': CRACK}, blur=1.2, hide=('2024', 'DEC 2')) + '<div class="speed" data-bg></div>', caption('That alone is unsettling.', 0, 70), SA)
s3b = F(2, axis(1500, {'NOV 30': CRACK}), caption('That alone is unsettling.', 3, 95, key=3), SA)
# ---- 4 · L2 "two days later, the NSA told national security systems" · timeline-travel: sprint, brake on Dec 2
s4a = F(2, axis(1560, {'NOV 30': CRACK}, blur=1.2) + '<div class="speed" data-bg></div>', caption('two days later, the NSA told', 1, 80), BD)
s4b = F(2, axis(1660, {'NOV 30': CRACK, 'DEC 2': NSA}) + '<div class="gap">+2 days</div>', caption('national security systems', 1, 90, key=0), 'BD · QCR · 2026-12-02')
# ---- 5 · L3 "Sounds backwards, right?" · card-flip-reveal (through-line): the NSA card turns over to what it points at
s5ca = F(2, axis(1660, {'NOV 30': CRACK, 'DEC 2': (NSA[0], 'flipping')}), caption('Sounds backwards, right?', 0, 70), BD)
s5cb = F(2, axis(1660, {'NOV 30': CRACK, 'DEC 2': ('move to the cracked one', 'turned')}) + '<div class="arc" data-bg></div>', caption('Sounds backwards, right?', 2, 100, key=1), BD)
# ---- 7/8 · L4 "Picture a huge field of dots ... the one closest to a target" · draw-svg-trace (double tap, plain words)
s7a = F(3, lattice(.45, False), caption('Picture a huge field of dots', 3, 60), 'Plain-words repeat of the lattice problem')
s7b = F(3, lattice(1, False), caption('with a secret hiding at', 3, 95, key=2), 'Plain-words repeat of the lattice problem')
s8a = F(3, lattice(1, False), caption('the one closest to a target', 3, 50), 'Plain-words repeat of the lattice problem')
s8b = F(3, lattice(1, True), caption('keeps the lock hard to pick', 4, 100, key=3), 'Plain-words repeat of the lattice problem')

# ---- 9 · L5 "only at sizes far bigger than anything we use" · chart-live-moves: a size ruler, order only
def ruler(k, zx, ghost=False, tag=''):
    """k: how much of the run is in view (1 = close to 256, .3 = the whole run). zx: where the attack's zone starts (ruler units)."""
    X = lambda u: 120 + 40 + u * k
    zone = f'<div class="zone" style="left:{X(zx):.0f}px"><b>where the attack wins</b></div>'
    gh = f'<div class="zone ghostz" style="left:{X(1650):.0f}px"><b>was here</b></div>' if ghost else ''
    gap = f'<div class="rgap" style="left:{X(90):.0f}px;width:{X(zx) - X(90) - 12:.0f}px"><span>still far</span></div>' if tag == 'gap' else ''
    return (f'<div class="rl"><div class="rline" data-bg></div><div class="post" style="left:{X(0):.0f}px"><div class="lbl2">256</div><div class="sub">degree today</div></div>'
            f'{zone}{gh}{gap}</div>')
s9a = F(3, ruler(1, 2000), caption('only at sizes far bigger', 2, 50), 'Trail of Bits · 2026-12-01')
s9b = F(3, ruler(.3, 1650), caption('than anything we use', 3, 90, key=3), 'Trail of Bits · 2026-12-01')

# ---- 11 · L6 "A panel of 21 experts ... falls far short" · marker-underline-title
DOTS = ''.join('<i></i>' for _ in range(21))
Q6 = '<div class="dots" data-bg>' + DOTS + '</div><div class="quote q6">“The reported attack {m}falls far short{e} of compromising the current NIST standards.”</div><div class="who">Cryptography Incident Review Group · 21 experts</div>'
s11a = F(4, Q6.format(m='', e=''), caption('A panel of 21 experts reviewed it', 4, 60), 'CIRG via MIT Tech Review · 2026-12-01')
s11b = F(4, Q6.format(m='<span class="mu">', e='</span>'), caption('the attack falls far short', 4, 95, key=3), 'CIRG via MIT Tech Review · 2026-12-01')

# ---- 12 · L7 "They still said keep migrating, and expect the attack to get better" · brace-expand: the zone slides in, a gap stays
s12a = F(4, ruler(.3, 1650) + '<div class="pillm">keep migrating</div>', caption('They still said keep migrating', 4, 70), 'CIRG via SecurityWeek · 2026-12-01')
s12b = F(4, ruler(.3, 900, ghost=True, tag='gap') + '<div class="pillm">keep migrating</div>', caption('expect the attack to get better', 4, 95, key=4), 'CIRG via SecurityWeek · 2026-12-01')
# ---- 13 · L7 "Anthropic itself says it lowers its long-term confidence" · document-typewriter-reveal
Q13 = '<div class="quote q6">“…{a}lower our long-term <span class="leak">confidence</span> in structured lattices{b}”</div><div class="who">Anthropic · about the new papers</div>'
s13a_ = F(4, Q13.format(a='', b='').replace('lower our long-term <span class="leak">confidence</span> in structured lattices', 'lower our long-term'), caption('Anthropic itself says', 2, 60), 'Anthropic via MIT TR · 2026-12-01')
s13b_ = F(4, Q13.format(a='', b=''), caption('it lowers its long-term confidence', 5, 95, key=4), 'Anthropic via MIT TR · 2026-12-01')

# ---- 14 · L8 "So why the hurry? Attackers can save encrypted traffic today" · research-card-stack-scroll
def stackh(n, rehook):
    return (f'<div class="rehook">So why the hurry?</div>' if rehook else '') + stack(n)
s14a = F(5, stackh(3, True), caption('So why the hurry?', 3, 70), 'NSA via Breaking Defense · 2026-12-02')
s14b = F(5, stackh(6, False), caption('Attackers can save encrypted traffic', 4, 90, key=3), 'NSA via Breaking Defense · 2026-12-02')
# ---- 15 · L8 "and the NSA says they are already collecting it" · paper-title-card: the NSA's own words
Q15 = '<div class="quote q15">“adversaries are {m}already collecting{e} encrypted information to decrypt once the capabilities become available”</div><div class="who">NSA press release · 2026-12-02</div>'
s15a = F(5, Q15.format(m='', e=''), caption('and the NSA says they are', 5, 60), 'NSA via dev.to · 2026-12-03')
s15b = F(5, Q15.format(m='<span class="mu">', e='</span>'), caption('already collecting it', 2, 100, key=1), 'NSA via dev.to · 2026-12-03')

# ---- 16 · L9 "Nothing is broken today, and the 2027 date ... was already set" · timeline-travel (through-line): pull back
s16a = F(5, axis(1650, {'NOV 30': ('crack', 'l sm'), '2027': ('switch', 'l sm')}, k=.2, hide=('DEC 2',)), caption('Nothing is broken today', 3, 70), SA)
s16b = F(5, axis(1650, {'NOV 30': ('crack', 'l sm'), '2027': ('switch', 'leak l sm')}, k=.2, dim=('NOV 30', '2012', '2024'), hide=('DEC 2',)) + '<div class="gap">already set</div>',
         caption('the 2027 date was already set', 5, 100, key=5), 'PQC Handbook · SITG · 2026-12-02/03')
# ---- 17 · L9 "The warning is real, so the move stays on schedule." · timeline-travel (through-line): both held, on schedule
s17a = F(5, axis(1650, {'NOV 30': ('warning', 'leak l sm'), '2027': ('switch', 'l sm')}, k=.2, hide=('DEC 2',)), caption('The warning is real', 3, 70), 'PQC Handbook · 2026-12-02')
s17b = F(5, axis(1650, {'NOV 30': ('warning', 'l sm'), '2027': ('switch', 'l sm')}, k=.2, hide=('DEC 2',)) + '<div class="gap">on schedule</div>',
         caption('the move stays on schedule', 3, 100, key=4), 'PQC Handbook · 2026-12-02')

CSS = f'''<style>
.k{{font:600 28px Data;letter-spacing:.04em;color:var(--m35)}}
.page{{position:absolute;left:120px;top:0;width:768px;display:grid;grid-template-columns:1fr 1fr;gap:26px}}
.hc{{background:var(--ink);color:var(--g);border-radius:18px;padding:20px 22px;min-height:160px}} .hc .t{{font:800 32px/1.12 Head;margin-top:10px}}
.page.dark .hc{{opacity:.09}} .page.dark2 .hc{{opacity:.08;filter:blur(3px)}}
.page .hc:first-child{{visibility:hidden}} .page{{grid-auto-flow:dense}}
.hero{{position:absolute;left:120px;top:0;width:372px;z-index:3}} .hero.lit{{box-shadow:0 0 0 3px var(--ink);border-radius:18px}}
.hero.up{{left:140px;top:-30px;width:690px;transform:perspective(1200px) rotateY(-12deg) rotateX(4deg);filter:drop-shadow(-30px 40px 40px #000c)}} .hero.up .t{{font-size:50px}}
.beam{{position:absolute;left:160px;top:-460px;width:300px;height:560px;background:linear-gradient(transparent,{mix(b, 75)}22);filter:blur(14px);transform:rotate(14deg)}}
.say{{position:absolute;left:120px;top:330px;font:800 66px/1.12 Head;letter-spacing:-.02em;z-index:4}}
.sc{{position:absolute;left:150px;top:0;width:708px}}
.doc{{position:relative;background:var(--ink);color:var(--g);border-radius:22px;overflow:hidden}} .doc .bar{{background:var(--m75);color:var(--m22);font:28px Data;padding:16px 28px}}
.db{{padding:24px 30px 20px}} .db p{{font:30px/1.35 Head;margin:0 0 14px;color:var(--m35)}} .db p.lit{{color:var(--g)}} .db p.hit{{color:var(--g);font-weight:700;box-shadow:inset 6px 0 var(--g);padding-left:22px;margin-left:-28px}}
.scan{{position:absolute;left:0;right:0;height:3px;background:var(--g)}}
.br{{position:absolute;width:60px;height:60px;border:0 solid var(--ink)}} .b0{{left:-18px;top:-18px;border-width:4px 0 0 4px}} .b1{{right:-18px;top:-18px;border-width:4px 4px 0 0}} .b2{{left:-18px;bottom:-18px;border-width:0 0 4px 4px}} .b3{{right:-18px;bottom:-18px;border-width:0 4px 4px 0}}
.axw{{position:absolute;inset:0;transform-origin:500px 300px}} .ax{{position:absolute;left:0;top:300px;width:3400px}}
.axl{{position:absolute;left:0;right:0;height:4px;background:var(--m55)}} .mn{{position:absolute;top:-6px;width:4px;height:16px;background:var(--m35)}}
.tk{{position:absolute;top:-30px;width:0}} .tk:before{{content:"";position:absolute;left:-3px;width:6px;height:64px;background:var(--ink)}} .tk.dim{{opacity:.35}}
.td{{position:absolute;top:84px;transform:translateX(-50%);font:600 36px Data;white-space:nowrap}}
.tc{{position:absolute;bottom:56px;left:14px;width:200px;padding:18px 20px;border-radius:18px;background:var(--m15);border:2px solid var(--m35);font:800 30px/1.15 Head}}
.tc.leak{{background:var(--leak);border-color:var(--leak);color:var(--g)}} .tc.l{{left:-214px}} .tc.sm{{width:170px}} .tc.l.sm{{left:-184px}} .tk.hide{{visibility:hidden}} .tc.flipping{{transform:perspective(900px) rotateY(-62deg);transform-origin:left}} .tc.turned{{background:var(--ink);color:var(--g)}}
.speed{{position:absolute;left:0;right:0;top:80px;height:300px;background:repeating-linear-gradient(90deg,transparent 0 140px,{mix(b, 75)}10 140px 142px)}}
.gap{{position:absolute;left:120px;width:768px;top:440px;text-align:center;font:800 72px Head}}
.flip{{position:absolute;left:520px;top:110px;width:330px;padding:22px 24px;border-radius:18px;background:var(--ink);color:var(--g);font:800 44px/1.1 Head;transform:perspective(900px) rotateY(-38deg)}}
.arc{{position:absolute;left:340px;top:350px;width:320px;height:90px;border:5px solid var(--ink);border-top:0;border-radius:0 0 160px 160px}}
.fips{{position:absolute;left:120px;top:20px;width:768px;padding:34px;border-radius:22px;background:var(--ink);color:var(--g)}} .ft{{font:800 96px Head;margin:10px 0}} .fs{{font:600 34px/1.2 Head}}
.fips.parked{{transform:translate(0,-20px) scale(.78);transform-origin:left top;opacity:.85}}
.pills{{position:absolute;left:140px;top:300px;display:flex;flex-direction:column;gap:14px;align-items:flex-start}} .pills b{{font:700 38px Head;padding:10px 26px;border-radius:40px;border:3px solid var(--ink)}}
.lat{{position:absolute;left:120px;top:0;width:768px;height:540px}} .lbl{{font:600 40px Data;fill:var(--ink)}}
.big{{position:absolute;left:120px;top:60px;font:800 72px/1.05 Head;letter-spacing:-.03em}} .big .leak{{display:inline-block;margin-top:14px}}
.tagged{{position:absolute;left:140px;top:100px}} .tg{{display:inline-block;font:600 30px Data;padding:10px 20px;border-radius:30px;background:var(--leak);color:var(--g)}} .atk{{font:800 76px Head;margin-top:20px}}
.race{{position:absolute;left:120px;width:768px;top:60px}} .ln{{margin-bottom:50px}} .nm{{font:700 40px Head;margin-bottom:16px}}
.tr{{height:44px;border-radius:22px;background:var(--m10)}} .tr i{{display:block;height:100%;border-radius:22px;background:var(--ink)}} .tr i.slow{{background:var(--m55)}}
.ill{{font:600 28px Data;color:var(--m55);letter-spacing:.06em}}
.quote{{position:absolute;left:120px;width:768px;top:60px;font:800 84px/1.08 Head;letter-spacing:-.03em}} .mu{{box-shadow:inset 0 -18px var(--m35)}}
.who{{position:absolute;left:120px;width:768px;top:300px;font:500 30px/1.3 Data;color:var(--m75)}}
.stk{{position:absolute;left:190px;top:240px;width:680px}} .sw{{position:absolute;left:0;top:0;width:680px}}
.cc{{background:var(--m15);border:2px solid var(--m35);border-radius:20px;padding:24px 28px}} .cc .t{{font:800 42px Head;margin-top:8px}} .cc.focus{{background:var(--m22);border-color:var(--ink)}}
.hx{{font:28px/1.5 Data;color:var(--m55)}} .badge{{position:absolute;left:140px;top:500px;font:600 28px Data;letter-spacing:.06em;color:var(--m55)}}
.end{{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}} .star{{width:360px;height:360px}}
.end.lock .star{{width:150px;height:150px}} .wm{{font:700 54px Data;letter-spacing:.12em;margin-top:30px}} .fl{{font:500 36px Data;color:var(--m75);margin-top:18px}}
</style>'''


CSS3 = f'''<style>
.rl{{position:absolute;inset:0}} .rline{{position:absolute;left:120px;width:768px;top:300px;height:6px;background:var(--m55)}}
.post{{position:absolute;top:236px;width:0}} .post:before{{content:"";position:absolute;left:-4px;width:8px;height:140px;background:var(--ink)}}
.lbl2{{position:absolute;top:-120px;left:-10px;font:800 96px Head}} .sub{{position:absolute;top:-165px;left:-10px;font:600 28px Data;white-space:nowrap;color:var(--m75)}}
.zone{{position:absolute;top:210px;width:200px;height:190px;border-radius:18px;background:var(--leak);color:var(--g);padding:16px 18px;font:800 32px/1.1 Head}} .zone.ghostz{{background:none;border:3px dashed var(--m35);color:var(--m55)}}
.rgap{{position:absolute;top:372px;height:6px;border-top:5px solid var(--ink);text-align:center}} .rgap span{{position:relative;top:14px;font:700 36px Head}}
.pillm{{position:absolute;left:120px;top:450px;font:700 40px Head;padding:10px 26px;border-radius:40px;border:3px solid var(--ink)}}
.dots{{position:absolute;left:120px;top:0;width:768px;display:flex;flex-wrap:wrap;gap:10px}} .dots i{{width:22px;height:22px;border-radius:50%;background:var(--m55)}}
.q6{{top:80px;font-size:56px;line-height:1.14}} .q15{{top:40px;font-size:52px;line-height:1.14}} .who{{top:430px}}
.rehook{{position:absolute;left:120px;top:0;font:800 72px Head;letter-spacing:-.02em}}
</style>'''

shots = [('01a', s1a), ('01b', s1b), ('02a', s2a), ('02b', s2b), ('03a', s3a), ('03b', s3b), ('04a', s4a), ('04b', s4b),
         ('05a', s5ca), ('05b', s5cb), ('06a', s5a), ('06b', s5b), ('07a', s7a), ('07b', s7b), ('08a', s8a), ('08b', s8b),
         ('09a', s9a), ('09b', s9b), ('10a', s10a), ('10b', s10b), ('11a', s11a), ('11b', s11b), ('12a', s12a), ('12b', s12b),
         ('13a', s13a_), ('13b', s13b_), ('14a', s14a), ('14b', s14b), ('15a', s15a), ('15b', s15b), ('16a', s16a), ('16b', s16b),
         ('17a', s17a), ('17b', s17b), ('18a', s18a), ('18b', s18b)]
out = HERE.parent / 'out' / ('stills' if len(sys.argv) < 2 else f'stills-{sys.argv[1]}')
# time in the Short and the recipe beat, for the board (matches shots.md; times from timings.json, script v3)
LBL = {'01a': '0:00.3 · spotlight-hero-card · light finds the card', '01b': '0:01.6 · lift, hold 1 s',
       '02a': '0:02.8 · scan-bracket-sweep · scan reads', '02b': '0:04.0 · claim held 1 s',
       '03a': '0:05.0 · timeline-travel · sprint', '03b': '0:06.3 · crack card held',
       '04a': '0:07.3 · timeline-travel · sprint on', '04b': '0:09.3 · brake on Dec 2, +2 days',
       '05a': '0:10.5 · card-flip-reveal · turning', '05b': '0:10.9 · back face, arc',
       '06a': '0:11.7 · doc-park-left-pill-deal · title', '06b': '0:13.1 · parked, pills dealt',
       '07a': '0:14.1 · draw-svg-trace · dots drawing', '07b': '0:15.2 · field drawn, target ringed',
       '08a': '0:16.1 · draw-svg-trace · target', '08b': '0:17.6 · nearest point found, hold 1.5 s',
       '09a': '0:19.4 · chart-live-moves · close to 256', '09b': '0:21.8 · whole run, far',
       '10a': '0:24.3 · title-demote-to-label · big', '10b': '0:25.0 · demoted to tag',
       '11a': '0:25.9 · marker-underline-title · quote', '11b': '0:29.0 · underline, hold 1.5 s',
       '12a': '0:31.6 · brace-expand · zone far', '12b': '0:33.4 · zone slid in, gap stays',
       '13a': '0:34.7 · document-typewriter-reveal · typing', '13b': '0:36.7 · full quote, hold 1.5 s',
       '14a': '0:38.8 · research-card-stack-scroll · 3', '14b': '0:41.8 · 6, top sharp',
       '15a': '0:43.9 · paper-title-card · NSA words', '15b': '0:45.0 · underline, hold 1 s',
       '16a': '0:46.3 · timeline-travel · whole run', '16b': '0:49.6 · 2027 lit, already set',
       '17a': '0:51.5 · timeline-travel · warning lit', '17b': '0:53.0 · on schedule',
       '18a': '0:54.1 · logo-shrink-wordmark-lockup · mark', '18b': '0:55.0 · lockup · end 0:56'}
if __name__ == '__main__':
    print(build(b, out, [(n, CSS + CSS3 + s, LBL[n]) for n, s in shots]))
