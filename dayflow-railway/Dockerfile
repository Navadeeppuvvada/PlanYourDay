FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN node --input-type=module -e "import {build} from 'vite'; await build(); process.exit(0)"

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production TZ=Asia/Kolkata
COPY backend/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY backend/ ./
COPY --from=ui /ui/dist ./public
USER node
CMD ["node", "start.js"]
