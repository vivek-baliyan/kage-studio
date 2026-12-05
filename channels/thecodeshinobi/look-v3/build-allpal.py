#!/usr/bin/env python3
"""Every palette ever tried for TheCodeShinobi, re-run on the new composition (2026-12-05). MOCK DATA.

The owner: the Workbench scene and the explainer-kit techniques change what a palette has to do,
so every earlier palette is a candidate again. This renders the same five kit frames
(iso scene, three.js key, ink on evidence, card stack, kinetic number) in each one.

Each Wada plate is reduced to three colours (ground, ink, leak), the owner's rule. Where a plate works
both as a night and as a day plate, both are rendered. The trio per plate is the one that best clears:
ink on ground >= 7 (thin line art), leak on ground >= 3, leak vs ink >= 2 (the leak must not vanish in greyscale).
Hex values from github.com/mattdesl/dictionary-of-colour-combinations (colors.json).

Run: python3 build-allpal.py [key ...]   -> kit/all-<key>-<frame>.jpg and palettes-all-<n>.jpg sheets
"""
import pathlib, re, subprocess, sys

HERE = pathlib.Path(__file__).parent
KIT = HERE / "kit"

# ---- load the kit frames from build-kit.py without rendering its board ----
src = (HERE / "build-kit.py").read_text()
src = src[:src.index("# ---------- the board ----------")]
src = re.sub(r"^(\s*)render\(.*\)\s*$", r"\1pass", src, flags=re.M)
src = src.replace("(KIT / ", "(_SINK / ")
K = {"__file__": str(HERE / "build-kit.py"), "__name__": "kit"}


class _Sink:
    def __truediv__(self, _): return self
    def write_text(self, _): pass


K["_SINK"] = _Sink()
exec(compile(src, "build-kit.py", "exec"), K)
iso, page, contrast, rgb, hexs, mix, lum = (K[k] for k in ("iso", "page", "contrast", "rgb", "hexs", "mix", "lum"))

