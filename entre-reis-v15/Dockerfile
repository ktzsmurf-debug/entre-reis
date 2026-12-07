FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends stockfish python3 python3-venv espeak-ng libsndfile1 libgomp1 ca-certificates curl && rm -rf /var/lib/apt/lists/*
RUN mkdir -p /opt/xess-voice && python3 -m venv /opt/xess-voice/venv && /opt/xess-voice/venv/bin/pip install --no-cache-dir kokoro-onnx==0.6.1 'scipy>=1.14,<2' && curl --fail --location --retry 3 --max-time 240 https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.int8.onnx -o /opt/xess-voice/kokoro-v1.0.int8.onnx && curl --fail --location --retry 3 --max-time 240 https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.onnx -o /opt/xess-voice/kokoro-v1.0.onnx && curl --fail --location --retry 3 --max-time 120 https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin -o /opt/xess-voice/voices-v1.0.bin
WORKDIR /app
COPY . .
RUN OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 /opt/xess-voice/venv/bin/python -u coach-voice.py --previews /app/public/coach-previews
RUN XESS_VOICE_COMPACT=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 /opt/xess-voice/venv/bin/python -u coach-voice.py --compact-test
ENV DATA_DIR=/data STOCKFISH_PATH=/usr/games/stockfish
EXPOSE 3000
CMD ["node","server.js"]
