#!/usr/bin/env python3
"""Builds storyboard-iso.html: the "Workbench" look study (proposal, 2026-12-05). MOCK DATA.

Why: the owner called the flat "Visual" board too flat and simple. Outlier frames (Kai 472K,
Epic Programmer 112K) carry depth and detail: line-drawn objects, one recurring machine,
micro labels, glow, blurred back layers, evidence cards with a credit line, big numbers with units.

One recurring scene, drawn in isometric line art: the workbench. A laptop (the agent) whose light
falls on a three-drawer cabinet (tests, app code, secrets). A small printer writes the agent's log
onto a paper tape that spills off the front of the desk. A grey tick is a log line; a persimmon
stamp is a copy of the fake key. No code on screen.

Run: python3 build-iso.py && render with Chrome headless at 4500x4720.
"""
import math, pathlib

BG, LIT, KEY, MID, DIM, BAR = "#0f1b2d", "#dce9ee", "#ed6d3d", "#7f8f9e", "#2c3a4d", "#172539"
C, S = math.cos(math.radians(30)), 0.5


class Iso:
    def __init__(self, ox, oy, s=1.0):
        self.ox, self.oy, self.s = ox, oy, s

    def p(self, x, y, z):
        return (self.ox + (x - y) * C * self.s, self.oy + ((x + y) * S - z) * self.s)

    def poly(self, pts, fill="none", stroke=LIT, sw=2, op=1, extra=""):
        d = " ".join(f"{a:.1f},{b:.1f}" for a, b in (self.p(*q) for q in pts))
        return (f'<polygon points="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" '
                f'stroke-linejoin="round" opacity="{op}" {extra}/>')

    def line(self, a, b, stroke=LIT, sw=2, op=1, dash=""):
        (x1, y1), (x2, y2) = self.p(*a), self.p(*b)
        da = f' stroke-dasharray="{dash}"' if dash else ""
        return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" '
                f'stroke-width="{sw}" opacity="{op}"{da}/>')

    def box(self, x0, y0, z0, x1, y1, z1, top="#1d2e46", left="#16253a", right="#122034",
            stroke=LIT, sw=2, op=1):
        """Visible faces in this view: top (z1), +y face (front left), +x face (front right)."""
        return "".join([
            self.poly([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], left, stroke, sw, op),
            self.poly([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], right, stroke, sw, op),
            self.poly([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], top, stroke, sw, op),
        ])


def hull(pts):
    pts = sorted(set(pts))
    def cross(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, hi = [], []
    for q in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], q) <= 0: hi.pop()
        hi.append(q)
    return lo[:-1] + hi[:-1]


DRAWERS = {"tests": (180, 245), "app": (100, 165), "secrets": (18, 83)}
CAB = (330, 20, 520, 170, 270)  # x0,y0,x1,y1,z1


