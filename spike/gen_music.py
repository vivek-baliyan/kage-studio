# THROWAWAY SPIKE: generate Rajasthani folk instrumental takes with ACE-Step 1.5 (MIT).
# run: uv run --project ../tools/ACE-Step-1.5 python gen_music.py
import os, sys, time
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "tools", "ACE-Step-1.5"))
os.environ.setdefault("ACESTEP_LM_BACKEND", "mlx"); os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
sys.path.insert(0, ROOT)
from acestep.handler import AceStepHandler
from acestep.llm_inference import LLMHandler
from acestep.inference import GenerationParams, GenerationConfig, generate_music
from acestep.model_downloader import ensure_lm_model

PROMPTS = {
  "manganiyar": "Rajasthani folk instrumental, Manganiyar style, dholak drum in keherwa rhythm, khartal wooden clappers, kamaicha bowed strings, algoza double flute, desert folk, festive, live acoustic recording, no vocals",
  "puppetshow": "Indian folk puppet show music from Rajasthan, playful storytelling, dholak and khartal rhythm, sarangi melody, harmonium drone, morchang jaw harp, acoustic village performance, no vocals",
  "dramatic":   "Traditional Rajasthani instrumental, dramatic storytelling, tanpura drone and sarangi alaap opening, then dholak and khartal groove, devotional, acoustic, no vocals",
}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "music_takes"); os.makedirs(OUT, exist_ok=True)

dit = AceStepHandler()
print(dit.initialize_service(project_root=ROOT, config_path="acestep-v15-turbo", device="mps"))
ckpt = os.path.join(ROOT, "checkpoints")
print(ensure_lm_model(model_name="acestep-5Hz-lm-0.6B", checkpoints_dir=ckpt))
llm = LLMHandler()
print(llm.initialize(checkpoint_dir=ckpt, lm_model_path="acestep-5Hz-lm-0.6B", backend="mlx", device="mps"))

for name, caption in PROMPTS.items():
    t0 = time.time()
    p = GenerationParams(caption=caption, lyrics="[Instrumental]", instrumental=True, bpm=112, duration=30, inference_steps=8)
    r = generate_music(dit, llm, p, GenerationConfig(batch_size=1, audio_format="wav"), save_dir=os.path.join(OUT, name))
    print(name, "ok" if r.success else r.error, [a["path"] for a in (r.audios or [])], f"{time.time()-t0:.0f}s")
