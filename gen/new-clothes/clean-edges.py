# Step 1c of putting a generated outfit on the stage: clean edges, by the shape.
#
#   python3 -I -W ignore gen/new-clothes/clean-edges.py in.points out.points
#
# in.points comes from project-views.py, with three files beside it: .seen.npy (how squarely the
# views saw each point, where they agreed with the model's texture), .raw.npy (the same before the
# texture was asked) and .viewc.npy (the views' colour alone). Along every jacket edge, hem and
# collar that step leaves a band a centimetre wide badly coloured, and on the stage, looked at
# from a little to one side, it was a pale ragged fringe:
#
# - Beside an edge the model's texture smears one garment into the other, so the views' true
#   colour there "disagrees" and was set aside for the smear.
# - The generated model is one skin: where a jacket hangs open over a tee it joins the jacket's
#   edge to the tee with a wall about 12 mm deep, and it does the same under a hem, round a
#   collar, at a cuff. No view looks at a wall, and the texture is patches of both garments.
#
# The shape knows better than the texture which garment a point is: the jacket's surface is a
# layer 12 mm above the tee's, with the wall between. So:
#
# - A point the views' colour was set aside for, or that they barely saw, or that lies within 2 mm
#   of a wall, is judged against the well-coloured points on its own layer nearby (level with it,
#   along the way the surface faces). If the views' colour is that garment's, on a flat piece of
#   it, it gets it back; if not, it takes its layer's colour.
# - A point with no layer level with it is on a wall, or on the turn of an edge into one: it takes
#   the colour of the layer on top (a real jacket shows its own inside there), darker the deeper
#   it sits under the edge. A wall is also known by its normal: it turns sharply away from the
#   way the surface around it faces.
#   Within 7 mm of a wall 3 mm deep or more the views' colour is not used at all (a view is up
#   to 4 mm out along such an edge), and a deep wall (25 mm under a bomber's puffed edge) has the
#   colour found at its top handed down it.
# - A point the views saw only at a slant (a collar's top, a shoulder's) takes, the more slantwise
#   it was seen, its layer's even colour: what a view lays on such a surface is stretched and
#   blotched.
# - Last, single stray points of the wrong colour take the colour round them.
import json, struct, sys, site, argparse
site.addsitedir(site.getusersitepackages())
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

ap = argparse.ArgumentParser()
ap.add_argument('points'); ap.add_argument('out')
ap.add_argument('--reach', type=float, default=0.02, help='how far a point looks for its layer, or a wall for the layer on top, metres')
ap.add_argument('--shade', type=float, default=0.38, help='how much darker the foot of a wall is than its top')
args = ap.parse_args()

raw = open(args.points, 'rb').read()
hl = struct.unpack('<I', raw[:4])[0]
head = json.loads(raw[4:4 + hl])
n = head['count']
o = 4 + hl
P = np.frombuffer(raw, np.float32, n * 3, o).reshape(n, 3).astype(np.float64); o += n * 12
N = np.frombuffer(raw, np.float32, n * 3, o).reshape(n, 3).astype(np.float64); o += n * 12
C = np.frombuffer(raw, np.uint8, n * 3, o).reshape(n, 3).astype(np.float64)
seen = np.load(args.points + '.seen.npy').astype(np.float64)
rawseen = np.load(args.points + '.raw.npy').astype(np.float64)
viewC = np.load(args.points + '.viewc.npy').astype(np.float64)

# ---- the way the surface around each point faces: normals averaged over about 24 mm -------------
VOX = 0.008
ijk = np.floor((P - P.min(0)) / VOX).astype(np.int64) + 1
dims = ijk.max(0) + 2
flat = (ijk[:, 0] * dims[1] + ijk[:, 1]) * dims[2] + ijk[:, 2]
size = int(dims.prod())
field = np.stack([ndimage.uniform_filter(np.bincount(flat, N[:, c], size).reshape(dims), 3) for c in range(3)], -1)
count = ndimage.uniform_filter(np.bincount(flat, None, size).astype(np.float64).reshape(dims), 3)
length = np.linalg.norm(field, axis=-1)
out_dir = (field / np.maximum(length, 1e-12)[..., None]).reshape(-1, 3)[flat]
agree = (length / np.maximum(count, 1e-12)).ravel()[flat]   # 1 where the normals around all agree
turn = (N * out_dir).sum(1)
# averaged over each point's eight nearest, so a wall's top and foot are told as clean lines
_, nb8 = cKDTree(P).query(P, k=8, workers=-1)
turn = turn[nb8].mean(1)
del nb8
# a wall: facing more than about 63 degrees away from its surroundings, where those agree on a
# facing at all (between an arm and the body they do not, and nothing there is a wall)
wall = (turn < 0.45) & (agree > 0.5)

