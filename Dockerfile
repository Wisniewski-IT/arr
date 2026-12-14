# To use this Dockerfile, you have to set `output: 'standalone'` in your next.config.mjs file.
# From https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile

FROM node:22.24.0-trixie-slim AS base

# Install dependencies only when needed
FROM base AS deps
# The Debian slim base includes the glibc runtime required by native dependencies.
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
RUN \
  if [ -f yarn.lock ]; then yarn --frozen-lockfile; \
  elif [ -f package-lock.json ]; then npm ci --legacy-peer-deps --ignore-scripts && npm rebuild esbuild; \
  elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm i --frozen-lockfile; \
  else echo "Lockfile not found." && exit 1; \
  fi


# Build the Docusaurus docs site into a static export (served at /docs).
# Branding uses the vendored biti token snapshot in docs/src/css/tokens/
# — the biti submodule is not needed in the image build.
FROM base AS docs-builder
WORKDIR /app
COPY docs/package.json docs/package-lock.json docs/
RUN cd docs && npm ci --legacy-peer-deps --ignore-scripts
# The root package.json carries the arr version shown on the docs landing
# page (read by docs/docusaurus.config.ts at build time).
COPY package.json package.json
COPY docs docs
RUN cd docs && npm run build

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
COPY --from=docs-builder /app/docs/build ./public/docs

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
ENV NEXT_TELEMETRY_DISABLED 1

# Fail the build when the Payload schema drifted from the registered
# migrations — a missing migration only surfaces at runtime (e.g.
# "column meta_noindex does not exist"). migrate:create diffs schema vs.
# the last snapshot offline; a probe file in src/migrations means drift.
RUN \
  PAYLOAD_SECRET=drift-check DATABASE_URI=postgresql://localhost:1/ci \
  npx payload migrate:create schema_drift_probe </dev/null; \
  status=$$?; \
  if [ $$status -ne 0 ]; then exit $$status; fi; \
  if ls src/migrations/*schema_drift_probe* >/dev/null 2>&1; then \
    echo "ERROR: Payload schema changed without a migration — run 'npx payload migrate:create <name>' and commit the result." >&2; \
    exit 1; \
  fi

RUN \
  if [ -f yarn.lock ]; then yarn run build; \
  elif [ -f package-lock.json ]; then npm run build; \
  elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm run build; \
  else echo "Lockfile not found." && exit 1; \
  fi

RUN npx esbuild src/migrations/*.ts \
  --bundle \
  --platform=node \
  --format=esm \
  --external:sharp --external:next/cache \
  --banner:js='import { createRequire as __seedCreateRequire } from "module"; const require = __seedCreateRequire(import.meta.url);' \
  --outdir=migrations

RUN npx esbuild scripts/migrate.ts \
  --bundle \
  --platform=node \
  --format=esm \
  --external:sharp --external:next/cache \
  --banner:js='import { createRequire as __seedCreateRequire } from "module"; const require = __seedCreateRequire(import.meta.url);' \
  --outfile=migrate.js

RUN npx esbuild scripts/seed-admin.ts \
  --bundle \
  --platform=node \
  --format=esm \
  --external:sharp --external:next/cache \
  --banner:js='import { createRequire as __seedCreateRequire } from "module"; const require = __seedCreateRequire(import.meta.url);' \
  --outfile=seed-admin.js

# Production image, copy all the files and run next
FROM base AS runner
RUN apt-get update \
  && apt-get install -y --no-install-recommends --only-upgrade libc-bin libc6 libzstd1 \
  && rm -rf /var/lib/apt/lists/*
RUN rm -rf /usr/local/lib/node_modules /opt/yarn-* \
  && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED 1

# The official Node image already provides the non-root node user (UID/GID 1000).


# Static assets served at the site root (e.g. /open-frame.svg)
COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown node:node .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/migrations ./migrations
COPY --from=builder --chown=node:node /app/migrate.js ./migrate.js
COPY --from=builder --chown=node:node /app/seed-admin.js ./seed-admin.js
COPY --from=builder --chown=node:node --chmod=755 /app/scripts/entrypoint.sh ./entrypoint.sh

USER node

ENTRYPOINT ["/app/entrypoint.sh"]

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/next-config-js/output
CMD ["node", "server.js"]
