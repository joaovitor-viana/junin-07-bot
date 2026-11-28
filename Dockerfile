FROM node:22-bookworm-slim

# ffmpeg (libwebp + libopus), imagemagick (togif/toimg), fonte dos logos,
# git (dependências da Baileys vêm do GitHub) e yt-dlp (downloads)
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ffmpeg imagemagick fonts-dejavu-core git python3 ca-certificates curl \
 && curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
 && chmod +x /usr/local/bin/yt-dlp \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .

ENV NODE_ENV=production
CMD ["node", "src/index.js"]