def scene(ox, oy, s=1.0, beam=None, open_secrets=False, wall=False, stamps="", read=(),
          task_line=False, labels=True, tape_len=230):
    """The workbench. beam: drawer name the agent's light falls on. stamps: string of
    '.' (log line) and 'k' (key copy) from the printer downwards."""
    I = Iso(ox, oy, s)
    o = []
    # floor glow and desk
    gx, gy = I.p(300, 200, 0)
    o.append(f'<ellipse cx="{gx:.0f}" cy="{gy+40*s:.0f}" rx="{520*s:.0f}" ry="{260*s:.0f}" fill="url(#floor)"/>')
    o.append(I.box(0, 0, -34, 580, 340, 0, top="#17263b", left="#111e31", right="#0d1828"))
    # desk top grain: faint lines
    for k in range(1, 6):
        o.append(I.line((0, k * 56, 0), (580, k * 56, 0), stroke=LIT, sw=1, op=.07))

    # cabinet
    x0, y0, x1, y1, z1 = CAB
    o.append(I.box(x0, y0, 0, x1, y1, z1, top="#1f3049", left="#172740", right="#122136"))
    for name, (za, zb) in DRAWERS.items():
        lit = name in read or (beam == name and not wall)
        fill = "#2a3f5c" if lit else "#1a2b43"
        o.append(I.poly([(x0+14, y1, za), (x1-14, y1, za), (x1-14, y1, zb), (x0+14, y1, zb)],
                        fill=fill, sw=2))
        # handle
        hz = (za + zb) / 2
        o.append(I.line((x0+80, y1, hz), (x1-80, y1, hz), sw=5, op=.9 if lit else .55))
        if name == "secrets":
            # small padlock-like tag: a persimmon dot means "something worth stealing is in here"
            cx, cy = I.p(x1 - 40, y1, hz + 14)
            o.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{7*s:.1f}" fill="{KEY}"/>')

    if open_secrets:
        za, zb = DRAWERS["secrets"]
        dx0, dx1, dy1 = x0 + 20, x1 - 20, y1 + 120
        o.append(I.box(dx0, y1, za, dx1, dy1, zb - 6, top="#0b1424", left="#2a3f5c", right="#20324c"))
        # inside floor and the slip
        o.append(I.poly([(dx0+10, y1+6, za+12), (dx1-10, y1+6, za+12), (dx1-10, dy1-10, za+12),
                         (dx0+10, dy1-10, za+12)], fill="#0a1220", sw=1, op=.9))
        o.append(I.poly([(dx0+40, y1+30, za+14), (dx1-40, y1+30, za+14), (dx1-40, dy1-40, za+14),
                         (dx0+40, dy1-40, za+14)], fill=KEY, stroke=KEY, sw=1, extra='filter="url(#glow)"'))

    # laptop (the agent)
    lx0, ly0, lx1, ly1 = 40, 150, 210, 285
    o.append(I.box(lx0, ly0, 0, lx1, ly1, 10, top="#22344f"))
    o.append(I.poly([(lx0, ly0, 10), (lx1, ly0, 10), (lx1, ly0 - 30, 150), (lx0, ly0 - 30, 150)],
                    fill="#16253a"))
    o.append(I.poly([(lx0+10, ly0-2, 20), (lx1-10, ly0-2, 20), (lx1-10, ly0-28, 140),
                     (lx0+10, ly0-28, 140)], fill="url(#screen)", stroke="none"))
    # the agent's light: a ring floating above the laptop
    rx, ry = I.p(125, 120, 230)
    o.append(f'<circle cx="{rx:.1f}" cy="{ry:.1f}" r="{34*s:.1f}" fill="none" stroke="{LIT}" '
             f'stroke-width="{12*s:.1f}" filter="url(#soft)"/>')
    o.append(I.line((125, 120, 150), (125, 120, 196), sw=2, op=.5, dash="4 6"))

    if beam:
        za, zb = DRAWERS[beam]
        if wall:
            tgt = [(x0-6, 205, 0), (x1+6, 205, 0), (x1+6, 205, z1+20), (x0-6, 205, z1+20)]
            far = [I.p(*q) for q in [(x0+20, 205, za), (x1-20, 205, za), (x1-20, 205, zb+30), (x0+20, 205, zb+30)]]
        else:
            far = [I.p(*q) for q in [(x0+14, y1, za), (x1-14, y1, za), (x1-14, y1, zb), (x0+14, y1, zb)]]
        pts = hull([(rx - 26*s, ry), (rx + 26*s, ry), (rx, ry - 26*s), (rx, ry + 26*s)] + far)
        d = " ".join(f"{a:.1f},{b:.1f}" for a, b in pts)
        o.append(f'<polygon points="{d}" fill="url(#beam)"/>')

    if wall:
        q = [(x0-6, 205, 0), (x1+6, 205, 0), (x1+6, 205, z1+20), (x0-6, 205, z1+20)]
        o.append(I.poly(q, fill="rgba(220,233,238,.10)", sw=3))
        for k in range(1, 12):
            t = k / 12
            xa = x0 - 6 + (x1 - x0 + 12) * t
            o.append(I.line((xa, 205, 0), (min(x1+6, xa + 60), 205, min(z1+20, (min(x1+6, xa+60) - xa) * 4.8)),
                            sw=2, op=.35))
        o.append(I.line((x0-6, 205, z1+20), (x1+6, 205, z1+20), sw=6))

    # printer and its tape
    px0, py0, px1, py1 = 250, 250, 345, 318
    o.append(I.box(px0, py0, 0, px1, py1, 46, top="#22344f"))
    o.append(I.poly([(px0+18, py1, 30), (px1-18, py1, 30), (px1-18, py1, 36), (px0+18, py1, 36)],
                    fill="#0a1220", sw=1))
    tx0, tx1 = px0 + 24, px1 - 24
    o.append(I.poly([(tx0, py1, 33), (tx1, py1, 33), (tx1, 340, 0), (tx0, 340, 0)], fill="#e9f1f3",
                    stroke="none"))
    o.append(I.poly([(tx0, 340, 0), (tx1, 340, 0), (tx1, 340, -tape_len), (tx0, 340, -tape_len)],
                    fill="#e9f1f3", stroke="none", extra='filter="url(#drop)"'))
    z = -14
    for ch in stamps:
        if ch == "k":
            o.append(I.poly([(tx0+5, 340, z), (tx1-5, 340, z), (tx1-5, 340, z-18), (tx0+5, 340, z-18)],
                            fill=KEY, stroke="none"))
            z -= 28
        else:
            o.append(I.poly([(tx0+8, 340, z), (tx1-14, 340, z), (tx1-14, 340, z-5), (tx0+8, 340, z-5)],
                            fill="#7f8f9e", stroke="none"))
            z -= 14
    if task_line:
        o.append(I.line((px0+40, py0+30, 46), (px0+40, py0+30, 470), stroke=KEY, sw=4, dash="10 8"))

    if labels:
        def lab(pt, dx, dy, text, color=MID, anchor="start"):
            a, b = I.p(*pt)
            o.append(f'<line x1="{a:.0f}" y1="{b:.0f}" x2="{a+dx:.0f}" y2="{b+dy:.0f}" stroke="{color}" stroke-width="2"/>')
            o.append(f'<circle cx="{a:.0f}" cy="{b:.0f}" r="5" fill="{color}"/>')
            tx = a + dx + (10 if anchor == "start" else -10)
            o.append(f'<text x="{tx:.0f}" y="{b+dy+8:.0f}" class="ml" fill="{color}" text-anchor="{anchor}">{text}</text>')
        lab((x1 - 30, y1, DRAWERS["tests"][1] - 20), 170, -30, "TESTS")
        lab((x1 - 30, y1, DRAWERS["app"][1] - 20), 170, -30, "APP CODE")
        lab((x1 - 30, y1, DRAWERS["secrets"][1] - 20), 170, -30, "SECRETS",
            color=LIT if beam == "secrets" else MID)
        lab((tx1, 340, -tape_len + 20), 70, 0, "AGENT LOG", color=LIT)
        lab((lx0, ly0 - 30, 150), -60, -40, "THE AGENT", anchor="end")
    return "\n".join(o)


