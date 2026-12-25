# Politicando 2026: what every picture of this folder shares — colours, materials, simple solids, lights, camera, the shot. Not a program: the other files import it.
# Every object is a scene built from nothing; its .blend is written beside its picture, so that it can be opened and changed by hand. The game uses only the .webp made from the pictures (scripts/build-ruota.py, scripts/build-asset.py).
import bpy, math, sys, os
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['out']
OUT = os.path.abspath(argv[0]); ONLY = argv[1:]; os.makedirs(OUT, exist_ok=True)
hexc = lambda h: tuple(((int(h[i:i+2], 16) / 255) ** 2.2) for i in (1, 3, 5)) + (1,)
GOLD, GOLD_L, GOLD_D, GREEN, GREEN_D, IVORY, RED, COAL, STEEL = '#c4a66a', '#e3d2a8', '#8e7440', '#1f6a4a', '#10372a', '#efe9d8', '#a63a32', '#1d1e1a', '#4b5250'

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 72; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.seed = 0; s.cycles.use_animated_seed = False   # the same scene gives the same picture
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; s.cycles.device = 'GPU'
    except Exception: pass
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .57, .52, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .42
MATS = {}
def mat(color, metal=0.0, rough=.42, coat=0.0):
    key = (color, metal, rough, coat)
    m = bpy.data.materials.new(str(key)); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(color); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = coat
    return m
METAL = [GOLD, GOLD_L]   # the frame of the free wheel is the same object in silver
gold = lambda r=.32: mat(METAL[0], .92, r)
def put(o, m, bevel=0, seg=3, smooth=True):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        n = o.modifiers.new('n', 'WEIGHTED_NORMAL') if bevel else None
        if n: n.keep_sharp = True
    return o
def box(size, at, m, bevel=.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return put(o, m, bevel)
def cyl(r, h, at, m, bevel=.02, rot=(0, 0, 0), v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=at, rotation=rot, vertices=v); return put(bpy.context.object, m, bevel)
def ring(R, r, at, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=at, rotation=rot, major_segments=160, minor_segments=20); return put(bpy.context.object, m)
def ball(r, at, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=32, ring_count=16); return put(bpy.context.object, m)
def poly(points, depth, at, m, bevel=.03, rot=(0, 0, 0), holes=()):
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = depth / 2; c.bevel_depth = bevel; c.bevel_resolution = 3
    for shape in [points, *holes]:   # a hole is one more closed line inside: a wall with its door is ONE wall
        s = c.splines.new('POLY'); s.points.add(len(shape) - 1); s.use_cyclic_u = True
        for q, p in zip(s.points, shape): q.co = (p[0], p[1], 0, 1)
    o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot; c.materials.append(m); return o
star = lambda R, r=.4, n=5: [(math.sin(k * math.pi / n) * (R if k % 2 == 0 else R * r), math.cos(k * math.pi / n) * (R if k % 2 == 0 else R * r)) for k in range(2 * n)]
def light(at, energy, size, color=(1, 1, 1), aim=(0, 0, 0), name='luce'):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size; d.color = color; o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def rig(aim, key=900, fill=380, rim=300, reach=8.0, warm=(1, .94, .84), cool=(.93, .97, 1), side=-1, soft=5.0):
    """the one light of the scenes: the KEY from above on one side, large, so that shadows are soft and all go the same way; the FILL from the other side, wider and weaker; the RIM from behind, that detaches what is in front"""
    x, y, z = aim; light((x + side * reach * .8, y - reach * .95, z + reach * .75), key, soft, warm, aim, 'principale'); light((x - side * reach * .85, y - reach * .8, z + reach * .4), fill, soft * 1.5, cool, aim, 'riempimento'); light((x - side * reach * .25, y + reach * .12, z + reach * .8), rim, soft, warm, aim, 'controluce')
def camera(at, aim, lens=70, ortho=None, shift=0.0):
    d = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); d.lens = lens; d.shift_y = shift   # looking straight and moving the picture up keeps walls and doors upright
    if ortho: d.type = 'ORTHO'; d.ortho_scale = ortho
    bpy.context.scene.camera = o
def studio(aim=(0, 0, .8)):
    light((-4, -5, 6), 520, 3.2, (1, .97, .9), aim, 'principale'); light((5, -3, 3.4), 190, 4, (.92, .97, 1), aim, 'riempimento'); light((1, 5, 5), 420, 2.4, (1, .95, .84), aim, 'controluce'); light((0, -6, 1.2), 70, 5, (1, 1, 1), aim, 'fronte')
