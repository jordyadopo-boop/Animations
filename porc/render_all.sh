#!/bin/bash
# rendu complet en 4 morceaux paralleles, puis montage final avec voix et sous-titres mot par mot
set -e
cd "$(dirname "$0")"
./build_main.sh
mkdir -p seg livrables
D=$(python3 -c "import json;print(json.load(open('build/timeline.json'))['duration'])")
N=$(python3 -c "import math;print(math.ceil(($D+0.3)*24))")
Q=$(( (N + 3) / 4 ))
for i in 0 1 2 3; do
  a=$((i*Q)); b=$(( (i+1)*Q < N ? (i+1)*Q : N ))
  node render.js $a $b seg/s$i.mp4 > seg/log$i.txt 2>&1 &
done
wait
printf "file '%s.mp4'\n" s0 s1 s2 s3 > seg/list.txt
OUT=livrables/PORC_partie1_lionel.mp4
ffmpeg -y -v error -f concat -safe 0 -i seg/list.txt -i build/audio.wav \
  -vf "ass=build/subs.ass" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -r 24 \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart $OUT
ffprobe -v error -show_entries format=duration -of csv=p=0 $OUT
