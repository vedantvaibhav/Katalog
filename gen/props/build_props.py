# The hero's products from every aisle (16 Dec 2026: the owner, "move a little bit away from just
# fashion... build a bunch of other elements also using Blender with this level of transparency").
# Each is modelled here from primitives, turns gently on a seamless loop, and is rendered with a
# transparent background, like the garments (public/wardrobe/<slug>.webm|mp4|webp). The bounce is
# the page's (site.css), not the render's.
#
#   blender -b -P gen/props/build_props.py -- <slug> <out-dir> [--still]
#
# --still renders frame 1 only, to look at. encode.sh turns the frames into the three files.

import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
SLUG, OUT = argv[0], argv[1]
STILL = '--still' in argv
FRAMES = 96            # 4 s at 24 fps
W, H = 720, 900        # the 4:5 frame the hero's props use

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def lin(hexstr):
    """An sRGB hex colour, as Blender's linear RGB."""
    c = [int(hexstr[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, hexstr, metal=0.0, rough=0.4, coat=0.0, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    col = (*lin(hexstr), 1)
    b.inputs['Base Color'].default_value = col
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    if glow:
        b.inputs['Emission Color'].default_value = col
        b.inputs['Emission Strength'].default_value = glow
    return m


rig = bpy.data.objects.new('rig', None)
scene.collection.objects.link(rig)


def finish(ob, m, bevel=0.0, segs=5, smooth=True):
    ob.data.materials.append(m)
    if smooth:
        ob.data.shade_smooth()
    if bevel:
        mod = ob.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, segs, 'ANGLE'
        mod.harden_normals = False
    ob.parent = rig
    return ob


def bake(ob, scale=(1, 1, 1), rot=(0, 0, 0), loc=(0, 0, 0)):
    """Puts the size and turn into the mesh itself, so a bevel stays even."""
    ob.data.transform(Matrix.Diagonal((*scale, 1)))
    ob.data.transform(Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z'))
    ob.location = loc
    return ob


def cyl(r, h, loc=(0, 0, 0), rot=(0, 0, 0), verts=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=1, depth=1)
    return bake(bpy.context.object, (r, r, h), rot, loc)


def box(sx, sy, sz, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1)
    return bake(bpy.context.object, (sx, sy, sz), rot, loc)


def ball(sx, sy, sz, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1)
    return bake(bpy.context.object, (sx, sy, sz), loc=loc)


def torus(R, r, loc=(0, 0, 0), rot=(0, 0, 0), keep=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=24)
    ob = bake(bpy.context.object, rot=rot, loc=loc)
    if keep:   # keep only part of the ring (headphones' band)
        bm = bmesh.new(); bm.from_mesh(ob.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v.co)], context='VERTS')
        bm.to_mesh(ob.data); bm.free()
    return ob


INK, WHITE, GREEN, LIME = '#1a1a1a', '#f4f2ee', '#22c55e', '#c8f25a'
gold = lambda: mat('gold', '#f3c66a', metal=1, rough=0.3)


# ---- the products -------------------------------------------------------------------------
def perfume():
    finish(box(0.62, 0.34, 0.66, (0, 0, 0)), mat('glass', '#f6c9d2', rough=0.12, coat=1), bevel=0.07, segs=8)
    finish(box(0.44, 0.2, 0.48, (0, -0.075, 0.02)), mat('juice', '#ee9fb2', rough=0.1, coat=1), bevel=0.05, segs=6)
    finish(cyl(0.075, 0.08, (0, 0, 0.37)), gold(), bevel=0.01)
    finish(box(0.3, 0.3, 0.26, (0, 0, 0.53)), mat('cap', INK, rough=0.18, coat=1), bevel=0.05, segs=6)


def protein():
    finish(cyl(0.36, 0.62, (0, 0, 0)), mat('tub', WHITE, rough=0.5), bevel=0.04, segs=6)
    finish(cyl(0.363, 0.3, (0, 0, -0.02)), mat('label', GREEN, rough=0.35), bevel=0.0, smooth=True)
    finish(cyl(0.364, 0.05, (0, 0, 0.07)), mat('stripe', LIME, rough=0.35))
    finish(cyl(0.385, 0.12, (0, 0, 0.36)), mat('lid', INK, rough=0.3, coat=0.6), bevel=0.03, segs=6)


def lipstick():
    finish(cyl(0.13, 0.46, (0, 0, -0.2)), mat('base', INK, rough=0.15, coat=1), bevel=0.02)
    finish(cyl(0.118, 0.17, (0, 0, 0.1)), gold(), bevel=0.012)
    b = cyl(0.096, 0.3, (0, 0, 0.32))
    for v in b.data.vertices:          # the slanted tip
        if v.co.z > 0:
            v.co.z += v.co.x * 0.9 - 0.02
    finish(b, mat('bullet', '#b3122f', rough=0.28, coat=0.5), bevel=0.03, segs=6)
    rig.rotation_euler = (0, math.radians(-12), 0)


def headphones():
    shell, pad = mat('shell', '#c9bbff', rough=0.35, coat=0.4), mat('pad', '#2b2733', rough=0.7)
    finish(torus(0.44, 0.045, (0, 0, 0.02), rot=(math.pi / 2, 0, 0), keep=lambda c: c.z > -0.06), shell)
    for s in (-1, 1):
        finish(cyl(0.17, 0.13, (s * 0.44, 0, -0.14), rot=(0, math.pi / 2, 0)), shell, bevel=0.04, segs=6)
        finish(torus(0.12, 0.055, (s * 0.37, 0, -0.14), rot=(0, math.pi / 2, 0)), pad)
        finish(cyl(0.02, 0.18, (s * 0.44, 0, -0.03)), mat('arm', '#a99bea', metal=0.4, rough=0.3))


def watch():
    steel = mat('steel', '#cfd2d6', metal=1, rough=0.2)
    strap = mat('strap', '#8b5a3a', rough=0.55)
    finish(cyl(0.23, 0.08, rot=(math.pi / 2, 0, 0)), steel, bevel=0.025, segs=6)
    finish(cyl(0.2, 0.084, rot=(math.pi / 2, 0, 0)), mat('dial', '#f7f5ef', rough=0.3))
    finish(cyl(0.03, 0.07, (0.25, 0, 0.0), rot=(0, math.pi / 2, 0)), steel, bevel=0.008)
    finish(box(0.012, 0.01, 0.13, (0, -0.048, 0.055)), mat('hand', INK))
    finish(box(0.012, 0.01, 0.09, (0.032, -0.05, -0.02), rot=(0, math.radians(-60), 0)), mat('hand2', INK))
    finish(cyl(0.018, 0.012, (0, -0.05, 0), rot=(math.pi / 2, 0, 0)), mat('pin', GREEN))
    for s in (-1, 1):
        finish(box(0.22, 0.04, 0.4, (0, 0.035, s * 0.4), rot=(s * math.radians(-14), 0, 0)), strap, bevel=0.018)


def ring():
    finish(torus(0.3, 0.055, rot=(math.pi / 2, 0, 0)), gold())
    gem = mat('gem', '#dff7ea', rough=0.04, coat=1)
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.13, radius2=0.075, depth=0.07)
    finish(bake(bpy.context.object, loc=(0, 0, 0.47)), gem, smooth=False)
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.13, radius2=0.0, depth=0.13)
    finish(bake(bpy.context.object, rot=(math.pi, 0, 0), loc=(0, 0, 0.37)), gem, smooth=False)
    finish(cyl(0.09, 0.08, (0, 0, 0.36), verts=32), gold(), bevel=0.01)


