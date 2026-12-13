# Church admin site (copukscotland.org). Build from the repo root:
#   docker build -f apps/church-admin/Dockerfile --build-arg NEXT_PUBLIC_API_URL=... .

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

# ---- 2. Build (NEXT_PUBLIC_* values are baked in here) ---------------------
FROM deps AS build
COPY . .
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_TELEMETRY_DISABLED=1 \
    TURBO_TELEMETRY_DISABLED=1
RUN npx turbo run build --filter=@church/church-admin

# ---- 3. Small runtime image (Next.js standalone output) --------------------
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    APP_VERSION=$APP_VERSION
COPY --from=build --chown=node:node /repo/apps/church-admin/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/church-admin/.next/static ./apps/church-admin/.next/static
COPY --from=build --chown=node:node /repo/apps/church-admin/public ./apps/church-admin/public
USER node
EXPOSE 3000
CMD ["node", "apps/church-admin/server.js"]
