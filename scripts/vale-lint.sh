#!/usr/bin/env bash
# Usage: vale-lint.sh [paths...]
set -euo pipefail

VERSION='3.30.0'

root="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$root"

case "$(uname -s)" in
  Linux*) os=Linux; archive_ext=tar.gz ;;
  Darwin*) os=macOS; archive_ext=tar.gz ;;
  MINGW*|MSYS*|CYGWIN*) os=Windows; archive_ext=zip ;;
  *) echo "unsupported OS: $(uname -s)" >&2; exit 1 ;;
esac
case "$(uname -m)" in
  x86_64|amd64) arch=64-bit ;;
  arm64|aarch64) arch=arm64 ;;
  *) echo "unsupported architecture: $(uname -m)" >&2; exit 1 ;;
esac
platform="${os}-${arch}"

case "$platform" in
  Linux-64-bit) expected='7405d6da97dc2484650a96fefad003f844ff968def2d7a816e6953f001ab4819' ;;
  Linux-arm64) expected='0ca729cfa7bf51f92033c7524a1c8ec9dfe8f6636935de0dc87d8a77ff5b0584' ;;
  macOS-64-bit) expected='8e2f00a4b64a211b47ec97303c15cea6ded191d83baf3d548782194fbc4523fa' ;;
  macOS-arm64) expected='c8680746aef073cbb35d84b4e56de5c0d62d03e6d8b7eb6335410c145731cfdc' ;;
  Windows-64-bit) expected='83d386e01822990132e40cdaa7290f72dd06622b3198b49ebfcfc6ef915dcf6d' ;;
  Windows-arm64) expected='17fe9b6aadbabb75146a380591e593886b18a8eb80a68aaf548af27bfa833516' ;;
esac

exe=''
if [ "$os" = Windows ]; then
  exe='.exe'
fi
asset="vale_${VERSION}_${os}_${arch}.${archive_ext}"
cache_root="${VALE_CACHE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/vale}"
bin_dir="$cache_root/$VERSION/$platform"
bin="$bin_dir/vale$exe"

sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
  elif command -v python3 >/dev/null 2>&1; then
    python3 -c 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$1"
  elif command -v python >/dev/null 2>&1; then
    python -c 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$1"
  else
    echo 'sha256sum, shasum or Python is required to verify Vale' >&2
    exit 1
  fi
}

extract_archive() {
  mkdir -p "$2"
  if [ "$archive_ext" = zip ]; then
    if command -v unzip >/dev/null 2>&1; then
      unzip -q "$1" -d "$2"
    elif command -v python3 >/dev/null 2>&1; then
      python3 -m zipfile -e "$1" "$2"
    elif command -v python >/dev/null 2>&1; then
      python -m zipfile -e "$1" "$2"
    else
      echo 'unzip or Python is required to unpack Vale' >&2
      exit 1
    fi
  else
    tar -xzf "$1" -C "$2"
  fi
}

if [ ! -f "$bin" ]; then
  command -v curl >/dev/null 2>&1 || { echo 'curl is required to download Vale' >&2; exit 1; }
  tmp="$(mktemp -d "${TMPDIR:-/tmp}/vale.XXXXXX")"
  trap 'rm -rf "$tmp"' EXIT
  url="https://github.com/vale-cli/vale/releases/download/v${VERSION}/${asset}"
  echo "downloading Vale $VERSION ($platform)" >&2
  curl -fsSL --retry 3 -o "$tmp/$asset" "$url"
  actual="$(sha256_file "$tmp/$asset")"
  if [ "$actual" != "$expected" ]; then
    echo "Vale checksum mismatch for $asset" >&2
    echo "expected: $expected" >&2
    echo "actual:   $actual" >&2
    exit 1
  fi
  extract_archive "$tmp/$asset" "$tmp/extract"
  mkdir -p "$bin_dir"
  if [ ! -f "$bin" ]; then
    if mv "$tmp/extract/vale$exe" "$bin" 2>/dev/null; then
      chmod +x "$bin"
    elif [ ! -f "$bin" ]; then
      echo "failed to install Vale at $bin" >&2
      exit 1
    fi
  fi
  rm -rf "$tmp"
  trap - EXIT
fi

actual_version="$("$bin" --version 2>/dev/null | tr -d '\r' | sed -n 's/^vale version //p' | head -n 1)"
if [ "$actual_version" != "$VERSION" ]; then
  echo "Vale version mismatch at $bin: expected $VERSION, got $actual_version" >&2
  exit 1
fi

"$bin" --plain-progress --if-needed sync

if [ "$#" -eq 0 ]; then
  set -- docs/docs docs/blog docs/docs-editor
fi
"$bin" --no-color --no-wrap "$@"
