#!/bin/sh
# A generated 3D model to stage-ready points, in one go: sample it, colour it from the four
# views, clean its edges. Run from gen/new-clothes/:
#
#   [YAW=90] sh make-points.sh model.glb name front.jpg back.jpg side.jpg side.jpg
#
# YAW turns the model about the upright so it faces forward: Hunyuan's models need none, Tripo's
# come a quarter turn round and need 90 (the log's first views line shows a stretch near 1.7 if
# it is wrong).
#
# leaves work/<name>-clean.points (and a log, work/<name>.log), which pack-outfit.mjs packs:
#   node gen/new-clothes/pack-outfit.mjs gen/new-clothes/work/<name>-clean.points <outfit>_01
# (from the project folder, after deleting <outfit>_01 from both public/morph-*/meta.json)
set -e
glb=$1; name=$2; shift 2
{
  python3 -I -W ignore mesh-to-points.py "$glb" "work/$name.points" --count 4000000 --yaw "${YAW:-0}"
  python3 -I -W ignore project-views.py "work/$name.points" "work/$name-proj.points" "$@"
  python3 -I -W ignore clean-edges.py "work/$name-proj.points" "work/$name-clean.points"
  echo finished
} > "work/$name.log" 2>&1
