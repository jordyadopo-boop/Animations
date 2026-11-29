#!/usr/bin/env bash
# Chaîne complète : découpes -> vidéo -> son -> montage final (volume normalisé pour les réseaux).
# Prérequis : pip install opencv-python-headless onnxruntime scipy pillow ; ffmpeg.
# Les cartes de profondeur (depth/) sont déjà fournies ; pour les recalculer :
#   python3 depth.py chemin/vers/depth-anything-v2-small.onnx
set -euo pipefail
cd "$(dirname "$0")"
python3 prep.py
python3 render.py --workers "${WORKERS:-4}"
python3 audio.py
python3 srt.py
# encodage 2 passes ~2,4 Mb/s : < 100 Mo (limite GitHub), qualité préservée
ffmpeg -y -v error -i out/film_video.mp4 -c:v libx264 -preset slow -b:v 2400k -pass 1 -passlogfile out/x264 -an -f null /dev/null
ffmpeg -y -v error -i out/film_video.mp4 -i out/film.wav \
  -c:v libx264 -preset slow -b:v 2400k -maxrate 5000k -bufsize 10000k -pass 2 -passlogfile out/x264 -pix_fmt yuv420p \
  -af "loudnorm=I=-16:TP=-2:LRA=11,alimiter=limit=0.7:level=false:attack=1:release=50" -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart \
  ../episodes_rendus/AZERTY_le_royaume_de_briques.mp4
cp out/AZERTY_fr.srt out/AZERTY_en.srt ../legendes/
echo "film : episodes_rendus/AZERTY_le_royaume_de_briques.mp4"