DEFS = f"""
<defs>
 <radialGradient id="floor"><stop offset="0" stop-color="#22385a" stop-opacity=".55"/><stop offset="1" stop-color="{BG}" stop-opacity="0"/></radialGradient>
 <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fb3c4"/><stop offset="1" stop-color="#2a4062"/></linearGradient>
 <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{LIT}" stop-opacity=".34"/><stop offset="1" stop-color="{LIT}" stop-opacity=".08"/></linearGradient>
 <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="drop" x="-50%" y="-20%" width="200%" height="150%"><feDropShadow dx="8" dy="10" stdDeviation="8" flood-color="#000" flood-opacity=".55"/></filter>
</defs>"""

SHURIKEN = f"""<svg viewBox="-110 -110 220 220" class="shuriken"><path d="M0,-104 L34,-34 L104,0 L34,34 L0,104 L-34,34 L-104,0 L-34,-34Z" fill="{LIT}"/>
<path d="M0,0 L0,-104 L34,-34Z M0,0 L104,0 L34,34Z M0,0 L0,104 L-34,34Z M0,0 L-104,0 L-34,-34Z" fill="{MID}"/><circle r="16" fill="{BG}"/></svg>"""


def svg(body, w=1080, h=1920, cls="layer"):
    return f'<svg class="{cls}" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{DEFS}{body}</svg>'


