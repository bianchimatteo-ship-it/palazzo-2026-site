# Politicando 2026: the reactions of the Multiplayer (src/ui/prize-art.js REACTION_IDS), as small solid objects. The game moves them (src/profile-items.css): nothing here is an animation.
#   Blender -b --factory-startup -P art/blender/reazioni.py -- <output folder> [reazione-applauso ...]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import Vector
SKIN, COAT, COAT_2, COAT_3 = '#dba780', '#2b3a35', '#7a2a28', '#1f6a4a'
def skin(color=SKIN):   # not plastic: a little light goes under the skin, no varnish
    m = mat(color, 0, .58); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value = .14; b.inputs['Subsurface Radius'].default_value = (.32, .12, .06); b.inputs['Subsurface Scale'].default_value = .12; return m
def limb(a, b, ra, rb):   # a piece of a finger: from one joint to the next, thinner towards the tip
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('Z', 'Y').to_euler() if d.length else (0, 0, 0); bpy.ops.mesh.primitive_cone_add(radius1=ra, radius2=rb, depth=max(d.length, .001), location=(a + b) / 2, rotation=q, vertices=28); out = [bpy.context.object]
    for p, r in ((a, ra), (b, rb)): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=p, segments=28, ring_count=14); out.append(bpy.context.object)
    return out
