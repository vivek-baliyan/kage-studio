# cue.py <cues.json> <outdir>: ACE-Step 1.5 turbo, DiT only, on CPU (an 8 GB M1 runs out of GPU memory). Run inside ACE-Step: cd ~/tools/ace-step && uv run python <repo>/engines/sound/cue.py ...
# cues.json: [{"id", "prompt", "bpm", "dur" (s, default 50), "seed" (default 7)}]. Output is MIT (ACE-Step model card); the owner approves a take before it joins assets/music/cues.json.
import json, os, sys, time
sys.path.insert(0, os.path.expanduser("~/tools/ace-step"))
from acestep.handler import AceStepHandler
from acestep.inference import GenerationParams, GenerationConfig, generate_music
root = os.path.expanduser("~/tools/ace-step"); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
h = AceStepHandler()
msg, ok = h.initialize_service(project_root=root, config_path="acestep-v15-turbo", device="cpu", offload_to_cpu=False, use_mlx_dit=False)
assert ok, msg
for c in json.load(open(sys.argv[1])):
    t = time.time()
    p = GenerationParams(task_type="text2music", thinking=False, caption=c["prompt"], lyrics="[Instrumental]",
        instrumental=True, bpm=c.get("bpm"), duration=c.get("dur", 50), inference_steps=8, guidance_scale=1.0, seed=c.get("seed", 7))
    r = generate_music(h, None, params=p, config=GenerationConfig(batch_size=1, audio_format="wav", use_random_seed=False), save_dir=out)
    src = r.audios[0]["path"] if r.success else None
    if src: os.replace(src, os.path.join(out, c["id"] + ".wav"))
    print(c["id"], "ok" if src else r.status_message, f"{time.time()-t:.0f}s", flush=True)
