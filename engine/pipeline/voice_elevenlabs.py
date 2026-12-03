"""Narration with ElevenLabs, one phrase at a time, with real word timings from the API's character alignment.

Same inputs and outputs as voice.py: reads <video>/lines.json (+ scenes.json for `intro`),
writes <video>/out/voice.wav (24 kHz mono) and <video>/timings.json: [{text, line, start, end}] in absolute video seconds.

The voice profile comes from assets/voices/voices.json (named by `"voice"` in scenes.json).
ELEVENLABS_API_KEY and the profile's voice-id variable are read from the environment, then from
the repo-root .env (not committed).

Run: uv run --python 3.12 --with numpy --with soundfile --with certifi python engine/pipeline/voice_elevenlabs.py <slug> <profile>
"""
import base64, json, math, os, ssl, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

from voice import GAP_COMMA, GAP_LINE, GAP_SECTION, SR, apply_lexicon, phrases, spread_words

from paths import ROOT, ASSETS, video_dir, out_dir
API = "https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=pcm_24000"
SETTINGS = "https://api.elevenlabs.io/v1/voices/{vid}/settings"


def load_env(names):
    """Fill missing names from the repo-root .env. Values already in the environment win."""
    found = {n: os.environ[n] for n in names if os.environ.get(n)}
    for f in (ROOT / ".env",):
        if not f.exists():
            continue
        for line in f.read_text().splitlines():
            k, sep, v = line.partition("=")
            k, v = k.strip(), v.strip().strip('"').strip("'")
            if sep and k in names and k not in found and v:
                found[k] = v
    missing = [n for n in names if n not in found]
    if missing:
        sys.exit(f"missing {', '.join(missing)}: set it in the environment or the repo-root .env")
    return found


def word_times(text, chars, starts, ends):
    """Word spans from ElevenLabs character alignment. Returns None if it doesn't line up with text.split()."""
    if "".join(chars) != text:
        return None
    out, cur = [], None
    for c, s, e in zip(chars, starts, ends):
        if c.isspace():
            if cur:
                out.append(cur); cur = None
        elif cur is None:
            cur = [s, e]
        else:
            cur[1] = e
    if cur:
        out.append(cur)
    return out if len(out) == len(text.split()) else None


def untag(chars, starts, ends, text):
    """Drop a leading delivery tag ("[chant] ") from the alignment, keeping only the characters of `text`."""
    n = len(text)
    if len(chars) >= n and "".join(chars[-n:]) == text:
        return chars[-n:], starts[-n:], ends[-n:]
    return chars, starts, ends


def beat_gap(t, dur, beat, min_gap):
    """Silence after a verse line so the next one starts on a beat. `t` is the line's start inside its verse block."""
    end = t + dur
    return math.ceil((end + min_gap) / beat - 1e-9) * beat - end


def atempo(audio, tempo):
    """Speed up or slow down float32 mono audio without changing pitch."""
    import numpy as np
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", f"atempo={tempo}", "-f", "f32le", "-"], input=audio.tobytes(), capture_output=True)
    if r.returncode != 0:
        sys.exit(f"atempo failed: {r.stderr.decode()[:300]}")
    return np.frombuffer(r.stdout, dtype="<f4")


def _ctx():
    try:
        import certifi  # python.org builds ship without CA certs
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


