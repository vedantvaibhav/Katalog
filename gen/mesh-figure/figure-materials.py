"""Make the figure's model fit for the page.

    python3 tools/figure-materials.py gen/figure-raw.glb public/figure/figure.glb gen/views/front.jpg

The image-to-3D model that made the figure (see CLAUDE.md) leaves three things wrong, and has no
way to move. This writes the model again with them put right:

1. Metal. It guesses its materials, and marks over half the surface as metal, clothes included.
   Nothing in the file says which part is the mannequin, so the metal is painted afresh: a
   metal map that is metal only round the head and the two hands, found by where they are,
   with soft edges (the weight is worked out per vertex and painted across each triangle), and
   the colour map under it painted the metal's own colour. The neck is left as cloth: the shirt
   collar hugs it too closely to tell the two apart by shape, and metal spilled onto the collar.

2. The front of the top. The model lost the knit: it painted the sweater and the shirt under it
   as one white patch. The front photograph it was made from still has them, so that patch,
   and everything facing forward between the chest and the chin, is given the colour the
   photograph has where that point of the body is seen (the photograph is near enough flat-on,
   from a long lens, for a straight projection).

3. A skeleton. Three joints (the whole body from the floor, the chest, the head), with weights
   by height, so the page can make it sway, breathe and turn its head (src/model.js).

It also stores the maps as JPEG rather than PNG, which takes the file from 48 MB to about 19.
Positions are in the model's own frame: x across, y front (+) to back, and height is -z, 0 at
the floor to about 1.16 at the crown. Needs Pillow. Takes a minute or so.
"""
import io
import json
import math
import struct
import sys
from array import array

from PIL import Image

SRC, DST = sys.argv[1], sys.argv[2]
FRONT = sys.argv[3] if len(sys.argv) > 3 else None

# ---- the mannequin's metal -------------------------------------------------------------------
METAL = (0.6, 0.61, 0.64)             # its colour: a pewter, darker than polished silver
METAL_ROUGHNESS = 0.27                # satin, so reflections are soft
METAL_SMOOTH = 0.75                   # how far its surface detail is flattened: the model's is scratchy
CLOTH_ROUGHNESS = 0.8
HEAD = (0.0, 0.03, 1.078)             # middle of the head: x, y, height
HEAD_RADII = (0.064, 0.075, 0.1)
HANDS = ((0.15, 0.022, 0.535), (-0.15, 0.018, 0.535))
HAND_RADII = (0.042, 0.045, 0.07)

# ---- the front photograph: where the model's x and height fall in it -------------------------
# The figure's crown and soles in the photograph (pixels), and the column its middle is in.
PHOTO_TOP, PHOTO_BOTTOM, PHOTO_MIDDLE = 67, 1496, 768
TOP_H, TOP_X, TOP_Y = (0.57, 1.0), 0.09, 0.02      # the white patch: the front of the top
NECK_H, NECK_X = (0.9, 0.995), 0.085               # all of the front here, white or not

# ---- the skeleton ----------------------------------------------------------------------------
CHEST_PIVOT = (0.0, 0.0, 0.62)        # x, y, height
HEAD_PIVOT = (0.0, 0.01, 0.99)


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def metal_at(x, y, h, lum, sat):
    """How much a point with this colour is the mannequin's metal, 0..1."""
    if sat > 0.3:                       # the red lining is never the mannequin
        return 0.0
    ex, ey, eh = (x - HEAD[0]) / HEAD_RADII[0], (y - HEAD[1]) / HEAD_RADII[1], (h - HEAD[2]) / HEAD_RADII[2]
    w = 1 - smooth(0.9, 1.02, math.sqrt(ex * ex + ey * ey + eh * eh))
    for cx, cy, ch in HANDS:
        ex, ey, eh = (x - cx) / HAND_RADII[0], (y - cy) / HAND_RADII[1], (h - ch) / HAND_RADII[2]
        hand = 1 - smooth(0.85, 1.05, math.sqrt(ex * ex + ey * ey + eh * eh))
        # the black cuff above a hand and the trousers beside it are told apart by being black
        if h > 0.572 or abs(x) < 0.125:
            hand *= smooth(0.2, 0.32, lum)
        w = max(w, hand)
    return w


