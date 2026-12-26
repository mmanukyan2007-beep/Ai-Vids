#!/bin/sh
# contact sheet: sh scripts/sheet.sh <dir> <cols>
cd "$1" && rm -f sheet.png && n=$(ls f*.png | wc -l) && c=${2:-4} && ffmpeg -v error -y -pattern_type glob -i 'f*.png' -vf "tile=${c}x$(( (n + c - 1) / c )):padding=6" -frames:v 1 sheet.png