def serum():
    amber = mat('amber', '#9a4a12', rough=0.1, coat=1)
    finish(cyl(0.17, 0.44, (0, 0, 0)), amber, bevel=0.05, segs=8)
    finish(cyl(0.172, 0.2, (0, 0, -0.03)), mat('label', '#f7f3ea', rough=0.45))
    finish(cyl(0.173, 0.025, (0, 0, 0.05)), mat('line', GREEN, rough=0.35))
    finish(cyl(0.085, 0.12, (0, 0, 0.27)), mat('collar', INK, rough=0.25, coat=0.6), bevel=0.02)
    finish(ball(0.075, 0.075, 0.12, (0, 0, 0.42)), mat('bulb', '#262626', rough=0.6))


def phone():
    finish(box(0.44, 0.045, 0.9), mat('body', INK, metal=0.3, rough=0.25, coat=0.8), bevel=0.07, segs=10)
    finish(box(0.4, 0.01, 0.86, (0, -0.021, 0)), mat('screen', '#fbfbf8', rough=0.25, glow=0.35), bevel=0.05, segs=8)
    finish(box(0.16, 0.012, 0.16, (0, -0.027, 0.02)), mat('tile', GREEN, rough=0.3, glow=0.6), bevel=0.035, segs=6)
    finish(box(0.12, 0.012, 0.03, (0, -0.027, 0.39)), mat('island', INK), bevel=0.014, segs=4)
    row = mat('row', '#e4e2dc', rough=0.4)
    for z in (-0.17, -0.24):
        finish(box(0.3, 0.012, 0.035, (0, -0.027, z)), row, bevel=0.016, segs=4)
    finish(box(0.3, 0.012, 0.07, (0, -0.027, -0.33)), mat('buy', INK, rough=0.3), bevel=0.03, segs=5)


BUILD = dict(perfume=perfume, protein=protein, lipstick=lipstick, headphones=headphones,
             watch=watch, ring=ring, serum=serum, phone=phone)
BUILD[SLUG]()

# ---- fit it to the frame: centred, as tall as the frame allows, as wide as it may turn ------------
bpy.context.view_layer.update()
pts = [ob.matrix_world @ Vector(c) for ob in rig.children for c in ob.bound_box]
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

for engine in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        scene.render.engine = engine
        break
    except TypeError:
        pass
try:
    scene.eevee.taa_render_samples = 48
    scene.eevee.use_raytracing = True
except AttributeError:
    pass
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
