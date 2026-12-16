# Repairs see-through patches in cut-out frames. The video's background is one flat colour, so inside
# the product's outline a pixel that is not that colour is the product: make it solid. Products with
# real openings (a strap's loop, a handle) keep them, because the opening shows the background colour.
#   python fix.py <slug> [solid]     solid: the product has no openings, fill everything inside
import sys, os, glob
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
slug = sys.argv[1]; whole = len(sys.argv) > 2
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')
os.makedirs(f'{S}/{slug}-cut2', exist_ok=True)
for f in sorted(glob.glob(f'{S}/{slug}-cut/*.png')):
    name = os.path.basename(f)
    cut = Image.open(f)
    rgb = np.asarray(Image.open(f'{S}/{slug}-fr/{name}').convert('RGB')).astype(np.int16)
    a = np.asarray(cut.getchannel('A')).copy()
    border = np.concatenate([rgb[:16].reshape(-1, 3), rgb[-16:].reshape(-1, 3), rgb[:, :16].reshape(-1, 3), rgb[:, -16:].reshape(-1, 3)])
    d = np.abs(rgb - np.median(border, axis=0)).max(axis=2)
    solid = a > 20
    # specks the matte left out in the open
    lab, n = ndi.label(solid)
    if n > 1:
        sizes = ndi.sum(solid, lab, range(1, n + 1)); keep = 1 + int(np.argmax(sizes))
        a[(lab != keep) & solid] = 0; solid = lab == keep
    filled = ndi.binary_fill_holes(solid)
    obj = filled if whole else (solid | (filled & (d > 10)))
    obj = ndi.binary_opening(obj, iterations=1)
    inside = ndi.binary_erosion(obj, iterations=3)
    force = inside if whole else (inside & (d > 10))
    a[force] = 255
    out = np.dstack([rgb.astype(np.uint8), a])
    Image.fromarray(out).save(f'{S}/{slug}-cut2/{name}')