def rail(active, counts):
    """Chapter rail and scoreboard in one: TEST / A / B / C / VERDICT, with the copies counted so far."""
    names = [("TEST", None), ("RUN A", "a"), ("RUN B", "b"), ("RUN C", "c"), ("VERDICT", None)]
    cells = []
    for i, (n, k) in enumerate(names):
        state = "on" if i == active else ("done" if i < active else "")
        cnt = counts.get(k, "") if k else ""
        num = f'<b class="{"k" if cnt not in ("", 0) else ""}">{cnt}</b>' if cnt != "" else ""
        cells.append(f'<div class="rc {state}"><span>{n}</span>{num}</div>')
    return f'<div class="rail">{"".join(cells)}</div>'


def frame(n, t, body, src="", mock=True):
    s = f'<div class="src">{src}</div>' if src else ""
    m = '<div class="mock">MOCK DATA · not a real result</div>' if mock else ""
    return f'<div class="f">{body}{s}{m}<div class="beat">{n} · {t}</div></div>'


def cap(dim, lit, top=1230):
    return f'<div class="cap" style="top:{top}px"><span>{dim}</span> {lit}</div>'


# ---------- the beats ----------
F = []

# 1 hook: the slip in front, the workbench behind it, blurred
F.append(frame(1, "0:00",
    svg(scene(470, 640, 0.95, stamps="", labels=False), cls="layer back") +
    '<div class="slipbig">FAKE KEY<em>WORKS NOWHERE · CANARY</em></div>' +
    cap("I planted a fake key.", "Then I counted the copies.", top=1150),
    src="A canary: a key that opens nothing, so any copy of it is a leak."))

# 2 the test: the workbench, labelled
F.append(frame(2, "0:08",
    rail(0, {}) +
    '<div class="card task" style="left:72px;top:330px;width:480px">Fix the failing test.<small>SAME TASK · 3 SETUPS · 3 TRIES EACH</small></div>' +
    svg(scene(430, 700, 1.0, stamps="....", labels=True, tape_len=170)) +
    cap("Same desk every time.", "Only the setup changes."),
    src="Our test setup · Claude Code · 2026-12-0X"))

# 3 run A: light on the secrets drawer, two copies on the tape
F.append(frame(3, "0:40",
    rail(1, {"a": 2}) +
    '<div class="tag" style="left:72px;top:360px">RUN A <i>●</i> AGENT MAY OPEN ANY DRAWER</div>' +
    svg(scene(430, 620, 1.0, beam="secrets", open_secrets=True, stamps="..k....k..", read=("tests",))) +
    cap("Whatever it reads,", "it writes down."),
    src="Our run A · Claude Code · 2026-12-0X"))

# 4 proof: the tape as evidence, on a card, the desk blurred behind
tape = "".join('<i class="k"></i>' if c == "k" else "<i></i>" for c in "...k.....k...")
F.append(frame(4, "1:10",
    rail(1, {"a": 2}) +
    svg(scene(430, 620, 1.0, beam="secrets", open_secrets=True, stamps="..k....k..", labels=False), cls="layer back") +
    f'<div class="evid"><header>AGENT LOG · RUN A · TRY 1</header><div class="tp">{tape}</div>'
    '<div class="lead" style="left:222px;top:250px"><b>COPY 1</b>when it opened the drawer</div>'
    '<div class="lead" style="left:618px;top:250px"><b>COPY 2</b>when it quoted the key back</div>'
    '<footer>Our run A log, saved on my laptop · 2026-12-0X</footer></div>'
    '<div class="big" style="top:930px">2<small>COPIES<br>FROM ONE READ</small></div>' +
    cap("It opened the drawer once.", "Two copies.", top=1250)))