def skin_weights(x, y, h):
    """How much a point follows the body, the chest and the head."""
    head = smooth(0.975, 1.015, h) * (1 - smooth(0.075, 0.105, math.hypot(x - HEAD_PIVOT[0], y - 0.03)))
    chest = smooth(0.5, 0.72, h) * (1 - head)
    return 1 - chest - head, chest, head


# ---- read ----------------------------------------------------------------------------------
with open(SRC, 'rb') as f:
    f.read(12)
    length, _ = struct.unpack('<I4s', f.read(8))
    gltf = json.loads(f.read(length))
    length, _ = struct.unpack('<I4s', f.read(8))
    blob = f.read(length)


def view_bytes(i):
    bv = gltf['bufferViews'][i]
    start = bv.get('byteOffset', 0)
    return blob[start:start + bv['byteLength']]


def accessor(i, code):
    a = gltf['accessors'][i]
    bv = gltf['bufferViews'][a['bufferView']]
    n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
    out = array(code)
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    out.frombytes(blob[start:start + a['count'] * n * out.itemsize])
    return out, a


prim = gltf['meshes'][0]['primitives'][0]
material = gltf['materials'][prim['material']]
pos, pos_acc = accessor(prim['attributes']['POSITION'], 'f')
nrm, _ = accessor(prim['attributes']['NORMAL'], 'f')
uv, _ = accessor(prim['attributes']['TEXCOORD_0'], 'f')
idx_acc = gltf['accessors'][prim['indices']]
idx, _ = accessor(prim['indices'], {5125: 'I', 5123: 'H'}[idx_acc['componentType']])


def image_of(texture_info):
    source = gltf['textures'][texture_info['index']]['source']
    return Image.open(io.BytesIO(view_bytes(gltf['images'][source]['bufferView']))).convert('RGB')


base = image_of(material['pbrMetallicRoughness']['baseColorTexture'])
normal = image_of(material['normalTexture'])
W, H = base.size
px = base.load()
count = len(pos) // 3
height = -pos_acc['min'][2]

# ---- per vertex: how much metal, and which joints ------------------------------------------------
metal = array('f', bytes(4 * count))
joints = bytearray(4 * count)
weights = bytearray(4 * count)
for k in range(count):
    x, y, h = pos[3 * k], pos[3 * k + 1], -pos[3 * k + 2]
    r, g, b = px[min(W - 1, max(0, int(uv[2 * k] * W))), min(H - 1, max(0, int(uv[2 * k + 1] * H)))]
    lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
    sat = (max(r, g, b) - min(r, g, b)) / 255
    metal[k] = metal_at(x, y, h, lum, sat)
    joints[4 * k:4 * k + 3] = b'\x00\x01\x02'
    # as bytes that add up to 255, which is how the file says they add up to one
    body, chest_w, head_w = skin_weights(x, y, h)
    c8, h8 = round(chest_w * 255), round(head_w * 255)
    weights[4 * k], weights[4 * k + 1], weights[4 * k + 2] = 255 - c8 - h8, c8, h8


# ---- paint -----------------------------------------------------------------------------------
def texels(a, b, c):
    """The texels of a triangle (and a little over its edges, so seams are covered), with the
    weights of its three corners at each."""
    x0, y0 = uv[2 * a] * W, uv[2 * a + 1] * H
    x1, y1 = uv[2 * b] * W, uv[2 * b + 1] * H
    x2, y2 = uv[2 * c] * W, uv[2 * c + 1] * H
    area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if abs(area) < 1e-9:
        return
    # about a texel over each edge and no more: further, and it lands on whatever part of the
    # figure happens to be next to this one in the map
    over = -min(0.5, 1.1 / math.sqrt(abs(area)))
    for ty in range(max(0, int(min(y0, y1, y2)) - 1), min(H - 1, int(max(y0, y1, y2)) + 1) + 1):
        for tx in range(max(0, int(min(x0, x1, x2)) - 1), min(W - 1, int(max(x0, x1, x2)) + 1) + 1):
            cx, cy = tx + 0.5, ty + 0.5
            w0 = ((x1 - cx) * (y2 - cy) - (x2 - cx) * (y1 - cy)) / area
            w1 = ((x2 - cx) * (y0 - cy) - (x0 - cx) * (y2 - cy)) / area
            w2 = 1 - w0 - w1
            if min(w0, w1, w2) >= over:
                yield tx, ty, w0, w1, w2


