#!/usr/bin/env python3
"""Shots kit: the parts every Short frame shares, all drawn from channels/<id>/brand.json.

A video's `assets/shots.py` imports this, writes each shot's body as HTML, and calls build().
The kit draws only the frame: ground, mark, chapter label, caption, source line, and the check.
What is on the stage is written fresh for every Short.

    import sys; sys.path.insert(0, 'engines/shots'); from kit import *
    b = brand('thecodeshinobi')                 # or brand(id, 'frost')
    build(b, 'shorts/thecodeshinobi/<slug>/out/stills', [
        ('01a', frame(b, 1, 3, 'The crack', '<div>...</div>', caption('An AI just found a crack', 1, 60), 'Scientific American · 2026-11-30')),
    ])
Then: engines/shots/render.sh <that folder>
"""
import json, math, pathlib, random, html, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1080, 1920


def brand(channel, theme=None):
    """brand.json for a channel, with one theme picked. Colours are roles (ground, ink, leak), never names."""
    b = json.loads((ROOT / 'channels' / channel / 'brand.json').read_text())
    b['theme'] = theme or b['defaultTheme']
    b['th'] = b['themes'][b['theme']]
    name = next(c['name'] for c in json.loads((ROOT / 'channels/channels.json').read_text())['channels'] if c['id'] == channel)
    b['wordmark'] = re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', name).upper()
    return b


def mix(b, k):
    """k percent of the way from ground to ink; negative goes past ground, away from ink."""
    hx = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]
    g, i = hx(b['th']['ground']), hx(b['th']['ink'])
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(a + (c - a) * k / 100))) for a, c in zip(g, i))


def shade(b, k):
    """darker than the ground by k on any theme (light themes get darker toward ink)."""
    return mix(b, k if b['th'].get('light') else -k)


def lift(b, k):
    return mix(b, -k if b['th'].get('light') else k)


# ---- the two grounds; they alternate by chapter (odd: asanoha, even: kage), drawn from the theme

