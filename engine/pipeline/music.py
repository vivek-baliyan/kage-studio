"""Generate instrumental music cues with ACE-Step 1.5 (MIT) into assets/music/<mood>/.

Run: uv run --project engine/tools/ACE-Step-1.5 python engine/pipeline/music.py --mood story-calm --takes 3 [--duration 30]
On a 16 GB Mac keep --duration at 30 and run nothing else GPU-heavy meanwhile (60–90 s takes ran out of MPS memory).
Each take is appended to assets/music/cues.json with approved=false; then run engine/pipeline/beats.py <id> for its beat grid. The owner listens and approves with:
     node engine/src/cli.mjs approve-cue <id>
"""
import argparse, json, os, shutil, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ACE = ROOT / "engine" / "tools" / "ACE-Step-1.5"
LIB = ROOT / "assets" / "music"


def next_ids(cues, mood, n):
    used = {c["id"] for c in cues}
    out, k = [], 1
    while len(out) < n:
        cid = f"{mood}-{k}"
        if cid not in used:
            out.append(cid)
        k += 1
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mood", required=True)
    ap.add_argument("--takes", type=int, default=3)
    ap.add_argument("--duration", type=float, default=30)   # 16 GB Macs run out of GPU memory above ~30 s; the mix loops cues
    a = ap.parse_args()
    moods = json.loads((LIB / "moods.json").read_text())
    if a.mood not in moods:
        sys.exit(f"unknown mood '{a.mood}' (known: {', '.join(moods)}) — add a caption to assets/music/moods.json")
    if not ACE.exists():
        sys.exit(f"ACE-Step not found at {ACE} — git clone https://github.com/ace-step/ACE-Step-1.5 tools/ACE-Step-1.5 && (cd tools/ACE-Step-1.5 && uv sync --python 3.12)")
    os.environ.setdefault("ACESTEP_LM_BACKEND", "mlx"); os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    sys.path.insert(0, str(ACE))
    from acestep.handler import AceStepHandler
    from acestep.llm_inference import LLMHandler
    from acestep.inference import GenerationParams, GenerationConfig, generate_music
    from acestep.model_downloader import ensure_lm_model

    dit = AceStepHandler(); dit.initialize_service(project_root=str(ACE), config_path="acestep-v15-turbo", device="mps")
    ckpt = str(ACE / "checkpoints"); ensure_lm_model(model_name="acestep-5Hz-lm-0.6B", checkpoints_dir=ckpt)
    llm = LLMHandler(); llm.initialize(checkpoint_dir=ckpt, lm_model_path="acestep-5Hz-lm-0.6B", backend="mlx", device="mps")

    cues_f = LIB / "cues.json"; cues = json.loads(cues_f.read_text())
    out_dir = LIB / a.mood; out_dir.mkdir(parents=True, exist_ok=True)
    for cid in next_ids(cues, a.mood, a.takes):
        t0 = time.time(); tmp = out_dir / f"_tmp_{cid}"
        p = GenerationParams(caption=moods[a.mood], lyrics="[Instrumental]", instrumental=True, bpm=112, duration=a.duration, inference_steps=8)
        r = generate_music(dit, llm, p, GenerationConfig(batch_size=1, audio_format="wav"), save_dir=str(tmp))
        if not r.success:
            sys.exit(f"{cid}: generation failed: {r.error}")
        dest = out_dir / f"{cid}.wav"; shutil.move(r.audios[0]["path"], dest); shutil.rmtree(tmp, ignore_errors=True)
        cues = json.loads(cues_f.read_text())          # re-read: approvals may have been saved meanwhile
        cues.append({"id": cid, "mood": a.mood, "file": str(dest.relative_to(ROOT)), "approved": False,
                     "source": "ACE-Step 1.5 turbo (MIT), generated locally", "caption": moods[a.mood]})
        cues_f.write_text(json.dumps(cues, ensure_ascii=False, indent=1))
        print(f"{cid}: {dest.relative_to(ROOT)} ({time.time() - t0:.0f}s)")


if __name__ == "__main__":
    main()