def luma(c):
    return c @ np.array([0.299, 0.587, 0.114])
def chroma(c):
    return c / (c.sum(-1, keepdims=True) + 30)

# every point that is not a wall, thinned to one cell per 2.5 mm cube: the layers are read from
# all of them (the shape), their colours only from the cells that hold well-coloured points
K = 96
def cells():
    global ci, uk, TP, TA, TT, tree, cell_of
    ci = np.nonzero(~wall)[0]
    cell = np.floor((P[ci] - P.min(0)) / 0.0025).astype(np.int64)
    ck = (cell[:, 0] * 4096 + cell[:, 1]) * 4096 + cell[:, 2]
    uk, cinv, ccnt = np.unique(ck, return_inverse=True, return_counts=True)
    TP = np.stack([np.bincount(cinv, P[ci][:, c]) / ccnt for c in range(3)], 1)
    TA = np.stack([np.bincount(cinv, C[ci][:, c]) / ccnt for c in range(3)], 1)   # every point's colour
    TT = np.bincount(cinv, turn[ci]) / ccnt                                       # how flat the cell lies
    tree = cKDTree(TP)
    cell_of = np.full(n, -1, np.int64); cell_of[ci] = cinv
cells()

def med(colours, mask, fallback):
    """The median colour of the masked cells, or of the fallback cells where none is masked."""
    with np.errstate(all='ignore'):
        m = np.nanmedian(np.where(mask[..., None], colours, np.nan), axis=1)
        f = np.nanmedian(np.where(fallback[..., None], colours, np.nan), axis=1)
    return np.nan_to_num(np.where(np.isfinite(m), m, f))

def garment(a, b, dc_max, dl_max):
    """Are colours a and b the same garment's? (a different hue, or much lighter or darker, is not)"""
    dc = np.abs(chroma(a) - chroma(b)).sum(-1)
    dl = np.abs(np.log(luma(a) + 20) - np.log(luma(b) + 20))
    return (dc < dc_max) & (dl < dl_max)

