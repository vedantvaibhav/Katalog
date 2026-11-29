# Step 1 of putting a generated 3D model on the stage: sample its surface into coloured points.
#
#   python3 gen/new-clothes/mesh-to-points.py model.glb out.points [--count 2400000] [--height 1.84]
#                                                                   [--yaw 0] [--views 120] [--preview out.png]
#
# Reads a GLB (triangles, a base colour texture or colour, the node transforms), stands it in the
# figure frame the captures use (metres, Y up, facing +Z, feet on y = 0, centred on x = z = 0,
# the given height), and scatters points over the surface, more where there is more area. Each
# point keeps its position, its surface normal and the texture's colour there.
#
# out.points is read by pack-outfit.mjs: a little JSON header, then float32 positions (xyz),
# float32 normals (xyz) and uint8 colours (rgb), one after another.
import json, struct, sys, io, math, site, argparse
site.addsitedir(site.getusersitepackages())
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('glb'); ap.add_argument('out')
ap.add_argument('--count', type=int, default=2400000)
ap.add_argument('--height', type=float, default=1.84)
ap.add_argument('--yaw', type=float, default=0.0, help='extra turn about +Y, degrees, so the figure faces +Z')
ap.add_argument('--preview', default=None)
ap.add_argument('--min-views', type=int, default=3)
ap.add_argument('--views', type=int, default=120, help='directions to check visibility from; 0 keeps every point')
args = ap.parse_args()

