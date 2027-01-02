#!/bin/bash
# Produce app icon sizes from one full resolution transparent emblem.
set -eu
cd "$(dirname "$0")/.."
mkdir -p native/work/icons
export MAGICK_THREAD_LIMIT=2
icon=assets/commander.png
for size in 16 20 24 32 40 48 64 96 128 256; do
  convert "$icon" -filter Lanczos -resize "${size}x${size}" -strip PNG32:native/work/icons/$size.png
done
cp native/work/icons/96.png assets/command.png
convert "$icon" -resize 288x288 -strip -quality 95 assets/command.webp
res=native/android/res
mkdir -p "$res/drawable-nodpi" "$res/mipmap-xxxhdpi"
# Android's visible circular mask is only 72dp of the 108dp adaptive layer.
convert "$icon" -resize 243x243 -gravity center -background none -extent 432x432 -strip PNG32:$res/drawable-nodpi/commander_layer.png
convert "$icon" -resize 184x184 -gravity center -background none -extent 192x192 -strip PNG32:$res/mipmap-xxxhdpi/commander.png
