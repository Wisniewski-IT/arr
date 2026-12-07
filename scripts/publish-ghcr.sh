#!/usr/bin/env bash
set -euo pipefail

IMAGE_REPOSITORY="${IMAGE_REPOSITORY:-ghcr.io/wisniewski-it/arr}"
PLATFORM="${PLATFORM:-linux/amd64,linux/arm64}"
DIGEST_FILE="${DIGEST_FILE:-image-digest.yml}"
CLEAN_DOCKER="${CLEAN_DOCKER:-0}"

if [[ "${1:-}" == "--cleanup" ]]; then
  CLEAN_DOCKER=1
  shift
fi

TAG="${1:-test-$(date -u +%Y%m%d-%H%M%S)}"
IMAGE="${IMAGE_REPOSITORY}:${TAG}"

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required" >&2
  exit 1
fi

if ! docker buildx version >/dev/null 2>&1; then
  echo "docker buildx is required" >&2
  exit 1
fi

if [[ "$CLEAN_DOCKER" == "1" ]]; then
  echo "Cleaning unused Docker build cache and images..."
  docker builder prune -af
  docker image prune -af
fi

if [[ "${SKIP_GHCR_LOGIN:-0}" == "1" ]]; then
  echo "Using the existing Docker credentials for ghcr.io..."
else
  if [[ -z "${GHCR_TOKEN:-}" ]]; then
    read -r -s -p "GitHub token: " GHCR_TOKEN
    printf '\n'
  fi
  trap 'unset GHCR_TOKEN' EXIT

  printf '%s' "$GHCR_TOKEN" | docker login ghcr.io \
    --username "${GHCR_USERNAME:-ManfredWisniewski}" \
    --password-stdin
  unset GHCR_TOKEN
  trap - EXIT
fi

echo "Publishing ${IMAGE} for ${PLATFORM}..."
docker buildx build \
  --platform "$PLATFORM" \
  --tag "$IMAGE" \
  --push \
  .

echo "Reading published image digest..."
DIGEST="$(docker buildx imagetools inspect "$IMAGE" --format '{{.Manifest.Digest}}')"

if [[ ! "$DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]]; then
  echo "Could not read a valid image digest: ${DIGEST:-<empty>}" >&2
  exit 1
fi

# Test the exact artifact that will be deployed — the digest-pinned pushed
# manifest, not a separately built look-alike.
if [[ "${SKIP_TEST:-0}" == "1" ]]; then
  echo "Skipping the image smoke test (SKIP_TEST=1)"
else
  echo "Testing the published image (${IMAGE_REPOSITORY}@${DIGEST})..."
  docker pull "${IMAGE_REPOSITORY}@${DIGEST}"
  PAYLOAD_IMAGE_UNDER_TEST="${IMAGE_REPOSITORY}@${DIGEST}" \
    ./scripts/test-image.sh
fi

cat > "$DIGEST_FILE" <<EOF
payload_image_repository: "$IMAGE_REPOSITORY"
payload_image_tag: "$TAG"
payload_image_digest: "$DIGEST"
EOF

printf 'Published image: %s\nDigest file: %s\n' "$IMAGE" "$DIGEST_FILE"