data = open(args.glb, 'rb').read()
assert data[:4] == b'glTF', 'not a GLB'
jlen = struct.unpack('<I', data[12:16])[0]
gl = json.loads(data[20:20 + jlen])
off = 20 + jlen
blen = struct.unpack('<I', data[off:off + 4])[0]
binc = data[off + 8:off + 8 + blen]

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def accessor(i):
    a = gl['accessors'][i]
    bv = gl['bufferViews'][a['bufferView']]
    dt = np.dtype(CT[a['componentType']])
    n, k = a['count'], NC[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', dt.itemsize * k)
    if stride == dt.itemsize * k:
        arr = np.frombuffer(binc, dtype=dt, count=n * k, offset=start).reshape(n, k)
    else:
        raw = np.frombuffer(binc, dtype=np.uint8, count=stride * (n - 1) + dt.itemsize * k, offset=start)
        arr = np.lib.stride_tricks.as_strided(raw, shape=(n, dt.itemsize * k), strides=(stride, 1)).copy().view(dt).reshape(n, k)
    arr = arr.astype(np.float64)
    if a.get('normalized'):
        arr /= np.iinfo(dt).max
    return arr

def image(i):
    img = gl['images'][i]
    bv = gl['bufferViews'][img['bufferView']]
    b = binc[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    return np.asarray(Image.open(io.BytesIO(b)).convert('RGB'), dtype=np.float64) / 255.0

def quat_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

def node_matrix(nd):
    if 'matrix' in nd:
        return np.array(nd['matrix'], dtype=np.float64).reshape(4, 4).T
    m = np.eye(4)
    s = np.diag(nd.get('scale', [1, 1, 1]) + [1])
    r = np.eye(4); r[:3, :3] = quat_mat(nd.get('rotation', [0, 0, 0, 1]))
    t = np.eye(4); t[:3, 3] = nd.get('translation', [0, 0, 0])
    return t @ r @ s

# every triangle of every primitive, in world space, with its uv and its texture
tris, uvs, texs, colours = [], [], [], []
def walk(ni, parent):
    nd = gl['nodes'][ni]
    m = parent @ node_matrix(nd)
    if 'mesh' in nd:
        for prim in gl['meshes'][nd['mesh']]['primitives']:
            if prim.get('mode', 4) != 4:
                continue
            p = accessor(prim['attributes']['POSITION'])
            p = (np.c_[p, np.ones(len(p))] @ m.T)[:, :3]
            idx = accessor(prim['indices']).astype(np.int64).ravel() if 'indices' in prim else np.arange(len(p))
            idx = idx.reshape(-1, 3)
            tris.append(p[idx])
            mat = gl['materials'][prim['material']] if 'material' in prim else {}
            pbr = mat.get('pbrMetallicRoughness', {})
            factor = np.array(pbr.get('baseColorFactor', [1, 1, 1, 1])[:3])
            if 'baseColorTexture' in pbr and 'TEXCOORD_0' in prim['attributes']:
                uv = accessor(prim['attributes']['TEXCOORD_0'])
                uvs.append(uv[idx])
                texs.append((image(gl['textures'][pbr['baseColorTexture']['index']]['source']), factor))
            else:
                uvs.append(None)
                texs.append((None, factor))
    for c in nd.get('children', []):
        walk(c, m)

scene = gl['scenes'][gl.get('scene', 0)]
for ni in scene['nodes']:
    walk(ni, np.eye(4))

# ---- stand it in the figure frame -------------------------------------------------------------
allp = np.concatenate([t.reshape(-1, 3) for t in tris])
yaw = math.radians(args.yaw)
R = np.array([[math.cos(yaw), 0, math.sin(yaw)], [0, 1, 0], [-math.sin(yaw), 0, math.cos(yaw)]])
lo, hi = allp.min(0), allp.max(0)
scale = args.height / (hi[1] - lo[1])
def place(p):
    q = (p - [0, lo[1], 0]) @ R.T * scale
    return q
allq = place(allp)
# centre on the body: the middle of the points between knee and chest height
band = allq[(allq[:, 1] > 0.5) & (allq[:, 1] < 1.3)]
centre = np.array([np.median(band[:, 0]), 0.0, np.median(band[:, 2])])

# ---- scatter points over the surface ---------------------------------------------------------
areas, groups = [], []
for g, t in enumerate(tris):
    q = place(t.reshape(-1, 3)).reshape(-1, 3, 3) - centre
    tris[g] = q
    a = 0.5 * np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1)
    areas.append(a)
total = sum(a.sum() for a in areas)
rng = np.random.default_rng(7)
P, N, C = [], [], []
for g, t in enumerate(tris):
    a = areas[g]
    k = int(round(args.count * a.sum() / total))
    if k == 0:
        continue
    pick = rng.choice(len(t), size=k, p=a / a.sum())
    r1, r2 = rng.random(k), rng.random(k)
    s = np.sqrt(r1)
    w0, w1, w2 = 1 - s, s * (1 - r2), s * r2
    tri = t[pick]
    p = tri[:, 0] * w0[:, None] + tri[:, 1] * w1[:, None] + tri[:, 2] * w2[:, None]
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    tex, factor = texs[g]
    if tex is not None:
        uvv = uvs[g][pick]
        uu = uvv[:, 0, 0] * w0 + uvv[:, 1, 0] * w1 + uvv[:, 2, 0] * w2
        vv = uvv[:, 0, 1] * w0 + uvv[:, 1, 1] * w1 + uvv[:, 2, 1] * w2
        h, w = tex.shape[:2]
        # bilinear, wrapping
        x = (uu % 1.0) * w - 0.5; y = (vv % 1.0) * h - 0.5
        x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
        fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
        x0 %= w; y0 %= h; x1 = (x0 + 1) % w; y1 = (y0 + 1) % h
        col = (tex[y0, x0] * (1 - fx) * (1 - fy) + tex[y0, x1] * fx * (1 - fy) +
               tex[y1, x0] * (1 - fx) * fy + tex[y1, x1] * fx * fy) * factor
    else:
        col = np.tile(factor, (k, 1))
    P.append(p); N.append(n); C.append(col)
P = np.concatenate(P).astype(np.float32)
N = np.concatenate(N).astype(np.float32)
C = (np.clip(np.concatenate(C), 0, 1) * 255 + 0.5).astype(np.uint8)
sampled = len(P)

# ---- keep only what can be seen from outside --------------------------------------------------
# A generated model is full of surface nobody sees: the tee under the jacket, the inside of the
# jacket, the body under the clothes. On the stage those points show through the gaps between
# the discs in front of them as specks, and they take slots the visible surface could use. So
# look at the figure from directions all round it (not from under the floor), keep a depth map
# from each, and keep a point only if it is at the front in several of them (--min-views): the
# inside of an open jacket can be glimpsed through the opening from a direction or two, and
# kept, it frays the jacket's edges and dots the tee.
if args.views:
    PIX = 0.0015
    k = np.arange(args.views) + 0.5
    phi = np.arccos(1 - 2 * k / args.views); theta = np.pi * (1 + 5 ** 0.5) * k
    dirs = np.c_[np.sin(phi) * np.cos(theta), np.cos(phi), np.sin(phi) * np.sin(theta)]
    dirs = dirs[dirs[:, 1] > -0.35]
    seen = np.zeros(len(P), np.uint8)
    from_behind = np.zeros(len(P), np.uint8)
    N64 = N.astype(np.float64)
    P64 = P.astype(np.float64)
    for d in dirs:
        a = np.cross(d, [0, 1, 0]) if abs(d[1]) < 0.99 else np.cross(d, [1, 0, 0])
        a /= np.linalg.norm(a); b = np.cross(d, a)
        u = P64 @ a; v = P64 @ b; depth = P64 @ d
        iu = np.floor((u - u.min()) / PIX).astype(np.int64); iv = np.floor((v - v.min()) / PIX).astype(np.int64)
        W, H = iu.max() + 3, iv.max() + 3
        iu += 1; iv += 1
        zb = np.full(W * H, -np.inf)
        np.maximum.at(zb, iv * W + iu, depth)
        zb = zb.reshape(H, W)
        # close the gaps between points: the front at a pixel is the nearest of it and its neighbours
        front = zb.copy()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                front = np.maximum(front, np.roll(np.roll(zb, dy, 0), dx, 1))
        visible = depth >= front[iv, iu] - 0.004
        seen += visible
        from_behind += visible & (N64 @ d < -0.05)
    keep = seen >= args.min_views
    # the inside of a garment: a point seen mostly from behind its own surface. The models texture
    # it pale, where real cloth is the same colour inside; it takes the colour of the outside
    # fabric beside it (the 4 mm around it, points seen from the front)
    inside = keep & (from_behind * 2 > seen)
    P, N, C, inside = P[keep], N[keep], C[keep], inside[keep]
    v4 = np.floor(P / 0.004).astype(np.int64); v4 -= v4.min(0)
    k4 = (v4[:, 0] * (v4[:, 1].max() + 1) + v4[:, 1]) * (v4[:, 2].max() + 1) + v4[:, 2]
    outside_keys = k4[~inside]
    order = np.argsort(outside_keys, kind='stable')
    sk = outside_keys[order]
    at = np.searchsorted(sk, k4[inside])
    found = (at < len(sk)) & (sk[np.minimum(at, len(sk) - 1)] == k4[inside])
    idx_inside = np.nonzero(inside)[0]
    outside_idx = np.nonzero(~inside)[0][order]
    C[idx_inside[found]] = C[outside_idx[at[found]]]
    print(f"inside faces: {inside.sum()} points, {found.sum()} given the outside's colour")
    print(f"visible from outside: {keep.sum()} of {sampled} points ({keep.mean() * 100:.0f}%), from {len(dirs)} directions")

# ---- clean colour specks ------------------------------------------------------------------------
# The generated texture bleeds a little across its seams (blue dots on the tee, pale ones on the
# jacket). In each 4 mm cube, a point far from the cube's median colour takes the median.
vox = np.floor(P / 0.004).astype(np.int64)
vox -= vox.min(0)
key = (vox[:, 0] * (vox[:, 1].max() + 1) + vox[:, 1]) * (vox[:, 2].max() + 1) + vox[:, 2]
uniq, inv, counts = np.unique(key, return_inverse=True, return_counts=True)
med = np.zeros((len(uniq), 3))
for ch in range(3):
    order = np.lexsort((C[:, ch], inv))
    starts = np.r_[0, np.cumsum(counts)[:-1]]
    med[:, ch] = C[order[starts + counts // 2], ch]
off_colour = (np.abs(C.astype(np.int32) - med[inv]).sum(1) > 45) & (counts[inv] >= 5)
C[off_colour] = med[inv][off_colour].astype(np.uint8)
print(f"colour specks cleaned: {off_colour.sum()} points ({off_colour.mean() * 100:.1f}%)")

area = total * len(P) / sampled
head = {'count': int(len(P)), 'area': float(area), 'height': args.height, 'source': args.glb.split('/')[-1]}
hb = json.dumps(head).encode()
with open(args.out, 'wb') as f:
    f.write(struct.pack('<I', len(hb))); f.write(hb)
    f.write(P.tobytes()); f.write(N.tobytes()); f.write(C.tobytes())
print(f"{len(P)} points over {area:.2f} m2 of visible surface, about {math.sqrt(area / len(P)) * 1000:.2f} mm apart; "
      f"x {P[:,0].min():.3f}..{P[:,0].max():.3f}  y {P[:,1].min():.3f}..{P[:,1].max():.3f}  z {P[:,2].min():.3f}..{P[:,2].max():.3f}")

if args.preview:
    # front (looking down -Z) and side (looking down -X) views, nearest point wins
    W, H = 500, 1000
    img = np.full((H, W * 2, 3), 235, np.uint8)
    for view in range(2):
        a = 0 if view == 0 else 2
        depth = P[:, 2] if view == 0 else -P[:, 0]
        u = ((P[:, a] if view == 0 else -P[:, 2]) / 0.5 * 0.5 + 0.5) * W
        v = (1 - P[:, 1] / 2.0) * H
        order = np.argsort(depth)
        uu = np.clip(u[order].astype(int), 0, W - 1) + view * W
        vv = np.clip(v[order].astype(int), 0, H - 1)
        img[vv, uu] = C[order]
    Image.fromarray(img).save(args.preview)
