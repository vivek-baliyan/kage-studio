"""Sound engine: draft | make | mix | check a Short's sound plan. Spec: docs/superpowers/specs/2026-12-09-sound-engine-design.md

Run with Earshot's python (numpy, soundfile, librosa); earshot, node and ffmpeg on the PATH:
  PY=~/.local/share/uv/tools/earshot/bin/python
  $PY engines/sound/sound.py draft shorts/<channel>/<slug>   # events + channel palette -> sound.json, sound.md
  $PY engines/sound/sound.py make  shorts/<channel>/<slug>   # Earshot takes -> out/sound/, credits
  $PY engines/sound/sound.py mix   shorts/<channel>/<slug>   # -> out/mix.wav (music + effects, no voice), out/CREDITS
  $PY engines/sound/sound.py check shorts/<channel>/<slug>
  $PY engines/sound/sound.py                                  # self-test
Every number comes from channels/<id>/sound.json (the palette); a key in the video's sound.json overrides it.
"""
import glob, json, os, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SR = 48000


def merged(palette, plan):  # per-video overrides: plan["levels"], plan["arc"], plan["gap"], ... win over the palette
    cfg = json.loads(json.dumps(palette))
    for k, v in plan.items():
        if k == "rules": cfg[k] = v + cfg[k]  # the video's own rules come first
        elif isinstance(v, dict) and isinstance(cfg.get(k), dict): cfg[k].update(v)
        elif k in cfg: cfg[k] = v
    return cfg


def punch(events):
    p = [e for e in events if e["punch"]]
    return p[0]["start"] if p else None


def used_seeds(d, n):  # (sound, seed) of the last n other videos of this channel
    others = sorted((f for f in glob.glob(str(d.parent / "*/sound.json")) if Path(f).parent != d), key=os.path.getmtime, reverse=True)[:n]
    return {(r["sound"], r["seed"]) for f in others for r in json.load(open(f)).get("sfx", [])}


def draft(events, cfg, used):
    """Pick the events that get a sound (palette rules, by priority, one per gap), place them, give fresh seeds."""
    P, sil = punch(events), cfg["arc"]["silence"]
    cands = []
    for e in events:
        if e["punch"]: continue
        r = next(r for r in cfg["rules"] if all(re.search(r.get(k, ""), e[k], re.I) for k in ("on", "change", "what")))
        if not r["sound"]: continue
        al = r.get("align", "end")
        t = {"end": e["end"], "start": e["start"], "mid": (e["start"] + e["end"]) / 2}[al]
        if P is not None and P - sil <= t < P: continue
        row = {"t": round(t, 3), "shot": e["shot"], "on": e["on"], "sound": r["sound"], "align": "start" if al == "start" else "peak",
               "lu": r.get("lu", cfg["levels"]["sfx_lu"]), "why": f'{e["change"]}: {e["what"][:60]}'}
        if "trim" in r: row["trim"] = r["trim"]
        elif al == "start": row["trim"] = round(max(0.3, e["end"] - e["start"] + 0.1), 2)
        cands.append((r.get("pri", 1), row))
    keep = []
    for _, row in sorted(cands, key=lambda c: (-c[0], c[1]["t"])):
        if all(abs(row["t"] - k["t"]) >= cfg["gap"] for k in keep) and (P is None or abs(row["t"] - P) >= cfg["gap"]): keep.append(row)
    if P is not None:
        pe = next(e for e in events if e["punch"])
        keep.append({"t": P, "shot": pe["shot"], "on": pe["on"], "sound": cfg["hit"]["sound"], "align": "peak", "lu": cfg["levels"]["hit_lu"], "hit": True, "why": "the punch"})
    keep.sort(key=lambda r: r["t"])
    taken = set(used)
    for r in keep:
        r["seed"] = next(s for s in range(1, 999) if (r["sound"], s) not in taken)
        taken.add((r["sound"], r["seed"]))
    return keep


