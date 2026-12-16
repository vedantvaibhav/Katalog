#!/bin/bash
# One product's turn, from the video Sloosh made to the hero's loop files (public/wardrobe/gen/).
#   ./turn.sh <slug> [solid]     expects src/<slug>-turn.mp4; "solid" for a product with no openings
# (a bottle, a tub), so everything inside its outline is filled; leave it out for one with a loop or
# a handle (the watch, the bag, the headphones). Needs ffmpeg and python3 with rembg[cpu], pillow, scipy.
# The sneaker was cut with MATTE_MODEL=birefnet-general-lite and needed no fix.py.
set -e
cd "$(dirname "$0")"
slug=$1
rm -rf "work/$slug-fr" "work/$slug-cut" "work/$slug-cut2"
mkdir -p "work/$slug-fr"
ffmpeg -v error -y -i "src/$slug-turn.mp4" "work/$slug-fr/%04d.png"
python3 -I matte.py "work/$slug-fr" "work/$slug-cut" > /dev/null
python3 -I fix.py "$slug" $2
python3 -I pack.py "work/$slug-cut2" "$slug" ../../public/wardrobe/gen
