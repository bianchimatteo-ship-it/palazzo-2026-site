# Politicando 2026: the reactions of the Multiplayer (src/ui/prize-art.js REACTION_IDS), as small solid objects. The game moves them (src/profile-items.css): nothing here is an animation.
#   Blender -b --factory-startup -P art/blender/reazioni.py -- <output folder> [reazione-applauso ...]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import Vector
SKIN = '#e0ae88'
def capsule(a, b, r):
    a, b = Vector(a), Vector(b); d = b - a; bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=max(d.length, .001), location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler() if d.length else (0, 0, 0), vertices=24); out = [bpy.context.object]
    for p in (a, b): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=p, segments=24, ring_count=12); out.append(bpy.context.object)
    return out
def flesh(parts, m, smooth=5):   # the capsules become one soft hand
    bpy.ops.object.select_all(action='DESELECT'); obs = [o for p in parts for o in capsule(*p)]; [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .022; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5; return put(o, m)
def sleeve(at, rot, coat): e = bpy.data.objects.new('m', None); bpy.context.collection.objects.link(e); e.location = at; e.rotation_euler = rot; a = cyl(.36, .2, (0, 0, -.02), mat('#f4efe2', 0, .5), .04); b = cyl(.43, .62, (0, 0, -.4), mat(coat, 0, .6), .06); c = ball(.05, (.2, -.36, -.3), gold(.3)); [setattr(o, 'parent', e) for o in (a, b, c)]; return e
def turn(objs, at=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    e = bpy.data.objects.new('t', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = at; e.rotation_euler = rot; e.scale = (s, s, s); return e
def shot(name, h=0.0): studio((0, 0, h)); light((0, -7, 2), 130, 4, (1, 1, 1), (0, 0, h)); camera((0, -12, .9 + h), (0, 0, h), 100); shoot(name, 480, 480)
def palm(m, x=1): return [flesh([((-.26 * x, 0, -.5), (-.24 * x, 0, .12), .2), ((0, 0, -.55), (0, 0, .14), .23), ((.24 * x, 0, -.5), (.24 * x, 0, .1), .2), *(((dx * x, 0, .1), ((dx * 1.22) * x, -.03, top), .118) for dx, top in ((-.34, .72), (-.115, .9), (.12, .86), (.345, .64))), ((.3 * x, -.02, -.36), (.66 * x, -.12, -.02), .13), ((.66 * x, -.12, -.02), (.74 * x, -.14, .16), .112)], m)]
rays = lambda n, r1, r2, a, b, m, z=0, y=0: [box((.09, .09, r2 - r1), (math.sin(t) * (r1 + r2) / 2, y, z + math.cos(t) * (r1 + r2) / 2), m, .03, (0, t, 0)) for t in [math.radians(a + (b - a) * k / (n - 1)) for k in range(n)]]
def calma(): turn([*palm(mat(SKIN, 0, .5, .15)), sleeve((0, 0, -.86), (0, 0, 0), '#2a4a7c')], (0, 0, .04), (0, 0, .12), 1.05); shot('reazione-calma')
def daccordo():
    m = mat(SKIN, 0, .5, .15); h = flesh([((-.3, .02, -.34), (.12, .02, -.34), .24), ((-.3, .02, .05), (.1, .02, .05), .24), ((-.28, .02, -.14), (.1, .02, -.14), .26), *(((.02, -.2, z), (.46, -.12, z), .125) for z in (.18, -.04, -.26, -.46)), ((-.14, -.06, .16), (.0, -.08, .52), .17), ((0, -.08, .52), (-.02, -.08, .88), .135)], m, 4)
    turn([h, sleeve((-.56, .02, -.15), (0, math.radians(90), 0), '#2a4a7c')], (.12, 0, -.14), (0, 0, .1), 1.12); shot('reazione-daccordo')
def applauso():
    m = mat(SKIN, 0, .5, .15); turn([*palm(m, -1), sleeve((0, 0, -.86), (0, 0, 0), '#7a2a28')], (.2, .34, -.14), (0, math.radians(24), .2), .9); turn([*palm(m), sleeve((0, 0, -.86), (0, 0, 0), '#2a4a7c')], (-.06, -.24, -.2), (0, math.radians(38), -.15), .92); rays(3, 1.0, 1.28, 14, 74, mat('#f2c65c', .5, .3), -.05); shot('reazione-applauso')
def stretta():
    m1, m2 = mat(SKIN, 0, .5, .15), mat('#8f5f44', 0, .5, .15)
    a = flesh([((-.75, 0, -.12), (-.2, 0, .06), .22), ((-.72, 0, .06), (-.1, .02, .16), .2), ((-.2, .06, .06), (.42, .16, -.06), .2), *(((.1, .14, .16 - k * .15), (.5, -.08, .02 - k * .14), .095) for k in range(3))], m1); b = flesh([((.78, 0, -.12), (.2, 0, .06), .22), ((.74, 0, .06), (.12, -.04, .16), .2), ((.2, -.06, .04), (-.12, -.16, .0), .2), *(((.0, -.2, .1 - k * .15), (-.4, -.16, -.04 - k * .13), .1) for k in range(4)), ((.14, -.12, .22), (-.18, -.14, .42), .1)], m2)
    turn([a, b, sleeve((-.92, 0, -.1), (0, math.radians(74), 0), '#2a4a7c'), sleeve((.94, 0, -.1), (0, math.radians(-74), 0), '#1f6a4a')], (0, 0, -.05), (0, 0, 0), .9); shot('reazione-react-stretta')
def idea():
    y = glow('#ffd76a', 1.1); ball(.62, (0, 0, .3), y); cone(.3, .5, .42, (0, 0, -.24), y); m = mat('#8a8f8c', .8, .35); [cyl(r, .13, (0, 0, z), m, .04) for r, z in ((.31, -.5), (.31, -.65), (.27, -.8))]; ball(.15, (0, 0, -.9), mat('#3a3f3c', .4, .4)); f = mat('#8a4a1e', .2, .4); [cyl(.03, .5, (x, -.52, .12), f, 0, (0, t, 0), 12) for x, t in ((-.13, .3), (.13, -.3))]; rays(7, .86, 1.12, -96, 96, mat('#f2c65c', .5, .3), .3); shot('reazione-react-idea')
def campanella():
    g = gold(.22); prof = [(.0, .62), (.2, .6), (.34, .48), (.4, .25), (.44, -.05), (.54, -.32), (.72, -.5), (.72, -.6)]; n = 64; v = [(r * math.cos(t), r * math.sin(t), z) for r, z in prof for t in [2 * math.pi * k / n for k in range(n)]]; mesh(v, [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(prof) - 1) for k in range(n)], g, smooth=True); ring(.7, .05, (0, 0, -.57), g); ring(.42, .025, (0, 0, .12), g)
    cyl(.085, .5, (0, 0, .88), noise('#6b4432', '#4a2d20', 6, .4), .03); ball(.13, (0, 0, 1.16), noise('#6b4432', '#4a2d20', 6, .4)); cyl(.12, .1, (0, 0, .65), g, .03); ball(.15, (0, 0, -.7), mat('#8a6a34', .8, .35)); turn([o for o in bpy.data.objects if o.type == 'MESH'], (0, 0, -.12), (0, math.radians(12), 0), .95)
    for s in (-1, 1):
        for r in (.98, 1.18): [ball(.045, (s * r * math.cos(t), 0, r * math.sin(t) * .8 - .1), mat('#f2c65c', .5, .3)) for t in [math.radians(-24 + k * 3) for k in range(17)]]
    shot('reazione-react-campanella')
def ovazione():
    r = (math.radians(90), 0, 0); n = 22
    for R, c, y in ((.86, GREEN, .1), (.68, IVORY, 0), (.5, RED, -.1)):
        for k in range(n): t = 2 * math.pi * k / n; box((.2 * R / .8, .07, .34), (math.sin(t) * (R - .16), y, .28 + math.cos(t) * (R - .16)), mat(c, 0, .55), .03, (0, t, .22))
        cyl(R - .16, .08, (0, y + .02, .28), mat(c, 0, .55), .02, r)
    cyl(.27, .12, (0, -.18, .28), gold(.25), .03, r); poly(star(.2, .42), .05, (0, -.26, .28), mat(IVORY, .1, .35), .015, r); [poly([(-.17, .5), (.17, .5), (.17, -.5), (0, -.34), (-.17, -.5)], .04, (s * .27, .14, -.62), mat(c, 0, .55), .01, (math.radians(90), math.radians(s * -13), 0)) for s, c in ((-1, GREEN), (1, RED))]; shot('reazione-react-ovazione', .02)
def sorpreso():
    y = mat('#f0bf4a', 0, .35, .5); d = mat('#3a2415', 0, .35, .4); ball(.95, (0, 0, 0), y); [setattr(ball(.15, (s * .33, -.84, .2), d), 'scale', (.85, .5, 1.25)) for s in (-1, 1)]; [ball(.04, (s * .33 - .04, -.93, .28), mat('#ffffff', 0, .2)) for s in (-1, 1)]; setattr(ball(.2, (0, -.88, -.36), d), 'scale', (.85, .4, 1.15))
    for s in (-1, 1): [ball(.05, (s * (.33 + math.sin(t) * .2), -.76, .46 + math.cos(t) * .11), d) for t in [math.radians(-60 + k * 8) for k in range(16)]]
    shot('reazione-sorpreso')
run({'reazione-applauso': applauso, 'reazione-sorpreso': sorpreso, 'reazione-daccordo': daccordo, 'reazione-calma': calma, 'reazione-react-stretta': stretta, 'reazione-react-idea': idea, 'reazione-react-campanella': campanella, 'reazione-react-ovazione': ovazione})