# ---- every palette: key, name, where it came from, ground, ink, leak ----
P = [
    ("indigo", "Indigo night", "adopted 2026-12-05", "#0f1b2d", "#dce9ee", "#ed6d3d"),
    ("moss", "Moss night", "kit top 3", "#253122", "#bce4e5", "#f15a30"),
    ("seashell", "Seashell day", "kit top 3", "#fdd4bd", "#1e0e3f", "#cc1236"),
    ("comic", "Comic", "palette of 2026-12-01", "#050506", "#fbf8f1", "#e63946"),
    ("sumi-n", "Sumi & Signal night", "look v2", "#12161d", "#d7dde6", "#d93a2b"),
    ("sumi-d", "Sumi & Signal washi", "look v2", "#f3ede1", "#16140f", "#d93a2b"),
    ("268d", "No. 268 night", "template A", "#253122", "#bce4e5", "#bb7125"),
    ("268l", "No. 268 day", "template A", "#bce4e5", "#253122", "#bb7125"),
    ("303d", "No. 303 night", "template B", "#253122", "#fbe6a0", "#f15a30"),
    ("303l", "No. 303 day", "template B", "#fbe6a0", "#253122", "#f15a30"),
    ("340d", "No. 340 night", "template C", "#111314", "#b6bfc1", "#f15a30"),
    ("295d", "No. 295 night", "template D, Blue set", "#1e0e3f", "#fdbf68", "#006eb8"),
    ("295l", "No. 295 day", "template D, Blue set", "#fff200", "#1e0e3f", "#006eb8"),
    ("325d", "No. 325 night", "template E", "#112f2c", "#fbe6a0", "#da525d"),
    ("325l", "No. 325 day", "template E", "#fbe6a0", "#112f2c", "#da525d"),
    ("247d", "No. 247 night", "Mint set", "#1c4286", "#ffdd00", "#00978d"),
    ("247l", "No. 247 day", "Mint set", "#ffdd00", "#1c4286", "#bb7125"),
    ("263l", "No. 263 day", "Mint set", "#b5decc", "#34454c", "#ae5224"),
    ("284d", "No. 284 night", "Mint set", "#004f46", "#ffdd00", "#00b49b"),
    ("284l", "No. 284 day", "Mint set", "#ffdd00", "#004f46", "#e2625e"),
    ("265d", "No. 265 night", "Night set", "#1e0e3f", "#ffdd00", "#d46d7a"),
    ("265l", "No. 265 day", "Night set", "#ffdd00", "#1e0e3f", "#d46d7a"),
    ("276d", "No. 276 night", "Night set", "#111314", "#fdd4bd", "#f37f94"),
    ("298d", "No. 298 night", "Night set", "#111314", "#f8ed43", "#bb7125"),
    ("298l", "No. 298 day", "Night set", "#f8ed43", "#111314", "#bb7125"),
    ("313d", "No. 313 night", "Carmine set", "#111314", "#fff200", "#cc1236"),
    ("313l", "No. 313 day", "Carmine set", "#fff200", "#111314", "#cc1236"),
    ("190d", "No. 190 night (Red earth)", "Red earth", "#111314", "#ebd3a2", "#d96629"),
    ("190l", "No. 190 day", "Red earth", "#ebd3a2", "#111314", "#d96629"),
    ("141d", "No. 141 night", "listed, never rendered", "#12354e", "#afd472", "#f37420"),
    ("166d", "No. 166 night", "listed, never rendered", "#112f2c", "#fbe6a0", "#f48067"),
    ("166l", "No. 166 day", "listed, never rendered", "#f48067", "#112f2c", "#fbe6a0"),
    # new search 2026-12-05: every untried plate, leak warm (red to orange), ink not warm
    ("232d", "No. 232 night", "new search", "#051230", "#eeb480", "#cc1236"),
    ("253d", "No. 253 night", "new search", "#501345", "#f8ed43", "#f68c50"),
    ("336d", "No. 336 night", "new search", "#42533e", "#ffefae", "#f37f94"),
    ("221l", "No. 221 day", "new search", "#b6bfc1", "#111314", "#a62c37"),
    ("271l", "No. 271 day", "new search", "#96d1aa", "#112f2c", "#b71f57"),
    ("232l", "No. 232 day", "new search", "#eeb480", "#051230", "#cc1236"),
    # screen-native search 2026-12-05: owner said the Wada picks look wrong for a coding channel
    ("graphite", "Graphite", "screen colours", "#15171b", "#e4e7eb", "#ff5a36"),
    ("phosphor", "Phosphor", "screen colours", "#0b1210", "#cdeedd", "#ff4f6a"),
    ("inkcyan", "Ink & cyan", "screen colours", "#0b1016", "#a8e6f2", "#ff4757"),
    ("paper", "Paper", "screen colours", "#f3f4f6", "#14171c", "#e0412b"),
    ("blueprint", "Blueprint", "screen colours", "#e6edf5", "#0f2744", "#e2522a"),
    ("frost", "Frost", "screen colours", "#eef1f4", "#1a1e24", "#d92d5b"),
]
# 276 night: the plate's pink is the ink and seashell the leak would sit brighter than the ink, so seashell is the ink here.


def pal(key, name, origin, g, i, a):
    dark = lum(g) < lum(i)
    paper = hexs(mix(rgb(i), [255, 255, 255], .35)) if dark else hexs(mix(rgb(g), [255, 255, 255], .7))
    return dict(key=key, name=name, src=origin, g=g, i=i, a=a, paper=paper, dark=dark)


PALS = [pal(*row) for row in P]
FRAMES = [("iso", K["iso"].F[2], ""), ("3d", K["f1"], ""), ("ink", K["f2"], ""),
          ("cards", K["f3"], K["CARDS_CSS"]), ("number", K["f4"], K["NUM_CSS"])]
CHROME = K["CHROME"]


def shoot(name, gl=False):
    html, png = KIT / f"{name}.html", KIT / f"{name}.png"
    args = [CHROME, "--headless", "--hide-scrollbars", "--window-size=1080,1920", f"--screenshot={png}"]
    args += (["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--virtual-time-budget=6000"] if gl else ["--disable-gpu"])
    subprocess.run(args + [html.as_uri()], check=True, capture_output=True)
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "80", str(png), "--out", str(KIT / f"{name}.jpg")],
                   check=True, capture_output=True)
    png.unlink()


def build(p):
    r, g, b = rgb(p["a"])
    for fid, body, extra in FRAMES:
        head = "__HEAD__" if fid == "3d" else ""
        html = page(body, p, extra=extra, head=head)
        html = html.replace("rgba(237,109,61,", f"rgba({r},{g},{b},")
        if fid == "3d":
            html = html.replace("__HEAD__", K["THREE"].replace("__A__", p["a"]).replace("__I__", p["i"]))
        name = f"all-{p['key']}-{fid}"
        (KIT / f"{name}.html").write_text(html)
        shoot(name, gl=fid == "3d")


