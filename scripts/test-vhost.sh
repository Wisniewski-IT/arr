#!/usr/bin/env bash
# Build/update the arr test vhost and run the deferred verification
# (docker-dependent part of `npm run test:int` + ./scripts/test-image.sh).
#
# The vhost is reset periodically — nothing may be assumed preinstalled.
# This script is idempotent: it installs missing prerequisites, replaces
# the checkout wholesale and runs the verification suite.
#
# Usage:
#   ./scripts/test-vhost.sh
#
# Overrides:
#   TEST_VHOST_SSH  ssh target      (default: root@devansible.wit)
#   ARR_TEST_DIR    remote workdir  (default: /opt/arr — wiped on every run)
set -euo pipefail

VHOST="${TEST_VHOST_SSH:-root@devansible.wit}"
REMOTE_DIR="${ARR_TEST_DIR:-/opt/arr}"

cd "$(dirname "$0")/.."

step() { printf '\n==> %s\n' "$*"; }

SSH="ssh -o BatchMode=yes -o ConnectTimeout=10"

step "Checking ssh access to $VHOST"
$SSH "$VHOST" true || {
  echo "Cannot reach $VHOST non-interactively — set up key auth or TEST_VHOST_SSH." >&2
  exit 1
}

step "Ensuring prerequisites on the vhost (installs what is missing)"
$SSH "$VHOST" 'set -e
  need=""
  command -v docker >/dev/null 2>&1 || need="$need docker.io"
  docker compose version >/dev/null 2>&1 || need="$need docker-compose-v2"
  command -v curl >/dev/null 2>&1 || need="$need curl"
  command -v tar  >/dev/null 2>&1 || need="$need tar"
  if [ -n "$need" ]; then
    apt-get update -qq
    DEBIAN_FRONTEND=noninteractive apt-get install -y -qq $need
  fi
  systemctl enable --now docker >/dev/null 2>&1 || true
  docker info >/dev/null
  docker compose version | head -1'

step "Replacing checkout at $VHOST:$REMOTE_DIR (vhost is reset-safe: dir is wiped)"
tar czf - \
  --exclude='./node_modules' \
  --exclude='./.next' \
  --exclude='./.git' \
  --exclude='./.env' \
  --exclude='./docs/node_modules' \
  --exclude='./docs/build' \
  --exclude='./docs/.docusaurus' \
  --exclude='./public/docs' \
  --exclude='./biti/tokens/build' \
  . | $SSH "$VHOST" "rm -rf '$REMOTE_DIR' && mkdir -p '$REMOTE_DIR' && tar xzf - -C '$REMOTE_DIR'"

step "Normalising shell script line endings (Windows checkouts can be CRLF)"
$SSH "$VHOST" "find '$REMOTE_DIR' -name '*.sh' -exec sed -i 's/\r\$//' {} +"

step "Writing test .env on the vhost (only CHAT_* is copied from local .env when configured)"
$SSH "$VHOST" "printf 'PAYLOAD_SECRET=test-secret-not-for-production\nDATABASE_URI=postgresql://payload_test:your-password@postgres:5432/payload_test\n' > '$REMOTE_DIR/.env'"
# Optional visitor chat on the demo site: CHAT_* values from the local
# (git-ignored) .env are appended so the widget renders on the vhost.
# Without them the demo deploys with chat disabled — same as production.
if [ -f .env ]; then
  chat_env=$(grep -E '^CHAT_(WEBHOOK_URL|WEBHOOK_SECRET|TITLE|GREETING|DISCLOSURE|AVATAR)=' .env || true)
  if [ -n "$chat_env" ]; then
    printf '%s\n' "$chat_env" | $SSH "$VHOST" "cat >> '$REMOTE_DIR/.env'"
    echo "CHAT_* configuration copied from local .env"
  fi
fi

step "Resetting the test database schema"
$SSH "$VHOST" "cd '$REMOTE_DIR' && docker compose up -d --wait postgres && docker compose exec -T postgres psql -U payload_test -d payload_test -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'"

step "Applying migrations (prevents parallel schema-push races on a fresh DB)"
$SSH "$VHOST" "cd '$REMOTE_DIR' && docker compose run --rm payload sh -c 'npm ci && npm run payload -- migrate'"

step "Running integration tests (Postgres via compose, deps in named volume)"
$SSH "$VHOST" "cd '$REMOTE_DIR' && docker compose run --rm -e PAYLOAD_DEV_AUTOLOGIN=0 payload npm run test:int"

step "Running production image smoke test (builds the image)"
$SSH "$VHOST" "cd '$REMOTE_DIR' && ./scripts/test-image.sh"

step "(Re)starting the dev site on the LAN (0.0.0.0:3000)"
# `compose run -p` instead of `up`: the base file's 127.0.0.1:3000 binding
# would merge with an override and collide — run applies only -p.
$SSH "$VHOST" "cd '$REMOTE_DIR' \
  && docker rm -f arr-payload-dev >/dev/null 2>&1 || true \
  && docker compose run -d -p 0.0.0.0:3000:3000 --name arr-payload-dev payload >/dev/null \
  && for i in \$(seq 1 90); do \
       curl -sf -o /dev/null http://127.0.0.1:3000/api/health && break; \
       sleep 5; \
     done \
  && curl -sf http://127.0.0.1:3000/api/health >/dev/null"

step "Seeding the dev admin user (idempotent; powers the auto-login)"
$SSH "$VHOST" "docker exec -w /app -e PAYLOAD_SEED_ADMIN_EMAIL=local@test.com -e PAYLOAD_SEED_ADMIN_PASSWORD=your-password arr-payload-dev   npx tsx scripts/seed-admin.ts >/dev/null && echo seeded"

step "Building the docs site (public/docs/ is image-only, dev serves source)"
$SSH "$VHOST" "docker exec -w /app arr-payload-dev sh -c 'npm --prefix docs ci --legacy-peer-deps --ignore-scripts && npm run docs:build'"

step "Building biti arr theme tokens"
$SSH "$VHOST" "docker exec -w /app arr-payload-dev sh -c 'npm --prefix biti/tokens ci && npm --prefix biti/tokens run preview'"

step "Pushing demo content and the compiled theme (published)"
$SSH "$VHOST" "docker exec -w /app arr-payload-dev npx tsx scripts/push-demo-content.ts"

step "All vhost checks passed"
