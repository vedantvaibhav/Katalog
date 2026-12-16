# Cuts the flat background out of a picture or a folder of frames (rembg; pip install "rembg[cpu]" pillow scipy).
# MATTE_MODEL picks the model: isnet-general-use (0.9 s a frame, the one used) or birefnet-general-lite
# (7 s a frame and several GB of memory: one at a time).
#   python matte.py <in file or dir> <out file or dir>
import sys, os, glob
os.environ.setdefault('U2NET_HOME', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work', 'models'))
from PIL import Image
from rembg import new_session, remove
src, dst = sys.argv[1], sys.argv[2]
ses = new_session(os.environ.get('MATTE_MODEL', 'isnet-general-use'), providers=['CPUExecutionProvider'])
def one(a, b):
    im = Image.open(a).convert('RGB')
    out = remove(im, session=ses, post_process_mask=False)
    out.save(b)
if os.path.isdir(src):
    os.makedirs(dst, exist_ok=True)
    fs = sorted(glob.glob(os.path.join(src, '*.png')) + glob.glob(os.path.join(src, '*.jpg')))
    for i, f in enumerate(fs):
        one(f, os.path.join(dst, os.path.splitext(os.path.basename(f))[0] + '.png'))
        if i % 20 == 0: print(i, '/', len(fs), flush=True)
else:
    one(src, dst)
