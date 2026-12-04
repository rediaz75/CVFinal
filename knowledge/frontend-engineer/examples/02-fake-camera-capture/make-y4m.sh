#!/usr/bin/env bash
# Makes page.y4m: 640x480, 3 frames, dark desk (#303030) with a white "page" box in the middle.
# Chromium loops this file as the fake camera.
set -euo pipefail
cd "$(dirname "$0")"
ffmpeg -loglevel error -y -f lavfi -i "color=c=0x303030:s=640x480:d=0.3:r=10" \
  -vf "drawbox=x=160:y=90:w=320:h=300:color=white@1:t=fill" -pix_fmt yuv420p page.y4m
echo "wrote $(pwd)/page.y4m ($(stat -c %s page.y4m) bytes)"
