#!/usr/bin/env bash
# Build and publish an image of the current feature-branch checkout for
# testing on the local server (devansible) — GitHub only builds main/tags,
# so branch testing goes through this script.
#
# Differences from a production publish (scripts/publish-ghcr.sh direct):
#   - single-arch (linux/amd64) — no QEMU arm64 emulation, much faster
#   - branch-derived tag: test-<branch>-<short-sha>
#   - non-interactive when docker is already logged in to ghcr.io or
#     GHCR_TOKEN is in the environment
#
# The image is built from the working tree — uncommitted changes included,
# which is the point for pre-commit testing. Verify `git status` first if
# you want a clean-tree artifact.
#
# Usage:
#   ./scripts/build-test-image.sh                 # build + push + smoke-test
#   SKIP_TEST=1 ./scripts/build-test-image.sh     # skip the local smoke test
#
# Afterwards, deploy to the test server: copy payload_image_tag/_digest
# from image-digest.yml into host_vars/devansible.wit/vars.yml (aedar
# repo) and run the play — see +wit/agents/skills/arr/testpayload/SKILL.md.
set -euo pipefail

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
SHA="$(git rev-parse --short HEAD)"

if [[ "$BRANCH" == "main" || "$BRANCH" == "HEAD" ]]; then
  echo "refusing: branch builds are for feature branches (current: $BRANCH)" >&2
  echo "use scripts/publish-ghcr.sh directly for main/release builds" >&2
  exit 1
fi

# dns-safe tag component: lowercase, slashes and other specials to dashes
TAG_BRANCH="$(printf '%s' "$BRANCH" | tr '[:upper:]' '[:lower:]' | tr -c 'a-z0-9' '-' | sed 's/--*/-/g; s/^-//; s/-$//')"
TAG="test-${TAG_BRANCH}-${SHA}"

# single-arch for local iteration speed; override with PLATFORM=... for
# an arch-mismatched test server
export PLATFORM="${PLATFORM:-linux/amd64}"

# already logged in to ghcr.io? then skip the token prompt entirely
if [[ -z "${GHCR_TOKEN:-}" && "${SKIP_GHCR_LOGIN:-0}" != "1" ]]; then
  if docker system info 2>/dev/null | grep -q ghcr.io ||
     grep -q ghcr.io "${DOCKER_CONFIG:-$HOME/.docker}/config.json" 2>/dev/null; then
    export SKIP_GHCR_LOGIN=1
  fi
fi

echo "Building feature-branch image: ghcr.io/wisniewski-it/arr:${TAG} (${PLATFORM})"
echo "  branch: ${BRANCH} @ ${SHA}$([[ -n "$(git status --porcelain)" ]] && echo ' + uncommitted changes')"

./scripts/publish-ghcr.sh "$TAG"

cat <<EOF

Next steps for the test server (devansible.wit):
  1. copy payload_image_tag and payload_image_digest from image-digest.yml
     into host_vars/devansible.wit/vars.yml (aedar repo)
  2. run the arr play — details: +wit/agents/skills/arr/testpayload/SKILL.md
EOF
