#!/usr/bin/env python3
"""quantum-crack v3: two directions for the three key moments (shots engine step 1b), words of script v3. Run: python3 <this>; then engines/shots/render.sh out/directions.
1 = the approved staging (real pages and the timeline). 2 = one built lock that changes."""
import sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import shots as S  # the approved shots: direction 1 reuses its stills
from kit import build, caption

b, F, SA, BD = S.b, S.F, S.SA, S.BD

def lock(crack='', extra=''):
    """a padlock whose body is the lattice; crack: 'leak' | 'dim' | ''."""
    dots = ''.join(f'<circle cx="{x}" cy="{y}" r="6" fill="var(--m35)"/>' for x in range(330, 760, 62) for y in range(380, 700, 62))
    c = {'leak': 'var(--leak)', 'dim': 'var(--m35)'}.get(crack)
    cr = f'<path d="M520 360 L548 450 L506 520 L560 610 L532 720" fill="none" stroke="{c}" stroke-width="{12 if crack == "leak" else 6}" stroke-linejoin="round"/>' if c else ''
    return (f'<svg class="lock" viewBox="0 0 1080 760" data-bg><g transform="translate(110 150) scale(.8)"><path d="M380 340 V230 a160 160 0 0 1 320 0 V340" fill="none" stroke="var(--ink)" stroke-width="44"/>'
            f'<rect x="290" y="330" width="500" height="410" rx="40" fill="var(--m15)" stroke="var(--ink)" stroke-width="6"/>{dots}{cr}</g>{extra}</svg>')

# 2 · hook (L1): the lock built to survive quantum computers, a crack drawn down it
h2 = F(1, lock('leak') + '<div class="lt">built to survive<br>quantum computers</div>', caption('An AI just found a crack', 5, 80, key=5), SA)
# 2 · turn (L3): the same lock, and the NSA's arrow pointing everyone into it
arrow = '<path d="M150 110 C 200 300, 260 380, 320 440" fill="none" stroke="var(--ink)" stroke-width="10"/><path d="M292 398 L340 462 L268 448Z" fill="var(--ink)"/>'
t2 = F(2, lock('dim', arrow) + '<div class="nsa">NSA: <span class="leak">move here.</span> Faster.</div>', caption('Sounds backwards, right?', 1, 100), BD)
# 2 · verdict (L9): the crack was a scratch; the deadline tag hangs off the shackle
tag = '<path d="M660 250 L760 110" stroke="var(--ink)" stroke-width="6"/>'
v2 = F(5, lock('dim', tag) + '<div class="dl"><span class="leak">2027</span><div class="ill">new systems must switch</div></div>',
       caption('Nothing is broken today', 1, 100, key=1), BD)

CSS2 = '''<style>.lock{position:absolute;left:0;top:0;width:1080px;height:760px}
.lt{position:absolute;left:120px;top:0;font:600 30px/1.3 Data;color:var(--m75)}
.nsa{position:absolute;left:120px;top:0;font:800 56px Head;letter-spacing:-.02em}
.dl{position:absolute;left:518px;top:0;font:800 72px Head;text-align:right;width:370px} .dl .ill{margin-top:8px}</style>'''

d1t = F(2, S.axis(1660, {'NOV 30': S.CRACK, 'DEC 2': ('move to the cracked one', 'turned')}) + '<div class="arc" data-bg></div>', caption('Sounds backwards, right?', 1, 100), BD)
d1v = F(5, S.axis(1650, {'NOV 30': ('crack', 'l sm'), '2027': ('switch', 'leak l sm')}, k=.2, dim=('NOV 30', '2012', '2024'), hide=('DEC 2',)), caption('Nothing is broken today', 1, 100, key=1), BD)
frames = [('1-hook', S.CSS + S.s1b, 'Direction 1 · the real pages and dates · hook: the SciAm card lifts'),
          ('1-turn', S.CSS + d1t, 'turn: the NSA card turns to "move to the cracked one"'),
          ('1-verdict', S.CSS + d1v, 'verdict: the whole timeline, 2027 lit'),
          ('2-hook', S.CSS + CSS2 + h2, 'Direction 2 · one built lock that changes · hook: a crack down the lock'),
          ('2-turn', S.CSS + CSS2 + t2, 'turn: the NSA arrow points into the cracked lock'),
          ('2-verdict', S.CSS + CSS2 + v2, 'verdict: the crack fades to a scratch, a 2027 tag hangs on')]
print(build(b, HERE.parent / 'out' / 'directions', frames, cols=3))