def check(plan, events, cfg, used, cues):
    """Every broken rule, as text. Empty = pass."""
    f, sfx, P, sil = [], sorted(plan.get("sfx", []), key=lambda r: r["t"]), punch(events), cfg["arc"]["silence"]
    steps = {(e["shot"], e["on"]) for e in events}
    for r in sfx:
        if (r["shot"], r["on"]) not in steps: f.append(f't={r["t"]}: shot {r["shot"]} has no step on "{r["on"]}"')
        if "file" in r and not r.get("credit"): f.append(f't={r["t"]}: {r["sound"]} has no source/licence')
        if (r["sound"], r["seed"]) in used: f.append(f't={r["t"]}: {r["sound"]} seed {r["seed"]} was used by a recent video')
        if P is not None and P - sil <= r["t"] < P - 0.05: f.append(f't={r["t"]}: {r["sound"]} is inside the silence before the punch')
    solid = [r for r in sfx if not r.get("texture")]
    for a, b in zip(solid, solid[1:]):
        if b["t"] - a["t"] < cfg["gap"]: f.append(f't={a["t"]}..{b["t"]}: two sounds closer than {cfg["gap"]} s')
    hits = [r for r in sfx if r.get("hit")]
    if P is not None and (len(hits) != 1 or abs(hits[0]["t"] - P) > 0.1): f.append(f"need exactly one hit on the punch ({P} s), found {[h['t'] for h in hits]}")
    cue = next((c for c in cues if c["id"] == plan.get("cue")), None)
    if plan.get("cue") and not (cue and cue.get("approved")): f.append(f'cue {plan.get("cue")} is not approved in assets/music/cues.json')
    return f


# ---- I/O -------------------------------------------------------------------------------------------------
def load(d):
    palette = json.load(open(ROOT / "channels" / d.parent.name / "sound.json"))
    plan = json.load(open(d / "sound.json")) if (d / "sound.json").exists() else {}
    ev = json.loads(subprocess.run(["node", str(ROOT / "engines/sound/events.mjs"), str(d)], capture_output=True, text=True, check=True).stdout)
    return palette, plan, ev, merged(palette, plan), used_seeds(d, palette["seed_memory"]), json.load(open(ROOT / "assets/music/cues.json"))


def write_md(d, plan, ev):
    rows = "\n".join(f'| {r["t"]:.2f} | {r["shot"]} | {r["on"]} | {r["sound"]} #{r["seed"]}{" (hit)" if r.get("hit") else ""} | {r["lu"]} | {r["why"]} |' for r in plan["sfx"])
    (d / "sound.md").write_text(f"""# Sound plan{' (DRAFT: estimated word times, no voice)' if ev['draft'] else ''}

Music: `{plan.get('cue')}`, arc from the channel palette{', overrides: ' + json.dumps({k: plan[k] for k in plan if k not in ('cue', 'sfx', 'cue_from')}) if set(plan) - {'cue', 'sfx', 'cue_from'} else ''}. Punch at {punch(ev['events'])} s.

| t (s) | shot | word | sound | LU vs voice | why |
|---|---|---|---|---|---|
{rows}

Status: AWAITING APPROVAL
""")


def credit(sound, n):
    if n is None: return f"{sound}: synthesised by Earshot (code, no recording), CC0 1.0"
    pat = f"- `{sound}` ({n}):"
    import earshot
    for c in glob.glob(str(Path(earshot.__file__).parent / "data/*/CREDITS.md")):
        for line in open(c):
            if line.startswith(pat): return f"{sound}: " + line[len(pat):].strip()
    return None


def lufs(path):  # integrated LUFS and true peak, by ffmpeg ebur128
    e = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true:dualmono=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1])