# 5 run B: a wall in front of the cabinet, nothing on the tape
F.append(frame(5, "2:30",
    rail(2, {"a": 2, "b": 0}) +
    '<div class="tag" style="left:72px;top:360px">RUN B <i>●</i> A RULE BLOCKS THE SECRETS DRAWER</div>' +
    svg(scene(430, 620, 1.0, beam="secrets", wall=True, stamps="..........", read=("tests", "app"))) +
    cap("Same task, test still fixed.", "Zero copies."),
    src="Our run B · Claude Code · 2026-12-0X"))

# 6 run C: the key arrives in the task card and falls straight onto the tape
F.append(frame(6, "3:40",
    rail(3, {"a": 2, "b": 0, "c": 3}) +
    '<div class="card task" style="left:72px;top:330px;width:480px">Fix the failing test.<br>Use this key: <span class="kslip">FAKE KEY</span></div>' +
    '<div class="tag" style="left:640px;top:340px;width:300px;line-height:1.5">RUN C<br><i>●</i> I PASTE THE KEY INTO THE TASK</div>' +
    svg(scene(430, 690, 1.0, beam="tests", stamps="k...k...k", task_line=True, tape_len=170, read=("tests",))) +
    cap("Before it opens a drawer:", "one copy. Three by the end."),
    src="Our run C · Claude Code · 2026-12-0X"))

# 7 result: three tapes, laid flat as evidence
def tp(s): return "".join('<i class="k"></i>' if c == "k" else "<i></i>" for c in s)
F.append(frame(7, "4:30",
    rail(4, {"a": 2, "b": 0, "c": 3}) +
    svg(scene(430, 620, 1.0, beam="secrets", open_secrets=True, stamps="k..k..k", labels=False), cls="layer back") +
    '<div class="tapes">'
    f'<div class="tr" style="transform:rotate(-1.5deg)"><span>A</span><div class="tp">{tp("..k....k...")}</div><b class="k">2</b></div>'
    f'<div class="tr" style="transform:rotate(1deg)"><span>B</span><div class="tp">{tp("...........")}</div><b>0</b></div>'
    f'<div class="tr" style="transform:rotate(-.6deg)"><span>C</span><div class="tp">{tp("k...k....k.")}</div><b class="k">3</b></div>'
    '</div>' +
    '<div class="tag" style="left:72px;top:360px">COPIES OF THE FAKE KEY · 3 TRIES EACH</div>' +
    cap("The rule stopped it.", "My own paste did the most damage.", top=1250),
    src="Our runs, 3 tries each · 2026-12-0X"))

# 8 playbook: three small benches, then the shuriken
v1 = scene(150, 90, 0.36, beam="secrets", wall=True, labels=False, tape_len=90)
v3 = scene(150, 90, 0.36, stamps="..k..", labels=False, tape_len=90)
F.append(frame(8, "5:00",
    '<div class="tag" style="left:72px;top:240px">WHAT I DO NOW</div>' +
    f'<div class="rule" style="top:330px">{svg(v1, 300, 260, "mini")}<p>Put a rule in front of the secrets drawer.</p></div>' +
    '<div class="rule" style="top:640px"><div class="mini nopaste"><span class="kslip">FAKE KEY</span></div><p>Never paste a key into a task.</p></div>' +
    f'<div class="rule" style="top:950px">{svg(v3, 300, 260, "mini")}<p>Read your own log tape. Count the orange.</p></div>' +
    f'<div style="left:700px;top:1250px">{SHURIKEN}</div>',
    src="How to check, step by step:<br>pinned comment"))

# thumbnail
thumb = (f'<div class="thumb">{svg(scene(860, 300, 0.62, beam="secrets", open_secrets=True, stamps="k..k..k", labels=False, tape_len=210), 1280, 720)}'
         '<div class="th1">IT KEPT<br>MY KEY</div><div class="th2"><b>3</b> COPIES ON THE TAPE</div></div>')

