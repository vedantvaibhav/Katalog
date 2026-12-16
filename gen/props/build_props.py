# The hero's products from every aisle (16 Dec 2026: the owner, "move a little bit away from just
# fashion... build a bunch of other elements also using Blender", then "make the 3D products more
# detailed and realistic"). Each is modelled here (turned profiles, swept straps, a cut diamond),
# dressed in printed labels (make_textures.py writes them to tex/), turns gently on a seamless loop
# and is rendered in Cycles with a transparent background, like the garments
# (public/wardrobe/props/<slug>.webm|mp4|webp). The bounce is the page's (site.css), not the render's.
#
#   python3 gen/props/make_textures.py          (once, or after changing a label)
#   blender -b -P gen/props/build_props.py -- <slug> <out-dir> [--still] [--samples N] [--glass-alpha]
#
# --still renders frame 1 only, to look at. encode.sh turns the frames into the three files.

import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
SLUG, OUT = argv[0], argv[1]
STILL = '--still' in argv
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 64
GLASS_ALPHA = '--glass-alpha' in argv
# --glb <file>: no render; the model as one real-time mesh (for the three.js hero): modifiers and
# turns baked in, lighter turned profiles without flutes, textures at 1024 px at most
GLB = argv[argv.index('--glb') + 1] if '--glb' in argv else None
HERE = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1]))
TEX = os.path.join(HERE, 'tex')
FRAMES = 96            # 4 s at 24 fps
W, H = 720, 900        # the 4:5 frame the hero's props use
TAU = 2 * math.pi

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---- materials ----------------------------------------------------------------------------------
def lin(hexstr):
    """An sRGB hex colour, as Blender's linear RGB."""
    c = [int(hexstr[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, hexstr='#ffffff', metal=0.0, rough=0.4, coat=0.0, trans=0.0, ior=1.5, abbe=0.0,
        tex=None, glow=0.0, bump=0.0, bump_scale=80.0, sss=0.0, aniso=0.0, coat_rough=0.05):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    col = (*lin(hexstr), 1)
    b.inputs['Base Color'].default_value = col
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = coat_rough
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['IOR'].default_value = ior
    b.inputs['Anisotropic'].default_value = aniso
    if abbe:
        b.inputs['Transmission Dispersion Scale'].default_value = 1.0
        b.inputs['Transmission Dispersion Abbe Number'].default_value = abbe
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (0.05, 0.01, 0.01)
    if tex:
        im = nt.nodes.new('ShaderNodeTexImage')
        im.image = bpy.data.images.load(os.path.join(TEX, tex))
        im.interpolation = 'Cubic'
        nt.links.new(im.outputs['Color'], b.inputs['Base Color'])
        if glow:
            nt.links.new(im.outputs['Color'], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = glow
    elif glow:
        b.inputs['Emission Color'].default_value = col
        b.inputs['Emission Strength'].default_value = glow
    if bump:      # leather grain, rubber, fabric: a fine noise in the surface
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = bump_scale
        nz.inputs['Detail'].default_value = 8
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = 0.002
        nt.links.new(nz.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


INK, WHITE, GREEN, LIME = '#1a1a1a', '#f4f2ee', '#22c55e', '#c8f25a'
M = {}
def gold():
    return M.setdefault('gold', mat('gold', '#f1c56e', metal=1, rough=0.16))
def steel():
    return M.setdefault('steel', mat('steel', '#d4d7db', metal=1, rough=0.14, aniso=0.4))
def glass(tint='#ffffff', rough=0.0, ior=1.5):
    return mat('glass', tint, rough=rough, trans=1.0, ior=ior)


# ---- geometry -----------------------------------------------------------------------------------
rig = bpy.data.objects.new('rig', None)
scene.collection.objects.link(rig)


def to_object(bm, name, m, smooth=True, sharp=40, mods=()):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    me.materials.append(m)
    if smooth:
        me.shade_smooth()
        if sharp:
            me.set_sharp_from_angle(angle=math.radians(sharp))
    for kind, kw in mods:
        mod = ob.modifiers.new(kind.lower(), kind)
        for k, v in kw.items():
            setattr(mod, k, v)
    ob.parent = rig
    return ob


def place(ob, rot=(0, 0, 0), loc=(0, 0, 0)):
    """Puts a turn into the mesh itself (so bevels stay even), then moves it."""
    ob.data.transform(Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z'))
    ob.location = loc
    return ob


def fillet(pts, rad, n=6):
    """A 2D polyline with its corners rounded (rad: one radius, or one per point)."""
    if GLB:
        n = min(n, 3)
    out = [tuple(pts[0])]
    for i in range(1, len(pts) - 1):
        R = rad[i] if isinstance(rad, (list, tuple)) else rad
        P, A, B = Vector(pts[i]), Vector(pts[i - 1]), Vector(pts[i + 1])
        if R <= 0 or (A - P).length < 1e-9 or (B - P).length < 1e-9:
            out.append(tuple(pts[i])); continue
        u, w = (A - P).normalized(), (B - P).normalized()
        ang = u.angle(w)
        if ang < 1e-3 or abs(ang - math.pi) < 1e-3:
            out.append(tuple(pts[i])); continue
        t = min(R / math.tan(ang / 2), (A - P).length * 0.5, (B - P).length * 0.5)
        R2 = t * math.tan(ang / 2)
        S, E = P + u * t, P + w * t
        C = P + (u + w).normalized() * (R2 / math.sin(ang / 2))
        a0, a1 = math.atan2(S.y - C.y, S.x - C.x), math.atan2(E.y - C.y, E.x - C.x)
        da = (a1 - a0 + math.pi) % TAU - math.pi
        for k in range(n + 1):
            a = a0 + da * k / n
            out.append((C.x + R2 * math.cos(a), C.y + R2 * math.sin(a)))
    out.append(tuple(pts[-1]))
    return out


def lathe(name, m, profile, verts=128, arc=TAU, ribs=None, **kw):
    """Turns a profile of (r, z) round the z axis. UVs: u round (its middle faces the camera, -y),
    v up the profile by length. ribs=(count, depth, z0, z1, sharpness) flutes the radius."""
    if GLB:
        verts, ribs = min(verts, 64), None
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    L = [0.0]
    for i in range(1, len(profile)):
        L.append(L[-1] + math.dist(profile[i - 1], profile[i]))
    tot = L[-1] or 1
    th0 = -math.pi / 2 - arc / 2
    grid = []
    for i in range(verts + 1):
        th = th0 + arc * i / verts
        row = []
        for r, z in profile:
            rr = r
            if ribs and r > 1e-6 and ribs[2] - 1e-6 <= z <= ribs[3] + 1e-6:
                k = ribs[4] if len(ribs) > 4 else 1
                rr = r * (1 - ribs[1] * abs(math.cos(ribs[0] * th / 2)) ** k)
            row.append(bm.verts.new((rr * math.cos(th), rr * math.sin(th), z)))
        grid.append(row)
    for i in range(verts):
        for j in range(len(profile) - 1):
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            for lp, c in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uv].uv = (c[0] / verts, L[c[1]] / tot)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    return to_object(bm, name, m, **kw)


def rrect(w, h, r, n=5):
    """A rounded rectangle's outline (a, b), counter-clockwise, centred on 0."""
    if GLB:
        n = min(n, 3)
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5)
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def sweep(name, m, path, shape, up=(0, 0, 1), closed=False, v_len=1.0, **kw):
    """Sweeps a closed 2D shape (a across, b along the up side) along a path. UVs: u across the
    shape's width, v along the path in units of v_len."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    if GLB and len(path) > 24:      # every other point is plenty in real time
        keep = list(range(0, len(path), 2))
        if not closed and keep[-1] != len(path) - 1:
            keep.append(len(path) - 1)
        path = [path[i] for i in keep]
        if isinstance(up, list):
            up = [up[i] for i in keep]
    path = [Vector(p) for p in path]
    n = len(path)
    amin, amax = min(a for a, b in shape), max(a for a, b in shape)
    ups = up if isinstance(up, list) else [Vector(up)] * n
    rings, S = [], [0.0]
    for i in range(1, n):
        S.append(S[-1] + (path[i] - path[i - 1]).length)
    for i in range(n):
        if closed:
            T = (path[(i + 1) % n] - path[i - 1]).normalized()
        else:
            T = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized()
        N = Vector(ups[i]); N = (N - T * N.dot(T)).normalized()
        B = T.cross(N)
        rings.append([bm.verts.new(path[i] + B * a + N * b) for a, b in shape])
    k = len(shape)
    segs = n if closed else n - 1
    for i in range(segs):
        r0, r1 = rings[i], rings[(i + 1) % n]
        for j in range(k):
            f = bm.faces.new((r0[j], r0[(j + 1) % k], r1[(j + 1) % k], r1[j]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i, (j + 1) % k), (i + 1, (j + 1) % k), (i + 1, j))):
                lp[uv].uv = ((shape[jj][0] - amin) / (amax - amin), S[min(ii, n - 1)] / v_len)
    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    return to_object(bm, name, m, **kw)


def slab(name, m, outline, y0, depth, **kw):
    """An outline in x-z extruded from y0 towards +y; the front (-y) has planar UVs over it."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    xs, zs = [p[0] for p in outline], [p[1] for p in outline]
    x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs)
    front = [bm.verts.new((x, y0, z)) for x, z in outline]
    back = [bm.verts.new((x, y0 + depth, z)) for x, z in outline]
    k = len(outline)
    f = bm.faces.new(list(reversed(front)))
    for lp in f.loops:
        lp[uv].uv = ((lp.vert.co.x - x0) / (x1 - x0), (lp.vert.co.z - z0) / (z1 - z0))
    bm.faces.new(back)
    for j in range(k):
        bm.faces.new((front[j], front[(j + 1) % k], back[(j + 1) % k], back[j]))
    return to_object(bm, name, m, **kw)


def disc(name, m, r, z, n=128):
    """A flat round face in x-y at height z, facing +z, with planar UVs (for a dial)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    vs = [bm.verts.new((r * math.cos(TAU * i / n), r * math.sin(TAU * i / n), z)) for i in range(n)]
    f = bm.faces.new(vs)
    for lp in f.loops:
        lp[uv].uv = (lp.vert.co.x / (2 * r) + 0.5, lp.vert.co.y / (2 * r) + 0.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    me.materials.append(m); ob.parent = rig
    return ob


def plate(name, m, w, h, thick):
    """A thin plate in x-z facing -y, its UVs over the front (for a printed label)."""
    return slab(name, m, rrect(w, h, min(w, h) * 0.04, 2), -thick, thick, smooth=False)


def hull(name, m, pts):
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    return to_object(bm, name, m, smooth=False)


def box(name, m, sx, sy, sz, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, segs=4):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    mods = [('BEVEL', dict(width=bevel, segments=segs, limit_method='ANGLE'))] if bevel else ()
    return place(to_object(bm, name, m, sharp=30, mods=mods), rot, loc)


def torus(name, m, R, r, loc=(0, 0, 0), rot=(0, 0, 0), keep=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=48 if GLB else 128, minor_segments=12 if GLB else 24)
    ob = bpy.context.object
    ob.data.transform(Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z'))
    if keep:
        bm = bmesh.new(); bm.from_mesh(ob.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v.co)], context='VERTS')
        bm.to_mesh(ob.data); bm.free()
    ob.data.materials.append(m)
    ob.data.shade_smooth()
    ob.location = loc
    ob.parent = rig
    return ob


def outline_prism(name, m, pts, z0, z1, **kw):
    """A flat 2D outline in x-y, given thickness from z0 to z1 (watch hands)."""
    bm = bmesh.new()
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]
    hi = [bm.verts.new((x, y, z1)) for x, y in pts]
    bm.faces.new(list(reversed(lo))); bm.faces.new(hi)
    k = len(pts)
    for j in range(k):
        bm.faces.new((lo[j], lo[(j + 1) % k], hi[(j + 1) % k], hi[j]))
    return to_object(bm, name, m, smooth=False, **kw)


# ---- the products ---------------------------------------------------------------------------------
def perfume():
    # a heavy glass flacon, thick at the base, pink juice inside, a gold collar, a faceted black cap
    gl = glass('#ffffff', ior=1.52)
    box('flacon', gl, 0.62, 0.34, 0.62, loc=(0, 0, 0.31), bevel=0.06, segs=8)
    box('juice', mat('juice', '#ff9fbf', trans=1.0, ior=1.34, rough=0.0), 0.5, 0.22, 0.42, loc=(0, 0, 0.33), bevel=0.045, segs=6)
    lathe('neck', gl, fillet([(0, 0.6), (0.07, 0.6), (0.07, 0.66), (0, 0.66)], 0.01))
    lathe('collar', gold(), fillet([(0.0, 0.63), (0.092, 0.63), (0.095, 0.7), (0.0, 0.7)], 0.008), ribs=(64, 0.06, 0.635, 0.695, 2))
    cap = mat('cap', '#141414', rough=0.12, coat=1)
    lathe('cap', cap, fillet([(0, 0.7), (0.19, 0.7), (0.19, 0.98), (0, 0.98)], 0.02, 3), verts=8, sharp=30).rotation_euler.z = math.pi / 8
    lathe('band', gold(), [(0.0, 0.7), (0.205, 0.7), (0.205, 0.725), (0.0, 0.725)], verts=8).rotation_euler.z = math.pi / 8
    p = plate('plate', mat('plate', tex='perfume.png', metal=0.85, rough=0.3), 0.34, 0.196, 0.006)
    p.location = (0, -0.172, 0.3)


def protein():
    tub = mat('tub', '#f6f4ef', rough=0.45, coat=0.3)
    lathe('tub', tub, fillet([(0, 0.0), (0.33, 0.0), (0.35, 0.012), (0.36, 0.06), (0.36, 0.5), (0.345, 0.53), (0.34, 0.56), (0, 0.56)], [0, 0.02, 0.01, 0.02, 0.02, 0.01, 0.01, 0]))
    lathe('label', mat('label', tex='protein.png', rough=0.32, coat=0.4), [(0.3625, 0.07), (0.3625, 0.48)])
    lid = mat('lid', '#141414', rough=0.32, coat=0.5)
    lathe('lid', lid, fillet([(0, 0.52), (0.35, 0.52), (0.378, 0.53), (0.378, 0.66), (0.36, 0.672), (0, 0.672)], [0, 0, 0.006, 0.02, 0.01, 0]), verts=240,
          ribs=(120, 0.012, 0.54, 0.65, 1))
    lathe('seal', mat('seal', GREEN, rough=0.3, coat=0.5), [(0.3605, 0.49), (0.3605, 0.515)])


def lipstick():
    tube = mat('tube', '#121212', rough=0.08, coat=1)
    lathe('tube', tube, fillet([(0, 0), (0.13, 0), (0.135, 0.01), (0.135, 0.42), (0.128, 0.432), (0, 0.432)], 0.008, 3), verts=96)
    lathe('sleeve', gold(), fillet([(0, 0.432), (0.125, 0.432), (0.125, 0.6), (0.112, 0.615), (0, 0.615)], 0.006, 3), verts=240,
          ribs=(60, 0.035, 0.44, 0.6, 1))
    lathe('cup', gold(), [(0, 0.6), (0.1, 0.6), (0.1, 0.66), (0.094, 0.665), (0, 0.665)])
    bullet = mat('bullet', '#a30d27', rough=0.32, coat=0.2, sss=0.1)
    ob = lathe('bullet', bullet, [(0, 0.62), (0.088, 0.62), (0.088, 1.05), (0, 1.05)], verts=128, smooth=True, sharp=0)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    nrm = Vector((0.62, -0.32, 0.72)).normalized()
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0.86), plane_no=nrm, clear_outer=True)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    ob.data.shade_smooth(); ob.data.set_sharp_from_angle(angle=math.radians(30))
    bv = ob.modifiers.new('bevel', 'BEVEL'); bv.width, bv.segments, bv.limit_method = 0.022, 8, 'ANGLE'
    rig.rotation_euler = (0, math.radians(-10), 0)


def headphones():
    shell = mat('shell', '#c9bbff', rough=0.38, coat=0.3)
    leather = mat('leather', '#2b2733', rough=0.48, bump=0.25, bump_scale=140)
    fabric = mat('fabric', '#1e1c22', rough=0.9, bump=0.4, bump_scale=400)
    # the band: a padded arch, its cushion under it
    arc = lambda R, a0, a1, n=96: [(R * math.cos(math.radians(a0 + (a1 - a0) * i / n)), 0, R * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
    pts = arc(0.45, -6, 186)
    ups = [Vector((p[0], 0, p[2])).normalized() for p in pts]
    sweep('band', shell, pts, rrect(0.12, 0.034, 0.016), up=ups)
    pts = arc(0.415, 22, 158)
    ups = [Vector((p[0], 0, p[2])).normalized() for p in pts]
    sweep('cushion', leather, pts, [(a, b - 0.006) for a, b in rrect(0.092, 0.042, 0.02)], up=ups)
    for s in (-1, 1):
        box('slider', steel(), 0.016, 0.05, 0.17, loc=(s * 0.452, 0, -0.12), bevel=0.006)
        # the yoke: a fork over the cup
        torus('yoke', shell, 0.205, 0.016, loc=(s * 0.49, 0, -0.4), rot=(0, math.pi / 2, 0), keep=lambda c: c.z > -0.03)
        side = (0, s * math.pi / 2, 0)
        cup = lathe('cup', shell, fillet([(0, 0), (0.17, 0), (0.188, 0.012), (0.192, 0.08), (0.17, 0.112), (0, 0.112)], 0.02))
        place(cup, side, (s * 0.44, 0, -0.4))
        trim = lathe('trim', steel(), fillet([(0.13, 0.11), (0.15, 0.11), (0.15, 0.118), (0.13, 0.118)], 0.003), sharp=0)
        place(trim, side, (s * 0.44, 0, -0.4))
        cush = lathe('pad', leather, fillet([(0.075, 0.0), (0.07, -0.035), (0.095, -0.072), (0.165, -0.072), (0.192, -0.035), (0.186, 0.0)], 0.025))
        place(cush, side, (s * 0.44, 0, -0.4))
        mesh = lathe('mesh', fabric, [(0, -0.03), (0.08, -0.03)])
        place(mesh, side, (s * 0.44, 0, -0.4))


def watch():
    face = (math.pi / 2, 0, 0)          # built facing +z, turned to face the camera (-y)
    polished = mat('case', '#d9dce0', metal=1, rough=0.08)
    case = lathe('case', polished, fillet([(0, 0), (0.17, 0), (0.215, 0.012), (0.232, 0.04), (0.226, 0.066), (0.205, 0.074), (0.19, 0.074), (0.19, 0.06), (0, 0.06)], [0, 0.02, 0.015, 0.02, 0.01, 0.005, 0, 0, 0]))
    bezel = lathe('bezel', steel(), fillet([(0.188, 0.07), (0.214, 0.07), (0.218, 0.084), (0.2, 0.094), (0.188, 0.094)], 0.004), verts=240, ribs=(120, 0.004, 0.07, 0.085, 1))
    dial = disc('dial', mat('dial', tex='dial.png', rough=0.35), 0.19, 0.072)
    crystal = lathe('crystal', glass('#ffffff', ior=1.77), [(0, 0.082), (0.19, 0.082), (0.19, 0.092), (0.12, 0.1), (0, 0.103)])
    hand = mat('hand', '#262626', metal=1, rough=0.12)
    sword = lambda L, w: [(-w * 0.6, -0.035), (w * 0.6, -0.035), (w, L * 0.7), (0, L), (-w, L * 0.7)]
    hh = outline_prism('hour', hand, sword(0.11, 0.013), 0.0735, 0.0765)
    mh = outline_prism('minute', hand, sword(0.165, 0.01), 0.077, 0.08)
    hh.data.transform(Matrix.Rotation(math.radians(56), 4, 'Z'))
    mh.data.transform(Matrix.Rotation(math.radians(-60), 4, 'Z'))
    sec = outline_prism('seconds', mat('sec', GREEN, rough=0.3), [(-0.003, -0.012), (0.003, -0.012), (0.0015, 0.05), (-0.0015, 0.05)], 0.0725, 0.0735)
    sec.data.transform(Matrix.Rotation(math.radians(-110), 4, 'Z') )
    sec.data.transform(Matrix.Translation((0, -0.1086, 0)))
    pin = lathe('pin', hand, [(0, 0.08), (0.009, 0.08), (0.009, 0.083), (0, 0.083)], verts=32)
    crown = lathe('crown', polished, fillet([(0, 0.0), (0.03, 0.0), (0.03, 0.045), (0, 0.045)], 0.006), verts=180, ribs=(36, 0.12, 0.004, 0.041, 1))
    crown.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Y'))
    crown.data.transform(Matrix.Translation((0.226, 0, 0.038)))
    stem = lathe('stem', polished, [(0, 0), (0.012, 0), (0.012, 0.02), (0, 0.02)], verts=32)
    stem.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Y'))
    stem.data.transform(Matrix.Translation((0.215, 0, 0.038)))
    parts = [case, bezel, dial, crystal, hh, mh, sec, pin, crown, stem]
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box('lug', polished, 0.034, 0.11, 0.046, loc=(sx * 0.104, sy * 0.225, 0.034), bevel=0.012))
    # the strap: two leather halves bending back as if round a wrist, stitched, one with holes
    for sy, tex in ((1, 'strap.png'), (-1, 'strap-holes.png')):
        path = [(0, sy * (0.2 + 0.3 * t), 0.034 - 0.9 * (0.3 * t) ** 2) for t in [i / 40 for i in range(41)]]
        st = sweep('strap', mat('leather' + tex, tex=tex, rough=0.55, bump=0.15, bump_scale=220), path, rrect(0.172, 0.03, 0.012), up=(0, 0, 1), v_len=1.0)
        parts.append(st)
        if sy == 1:      # the buckle at its end
            end = Vector(path[-1]); tan = (Vector(path[-1]) - Vector(path[-3])).normalized()
            frame = [Vector((x, 0, z)) for x, z in rrect(0.21, 0.07, 0.03, 6)]
            pts = [end + Vector((p.x, p.z * tan.y, p.z * tan.z)) + tan * 0.03 for p in frame]
            parts.append(sweep('buckle', polished, pts, [(0.009 * math.cos(TAU * i / 12), 0.009 * math.sin(TAU * i / 12)) for i in range(12)], up=[(0, -tan.z, tan.y)] * len(pts), closed=True))
    for ob in parts:
        place(ob, face, ob.location.copy())
    for ob in parts:      # lugs and straps carried their own offsets; turn those too
        ob.location = Matrix.Rotation(math.pi / 2, 3, 'X') @ ob.location


def ring():
    # a solitaire: a band thickening to the head, six claws, a brilliant-cut stone
    yg = gold()
    n, R = 160, 0.3
    path, ups, shapes = [], [], []
    for i in range(n):
        a = TAU * i / n
        path.append((R * math.sin(a), 0, R * math.cos(a)))
        ups.append(Vector((math.sin(a), 0, math.cos(a))))
    band_shape = rrect(0.07, 0.042, 0.02, 4)
    ob = sweep('band', yg, path, band_shape, up=ups, closed=True)
    # taper: wider and taller towards the top
    for v in ob.data.vertices:
        top = max(0.0, v.co.z / R) ** 3
        v.co.y *= 1 + 0.35 * top
        v.co.z += 0.012 * top * (1 if v.co.z > 0 else 0)
    gem = mat('diamond', '#ffffff', rough=0.0, trans=1.0, ior=2.42, abbe=32)
    gz, g = R + 0.16, 0.13       # the stone's girdle height, radius
    pts = []
    for k in range(8):
        a = TAU * k / 8
        pts.append((0.075 * math.cos(a), 0.075 * math.sin(a), gz + 0.055))           # table
        b = a + TAU / 16
        pts.append((0.112 * math.cos(b), 0.112 * math.sin(b), gz + 0.032))           # crown
        pts.append((0.068 * math.cos(b), 0.068 * math.sin(b), gz - 0.066))           # pavilion
    for k in range(16):
        a = TAU * k / 16 + TAU / 32
        for h in (0.006, -0.006):
            pts.append((g * math.cos(a), g * math.sin(a), gz + h))                    # girdle
    pts.append((0, 0, gz - 0.13))                                                      # culet
    hull('stone', gem, pts)
    claw = [(0.009 * math.cos(TAU * i / 10), 0.009 * math.sin(TAU * i / 10)) for i in range(10)]
    for k in range(6):
        a = TAU * k / 6 + TAU / 12
        d = Vector((math.cos(a), math.sin(a), 0))
        cp = [Vector((0, 0, R + 0.03)) + d * 0.045,
              Vector((0, 0, gz - 0.07)) + d * 0.1,
              Vector((0, 0, gz)) + d * 0.138,
              Vector((0, 0, gz + 0.03)) + d * 0.122]
        curve = []
        for t in [i / 24 for i in range(25)]:      # a smooth claw through the four points
            seg = min(int(t * 3), 2); u = t * 3 - seg
            curve.append(cp[seg].lerp(cp[seg + 1], u))
        sweep('claw', yg, curve, claw, up=(d.x, d.y, 0))
        tip = lathe('tip', yg, fillet([(0, -0.012), (0.012, -0.012), (0.012, 0.012), (0, 0.012)], 0.011, 4), verts=24)
        tip.location = curve[-1]
    torus('basket', yg, 0.085, 0.008, loc=(0, 0, gz - 0.06))
    lathe('head', yg, [(0, R + 0.0), (0.045, R + 0.0), (0.03, gz - 0.1), (0, gz - 0.1)], verts=48)
    rig.rotation_euler = (math.radians(24), 0, 0)


def serum():
    amber = glass('#8c3a0a', ior=1.5)
    lathe('bottle', amber, fillet([(0, 0), (0.15, 0), (0.17, 0.02), (0.17, 0.36), (0.16, 0.41), (0.08, 0.45), (0.072, 0.47), (0.072, 0.54), (0, 0.54)], [0, 0.03, 0.02, 0.03, 0.03, 0.02, 0.01, 0.005, 0]))
    lathe('oil', mat('oil', '#d0761c', trans=1.0, ior=1.4), fillet([(0, 0.03), (0.135, 0.03), (0.148, 0.045), (0.148, 0.29), (0, 0.29)], 0.012))
    lathe('pipette', glass('#ffffff', ior=1.5), fillet([(0, 0.07), (0.012, 0.08), (0.018, 0.13), (0.018, 0.6), (0, 0.6)], 0.006))
    lathe('label', mat('label', tex='serum.png', rough=0.5, coat=0.2), [(0.1715, 0.07), (0.1715, 0.3)], arc=math.radians(262))
    black = mat('collar', '#141414', rough=0.28, coat=0.4)
    lathe('collar', black, fillet([(0, 0.46), (0.098, 0.46), (0.1, 0.6), (0.075, 0.61), (0, 0.61)], 0.008), verts=240, ribs=(48, 0.03, 0.47, 0.59, 1))
    rubber = mat('bulb', '#1c1c1c', rough=0.55, bump=0.08, bump_scale=60)
    prof = [(0, 0.6), (0.066, 0.6), (0.07, 0.66), (0.078, 0.72), (0.074, 0.78), (0.05, 0.83), (0.0, 0.845)]
    lathe('bulb', rubber, fillet(prof, [0, 0.01, 0.02, 0.03, 0.03, 0.03, 0]), verts=160, ribs=(16, 0.05, 0.6, 0.67, 2))


def phone():
    w, h, r = 0.44, 0.9, 0.075
    frame = mat('frame', '#3a3d44', metal=1, rough=0.25, aniso=0.5)
    slab('body', frame, rrect(w, h, r, 10), -0.024, 0.048, mods=[('BEVEL', dict(width=0.012, segments=6, limit_method='ANGLE'))])
    black = mat('bezel', '#050505', rough=0.06, coat=1)
    slab('glass', black, rrect(w - 0.014, h - 0.014, r - 0.007, 10), -0.0262, 0.004, mods=[('BEVEL', dict(width=0.0025, segments=3, limit_method='ANGLE'))])
    slab('screen', mat('screen', tex='screen.png', rough=0.18, coat=1, glow=0.1), rrect(w - 0.036, h - 0.036, r - 0.018, 10), -0.0264, 0.0004, smooth=False)
    slab('island', black, rrect(0.11, 0.032, 0.016, 6), -0.0268, 0.0004, smooth=False).location = (0, 0, 0.395)
    for x, z, ln in ((-1, 0.2, 0.07), (-1, 0.1, 0.07), (-1, 0.3, 0.03), (1, 0.17, 0.12)):
        box('button', frame, 0.012, 0.016, ln, loc=(x * (w / 2 + 0.003), 0, z), bevel=0.005)
    # the cameras on the back
    plate_ = slab('bump', mat('back', '#2c2f36', rough=0.2, coat=1), rrect(0.18, 0.18, 0.045, 8), 0.024, 0.01, mods=[('BEVEL', dict(width=0.004, segments=3, limit_method='ANGLE'))])
    plate_.location = (-0.1, 0, 0.3)
    for dx, dz in ((-0.04, 0.04), (0.04, 0.0), (-0.04, -0.04)):
        lens = lathe('lens', mat('lens', '#0b0b10', rough=0.02, coat=1), fillet([(0, 0), (0.032, 0), (0.032, 0.012), (0, 0.012)], 0.004))
        place(lens, (-math.pi / 2, 0, 0), (-0.1 + dx, 0.034, 0.3 + dz))


BUILD = dict(perfume=perfume, protein=protein, lipstick=lipstick, headphones=headphones,
             watch=watch, ring=ring, serum=serum, phone=phone)
BUILD[SLUG]()

# glass lets light through to what is inside it (the juice, the dial): without caustics, a glass
# that cast shadows would leave them in the dark
for ob in rig.children:
    for m in ob.data.materials:
        b_ = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        if b_.inputs['Transmission Weight'].default_value > 0:
            ob.visible_shadow = False


def export_glb(path):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    parts = []
    for ob in list(rig.children):
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        me.transform(ob.matrix_world)
        nob = bpy.data.objects.new(ob.name + '-baked', me)
        scene.collection.objects.link(nob)
        parts.append(nob)
    for ob in list(rig.children):
        bpy.data.objects.remove(ob)
    bpy.ops.object.select_all(action='DESELECT')
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    ob = parts[0]
    ob.name = ob.data.name = SLUG
    vs = [v.co for v in ob.data.vertices]
    lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    k = 1.0 / max(hi - lo)
    ob.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation(-(lo + hi) / 2))
    for im in bpy.data.images:
        if im.size[0] and max(im.size) > 1024:
            f = 1024 / max(im.size)
            im.scale(max(1, round(im.size[0] * f)), max(1, round(im.size[1] * f)))
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True)
    try:
        bpy.ops.export_scene.gltf(**kw, export_image_format='JPEG', export_image_quality=86)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)
    print('GLB', path, os.path.getsize(path))


if GLB:
    export_glb(GLB)
    sys.exit(0)

# ---- fit it to the frame: centred, as tall as the frame allows, as wide as it may turn ------------
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
pts = [ob.evaluated_get(dg).matrix_world @ Vector(c) for ob in rig.children for c in ob.evaluated_get(dg).bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
mid, size = (lo + hi) / 2, hi - lo
s = min(1.0 / max(size.x, size.y * 0.8), 1.22 / size.z)
holder = bpy.data.objects.new('holder', None)
scene.collection.objects.link(holder)
rig.parent = holder
holder.scale = (s, s, s)
holder.location = -mid * s

# the turn: a sway either way and a little nod, one full cycle in the loop, so it closes seamlessly
spin = bpy.data.objects.new('spin', None)
scene.collection.objects.link(spin)
holder.parent = spin
for f in range(1, FRAMES + 2):
    t = 2 * math.pi * (f - 1) / FRAMES
    spin.rotation_euler = (math.radians(6) * math.cos(t), 0, math.radians(32) * math.sin(t))
    spin.keyframe_insert('rotation_euler', frame=f)

# ---- camera, light, render ------------------------------------------------------------------
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scene.collection.objects.link(cam)
cam.data.lens, cam.data.sensor_fit, cam.data.sensor_width = 70, 'HORIZONTAL', 36
d = 1.32 * 70 / 36
el = math.radians(10)
cam.location = (0, -d * math.cos(el), d * math.sin(el))
cam.rotation_euler = (math.pi / 2 - el, 0, 0)
scene.camera = cam

target = bpy.data.objects.new('target', None)
scene.collection.objects.link(target)


def light(name, loc, energy, size, color=(1, 1, 1)):
    l = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
    l.data.energy, l.data.size, l.data.color = energy, size, color
    l.location = loc
    c = l.constraints.new('TRACK_TO'); c.target = target; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    scene.collection.objects.link(l)


light('key', (-1.8, -2.2, 2.4), 300, 2.4)
light('fill', (2.4, -1.6, 0.4), 110, 3.0, (0.96, 1.0, 0.9))
light('rim', (0.6, 2.4, 1.8), 280, 1.6)

# the world: Blender's own studio light map, for something to shine in the gold, glass and steel
# (it is not seen: the film is transparent)
world = bpy.data.worlds.new('world'); scene.world = world
world.use_nodes = True
nt = world.node_tree
bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
hdr = os.path.join(bpy.utils.system_resource('DATAFILES'), 'studiolights', 'world', 'studio.exr')
if os.path.exists(hdr):
    env = nt.nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(hdr)
    nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.9
else:
    bg.inputs[0].default_value = (*lin('#eef3e0'), 1)
    bg.inputs[1].default_value = 0.55

scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == 'METAL'
    scene.cycles.device = 'GPU'
except (TypeError, AttributeError):
    pass
cy = scene.cycles
cy.samples = SAMPLES
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.02
cy.use_denoising = True
cy.max_bounces, cy.transmission_bounces, cy.glossy_bounces = 16, 16, 8
cy.caustics_reflective = cy.caustics_refractive = False
cy.film_transparent_glass = GLASS_ALPHA
scene.view_settings.view_transform = 'AgX'
scene.view_settings.exposure = 0.45
try:
    scene.view_settings.look = 'AgX - Punchy'
except TypeError:
    pass
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100
r.film_transparent = True
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'
r.fps = 24
scene.frame_start, scene.frame_end = 1, (1 if STILL else FRAMES)
os.makedirs(OUT, exist_ok=True)
r.filepath = os.path.join(OUT, '')
bpy.ops.render.render(animation=True)
