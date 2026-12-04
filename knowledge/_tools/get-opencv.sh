#!/usr/bin/env bash
# Downloads the official OpenCV.js build (npm redistribution @techstark/opencv-js) into
# knowledge/_tools/.cache/vendor/opencv-<ver>/opencv.js for the runnable examples.
# The file is ~11 MB and is git-ignored. Usage: bash knowledge/_tools/get-opencv.sh [4.12.0]
set -euo pipefail
VER="${1:-4.12.0}"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/.cache/vendor/opencv-$VER"
mkdir -p "$OUT" "$HERE/.cache/tmp"
cd "$HERE/.cache/tmp"
TGZ="$(npm pack "@techstark/opencv-js@$VER-release.1" --silent | tail -1)"
tar -xzf "$TGZ" package/dist/opencv.js
mv package/dist/opencv.js "$OUT/opencv.js"
rm -rf package "$TGZ"
sha256sum "$OUT/opencv.js"
