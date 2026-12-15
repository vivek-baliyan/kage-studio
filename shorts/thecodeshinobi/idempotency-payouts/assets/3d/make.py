#!/usr/bin/env python3
"""Builds world.html from world.tpl.html: inlines the fonts, the two kit grounds and the word timings,
so the page draws everything into one canvas (capture.mjs reads only the canvas).
Then: node engines/render/3d/capture.mjs <this dir>/world.html out/3d/world.mp4 60.3"""
import base64, json, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[4]
sys.path.insert(0, str(ROOT / 'engines/shots'))
from kit import brand, asanoha, kage, mix

b = brand('thecodeshinobi')
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
fonts = ''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{b64(ROOT / 'assets/fonts' / f)})}}"
                for n, f in (('Head', 'inter.woff2'), ('Data', 'jetbrains-mono.woff2')))
svg = lambda s: 'data:image/svg+xml;base64,' + base64.b64encode(s.encode()).decode()
t = json.loads((HERE.parents[1] / 'timings.json').read_text())
lines = [[[w['w'], w['s'], w['e']] for w in l['words']] for l in t['lines']]
mixes = {k: mix(b, k) for k in (-12, 5, 8, 10, 15, 22, 35, 55, 75)}
out = (HERE / 'world.tpl.html').read_text()
for k, v in {'/*FONTS*/': fonts, '"__GROUNDS__"': json.dumps([svg(asanoha(b)), svg(kage(b))]),
             '"__LINES__"': json.dumps(lines), '"__MIX__"': json.dumps(mixes)}.items():
    assert k in out, k
    out = out.replace(k, v)
(HERE / 'world.html').write_text(out)
print(HERE / 'world.html')
