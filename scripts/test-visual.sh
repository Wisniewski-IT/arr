#!/usr/bin/env bash
# Visual regression capture on the test vhost — manual runs only.
#
#   ./scripts/test-visual.sh           compare current rendering against the
#                                      accepted snapshots; diffs + HTML report
#                                      are pulled back for review
#   ./scripts/test-visual.sh --accept  re-capture and promote the result to
#                                      the accepted snapshot set (commit the
#                                      updated PNGs afterwards)
#
# The comparison never mutates the accepted set — promotion is always the
# explicit second step, so reviewers can diff "last accepted" vs "current"
# and decide. Screenshots are captured inside the official playwright
# container on the vhost: rendering is pinned to one environment and the
# baselines stay comparable across runs. Never capture baselines from a
# different platform (Windows/macOS render fonts differently).
#
# Workflow when reviewing an update:
#   1. before the update: ./scripts/test-visual.sh --accept && commit
#   2. deploy the update to the dev site (scripts/dev-sync.sh or test-vhost)
#   3. ./scripts/test-visual.sh — every diff is a candidate change
#   4. review: npx playwright show-report tests/visual/report
#   5. intentional? --accept + commit. otherwise fix and repeat.
#
# Overrides:
#   TEST_VHOST_SSH  ssh target      (default: root@devansible.wit)
#   VISUAL_BASE_URL target site     (default: http://localhost:3000 on the vhost)
set -euo pipefail

VHOST="${TEST_VHOST_SSH:-root@devansible.wit}"
REMOTE_DIR="/opt/arr-visual"
IMAGE="${PLAYWRIGHT_IMAGE:-mcr.microsoft.com/playwright:v1.58.2-noble}"
ACCEPT=0
[ "${1:-}" = "--accept" ] && ACCEPT=1

cd "$(dirname "$0")/.."
LOCAL_DIR="tests/visual"
SSH="ssh -o BatchMode=yes -o ConnectTimeout=10"

step() { printf '\n==> %s\n' "$*"; }

step "Pushing visual test package to $VHOST:$REMOTE_DIR"
tar czf - \
  --exclude='./results' \
  --exclude='./report' \
  --exclude='./node_modules' \
  --exclude='./test-results' \
  -C "$LOCAL_DIR" . | $SSH "$VHOST" "rm -rf '$REMOTE_DIR' && mkdir -p '$REMOTE_DIR' && tar xzf - -C '$REMOTE_DIR'"

MODE_ARGS=""
if [ "$ACCEPT" = "1" ]; then
  MODE_ARGS="--update-snapshots"
  step "Capturing new accepted snapshot set (--update-snapshots)"
else
  step "Comparing current rendering against accepted snapshots"
fi

set +e
$SSH "$VHOST" "docker run --rm --network host \
  -v '$REMOTE_DIR:/work' -w /work \
  -e BASE_URL='${VISUAL_BASE_URL:-http://localhost:3000}' \
  '$IMAGE' sh -c 'npm ci --no-audit --no-fund 2>&1 | tail -1 && npx playwright test $MODE_ARGS'"
RC=$?
set -e

step "Pulling results back to $LOCAL_DIR"
rm -rf "$LOCAL_DIR/results" "$LOCAL_DIR/report"
scp -q -r "$VHOST:$REMOTE_DIR/report" "$LOCAL_DIR/report" 2>/dev/null || true
scp -q -r "$VHOST:$REMOTE_DIR/results" "$LOCAL_DIR/results" 2>/dev/null || true

if [ "$ACCEPT" = "1" ]; then
  if [ "$RC" = "0" ]; then
    scp -q -r "$VHOST:$REMOTE_DIR/visual.spec.ts-snapshots/." "$LOCAL_DIR/visual.spec.ts-snapshots/" 2>/dev/null || true
    echo "Accepted snapshot set updated — review with git diff and commit the PNGs."
  else
    echo "Capture FAILED (exit $RC) — no snapshots promoted."
    exit "$RC"
  fi
elif [ "$RC" != "0" ]; then
  echo ""
  echo "Visual differences found — review them with:"
  echo "  npx playwright show-report tests/visual/report"
  echo "Intentional changes: ./scripts/test-visual.sh --accept and commit the PNGs."
  exit "$RC"
else
  echo "No visual differences."
fi
