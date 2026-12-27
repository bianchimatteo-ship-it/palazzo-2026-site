# Politicando 2026: THE FLAG that crosses the screen between the opening and the Home. A real cloth (3 x 2 m, held at the hoist, in a gusty wind) is simulated here, and for each picture the light that falls on it is computed by Cycles:
# sun, sky, the shadow of a fold on the next one, the light that comes through the fabric. The game (src/boot-flag.js) gets the shape and the light, not pictures: it draws them itself, sharp on every screen, and adds the colours, the weave and the seams.
#   blender --background --factory-startup --python-exit-code 1 --python art/blender/bandiera.py -- <folder> [file of the game]        (PROVA=1: few pictures and little light)
# File: 'PFL1', columns, rows, pictures, pictures a second (uint16 each), millimetres of a step (float32), the first shape (int16 x 3), then for each next picture the difference (int8 x 3); at the end the light (uint8) of every point of every picture.
import sys, os, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); argv = sys.argv[sys.argv.index('--') + 1:]; FILE = os.path.abspath(argv[1]) if len(argv) > 1 else os.path.join(HERE, '..', '..', 'src', 'art', 'bandiera.bin')
quick = bool(os.environ.get('PROVA')); W, H, NX, NY, SKIP = 3.0, 2.0, 96, 64, 2; START, SHOTS, FPS, STEP = 70, 42, 24, 2.0
reset(); world('#9fb4c8', .55); s = bpy.context.scene; s.render.fps = FPS; s.gravity = (0, 0, float(os.environ.get('PESO', -.35)))
bpy.ops.mesh.primitive_grid_add(x_subdivisions=NX, y_subdivisions=NY, size=1, location=(0, 0, 0)); flag = bpy.context.object; me = flag.data
for v in me.vertices: x, y = v.co.x + .5, v.co.y; v.co = (x * W, .05 * math.sin(x * 7 + y * 3) * x, y * H)
me.update(); order = sorted(range(len(me.vertices)), key=lambda i: (round(-me.vertices[i].co.z, 4), round(me.vertices[i].co.x, 4))); grid = np.array(order).reshape(NY + 1, NX + 1)   # from the top left, row by row
pin = flag.vertex_groups.new(name='guida')
for row in grid:
    for i, at in enumerate(row): pin.add([int(at)], .75 if i < 2 else .16 + .10 * (1 - i / NX), 'REPLACE')
# the large folds are guided: two waves run along the cloth from the hoist to the free end, slanting as they do when the wind lifts it; the simulation does all the rest (tension, small folds, the ends that flap)
flag.shape_key_add(name='ferma'); waves = []
for name, folds, high, slant, turns in (('grande', 2.0, .25, .8, 1.2), ('piccola', 3.7, .055, -1.2, 1.9)):
    for part, turn in (('sin', math.sin), ('cos', math.cos)):
        q = flag.shape_key_add(name=f'{name}-{part}'); q.slider_min = -2; q.slider_max = 2; waves.append((q, turn, turns))
        for i, v in enumerate(me.vertices): x = v.co.x / W; q.data[i].co = (v.co.x * (.925 if name == 'grande' else 1), v.co.y + high * (.6 + .45 * x) * turn(x * folds * 2 * math.pi + slant * v.co.z), v.co.z)
base = flag.data.shape_keys.key_blocks['ferma']
for i, v in enumerate(me.vertices): base.data[i].co = v.co
for f in range(1, START + SHOTS + 3):
    a = f / FPS * 2 * math.pi
    for q, turn, turns in waves: q.value = (math.cos(a * turns) if turn is math.sin else -math.sin(a * turns)); q.keyframe_insert('value', frame=f)   # sin(kx - wt)
c = flag.modifiers.new('stoffa', 'CLOTH'); k = c.settings; k.quality = 10; k.mass = .16; k.air_damping = 1.4; k.tension_stiffness = k.compression_stiffness = 22; k.shear_stiffness = 9; k.bending_stiffness = 1.6; k.vertex_group_mass = 'guida'; k.pin_stiffness = 1.2
c.collision_settings.use_self_collision = not quick; c.collision_settings.self_distance_min = .012; c.point_cache.frame_start, c.point_cache.frame_end = 1, START + SHOTS + 2
def field(kind, at, rot, strength, **more):
    bpy.ops.object.effector_add(type=kind, location=at, rotation=rot); f = bpy.context.object.field; f.strength = strength
    for name, value in more.items(): setattr(f, name, value)
    return f
