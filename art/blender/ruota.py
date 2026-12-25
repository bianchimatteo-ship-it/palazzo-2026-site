# Politicando 2026: the frame of the wheel and its token, modelled and rendered from this script alone (no add-on, no external file).
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/blender/ruota.py -- <output folder> [name ...]
# Every object is a scene built from nothing; the .blend of each one is written beside its picture, so that it can be opened and changed by hand. The game uses only the .webp made from the pictures (scripts/build-ruota.py).
import bpy, math, sys, os
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['out']
OUT = os.path.abspath(argv[0]); ONLY = argv[1:]; os.makedirs(OUT, exist_ok=True)
hexc = lambda h: tuple(((int(h[i:i+2], 16) / 255) ** 2.2) for i in (1, 3, 5)) + (1,)
GOLD, GOLD_L, GOLD_D, GREEN, GREEN_D, IVORY, RED, COAL, STEEL = '#c4a66a', '#e3d2a8', '#8e7440', '#1f6a4a', '#10372a', '#efe9d8', '#a63a32', '#1d1e1a', '#4b5250'

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 72; s.cycles.use_denoising = True; s.cycles.max_bounces = 6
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
def poly(points, depth, at, m, bevel=.03, rot=(0, 0, 0)):
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = depth / 2; c.bevel_depth = bevel; c.bevel_resolution = 3
    s = c.splines.new('POLY'); s.points.add(len(points) - 1); s.use_cyclic_u = True
    for q, p in zip(s.points, points): q.co = (p[0], p[1], 0, 1)
    o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot; c.materials.append(m); return o
star = lambda R, r=.4, n=5: [(math.sin(k * math.pi / n) * (R if k % 2 == 0 else R * r), math.cos(k * math.pi / n) * (R if k % 2 == 0 else R * r)) for k in range(2 * n)]
def light(at, energy, size, color=(1, 1, 1), aim=(0, 0, 0)):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = energy; d.size = size; d.color = color; o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def camera(at, aim, lens=70, ortho=None):
    d = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); d.lens = lens
    if ortho: d.type = 'ORTHO'; d.ortho_scale = ortho
    bpy.context.scene.camera = o
def studio(aim=(0, 0, .8)):
    light((-4, -5, 6), 520, 3.2, (1, .97, .9), aim); light((5, -3, 3.4), 190, 4, (.92, .97, 1), aim); light((1, 5, 5), 420, 2.4, (1, .95, .84), aim); light((0, -6, 1.2), 70, 5, (1, 1, 1), aim)
def shoot(name, w=760, h=640):
    s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend'), compress=True); bpy.ops.render.render(write_still=True)

# ---------- pieces ----------
def gettone():
    g = gold(.28); rot = (math.radians(90), 0, 0); f = lambda y: (0, y, 1.1)
    cyl(1.1, .2, f(0), g, .05, rot); cyl(.93, .06, f(-.1), mat(GREEN_D, .1, .3, .6), .01, rot); ring(1.0, .05, f(-.11), g, rot); ring(.52, .03, f(-.13), g, rot)
    for k in range(10): a = k * math.pi / 5; box((.022, .05, .36), (math.sin(a) * .74, -.13, 1.1 + math.cos(a) * .74), g, .005, (0, a, 0))
    poly(star(.42, .42), .09, f(-.16), g, .02, rot); studio((0, 0, 1.1)); camera((2.2, -6.6, 1.9), (0, 0, 1.08), 84); shoot('gettone-ruota', 560, 560)
