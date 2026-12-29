# Politicando 2026, the adverts: every shot made in Blender, one function each. What is on a phone is always the REAL game (frames filmed from the page), never a drawing of it.
#   Blender -b --factory-startup --python art/blender/video/scene.py -- <output folder> <shot> [shot…]      FOTO=1,40,80 SCALA=40: only a few small frames, to look at
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attori import *
import ambienti as A, modi as M
# the sets of the game, without brown: the wood of the adverts is anthracite with a little green
def night(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    if r > g > b and r - b > 18 and r < 0x80: k = (r * .3 + g * .59 + b * .11) * .8; return '#%02x%02x%02x' % (int(k * .86), int(k * 1.04), int(k * .96))
    return h
def dark(f): return lambda *a, **k: f(*[night(x) if isinstance(x, str) and len(x) == 7 and x[0] == '#' else x for x in a], **k)
for mod in (A, M): mod.noise, mod.mat = dark(noise), dark(mat); mod.camera = mod.shoot = lambda *a, **k: None
A.view = lambda name: None
_p = M.person; M.person = lambda at, c, **k: _p(at, night(c), **{**k, 'arm': None, **({'trousers': night(k['trousers'])} if k.get('trousers') else {})})
WALL, WALL_D = '#1d4a38', '#143528'
def room(y=2.4, z=5.5, lit=True):
    """the council room of a small town: green plaster, anthracite panels with a thread of gold, stone floor"""
    box((14, .2, z), (0, y + .1, z / 2), plaster(WALL, WALL_D), 0); A.floor(noise('#4b524c', '#3d443f', 4, .35), noise('#2f3531', '#262c28', 4, .3)); wd, g = noise('#28302c', '#1e2522', 8, .4, 0, (1, 1, 5)), gold(.3)
    [box((1.02, .1, 1.05), (x * 1.12, y - .03, .62), wd, .02) for x in range(-6, 7)]; [box((.8, .04, .8), (x * 1.12, y - .1, .62), noise('#313a35', '#262d2a', 8, .4), .02) for x in range(-6, 7)]; box((14, .16, .07), (0, y - .05, 1.2), g, .01); box((14, .16, .16), (0, y - .05, .08), wd, .01)
def emblem(y, z=2.75, s=1.0):
    g = gold(.28); r = (rad(90), 0, 0); poly([(math.cos(t) * .56 * s, math.sin(t) * .56 * s) for t in [2 * math.pi * k / 64 for k in range(64)]], .05, (0, y, z), g, .02, r); poly([(math.cos(t) * .5 * s, math.sin(t) * .5 * s) for t in [2 * math.pi * k / 64 for k in range(64)]], .06, (0, y - .02, z), mat(GREEN_D, 0, .6), .01, r); poly(star(.33 * s, .42), .05, (0, y - .07, z), g, .015, r)
crest = lambda a, b, h, up, n=24: [(-a, 0), (a, 0), *((b * math.cos(math.pi * k / n), h + up * math.sin(math.pi * k / n) ** .8) for k in range(n + 1))]
def armchair(at=(0, 0, 0), color='#c09a4e', parent=None):
    """THE chair: gold velvet on an anthracite frame"""
    e = empty(at, parent, 'poltrona'); v, w, g = cloth(color, .7), mat('#1f2623', .1, .35), gold(.22); add = lambda o: tie_to(o, e)
    add(box((.74, .66, .2), (0, 0, .4), v, .07)); add(box((.8, .7, .1), (0, 0, .27), w, .03)); back = add(poly(crest(.37, .4, .6, .29), .1, (0, .3, .42), v, .05, (rad(83), 0, 0)))
    add(poly(crest(.41, .45, .62, .33), .05, (0, .365, .4), w, .03, (rad(83), 0, 0))); add(poly(star(.07, .42), .03, (0, .43, 1.42), g, .008, (rad(83), 0, 0)))
    for z, x in ((.78, -.17), (.78, .17), (1.0, 0), (1.0, -.27), (1.0, .27), (1.18, -.13), (1.18, .13)): o = ball(.017, (x, .215 + (z - .42) * .12, z), g); o.scale = (1, .5, 1); add(o)
    for s in (-1, 1):
        add(box((.13, .6, .28), (s * .41, .02, .52), v, .05)); add(box((.15, .64, .05), (s * .41, .01, .68), w, .02)); add(ball(.05, (s * .41, -.31, .68), g))
        for y in (-.27, .28): add(cone(.022, .035, .24, (s * .33, y, .12), g))
    return e
def paper(at, turn=0, w=.21, h=.3, parent=None): o = box((w, h, .004), at, mat(IVORY, 0, .8), 0, (0, 0, rad(turn))); return tie_to(o, parent) if parent else o
def desk(at, w=1.7, parent=None):
    e = empty(at, parent); wd, g = noise('#2a322e', '#1f2623', 8, .32, 0, (5, 1, 1)), gold(.28); [tie_to(o, e) for o in (box((w, .75, .06), (0, 0, .76), wd, .015), box((w - .1, .05, .68), (0, -.3, .4), wd, .01), box((w - .3, .02, .5), (0, -.335, .4), noise('#1d5a41', '#174a35', 6, .5), .01), box((w + .02, .02, .012), (0, -.385, .76), g, .003), box((w - .1, .7, .06), (0, 0, .03), wd, .01))]; return e
def desk_lamp(at, power=26, parent=None, lit=True):
    x, y, z = at; g = gold(.25); os_ = [cyl(.09, .025, (x, y, z + .012), g, .006, v=40), cyl(.011, .34, (x, y, z + .19), g, .002, v=16)]; o = ball(.13, (x, y, z + .37), mat('#1f6a4a', 0, .2, .4)); o.scale = (1.25, .8, .5); os_.append(o); b = ball(.05, (x, y, z + .325), glow('#ffdca0', 6)); os_.append(b); l = lamp((x, y - .02, z + .27), power, .06); os_.append(l)
    if parent: [tie_to(o, parent) for o in os_]
    return l
def rounded(w, h, r, n=10): return [(sx * (w / 2 - r) + r * math.cos(rad(a0 + 90 * k / n)), sy * (h / 2 - r) + r * math.sin(rad(a0 + 90 * k / n))) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for k in range(n + 1)]
def phone(folder=None, frames=1, w=.78, still=None, power=1.0):
    """a phone standing in the plane XZ, its screen towards -Y: 390 x 844 as in the game. The screen shows the frames of a folder (0001.jpg…)"""
    e = empty(name='telefono'); h = w * 844 / 390; r = (rad(90), 0, 0); tie_to(poly(rounded(w + .05, h + .05, .105), .05, (0, .03, 0), mat('#14181a', .6, .3), .012, r), e); tie_to(poly(rounded(w + .064, h + .064, .11), .02, (0, .03, 0), gold(.25), .006, r), e)
    pts = rounded(w, h, .085); o = mesh([(x, -.0135, z) for x, z in pts], [list(range(len(pts)))], None); uv = o.data.uv_layers.new(name='uv')
    for l in o.data.loops: p = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (p.x / w + .5, p.z / h + .5)
    m = bpy.data.materials.new('schermo'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); out, em, tx = n.nodes.new('ShaderNodeOutputMaterial'), n.nodes.new('ShaderNodeEmission'), n.nodes.new('ShaderNodeTexImage'); em.inputs[1].default_value = power
    im = bpy.data.images.load(os.path.join(folder, '0001.jpg') if folder else still); tx.image = im; tx.extension = 'EXTEND'
    if folder: im.source = 'SEQUENCE'; tx.image_user.frame_duration = frames; tx.image_user.frame_start = 1; tx.image_user.use_auto_refresh = True
    n.links.new(tx.outputs[0], em.inputs[0]); n.links.new(em.outputs[0], out.inputs[0]); o.data.materials.append(m); tie_to(o, e); e['h'] = h; return e, em

def maxi(clip, at, w=1.0, turn=0, start=0, speed=1, n=140, power=.8, tilt=0):
    """a phone as tall as a person, standing in the room: on its screen the real game is running (frames of the clip, never a drawing)"""
    src = os.path.join(OUT, 'reg', clip); files = sorted(f for f in os.listdir(src) if f.endswith('.jpg')); seq = os.path.join(OUT, 'seq', 'maxi-%s-%d-%d' % (clip, start, os.getpid())); os.makedirs(seq, exist_ok=True)
    for i in range(n):
        q = os.path.join(seq, f'{i + 1:04d}.jpg')
        if not os.path.exists(q): os.symlink(os.path.realpath(os.path.join(src, files[min(len(files) - 1, int(start + i * speed))])), q)
    e, em = phone(seq, n, w, power=power); e.location = at; e.rotation_euler = (rad(tilt), 0, rad(turn)); return e
def confetti(n, box_, frames, f0=1, fall=2.4, seed=5, size=.028):
    """little pieces of paper in the colours of the game, coming down slowly"""
    import random; R_ = random.Random(seed); (x0, x1), (y0, y1), (z0, z1) = box_; ms = [mat(c, m, .45) for c, m in ((GOLD, .6), (IVORY, 0), ('#2f8a62', 0), ('#b5413c', 0))]
    for i in range(n):
        x, y, z = R_.uniform(x0, x1), R_.uniform(y0, y1), R_.uniform(z0, z1); o = box((size, size * .6, .002), (x, y, z), ms[i % 4], 0); a = [R_.uniform(0, 360) for _ in range(3)]; v = fall * R_.uniform(.7, 1.3)
        key(o, 'loc', {f0: (x, y, z), f0 + frames: (x + R_.uniform(-.3, .3), y, z - v * frames / 60)}, 'LINEAR'); key(o, 'rot', {f0: tuple(a), f0 + frames: tuple(q + R_.uniform(200, 700) for q in a)}, 'LINEAR')

# ---------- V1: one chair ----------
RED_WALL, RED_WALL_D = '#4d1f2a', '#35151d'
def duel_set():   # the room is split in two: her party in green, his in garnet; behind each of them the real game, and the people of the party
    begin('#12241c', .42); room(); box((7, .04, 5.5), (3.5, 2.39, 2.75), plaster(RED_WALL, RED_WALL_D), 0); [box((.8, .05, .8), (x * 1.12, 2.28, .62), noise('#4d2630', '#381a22', 8, .4), .02) for x in range(1, 7)]; box((.05, .06, 5.5), (0, 2.37, 2.75), gold(.3), .01)
    for s, clip, a0 in ((-1, 'modi-it', 0), (1, 'confronto-partito-it', 20)): maxi(clip, (s * 1.02, 2.0, 1.55), 1.04, s * -7, a0, .6, 150)
    for s, coat, looks in ((-1, '#1d5a41', (dict(skin='#ebbf98', hair='#a4421f', style='corto'), dict(skin='#6d4429', hair='#17110f', style='riccio'))), (1, '#6b2230', (dict(skin='#ebbf98', hair='#a9abae', style='raccolto', glasses=True), dict(skin='#cf9c6c', hair='#2a2420', style='caschetto')))):
        for i, look in enumerate(looks):
            p = Person((s * (1.62 + i * .5), 1.25 - i * .35, 0), s * -34, coat=coat, **look); p.mood(1, 'gioia'); out = 'L' if s < 0 else 'R'; o = 'R' if out == 'L' else 'L'; sg = 1 if out == 'L' else -1; q = set(bpy.data.objects); stick = cyl(.008, .5, (0, 0, -.16), gold(.3), 0, v=10); cloth_ = box((.3, .008, .2), (.15 * s, 0, -.32), cloth('#2f8a62' if s < 0 else '#a03045', .7), .003); st = poly(star(.06, .42), .012, (.15 * s, 0, -.32), gold(.3), .002, (rad(90), 0, 0)); [tie_to(k, getattr(p, 'hand' + out)) for k in (stick, cloth_, st)]
            for f in range(1, 160, 9): u = ((f // 9) + i) % 2; p.pose(f, **{'arm' + out: (-150 if u else -128, sg * 10, 0), 'fore' + out: (-20 if u else -44, 0, 0), 'arm' + o: (-120 if u else -146, -sg * 10, 0), 'fore' + o: (-40, 0, 0), 'head': (-6, 0, 6 if u else -6)}); key(p.hips, 'loc', {f: (0, 0, .86 + .07 * u)})
    light((-2.2, -1.6, 2.6), 70, 1.4, (.75, 1, .85), (-1, 1, 1), 'verde'); light((2.2, -1.6, 2.6), 70, 1.4, (1, .72, .72), (1, 1, 1), 'rosso'); rig((0, 0, 1), 330, 120, 260, 4.2, side=-1); spot((0, -1.4, 4.6), (0, 0, .4), 420, 34, .25); a, b = Person((-.9, 0, 0), 90, **MARTA), Person((.9, 0, 0), -90, **ELIA); return a, b
def v1_poltrona():   # it falls between the two while they are looking each other in the eye
    a, b = duel_set(); c = armchair(); key(c, 'loc', {1: (0, 0, 1.55), 8: (0, 0, 0), 12: (0, 0, .13), 16: (0, 0, 0), 18: (0, 0, .03), 20: (0, 0, 0)}, 'LINEAR'); key(c, 'rot', {1: (0, 9, 24), 8: (0, 0, 4), 12: (0, -3, 0), 16: (0, 0, 0)})
    for p, s in ((a, 1), (b, -1)):
        p.pose(1, chest=(6, 0, 0), head=(4, 0, 0), armL=(0, 14, 0), armR=(0, -14, 0)); p.pose(7, chest=(6, 0, 0), head=(4, 0, 0), armL=(0, 14, 0), armR=(0, -14, 0)); p.pose(13, chest=(-15, 0, 0), head=(-12, 0, 0), armL=(-60, 48, 0), armR=(-60, -48, 0), foreL=(-60, 0, 0), foreR=(-60, 0, 0)); key(p.hips, 'loc', {7: (0, 0, .86), 12: (0, .1, .98), 18: (0, .12, .84), 26: (0, .1, .86)})
        p.pose(28, chest=(4, 0, 0), head=(30, 0, 0), armL=(-14, 12, 0), armR=(-14, -12, 0), foreL=(-20, 0, 0), foreR=(-20, 0, 0)); p.pose(44, chest=(4, 0, 0), head=(30, 0, 0)); p.pose(52, chest=(2, 0, 0), head=(-4, 0, 0)); p.pose(66, chest=(2, 0, 0), head=(-4, 0, 0), armL=(-14, 12, 0), armR=(-14, -12, 0), foreL=(-20, 0, 0), foreR=(-20, 0, 0))
        p.pose(76, chest=(30, 0, 0), head=(-22, 0, 0), armL=(-62, 4, 0), armR=(-62, -4, 0), foreL=(-6, 0, 0), foreR=(-6, 0, 0)); key(p.hips, 'loc', {66: (0, .1, .86), 76: (0, .06, .8)}); p.pose(102, chest=(28, 0, 0), head=(-26, 0, 0)); p.blink(48); p.mood(1, 'duello'); p.mood(8, 'duello'); p.mood(12, 'ansia'); p.mood(26, 'ansia'); p.mood(52, 'duello'); p.mood(102, 'duello')
    Camera(34).move({1: (0, -4.3, 1.45), 7: (0, -4.25, 1.4), 9: (0, -4.2, 1.33), 12: (0, -4.25, 1.4), 102: (0, -4.0, 1.4)}, {1: (0, 0, 1.42), 9: (0, 0, 1.3), 12: (0, 0, 1.36), 102: (0, 0, 1.34)}); film('v1-poltrona', 102)
def v1_tiro():   # each one pulls; nobody has more strength than the other
    a, b = duel_set(); c = armchair(); f = 1; k = 1
    while f < 150:
        d = .16 * k; key(c, 'loc', {f: (d, 0, .02)}); key(c, 'rot', {f: (0, 7 * k, 0)})
        for p, s in ((a, -1), (b, 1)): pull = (s == k); p.pose(f, chest=(4 if pull else 34, 0, 0), head=(-2 if pull else -26, 0, 0), armL=(-48 if pull else -66, 5, 0), armR=(-48 if pull else -66, -5, 0), foreL=(-4, 0, 0), foreR=(-4, 0, 0), legL=(-26 if pull else 16, 0, 0), legR=(8 if pull else -20, 0, 0), shinL=(26 if pull else 10, 0, 0), shinR=(10 if pull else 22, 0, 0)); key(p.hips, 'loc', {f: (0, .1 if pull else -.08, .8)}); key(p.root, 'loc', {f: (s * .92 + d * .75, 0, 0)})
        f += 18; k = -k
    [(p.mood(1, 'duello'), [p.mood(g, 'ansia' if (g // 18 + j) % 2 else 'duello') for g in range(19, 150, 18)]) for j, p in enumerate((a, b))]; a.blink(30, 86); b.blink(52, 110); Camera(36).move({1: (-1.3, -4.1, 1.6), 144: (1.1, -4.0, 1.35)}, {1: (0, 0, .95), 144: (0, 0, .95)}, 'LINEAR'); film('v1-tiro', 144)
def comizio():
    begin('#94a19c', .8); A.lights = lambda *a, **k: None; A.piazza(); bpy.context.scene.eevee.taa_render_samples = 20; before = set(bpy.data.objects); box((2.6, 1.6, .9), (0, 1.6, .45), noise('#2c3531', '#222a27', 6, .5), .03); box((2.62, .02, .34), (0, .79, .62), mat(GREEN, 0, .7), .01); poly(star(.11, .42), .03, (0, .77, .62), gold(.3), .008, (rad(90), 0, 0)); box((.5, .36, .95), (0, 1.12, 1.37), noise('#2a332f', '#1f2724', 8, .35), .03); cyl(.008, .24, (0, 1.1, 1.95), mat('#16191a', .5, .3), 0, (rad(-20), 0, 0), 10); ball(.03, (0, 1.06, 2.06), mat('#16191a', .3, .5))
    p = Person((0, 1.55, .9), 0, **MARTA)
    for k in range(6): u = k % 2; p.pose(1 + k * 13, armR=(-52 if u else -34, -16, 0), foreR=(-96 if u else -70, 0, 0), armL=(-30 if u else -50, 16, 0), foreL=(-64 if u else -98, 0, 0), chest=(2 if u else 8, 0, 6 if u else -6), head=(-4, 0, 10 if u else -10))
    p.blink(24, 50); cols = ('#2b4a3c', '#6b2f2c', '#3c423e', '#8a8264', '#24302b', '#4b5650')
    for k in range(17):
        r = k // 6; x = -1.9 + (k % 6) * .76 + (.3 if r % 2 else 0); y = -.7 - r * .62; e = person((x, y, 0), cols[(k * 5) % 6], s=.95 + (k * 7 % 5) * .025, turn=180 + (k * 37 % 20 - 10), hair=('#1c1410', '#4a3a30', '#8d8a84', '#2a2420')[k % 4]); z = 0; key(e, 'loc', {f: (x, y, .05 * ((f // 7 + k) % 2)) for f in range(1, 80, 7)})
    for x, y in ((-1.15, -.2), (1.2, -.35), (-1.0, -1.7)):
        q = set(bpy.data.objects); flag((0, 0, 1.0), .62, .4, amp=.07, pole=1.0); e = group(q, (x, y, 1.05)); key(e, 'rot', {f: (0, 9 if (f // 13) % 2 else -9, 0) for f in range(1, 80, 13)})
    Camera(40).move({1: (-.9, -4.6, 2.35), 66: (.45, -3.9, 2.5)}, {1: (0, 1.5, 2.0), 66: (0, 1.5, 2.08)}, 'LINEAR'); film('comizio', 66)
def stretta():
    begin('#12201b', .4); A.trattativa(); rig((0, -.6, 1.2), 300, 130, 200, 3.5, (1, .9, .76)); SILVIA = dict(coat='#33363d', skin='#ebbf98', hair='#a9abae', style='raccolto', glasses=True, trousers='#23272a'); a, b = Person((-.53, -.75, 0), 84, **MARTA), Person((.53, -.75, 0), -84, **SILVIA)
    for p, s in ((a, 'L'), (b, 'L')):
        o = 'R' if s == 'L' else 'L'; p.pose(1, **{'arm' + o: (-8, 6 if o == 'L' else -6, 0), 'fore' + o: (-14, 0, 0), 'arm' + s: (-20, 6, 0), 'fore' + s: (-30, 0, 0), 'chest': (2, 0, 0), 'head': (0, 0, 0)}); p.pose(14, **{'arm' + s: (-52, 0, 10), 'fore' + s: (-34, 0, 0), 'chest': (9, 0, 0), 'head': (-4, 0, 0)})
        for i, f in enumerate((22, 28, 34, 40, 46)): p.pose(f, **{'arm' + s: (-52 + (6 if i % 2 else -5), 0, 10), 'fore' + s: (-34 + (-4 if i % 2 else 5), 0, 0)})
        p.pose(60, chest=(7, 0, 0), head=(4, 0, 0)); p.blink(32)
    Camera(46).move({1: (-.5, -3.9, 1.55), 60: (.25, -3.4, 1.45)}, {1: (0, -.75, 1.18), 60: (0, -.75, 1.22)}, 'LINEAR'); film('stretta', 60)
def gate_set(open_to='luce'):
    """the great door of the palace: two leaves on their hinges, and what is behind"""
    begin('#1b2a24', .5); iv, g = noise('#ded5bd', '#c9bd9c', 2.6, .4), gold(.28); wallm = noise('#4f6a5c', '#415a4d', 5, .7); poly(pierced(7, 6, [(0, 1.25, 2.6)]), .3, (0, 2.2, 0), wallm, 0, (rad(90), 0, 0)); poly(gate(1.25, 1.55, 2.6), .2, (0, 2.0, 0), iv, .03, (rad(90), 0, 0)); A.floor(veins('#d4cdba', '#9b927c', .8, .14), veins('#46544b', '#2f3b34', .8, .14)); box((14, .24, .2), (0, 2.02, .1), iv, .01)
    [column((x, 1.75, 0), 4.6, .24, iv, g) for x in (-3.3, -2.05, 2.05, 3.3)]; poly(star(.2, .42), .06, (0, 1.86, 4.1), g, .015, (rad(90), 0, 0)); box((2.0, 9, .02), (0, -2.4, .012), mat('#7d2a28', 0, .95), .003); [box((.07, 9, .026), (s * .9, -2.4, .012), g, 0) for s in (-1, 1)]; [standard((s * 1.72, 1.35, 0), 3.0, s) for s in (-1, 1)]
    leaves = []
    for s in (-1, 1):
        e = empty((s * 1.25, 2.12, 0)); wd = noise('#2b3a33', '#202d27', 8, .32, 0, (1, 1, 5)); pts = [(0, 0), (1.245, 0), (1.245, 3.845)] + [(1.25 - math.cos(t) * 1.25, 2.6 + math.sin(t) * 1.25) for t in [rad(90 - 90 * k / 20) for k in range(21)]]; o = poly([(-s * x, z) for x, z in (pts if s < 0 else pts)], .08, (0, 0, 0), wd, .008, (rad(90), 0, 0)); tie_to(o, e)
        for z, h in ((.75, 1.0), (1.95, 1.1)): tie_to(box((.86, .04, h), (-s * .63, -.055, z), noise('#33453c', '#28372f', 8, .32, 0, (1, 1, 5)), .02), e); tie_to(box((.7, .03, h - .18), (-s * .63, -.075, z), noise('#2b3a33', '#223029', 8, .32, 0, (1, 1, 5)), .02), e)
        tie_to(ball(.05, (-s * 1.14, -.1, 1.32), g), e); tie_to(ring(.075, .012, (-s * 1.14, -.12, 1.24), g, (rad(90), 0, 0)), e); leaves.append(e)
    rig((0, 1, 1.6), 420, 200, 160, 6, (1, .94, .85)); return leaves
def v1_portone():   # the two of them, from behind; the door opens; both make the same step
    l, r = gate_set(); bpy.ops.mesh.primitive_plane_add(size=16, location=(0, 6, 3), rotation=(rad(90), 0, 0)); put(bpy.context.object, glow('#ffe3b0', 3.2), smooth=False); box((6, 5, .1), (0, 4.7, -.05), mat('#d9c9a0', 0, .6), 0); d = light((0, 5.2, 2.4), 10, 2.6, (1, .87, .66), (0, -2, .6), 'dietro'); 
    key(l, 'rot', {1: (0, 0, 0), 12: (0, 0, 0), 74: (0, 0, 96)}); key(r, 'rot', {1: (0, 0, 0), 12: (0, 0, 0), 74: (0, 0, -96)}); q = [o for o in bpy.data.lights if o.name.startswith('dietro')][0]; key(q, 'energy', {1: 0, 12: 10, 74: 900})
    a, b = Person((-.5, -1.2, 0), 180, **MARTA), Person((.5, -1.2, 0), 180, **ELIA)
    for p, s in ((a, -1), (b, 1)): p.pose(1, head=(0, 0, 0)); p.pose(70, head=(-6, 0, 0)); p.pose(80, head=(0, 0, s * -52 if s < 0 else 52 * -1 * -1 * -1 if False else (52 if s < 0 else -52))); p.pose(96, head=(0, 0, 52 if s < 0 else -52)); p.pose(102, head=(-2, 0, 0), chest=(0, 0, 0)); p.pose(108, legL=(0, 0, 0), legR=(0, 0, 0), shinR=(0, 0, 0), chest=(4, 0, 0)); p.pose(120, legL=(12, 0, 0), legR=(-28, 0, 0), shinR=(10, 0, 0), chest=(12, 0, 0)); key(p.root, 'loc', {104: (s * .5, -1.2, 0), 120: (s * .46, -.95, 0)})
    Camera(34).move({1: (0, -5.0, 1.5), 120: (0, -3.7, 1.55)}, {1: (0, 1, 1.75), 120: (0, 1, 1.7)}); film('v1-portone', 120)
def aula():   # the last door opens on the chamber
    l, r = gate_set(); benches((0, 3.6, -.2), 6, 1.1, .6, .26, '#35443c', '#8f2f2c', 78, 9); box((14, .2, 7), (0, 8.4, 3.4), noise('#2f4a3f', '#243a32', 6, .7), 0); poly(star(.5, .42), .08, (0, 8.2, 4.4), gold(.3), .02, (rad(90), 0, 0)); box((8, 6, .1), (0, 5, -.24), mat('#3a4640', 0, .6), 0); light((0, 4.2, 6), 520, 3, (1, .9, .72), (0, 5.4, .4), 'sala'); light((0, 3.2, 2), 130, 2, (1, .88, .68), (0, -3, .5), 'dietro'); key(l, 'rot', {1: (0, 0, 8), 34: (0, 0, 100)}); key(r, 'rot', {1: (0, 0, -8), 34: (0, 0, -100)}); p = Person((0, -1.6, 0), 180, **MARTA); p.walk(1, 60, (0, -1.6, 0), (0, .7, 0)); Camera(34).move({1: (0, -4.7, 1.6), 60: (0, -2.3, 1.75)}, {1: (0, 2, 1.7), 60: (0, 4, 1.75)}); film('aula', 60)

# ---------- V2: do not open ----------
def v2_bussano():
    begin('#1d332a', .5); wd = noise('#3b5c4c', '#2c473a', 8, .4, 0, (1, 1, 5)); wallm = plaster('#274b3c', '#1c382c'); poly(pierced(6, 5, [(0, .62, 1.75)]), .24, (0, 1.2, 0), wallm, 0, (rad(90), 0, 0)); poly(gate(.62, .78, 1.75), .1, (0, 1.05, 0), noise('#38463f', '#2c3833', 5, .5), .02, (rad(90), 0, 0)); A.floor(noise('#39413c', '#2e3531', 4, .4), noise('#262c29', '#1f2422', 4, .35)); g = gold(.25)
    e = empty((-.61, 1.16, 0)); o = poly([(p + .61, z) for p, z in arch(.605, 1.74)], .07, (0, 0, 0), wd, .006, (rad(90), 0, 0)); tie_to(o, e)
    for x in (.33, .89): [tie_to(box((.42, .03, h), (x, -.05, z), noise('#456a58', '#345345', 8, .4, 0, (1, 1, 5)), .015), e) for z, h in ((.5, .62), (1.32, .74))]
    tie_to(ball(.042, (1.1, -.11, 1.0), g), e); tie_to(cyl(.012, .06, (1.1, -.06, 1.0), g, 0, (rad(90), 0, 0), 16), e)
    knocks = {}
    for f in (1, 6): knocks.update({f: (0, 0, 5.5), f + 2: (0, 0, -.8), f + 4: (0, 0, 1.4), f + 7: (0, 0, 0)})
    knocks.update({13: (0, 0, 0), 14: (0, 0, -3), 20: (0, 0, 104), 25: (0, 0, 96), 32: (0, 0, 99)}); key(e, 'rot', knocks)
    bpy.ops.mesh.primitive_plane_add(size=9, location=(0, 5, 2), rotation=(rad(90), 0, 0)); put(bpy.context.object, glow('#f7dcA6'.lower(), 2.4), smooth=False); box((8, 5, .1), (0, 3.8, -.05), mat('#8f9484', 0, .6), 0); d = light((0, 3.4, 2.2), 0, 1.2, (1, .88, .68), (0, -2, .9), 'fuori').__class__; q = [x for x in bpy.data.lights if x.name.startswith('fuori')][0]; key(q, 'energy', {1: 120, 13: 120, 19: 600})
    light((-2.5, -2.5, 3.2), 120, 1.8, (.82, 1, .92), (0, 1.2, 1.1), 'notte'); spot((1.2, -2.2, 3.4), (0, 1.1, 1.2), 240, 46, .3, (1, .9, .75))
    crowd = [((-.42, 2.1), dict(coat='#33363d', skin='#ebbf98', hair='#a9abae', style='raccolto', glasses=True)), ((.4, 2.0), dict(coat='#6b2230', skin='#6d4429', hair='#17110f', style='riccio')), ((0, 2.7), dict(coat='#1f5b66', skin='#ebbf98', hair='#a4421f', style='corto'))]
    for i, ((x, y), look) in enumerate(crowd):
        p = Person((x, y, 0), -x * 26, **look); k = 'L' if x < 0 else 'R'; h = getattr(p, 'hand' + k); mic = [cyl(.017, .2, (0, 0, -.1), mat('#15181a', .4, .4), .004, (0, 0, 0), 20), ball(.036, (0, 0, -.22), mat('#2b2f31', .5, .6)), box((.07, .07, .05), (0, 0, -.15), mat((GOLD, GREEN, RED)[i], 0, .5), .008)]; [tie_to(o, h) for o in mic]; sgn = 1 if k == 'L' else -1
        p.pose(1, **{'arm' + k: (-30, sgn * 4, 0), 'fore' + k: (-40, 0, 0)}); p.pose(14, **{'arm' + k: (-30, sgn * 4, 0), 'fore' + k: (-40, 0, 0)}); p.mood(1, 'gioia'); p.pose(26 + i * 3, **{'arm' + k: (-80 - 12 * (i == 2), sgn * (-4 if i < 2 else 6), 0), 'fore' + k: (-22, 0, 0)}); key(p.root, 'loc', {12: (x, y + .5, 0), 26 + i * 3: (x * .98, y - 1.15 + (.15 if i == 2 else 0), 0), 126: (x * .96, y - 1.35 + (.15 if i == 2 else 0), 0)}); p.blink(56 + i * 7, 104 + i * 5); [key(p.hips, 'loc', {f: (0, 0, .86 + (.035 if (f // 8 + i) % 2 else 0))}) for f in range(34, 130, 8)]
        o = 'L' if k == 'R' else 'R'; p.pose(None, **{'arm' + o: (-130 if i == 2 else -10, 0, 0)}); p.pose(None, chest=(8, 0, 0))
    for f, x in ((25, -1.2), (34, 1.1), (45, .2), (66, -.8), (84, .9), (104, -.4)): d = lamp((x, 2.7, 2.1), 0, .1, (1, 1, 1)); key(d.data, 'energy', {f - 1: 0, f: 500, f + 3: 0}, 'LINEAR')
    m = maxi('ruota-it', (0, 2.0, .74), .56, 0, 40, 1, 130, .85); key(m, 'loc', {12: (0, 2.1, .74), 27: (0, .62, .76), 126: (0, .42, .76)}); key(m, 'rot', {12: (0, 0, 24), 27: (0, 0, -7), 38: (0, 0, 4), 50: (0, 0, 0), 126: (0, 0, 3)}); confetti(70, ((-.8, .8), (-.3, 1.4), (2.75, 4.6)), 112, 14, 1.9, size=.024)
    Camera(30).move({1: (.2, -1.75, 1.3), 10: (.1, -1.5, 1.35), 14: (.06, -1.45, 1.35), 25: (0, -1.75, 1.5), 126: (0, -1.5, 1.5)}, {1: (.05, 1.1, 1.3), 12: (.08, 1.1, 1.36), 25: (0, 1.2, 1.5), 126: (0, 1.2, 1.5)}); light((0, -2.2, 2.2), 80, 1.4, (1, .95, .86), (0, .8, 1.4), 'fronte'); film('v2-bussano', 126)
def v2_consiglio():
    begin('#14261e', .45); room(5.2, 5.5); emblem(5.08, 2.9, 1.15); [standard((s * 1.9, 4.8, 0), 3.0, s) for s in (-1, 1)]; wd, g = noise('#2a332f', '#202724', 8, .35, 0, (5, 1, 1)), gold(.28); looks = [dict(coat='#33363d', skin='#ebbf98', hair='#a9abae', style='raccolto', glasses=True), dict(coat='#5e1f2b', skin='#6d4429', hair='#17110f', style='riccio'), dict(coat='#8d7f58', skin='#cf9c6c', hair='#aeb0b4', style='corto', beard=True, tie='#1d5a41'), ELIA, dict(coat='#1f5b66', skin='#f6d9c1', hair='#a4421f', style='caschetto')]
    for i, a in enumerate((-62, -31, 0, 31, 62)):
        x, y = math.sin(rad(a)) * 2.15, 1.75 + math.cos(rad(a)) * 1.9; e = empty((x, y, 0)); e.rotation_euler = (0, 0, rad(-a)); [tie_to(o, e) for o in (box((1.2, .5, .06), (0, -.45, .8), wd, .015), box((1.16, .04, .7), (0, -.66, .42), wd, .01), box((1.18, .015, .02), (0, -.7, .8), g, .003), box((1.0, .012, .42), (0, -.685, .42), noise('#1d5a41', '#174a35', 6, .5), .005), cyl(.01, .2, (.22, -.42, .93), mat('#16191a', .5, .3), 0, v=10), ball(.024, (.22, -.42, 1.04), mat('#16191a', .3, .5)))]; paper((0, -.5, .835), 6, parent=e); p = Person((x, y + .0, .06), -a, **looks[i]); p.sit(); t = -a; p.pose(None, armL=(-46, 6, 0), armR=(-46, -6, 0), foreL=(-62, 0, 0), foreR=(-62, 0, 0)); p.pose(1, head=(14, 0, 0)); p.pose(20 + i * 7, head=(14, 0, 0)); p.pose(32 + i * 7, head=(-6, 0, 0)); p.pose(135, head=(-6, 0, 0)); p.blink(70 + i * 9)
    p = Person((0, -2.6, 0), 180, **MARTA); p.walk(1, 92, (0, -2.6, 0), (0, .85, 0)); p.pose(108, legL=(0, 0, 0), legR=(0, 0, 0), shinL=(0, 0, 0), shinR=(0, 0, 0), armL=(-4, 7, 0), armR=(-34, -28, 0), foreR=(-112, 0, 0), foreL=(-8, 0, 0)); p.pose(116, foreR=(-128, 0, 0)); p.pose(124, foreR=(-108, 0, 0)); rig((0, 2.5, 1.2), 520, 220, 260, 5.5); [lamp((x, 2.6, 3.6), 60, .3) for x in (-1.6, 1.6)]
    Camera(32).move({1: (.5, -4.4, 1.55), 135: (.62, -1.35, 1.75)}, {1: (0, 1.5, 1.35), 135: (0, 3.4, 1.15)}); film('v2-consiglio', 135)
def v2_piazza():
    begin('#94a19c', .8); A.lights = lambda *a, **k: None; A.piazza(); p = Person((0, 1.6, 0), 0, **MARTA); p.walk(1, 69, (.1, 2.2, 0), (0, -.35, 0)); p.armR.animation_data_clear(); p.foreR.animation_data_clear(); ph = box((.075, .012, .155), (0, -.055, -.12), mat('#14181a', .5, .3), .008); tie_to(ph, p.handR); sc = box((.066, .002, .14), (0, -.0625, -.12), glow('#cfe6d8', 1.6), .001); tie_to(sc, p.handR)
    for f in range(1, 90, 8): p.pose(f, armR=(-40, -4, 0), foreR=(-78 + (3 if f % 16 == 1 else 0), 0, 0), head=(16, 0, -8))
    p.pose(52, head=(16, 0, -8)); p.pose(62, head=(-2, 0, 0)); p.blink(30, 60); Camera(40).move({1: (-.5, -2.0, 1.45), 69: (-.25, -2.6, 1.5)}, {1: (.1, 2.2, 1.3), 69: (0, -.35, 1.32)}, 'LINEAR'); film('v2-piazza', 69)
def v2_crisi():
    begin('#4c5a54', .6); M.crisi(); s = bpy.context.scene; beams = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('fascio')]
    for i, o in enumerate(beams):   # each one turns around its foot
        t = o.rotation_euler.y; foot = Vector((o.location.x - math.sin(t) * 6.6, o.location.y, 0)); e = empty(foot); m = o.matrix_world.copy(); o.parent = e; o.location = Vector(o.location) - foot; [m.__setattr__('surface_render_method', 'BLENDED') for m in o.data.materials]; k = 1 if i else -1; key(e, 'rot', {1: (0, 14 * k, 0), 40: (0, -12 * k, 0), 75: (0, 9 * k, 0)})
    p = Person((0, -3.9, 0), 180, **MARTA); p.pose(1, head=(0, 0, 0)); p.pose(42, head=(-10, 0, 0)); p.pose(75, head=(-10, 0, 20)); Camera(34).move({1: (0, -7.6, 1.5), 75: (.3, -6.3, 1.75)}, {1: (0, 4, 2.6), 75: (0, 4, 2.9)}, 'LINEAR'); film('v2-crisi', 75)

# ---------- V3: your friend wants your job ----------
def v3_sedia():   # the chair goes away from under her; he sits down in it
    begin('#12241c', .42); room(2.6); d = desk((0, -.35, 0), 1.7); paper((-.35, -.4, .795), 8); paper((-.3, -.38, .8), -5); desk_lamp((.6, -.3, .79), 16); box((.5, .1, .1), (-.38, -.63, .84), mat('#1c2421', 0, .5), .01); rig((0, .2, 1.2), 330, 130, 260, 4.2)
    maxi('modi-en', (-.92, 2.1, 1.5), 1.0, 8, 0, .5, 110); maxi('mossa-en', (.92, 2.1, 1.5), 1.0, -8, 0, .5, 110)
    c = armchair((0, .55, 0)); key(c, 'loc', {1: (0, .55, 0), 15: (0, .55, 0), 25: (1.02, .8, 0), 44: (1.02, .8, 0), 56: (0, .56, 0)}); key(c, 'rot', {1: (0, 0, 0), 15: (0, 0, 0), 25: (0, 8, 24), 44: (0, 0, 24), 56: (0, 0, 0)})
    a = Person((0, .42, 0), 0, **MARTA); a.sit(.02); a.pose(1, armL=(-26, 26, 0), armR=(-26, -26, 0), foreL=(-62, 0, 0), foreR=(-62, 0, 0), chest=(-8, 0, 0), head=(-4, 0, 7)); a.pose(17, armL=(-26, 26, 0), armR=(-26, -26, 0), foreL=(-62, 0, 0), foreR=(-62, 0, 0), chest=(-8, 0, 0), head=(-4, 0, 7)); a.pose(23, armL=(-165, 34, 0), armR=(-165, -34, 0), foreL=(-6, 0, 0), foreR=(-6, 0, 0), chest=(-4, 0, 0), head=(-14, 0, 0)); key(a.hips, 'loc', {17: (0, 0, .52), 21: (0, 0, .56), 30: (0, 0, -.5), 50: (0, 0, -.5), 60: (0, -.02, .1), 96: (0, -.02, .12)}); key(a.root, 'loc', {44: (0, .42, 0), 50: (-.62, .3, 0)})
    a.pose(48, armL=(-20, 6, 0), armR=(-20, -6, 0), head=(0, 0, 0), chest=(0, 0, 0)); a.pose(62, armL=(-20, 6, 0), armR=(-20, -6, 0), head=(-4, 0, 0)); a.pose(72, head=(-8, 0, 46)); a.pose(96, head=(-8, 0, 46)); a.blink(64, 68)
    b = Person((1.12, 1.3, 0), 0, **ELIA); b.pose(1, armL=(-52, 0, 0), armR=(-52, 0, 0), foreL=(-26, 0, 0), foreR=(-26, 0, 0), head=(4, 0, -30), chest=(8, 0, -16)); key(b.root, 'loc', {1: (.42, 1.22, 0), 15: (.42, 1.22, 0), 25: (1.2, 1.35, 0), 44: (1.1, 1.0, 0), 56: (0, .44, 0)}); b.pose(15, armL=(-52, 0, 0), armR=(-52, 0, 0), foreL=(-26, 0, 0), foreR=(-26, 0, 0)); b.pose(40, armL=(-14, 6, 0), armR=(-14, -6, 0), head=(0, 0, -10), chest=(0, 0, 0)); key(b.hips, 'loc', {46: (0, 0, .86), 58: (0, 0, .52)})
    for f, l, s in ((46, 0, 0), (58, -86, 84)): b.pose(f, legL=(l, 0, 0), legR=(l, 0, 0), shinL=(s, 0, 0), shinR=(s, 0, 0))
    b.pose(58, armL=(-20, 6, 0), armR=(-20, -6, 0), foreL=(-20, 0, 0), foreR=(-20, 0, 0)); b.pose(72, armL=(-26, 26, 0), armR=(-26, -26, 0), foreL=(-62, 0, 0), foreR=(-62, 0, 0), chest=(-8, 0, 0), head=(-4, 0, 7)); b.blink(80); a.mood(1, 'calmo'); a.mood(18, 'calmo'); a.mood(22, 'ansia'); a.mood(76, 'ansia'); a.mood(86, 'duello'); b.mood(1, 'calmo'); b.mood(56, 'calmo'); b.mood(66, 'gioia'); b.mood(96, 'gioia'); Camera(38).move({1: (0, -2.85, 1.4), 30: (0, -2.85, 1.4), 96: (0, -2.6, 1.36)}, {1: (0, .3, 1.24), 96: (0, .3, 1.22)}); film('v3-sedia', 96)
def city(y, lit=60, seed=3, w=5, z0=.9):   # a town at night behind a window
    import random; R = random.Random(seed); box((w, .02, 3), (0, y + .5, 1.9), glow('#16352c', .5), 0); [box((.26 + R.random() * .3, .04, h), (x, y + .4, z0 + h / 2), mat('#0d1a16', 0, .9), 0) for x in [(-w / 2 + k * .3) for k in range(int(w / .3))] for h in [.4 + R.random() * .9]]; [box((.03, .01, .04), (R.uniform(-w / 2, w / 2), y + .37, z0 + R.uniform(.05, .9)), glow(R.choice(('#f3b85c', '#ffdca0')), 3), 0) for _ in range(lit)]
def v3_scrivanie():
    begin('#0f1c17', .3); s = bpy.context.scene
    for x0, look, seed in ((-2.0, MARTA, 3), (2.0, ELIA, 8)):
        q = set(bpy.data.objects); poly(pierced(1.9, 4, []) if False else [(-1.9, 0), (1.9, 0), (1.9, 4), (-1.9, 4)], .1, (0, 1.75, 0), plaster('#1d4a38' if x0 < 0 else '#3c2327', '#143528' if x0 < 0 else '#2c191c'), 0, (rad(90), 0, 0), holes=[[(-.75, 1.05), (.75, 1.05), (.75, 2.75), (-.75, 2.75)]]); city(1.8, 60, seed, 2.0); iv = mat('#2b332f', 0, .5); [box((.06, .1, 1.76), (d, 1.68, 1.9), iv, .01) for d in (-.75, 0, .75)]; [box((1.56, .1, .06), (0, 1.68, z), iv, .01) for z in (1.05, 1.9, 2.75)]
        desk((0, -.1, 0), 1.6); desk_lamp((-.55, -.05, .79), 20); paper((.4, -.15, .795), 12); paper((.42, -.12, .8), -4); cyl(.04, .07, (.2, -.22, .825), mat(IVORY, 0, .4), .006, v=32); e = group(q, (x0, 0, 0)); c = armchair((x0, .75, 0)); p = Person((x0, .62, 0), 0, **look); p.sit(.02); ph = tie_to(box((.078, .012, .16), (0, -.05, -.12), mat('#14181a', .5, .3), .008), p.handR); tie_to(box((.068, .002, .146), (0, -.0575 + .115, -.12) if False else (0, -.043, -.12), glow('#cfe6d8', 2.2), .001), p.handR); p.pose(None, armR=(-44, 0, 0), foreR=(-84, 0, 0), armL=(-40, 8, 0), foreL=(-60, 0, 0)); f0 = 20 if x0 < 0 else 74; p.pose(1, head=(18, 0, 4), foreR=(-84, 0, 0)); p.pose(f0, head=(18, 0, 4), foreR=(-84, 0, 0)); p.pose(f0 + 12, head=(-2, 0, 0), foreR=(-88, 0, 0)); p.pose(f0 + 34, head=(-2, 0, 0)); p.blink(f0 + 4, f0 + 26); l = lamp((x0 + .15, .05, 1.35), 5, .08, (.8, 1, .9)); light((x0 - 1, -2.2, 2.6), 170, 1.4, (1, .92, .8), (x0, .5, 1.1), 'viso')
    box((.24, 4.2, 4), (0, -.2, 2), mat('#0c1310', 0, .8), .01); Camera(40).move({1: (-2.0, -2.35, 1.4), 40: (-1.9, -2.3, 1.38), 72: (1.95, -2.3, 1.38), 120: (2.0, -2.15, 1.36)}, {1: (-2.0, .4, 1.16), 40: (-1.95, .4, 1.16), 72: (2.0, .4, 1.16), 120: (2.0, .4, 1.16)}); film('v3-scrivanie', 120)
def v3_telefono():
    begin('#0f1c17', .28); box((6, 3, .1), (0, .4, -.05), noise('#26302b', '#1b2420', 7, .28, 0, (5, 1, 1)), .01); box((8, .2, 5), (0, 3.4, 2), plaster('#17402f', '#10301f'), 0); cup = mat(IVORY, 0, .25, .3); cone(.05, .075, .12, (.46, -.12, .07), cup); cyl(.066, .004, (.46, -.12, .122), mat('#1f1512', 0, .2), 0); ring(.032, .008, (.545, -.12, .075), cup, (rad(90), 0, 0)); cyl(.12, .012, (.46, -.12, .008), cup, .004)
    e, em = phone(still=os.path.join(OUT, 'mossa-en.jpg'), w=.3); box((.34, .16, .1), (0, .26, .05), noise('#1d5a41', '#174a35', 6, .5), .01); box((.32, .15, .07), (.01, .27, .135), noise('#6b2f2c', '#562522', 6, .5), .01); e.location = (0, .1, .335); e.rotation_euler = (rad(-14), 0, 0); key_node(em.inputs[1], {1: .0, 17: .0, 20: 1.05, 105: 1.05}); key(e, 'rot', {17: (-14, 0, 0), 19: (-14, 1.6, 0), 21: (-14, -1.6, 0), 23: (-14, 1.4, 0), 25: (-14, -1.2, 0), 27: (-14, .8, 0), 30: (-14, 0, 0), 60: (-14, 0, 0)}); l = light((0, -.3, .5), 0, .3, (.8, 1, .9), (0, .6, .9), 'schermo'); q = [x for x in bpy.data.lights if x.name.startswith('schermo')][0]; key(q, 'energy', {17: 0, 20: 6})
    p = Person((-.05, 1.35, -.62), 0, **MARTA); p.pose(1, chest=(0, 0, 14), head=(0, 0, 40)); p.pose(26, chest=(0, 0, 14), head=(0, 0, 40)); p.pose(38, chest=(10, 0, 0), head=(12, 0, 0)); p.pose(64, chest=(16, 0, 0), head=(10, 0, 0)); p.pose(76, head=(0, 0, 0)); p.pose(105, head=(-2, 0, 0)); p.blink(42, 72); desk_lamp((-.5, .5, 0), 14); light((-1.6, -1.5, 1.9), 120, 1.2, (1, .9, .76), (0, 1.2, .8), 'chiave'); light((1.8, 2.4, 2.2), 70, 1.2, (.75, 1, .88), (0, 1.2, .8), 'bordo'); Camera(50).move({1: (.32, -1.55, .72), 105: (.12, -1.28, .62)}, {1: (0, .45, .5), 105: (0, .4, .52)}); film('v3-telefono', 105)

# ---------- V4: a country on a desk ----------
def little(parent=None, lit=True, power=1.6):
    """the little republic: the square of a town, the parliament with its dome, the palace, trees and lamps. Returns the buildings, each on its own joint, and their windows"""
    out = {}; iv, g = mat('#dccfae', 0, .7), gold(.3)
    def piece(name, at, make):
        q = set(bpy.data.objects); make(); e = group(q, at); e.parent = parent; out[name] = e
    piece('palazzo', (0, .3, 0), lambda: palace((0, 0, 0), 4.2, 7, 2, '#cdb893', '#ece2c8', lambda f, b: lit, .9, power=power))
    def dome(): palace((0, 0, 0), 2.6, 5, 1, '#d6cdb6', '#efe6cf', lambda f, b: lit, 1.0, tower=False, power=power); cyl(.62, .5, (0, .75, 1.75), iv, .02, v=48); [column((math.cos(t) * .66, .75 + math.sin(t) * .66, 1.5), .5, .045, iv, g, 14) for t in [2 * math.pi * k / 12 for k in range(12)]]; o = ball(.66, (0, .75, 2.0), mat('#4f7a68', .2, .45)); o.scale = (1, 1, .85); cyl(.12, .26, (0, .75, 2.65), iv, .01, v=24); ball(.09, (0, .75, 2.85), g)
    piece('parlamento', (-2.75, -.7, 0), dome)
    def town(): palace((0, 0, 0), 1.7, 3, 2, '#b9c2ae', '#e9e2cc', lambda f, b: lit, .8, tower=True, power=power)
    piece('municipio', (2.5, -.85, 0), town)
    for i, (x, y, s, c) in enumerate(((3.9, .5, 1.0, '#c9a98a'), (-4.2, .7, .9, '#a9b79f'), (1.2, -2.35, .7, '#cbbf9f'), (-1.35, -2.45, .75, '#b7a58c'))): piece('casa%d' % i, (x, y, 0), lambda s=s, c=c: (palace((0, 0, 0), 1.05, 2, 2 + i % 2, c, '#e9e2cc', lambda f, b: lit, .62, portal=False, tower=False, power=power), poly([(-.62, 0), (.62, 0), (0, .42)], 1.5, (0, .78, 1.6 + .62 * (i % 2)), mat('#7d3f35', 0, .8), .01, (rad(90), 0, 0))))
    for i, (x, y) in enumerate(((-1.2, -.5), (1.15, -.5), (-1.6, -.9), (1.45, -1.1), (3.3, -1.7), (-3.9, -1.7), (-.4, -2.7), (2.6, -2.6))): piece('albero%d' % i, (x, y, 0), lambda: (cone(.2, .02, .95, (0, 0, .55), mat('#2c5a43', 0, .9), v=20), cyl(.035, .12, (0, 0, .05), mat('#3a423c', 0, .8), 0, v=10)))
    return out
def tray(parent, w=10.6, d=7.2): 
    [tie_to(o, parent) for o in (box((w, d, .16), (0, -.9, -.09), noise('#5f7a5f', '#4c6650', 3, .8), .05), box((w + .3, d + .3, .2), (0, -.9, -.2), noise('#28302c', '#1e2522', 8, .35), .06), *[box((w + .4, .12, .3), (0, -.9 + s * (d / 2 + .12), -.08), gold(.28), .03) for s in (-1, 1)], *[box((.12, d + .36, .3), (s * (w / 2 + .14), -.9, -.08), gold(.28), .03) for s in (-1, 1)])]; o = tie_to(cyl(1.5, .03, (0, -1.75, .005), noise('#b9b19c', '#a29a86', 5, .7), .005), parent); tie_to(ring(.4, .05, (0, -1.75, .05), mat('#d9d3c0', 0, .5)), parent); tie_to(cyl(.36, .03, (0, -1.75, .04), mat('#5f9a8c', 0, .15), 0), parent)
def v4_vassoio():   # she stumbles: everything slides, and stops one step from the edge
    begin('#12241c', .45); room(3.2); [maxi(c, (s * 1.0, 2.6, 1.62), 1.08, s * -8, f0, v, 130) for s, c, f0, v in ((-1, 'ruota-en', 40, 1), (1, 'pass-en', 0, .35))]; rig((0, .2, 1.4), 360, 150, 260, 4.2); lean = empty((0, .25, 0)); a = Person((0, .25, 0), 0, **MARTA); a.root.parent = lean; a.root.location = (0, 0, 0); a.pose(None, armL=(-50, -6, 0), armR=(-50, 6, 0), foreL=(-44, 0, 0), foreR=(-44, 0, 0), chest=(-4, 0, 0)); T = empty((0, -.5, 1.06), lean); T.scale = (.085,) * 3; tray(T); L = little(T, True, 1.1)
    tilt = {1: -10, 9: 15, 26: 17, 40: -14, 54: 7, 68: -3, 80: 0, 102: 0}; key(T, 'rot', {f: (0, v, 0) for f, v in tilt.items()}); key(lean, 'rot', {f: (0, v * .2, 0) for f, v in tilt.items()}); key(lean, 'loc', {1: (-.06, .25, 0), 9: (-.08, .25, 0), 26: (-.1, .22, 0), 40: (.06, .22, 0), 54: (-.02, .24, 0), 80: (0, .25, 0)})
    for i, (n, e) in enumerate(L.items()):
        x, y, z = e.location; lim = 4.55 - (2.0 if n == 'palazzo' else 1.2 if n == 'parlamento' else .7 if n[0] != 'a' else .1); lag = i % 5; right = min(lim, x + 2.7 + (i % 3) * .5); left = max(-lim, x - 1.6); key(e, 'loc', {1: (x, y, 0), 6 + lag: (x, y, 0), 25 + lag: (right, y, 0), 33 + lag: (right, y, 0), 48 + lag: (left, y, 0), 62 + lag: (x + .25, y, 0), 76 + lag: (x, y, 0)}); k = 9 if n[0] != 'a' else 16; key(e, 'rot', {6 + lag: (0, 0, 0), 16 + lag: (0, k * -.6, 0), 27 + lag: (0, k * .7, 0), 34 + lag: (0, 0, 0), 48 + lag: (0, -k * .6, 0), 58 + lag: (0, 0, 0)})
    a.pose(1, head=(12, 0, 0)); a.pose(9, head=(22, 0, -14)); a.pose(26, head=(24, 0, -22)); a.pose(40, head=(24, 0, 20)); a.pose(56, head=(20, 0, -6)); a.pose(78, head=(18, 0, 0)); a.pose(92, head=(-4, 0, 0)); a.blink(14, 84)
    for b in a.brows: key(b, 'loc', {1: tuple(b.location), 10: (b.location.x, b.location.y, b.location.z + .016), 76: (b.location.x, b.location.y, b.location.z + .016), 90: tuple(b.location)})
    Camera(36).move({1: (.15, -2.5, 1.86), 30: (.1, -2.35, 1.8), 102: (0, -2.45, 1.74)}, {1: (0, -.3, 1.58), 30: (0, -.35, 1.55), 102: (0, -.3, 1.58)}); film('v4-vassoio', 102)
def model_set(power=1.6, night_=False, lit=True):
    begin('#0f1f19', .3 if not night_ else .1); box((26, 14, .3), (0, 0, -.45), noise('#262f2b', '#1b2320', 3, .28, 0, (5, 1, 1)), .02); box((40, .3, 22), (0, 9, 8), plaster('#1d4f3b', '#143a2b', scale=.3), 0); light((0, 4, 14), 1500 if not night_ else 200, 7, (.85, 1, .92), (0, 9, 3), 'parete'); T = empty(); tray(T); L = little(T, lit, power); return T, L
def table_lamp(x=6.2, y=1.2, power=2600): g = gold(.25); cyl(.8, .16, (x, y, -.2), g, .05); cyl(.1, 6.4, (x, y, 3), g, .01); o = ball(1.5, (x - .9, y - .3, 6.3), mat('#1f6a4a', 0, .2, .4)); o.scale = (1.2, 1, .5); o = ball(.5, (x - .9, y - .3, 5.9), glow('#ffdca0', 5)); return spot((x - .9, y - .3, 5.7), (0, -.8, 0), power, 110, .5, (1, .86, .64))
def v4_plastico():   # from the pavement of the town to the whole desk
    T, L = model_set(1.5); l = table_lamp(); light((-9, -9, 9), 2600, 6, (.86, .97, .92), (0, 0, 0), 'riempimento'); light((3, 8, 7), 1500, 4, (1, .9, .72), (0, 0, 1), 'controluce'); [cyl(.045, .5, (x, y, .3), mat('#2b2f31', 0, .7), 0, v=10) and ball(.06, (x, y, .62), mat('#cf9c6c', 0, .6)) for x, y in ((2.2, -1.9), (2.45, -2.05), (2.9, -1.75), (1.9, -1.6))]
    Camera(30).move({1: (3.3, -3.6, .55), 30: (3.0, -4.2, .8), 138: (-1.2, -14.5, 7.2)}, {1: (2.4, -.8, .95), 30: (2.2, -.8, .95), 138: (.2, -.6, 1.1)}); film('v4-plastico', 138)
def windows_of(e):
    return [m for o in e.children_recursive for m in (o.data.materials if o.type in ('MESH', 'CURVE') else []) if m and m.name.startswith('luce')]
def v4_timbro():   # the stamp comes down and the lights run through the model
    T, L = model_set(1.6); light((-9, -9, 9), 1300, 6, (.8, .96, .9), (0, 0, 0), 'riempimento'); light((3, 9, 7), 700, 4, (1, .9, .72), (0, 0, 1), 'controluce'); light((5, -10, 6), 900, 2.4, (1, .9, .76), (0, -6.4, 0), 'chiave')
    for n, e in L.items():
        d = math.hypot(e.location.x, e.location.y + 5)
        for m in windows_of(e): b = m.node_tree.nodes.get('Principled BSDF'); v = b.inputs['Emission Strength'].default_value; key_node(b.inputs['Emission Strength'], {1: .02, int(14 + d * 4.4): .02, int(19 + d * 4.4): v * 1.7, 75: v * 1.3}); b.inputs['Base Color'].default_value = hexc('#2b2a22')
    P = empty((0, -6.2, -.28)); tie_to(box((2.3, 3.0, .03), (0, 0, 0), mat(IVORY, 0, .8), .004), P); [tie_to(box((w, .07, .006), (-.95 + w / 2, 1.1 - k * .26, .02), mat('#3a423e' if k else GREEN, 0, .8), 0), P) for k, w in enumerate((1.2, 1.9, 1.8, 1.9, 1.5, 1.85))]; P.rotation_euler = (0, 0, rad(-6)); mark = tie_to(poly(star(.42, .42), .008, (.45, -.85, .022), mat(GREEN, 0, .6), .002), P); r_ = tie_to(ring(.55, .03, (.45, -.85, .022), mat(GREEN, 0, .6)), P); r_.scale = (1, 1, .12); hold(mark, {1: False, 10: True}); hold(r_, {1: False, 10: True})
    X = empty((.36, -7.1, 2.4)); g = gold(.25); [tie_to(o, X) for o in (cyl(.6, .22, (0, 0, .11), g, .03), cyl(.5, .3, (0, 0, .36), mat('#1f2623', .1, .35), .06), cone(.2, .13, 1.0, (0, 0, .95), mat('#1f2623', .1, .35)), ball(.3, (0, 0, 1.6), mat('#1f2623', .1, .3)))]; key(X, 'loc', {1: (.36, -7.1, 2.1), 8: (.36, -7.1, -.25), 15: (.36, -7.1, -.25), 34: (2.6, -8.2, 3.6)}); Camera(30).move({1: (-.6, -11.6, 3.4), 16: (-.5, -11.4, 3.3), 72: (-.2, -11.6, 4.8)}, {1: (.2, -6.2, .6), 16: (.2, -5.6, .7), 72: (0, -1, 1.1)}); film('v4-timbro', 75)
def v4_buio():
    T, L = model_set(1.6, True); 
    for i, (n, e) in enumerate(L.items()):
        for m in windows_of(e): b = m.node_tree.nodes.get('Principled BSDF'); v = b.inputs['Emission Strength'].default_value; f = 4 + (i * 5) % 17; key_node(b.inputs['Emission Strength'], {1: v, f: v, f + 2: .01, f + 4: v * .6, f + 6: .01}); b.inputs['Base Color'].default_value = hexc('#23231d')
    q = light((-6, -9, 9), 700, 6, (.8, .96, .9), (0, 0, 0), 'riempimento'); q = [x for x in bpy.data.lights if x.name.startswith('riempimento')][0]; key(q, 'energy', {1: 2200, 8: 2200, 26: 520}); light((3, 9, 7), 420, 4, (.7, .95, .86), (0, 0, 1), 'controluce')
    for s in (-1, 1): t = empty((s * 5, 0, .8)); o = spot((s * 6.6, -7.5, 5.2), (0, 0, 1), 0, 13, .08, (1, .97, .88), .25); c = o.constraints.new('TRACK_TO'); c.target = t; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'; key(o.data, 'energy', {20: 0, 24: 3600}); key(t, 'loc', {20: (s * 3.6, -.6, .7), 48: (-s * 1.6, .2, 1.2), 78: (s * .25, .2, 1.4)})
    d = lamp((0, -3.4, .8), 0, .4, (1, .03, .2)); key(d.data, 'energy', {26: 0, 40: 30, 52: 12, 64: 32, 78: 16}); Camera(32).move({1: (1.6, -10.6, 4.4), 78: (-.9, -8.8, 3.0)}, {1: (0, -.6, .9), 78: (0, -.2, 1.1)}, 'LINEAR'); film('v4-buio', 78)
def v4_bandiera():   # the last piece: she plants the flag on the roof
    T, L = model_set(1.5); table_lamp(6.6, 2.4); light((-9, -9, 9), 2200, 6, (.86, .96, .9), (0, 0, 1), 'riempimento'); light((3, 9, 9), 900, 4, (1, .9, .72), (0, 2, 4), 'controluce'); light((-4, -10, 8), 2600, 3, (1, .92, .8), (0, 4, 5), 'viso')
    a = Person((-1.75, 5.6, -9.6), 0, **MARTA, s=8.6); a.pose(1, chest=(10, 0, 0), head=(14, 0, 0), armR=(-88, -16, 0), foreR=(-40, 0, 0), armL=(-30, 10, 0), foreL=(-60, 0, 0)); a.pose(26, chest=(24, 0, 0), head=(12, 0, 0), armR=(-66, 14, 0), foreR=(-26, 0, 0)); a.pose(34, chest=(24, 0, 0), head=(12, 0, 0), armR=(-66, 14, 0), foreR=(-26, 0, 0)); a.pose(50, chest=(8, 0, 0), head=(0, 0, 0), armR=(-84, -22, 0), foreR=(-46, 0, 0)); a.blink(44); q = set(bpy.data.objects); flag((0, 0, 1.0), 1.5, .9, pole=1.4, amp=.12); e = group(q, (1.6, -.2, 2.95)); key(e, 'loc', {1: (1.6, -.6, 6.2), 26: (1.55, .5, 2.2), 30: (1.55, .5, 1.95)}); key(e, 'rot', {1: (0, 24, 0), 26: (0, 0, 0), 40: (0, -6, 0), 50: (0, 4, 0), 60: (0, 0, 0)}); Camera(34).move({1: (.6, -11.2, 4.6), 66: (0, -12.4, 4.9)}, {1: (0, 1, 2.9), 66: (0, 1.5, 3.6)}); film('v4-bandiera', 66)

# ---------- the end card: the wall of the palace, a thread of the flag, a slow light (the logo and the words are laid over it) ----------
def chiusura():
    begin('#0e1c16', .3); box((12, .2, 14), (0, 1, 0), plaster('#15392b', '#0e2a1f', scale=.5), 0); g = gold(.3)
    for r, w in ((1.16, .009), (1.12, .004)): ring(r, w, (0, .88, .85), g, (rad(90), 0, 0))
    for k, c in enumerate((GREEN, IVORY, RED)): o = box((9, .02, .035), (0, .84, -1.3 - k * .05), mat(c, 0, .5), .004); key(o, 'loc', {1: (-9.5, .84, -1.3 - k * .05), 22 + k * 4: (0, .84, -1.3 - k * .05)})
    q = light((-5, -3, 4), 260, 1.6, (1, .92, .78), (0, 1, .4), 'passa'); o = [x for x in bpy.data.objects if x.name.startswith('passa')][0]; key(o, 'loc', {1: (-5.5, -2.4, 3.6), 135: (3.5, -2.8, 3.4)}, 'LINEAR'); light((3, -4, -2), 90, 4, (.8, 1, .9), (0, 1, 0), 'riempimento'); Camera(50).move({1: (0, -5.6, 0), 135: (0, -5.1, 0)}, {1: (0, 1, 0), 135: (0, 1, 0)}, 'LINEAR'); film('chiusura', 135)

# ---------- the phone: the real game ----------
def telefono(name):
    """tele-<name>: the plan of the shot is in the file riprese.json: which clip, from which frame, how fast, how many frames, and where the camera looks (height on the screen from 0 at the top to 1, closeness)"""
    plan = json.load(open(os.path.join(OUT, 'riprese.json')))[name]; clip, n = plan['clip'], plan['frames']; src = os.path.join(OUT, 'reg', clip); all_ = sorted(f for f in os.listdir(src) if f.endswith('.jpg')); seq = os.path.join(OUT, 'seq', name); os.makedirs(seq, exist_ok=True); [os.remove(os.path.join(seq, f)) for f in os.listdir(seq)]
    for i in range(n): k = min(len(all_) - 1, int(plan.get('from', 0) + i * plan.get('speed', 1))); os.link(os.path.join(src, all_[k]), os.path.join(seq, f'{i + 1:04d}.jpg'))
    begin('#22332b', .5); s = bpy.context.scene; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.eevee.taa_render_samples = 16; box((14, .2, 14), (0, 1.5, 0), plaster('#1b4a38', '#123527', scale=.6), 0); g = gold(.3); [ring(r, .008, (.35, 1.38, .1), g, (rad(90), 0, 0)) for r in (1.55, 1.62)]
    e, em = phone(seq, n, 1.0); h = e['h']; side = plan.get('side', 1); light((-2.6, -2.2, 2.8), 130, 1.6, (1, .93, .82), (0, .8, 0), 'chiave'); light((2.8, -1.2, -1.2), 40, 2.5, (.75, 1, .88), (0, .5, 0), 'riempimento')
    key(e, 'rot', {1: (3, 0, side * -14), 16: (0, 0, side * -3), n: (0, 0, side * 2.5)}); key(e, 'loc', {1: (side * .12, 0, .24 * plan.get('entra', -1)), 12: (0, 0, 0)}); looks = plan.get('look', [[1, .5, 1.0]]); D = 4.45; at, aim = {}, {}
    for f, y, close in looks: z = (0.5 - y) * h - .3 / close; at[max(1, f)] = (0, -D / close, z); aim[max(1, f)] = (0, 0, z)
    for k, kind in enumerate(plan.get('amici') or ()):   # the two rivals under the screen: tom's jacket is garnet and he is on the left, as on the card
        s_ = 1 if k == 0 else -1; p = Person((s_ * .3, .1, -2.83), s_ * -16, **(MARTA if k == 0 else ELIA), s=.76); p.mood(1, 'calmo'); p.mood(14, 'calmo'); p.mood(22, kind); p.blink(34, 88)
        for f in range(1, n + 14, 14): u = (f // 14 + k) % 2; p.pose(f, head=(-14 if u else -6, 0, s_ * (22 if f > 60 else -8)), chest=(2, 0, 3 if u else -3), armL=(-20, 10, 0), armR=(-20, -10, 0)); key(p.hips, 'loc', {f: (0, 0, .86 + (.03 * u if kind == 'gioia' else 0))})
    if plan.get('amici'): light((0, -2.4, -.9), 45, 1.2, (1, .93, .84), (0, .1, -1.4), 'visi')
    if plan.get('festa'): confetti(46, ((-1.3, 1.3), (.25, 1.2), (.4, 2.6)), n, 1, .9, 11, .05); spot((1.8, -1.6, 2.4), (0, .8, .4), 420, 40, .4, (1, .86, .58)); o = poly(star(.95, .42), .05, (.35, 1.34, .1), g, .01, (rad(90), 0, 0)); key(o, 'rot', {1: (90, 0, 0), n: (90, 14, 0)}, 'LINEAR')   # what is new comes in with a little celebration behind the phone
    Camera(66).move(at, aim); film(name, n)

table = {k.replace('_', '-'): v for k, v in dict(v1_poltrona=v1_poltrona, v1_tiro=v1_tiro, comizio=comizio, stretta=stretta, v1_portone=v1_portone, aula=aula, v2_bussano=v2_bussano, v2_consiglio=v2_consiglio, v2_piazza=v2_piazza, v2_crisi=v2_crisi, v3_sedia=v3_sedia, v3_scrivanie=v3_scrivanie, v3_telefono=v3_telefono, v4_vassoio=v4_vassoio, v4_plastico=v4_plastico, v4_timbro=v4_timbro, v4_buio=v4_buio, v4_bandiera=v4_bandiera, chiusura=chiusura).items()}
if __name__ == '__main__':
    import traceback
    for name in ONLY:
        try: telefono(name) if name.startswith('tele-') else table[name]()
        except Exception: traceback.print_exc(); print('FALLITA', name, flush=True)
