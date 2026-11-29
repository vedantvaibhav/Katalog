# Step 1b of putting a generated outfit on the stage: take its colour from the generated views.
#
#   python3 -I -W ignore gen/new-clothes/project-views.py in.points out.points front.jpg back.jpg side1.jpg side2.jpg
#                                                          [--debug dir] [--preview out.png]
#
# The 3D model's own texture is soft: Hunyuan rebuilds it from the four views at a lower
# resolution, and where garments meet (a jacket's open front over the tee) it smears one into the
# other. The views themselves are crisp, 1536 x 2752 with the figure about 2500 pixels tall, a
# pixel to every 0.7 mm. So each point looks itself up in the views it faces.
#
# For each view: the figure is cut out of the plain grey background, the points' silhouette is
# fitted to it (scale, stretch and offset; for a side view, which way it faces), and a depth map
# says which points are at the front there. A point takes the views' colours where it is seen,
# each weighted by how squarely it faces that view, so the views hand over gently where a surface
# turns from one to the next. Where no view sees a point squarely (the tops of the shoulders,
# under the arms) it keeps the model's texture. Each side and back view is first evened out to
# the front's brightness and colour, where they overlap.
import json, struct, sys, math, site, argparse, os
site.addsitedir(site.getusersitepackages())
import numpy as np
from PIL import Image
from scipy import ndimage

ap = argparse.ArgumentParser()
ap.add_argument('points'); ap.add_argument('out')
ap.add_argument('views', nargs=4, help='front, back, and the two side views (either order)')
ap.add_argument('--debug', default=None)
ap.add_argument('--preview', default=None)
ap.add_argument('--power', type=float, default=4.0, help='how sharply a view hands over as a surface turns away')
ap.add_argument('--texture', type=float, default=0.02, help="the model texture's weight against the views")
ap.add_argument('--erode', type=int, default=4, help='pixels kept clear of the figure outline in a view')
args = ap.parse_args()

# ---- the points -------------------------------------------------------------------------------
raw = open(args.points, 'rb').read()
hl = struct.unpack('<I', raw[:4])[0]
head = json.loads(raw[4:4 + hl])
n = head['count']
o = 4 + hl
P = np.frombuffer(raw, np.float32, n * 3, o).reshape(n, 3).astype(np.float64); o += n * 12
N = np.frombuffer(raw, np.float32, n * 3, o).reshape(n, 3).astype(np.float64); o += n * 12
C = np.frombuffer(raw, np.uint8, n * 3, o).reshape(n, 3).copy()
top = np.percentile(P[:, 1], 99.95)

# ---- a view: the figure cut out of its background -----------------------------------------------
def cutout(img):
    a = img.astype(np.float64)
    H, W, _ = a.shape
    # the backdrop is a soft gradient with a vignette: fit a smooth surface to what is backdrop,
    # starting from the margins, then cut out what differs from it. A pale mannequin head against
    # a pale backdrop can be lost (the suit's side views): estimating the backdrop locally or
    # cutting closer to its grain was tried, and took in the halo round the figure instead
    yy, xx = np.mgrid[0:H:8, 0:W:8]
    sub = a[::8, ::8]
    x = xx / W - 0.5; y = yy / H - 0.5
    basis = np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, y ** 3, x * x * y, x * y * y], -1).reshape(-1, 10)
    flat = sub.reshape(-1, 3)
    use = ((xx < W * 0.08) | (xx > W * 0.92) | (yy < H * 0.03)).ravel()
    for _ in range(4):
        coef, *_ = np.linalg.lstsq(basis[use], flat[use], rcond=None)
        use = np.abs(flat - basis @ coef).sum(1) < 14
    Y, X = np.mgrid[0:H, 0:W]
    x = X / W - 0.5; y = Y / H - 0.5
    bg = np.zeros_like(a)
    for k, t in enumerate([np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, y ** 3, x * x * y, x * y * y]):
        bg += t[..., None] * coef[k]
    m = np.abs(a - bg).sum(2) > 24
    m = ndimage.binary_opening(m, iterations=2)
    lab, k = ndimage.label(m)
    if k > 1:
        sizes = ndimage.sum(m, lab, range(1, k + 1))
        m = lab == (np.argmax(sizes) + 1)
    m = ndimage.binary_closing(m, iterations=3)
    m = ndimage.binary_fill_holes(m)
    return m