def ruota(name='ruota-cornice'):
    # seen from the front, flat: what turns (the slices with their words) is drawn by the game under this frame, so it can be read in every language
    g = gold(.3); d = mat(GREEN_D, .15, .35, .5); rot = (math.radians(90), 0, 0)
    ring(4.62, .2, (0, 0, 0), g, rot); ring(4.98, .06, (0, -.05, 0), gold(.24), rot); ring(4.2, .09, (0, -.06, 0), g, rot)
    bpy.ops.mesh.primitive_torus_add(major_radius=4.42, minor_radius=.19, major_segments=200, minor_segments=20, rotation=rot, location=(0, .02, 0)); put(bpy.context.object, d)
    for k in range(40):
        a = (k + .5) * math.pi / 20; ball(.075, (math.sin(a) * 4.42, -.2, math.cos(a) * 4.42), mat(METAL[1], .85, .25) if k % 2 else mat(IVORY, .1, .35))
    cyl(1.06, .3, (0, -.1, 0), g, .06, rot); cyl(.88, .1, (0, -.3, 0), d, .02, rot); ring(.88, .05, (0, -.34, 0), g, rot); poly(star(.58, .42), .12, (0, -.4, 0), g, .03, rot)
    p = [(0, -.98), (-.46, .12), (-.4, .46), (0, .62), (.4, .46), (.46, .12)]; poly(p, .26, (0, -.46, 4.76), mat(RED, .1, .35, .5), .03, rot); poly([(x * 1.2, y * 1.16) for x, y in p], .12, (0, -.36, 4.76), g, .04, rot); ball(.17, (0, -.66, 4.98), g)
    light((-7, -11, 9), 2100, 6, (1, .97, .9)); light((8, -9, 2), 700, 8, (.92, .97, 1)); light((0, -14, -7), 500, 8)
    camera((0, -30, .16), (0, 0, .16), 50, 10.9); shoot(name, 1080, 1080)

def argento():
    METAL[:] = ['#b9bab4', '#e6e6e0']; ruota('ruota-cornice-argento'); METAL[:] = [GOLD, GOLD_L]
# the four resources of a prize, as objects: coins, the treasury of the party, the scales of the political capital, the megaphone of the campaign
def frame(name, aim=(0, 0, .9), lens=86, at=(3.2, -7.6, 3.1)):
    studio(aim); camera(at, aim, lens); shoot(name, 560, 480)
def fondi():
    def coin(at, rot=(0, 0, 0)):
        c = cyl(.62, .15, at, gold(.27), .03, rot); r = ring(.5, .025, at, gold(.22), rot); m = Vector((0, 0, .078)); m.rotate(c.rotation_euler); r.location = Vector(at) + m; st = poly(star(.34, .44), .05, Vector(at) + m, gold(.2), .012, rot); return c
    for k in range(7): coin((-.62 + (k % 2) * .03, .1, .08 + k * .16))
    for k in range(4): coin((.72 - (k % 2) * .03, .3, .08 + k * .16))
    coin((.3, -.95, .08)); coin((.33, -.93, .24)); coin((1.42, -.62, .5), (math.radians(68), 0, math.radians(38)))
    frame('premio-fondi', (.2, 0, .55), 84)
def tesoreria():
    iv, g, d = mat(IVORY, .05, .5), gold(.28), mat(GREEN, .1, .4, .4)
    for k, w in enumerate((3.0, 2.7, 2.4)): box((w, 1.9 - k * .2, .15), (0, 0, .075 + k * .15), iv, .02)
    box((2.0, 1.1, 1.05), (0, .12, .98), d, .02); box((.5, .06, .8), (0, -.46, .86), mat(GREEN_D, .2, .3), .02); ball(.05, (.14, -.51, .86), g)
    for x in (-.93, -.42, .42, .93): cyl(.12, 1.0, (x, -.62, .97), iv, .01, v=32); box((.32, .32, .08), (x, -.62, 1.5), g, .015); box((.32, .32, .07), (x, -.62, .49), g, .015)
    box((2.45, 1.6, .16), (0, 0, 1.63), iv, .02); poly([(-1.28, 0), (1.28, 0), (0, .66)], 1.5, (0, 0, 1.72), iv, .02, (math.radians(90), 0, 0)); poly([(-.95, .08), (.95, .08), (0, .55)], .06, (0, -.78, 1.72), d, .01, (math.radians(90), 0, 0)); cyl(.17, .07, (0, -.84, 1.96), g, .015, (math.radians(90), 0, 0))
    cyl(.025, .8, (0, 0, 2.72), g, .005, v=16)
    for k, c in enumerate((GREEN, IVORY, RED)): box((.2, .03, .38), (.13 + k * .2, 0, 2.9), mat(c, 0, .5), .004)
    frame('premio-tesoreria', (.05, 0, 1.5), 62)
