#!/bin/sh
# Renders one prop's loop (build_props.py) and encodes it the way the garments are: VP9 with alpha
# (Chrome, Edge, Firefox), HEVC with alpha (Safari, iOS) and a WebP of the first frame (the poster),
# into public/wardrobe/props/.
#
#   sh gen/props/encode.sh <slug> [<work-dir>]
set -e
slug=$1
work=${2:-/tmp/ktlg-props}/$slug
out=public/wardrobe/props
mkdir -p "$out" "$work"
rm -f "$work"/*.png
blender -b -P gen/props/build_props.py -- "$slug" "$work" > "$work.log" 2>&1
ffmpeg -v error -y -framerate 24 -i "$work/%04d.png" -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 36 -row-mt 1 -an "$out/$slug.webm"
ffmpeg -v error -y -framerate 24 -i "$work/%04d.png" -c:v hevc_videotoolbox -allow_sw 1 -alpha_quality 0.8 -q:v 55 -tag:v hvc1 -pix_fmt bgra -an "$out/$slug.mp4"
python3 -c "from PIL import Image; Image.open('$work/0001.png').save('$out/$slug.webp', quality=86, method=6)"
ls -la "$out/$slug".*