def asanoha(b):
    """hemp-leaf lattice: every triangle split to its centre, each line drifted a little so it reads drawn, not tiled."""
    rnd = random.Random(7); j = lambda a=1.6: rnd.uniform(-a, a)
    s = 132; h = s * math.sqrt(3) / 2; out = []
    for r in range(-1, int(H / h) + 2):
        for c in range(-1, int(W / s) + 2):
            x0 = c * s + (s / 2 if r % 2 else 0); y0 = r * h
            for tri in (((x0, y0), (x0 + s, y0), (x0 + s / 2, y0 + h)), ((x0 + s, y0), (x0 + s / 2, y0 + h), (x0 + 1.5 * s, y0 + h))):
                cx = sum(p[0] for p in tri) / 3; cy = sum(p[1] for p in tri) / 3
                for px, py in tri:
                    out.append(f'<line x1="{px + j():.1f}" y1="{py + j():.1f}" x2="{cx + j(1):.1f}" y2="{cy + j(1):.1f}" stroke-opacity="{rnd.uniform(.05, .11):.3f}"/>')
                (ax, ay), (bx, by) = tri[0], tri[1]
                out.append(f'<line x1="{ax + j():.1f}" y1="{ay + j():.1f}" x2="{bx + j():.1f}" y2="{by + j():.1f}" stroke-opacity="{rnd.uniform(.04, .08):.3f}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="{b["th"]["ground"]}"/><g stroke="{b["th"]["ink"]}" stroke-width="1.6" stroke-linecap="round">{"".join(out)}</g></svg>'


def kage(b):
    """the channel's one key light, top left, through a shoji-like frame: a soft skewed shadow on the ground."""
    rnd = random.Random(7); j = lambda a: rnd.uniform(-a, a)
    bars = [f'<rect x="{i * 150 + j(6):.0f}" y="-400" width="{rnd.uniform(16, 24):.0f}" height="2800"/>' for i in range(-6, 14)]
    bars += [f'<rect x="-400" y="{i * 300 + j(10):.0f}" width="2000" height="{rnd.uniform(10, 16):.0f}"/>' for i in range(-4, 10)]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><defs>
<radialGradient id="l" cx="22%" cy="18%" r="85%"><stop offset="0" stop-color="{lift(b, 16)}"/><stop offset=".55" stop-color="{lift(b, 7)}"/><stop offset="1" stop-color="{b["th"]["ground"]}"/></radialGradient>
<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter></defs>
<rect width="{W}" height="{H}" fill="url(#l)"/>
<g fill="{shade(b, 8)}" fill-opacity=".85" filter="url(#f)" transform="translate(-120 -80) skewX(-24) skewY(9) scale(1.15 1.05)">{"".join(bars)}</g></svg>'''


GROUNDS = (asanoha, kage)

MARK = '<svg width="34" height="34" viewBox="-10 -10 20 20"><path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="var(--ink)"/><circle r="1.6" fill="var(--g)"/></svg>'


def caption(text, active, fill=0, key=None):
    """karaoke fill: words before `active` are read, `active` is `fill`% read, the rest wait. `key` = index of the word to underline."""
    out = []
    for i, w in enumerate(text.split()):
        cls = 'w' + (' r' if i < active else ' a' if i == active else '') + (' key' if i == key else '')
        bar = f'<i style="width:{fill}%"></i>' if i == active else ''
        out.append(f'<span class="{cls}">{html.escape(w)}{bar}</span>')
    return f'<div class="cap">{" ".join(out)}</div>'


def frame(b, ch, chapters, topic, body, cap='', src='', note=''):
    """one 1080x1920 frame. ch counts from 1; the ground follows it. src is the dated source line ('' only when nothing on screen is a claim)."""
    g = GROUNDS[(ch - 1) % 2].__name__
    return (f'<div class="f g-{g}"><div class="mark">{MARK if b["mark"]["name"] == "shuriken" else ""}<span>{b["wordmark"]}</span></div>'
            f'<div class="topic"><div class="ch">{ch:02d} / {chapters:02d}</div>{html.escape(topic)}</div>'
            f'<div class="stage">{body}</div>{cap}<div class="src">{html.escape(src)}</div>'
            f'<div class="note" data-bg>{html.escape(note)}</div></div>')


def css(b):
    f, z, s = b['fonts'], b['zones'], b['safe']
    font = lambda name: (ROOT / 'assets/fonts' / (name.lower().replace(' ', '-') + '.woff2')).as_uri()
    m = ''.join(f'--m{k if k >= 0 else "n" + str(-k)}:{mix(b, k)};' for k in b['mixes'])
    capf = math.ceil(b['roleFloors']['caption'] * H); srcf = max(b['textFloor'], math.ceil(b['roleFloors']['source'] * H))
    return f'''@font-face{{font-family:Head;src:url({font(f["head"])})}} @font-face{{font-family:Data;src:url({font(f["data"])})}}
:root{{--g:{b["th"]["ground"]};--ink:{b["th"]["ink"]};--leak:{b["th"]["leak"]};{m}--shade:{shade(b, 12)}}}
*{{box-sizing:border-box}} body{{margin:0;font-family:Head;color:var(--ink)}}
.f{{width:{W}px;height:{H}px;position:relative;overflow:hidden;background:radial-gradient(ellipse 80% 50% at 50% 45%,transparent,{shade(b, 12)}cc 100%),var(--ground)}}
.g-asanoha{{--ground:url(ground-asanoha.svg) center/cover}} .g-kage{{--ground:url(ground-kage.svg) center/cover}}
.mark{{position:absolute;left:{s["x0"]}px;top:{s["y0"]}px;display:flex;gap:14px;align-items:center;font:600 {b["textFloor"]}px Data;letter-spacing:.12em;color:var(--m75);z-index:6}}
.topic{{position:absolute;left:{s["x0"]}px;top:{z["rail"] + 60}px;font:700 60px Head;letter-spacing:-.02em;z-index:5}}
.ch{{font:500 {b["textFloor"]}px Data;color:var(--m55);letter-spacing:.1em;margin-bottom:8px}}
.stage{{position:absolute;left:0;right:0;top:{z["object"][0] + 110}px;height:{z["object"][1] - z["object"][0] - 110}px;perspective:1200px}}
.cap{{position:absolute;left:{s["x0"]}px;width:{s["x1"] - s["x0"]}px;bottom:{H - z["caption"][1]}px;text-align:center;font:800 {capf}px/1.12 Head;letter-spacing:-.02em;z-index:5}}
.cap .w{{position:relative;color:var(--m35)}} .cap .r,.cap .a{{color:var(--ink)}} .cap .key{{ box-shadow:inset 0 -6px var(--ink)}}
.cap .w i{{position:absolute;left:0;bottom:-4px;height:6px;background:var(--ink)}}
.src{{position:absolute;left:{s["x0"]}px;width:{s["x1"] - s["x0"]}px;top:{z["source"]}px;font:{srcf}px/1.2 Data;color:var(--m55);text-align:center;z-index:5}}
.note{{position:absolute;left:0;bottom:0;font:20px Data;color:transparent}}
.leak{{color:var(--g);background:var(--leak);padding:0 12px;border-radius:6px}}
'''


CHECK = '''<script>
// frame check: text inside the safe box and at least the text floor; at most one leak item. Elements under [data-bg] are background and skipped.
addEventListener('load', () => document.fonts.ready.then(() => {
  const S = %s, floor = %d, leak = getComputedStyle(document.documentElement).getPropertyValue('--leak').trim(), bad = [];
  const rgb = h => 'rgb(' + [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(', ') + ')';
  const L = rgb(leak); let leaks;
  for (const e of document.querySelectorAll('.f *')) {
    if (e.closest('[data-bg]') || e.closest('svg')) continue;
    const st = getComputedStyle(e), r = e.getBoundingClientRect();
    if (st.visibility === 'hidden' || +st.opacity === 0 || r.width === 0 || r.right < 0 || r.left > 1080 || r.bottom < 0 || r.top > 1920) continue;  // off-frame is not shown
    if ([st.color, st.backgroundColor, st.borderTopColor].includes(L)) e.dataset.leak = 1;
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const t = e.textContent.trim().slice(0, 24);
    if (parseFloat(st.fontSize) < floor) bad.push('small ' + st.fontSize + ' "' + t + '"');
    if (r.left < S.x0 - 1 || r.right > S.x1 + 1 || r.top < S.y0 - 1 || r.bottom > S.y1 + 1) bad.push('outside safe box "' + t + '"');
  }
  leaks = [...document.querySelectorAll('[data-leak]')].filter(e => !e.parentElement.closest('[data-leak]')).length;
  if (leaks > 1) bad.push(leaks + ' leak items (max 1)');
  document.title = bad.length ? bad.join(' | ') : 'ok';
}));
</script>'''


def build(b, out, frames, cols=None):
    """writes the theme's grounds, one full-size page per keyframe (<name>.html), and board.html.
    frames: [(name, frame_html, board_label)]; the label (time in the Short, recipe) shows under the still on the board only.
    cols: stills per board row (default up to 8; 3 for a directions board, one row per direction)."""
    frames = [(f[0], f[1], f[2] if len(f) > 2 else '') for f in frames]
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    for g in GROUNDS:
        (out / f'ground-{g.__name__}.svg').write_text(g(b))
    c = css(b); chk = CHECK % (json.dumps(b['safe']), b['textFloor'])
    for name, f, _ in frames:
        (out / f'{name}.html').write_text(f'<!doctype html><meta charset="utf-8"><title>-</title><style>{c}</style>{f}{chk}')
    cols = cols or min(8, len(frames)); rows = -(-len(frames) // cols); sc = .25
    cells = ''.join(f'<div><div class="wrap"><div style="transform:scale({sc});transform-origin:0 0">{f}</div></div><div class="board-lbl"><b>{n}</b> {html.escape(l)}</div></div>' for n, f, l in frames)
    bw, bh = 40 + cols * (W * sc + 20), 40 + rows * (H * sc + 90)
    (out / 'board.html').write_text(f'<!doctype html><meta charset="utf-8"><meta name="size" content="{bw:.0f},{bh:.0f}"><style>{c} body{{background:#04070b;padding:20px}} .grid{{display:grid;grid-template-columns:repeat({cols},{W * sc:.0f}px);gap:20px 20px}} .wrap{{width:{W * sc:.0f}px;height:{H * sc:.0f}px;overflow:hidden;border-radius:6px}} .board-lbl{{font:15px/1.35 Data;color:#9aa7b4;margin-top:6px;height:60px}} .board-lbl b{{color:#dce9ee}}</style><div class="grid">{cells}</div>')
    return out


if __name__ == '__main__':  # self-check: theme roles, the shade direction on light themes, and a frame per ground
    d, l = brand('thecodeshinobi'), brand('thecodeshinobi', 'frost')
    assert mix(d, 0) == d['th']['ground'] and mix(d, 100) == d['th']['ink']
    assert shade(d, 10) < d['th']['ground'] and shade(l, 10) < l['th']['ground'], 'shade must darken on both kinds of theme'
    assert 'g-asanoha' in frame(d, 1, 3, 't', '') and 'g-kage' in frame(d, 2, 3, 't', '')
    assert d['wordmark'] == 'THE CODE SHINOBI'
    assert caption('a b c', 1, 50, key=2).count('class="w r"') == 1
    import tempfile; t = pathlib.Path(tempfile.mkdtemp())
    assert 'repeat(3,' in (build(d, t, [(str(i), '') for i in range(6)], cols=3) / 'board.html').read_text()
    print('ok')