def capitale():
    g, d = gold(.26), mat(GREEN_D, .1, .3, .6)
    cyl(.85, .16, (0, 0, .08), g, .04); cyl(.7, .16, (0, 0, .22), d, .03); cyl(.09, 1.95, (0, 0, 1.2), g, .02); ball(.17, (0, 0, 2.24), g); ball(.13, (0, 0, .42), g)
    tilt = math.radians(7); box((2.7, .1, .12), (0, 0, 2.02), g, .03, (0, tilt, 0))
    for side in (-1, 1):
        x, z = side * 1.27, 2.02 - side * math.sin(tilt) * 1.27; ball(.09, (x, 0, z), g); low = z - 1.06
        for k in range(3):
            a = k * 2.094 + .5; p, q = Vector((x, 0, z)), Vector((x + math.cos(a) * .52, math.sin(a) * .52, low)); m = (p + q) / 2; c = cyl(.014, (q - p).length, m, g, 0, v=10); c.rotation_euler = (q - p).to_track_quat('Z', 'Y').to_euler()
        cyl(.56, .07, (x, 0, low - .02), g, .03); cyl(.48, .05, (x, 0, low + .02), d, .01)
    cyl(.26, .13, (1.27, 0, .93), mat(RED, .1, .35, .5), .03); cyl(.26, .13, (-1.27, -.02, 1.27), mat(IVORY, .05, .4), .03)
    frame('premio-capitale', (0, 0, 1.18), 80, (2.4, -7.9, 2.7))
def preparazione():
    iv, g, r, d = mat(IVORY, .05, .38, .5), gold(.26), mat(RED, .1, .36, .5), mat(GREEN_D, .1, .32, .5); rot = Vector((-.82, -.42, .3)).to_track_quat('Z', 'Y').to_euler(); ax = Vector((-.82, -.42, .3)).normalized(); o = Vector((.15, 0, 1.15))
    bpy.ops.mesh.primitive_cone_add(radius1=.27, radius2=1.0, depth=1.7, location=o + ax * .55, rotation=rot, vertices=96, end_fill_type='NOTHING'); c = put(bpy.context.object, iv); m = c.modifiers.new('s', 'SOLIDIFY'); m.thickness = .06
    bpy.ops.mesh.primitive_cone_add(radius1=.24, radius2=.9, depth=1.6, location=o + ax * .56, rotation=rot, vertices=96, end_fill_type='NGON'); put(bpy.context.object, r)
    ring(1.0, .06, o + ax * 1.4, g, rot); ring(.62, .035, o + ax * .56, g, rot); cyl(.3, .62, o - ax * .55, d, .05, rot); ring(.3, .045, o - ax * .28, g, rot); cyl(.2, .16, o - ax * .92, g, .03, rot)
    h = Vector((.25, .1, -.95)).normalized(); cyl(.12, .85, o - ax * .5 + h * .62, g, .04, h.to_track_quat('Z', 'Y').to_euler()); ball(.13, o + ax * 1.28, g)
    frame('premio-preparazione', (-.25, 0, 1.12), 82)

ALL = {'premio-fondi': fondi, 'premio-tesoreria': tesoreria, 'premio-capitale': capitale, 'premio-preparazione': preparazione, 'ruota-cornice-argento': argento, 'gettone-ruota': gettone, 'ruota-cornice': ruota}
for name, make in ALL.items():
    if not ONLY or name in ONLY: reset(); make(); print('RENDER', name, flush=True)