def mix(d, plan, ev, cfg, cues):
    import numpy as np, soundfile as sf, librosa
    ld = lambda f: librosa.load(str(f), sr=SR, mono=True)[0]
    voice = next(iter(glob.glob(str(d / "out/voice.*"))), None)
    V = lufs(voice)[0] if voice else cfg["levels"]["voice_lufs"]
    rms = lambda y: 10 * np.log10(np.mean(y * y) + 1e-12) - 0.691
    out = np.zeros(int(ev["dur"] * SR))
    P, a = punch(ev["events"]), cfg["arc"]
    if plan.get("cue") and a["bed"] is not False:
        cue = next(c for c in cues if c["id"] == plan["cue"])
        y = ld(ROOT / cue["file"])
        # the return lands on a bar: source time at P is the first bar >= P (or plan["cue_from"] + P)
        off = plan.get("cue_from", next((b for b in cue["bars"] if b >= (P or 0)), cue["bars"][0]) - (P or 0))
        seg = y[int(off * SR):int(off * SR) + len(out)]
        seg = np.pad(seg, (0, len(out) - len(seg))) * 10 ** ((V + cfg["levels"]["bed_lu"] - rms(seg[:len(out)])) / 20)
        env = np.ones(len(out))
        fi = int(a["fade_in"] * SR); env[:fi] = np.linspace(0, 1, fi)
        if P is not None and a["silence"] > 0:
            s0, p, f = int((P - a["silence"]) * SR), int(P * SR), int(0.08 * SR)
            env[s0 - f:s0] *= np.linspace(1, 0, f); env[s0:p] = 0
            env[p:] *= 10 ** (cfg["levels"]["back_db"] / 20)
        fo = int(a["fade_out"] * SR); env[-fo:] *= np.linspace(1, 0, fo)
        out += seg * env
    for r in plan["sfx"]:
        y = ld(r["file"])
        if "trim" in r:
            y = y[:int(r["trim"] * SR)].copy(); f = min(len(y), int(0.05 * SR)); y[-f:] *= np.linspace(1, 0, f)
        w = int(0.4 * SR); mmax = 10 * np.log10(np.convolve(y * y, np.ones(w) / w, "same").max() + 1e-12) - 0.691
        y = y * 10 ** ((V + r["lu"] - mmax) / 20)
        k = max(0, int(r["t"] * SR) - (0 if r["align"] == "start" else int(np.argmax(np.abs(y)))))
        n = min(len(y), len(out) - k); out[k:k + n] += y[:n]
    pk, lim = np.abs(out).max(), 10 ** ((cfg["levels"]["true_peak"] - 0.5) / 20)  # 0.5 dB for inter-sample peaks
    if pk > lim: out *= lim / pk
    if voice:  # the render plays voice + mix together: dip the mix (10 ms blocks, smoothed) wherever their sum would pass the limit
        v = ld(voice); v = np.pad(v, (0, max(0, len(out) - len(v))))[:len(out)]
        B = int(0.01 * SR); nb = -(-len(out) // B); g = np.ones(nb)
        lim2 = lim * 10 ** (-0.5 / 20)  # sample peaks of the sum: another 0.5 dB, since summing makes inter-sample overs (tested 2026-12-15)
        over = np.abs(v + out) > lim2
        for i in np.unique(np.nonzero(over)[0] // B):
            sl = slice(i * B, (i + 1) * B); o = over[sl]
            g[i] = np.clip(((lim2 - np.abs(v[sl][o])) / (np.abs(out[sl][o]) + 1e-9)).min(), 0, 1)
        g = np.minimum.reduce([g, np.roll(g, 1), np.roll(g, -1)])  # reach one block either side so the ramp never lets a peak through
        out *= np.interp(np.arange(len(out)), np.arange(nb) * B + B / 2, g)
    sf.write(d / "out/mix.wav", out, SR)
    lines = sorted({r["credit"] for r in plan["sfx"]})
    if plan.get("cue"):
        c = next(c for c in cues if c["id"] == plan["cue"])
        lines.insert(0, f'Music: {c["id"]}: {c.get("source", "")}{", " + c["license"] if c.get("license") else ""}')
    (d / "out/CREDITS").write_text("Sound effects made with Earshot from these CC0 recordings, and music:\n" + "\n".join(lines) + "\n")
    if voice:
        v = ld(voice); v = np.pad(v, (0, max(0, len(out) - len(v))))[:len(out)]
        sf.write(d / "out/sound/preview.wav", v + out, SR)
    return voice


def main(cmd, d):
    d = Path(d).resolve()
    palette, plan, ev, cfg, used, cues = load(d)
    if cmd == "draft":
        plan = {"cue": next((c["id"] for c in cues if c.get("approved") and c["mood"] in cfg["moods"]), None), **{k: v for k, v in plan.items() if k != "sfx"}}
        plan["sfx"] = draft(ev["events"], cfg, used)
    elif cmd == "make":
        (d / "out/sound").mkdir(parents=True, exist_ok=True)
        for i, r in enumerate(plan["sfx"]):
            f = d / "out/sound" / f'{i:02d}-{r["sound"].replace("/", "-")}-{r["seed"]}.wav'
            j = json.loads(subprocess.run(["earshot", "make", "--sound", r["sound"], "--seed", str(r["seed"]), "-o", str(f), "--json"], capture_output=True, text=True, check=True).stdout)
            r["file"], r["credit"] = str(f.relative_to(d)), credit(r["sound"], (j["takes"][0].get("member") or {}).get("n"))
    elif cmd == "mix":
        for r in plan["sfx"]: r["file"] = str(d / r["file"])
        voice = mix(d, plan, ev, cfg, cues)
        for r in plan["sfx"]: r["file"] = str(Path(r["file"]).relative_to(d))
        print("out/mix.wav" + ("" if voice else " (DRAFT: no voice; levels set against a voice at %s LUFS)" % cfg["levels"]["voice_lufs"]))
    fails = check(plan, ev["events"], cfg, used, cues)
    if cmd == "check" and (d / "out/sound/preview.wav").exists():
        i, tp = lufs(d / "out/sound/preview.wav")
        if abs(i - cfg["levels"]["master_lufs"]) > 1 or tp > cfg["levels"]["true_peak"]: fails.append(f"voice + mix: {i} LUFS, true peak {tp} dBTP")
    if cmd in ("draft", "make"):
        json.dump(plan, open(d / "sound.json", "w"), indent=1); write_md(d, plan, ev)
    print("\n".join("FAIL " + x for x in fails) or f"{cmd}: ok, {len(plan.get('sfx', []))} sounds")
    sys.exit(1 if fails and cmd == "check" else 0)


def selftest():
    E = lambda shot, on, ch, what, s, p=False: {"shot": shot, "on": on, "change": ch, "what": what, "start": s, "end": s + 0.4, "punch": p}
    ev = [E(1, "crack", "arrives", "a crack card", 1.6), E(1, "AI", "view moves", "sweep", 0.4), E(2, "x", "arrives", "a card", 5.0),
          E(2, "y", "list or grid fills", "dots", 6.0), E(3, "z", "arrives", "card", 9.2), E(4, "moved", "state flips", "punch", 12.0, True)]
    cfg = {"levels": {"sfx_lu": -9, "hit_lu": -6}, "arc": {"silence": 3.0}, "gap": 2.5, "hit": {"sound": "boom/heavy"},
           "rules": [{"what": "crack", "sound": "ice/crack", "pri": 3}, {"change": "view moves", "sound": "whoosh/airy", "pri": 2, "align": "mid"},
                     {"change": "arrives", "sound": "book/place"}, {"change": "", "sound": None}]}
    cues = [{"id": "ok", "approved": True}, {"id": "no", "approved": False}]
    used = {("book/place", 1)}
    sfx = draft(ev, cfg, used)
    assert [(r["sound"], r["t"]) for r in sfx] == [("ice/crack", 2.0), ("book/place", 5.4), ("boom/heavy", 12.0)], sfx
    assert sfx[1]["seed"] == 2 and sfx[2].get("hit"), sfx
    plan = {"cue": "ok", "sfx": sfx}
    assert check(plan, ev, cfg, used, cues) == []
    bad = lambda **kw: check({**plan, **kw}, ev, cfg, used, cues)
    one = lambda **r: [dict(sfx[0], **r)] + sfx[1:]
    assert bad(cue="no"), "unapproved cue"
    assert bad(sfx=one(on="nope")), "word not in shot"
    assert bad(sfx=one(seed=1, sound="book/place")), "recent seed"
    assert bad(sfx=one(t=10.0)), "inside the silence"
    assert bad(sfx=one(t=4.0)), "too close"
    assert not check({**plan, "sfx": one(t=4.0, texture=True)}, ev, cfg, used, cues), "texture is exempt from the gap"
    assert bad(sfx=sfx[:2]), "no hit"
    assert bad(sfx=one(file="x.wav")), "no credit"
    assert merged({"levels": {"a": 1, "b": 2}, "gap": 2.5, "rules": [2]}, {"levels": {"b": 3}, "gap": 1, "rules": [1]}) == {"levels": {"a": 1, "b": 3}, "gap": 1, "rules": [1, 2]}
    assert credit("book/place", 1).startswith("book/place: ") and "CC0" in credit("pro_sub_drop/low", None)
    print("self-test: ok")


if __name__ == "__main__":
    selftest() if len(sys.argv) < 3 else main(sys.argv[1], sys.argv[2])