# ---- contact sheets: one row per palette, five frames across ----
SHEET_CSS = """
*{margin:0;padding:0;box-sizing:border-box}
body{width:2900px;background:#0b0d10;color:#c9cfd4;font-family:"Helvetica Neue",Helvetica,sans-serif;padding:60px}
h1{font:800 54px "Helvetica Neue";color:#f0f0f0;margin-bottom:10px}
.lede{font:500 26px/1.45 "Helvetica Neue";width:2700px;margin-bottom:50px}
.row{display:flex;gap:24px;align-items:flex-start;margin-bottom:44px;padding-bottom:44px;border-bottom:1px solid #222a33}
.meta{width:620px;flex:none}
.meta h2{font:800 40px "Helvetica Neue";color:#f0f0f0}
.meta .k{font:600 22px Menlo,monospace;color:#8b949c;margin:6px 0 20px}
.sw{display:flex;gap:14px;margin-bottom:10px;align-items:center;font:600 22px Menlo,monospace}
.sw i{width:70px;height:46px;border:2px solid #333b44}
.cr{font:500 21px/1.5 Menlo,monospace;color:#8b949c;margin-top:14px}
.cr b{color:#f0f0f0}.cr .lo{color:#ff8a7a}
img{width:396px;height:704px;display:block;flex:none}
"""


def meta(p):
    ci, ca, cx = contrast(p["g"], p["i"]), contrast(p["g"], p["a"]), contrast(p["i"], p["a"])
    f = lambda v, lo: f'<b class="{"lo" if v < lo else ""}">{v:.1f}</b>'
    sw = "".join(f'<div class="sw"><i style="background:{h}"></i>{lab} {h}</div>'
                 for lab, h in (("GROUND", p["g"]), ("INK   ", p["i"]), ("LEAK  ", p["a"])))
    return (f'<div class="meta"><h2>{p["name"]}</h2><div class="k">{p["key"]} · {p["src"]}</div>{sw}'
            f'<div class="cr">ink on ground {f(ci, 7)}<br>leak on ground {f(ca, 3)}<br>leak vs ink {f(cx, 2)}</div></div>')


def sheets(per=8, pals=None, stem="palettes-all", title="Every palette on the new composition"):
    pals, out = pals or PALS, []
    for n in range(0, len(pals), per):
        chunk, k = pals[n:n + per], n // per + 1
        rows = "".join(f'<div class="row">{meta(p)}' + "".join(f'<img src="kit/all-{p["key"]}-{fid}.jpg">' for fid, *_ in FRAMES)
                       + "</div>" for p in chunk)
        h = 60 + 180 + len(chunk) * 792 + 40
        html = (f'<!doctype html><!-- Generated by build-allpal.py. MOCK DATA. --><html><head><meta charset="utf-8">'
                f'<style>{SHEET_CSS}</style></head><body><h1>{title} · sheet {k}</h1>'
                f'<div class="lede">Same five kit frames in each: Workbench scene, three.js key, ink on evidence, card stack, kinetic number. '
                f'Red numbers miss the bar (ink 7, leak 3, leak vs ink 2). MOCK DATA.</div>{rows}</body></html>')
        name = f"{stem}-{k}"
        (HERE / f"{name}.html").write_text(html)
        png = HERE / f"{name}.png"
        subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", f"--window-size=2900,{h}",
                        f"--screenshot={png}", (HERE / f"{name}.html").as_uri()], check=True, capture_output=True)
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "80", str(png), "--out",
                        str(HERE / f"{name}.jpg")], check=True, capture_output=True)
        png.unlink()
        out.append(name)
    return out


if __name__ == "__main__":
    if sys.argv[1:2] == ["--top"]:  # board of chosen palettes, frames already rendered: --top indigo 313d seashell
        keys = sys.argv[2:]
        print(sheets(pals=[next(p for p in PALS if p["key"] == k) for k in keys], stem="palettes-top",
                     title="Top picks on the new composition"))
        sys.exit()
    want = set(sys.argv[1:])
    for p in PALS:
        if not want or p["key"] in want:
            build(p)
            print("rendered", p["key"], flush=True)
    if not want:
        print("sheets:", sheets())
