FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends stockfish && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
ENV DATA_DIR=/data STOCKFISH_PATH=/usr/games/stockfish
EXPOSE 3000
CMD ["node","server.js"]
