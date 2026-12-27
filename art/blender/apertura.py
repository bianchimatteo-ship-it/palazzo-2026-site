# Politicando 2026: the picture of the START of the game. The official logo stands on a polished floor in front of a curved colonnade; the lamps at the foot of the columns light up green, white and red, one after the other, then the gold one
# from above. The logo is the real one (icons/logo-politicando.webp), never redrawn: here it is a sheet standing in the scene, so that the floor mirrors it and the lamps reach it. The game keeps the logo and the hall on two planes and comes slowly closer to them: the logo, which is nearer, grows a little more than the columns.
#   blender --background --factory-startup --python-exit-code 1 --python art/blender/apertura.py -- <folder>        (PROVA=1: small and quick)
# It writes the scene with the lamps off, the scene with each lamp, and the light of each lamp on the sheet of the logo; apertura-file.py makes of them the files of the game. The .blend stays beside the pictures.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *
from pezzi import column
HERE = os.path.dirname(os.path.abspath(__file__)); LOGO = os.path.join(HERE, '..', '..', 'icons', 'logo-politicando.webp')
reset(); world('#22302a', .1); s = bpy.context.scene; s.cycles.samples = 224; s.render.film_transparent = False
stone, trim = noise('#7d827b', '#666b64', 5, .62, 0, (1, 1, 2)), noise('#a7aaa0', '#8f938a', 4, .5); wall = noise('#4d544e', '#3f4641', 3, .8); g = gold(.3)
# the floor: dark green marble, polished; two steps up to the columns
floor = noise('#1b2a22', '#121d18', .5, .1, 0, (1, 1, 1), 3); mesh([(-20, -16, 0), (20, -16, 0), (20, 14, 0), (-20, 14, 0)], [(0, 1, 2, 3)], floor)   # (one flat face: a box shaded smooth bends the mirror)
N, R, CY = 12, 6.6, 1.2   # the colonnade is a half circle, like the chamber of the logo
def arc(r1, r2, z1, z2, m, half=104, n=120):
    v, f = [], []
    for i in range(n + 1):
        a = math.radians(90 - half + 2 * half * i / n); u, q = math.cos(a), math.sin(a); v += [(r1 * u, CY + r1 * q, z1), (r2 * u, CY + r2 * q, z1), (r2 * u, CY + r2 * q, z2), (r1 * u, CY + r1 * q, z2)]
    for i in range(n): b = 4 * i; f += [[b, b + 4, b + 7, b + 3], [b + 3, b + 7, b + 6, b + 2], [b + 2, b + 6, b + 5, b + 1], [b + 1, b + 5, b + 4, b]]
    return mesh(v, f, m, 0, False)
for k in range(3): arc(R - 1.5 + k * .34, R + 4, -.05, .13 * (k + 1), trim)
H, Z = 6.2, .39; arc(R + 1.5, R + 1.8, Z, 12, wall)
spots = []
for i in range(N):
    a = math.radians(180 - (i + .5) * 180 / N); x, y = math.cos(a) * R, CY + math.sin(a) * R; column((x, y, Z), H, .36, stone, trim); spots.append((x, y, a))
top = Z + H; arc(R - .5, R + 1.8, top, top + .5, trim); arc(R - .62, R + 1.8, top + .5, top + .6, g); arc(R - .55, R + 1.8, top + .6, top + 1.25, stone); arc(R - .95, R + 1.8, top + 1.25, top + 1.55, trim); arc(R - .5, R + 1.8, top + 1.55, 14, wall)
for i in range(N - 1):   # between two columns, a niche with its frame: the wall behind is not a flat grey
    a = math.radians(180 - (i + 1) * 180 / N); r = R + 1.46; x, y = math.cos(a) * r, CY + math.sin(a) * r; rot = (math.radians(90), 0, a - math.radians(90))
    poly([(-.42, 0), (.42, 0), (.42, 2.9)] + [(math.cos(t) * .42, 2.9 + math.sin(t) * .42) for t in [k * math.pi / 14 for k in range(1, 14)]] + [(-.42, 2.9)], .1, (x, y, Z + 1.0), mat('#2a302c', 0, .8), .02, rot)