def voice_settings(vid, key, overrides):
    """The voice's saved settings with `overrides` (e.g. speed) on top, so a partial override never resets the rest."""
    if not overrides:
        return None
    req = urllib.request.Request(SETTINGS.format(vid=vid), headers={"xi-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=60, context=_ctx()) as r:
            base = json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs {e.code} reading voice settings: {e.read().decode()[:300]}")
    return {**base, **overrides}


def synth(text, vid, key, model, prev_text, next_text, settings=None):
    body = {"text": text, "model_id": model, "previous_text": prev_text or None, "next_text": next_text or None}
    if settings:
        body["voice_settings"] = settings
    req = urllib.request.Request(API.format(vid=vid), data=json.dumps(body).encode(),
                                 headers={"xi-api-key": key, "Content-Type": "application/json"})
    ctx = _ctx()
    try:
        with urllib.request.urlopen(req, timeout=120, context=ctx) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs {e.code}: {e.read().decode()[:300]}")


def main(slug, profile_name):
    import numpy as np
    import soundfile as sf

    profile = json.loads((ASSETS / "voices" / "voices.json").read_text())[profile_name]
    # optional second voice for the "story" (verse) sections: its own voice id, model, delivery tag and beat
    story = profile.get("story")
    env = load_env(["ELEVENLABS_API_KEY", profile["voice_id_env"]] + ([story["voice_id_env"]] if story else []))
    key, vid = env["ELEVENLABS_API_KEY"], env[profile["voice_id_env"]]
    vdir = video_dir(slug)
    lines = json.loads((vdir / "lines.json").read_text())
    scenes = json.loads((vdir / "scenes.json").read_text()) if (vdir / "scenes.json").exists() else {}
    intro = scenes.get("intro", 2.6)
    # optional per-video pacing: {"speed": 1.15, "gaps": [comma, line, section]} in scenes.json "voiceSettings"
    vs = scenes.get("voiceSettings", {})
    gap_comma, gap_line, gap_section = vs.get("gaps", [GAP_COMMA, GAP_LINE, GAP_SECTION])
    settings = voice_settings(vid, key, {"speed": vs["speed"]} if "speed" in vs else None)
    lexf = ASSETS / "voices" / profile.get("lexicon", "lexicon-en.json")
    lex = json.loads(lexf.read_text()) if lexf.exists() else {}

    # a verse line is spoken whole, so its rhythm isn't broken at commas
    is_verse = lambda ln: bool(story) and ln["section"] == "story"
    flat = [(k, j, ph) for k, ln in enumerate(lines)
            for j, ph in enumerate([ln["text"]] if is_verse(ln) else phrases(ln["text"]))]
    block = 0.0  # time since the current verse block began
    out, words, t, approx = [], [], 0.0, 0
    for n, (k, j, ph) in enumerate(flat):
        ln = lines[k]
        spoken = apply_lexicon(ph, lex)
        prev_t = apply_lexicon(flat[n - 1][2], lex) if n else ""
        next_t = apply_lexicon(flat[n + 1][2], lex) if n + 1 < len(flat) else ""
        verse = is_verse(ln)
        if verse:
            tag = story.get("tag", "")
            said = f"{tag} {spoken}".strip()  # eleven_v3 takes no previous/next text
            r = synth(said, env[story["voice_id_env"]], key, story.get("model", "eleven_v3"), "", "")
        else:
            r = synth(spoken, vid, key, profile.get("model", "eleven_multilingual_v2"), prev_t, next_t, settings)
        a = np.frombuffer(base64.b64decode(r["audio_base64"]), dtype="<i2").astype(np.float32) / 32768
        loud = np.where(np.abs(a) > 0.01)[0]
        lo, hi = (max(0, loud[0] - 240), loud[-1] + 480) if len(loud) else (0, len(a))
        a = a[lo:hi]
        dur, off = len(a) / SR, lo / SR
        al = r.get("alignment") or {}
        ch, st, en = (al.get(n, []) for n in ("characters", "character_start_times_seconds", "character_end_times_seconds"))
        tempo = story.get("tempo", 1.0) if verse else 1.0
        if verse:
            ch, st, en = untag(ch, st, en, spoken)
        # alignment is for the spoken text; only use it when the lexicon left the text unchanged
        spans = word_times(spoken, ch, st, en) if spoken == ph else None
        if tempo != 1.0:
            a = atempo(a, tempo)
            dur = len(a) / SR
        if spans:
            for w, (s, e) in zip(ph.split(), spans):
                s, e = min(max(0.0, (s - off) / tempo), dur), min(max(0.0, (e - off) / tempo), dur)
                words.append({"text": w, "start": round(intro + t + s, 3), "end": round(intro + t + e, 3), "line": ln["i"]})
        else:
            approx += 1
            words += [{**w, "line": ln["i"]} for w in spread_words(ph, intro + t, dur)]
        out.append(a); t += dur
        last_of_line = n + 1 == len(flat) or flat[n + 1][0] != k
        nxt = lines[k + 1]["section"] if k + 1 < len(lines) else None
        gap = gap_comma if not last_of_line else (gap_section if nxt and nxt != ln["section"] else gap_line)
        if verse and story.get("bpm") and nxt == "story":
            gap = beat_gap(block, dur, 60 / story["bpm"], story.get("minGap", 0.15))
        block = block + dur + gap if verse and nxt == "story" else 0.0
        out.append(np.zeros(int(round(gap * SR)), dtype=np.float32)); t += gap
        print(f"  phrase {n + 1}/{len(flat)}")

    expected = sum(len(l["text"].split()) for l in lines)
    if len(words) != expected:
        sys.exit(f"word count mismatch: {len(words)} timed vs {expected} written")
    audio = np.concatenate(out)
    sf.write(out_dir(vdir) / "voice.wav", audio / max(1e-6, float(np.abs(audio).max())) * 0.9, SR)
    (vdir / "timings.json").write_text(json.dumps(words, ensure_ascii=False))
    note = f", {approx} phrase(s) with estimated word timings" if approx else ""
    print(f"voice.wav {len(audio) / SR:.2f}s ({profile.get('voice_name', profile_name)}), {len(words)} words{note}, "
          f"narration ends at {intro + len(audio) / SR:.2f}s")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("usage: voice_elevenlabs.py <slug> <profile>")
    main(sys.argv[1], sys.argv[2])