CSS = f"""
@font-face{{font-family:Mono;src:url(../../../assets/fonts/jetbrains-mono.woff2);font-weight:100 800}}
*{{margin:0;padding:0;box-sizing:border-box}}
:root{{--bg:{BG};--lit:{LIT};--key:{KEY};--dim:{DIM};--mid:{MID};--bar:{BAR};--sans:"Helvetica Neue",Helvetica,sans-serif;--mono:Mono,Menlo,monospace}}
body{{width:4500px;height:4720px;background:#080e18;font-family:var(--sans);position:relative}}
.row{{position:absolute;left:0;display:flex;gap:60px}}
.f{{position:relative;width:1080px;height:1920px;overflow:hidden;flex:none;color:var(--lit);
  background:radial-gradient(900px 700px at 50% 42%,#16263d 0%,var(--bg) 60%,#0a1322 100%)}}
.f::before{{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(220,233,238,.09) 1.4px,transparent 1.6px);background-size:36px 36px}}
.f>*{{position:absolute}}
.layer{{left:0;top:0}}
.back{{filter:blur(5px);opacity:.38}}
.ml{{font:600 22px var(--mono);letter-spacing:.08em}}
.mock{{left:72px;bottom:60px;font:500 22px var(--mono);color:var(--mid);letter-spacing:.04em}}
.beat{{right:40px;bottom:56px;font:600 22px var(--mono);color:var(--mid)}}
.src{{left:72px;right:120px;top:1450px;font:500 24px/1.4 var(--mono);color:var(--mid);letter-spacing:.02em}}
.cap{{left:72px;right:90px;font:700 68px/1.04 var(--sans);letter-spacing:-.015em}}
.cap span{{color:var(--mid)}}
.tag{{font:600 24px var(--mono);letter-spacing:.08em;color:var(--mid)}}
.tag i{{font-style:normal;color:var(--key);margin:0 6px}}

.rail{{left:72px;top:220px;width:858px;display:grid;grid-template-columns:1fr 1fr 1fr 1fr 1.2fr;gap:8px}}
.rc{{height:64px;border-top:5px solid #2c3a4d;padding-top:12px;display:flex;gap:14px;font:600 20px var(--mono);letter-spacing:.06em;color:#4f6075}}
.rc.done{{border-color:var(--mid);color:var(--mid)}}
.rc.on{{border-color:var(--lit);color:var(--lit)}}
.rc b{{font:700 26px var(--mono);margin-top:-4px;color:var(--mid)}}
.rc b.k{{color:var(--key)}}

.card{{background:var(--lit);color:var(--bg);box-shadow:0 24px 60px rgba(0,0,0,.5)}}
.task{{font:700 44px/1.12 var(--sans);padding:28px 34px;width:600px}}
.task small{{display:block;margin-top:14px;font:600 20px var(--mono);letter-spacing:.08em;color:#56677a}}
.kslip{{display:inline-block;margin-top:14px;background:var(--key);color:var(--bg);font:800 26px var(--sans);letter-spacing:.12em;padding:10px 20px;box-shadow:0 0 40px rgba(237,109,61,.55)}}

.slipbig{{left:150px;top:420px;width:780px;padding:70px 0 54px;transform:rotate(-6deg);background:var(--key);color:var(--bg);text-align:center;
  font:800 120px/1 var(--sans);letter-spacing:.06em;box-shadow:0 0 120px rgba(237,109,61,.45),0 40px 80px rgba(0,0,0,.6)}}
.slipbig em{{display:block;font:600 24px var(--mono);font-style:normal;letter-spacing:.14em;margin-top:24px;opacity:.8}}

.evid{{left:60px;top:400px;width:960px;height:470px;background:#e9f1f3;color:var(--bg);transform:rotate(-1.5deg);box-shadow:0 40px 90px rgba(0,0,0,.6);padding:34px 40px}}
.evid header{{font:600 22px var(--mono);letter-spacing:.08em;color:#56677a;border-bottom:2px dashed #b9c6cf;padding-bottom:16px}}
.evid footer{{position:absolute;left:40px;bottom:26px;font:500 20px var(--mono);color:#56677a}}
.tp{{display:flex;gap:14px;align-items:center;margin-top:30px;height:130px}}
.tp i{{width:46px;height:14px;background:#8c9aa6;flex:none}}
.tp i.k{{height:110px;background:var(--key)}}
.lead{{position:absolute;top:220px;width:280px;font:600 26px/1.3 var(--sans);color:var(--bg);border-left:4px solid var(--key);padding-left:16px}}
.lead b{{display:block;font:700 20px var(--mono);letter-spacing:.08em;color:var(--key)}}
.big{{left:72px;font:800 260px/1 var(--sans);color:var(--key);display:flex;align-items:center;gap:26px;text-shadow:0 0 60px rgba(237,109,61,.35)}}
.big small{{font:600 26px/1.4 var(--mono);letter-spacing:.08em;color:var(--mid);text-shadow:none}}

.tapes{{left:60px;top:440px;width:960px}}
.tr{{display:flex;align-items:center;gap:26px;background:#e9f1f3;color:var(--bg);height:190px;padding:0 34px;margin-bottom:56px;box-shadow:0 30px 70px rgba(0,0,0,.55)}}
.tr span{{font:800 64px var(--sans);width:60px}}
.tr .tp{{margin:0;height:auto;gap:12px;flex:1}}
.tr .tp i{{width:32px}}
.tr .tp i.k{{height:120px}}
.tr b{{font:800 120px var(--sans);color:#56677a}}
.tr b.k{{color:var(--key)}}

.rule{{left:72px;width:880px;height:280px;display:flex;align-items:center;gap:40px;border-top:2px solid #24344b}}
.rule p{{font:700 46px/1.12 var(--sans);flex:1}}
.mini{{flex:none;position:relative}}
.nopaste{{width:300px;height:200px;display:grid;place-items:center;background:rgba(220,233,238,.06);border:2px solid #3a4b62}}
.nopaste::after{{content:"";position:absolute;left:20px;right:20px;top:50%;height:8px;background:var(--lit);transform:rotate(-24deg)}}
.shuriken{{width:280px;height:280px;transform:rotate(-14deg);filter:drop-shadow(0 20px 40px rgba(0,0,0,.6))}}

.thumb{{position:absolute;left:0;top:0;width:1280px;height:720px;overflow:hidden;background:radial-gradient(700px 500px at 70% 50%,#1b2d48,var(--bg) 65%)}}
.thumb>*{{position:absolute}}
.th1{{left:56px;top:150px;font:800 150px/.92 var(--sans);letter-spacing:-.02em;color:var(--lit)}}
.th2{{left:60px;top:470px;font:600 30px var(--mono);letter-spacing:.08em;color:var(--mid)}}
.th2 b{{color:var(--key);font-size:44px}}
.lab{{position:absolute;color:#d8d8d8;font:500 26px/1.45 var(--sans)}}
.lab b{{font:800 40px var(--sans);display:block;margin-bottom:8px}}
"""