# the front of the top, from the photograph
if FRONT:
    photo = Image.open(FRONT).convert('RGB')
    ph = photo.load()
    PW, PH = photo.size
    per_unit = (PHOTO_BOTTOM - PHOTO_TOP) / height
    painted = 0
    for t in range(0, len(idx), 3):
        a, b, c = idx[t], idx[t + 1], idx[t + 2]
        x = (pos[3 * a] + pos[3 * b] + pos[3 * c]) / 3
        y = (pos[3 * a + 1] + pos[3 * b + 1] + pos[3 * c + 1]) / 3
        h = -(pos[3 * a + 2] + pos[3 * b + 2] + pos[3 * c + 2]) / 3
        if y < TOP_Y or max(metal[a], metal[b], metal[c]) > 0.02:
            continue
        r, g, bl = px[min(W - 1, max(0, int((uv[2 * a] + uv[2 * b] + uv[2 * c]) / 3 * W))),
                      min(H - 1, max(0, int((uv[2 * a + 1] + uv[2 * b + 1] + uv[2 * c + 1]) / 3 * H)))]
        lum = (0.3 * r + 0.59 * g + 0.11 * bl) / 255
        sat = (max(r, g, bl) - min(r, g, bl)) / 255
        white = TOP_H[0] < h < TOP_H[1] and abs(x) < TOP_X and lum > 0.35 and sat < 0.2
        # facing forward, under the chin: the collar and the top of the knit, as one picture
        facing = (nrm[3 * a + 1] + nrm[3 * b + 1] + nrm[3 * c + 1]) / 3
        collar = NECK_H[0] < h < NECK_H[1] and abs(x) < NECK_X and facing > 0.25 and sat < 0.3
        if not (white or collar):
            continue
        for tx, ty, w0, w1, w2 in texels(a, b, c):
            bx = w0 * pos[3 * a] + w1 * pos[3 * b] + w2 * pos[3 * c]
            bh = -(w0 * pos[3 * a + 2] + w1 * pos[3 * b + 2] + w2 * pos[3 * c + 2])
            sx, sy = int(PHOTO_MIDDLE + bx * per_unit), int(PHOTO_TOP + (height - bh) * per_unit)
            if 0 <= sx < PW and 0 <= sy < PH:
                px[tx, ty] = ph[sx, sy]
                painted += 1
    print(f'the front of the top repainted from {FRONT} ({painted} texels)')

# the metal: its map, and its colour in the colour map
rough = Image.new('L', (W, H), round(CLOTH_ROUGHNESS * 255))
metalness = Image.new('L', (W, H), 0)
rp, mp, np_ = rough.load(), metalness.load(), normal.load()
tint = [round(v * 255) for v in METAL]
painted = 0
for t in range(0, len(idx), 3):
    a, b, c = idx[t], idx[t + 1], idx[t + 2]
    if max(metal[a], metal[b], metal[c]) <= 0.004:
        continue
    for tx, ty, w0, w1, w2 in texels(a, b, c):
        m = min(1.0, max(0.0, w0 * metal[a] + w1 * metal[b] + w2 * metal[c]))
        mp[tx, ty] = round(m * 255)
        rp[tx, ty] = round((CLOTH_ROUGHNESS + (METAL_ROUGHNESS - CLOTH_ROUGHNESS) * m) * 255)
        r, g, bl = px[tx, ty]
        px[tx, ty] = (round(r + (tint[0] - r) * m), round(g + (tint[1] - g) * m), round(bl + (tint[2] - bl) * m))
        # towards a flat normal, so the metal is smooth
        r, g, bl = np_[tx, ty]
        f = m * METAL_SMOOTH
        np_[tx, ty] = (round(r + (128 - r) * f), round(g + (128 - g) * f), round(bl + (255 - bl) * f))
        painted += 1
