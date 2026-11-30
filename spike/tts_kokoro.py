# THROWAWAY SPIKE: Hindi narration with Kokoro (Apache-2.0), phrase-by-phrase for timings.
# Writes voice.wav and timings.json ([{start,end}] per space-separated word, shifted by OFFSET).
import json, re, sys
import numpy as np, soundfile as sf
from kokoro import KPipeline

VOICE = sys.argv[1] if len(sys.argv) > 1 else "hm_omega"   # Hindi male; hm_psi / hf_alpha / hf_beta also exist
SPEED, OFFSET, SR = 0.92, 2.6, 24000
LINES = ["सुनो सुनो, कथा पुरानी, आज सुनाएँ एक कहानी।",
         "फरसे वाले परशुराम, क्रोध था जिनका अपार,",
         "फिर क्यों उनके हाथों से, न हुआ रावण-संहार?"]
GAP_PHRASE, GAP_LINE, GAP_GROUP = 0.16, 0.45, 0.8   # pauses after comma / line / before the couplet

pipe = KPipeline(lang_code="h", repo_id="hexgrad/Kokoro-82M")

def speak(text):
    audio = np.concatenate([r.audio.numpy() for r in pipe(text, voice=VOICE, speed=SPEED)])
    loud = np.where(np.abs(audio) > 0.01)[0]                     # trim leading/trailing silence
    return audio[max(0, loud[0] - 240): loud[-1] + 480]

out, words, t = [], [], 0.0
for li, line in enumerate(LINES):
    phrases = [p for p in re.split(r"(?<=,)\s+", line) if p]
    for pi, ph in enumerate(phrases):
        a = speak(ph); dur = len(a) / SR
        ws = ph.split(" "); total = sum(len(w) for w in ws); c = 0
        for w in ws:                                             # spread words by character length
            words.append({"start": round(OFFSET + t + dur * c / total, 3),
                          "end": round(OFFSET + t + dur * (c + len(w)) / total, 3)}); c += len(w)
        out.append(a); t += dur
        gap = GAP_PHRASE if pi < len(phrases) - 1 else (GAP_GROUP if li == 0 else GAP_LINE)
        out.append(np.zeros(int(gap * SR), dtype=np.float32)); t += gap
voice = np.concatenate(out)
sf.write("voice.wav", voice / max(1e-6, np.abs(voice).max()) * 0.9, SR)
json.dump(words, open("timings.json", "w"))
print(f"voice {len(voice)/SR:.2f}s, ends at {OFFSET + len(voice)/SR:.2f}s on the clip, {len(words)} words")
