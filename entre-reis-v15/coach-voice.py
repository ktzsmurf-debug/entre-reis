"""Neural Brazilian Portuguese narration for the ten Xess coaches."""
import base64
import io
import json
import os
import sys
import wave

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

# Distinct style vectors, not pitch-shifted browser voices. The Portuguese
# phonemizer is always used, including when another timbre is blended in.
PROFILES = {
    "marcos": ("pm_santa", "pm_alex", .82, .94),
    "daniel": ("pm_alex", "am_michael", .78, 1.03),
    "hugo": ("pm_santa", "am_onyx", .72, .92),
    "andre": ("pm_santa", "bm_george", .65, .90),
    "caio": ("pm_alex", "am_puck", .70, 1.08),
    "alice": ("pf_dora", "af_heart", .76, .96),
    "beatriz": ("pf_dora", "af_bella", .63, 1.03),
    "laura": ("pf_dora", "bf_emma", .82, .91),
    "yasmin": ("pf_dora", "if_sara", .66, .98),
    "isabela": ("pf_dora", "af_nova", .60, 1.06),
}
MODEL_DIR = os.environ.get("XESS_VOICE_MODEL_DIR", "/opt/xess-voice")
options = ort.SessionOptions()
options.intra_op_num_threads = 2
options.inter_op_num_threads = 1
options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
options.enable_cpu_mem_arena = False
options.enable_mem_pattern = False
session = ort.InferenceSession(os.path.join(MODEL_DIR, "kokoro-v1.0.int8.onnx"),
                               sess_options=options, providers=["CPUExecutionProvider"])
engine = Kokoro.from_session(session, os.path.join(MODEL_DIR, "voices-v1.0.bin"))
voices = {}
for name, (a, b, mix, speed) in PROFILES.items():
    voices[name] = (np.asarray(engine.get_voice_style(a) * mix
                               + engine.get_voice_style(b) * (1-mix),
                               dtype=np.float32), speed)

def synthesize(coach, text):
    voice, speed = voices[coach]
    if not isinstance(text, str) or not 0 < len(text) <= 800:
        raise ValueError("Invalid narration length")
    samples, rate = engine.create(text, voice=voice, speed=speed, lang="pt-br")
    samples = np.asarray(samples).reshape(-1)
    if not samples.size or not np.isfinite(samples).all() or np.max(np.abs(samples)) < .0001:
        raise ValueError("No audible audio")
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2")
    with io.BytesIO() as buffer:
        with wave.open(buffer, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(int(rate))
            wav.writeframes(pcm.tobytes())
        return buffer.getvalue()

if len(sys.argv) == 3 and sys.argv[1] == "--previews":
    os.makedirs(sys.argv[2], exist_ok=True)
    names = {"marcos":"Marcos","daniel":"Daniel","hugo":"Hugo","andre":"André","caio":"Caio","alice":"Alice","beatriz":"Beatriz","laura":"Laura","yasmin":"Yasmin","isabela":"Isabela"}
    for coach, name in names.items():
        audio = synthesize(coach, "Olá! Eu sou "+name+". Vamos aprender xadrez juntos. Vou explicar a ideia por trás de cada lance.")
        with open(os.path.join(sys.argv[2], coach+".wav"), "wb") as f:
            f.write(audio)
        print("Voice verified:", coach, len(audio), flush=True)
    sys.exit(0)

print(json.dumps({"ready": True}), flush=True)
for line in sys.stdin:
    try:
        data = json.loads(line)
        payload = base64.b64encode(synthesize(data["coach"], data["text"])).decode("ascii")
        print(json.dumps({"audio": payload}), flush=True)
    except Exception as error:
        import traceback
        traceback.print_exc(file=sys.stderr)
        print(json.dumps({"error": "Não foi possível gerar a voz neural."}), flush=True)