def shoot(name, w=760, h=640):   # PROVA=1 in the environment: a quick small picture, to look at while working
    s = bpy.context.scene; quick = bool(os.environ.get('PROVA')); s.render.resolution_percentage = 60 if quick else 100; s.cycles.samples = 20 if quick else s.cycles.samples; s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend'), compress=True); bpy.ops.render.render(write_still=True)

# ---------- more solids, used by the scenes ----------
def cone(r1, r2, h, at, m, rot=(0, 0, 0), v=48, bevel=0):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=h, location=at, rotation=rot, vertices=v); return put(bpy.context.object, m, bevel)
def glow(color, power):
    m = bpy.data.materials.new('luce'); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = hexc(color); b.inputs['Emission Color'].default_value = hexc(color); b.inputs['Emission Strength'].default_value = power; return m
def noise(color, dark, scale=6.0, rough=.5, metal=0.0, stretch=(1, 1, 1), detail=6.0, sharp=(.35, .7)):
    """a material with a grain: marble, stone, wood, brushed metal"""
    m = mat(color, metal, rough); n = m.node_tree; b = n.nodes['Principled BSDF']; t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail
    co = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; r = n.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = sharp; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = hexc(dark), hexc(color)
    n.links.new(co.outputs['Object'], mp.inputs[0]); n.links.new(mp.outputs[0], t.inputs['Vector']); n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Base Color']); return m
def plaster(color, dark, rough=.8, scale=1.1):
    """the wall of a palace: one colour that changes a little, without spots"""
    return noise(color, dark, scale, rough, 0, (1, 1, 1.6), 9, (.2, .86))
def veins(color, dark, scale=1.4, rough=.3, thin=.16):
    """marble with thin veins"""
    m = mat(color, 0, rough); n = m.node_tree; b = n.nodes['Principled BSDF']; w = n.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = 14 if thin > .1 else 7; w.inputs['Detail'].default_value = 5; w.inputs['Detail Scale'].default_value = 1.1
    co = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (.3, .5, .9); r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0, thin; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = hexc(dark), hexc(color)
    n.links.new(co.outputs['Object'], mp.inputs[0]); n.links.new(mp.outputs[0], w.inputs['Vector']); n.links.new(w.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Base Color']); return m
def mesh(verts, faces, m, bevel=0, smooth=False):
    d = bpy.data.meshes.new('m'); d.from_pydata(verts, [], faces); d.update(); o = bpy.data.objects.new('m', d); bpy.context.collection.objects.link(o); return put(o, m, bevel, smooth=smooth)
def world(color, power):
    n = bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value = hexc(color); n.inputs[1].default_value = power
def sky(top, low, power=1.0):
    """a wall of sky behind everything: two colours, no picture"""
    m = bpy.data.materials.new('cielo'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial'); e = n.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = power
    c = n.nodes.new('ShaderNodeTexCoord'); s = n.nodes.new('ShaderNodeSeparateXYZ'); r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = hexc(low), hexc(top)
    n.links.new(c.outputs['Generated'], s.inputs[0]); n.links.new(s.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], e.inputs[0]); n.links.new(e.outputs[0], o.inputs[0]); return m
def opaque():
    bpy.context.scene.render.film_transparent = False
def run(table):
    for name, make in table.items():
        if not ONLY or name in ONLY: reset(); make(); print('RENDER', name, flush=True)
arch = lambda w, h, n=28: [(-w, 0), (w, 0), *((math.cos(math.pi * k / n) * w, h + math.sin(math.pi * k / n) * w) for k in range(n + 1))]   # the line of an opening with a round top: half width, height where the round begins
def gate(a, b, h, x=0.0):   # the frame of such an opening, in one line: a = half width of the opening, b = half width outside
    up = lambda w: [(x + p, z) for p, z in arch(w, h)[2:]]; return [(x + a, 0), (x + b, 0), *up(b), (x - b, 0), (x - a, 0), *reversed(up(a))]
def pierced(w, top, doors):   # a wall as wide as 2w with its doors (x, half width, height of the round), from left to right
    pts = [(-w, 0)]
    for x, q, z0 in doors: pts += [(x - q, 0), *reversed([(x + p, z) for p, z in arch(q, z0)[2:]]), (x + q, 0)]
    return pts + [(w, 0), (w, top), (-w, top)]
