"""Neural Brazilian Portuguese narration for André and Yasmin."""
import base64
import io
import json
import os
import sys
import wave
import resource
import gc
import ctypes

import numpy as np
import onnxruntime as ort
from scipy import signal, ndimage
from kokoro_onnx import Kokoro

# Keep the Brazilian Portuguese speaker dominant for natural pronunciation;
# retain separate male and female voices and distinct pacing.
PROFILES = {
    "andre": ("pm_santa", "bm_george", .78, .91),
    "yasmin": ("pf_dora", "if_sara", .72, 1.02),
}
MODEL_DIR = os.environ.get("XESS_VOICE_MODEL_DIR", "/opt/xess-voice")
options = ort.SessionOptions()
options.intra_op_num_threads = 1 if os.environ.get('XESS_VOICE_COMPACT') == '1' else 2
options.inter_op_num_threads = 1
options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
options.enable_cpu_mem_arena = False
options.enable_mem_pattern = False
model_name = "kokoro-v1.0.int8.onnx" if os.environ.get("XESS_VOICE_COMPACT") == "1" else "kokoro-v1.0.onnx"
# Avoid large optimized weight copies on the 1 GB application instance.
options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
session = ort.InferenceSession(os.path.join(MODEL_DIR, model_name),
                               sess_options=options, providers=["CPUExecutionProvider"])
engine = Kokoro.from_session(session, os.path.join(MODEL_DIR, "voices-v1.0.bin"))
voices = {}
for name, (a, b, mix, speed) in PROFILES.items():
    voices[name] = (np.asarray(engine.get_voice_style(a) * mix
                               + engine.get_voice_style(b) * (1-mix),
                               dtype=np.float32), speed)