# a camera: d points from the figure towards the camera, r is the image's right, y is up
CAMS = {
    'front': [(np.array([0, 0, 1.0]), np.array([1.0, 0, 0]))],
    'back': [(np.array([0, 0, -1.0]), np.array([-1.0, 0, 0]))],
    'side': [(np.array([-1.0, 0, 0]), np.array([0, 0, 1.0])),   # facing the image's right edge
             (np.array([1.0, 0, 0]), np.array([0, 0, -1.0]))],  # facing its left edge
}

rng = np.random.default_rng(3)
fitpick = rng.choice(n, size=min(n, 500000), replace=False)
Q = 4  # the fit runs at a quarter of the views' resolution

def silhouette(u, v, sx, sy, tx, ty, H, W):
    px = ((tx + sx * u) / Q).astype(np.int64)
    py = ((ty - sy * v) / Q).astype(np.int64)
    ok = (px >= 0) & (px < W) & (py >= 0) & (py < H)
    m = np.zeros((H, W), bool)
    m[py[ok], px[ok]] = True
    return ndimage.binary_closing(m, iterations=1)

def fit(mask, d, r, s0=None):
    # s0: the front view's pixels per metre. The front's own outline gives its scale (its head cuts
    # out cleanly); the others are held within 3% of it, as the views are all framed alike, because
    # a pale head against a pale backdrop does not always cut out and the scale would drift
    H, W = mask.shape
    mq = mask[::Q, ::Q]
    Hq, Wq = mq.shape
    u = P[fitpick] @ r; v = P[fitpick, 1]
    rows = np.nonzero(mask.any(1))[0]
    s = s0 if s0 else (rows.max() - rows.min()) / top
    lo = int(rows.max() - 0.6 * s); hi = int(rows.max() - 0.3 * s)
    cols = np.nonzero(mask[lo:hi].any(0))[0]
    band = (v > 0.3) & (v < 0.6)
    p = dict(s=s, a=1.0, tx=(cols.min() + cols.max()) / 2 - s * (u[band].min() + u[band].max()) / 2, ty=rows.max())
    def iou(q):
        if s0 and (abs(q['s'] / s0 - 1) > 0.03 or abs(q['a'] - 1) > 0.15):
            return -1
        sm = silhouette(u, v, q['s'] * q['a'], q['s'], q['tx'], q['ty'], Hq, Wq)
        return (sm & mq).sum() / max((sm | mq).sum(), 1)
    best = iou(p)
    steps = dict(s=0.02 * s, a=0.02, tx=16.0, ty=16.0)
    for _ in range(6):
        improved = True
        while improved:
            improved = False
            for k in ('s', 'a', 'tx', 'ty'):
                for sign in (-1, 1):
                    q = dict(p); q[k] += sign * steps[k]
                    val = iou(q)
                    if val > best + 1e-5:
                        p, best, improved = q, val, True
        steps = {k: v / 2 for k, v in steps.items()}
    return p, best

def bilinear(img, x, y):
    H, W, _ = img.shape
    x = np.clip(x, 0, W - 1.001); y = np.clip(y, 0, H - 1.001)
    x0 = np.floor(x).astype(np.int64); y0 = np.floor(y).astype(np.int64)
    fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) +
            img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)

def front_of(d, r):
    # which points are at the front from this direction: a depth map on a 1.5 mm grid, its gaps
    # closed with each pixel's neighbours, as the sampler does
    PIX = 0.0015
    u = P @ r; v = P[:, 1]; depth = P @ d
    iu = np.floor((u - u.min()) / PIX).astype(np.int64) + 1
    iv = np.floor((v - v.min()) / PIX).astype(np.int64) + 1
    W, H = iu.max() + 2, iv.max() + 2
    zb = np.full(W * H, -np.inf)
    np.maximum.at(zb, iv * W + iu, depth)
    zb = zb.reshape(H, W)
    fr = ndimage.maximum_filter(zb, size=3)
    return depth >= fr[iv, iu] - 0.004

views = []
for i, path in enumerate(args.views):
    img = np.asarray(Image.open(path).convert('RGB'))
    mask = cutout(img)
    kind = 'front' if i == 0 else 'back' if i == 1 else 'side'
    fits = [(fit(mask, d, r, views[0]['p']['s'] if views else None), d, r) for d, r in CAMS[kind]]
    (p, score), d, r = max(fits, key=lambda f: f[0][1])
    facing = '' if kind != 'side' else (' (seen from the figure\'s right)' if d[0] < 0 else ' (seen from the figure\'s left)')
    print(f"{os.path.basename(path)}: {kind}{facing}, outline match {score:.3f}, {p['s'] / 1000:.3f} px/mm, stretch {p['a']:.3f}")
    views.append(dict(path=path, img=img.astype(np.float64), mask=mask, p=p, d=d, r=r, kind=kind))

