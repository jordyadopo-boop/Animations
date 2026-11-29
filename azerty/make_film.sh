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
ffmpeg -y -v error -i out/film_video.mp4 -i out/film.wav \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart \
  ../episodes_rendus/AZERTY_le_royaume_de_briques.mp4
cp out/AZERTY_fr.srt out/AZERTY_en.srt ../legendes/
echo "film : episodes_rendus/AZERTY_le_royaume_de_briques.mp4"
