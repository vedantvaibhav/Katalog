# Packs cut-out frames into the hero's loop files, like gen/props/encode.sh: a 4:5 frame, 960 x 1200,
# the product in the middle; VP9 with alpha, HEVC with alpha, a WebP still. Prints where it sits.
#   python pack.py <cut dir> <slug> <out dir>
import sys, os, glob, subprocess
from PIL import Image
cut, slug, out = sys.argv[1:4]
fs = sorted(glob.glob(os.path.join(cut, '*.png')))[:-1]   # the last frame is the first again
box = None
for f in fs:
    a = Image.open(f).getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    box = a if box is None else (min(box[0], a[0]), min(box[1], a[1]), max(box[2], a[2]), max(box[3], a[3]))
W, H = Image.open(fs[0]).size
cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
# the 4:5 window that holds every frame's product with a little air
w = max((box[2] - box[0]) * 1.12, (box[3] - box[1]) * 1.12 * 0.8)
h = w / 0.8
work = os.path.join(cut, '..', slug + '-packed'); os.makedirs(work, exist_ok=True)
for i, f in enumerate(fs):
    im = Image.open(f)
    canvas = Image.new('RGBA', (round(w), round(h)), (0, 0, 0, 0))
    canvas.paste(im, (round(w / 2 - cx), round(h / 2 - cy)))
    canvas.resize((960, 1200), Image.LANCZOS).save(os.path.join(work, f'{i + 1:04d}.png'))
os.makedirs(out, exist_ok=True)
src = os.path.join(work, '%04d.png')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', src, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '34', '-row-mt', '1', '-an', f'{out}/{slug}.webm'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', src, '-c:v', 'hevc_videotoolbox', '-allow_sw', '1', '-alpha_quality', '0.8', '-q:v', '55', '-tag:v', 'hvc1', '-pix_fmt', 'bgra', '-an', f'{out}/{slug}.mp4'], check=True)
Image.open(os.path.join(work, '0001.png')).save(f'{out}/{slug}.webp', quality=88, method=6)
bx = ((box[1] - (cy - h / 2)) / h, (box[3] - (cy - h / 2)) / h, (box[0] - (cx - w / 2)) / w, (box[2] - (cx - w / 2)) / w)
print('frames', len(fs), 'box [top, bottom, left, right]', [round(v, 3) for v in bx])
