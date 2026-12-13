# Backend API (api.copukscotland.org). Build from the repo root:
#   docker build -f apps/backend/Dockerfile .
# Configuration comes from env vars at runtime (docker run --env-file).

# ---- 1. Install all workspace dependencies --------------------------------
FROM node:22-bookworm-slim AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/church-admin/package.json apps/church-admin/
COPY apps/super-admin/package.json apps/super-admin/
COPY apps/flutter/package.json apps/flutter/
COPY packages/config/package.json packages/config/
COPY packages/types/package.json packages/types/
COPY packages/ui/package.json packages/ui/
RUN npm ci --no-audit --no-fund

# ---- 2. Compile TypeScript --------------------------------------------------
FROM deps AS build
COPY . .
ENV TURBO_TELEMETRY_DISABLED=1
RUN npx turbo run build --filter=@church/backend

# ---- 3. Runtime: only the backend's production dependencies ----------------
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    PORT=5000 \
    APP_VERSION=$APP_VERSION
COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/church-admin/package.json apps/church-admin/
COPY apps/super-admin/package.json apps/super-admin/
COPY apps/flutter/package.json apps/flutter/
COPY packages/config/package.json packages/config/
COPY packages/types/package.json packages/types/
COPY packages/ui/package.json packages/ui/
RUN npm ci --omit=dev --no-audit --no-fund --workspace=@church/backend \
    && npm cache clean --force
COPY --from=build /repo/apps/backend/dist ./apps/backend/dist
# Uploaded files live on a Docker volume mounted here, so they survive deploys.
RUN mkdir -p apps/backend/uploads && chown -R node:node apps/backend/uploads
WORKDIR /app/apps/backend
USER node
EXPOSE 5000
CMD ["node", "dist/server.js"]
