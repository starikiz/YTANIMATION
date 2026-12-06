#!/usr/bin/env bash
# Final 2K render of MikeShort in chunks (each chunk resumable), then concat + mux with the mix.
# Usage: scripts/mike-render.sh <chunk-index|all|mux>
set -euo pipefail
cd "$(dirname "$0")/.."
export TMPDIR=${TMPDIR:-/tmp/remotion-tmp} TEMP=${TMPDIR:-/tmp/remotion-tmp} TMP=${TMPDIR:-/tmp/remotion-tmp}
mkdir -p "$TMPDIR" out/mike/final
CHUNKS=("0-479" "480-959" "960-1439" "1440-1919" "1920-2369")
render() {
  local i=$1 r=${CHUNKS[$1]} f=out/mike/final/part$1.mp4
  [ -s "$f" ] && { echo "part$i exists"; return; }
  npx remotion render src/index.ts MikeShort "$f.tmp.mp4" --frames="$r" --scale=1.3333333333333333 --codec h264 --crf 16 \
    --concurrency=3 --timeout=240000 --browser-executable=/opt/pw-browsers/chromium_headless_shell --gl=swangle 2>&1 | grep -E "Encoded|Error|error" | tail -2
  mv "$f.tmp.mp4" "$f"
}
mux() {
  : > out/mike/final/list.txt
  for i in "${!CHUNKS[@]}"; do echo "file 'part$i.mp4'" >> out/mike/final/list.txt; done
  ffmpeg -loglevel error -y -f concat -safe 0 -i out/mike/final/list.txt -c copy out/mike/final/video.mp4
  ffmpeg -loglevel error -y -i out/mike/final/video.mp4 -i ../shorts/mike/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest out/mike/final/mike_tr_2k.mp4
  ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames:format=duration -of compact out/mike/final/mike_tr_2k.mp4
}
case "${1:-all}" in
  all) for i in "${!CHUNKS[@]}"; do render "$i"; done; mux ;;
  mux) mux ;;
  *) render "$1" ;;
esac