def master_audio(samples, rate):
    """Gentle dialogue mastering, preserving consonants and the original 24 kHz bandwidth."""
    x = np.asarray(samples, dtype=np.float32).reshape(-1)
    if len(x) < 1024:
        return x
    # Remove DC/rumble and harsh energy near Nyquist without telephone-like filtering.
    sos = signal.butter(2, [65, min(10500, rate * .45)], btype="bandpass", fs=rate, output="sos")
    x = signal.sosfiltfilt(sos, x).astype(np.float32)
    # Learn a noise profile only from genuinely quiet frames, never ordinary syllables.
    nper = 512
    _, _, spec = signal.stft(x, fs=rate, nperseg=nper, noverlap=384)
    mag = np.abs(spec)
    energy = np.mean(mag * mag, axis=0)
    threshold = max(float(np.percentile(energy, 90)) * .001, 1e-12)
    quiet = energy < threshold
    if np.count_nonzero(quiet) >= 5:
        noise = np.median(mag[:, quiet], axis=1, keepdims=True)
        gain = np.clip(1.0 - .8 * noise / np.maximum(mag, 1e-8), .62, 1.0)
        gain = ndimage.uniform_filter(gain, size=(3, 3), mode="nearest")
        _, cleaned = signal.istft(spec * gain, fs=rate, nperseg=nper, noverlap=384)
        x = np.asarray(cleaned[:len(x)], dtype=np.float32)
    # A soft, smoothed expander reduces hiss in pauses, rather than chopping words.
    frame = max(1, int(rate * .02))
    env = np.sqrt(np.maximum(ndimage.uniform_filter1d(x*x, size=frame), 0))
    relative = env / max(float(np.percentile(env, 95)), 1e-6)
    gate = .30 + .70 * np.clip((relative-.008)/.030, 0, 1)
    x *= ndimage.uniform_filter1d(gate, size=max(1,int(rate*.025)))
    # Level match active speech with peak headroom and no hard clipping.
    active = x[np.abs(x) > max(float(np.max(np.abs(x))) * .025, 1e-6)]
    rms = float(np.sqrt(np.mean(active*active))) if active.size else 0.
    peak = float(np.max(np.abs(x)))
    if rms > 1e-6 and peak > 1e-6:
        x *= min(.115/rms, .80/peak, 3.0)
    fade = min(int(rate*.012),len(x)//2)
    if fade:
        ramp = np.linspace(0,1,fade,dtype=np.float32)
        x[:fade] *= ramp
        x[-fade:] *= ramp[::-1]
    return x

def synthesize(coach, text):
    voice, speed = voices[coach]
    if not isinstance(text, str) or not 0 < len(text) <= 800:
        raise ValueError("Invalid narration length")
    if model_name.endswith("int8.onnx") or os.environ.get("XESS_VOICE_SPLIT") == "1":
        # Limit *phonemes*, not written characters: long input makes the model
        # allocate disproportionately large intermediate tensors.
        phonemes = engine.tokenizer.phonemize(text, lang="pt-br")
        limit = 60 if model_name.endswith('int8.onnx') else 95
        chunks = []
        remaining = phonemes.strip()
        while remaining:
            if len(remaining) <= limit:
                chunks.append(remaining)
                break
            cut = max(remaining.rfind(mark, 15, limit) for mark in ".!?;,:")
            if cut >= 15:
                cut += 1
            else:
                cut = remaining.rfind(" ", 12, limit)
            if cut <= 0:
                cut = limit
            chunks.append(remaining[:cut].strip())
            remaining = remaining[cut:].strip()
        parts = []
        for chunk in chunks:
            if not chunk:
                continue
            part, rate = engine.create(chunk, voice=voice, speed=speed, is_phonemes=True)
            part = np.asarray(part, dtype=np.float32).reshape(-1)
            # Smooth segment boundaries and remove excessive silence, without
            # cutting speech onsets. Word-boundary segments remain intelligible.
            if part.size:
                level = max(float(np.max(np.abs(part))) * .008, .00008)
                nonquiet = np.flatnonzero(np.abs(part) > level)
                if nonquiet.size:
                    margin = int(rate*.035)
                    part = part[max(0,int(nonquiet[0])-margin):min(part.size,int(nonquiet[-1])+margin+1)].copy()
                fade = min(int(rate*.008), len(part)//2)
                if fade:
                    ramp = np.linspace(0,1,fade,dtype=np.float32)
                    part[:fade] *= ramp
                    part[-fade:] *= ramp[::-1]
            parts.append(part)
            pause = .16 if chunk[-1:] in ".!?" else .085 if chunk[-1:] in ",;:" else .022
            parts.append(np.zeros(int(rate*pause), dtype=np.float32))
            gc.collect()
            try:
                ctypes.CDLL("libc.so.6").malloc_trim(0)
            except Exception:
                pass
        samples = np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)
    else:
        samples, rate = engine.create(text, voice=voice, speed=speed, lang="pt-br")
    samples = master_audio(samples, rate)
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

if len(sys.argv) == 2 and sys.argv[1] == "--compact-test":
    for coach in ("andre", "yasmin"):
        audio = synthesize(coach, "O bispo aponta para a casa f sete. Observe a segurança do rei e a disputa pelo centro. O adversário pode desenvolver o cavalo e defender seu peão. Não ataque antes de coordenar suas peças.")
        peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        print("Compact narration verified:", coach, len(audio), "bytes; peak RSS KiB:", peak, flush=True)
        if peak > 850000:
            raise RuntimeError("Compact narration exceeds production memory budget")
    sys.exit(0)

if len(sys.argv) == 3 and sys.argv[1] == "--previews":
    os.makedirs(sys.argv[2], exist_ok=True)
    names = {"andre":"André","yasmin":"Yasmin"}
    for coach, name in names.items():
        audio = synthesize(coach, "Olá! Eu sou "+name+". Vamos aprender xadrez juntos. Vou explicar a ideia por trás de cada lance.")
        with open(os.path.join(sys.argv[2], coach+".wav"), "wb") as f:
            f.write(audio)
        print("Voice verified:", coach, len(audio), "bytes; peak RSS KiB:", resource.getrusage(resource.RUSAGE_SELF).ru_maxrss, flush=True)
    # Verify a longer, real lesson-style narration as well as previews.
    lesson_audio = synthesize("andre", "As brancas desenvolvem o cavalo de gê um para efe três. Esse lance pressiona o peão central adversário, prepara o roque e ajuda a controlar o centro. Observe também a segurança do rei antes de iniciar um ataque.")
    print("Lesson narration verified:", len(lesson_audio), "bytes; peak RSS KiB:", resource.getrusage(resource.RUSAGE_SELF).ru_maxrss, flush=True)
    sys.exit(0)

if len(sys.argv) == 4 and sys.argv[1] == "--intro-cache":
    with open(sys.argv[2], encoding="utf-8") as f:
        jobs = json.load(f)
    os.makedirs(sys.argv[3], exist_ok=True)
    for job in jobs:
        audio = synthesize(job["coach"], job["text"])
        with open(os.path.join(sys.argv[3], job["key"]+".wav"), "wb") as f:
            f.write(audio)
        print("Academy intro verified:", job["coach"], job["lesson"], len(audio), flush=True)
    print("Academy introductions ready:", len(jobs), flush=True)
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