def flesh(parts, m, smooth=7, voxel=.016):   # the pieces become one soft hand
    bpy.ops.object.select_all(action='DESELECT'); obs = [o for p in parts for o in limb(*(p if len(p) == 4 else (*p, p[2])))]; [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5; return put(o, m)
def chain(at, lengths, radii, lean=0.0, curl=0.0, first=0.0):
    """a finger: `lean` to the side, `curl` how much each piece bends towards -y after the one before (degrees)"""
    p, out, bend = Vector(at), [], math.radians(first); s = math.radians(lean)
    for i, l in enumerate(lengths): q = p + Vector((math.sin(s) * math.cos(bend), -math.sin(bend), math.cos(s) * math.cos(bend))) * l; out.append((tuple(p), tuple(q), radii[i], radii[i + 1])); p = q; bend += math.radians(curl)
    return out
def nail(at, rot, w=.058, l=.078): o = ball(1, at, mat('#e6b795', 0, .4, .1)); o.scale = (w, .02, l); o.rotation_euler = rot; return o
def sleeve(at, rot, coat): e = bpy.data.objects.new('m', None); bpy.context.collection.objects.link(e); e.location = at; e.rotation_euler = rot; a = cyl(.33, .24, (0, 0, .0), mat('#f0ebde', 0, .7), .04); b = cyl(.4, .62, (0, 0, -.38), mat(coat, 0, .8), .05); c = ball(.045, (.2, -.335, -.26), gold(.3)); [setattr(o, 'parent', e) for o in (a, b, c)]; return e
def turn(objs, at=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    e = bpy.data.objects.new('t', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = at; e.rotation_euler = rot; e.scale = (s, s, s); return e
def shot(name, h=0.0): studio((0, 0, h)); camera((0, -12, .9 + h), (0, 0, h), 100); shoot(name, 480, 480)
def hand(m, x=1, back=False, spread=1.0, curl=7):
    """an open hand, the wrist inside the cuff. Seen from the palm, or from the back with its nails. x = 1 the thumb on the right, -1 on the left"""
    y = 1 if back else -1; f = lambda p: (p[0] * x, p[1], p[2])
    parts = [((.19, 0, -.44), (.22, 0, .1), .175, .165), ((0, 0, -.5), (0, 0, .15), .19, .175), ((-.19, 0, -.44), (-.23, 0, .02), .165, .15), ((0, 0, -.98), (0, 0, -.5), .2, .235), ((.2, -.08, -.42), (.27, -.07, -.14), .155, .13), ((-.17, -.06, -.42), (-.22, -.05, -.16), .13, .11)]
    tips = []
    for bx, bz, ls, r, lean in ((.262, .16, (.27, .19, .13), .108, 5), (.09, .21, (.31, .21, .14), .112, 1), (-.088, .18, (.28, .2, .14), .107, -4), (-.255, .07, (.21, .15, .12), .092, -11)):
        c = chain((bx, 0, bz), ls, (r, r * .97, r * .9, r * .78), lean * spread, curl, 2); parts += c; tips.append((c[-1], lean * spread))
    parts += [((.2, -.05, -.36), (.45, -.11, -.12), .15, .125), ((.45, -.11, -.12), (.6, -.14, .1), .115, .108), ((.6, -.14, .1), (.67, -.15, .27), .106, .082)]
    out = [flesh([(f(p[0]), f(p[1]), p[2], p[3]) for p in parts], m)]
    if back:   # turned round: the back of the hand is the side at +y, brought to the front
        for (a, b, ra, rb), lean in tips: out.append(nail(f((b[0], b[1] + rb * .86, b[2] - .012)), (math.radians(-curl * 2), math.radians(lean) * x, 0)))
        out.append(nail(f((.665, -.15 + .078, .25)), (0, math.radians(20) * x, 0))); e = turn(out, (0, 0, 0), (0, 0, math.pi)); return [e]
    return out
rays = lambda n, r1, r2, a, b, m, z=0, y=0: [box((.09, .09, r2 - r1), (math.sin(t) * (r1 + r2) / 2, y, z + math.cos(t) * (r1 + r2) / 2), m, .03, (0, t, 0)) for t in [math.radians(a + (b - a) * k / (n - 1)) for k in range(n)]]
def calma(): turn([*hand(skin(), 1, spread=1.25), sleeve((0, 0, -.92), (0, 0, 0), COAT)], (-.06, 0, .06), (0, 0, .1), 1.05); shot('reazione-calma')
def daccordo():
    # a fist seen from the side of the fingers: they come round from the right and rest with their tips on the palm; the thumb stands up from the wrist
    m = skin(); parts = [((-.62, .04, -.14), (-.3, .04, -.14), .2, .235), ((-.3, .06, -.34), (.2, .08, -.34), .2, .17), ((-.3, .06, .04), (.2, .08, .06), .2, .17), ((-.28, .06, -.14), (.2, .08, -.14), .24, .2), ((-.3, -.08, .02), (-.1, -.12, .14), .19, .17)]
    for z, r, k in ((.155, .116, 0), (-.055, .12, .03), (-.265, .114, .01), (-.455, .1, -.05)): parts += [((.2, .06, z), (.46 + k, -.02, z), r, r), ((.46 + k, -.02, z), (.42 + k, -.23, z - .01), r, r * .97), ((.42 + k, -.23, z - .01), (.1 + k, -.27, z - .015), r * .97, r * .8)]
    parts += [((-.18, -.12, .12), (-.06, -.13, .42), .165, .135), ((-.06, -.13, .42), (-.05, -.11, .66), .13, .122), ((-.05, -.11, .66), (-.1, -.07, .88), .12, .094)]
    n = [nail((.12 + k, -.27 - r * .86, z - .012), (0, math.radians(90), 0), .05, .07) for z, r, k in ((.155, .096, 0), (-.055, .1, .03), (-.265, .095, .01), (-.455, .083, -.05))]
    turn([flesh(parts, m, 5), *n, sleeve((-.66, .04, -.14), (0, math.radians(90), 0), COAT)], (.12, 0, -.14), (0, 0, .1), 1.12); shot('reazione-daccordo')
def applauso():
    m = skin(); turn([*hand(m, 1, spread=.5, curl=3), sleeve((0, 0, -.92), (0, 0, 0), COAT_2)], (.24, .3, -.1), (0, math.radians(16), .1), .92); turn([*hand(m, 1, True, .5, 3), sleeve((0, 0, -.92), (0, 0, 0), COAT)], (-.1, -.2, -.2), (0, math.radians(40), .1), .94); rays(3, 1.06, 1.32, 14, 74, mat('#e3bd6a', .5, .35), -.05); shot('reazione-applauso')
def stretta():
    # two right hands: the one from the left shows its back, its fingers go round the other; of the other one sees the thumb above and the tips of the fingers that come from below
    a = flesh([((-.98, 0, -.1), (-.62, 0, -.02), .19, .2), ((-.62, 0, .12), (-.02, .0, .2), .16, .14), ((-.62, 0, .0), (.0, -.02, .05), .19, .165), ((-.62, 0, -.12), (-.04, .0, -.1), .165, .14), *[q for z, l, r in ((.2, .42, .1), (.06, .46, .104), (-.08, .42, .1), (-.2, .34, .088)) for q in (((-.02, -.03, z), (l, -.09, z - .08), r, r * .96), ((l, -.09, z - .08), (l + .19, .04, z - .13), r * .96, r * .82))], ((-.5, -.02, .2), (-.24, -.03, .37), .14, .118), ((-.24, -.03, .37), (.04, .04, .42), .115, .1), ((.04, .04, .42), (.2, .1, .38), .1, .08)], skin())
    b = flesh([((1.02, .16, -.1), (.66, .18, -.02), .19, .2), ((.66, .18, .1), (.1, .24, .16), .17, .16), ((.66, .18, -.06), (.1, .24, -.04), .18, .17), *[q for x, r in ((-.02, .092), (-.18, .098), (-.34, .096), (-.49, .084)) for q in (((x + .16, .2, -.2), (x + .02, .08, -.35), r, r), ((x + .02, .08, -.35), (x - .05, -.16, -.29), r, r * .95), ((x - .05, -.16, -.29), (x - .08, -.2, -.13), r * .95, r * .78))], ((.5, .1, .16), (.2, -.02, .4), .13, .112), ((.2, -.02, .4), (-.04, -.12, .42), .11, .1), ((-.04, -.12, .42), (-.2, -.17, .34), .1, .08)], skin('#8d5f46'))
    turn([a, b, sleeve((-1.0, 0, -.1), (0, math.radians(80), 0), COAT), sleeve((1.04, .16, -.1), (0, math.radians(-80), 0), COAT_3)], (0, 0, .0), (0, 0, 0), .86); shot('reazione-react-stretta')
def idea():
    y = glow('#ffd76a', 1.1); ball(.62, (0, 0, .3), y); cone(.3, .5, .42, (0, 0, -.24), y); m = mat('#8a8f8c', .8, .35); [cyl(r, .13, (0, 0, z), m, .04) for r, z in ((.31, -.5), (.31, -.65), (.27, -.8))]; ball(.15, (0, 0, -.9), mat('#3a3f3c', .4, .4)); f = mat('#8a4a1e', .2, .4); [cyl(.03, .5, (x, -.52, .12), f, 0, (0, t, 0), 12) for x, t in ((-.13, .3), (.13, -.3))]; rays(7, .86, 1.12, -96, 96, mat('#f2c65c', .5, .3), .3); shot('reazione-react-idea')
def campanella():
    g = gold(.22); prof = [(.0, .62), (.2, .6), (.34, .48), (.4, .25), (.44, -.05), (.54, -.32), (.72, -.5), (.72, -.6)]; n = 64; v = [(r * math.cos(t), r * math.sin(t), z) for r, z in prof for t in [2 * math.pi * k / n for k in range(n)]]; mesh(v, [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(prof) - 1) for k in range(n)], g, smooth=True); ring(.7, .05, (0, 0, -.57), g); ring(.42, .025, (0, 0, .12), g)
    cyl(.085, .5, (0, 0, .88), noise('#6b4432', '#4a2d20', 6, .4), .03); ball(.13, (0, 0, 1.16), noise('#6b4432', '#4a2d20', 6, .4)); cyl(.12, .1, (0, 0, .65), g, .03); ball(.15, (0, 0, -.7), mat('#8a6a34', .8, .35)); turn([o for o in bpy.data.objects if o.type == 'MESH'], (0, 0, -.12), (0, math.radians(12), 0), .95)
    wave = mat('#e3bd6a', .5, .35)
    for s in (-1, 1):
        for r in (.98, 1.18): [ball(.042, (s * r * math.cos(t), 0, r * math.sin(t) * .8 - .1), wave) for t in [math.radians(-24 + k) for k in range(49)]]
    shot('reazione-react-campanella')
def ovazione():
    r = (math.radians(90), 0, 0); n = 22
    for R, c, y in ((.86, GREEN, .1), (.68, IVORY, 0), (.5, RED, -.1)):
        for k in range(n): t = 2 * math.pi * k / n; box((.2 * R / .8, .07, .34), (math.sin(t) * (R - .16), y, .28 + math.cos(t) * (R - .16)), mat(c, 0, .55), .03, (0, t, .22))
        cyl(R - .16, .08, (0, y + .02, .28), mat(c, 0, .55), .02, r)
    cyl(.27, .12, (0, -.18, .28), gold(.25), .03, r); poly(star(.2, .42), .05, (0, -.26, .28), mat(IVORY, .1, .35), .015, r); [poly([(-.17, .5), (.17, .5), (.17, -.5), (0, -.34), (-.17, -.5)], .04, (s * .27, .14, -.62), mat(c, 0, .55), .01, (math.radians(90), math.radians(s * -13), 0)) for s, c in ((-1, GREEN), (1, RED))]; shot('reazione-react-ovazione', .02)
def sorpreso():
    y = mat('#e9b94c', 0, .5, .1); d = mat('#3a2415', 0, .45); bpy.ops.mesh.primitive_uv_sphere_add(radius=.95, segments=96, ring_count=48); put(bpy.context.object, y); [setattr(ball(.15, (s * .33, -.84, .2), d), 'scale', (.85, .5, 1.25)) for s in (-1, 1)]; [ball(.04, (s * .33 - .04, -.93, .28), mat('#ffffff', 0, .2)) for s in (-1, 1)]; setattr(ball(.2, (0, -.88, -.36), d), 'scale', (.85, .4, 1.15))
    for s in (-1, 1): [ball(.046, (s * (.33 + math.sin(t) * .2), -.76, .46 + math.cos(t) * .11), d) for t in [math.radians(-60 + k * 3) for k in range(41)]]
    shot('reazione-sorpreso')
run({'reazione-applauso': applauso, 'reazione-sorpreso': sorpreso, 'reazione-daccordo': daccordo, 'reazione-calma': calma, 'reazione-react-stretta': stretta, 'reazione-react-idea': idea, 'reazione-react-campanella': campanella, 'reazione-react-ovazione': ovazione})