def layers(good, targets, zone=None):
    """Colour the targets from the good points: a target's own layer where there is one level
    with it, the layer on top where there is not. Returns the fills and what each target was."""
    gi = np.nonzero(good)[0]
    gc = cell_of[gi]
    order = np.argsort(gc, kind='stable')
    gcnt = np.bincount(gc, minlength=len(uk))
    start = np.cumsum(gcnt) - gcnt
    TC = np.stack([np.bincount(gc, C[gi][:, c], len(uk)) / np.maximum(gcnt, 1) for c in range(3)], 1)
    fill = np.zeros((len(targets), 3)); kind = np.zeros(len(targets), np.int8); height = np.zeros(len(targets))
    tops = np.zeros((len(targets), 3)); owns = np.zeros((len(targets), 3))
    for s in range(0, len(targets), 40000):
        t = targets[s:s + 40000]
        rows = np.arange(len(t))
        dist, idx = tree.query(P[t], k=K, distance_upper_bound=args.reach, workers=-1)
        ok = np.isfinite(dist)
        idx = np.minimum(idx, len(TP) - 1)
        h = np.einsum('ijk,ik->ij', TP[idx] - P[t][:, None, :], out_dir[t])   # height above the point
        side = np.sqrt(np.maximum(np.where(ok, dist, 0) ** 2 - h ** 2, 0))
        cg = gcnt[idx] > 0                                                    # cells with good colour
        cols = np.where(cg[..., None], TC[idx], TA[idx])

        # its own layer: the cells level with it, within 12 mm
        close = ok & (side < 0.012)
        level = close & (np.abs(h) < 0.0015 + 0.15 * side)
        on_layer = level.any(1) & ~wall[t]
        # the layer's colour here is the median of its good cells (a strip of the wrong garment
        # along an edge is outvoted), and the point takes one of the real points of the nearest
        # cell that is that colour: not a mean, which would paint the fill in flat squares
        ref = med(cols, level & cg, level)
        true = level & cg & (np.abs(TC[idx] - ref[:, None, :]).sum(2) < 60)
        d = np.where(true, dist, np.inf)
        j = d.argmin(1)
        c0 = idx[rows, j]
        member = gi[order[np.minimum(start[c0] + (t * 7919) % np.maximum(gcnt[c0], 1), len(gi) - 1)]]
        # (mostly the median, with a little of the real point: all real point, and a patch filled
        # this way came out mottled with every brightness the views had laid nearby)
        own = np.where(np.isfinite(d[rows, j])[:, None], 0.7 * ref + 0.3 * C[member], ref)
        # are the views' colour and the layer's the same garment, on a flat piece of it away from
        # any tall wall? then the views' colour is right and comes back, with its detail
        v = viewC[t]
        dc = np.abs(chroma(v) - chroma(ref)).sum(1)
        dl = np.abs(np.log(luma(v) + 20) - np.log(luma(ref) + 20))
        same = on_layer & (rawseen[t] > 0.15) & (turn[t] > 0.9) & (dc < 0.08) & (dl < 0.4)
        if zone is not None:
            same &= ~zone[t]
        f = np.where(same[:, None], v, own)

        # between layers (a wall, or the turn of an edge into one): the layer on top, in its shadow
        hh = np.where(close, h, -np.inf)
        H = hh.max(1)
        top = close & (hh >= H[:, None] - 0.003)
        far_top = ok & (h >= H[:, None] - 0.003) & (h <= H[:, None] + 0.003)   # the same layer, further off
        topc = med(cols, top & cg, far_top & cg)
        topc = np.where((top & cg).any(1)[:, None] | (far_top & cg).any(1)[:, None], topc, med(cols, top, top))
        depth = np.clip(np.clip(H, 0, None) / 0.005, 0, 1)
        shade = 1 - args.shade * depth ** 2 * (3 - 2 * depth)
        between = ~on_layer & np.isfinite(H)
        f = np.where(between[:, None], topc * shade[:, None], f)
        fill[s:s + len(t)] = f
        tops[s:s + len(t)] = topc
        owns[s:s + len(t)] = own
        kind[s:s + len(t)] = np.where(between, 2, np.where(same, 3, np.where(on_layer, 1, 0)))
        height[s:s + len(t)] = np.where(between, np.clip(H, 0, None), 0)
    return fill, kind, height, tops, owns

# ---- first, where the tall walls are ---------------------------------------------------------------
# a wall 3 mm deep or more is one garment over another (a button's rim or a pocket's edge is a
# millimetre or two). Within 7 mm of one, the views' colour is not to be trusted: a view is as
# much as 4 mm out along such an edge, and what it lays there is the other garment, or a blend
weak = np.clip(1 - seen / 0.15, 0, 1) > 0
first = np.nonzero(weak | wall)[0]
_, kind, height, _, _ = layers((seen > 0.15) & ~wall, first)
tall = first[(kind == 2) & (height >= 0.003)]
zone = np.zeros(n, bool)
if len(tall):
    d, _ = cKDTree(P[tall]).query(P, distance_upper_bound=0.007, workers=-1)
    zone = np.isfinite(d)
# (out to 14 mm was tried, for the corners where the model's cloth reaches a centimetre past the
# photo's: the layers are no longer told apart that far off, and tee bled onto the jackets' edges)
# and within 2 mm of any wall, it is a pixel or two out
beside = np.zeros(n, bool)
if wall.any():
    d, _ = cKDTree(P[wall]).query(P, distance_upper_bound=0.002, workers=-1)
    beside = np.isfinite(d) & ~wall
print(f"tall walls: {len(tall)} points; {zone.mean() * 100:.1f}% of points lie within 7 mm of one")