# ---- line each view up with the points, locally -------------------------------------------------
# The fitted outline is right to a few pixels overall, but the model is a rebuilding of the views,
# not the views themselves: a hem or a jacket's edge sits a few millimetres off where the photo has
# it, and its colour would land on the wrong side. So the points are drawn in their own colours as
# the view sees them, and each 32 px block of that drawing is matched against the photo nearby;
# the shifts found, smoothed, move where each point looks.
def draw(colours, x, y, use, H, W):
    k = np.nonzero(use)[0]
    xs = np.r_[x[k], x[k] + 1, x[k], x[k] + 1].astype(np.int64)
    ys = np.r_[y[k], y[k], y[k] + 1, y[k] + 1].astype(np.int64)
    kk = np.r_[k, k, k, k]
    ok = (xs >= 0) & (xs < W) & (ys >= 0) & (ys < H)
    xs, ys, kk = xs[ok], ys[ok], kk[ok]
    order = np.argsort(DEPTH[kk], kind='stable')
    img = np.zeros((H, W, 3)); valid = np.zeros((H, W), bool)
    img[ys[order], xs[order]] = colours[kk[order]]
    valid[ys[order], xs[order]] = True
    return img, valid

def luma(a):
    return a @ np.array([0.299, 0.587, 0.114])

from numpy.lib.stride_tricks import sliding_window_view as swv

def search(lr, lp, cy, cx, half, oy, ox, R):
    # the offset within +-R of (oy, ox) where the photo best matches the drawing's window
    # centred at (cy, cx), by normalised cross-correlation; None if out of bounds
    y0, x0 = cy - half, cx - half
    py0, px0 = y0 + oy - R, x0 + ox - R
    if y0 < 0 or x0 < 0 or py0 < 0 or px0 < 0 or y0 + 2 * half > lr.shape[0] or x0 + 2 * half > lr.shape[1] \
            or py0 + 2 * half + 2 * R > lp.shape[0] or px0 + 2 * half + 2 * R > lp.shape[1]:
        return None
    t = lr[y0:y0 + 2 * half, x0:x0 + 2 * half]
    t = (t - t.mean()) / (t.std() + 1e-6)
    win = swv(lp[py0:py0 + 2 * half + 2 * R, px0:px0 + 2 * half + 2 * R], t.shape)
    mu = win.mean((2, 3)); sd = win.std((2, 3)) + 1e-6
    ncc = ((win - mu[..., None, None]) * t).mean((2, 3)) / sd
    a, b = np.unravel_index(np.argmax(ncc), ncc.shape)
    return oy + a - R, ox + b - R, ncc[a, b]