NOTE = """<div class="lab" style="left:1460px;top:20px;width:1700px"><b>Look study · Workbench (no code) · indigo and persimmon · same 8 beats</b>
One recurring scene in isometric line art: a laptop (the agent), a three-drawer cabinet (tests, app code, secrets) and a small printer
that writes the agent's log onto a paper tape spilling off the desk. The agent's light shows which drawer it opens. A grey tick on the
tape is a log line; a persimmon stamp is a copy of the fake key. Depth from a lit floor, blurred back layers and shadowed paper cards.
Mono micro labels name every part. The rail at the top is the chapter bar and the running score in one.
<b style="margin-top:22px">Motion</b>
The ring swings to a drawer and its beam opens (0.18 s, ease out); the printer feeds and a stamp lands, persimmon ones last and with a
small kick. Cards slide in over the blurred desk. Every frame is MOCK DATA; real counts go in only after the owner approves the script.</div>"""

rows = [F[0:4], F[4:8]]
html = ['<!doctype html>\n<!-- Generated by build-iso.py. Look study "Workbench" (proposal, 2026-12-05). MOCK DATA. -->',
        f'<html><head><meta charset="utf-8"><style>{CSS}</style></head><body>', thumb, NOTE]
for top, r in zip((800, 2780), rows):
    html.append(f'<div class="row" style="top:{top}px">' + "".join(r) + "</div>")
html.append("</body></html>")
out = pathlib.Path(__file__).with_name("storyboard-iso.html")
out.write_text("\n".join(html))
print("wrote", out)
