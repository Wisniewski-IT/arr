#!/usr/bin/env bash
# Fast iteration sync for the vhost dev site: copies the working tree
# onto the bind-mounted checkout without wiping it, so the running
# `next dev` hot-reloads within seconds — no migrations, tests, image
# build, docs build or content push.
#
# Use `make dev` (full pipeline) instead when:
#   - the dev site is not running yet (dev-sync assumes it is)
#   - dependencies changed (package.json/-lock — needs npm ci)
#   - the schema/migrations changed (needs migrate on a fresh DB)
#   - theme tokens or content changed (needs tokens build + push)
#
# Caveat: files deleted locally are not removed on the vhost (tar
# overwrite-only). When in doubt, run the full `make dev` once.
set -euo pipefail

VHOST="${TEST_VHOST_SSH:-root@devansible.wit}"
REMOTE_DIR="${ARR_TEST_DIR:-/opt/arr}"
SSH="ssh"

cd "$(dirname "$0")/.."

echo "==> Syncing working tree to $VHOST:$REMOTE_DIR (in-place, no wipe)"
# uncompressed tar — gzip CPU is the bottleneck, the LAN is not
tar cf - \
  --exclude='./node_modules' \
  --exclude='./.next' \
  --exclude='./.git' \
  --exclude='./.env' \
  --exclude='./docs/node_modules' \
  --exclude='./docs/build' \
  --exclude='./docs/.docusaurus' \
  --exclude='./public/docs' \
  --exclude='./biti/tokens/build' \
  . | $SSH "$VHOST" "tar xf - -C '$REMOTE_DIR'"

$SSH "$VHOST" "find '$REMOTE_DIR' -name '*.sh' -exec sed -i 's/\r\$//' {} +"

if [ "${1:-}" = "--restart" ]; then
  echo "==> Restarting next dev (dependency or config change)"
  $SSH "$VHOST" "docker restart arr-payload-dev >/dev/null && for i in \$(seq 1 60); do curl -sf -o /dev/null http://127.0.0.1:3000/api/health && break; sleep 2; done && echo up"
else
  echo "==> Synced — next dev hot-reloads on its own (http://devansible.wit:3000)"
fi