def shifts(render, valid, photo, mask, B=32):
    # block matching coarse to fine: a quarter of the resolution with a 64 px window searching
    # +-40 px, then half and full resolution +-2 px around what was found
    H, W = valid.shape
    # fill the drawing's pinholes from the nearest drawn pixel
    idx = ndimage.distance_transform_edt(~valid, return_distances=False, return_indices=True)
    render = render[idx[0], idx[1]]
    valid = ndimage.binary_closing(valid, iterations=2)
    lr = ndimage.gaussian_filter(luma(render), 1.0)
    lp = ndimage.gaussian_filter(luma(photo), 1.5)
    pyr = [(lr, lp)]
    for _ in range(2):
        a, b = pyr[-1]
        pyr.append((ndimage.zoom(ndimage.gaussian_filter(a, 1), 0.5, order=1),
                    ndimage.zoom(ndimage.gaussian_filter(b, 1), 0.5, order=1)))
    gy, gx = np.mgrid[B // 2:H - B // 2:B, B // 2:W - B // 2:B]
    dx = np.full(gy.shape, np.nan); dy = np.full(gy.shape, np.nan)
    v4 = valid[::4, ::4]
    for (i, j), cy in np.ndenumerate(gy):
        cx = gx[i, j]
        if not mask[cy, cx] or v4[max(cy // 4 - 8, 0):cy // 4 + 8, max(cx // 4 - 8, 0):cx // 4 + 8].mean() < 0.7:
            continue
        l4r = pyr[2][0][max(cy // 4 - 8, 0):cy // 4 + 8, max(cx // 4 - 8, 0):cx // 4 + 8]
        if l4r.std() < 2.5:
            continue  # plain cloth: nothing to line up by
        r = search(pyr[2][0], pyr[2][1], cy // 4, cx // 4, 8, 0, 0, 10)
        if r is None or r[2] < 0.5:
            continue
        oy, ox = 2 * r[0], 2 * r[1]
        r = search(pyr[1][0], pyr[1][1], cy // 2, cx // 2, 12, oy, ox, 2)
        if r is None:
            continue
        r = search(lr, lp, cy, cx, 20, 2 * r[0], 2 * r[1], 2)
        if r is None or r[2] < 0.5:
            continue
        dy[i, j], dx[i, j] = r[0], r[1]
    found = ~np.isnan(dx)
    if not found.any():
        return gy, gx, np.zeros(gy.shape), np.zeros(gy.shape), 0.0
    # a stray match is put right by its neighbours; blocks with nothing to go by take the nearest
    # block that had; then smooth
    near = ndimage.distance_transform_edt(~found, return_distances=False, return_indices=True)
    for f in (dx, dy):
        f[:] = f[near[0], near[1]]
        med = ndimage.median_filter(f, size=5)
        bad = np.abs(f - med) > 3
        f[bad] = med[bad]
        f[:] = ndimage.gaussian_filter(f, 1.0)
    return gy, gx, dx, dy, found[mask[gy, gx]].mean()

# ---- each view's colour for each point --------------------------------------------------------
cols, weights = [], []
for vw in views:
    p, d, r = vw['p'], vw['d'], vw['r']
    x = p['tx'] + p['s'] * p['a'] * (P @ r)
    y = p['ty'] - p['s'] * P[:, 1]
    H, W = vw['mask'].shape
    seen = front_of(d, r)
    facing = np.abs(N @ d)
    DEPTH = P @ d
    render, valid = draw(C.astype(np.float64), x, y, seen & (facing > 0.2), H, W)
    gy, gx, dx, dy, share = shifts(render, valid, vw['img'], vw['mask'])
    coords = np.stack([(y - gy[0, 0]) / 32, (x - gx[0, 0]) / 32])
    sx = ndimage.map_coordinates(dx, coords, order=1, mode='nearest')
    sy = ndimage.map_coordinates(dy, coords, order=1, mode='nearest')
    x, y = x + sx, y + sy
    inner = ndimage.binary_erosion(vw['mask'], iterations=args.erode)
    xi = np.clip(np.round(x).astype(np.int64), 0, W - 1); yi = np.clip(np.round(y).astype(np.int64), 0, H - 1)
    inside = inner[yi, xi]
    w = np.where(seen & inside, facing ** args.power, 0.0)
    cols.append(bilinear(vw['img'], x, y)); weights.append(w)
    vw['x'], vw['y'] = x, y
    print(f"  {os.path.basename(vw['path'])}: {np.mean(w > 0.05) * 100:.0f}% of points seen squarely enough; "
          f"lined up by {share * 100:.0f}% of blocks, shifts up to {np.abs(np.r_[dx.ravel(), dy.ravel()]).max():.0f} px")

# even out each view against the model's texture (one colour scheme all round) on the points it
# sees squarely, then keep the front's own look: the others are matched to it through the texture
# (brightness only, from each point's own ratio: a colour shift per channel was tried and turned
# the pale mannequin head blue)
gains = []
lt = luma(C.astype(np.float64))
for c, w in zip(cols, weights):
    lv = luma(c)
    sq = (w > 0.3) & (lt > 40) & (lv > 40)
    gains.append(np.exp(np.median(np.log(lt[sq]) - np.log(lv[sq]))))
for k in range(4):
    g = float(np.clip(gains[k] / gains[0], 0.85, 1.18))
    cols[k] = cols[k] * g
    if k:
        print(f"  {os.path.basename(views[k]['path'])} evened to the front: x{g:.3f}")

# a view's colour that is plainly another garment's is a point the alignment missed (the tee's white
# landing on the jacket's edge, the jacket's blue on the tee): it gives way to the other views, or
# to the model's own colour. Plainly another garment's: a different hue, or two and a half times
# lighter or darker; folds, stitching, buttons and shading in the photos stay well inside that.
Cf = C.astype(np.float64)
def chroma(c):
    return c / (c.sum(1, keepdims=True) + 30)
ct, lt = chroma(Cf), np.log(luma(Cf) + 20)
# for clean-edges.py: what the views alone say of each point, before the model's texture is asked
# (beside an edge the texture is the one that is wrong, and that step judges by the shape instead)
raw = sum(weights)
np.save(args.out + '.raw.npy', raw.astype(np.float32))
np.save(args.out + '.viewc.npy', np.clip(sum(c * w[:, None] for c, w in zip(cols, weights)) / np.maximum(raw, 1e-6)[:, None] + 0.5, 0, 255).astype(np.uint8))
wtex = np.full(n, args.texture)
for k in range(4):
    dc = np.abs(chroma(cols[k]) - ct).sum(1)
    dl = np.abs(np.log(luma(cols[k]) + 20) - lt)
    agree = np.exp(-(dc / 0.15) ** 2) * np.exp(-(dl / 0.8) ** 2)
    print(f"  {os.path.basename(views[k]['path'])}: {np.mean(agree[weights[k] > 0.05] < 0.3) * 100:.1f}% of its points set aside")
    wtex += weights[k] * (1 - agree)  # what a view gives up goes to the model's own colour
    weights[k] = weights[k] * agree

wsum = sum(weights) + wtex
acc = sum(c * w[:, None] for c, w in zip(cols, weights)) + C.astype(np.float64) * wtex[:, None]
newC = np.clip(acc / wsum[:, None], 0, 255)
from_views = sum(weights) > wtex
print(f"coloured from the views: {from_views.mean() * 100:.0f}% of points; the rest keep the model's texture")

# how squarely the views saw each point, for clean-edges.py (the next step), which colours the
# points they did not see
np.save(args.out + '.seen.npy', sum(weights).astype(np.float32))
C2 = (newC + 0.5).astype(np.uint8)

head['source'] = head.get('source', '') + ' + views'
hb = json.dumps(head).encode()
with open(args.out, 'wb') as f:
    f.write(struct.pack('<I', len(hb))); f.write(hb)
    f.write(P.astype(np.float32).tobytes()); f.write(N.astype(np.float32).tobytes()); f.write(C2.tobytes())

def render(colours, d, r, scale=500, W=600, H=1000):
    # straight-on view, each point a 2 x 2 pixel square, nearest wins
    global DEPTH
    DEPTH = P @ d
    x = P @ r * scale + W / 2; y = (top + 0.04 - P[:, 1]) * scale
    img, valid = draw(colours.astype(np.float64), x, y, np.ones(n, bool), H, W)
    img[~valid] = 235
    return img.astype(np.uint8)

if args.preview:
    tiles = []
    for vw in views:
        tiles.append(render(C, vw['d'], vw['r']))
        tiles.append(render(C2, vw['d'], vw['r']))
    Image.fromarray(np.concatenate(tiles, 1)).save(args.preview)
    # and the chest from the front at the views' own resolution, before and after
    vw = views[0]
    a = render(C, vw['d'], vw['r'], scale=1100, W=700, H=1200)[150:850]
    b = render(C2, vw['d'], vw['r'], scale=1100, W=700, H=1200)[150:850]
    Image.fromarray(np.concatenate([a, b], 1)).save(args.preview.replace('.png', '-chest.png'))

if args.debug:
    os.makedirs(args.debug, exist_ok=True)
    for vw in views:
        # the view with the fitted outline of the points drawn over it
        img = vw['img'].astype(np.uint8).copy()
        H, W = vw['mask'].shape
        sil = np.zeros((H, W), bool)
        xi = np.round(vw['x']).astype(np.int64); yi = np.round(vw['y']).astype(np.int64)
        ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
        sil[yi[ok], xi[ok]] = True
        sil = ndimage.binary_closing(sil, iterations=2)
        edge = sil ^ ndimage.binary_erosion(sil)
        medge = vw['mask'] ^ ndimage.binary_erosion(vw['mask'])
        img[ndimage.binary_dilation(medge)] = [0, 160, 255]
        img[ndimage.binary_dilation(edge)] = [255, 40, 40]
        Image.fromarray(img).save(os.path.join(args.debug, os.path.basename(vw['path']).replace('.jpg', '-fit.jpg')), quality=88)