field('WIND', (-3, 0, 0), (0, math.radians(90), 0), float(os.environ.get('VENTO', 5)), flow=.5, noise=6, seed=5); field('WIND', (0, 4, -1), (math.radians(72), 0, 0), 3, flow=.4, noise=1.5, seed=9); field('TURBULENCE', (1, 0, 0), (0, 0, 0), float(os.environ.get('RAFFICA', 2.2)), size=.95, flow=.3, noise=1, seed=3)
# the fabric for the light: white, a little of the light comes through; the game multiplies it by the colours
m = bpy.data.materials.new('tela'); m.use_nodes = True; n = m.node_tree; out = n.nodes['Material Output']; n.nodes.remove(n.nodes['Principled BSDF']); a, b, mix = n.nodes.new('ShaderNodeBsdfDiffuse'), n.nodes.new('ShaderNodeBsdfTranslucent'), n.nodes.new('ShaderNodeMixShader')
a.inputs[0].default_value = b.inputs[0].default_value = (.8, .8, .8, 1); mix.inputs[0].default_value = .3; n.links.new(a.outputs[0], mix.inputs[1]); n.links.new(b.outputs[0], mix.inputs[2]); n.links.new(mix.outputs[0], out.inputs[0]); me.materials.append(m)
sun = bpy.data.objects.new('sole', bpy.data.lights.new('sole', 'SUN')); bpy.context.collection.objects.link(sun); sun.data.energy = 3.4; sun.data.angle = math.radians(5); sun.data.color = (1, .96, .9); sun.rotation_euler = (math.radians(48), 0, math.radians(-52))   # low, from the left and the front: it runs along the folds
back = bpy.data.objects.new('controluce', bpy.data.lights.new('controluce', 'SUN')); bpy.context.collection.objects.link(back); back.data.energy = 1.1; back.data.angle = math.radians(12); back.rotation_euler = (math.radians(-55), 0, math.radians(-30))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'bandiera.blend'), compress=True)
s.render.engine = 'CYCLES'; s.cycles.samples = 6 if quick else 160; s.render.bake.target = 'VERTEX_COLORS'; dep = bpy.context.evaluated_depsgraph_get(); pick = grid[::SKIP, ::SKIP]; rows, cols = pick.shape; shape, light_ = [], []
for f in range(1, START + SHOTS):
    s.frame_set(f)
    if f < START: continue
    ev = flag.evaluated_get(bpy.context.evaluated_depsgraph_get()); now = bpy.data.meshes.new_from_object(ev); o = bpy.data.objects.new('ora', now); bpy.context.collection.objects.link(o); flag.hide_render = True
    p = np.empty(len(now.vertices) * 3, 'f4'); now.vertices.foreach_get('co', p); p = p.reshape(-1, 3); shape.append(p[pick])
    now.color_attributes.new('luce', 'FLOAT_COLOR', 'POINT'); now.color_attributes.active_color_index = 0
    for g in now.polygons: g.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='COMBINED', pass_filter={'DIRECT', 'INDIRECT', 'DIFFUSE', 'TRANSMISSION'}, use_clear=True)
    q = np.empty(len(now.vertices) * 4, 'f4'); now.color_attributes[0].data.foreach_get('color', q); light_.append(q.reshape(-1, 4)[..., :3].mean(axis=1)[pick]); bpy.data.objects.remove(o); print('QUADRO', f - START, round(float(light_[-1].min()), 3), round(float(light_[-1].max()), 3), flush=True)
P, L = np.array(shape), np.array(light_); top = float(np.percentile(L, 99.7)); print('LUCE', L.min(), L.mean(), top, 'FORMA', P.min((0, 1, 2)), P.max((0, 1, 2)))
Q = np.clip(np.round(P * 1000 / STEP), -32000, 32000).astype(int); at = Q[0].copy(); out_ = [Q[0].astype('<i2').tobytes()]; lost = 0
for f in range(1, len(Q)): d = Q[f] - at; e = np.clip(d, -127, 127); lost = max(lost, int(np.abs(d - e).max())); at = at + e; out_.append(e.astype('i1').tobytes())
data = b'PFL1' + struct.pack('<4Hf', cols, rows, len(Q), FPS, STEP) + b''.join(out_) + np.clip(np.round(L / top * 235), 0, 255).astype('u1').tobytes(); open(FILE, 'wb').write(data); print('FILE', FILE, len(data) // 1024, 'KB', cols, rows, 'fuori passo', lost); np.save(os.path.join(OUT, 'luce.npy'), L)
