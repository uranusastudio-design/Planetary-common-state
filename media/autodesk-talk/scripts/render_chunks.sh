#!/bin/zsh
# Render a composition in fixed frame chunks; finished chunks are kept and skipped on rerun, so an
# interrupted render resumes instead of restarting. Then join, and convert to TV range like finalize:*.
# Usage: scripts/render_chunks.sh <Composition> <totalFrames> <outName>
set -e
comp=$1 total=$2 name=$3 chunk=1500
mkdir -p out/chunks/$name
for ((a = 0; a < total; a += chunk)); do
  b=$(( a + chunk - 1 < total - 1 ? a + chunk - 1 : total - 1 ))
  f=out/chunks/$name/$(printf %05d $a).mp4
  [[ -s $f ]] && continue
  # A headless browser can hang under load without failing; give each chunk 30 min, then retry it.
  for try in 1 2 3; do
    perl -e 'alarm shift; exec @ARGV' 1800 npx remotion render src/index.jsx $comp $f.part.mp4 --frames=$a-$b --codec=h264 --crf=20 --concurrency=2 --timeout=180000 --log=error && break
    echo "$(date +%T) $name $a-$b attempt $try failed"
    [[ $try == 3 ]] && exit 1
  done
  mv $f.part.mp4 $f
  echo "$(date +%T) $name $a-$b done"
done
ls out/chunks/$name/*.mp4 | grep -v part | sed "s|^|file '$PWD/|;s|$|'|" > out/chunks/$name/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/chunks/$name/list.txt -c copy out/$name-raw.mp4
ffmpeg -v error -y -i out/$name-raw.mp4 -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -crf 20 -preset medium -movflags +faststart -an out/$name.mp4
echo "$(date +%T) $name FINISHED $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/$name.mp4)s"
