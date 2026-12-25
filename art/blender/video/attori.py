# Politicando 2026, the adverts: the people of the videos, with joints that can be moved, and the small tools of an animated shot (keys, camera, lights, frames). Not a program: scene.py imports it.
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bmesh, comune
from mathutils import Vector, Euler
# the same solids as comune.py, made without the operators of the interface: a square full of people is ready in seconds instead of minutes. They take the place of the others BEFORE pezzi.py and the sets import them
SHAPES, PAINTS = {}, {}
def _new(key, make, m, at, rot, bevel, seg=3):
    d = SHAPES.get(key)
    if d is None or d not in KNOWN: b = bmesh.new(); make(b); d = bpy.data.meshes.new(str(key[0])); b.to_mesh(d); b.free(); d.shade_smooth(); SHAPES[key] = d; KNOWN.add(d)
    o = bpy.data.objects.new(key[0], d.copy()); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot
    if m: o.data.materials.append(m)
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(40); n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = True
    return o
KNOWN = set()
def _box(size, at, m, bevel=.03, rot=(0, 0, 0)):
    x, y, z = (q / 2 for q in size); d = bpy.data.meshes.new('box'); d.from_pydata([(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); d.update(); o = bpy.data.objects.new('box', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot
    if m: d.materials.append(m)
    if bevel: d.shade_smooth(); q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = 3; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(40); n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = True
    return o
_cone = lambda r1, r2, h, at, m, rot=(0, 0, 0), v=48, bevel=0: _new(('cone', r1, r2, h, v), lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=v, radius1=r1, radius2=r2, depth=h), m, at, rot, bevel)
_cyl = lambda r, h, at, m, bevel=.02, rot=(0, 0, 0), v=48: _cone(r, r, h, at, m, rot, min(v, 48), bevel)
_ball = lambda r, at, m: _new(('ball', r), lambda b: bmesh.ops.create_uvsphere(b, u_segments=28, v_segments=14, radius=r), m, at, (0, 0, 0), 0)
def _ring(R, r, at, m, rot=(0, 0, 0)):
    a, c = 96, 12; d = bpy.data.meshes.new('ring'); d.from_pydata([((R + r * math.cos(2 * math.pi * j / c)) * math.cos(2 * math.pi * i / a), (R + r * math.cos(2 * math.pi * j / c)) * math.sin(2 * math.pi * i / a), r * math.sin(2 * math.pi * j / c)) for i in range(a) for j in range(c)], [], [(i * c + j, ((i + 1) % a) * c + j, ((i + 1) % a) * c + (j + 1) % c, i * c + (j + 1) % c) for i in range(a) for j in range(c)]); d.update(); d.shade_smooth(); d.materials.append(m); o = bpy.data.objects.new('ring', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot; return o
_mat, _reset = comune.mat, comune.reset
def _paint(color, metal=0.0, rough=.42, coat=0.0):   # one material for each colour, not one for each object
    k = (color, metal, rough, coat)
    if sys._getframe(1).f_code.co_name in ('noise', 'veins', 'standard'): return _mat(*k)   # these change what they are given
    if k not in PAINTS: PAINTS[k] = _mat(*k)
    return PAINTS[k]
def _clean(): SHAPES.clear(); PAINTS.clear(); KNOWN.clear(); _reset()
comune.box, comune.cone, comune.cyl, comune.ball, comune.ring, comune.mat, comune.reset = _box, _cone, _cyl, _ball, _ring, _paint, _clean
from comune import *
from pezzi import *
FPS = 30
rad = math.radians

# ---------- movement ----------
def empty(at=(0, 0, 0), parent=None, name='giunto'):
    e = bpy.data.objects.new(name, None); e.empty_display_size = .05; bpy.context.collection.objects.link(e); e.location = at
    if parent: e.parent = parent
    return e
def curves(action):
    try: return list(action.fcurves)
    except AttributeError: return [c for layer in action.layers for strip in layer.strips for bag in strip.channelbags for c in bag.fcurves]
def key(o, path, frames, ease='BEZIER'):
    """frames: {frame: value}; the value of a rotation is in degrees. `ease`: BEZIER soft at both ends, LINEAR, or an easing of Blender with its side, such as 'BOUNCE_OUT'"""
    for f, v in sorted(frames.items()):
        if path == 'rot': o.rotation_euler = [rad(x) for x in v]; o.keyframe_insert('rotation_euler', frame=f)
        elif path == 'loc': o.location = v; o.keyframe_insert('location', frame=f)
        elif path == 'scale': o.scale = v if hasattr(v, '__len__') else (v, v, v); o.keyframe_insert('scale', frame=f)
        else: setattr(o, path, v); o.keyframe_insert(path, frame=f)
    name = {'rot': 'rotation_euler', 'loc': 'location'}.get(path, path)
    for c in curves(o.animation_data.action):
        if c.data_path != name: continue
        for k in c.keyframe_points:
            if ease in ('BEZIER', 'LINEAR', 'CONSTANT'): k.interpolation = ease; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
            else: k.interpolation = ease.split('_')[0]; k.easing = 'EASE_' + ('IN_OUT' if ease.endswith('INOUT') else ease.split('_')[1])
def key_node(socket, frames):
    for f, v in sorted(frames.items()): socket.default_value = v; socket.keyframe_insert('default_value', frame=f)
def hold(o, frames):   # seen or not seen, without a passage
    for f, v in sorted(frames.items()): o.hide_render = not v; o.keyframe_insert('hide_render', frame=f)
class Camera:
    """a camera that looks at a point: both the camera and the point are moved with keys"""
    def __init__(self, lens=35, dof=None):
        d = bpy.data.cameras.new('camera'); self.o = bpy.data.objects.new('camera', d); bpy.context.collection.objects.link(self.o); self.t = empty(name='mira'); d.lens = lens; d.sensor_fit = 'VERTICAL'; d.sensor_height = 36; d.clip_start = .02
        c = self.o.constraints.new('TRACK_TO'); c.target = self.t; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'; bpy.context.scene.camera = self.o; self.d = d
        if dof: d.dof.use_dof = True; d.dof.focus_object = self.t; d.dof.aperture_fstop = dof
    def move(self, at, aim, ease='BEZIER', lens=None):
        key(self.o, 'loc', at, ease); key(self.t, 'loc', aim, ease)
        if lens: key(self.d, 'lens', lens, ease)
        return self

# ---------- the stage ----------
def begin(sky='#0b1a14', power=.35):
    reset(); s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.eevee.taa_render_samples = int(os.environ.get('CAMPIONI', 24)); s.eevee.use_raytracing = True; s.eevee.use_shadows = True; s.eevee.shadow_ray_count = 2; s.eevee.shadow_step_count = 6
    s.render.film_transparent = False; s.render.image_settings.color_mode = 'RGB'; s.render.fps = FPS; s.render.resolution_x, s.render.resolution_y = 1080, 1920; s.view_settings.look = 'AgX - Medium High Contrast'; world(sky, power); return s
def spot(at, aim, energy, angle=40, size=.3, color=(1, .93, .82), blend=.5):
    d = bpy.data.lights.new('faro', 'SPOT'); d.energy = energy; d.spot_size = rad(angle); d.spot_blend = blend; d.shadow_soft_size = size; d.color = color; o = bpy.data.objects.new('faro', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); return o
def lamp(at, energy, size=.1, color=(1, .84, .62)):
    d = bpy.data.lights.new('lampada', 'POINT'); d.energy = energy; d.shadow_soft_size = size; d.color = color; o = bpy.data.objects.new('lampada', d); bpy.context.collection.objects.link(o); o.location = at; return o
def film(name, frames, still=None):
    """the frames of a shot, <out>/<name>/0001.jpg…; the ones already there are kept, so that an interrupted work goes on. FOTO=1,40,80: only those, small, to look at"""
    s = bpy.context.scene; folder = os.path.join(OUT, name); os.makedirs(folder, exist_ok=True); s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 95; look = os.environ.get('FOTO')
    if look: s.render.resolution_percentage = int(os.environ.get('SCALA', 50))
    if os.environ.get('SALVA'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend'), compress=True)
    for f in ([int(x) for x in look.split(',')] if look else range(1, frames + 1)):
        path = os.path.join(folder, ('foto-' if look else '') + f'{f:04d}.jpg')
        if not look and os.path.exists(path) and os.path.getsize(path) > 2000: continue
        if f > frames: continue
        s.frame_set(f); s.render.filepath = path; bpy.ops.render.render(write_still=True)
    print('FATTO', name, frames, flush=True)

# ---------- people ----------
def cloth(color, rough=.82):
    m = _mat(color, 0, rough); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value = .12; b.inputs['Sheen Roughness'].default_value = .5; return m
def flesh(color):
    m = _mat(color, 0, .55); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.03, .012, .008); return m
def tie_to(o, parent):   # the object keeps the place it has inside its joint
    o.parent = parent; return o
def limb(a, b, ra, rb, m, parent):
    a, b = Vector(a), Vector(b); n = 28; v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in ((ra, 0), (rb, (b - a).length)) for i in range(n)]   # open at both ends: a closed end would shade the whole side
    o = mesh(v, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], m, 0, True); o.location = a; o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler(); tie_to(o, parent); return o
BODY = [(.82, .172, .125), (.9, .176, .126), (1.0, .166, .118), (1.1, .163, .114), (1.2, .178, .118), (1.3, .197, .121), (1.38, .2, .116), (1.44, .165, .1), (1.485, .095, .075), (1.51, .06, .058)]
def body_at(z, a, off=0.0, prof=BODY):
    for (z0, x0, y0), (z1, x1, y1) in zip(prof, prof[1:]):
        if z <= z1 or z1 == prof[-1][0]:
            t = max(0, min(1, (z - z0) / (z1 - z0))); t = t * t * (3 - 2 * t); rx, ry = x0 + (x1 - x0) * t + off, y0 + (y1 - y0) * t + off; return (rx * math.sin(a), -ry * math.cos(a), z)
def band(z0, z1, left, right, off, m, parent, n=14, k=8):   # a piece of cloth that follows the chest, between two angles that change with the height
    v = []
    for j in range(n + 1):
        z = z0 + (z1 - z0) * j / n; l, r = left(j / n), right(j / n); v += [body_at(z, l + (r - l) * i / k, off) for i in range(k + 1)]
    o = mesh(v, [[j * (k + 1) + i, j * (k + 1) + i + 1, (j + 1) * (k + 1) + i + 1, (j + 1) * (k + 1) + i] for j in range(n) for i in range(k)], m, 0, True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .008; s.offset = 1; return tie_to(o, parent)
def shell(r, keep, m, parent, scale=(1, 1, 1), at=(0, 0, 0), thick=.02, shape=None):   # hair: a cap cut along a line
    n, k = 64, 40; v, f, idx = [], [], {}
    for j in range(k + 1):
        for i in range(n):
            t, a = math.pi * j / k, 2 * math.pi * i / n; p = Vector((math.sin(t) * math.sin(a), -math.sin(t) * math.cos(a), math.cos(t)))
            if shape: p = shape(p)
            v.append((p.x * r, p.y * r, p.z * r))
    for j in range(k):
        for i in range(n):
            q = [j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i]; c = sum((Vector(v[x]) for x in q), Vector()) / 4 / r
            if keep(c): f.append(q)
    o = mesh(v, f, m, 0, True); o.scale = scale; o.location = at; s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = 1; b = o.modifiers.new('d', 'SUBSURF'); b.levels = b.render_levels = 1; return tie_to(o, parent)
class Person:
    """one of the people of the adverts, 1.75 high, looking towards -Y. Joints: root, chest, head, armL/armR, foreL/foreR, legL/legR, shinL/shinR (L: on the left of the picture when seen from the front)"""
    def __init__(self, at=(0, 0, 0), turn=0, coat='#1d4a37', shirt='#efe9d8', tie=None, skin='#cf9c6c', hair='#3a271b', style='caschetto', beard=False, trousers='#23272a', glasses=False, s=1.0, hem=None):
        self.root = empty(at, name='persona'); self.root.rotation_euler = (0, 0, rad(turn)); self.root.scale = (s, s, s); self.hips = empty((0, 0, .86), self.root); R = self.hips; self.eyes = []; self.brows = []
        c, sk, tr, sh, hr, shoe = cloth(coat), flesh(skin), cloth(trousers), cloth(shirt, .7), mat(hair, 0, .62), mat('#16181a', .05, .3); dark = cloth('#%02x%02x%02x' % tuple(int(int(coat[i:i + 2], 16) * .72) for i in (1, 3, 5)))
        self.chest = empty((0, 0, 0), R); C = empty((0, 0, -.86), self.chest)   # inside C the heights are those of the whole body
        v, f, n = [], [], 48; zs = [.82 + (1.51 - .82) * j / 30 for j in range(31)]
        for z in zs: v += [body_at(z, 2 * math.pi * i / n) for i in range(n)]
        f = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(30) for i in range(n)] + [list(range(n))[::-1]]; tie_to(mesh(v, f, c, 0, True), C)
        o = ball(.172, (0, 0, .84), tr); o.scale = (1, .72, .55); tie_to(o, C)
        opening = lambda t: .02 + .5 * t ** 1.1   # the shirt in the opening of the jacket, then the two lapels
        band(1.1, 1.475, lambda t: -opening(t), opening, .004, sh, C); band(1.1, 1.455, lambda t: opening(t) - .02, lambda t: opening(t) + .06 + .34 * math.sin(math.pi * min(1, t * 1.12)) ** .8, .011, dark, C); band(1.1, 1.455, lambda t: -opening(t) - .06 - .34 * math.sin(math.pi * min(1, t * 1.12)) ** .8, lambda t: -opening(t) + .02, .011, dark, C)
        for z in (1.07, .98): o = ball(.012, body_at(z, .04, .006), gold(.3)); o.scale = (1, .5, 1); tie_to(o, C)
        if tie: band(1.13, 1.45, lambda t: -.12 - .05 * (1 - t), lambda t: .12 + .05 * (1 - t), .014, cloth(tie, .55), C); o = ball(.026, body_at(1.45, 0, .012), cloth(tie, .55)); o.scale = (1.1, .7, 1); tie_to(o, C)
        o = ball(.013, body_at(1.33, .62, .016), gold(.25)); o.scale = (1, .4, 1); tie_to(o, C)   # the badge on the lapel
        # the head
        cyl_ = cyl(.055, .12, (0, .005, 1.52), sk, .01, v=28); tie_to(cyl_, C); self.head = empty((0, .005, .7), self.chest); H = self.head; r = .155
        o = ball(r, (0, 0, .125), sk); tie_to(o, H)
        for p in o.data.vertices:
            z = p.co.z / r; k = 1 - .16 * max(0, -z) ** 1.5; p.co.x *= .9 * k; p.co.y *= .95 * (1 - .06 * max(0, -z)); p.co.z *= 1.1
        for x in (-1, 1):
            e = ball(.0205, (x * .054, -.137, .135), mat('#1c1512', 0, .18)); e.scale = (.82, .45, 1.12); tie_to(e, H); self.eyes.append(e); g = ball(.0055, (x * .054 + .006, -.1475, .144), glow('#ffffff', 1.2)); tie_to(g, H); self.eyes.append(g)
            b = box((.05, .014, .011), (x * .055, -.143, .178), hr, .004, (0, rad(x * 5), rad(x * -14))); tie_to(b, H); self.brows.append(b)
            o = ball(.033, (x * .137, .012, .12), sk); o.scale = (.45, .8, 1.15); tie_to(o, H)
            o = ball(.024, (x * .085, -.118, .085), mat('#%02x%02x%02x' % tuple(min(255, int(int(skin[i:i + 2], 16) * q)) for i, q in ((1, 1.0), (3, .92), (5, .9))), 0, .7)); o.scale = (1, .3, .7); tie_to(o, H)
        o = ball(.021, (0, -.153, .108), sk); o.scale = (.85, 1, 1.05); tie_to(o, H)
        pts = [(math.sin(t) * .036, -.1435 + abs(math.sin(t)) * .006, .062 - math.cos(t) * .013 + .008) for t in [(-1 + 2 * i / 12) * 1.25 for i in range(13)]]; cu = bpy.data.curves.new('bocca', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0046; sp = cu.splines.new('POLY'); sp.points.add(12); cu.materials.append(mat('#7c3b31', 0, .6))
        for q, p in zip(sp.points, pts): q.co = (*p, 1)
        self.mouth = bpy.data.objects.new('bocca', cu); bpy.context.collection.objects.link(self.mouth); tie_to(self.mouth, H)
        if style == 'caschetto': shell(.166, lambda p: p.z > .56 + .05 * p.x if p.y < -.42 else (p.z > -.66 if p.y > -.3 else p.z > -.6 + (-.3 - p.y) * 9), hr, H, (.97, 1.0, 1.1), (0, .008, .13), .017, lambda p: Vector((p.x * (1.06 if p.z < .1 else 1.02), p.y, p.z)))
        elif style == 'corto': shell(.163, lambda p: (p.z > .52 if p.y < -.5 else p.z > .1 + max(0, -p.y) * .75 if p.y < .1 else p.z > -.35), hr, H, (.95, 1.0, 1.1), (0, .006, .13), .016)
        elif style == 'raccolto': shell(.163, lambda p: (p.z > .5 if p.y < -.5 else p.z > -.05 + max(0, -p.y) * 1.0 if p.y < .1 else p.z > -.4), hr, H, (.95, 1.0, 1.1), (0, .006, .13), .015); o = ball(.062, (0, .13, .235), hr); tie_to(o, H)
        elif style == 'riccio':
            for k in range(70):
                t, a = math.acos(1 - 1.02 * (k + .5) / 70), k * 2.39996; p = Vector((math.sin(t) * math.sin(a), -math.sin(t) * math.cos(a), math.cos(t)))
                if p.y < -.55 and p.z < .5: continue
                o = ball(.036, (p.x * .148, p.y * .152 + .012, .13 + p.z * .17), hr); tie_to(o, H)
        if beard: shell(.1595, lambda p: p.z < -.28 and p.y < .12 and not (abs(p.x) < .27 and -.47 < p.z < -.28 and p.y < -.6) and (abs(p.x) > .5 or p.z < -.4), hr, H, (.9, .95, 1.1), (0, 0, .125), .008)
        if glasses:
            for x in (-1, 1): o = ring(.034, .0036, (x * .054, -.158, .135), gold(.3), (rad(90), 0, 0)); tie_to(o, H); limb((x * .088, -.15, .138), (x * .135, 0, .135), .003, .003, gold(.3), H)
            limb((-.02, -.16, .14), (.02, -.16, .14), .003, .003, gold(.3), H)
        # the arms: shoulder and elbow
        for side, x in (('L', -1), ('R', 1)):
            a = empty((x * .19, 0, 1.4 - .86), self.chest); tie_to(ball(.068, (0, 0, 0), c), a); limb((0, 0, 0), (0, 0, -.27), .068, .056, c, a); e = empty((0, 0, -.27), a); tie_to(ball(.056, (0, 0, 0), c), e); limb((0, 0, 0), (0, 0, -.215), .056, .046, c, e)
            tie_to(cyl(.043, .03, (0, 0, -.222), sh, .006, v=28), e); h = empty((0, 0, -.235), e); o = ball(.046, (0, 0, -.045), sk); o.scale = (.62, .95, 1.1); tie_to(o, h)
            for q in range(4): y = -.03 + q * .02; limb((0, y, -.07), (x * -.012, y * .9, -.118 + abs(q - 1.4) * .006), .0115, .0095, sk, h); tie_to(ball(.0098, (x * -.012, y * .9, -.118 + abs(q - 1.4) * .006), sk), h)
            limb((0, -.035, -.03), (x * -.012, -.062, -.068), .0125, .0105, sk, h); tie_to(ball(.0108, (x * -.012, -.062, -.068), sk), h); setattr(self, 'arm' + side, a); setattr(self, 'fore' + side, e); setattr(self, 'hand' + side, h); a.rotation_euler = (0, rad(-x * 7), 0); e.rotation_euler = (rad(-8), 0, 0)
            l = empty((x * .088, 0, -.02), R); limb((0, 0, 0), (0, 0, -.4), .088, .068, tr, l); tie_to(ball(.085, (0, 0, 0), tr), l); k = empty((0, 0, -.4), l); tie_to(ball(.068, (0, 0, 0), tr), k); limb((0, 0, 0), (0, 0, -.38), .068, .056, tr, k)
            o = ball(.062, (0, -.035, -.395), shoe); o.scale = (.78, 1.75, .68); tie_to(o, k); setattr(self, 'leg' + side, l); setattr(self, 'shin' + side, k)
    def pose(self, frame=None, **joints):
        """pose(12, armR=(-80, 0, 0), foreR=(-20, 0, 0)): degrees; without a frame the pose is the one of the whole shot. Forward is a negative first number for arms and legs"""
        for name, v in joints.items():
            o = getattr(self, name)
            if name == 'hips' and len(v) == 3 and frame is not None: key(o, 'loc', {frame: v}); continue
            if frame is None: o.rotation_euler = [rad(x) for x in v]
            else: o.rotation_euler = [rad(x) for x in v]; o.keyframe_insert('rotation_euler', frame=frame)
        return self
    def sit(self, depth=0.0):
        self.hips.location = (0, 0, .5 + depth)
        for s in 'LR': getattr(self, 'leg' + s).rotation_euler = (rad(-86), 0, 0); getattr(self, 'shin' + s).rotation_euler = (rad(84), 0, 0)
        return self
    def blink(self, *frames):
        for f in frames:
            for e in self.eyes: s = tuple(e.scale); key(e, 'scale', {f - 2: s, f: (s[0], s[1], s[2] * .08), f + 2: s})
    def mood(self, frame, kind):
        """the face: 'calmo', 'duello' (frowning), 'ansia' (eyebrows up in the middle), 'gioia' (eyebrows up, a wide smile, the mouth open)"""
        turn, up, wide, open_ = dict(calmo=(5, 0, 1, 0), duello=(-17, -.007, .8, 0), ansia=(17, .012, .8, 0), gioia=(2, .017, 1.35, 1))[kind]
        if not hasattr(self, 'laugh'): self.laugh = tie_to(ball(.03, (0, -.139, .055), mat('#5a1f1c', 0, .6)), self.head); self.brow0 = [tuple(b.location) for b in self.brows]
        for b, x, p in zip(self.brows, (-1, 1), self.brow0): key(b, 'rot', {frame: (0, x * turn, x * -14)}); key(b, 'loc', {frame: (p[0], p[1], p[2] + up)})
        key(self.mouth, 'scale', {frame: (wide, 1, 1)}); key(self.laugh, 'scale', {frame: (1.0, .35, .8) if open_ else (.02, .02, .02)}); return self
    def walk(self, f0, f1, a, b, step=15, lift=24):
        """from a to b: legs and arms alternate, the body goes up and down a little"""
        self.root.rotation_euler = (0, 0, math.atan2(b[1] - a[1], b[0] - a[0]) + rad(90)); key(self.root, 'loc', {f0: a, f1: b}, 'LINEAR'); f, k = f0, 1
        while f <= f1 + step:
            for s, q in (('L', k), ('R', -k)): self.pose(f, **{'leg' + s: (-q * lift, 0, 0), 'shin' + s: (6 if q > 0 else 20, 0, 0), 'arm' + s: (q * lift * .8, -7 if s == 'R' else 7, 0), 'fore' + s: (-18, 0, 0)}); self.pose(f + step / 2, **{'shin' + s: (4 if q > 0 else 46, 0, 0)})
            key(self.hips, 'loc', {f: (0, 0, .845), f + step / 2: (0, 0, .87)}); f += step; k = -k
MARTA = dict(coat='#1d5a41', skin='#cf9c6c', hair='#4a3022', style='caschetto', trousers='#1f2a26')
ELIA = dict(coat='#6b2230', skin='#a26b43', hair='#1b1412', style='corto', beard=True, tie='#c4a66a', trousers='#25272b')