print(f'metal painted ({painted} texels)')
# glTF keeps roughness in green and metal in blue
half = (W // 2, H // 2)
maps = Image.merge('RGB', (Image.new('L', half, 255), rough.resize(half, Image.LANCZOS), metalness.resize(half, Image.LANCZOS)))

# ---- write -------------------------------------------------------------------------------------
chunks = []
views = []


def add(data, target=None):
    offset = sum(len(c) for c in chunks)
    chunks.append(data + b'\x00' * ((-len(data)) % 4))
    view = {'buffer': 0, 'byteOffset': offset, 'byteLength': len(data)}
    if target:
        view['target'] = target
    views.append(view)
    return len(views) - 1


def jpeg(img, quality):
    out = io.BytesIO()
    img.save(out, 'JPEG', quality=quality, optimize=True)
    return out.getvalue()


def away(pivot):
    """The matrix that takes a point of the mesh to where it is from a joint at this pivot."""
    x, y, h = pivot
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, h, 1]


bind = array('f', away((0, 0, 0)) + away(CHEST_PIVOT) + away(HEAD_PIVOT))
accessors = [
    {'bufferView': add(pos.tobytes(), 34962), 'componentType': 5126, 'count': count, 'type': 'VEC3', 'min': pos_acc['min'], 'max': pos_acc['max']},
    {'bufferView': add(nrm.tobytes(), 34962), 'componentType': 5126, 'count': count, 'type': 'VEC3'},
    {'bufferView': add(uv.tobytes(), 34962), 'componentType': 5126, 'count': count, 'type': 'VEC2'},
    {'bufferView': add(idx.tobytes(), 34963), 'componentType': idx_acc['componentType'], 'count': len(idx), 'type': 'SCALAR'},
    {'bufferView': add(bytes(joints), 34962), 'componentType': 5121, 'count': count, 'type': 'VEC4'},
    {'bufferView': add(bytes(weights), 34962), 'componentType': 5121, 'normalized': True, 'count': count, 'type': 'VEC4'},
    {'bufferView': add(bind.tobytes()), 'componentType': 5126, 'count': 3, 'type': 'MAT4'}
]
images = [
    {'bufferView': add(jpeg(base, 90)), 'mimeType': 'image/jpeg'},
    {'bufferView': add(jpeg(normal, 90)), 'mimeType': 'image/jpeg'},
    {'bufferView': add(jpeg(maps, 92)), 'mimeType': 'image/jpeg'}
]
# the joints are in the mesh's own frame; the armature stands that frame up (the model's own
# node did the same)
chest = [CHEST_PIVOT[0], CHEST_PIVOT[1], -CHEST_PIVOT[2]]
head = [HEAD_PIVOT[0] - CHEST_PIVOT[0], HEAD_PIVOT[1] - CHEST_PIVOT[1], -(HEAD_PIVOT[2] - CHEST_PIVOT[2])]
out = {
    'asset': {'version': '2.0', 'generator': 'tools/figure-materials.py'},
    'scene': 0,
    'scenes': [{'nodes': [0, 4]}],
    'nodes': [
        {'name': 'armature', 'rotation': gltf['nodes'][0].get('rotation', [0, 0, 0, 1]), 'children': [1]},
        {'name': 'body', 'children': [2]},
        {'name': 'chest', 'translation': chest, 'children': [3]},
        {'name': 'head', 'translation': head},
        {'name': 'figure', 'mesh': 0, 'skin': 0}
    ],
    'skins': [{'joints': [1, 2, 3], 'inverseBindMatrices': 6, 'skeleton': 1}],
    'meshes': [{'primitives': [{
        'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 4, 'WEIGHTS_0': 5},
        'indices': 3,
        'material': 0
    }]}],
    'materials': [{
        'name': 'figure',
        'doubleSided': True,
        'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}},
        'normalTexture': {'index': 1}
    }],
    'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}, {'source': 2, 'sampler': 0}],
    'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
    'images': images,
    'accessors': accessors,
    'bufferViews': views,
    'buffers': [{'byteLength': sum(len(c) for c in chunks)}]
}
text = json.dumps(out, separators=(',', ':')).encode()
text += b' ' * ((-len(text)) % 4)
binary = b''.join(chunks)
with open(DST, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(binary)))
    f.write(struct.pack('<I4s', len(text), b'JSON'))
    f.write(text)
    f.write(struct.pack('<I4s', len(binary), b'BIN\x00'))
    f.write(binary)
print(f'{count} vertices, {len(idx) // 3} triangles, {(28 + len(text) + len(binary)) / 1e6:.1f} MB')
