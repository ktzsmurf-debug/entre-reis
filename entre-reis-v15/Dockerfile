FROM node:22-bookworm-slim AS voice-base
RUN apt-get update && apt-get install -y --no-install-recommends stockfish python3 python3-venv espeak-ng libsndfile1 libgomp1 ca-certificates curl && rm -rf /var/lib/apt/lists/*
RUN mkdir -p /opt/xess-voice && python3 -m venv /opt/xess-voice/venv && /opt/xess-voice/venv/bin/pip install --no-cache-dir kokoro-onnx==0.6.1 'scipy>=1.14,<2' && curl --fail --location --retry 3 --max-time 240 https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.int8.onnx -o /opt/xess-voice/kokoro-v1.0.int8.onnx && curl --fail --location --retry 3 --max-time 120 https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin -o /opt/xess-voice/voices-v1.0.bin
FROM voice-base AS voice-build
WORKDIR /voice-build
RUN curl --fail --location --retry 3 --max-time 240 https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.onnx -o /opt/xess-voice/kokoro-v1.0.onnx
COPY coach-voice.py coach-intros.js ./
COPY public/engine.js public/learning-data.js public/coaches.js public/learning.js ./public/
RUN mkdir -p /prepared/previews /prepared/intros && OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 /opt/xess-voice/venv/bin/python -u coach-voice.py --previews /prepared/previews
RUN XESS_VOICE_COMPACT=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 /opt/xess-voice/venv/bin/python -u coach-voice.py --compact-test
RUN node coach-intros.js > /tmp/coach-intros.json && XESS_VOICE_SPLIT=1 OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 /opt/xess-voice/venv/bin/python -u coach-voice.py --intro-cache /tmp/coach-intros.json /prepared/intros
FROM voice-base
WORKDIR /app
COPY . .
RUN mkdir -p /tmp/xess-openings && for v in a b c d e; do curl --fail --location --retry 3 --max-time 60 https://raw.githubusercontent.com/lichess-org/chess-openings/48a8c0e733facfdc9a3723fe882e51ec28014074/$v.tsv -o /tmp/xess-openings/$v.tsv || exit 1; done && node compile-openings.js /tmp/xess-openings public/opening-book.json && rm -rf /tmp/xess-openings
COPY --from=voice-build /prepared/previews ./public/coach-previews
COPY --from=voice-build /prepared/intros ./coach-intro-audio
ENV DATA_DIR=/data STOCKFISH_PATH=/usr/games/stockfish
EXPOSE 3000
CMD ["node","server.js"]
