#!/usr/bin/env bash
# Demonstrates verify-vendor.js on a temporary vendor/ tree built from the cached opencv.js:
#   1) correct SOURCE.md → passes;  2) one byte appended to opencv.js (tampering) → fails.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; SRC="$HERE/../../../_tools/.cache/vendor/opencv-4.12.0/opencv.js"
[ -f "$SRC" ] || { echo "run knowledge/_tools/get-opencv.sh first"; exit 1; }
T="$(mktemp -d)"; mkdir -p "$T/vendor/opencv-4.12.0"; cp "$SRC" "$T/vendor/opencv-4.12.0/opencv.js"
cat > "$T/vendor/opencv-4.12.0/SOURCE.md" <<MD
# opencv.js 4.12.0
Origin: npm @techstark/opencv-js@4.12.0-release.1, file dist/opencv.js (redistribution of the official OpenCV.js build)
| file | bytes | hash |
|---|---|---|
| opencv.js | 10872779 | sha256:bd0c3e6448043de04f6a64a12cb7b759f78c3ab8f7c35c9f2e0f71c88bb17103 |
MD
echo "== untouched"; node "$HERE/verify-vendor.js" "$T/vendor"; ok1=$?
echo "== tampered (1 byte appended)"; printf ' ' >> "$T/vendor/opencv-4.12.0/opencv.js"; node "$HERE/verify-vendor.js" "$T/vendor"; ok2=$?
rm -rf "$T"
[ $ok1 -eq 0 ] && [ $ok2 -ne 0 ] && echo "PASS  verifier accepts the pinned file and rejects a tampered one" || { echo "FAIL"; exit 1; }