# the sheet of the logo
W = 5.0; bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -2.2, W / 2 + .12), rotation=(math.radians(90), 0, 0)); sheet = bpy.context.object; sheet.scale = (W, W, 1); m = bpy.data.materials.new('logo'); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(LOGO))
n.links.new(t.outputs[0], b.inputs['Base Color']); n.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .85; n.links.new(t.outputs[1], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .6; sheet.data.materials.append(m)
paper = bpy.data.materials.new('carta'); paper.use_nodes = True; q = paper.node_tree; p = q.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.8, .8, .8, 1); p.inputs['Roughness'].default_value = .7
camera((0, -17, 2.55), (0, 0, 2.95), lens=57)
# the lamps. LOW is always on; the others are the four that the game lights
def lamp(name, at, aim, watt, color, angle=60, blend=.7, size=.12):
    d = bpy.data.lights.new(name, 'SPOT'); d.energy = watt; d.color = color; d.spot_size = math.radians(angle); d.spot_blend = blend; d.shadow_soft_size = size; o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); return o
groups = {'bassa': [], 'verde': [], 'bianca': [], 'rossa': [], 'oro': []}
light((0, -7, 10), 760, 6, (.94, 1, .95), (0, 2, 2), 'bassa-alto'); light((0, 3.0, 9.5), 330, 5, (1, .95, .84), (0, 6, 2), 'bassa-fondo'); groups['bassa'] = [bpy.data.objects['bassa-alto'], bpy.data.objects['bassa-fondo']]
for o in groups['bassa']: o.visible_glossy = False   # the floor mirrors the hall, not the lamps of the studio
COLORS = {'verde': (.13, .92, .38), 'bianca': (1, .95, .86), 'rossa': (1, .13, .09)}
for i, (x, y, a) in enumerate(spots):
    who = 'verde' if i < 4 else 'bianca' if i < 8 else 'rossa'; dx, dy = -math.cos(a), -math.sin(a)
    groups[who].append(lamp(f'{who}-{i}', (x + dx * 1.7, y + dy * 1.7, .2), (x, y, 5.4), 700 if who == 'bianca' else 1500, COLORS[who], 66, 1.0, .34))
# each colour also touches its part of the logo, from the front and from its side
for who, x in (('verde', -5.2), ('bianca', 0), ('rossa', 5.2)): groups[who].append(lamp(f'{who}-logo', (x, -8.5, 1.0), ({'verde': -1.55, 'bianca': 0, 'rossa': 1.55}[who], -2.2, 3.2), 330 if who == 'bianca' else 420, (1, 1, 1) if who == 'bianca' else tuple(.45 + .55 * c for c in COLORS[who]), 17, 1.0, .3))
groups['oro'] += [lamp('oro-alto', (0, -5.5, 11.5), (0, -2.2, 2.2), 2600, (1, .80, .46), 34, 1.0, .5), lamp('oro-cornice-s', (-4.8, 1.0, 5.2), (-3.4, 6.4, 7.6), 900, (1, .78, .42), 95, 1.0, .4), lamp('oro-cornice-d', (4.8, 1.0, 5.2), (3.4, 6.4, 7.6), 900, (1, .78, .42), 95, 1.0, .4), lamp('oro-scritta', (0, -9.5, 3.4), (0, -2.2, .95), 460, (1, .84, .52), 19, 1.0, .3)]
quick = bool(os.environ.get('PROVA')); s.render.resolution_x = s.render.resolution_y = 1080; s.render.resolution_percentage = 40 if quick else 100; s.cycles.samples = 24 if quick else s.cycles.samples; s.render.image_settings.color_mode = 'RGB'; s.view_settings.look = 'AgX - Medium High Contrast'
def on(names):
    for who, lamps in groups.items():
        for o in lamps: o.hide_render = who not in names
def picture(name): s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'apertura-2.blend'), compress=True)
sheet.visible_camera = False   # the game puts the real logo there: the scene keeps its reflection and its light
for who in ('', 'verde', 'bianca', 'rossa', 'oro'): on(['bassa', who]); picture('apertura-' + (who or 'spenta'))
# the light of each lamp on the sheet alone
sheet.visible_camera = True; sheet.data.materials[0] = paper; world('#000000', 0); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.cycles.samples = 32
for o in bpy.data.objects:
    if o.type in ('MESH', 'CURVE') and o != sheet: o.visible_camera = False
for who in ('verde', 'bianca', 'rossa', 'oro'): on([who]); picture('carta-' + who)
# where the sheet falls in the picture, in parts of its side
from bpy_extras.object_utils import world_to_camera_view as see
c = [see(s, s.camera, sheet.matrix_world @ Vector(v.co)) for v in sheet.data.vertices]; open(os.path.join(OUT, 'foglio.txt'), 'w').write(' '.join(str(round(v, 5)) for v in (min(p.x for p in c), 1 - max(p.y for p in c), max(p.x for p in c), 1 - min(p.y for p in c))))