# ---- then colour by layer --------------------------------------------------------------------------
good = (seen > 0.15) & ~wall & ~beside & ~zone
fade = np.where(beside | zone, 1.0, np.clip(1 - seen / 0.15, 0, 1))
# a surface that tilts up or down from every view (the top of a collar, of a shoulder, of a shoe)
# is seen by them at a slant: what they lay on it is stretched and blotched. The more slantwise
# a point was seen, the more it takes its layer's even colour instead
slant = np.clip((0.5 - seen) / 0.35, 0, 1) * 0.8
targets = np.nonzero((fade > 0) | (wall & (seen < 0.3)) | ((slant > 0) & ~wall))[0]
fill, kind, height, tops, owns = layers(good, targets, zone)

# a wall can be deeper than a point on it can look: under the puffed edge of a bomber it runs
# 25 mm down and back. So the colour found at the top of a wall (where the layer above is 3 mm or
# more up, and in reach) is handed down it, from each wall point to the wall points within 3 mm
# that have not found it, until the foot; those lie deepest in the jacket's shadow
on_wall = wall[targets] & (kind == 2)
found = on_wall & (height >= 0.003)
todo = on_wall & ~found
handed = 0
for _ in range(20):
    if not found.any() or not todo.any():
        break
    src = np.nonzero(found)[0]; dst = np.nonzero(todo)[0]
    d, j = cKDTree(P[targets[src]]).query(P[targets[dst]], distance_upper_bound=0.003, workers=-1)
    hit = np.isfinite(d)
    if not hit.any():
        break
    tops[dst[hit]] = tops[src[j[hit]]]
    fill[dst[hit]] = tops[dst[hit]] * (1 - args.shade)
    found[dst[hit]] = True; todo[dst[hit]] = False
    handed += hit.sum()
print(f"deep walls: the colour at the top handed down to {handed} more points")
newC = C.copy()
has = kind > 0
f = np.where(kind == 2, 1.0, fade[targets])[:, None]
g = np.where(kind == 2, 0.0, slant[targets])[:, None]
evened = C[targets] * (1 - g) + owns * g
newC[targets[has]] = (evened * (1 - f) + fill * f)[has]
edge = fade[targets] > 0
print(f"beside edges: {(edge & (kind == 3)).sum()} points get the views' colour back, "
      f"{(edge & (kind == 1)).sum()} take their own layer's, {(kind == 2).sum()} on walls take the layer on top's; "
      f"{((slant[targets] > 0) & (kind != 2) & has).sum()} seen at a slant are evened")

# ---- stray specks --------------------------------------------------------------------------------
# a point quite unlike the points round it, with next to none like it among them, takes their
# median: one point's worth of the wrong garment, which shows on the stage as a dot
tree = cKDTree(P)
specks = 0
for s in range(0, n, 300000):
    e = min(n, s + 300000)
    _, idx = tree.query(P[s:e], k=13, distance_upper_bound=0.003, workers=-1)
    okk = idx[:, 1:] < n
    nb = newC[np.minimum(idx[:, 1:], n - 1)]
    nbm = np.where(okk[..., None], nb, np.nan)
    with np.errstate(all='ignore'):
        med = np.nanmedian(nbm, axis=1)
    mine = newC[s:e]
    off = np.abs(mine - med).sum(1) > 80
    alike = ((np.abs(nb - mine[:, None, :]).sum(2) < 40) & okk).sum(1)
    fix = off & (alike <= 2) & (okk.sum(1) >= 6) & np.isfinite(med).all(1)
    newC[s:e][fix] = med[fix]
    specks += fix.sum()
print(f"stray specks: {specks} points ({specks / n * 100:.2f}%) take the colour round them")

head['source'] = head.get('source', '') + ' + edges'
hb = json.dumps(head).encode()
with open(args.out, 'wb') as f:
    f.write(struct.pack('<I', len(hb))); f.write(hb)
    f.write(P.astype(np.float32).tobytes()); f.write(N.astype(np.float32).tobytes())
    f.write((np.clip(newC, 0, 255) + 0.5).astype(np.uint8).tobytes())
