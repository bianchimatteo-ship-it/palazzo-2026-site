# Politicando 2026: the scenes of the special modes and of their bundle in the shop (src/ui/shop-modes.js). Same light, same gold, two worlds: the throne room of a kingdom by day, the palace on the night the institutions shake.
#   Blender -b --factory-startup -P art/blender/modi.py -- <output folder> [modo-monarchia|modo-crisi|modo-insieme]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from pezzi import *
from mathutils import Vector
def crown(at, s=1.0, m=None):
    before = set(bpy.data.objects); g = m or gold(.2); ring(.5, .06, (0, 0, .1), g); cyl(.5, .2, (0, 0, .2), g, .03)
    for k in range(8):
        a = k * math.pi / 4; p = Vector((math.cos(a) * .52, math.sin(a) * .52, .3)); poly(star(.13, .5, 4), .04, (p.x, p.y, .42), g, .01, (math.radians(90), 0, a + math.pi / 2)); ball(.055, (p.x, p.y, .2), mat((RED, GREEN)[k % 2], .1, .15, .8))
        for j in range(5): t = j / 5; r = .5 * math.cos(t * 1.45); ball(.04, (math.cos(a) * r, math.sin(a) * r, .38 + .42 * math.sin(t * 1.5)), g)
    ball(.36, (0, 0, .36), mat('#7d1f2a', 0, .9)); ball(.1, (0, 0, .84), g); box((.05, .05, .2), (0, 0, .98), g, .01); box((.16, .05, .05), (0, 0, 1.0), g, .01); group(before, at, s)
def curtain(x, w, h, m, y=0, folds=6, z=0, pull=0):
    v, f, n, r = [], [], folds * 10, 8
    for j in range(r + 1):
        t = j / r; k = 1 - abs(pull) * math.sin(t * math.pi) ** 2 * .55
        for i in range(n + 1): u = i / n; v.append((x + (u * k + (1 - k) * (1 if pull < 0 else 0)) * w, y + math.sin(u * folds * 2 * math.pi) * .07, z + t * h))
    for j in range(r):
        for i in range(n): a = j * (n + 1) + i; f.append([a, a + 1, a + n + 2, a + n + 1])
    return mesh(v, f, m, 0, True)
def monarchia():
    opaque(); g = gold(.24); red, deep = mat('#8d1f2c', 0, .75), mat('#5a1420', 0, .85); iv, st = noise('#e9dfc6', '#cdbf9f', 2.2, .28), mat('#d9c9a4', 0, .5); wall = noise('#5d2530', '#4b1b26', 14, .8, 0, (1, 1, .4))
    for i in range(-7, 8):   # the floor of two marbles
        for j in range(-3, 7): box((.98, .98, .1), (i, j - 1.2, -.05), noise('#e4dac2', '#c4b797', 3, .14) if (i + j) % 2 else noise('#4a5a4e', '#2e3a33', 3, .14), .008)
    box((16, .3, 9), (0, 5.6, 4), wall, 0); box((16, .4, .7), (0, 5.4, .35), iv, .03); box((16, .42, .1), (0, 5.36, .75), g, .02)
    for x in (-5.4, -3.2, 3.2, 5.4): column((x, 4.7, 0), 6.6, .34, iv, g)
    for x in (-4.3, 4.3):   # two tall windows with the light of the day
        box((1.15, .1, 3.7), (x, 5.38, 3.1), glow('#fff2d4', 4.6), 0); cyl(.575, .1, (x, 5.38, 4.95), glow('#fff2d4', 4.6), 0, (math.radians(90), 0, 0)); [box((.05, .16, 4.2), (x + dx, 5.32, 3.35), g, 0) for dx in (-.2, .2)]; [box((1.2, .16, .05), (x, 5.32, z), g, 0) for z in (2.1, 3.1, 4.1, 4.95)]
        for s in (-1, 1): curtain(x + s * .98 - .32, .64, 4.7, red, 5.1, 4, .7)
    for k, (w, d) in enumerate(((5.4, 3.4), (4.4, 2.7), (3.4, 2.0))): box((w, d, .24), (0, 3.9, .12 + k * .24), iv, .03); box((w + .02, d + .02, .03), (0, 3.9, .235 + k * .24), g, .005)
    for k in range(4):   # the carpet, on the floor and on the steps
        y0 = (-4.2, 2.19, 2.54, 2.89)[k]; y1 = (2.2, 2.55, 2.9, 4.4)[k]; z = (.012, .26, .5, .74)[k]; box((1.7, y1 - y0, .02), (0, (y0 + y1) / 2, z), red, 0); [box((.09, y1 - y0, .026), (s * .74, (y0 + y1) / 2, z), g, 0) for s in (-1, 1)]
        if k: box((1.7, .02, .25), (0, y0 - .005, z - .12), deep, 0)
    # the throne
    y, z = 4.0, .75; box((1.25, 1.0, .16), (0, y, z + .52), g, .05); box((1.1, .9, .16), (0, y - .02, z + .66), red, .07); [cone(.09, .06, .46, (sx * .52, y + sy * .4, z + .23), g, v=24) for sx in (-1, 1) for sy in (-1, 1)]
    box((1.3, .16, 1.75), (0, y + .48, z + 1.5), g, .06); cyl(.648, .172, (0, y + .48, z + 2.37), g, .05, (math.radians(90), 0, 0)); box((1.0, .1, 1.55), (0, y + .38, z + 1.46), red, .05); cyl(.498, .108, (0, y + .38, z + 2.23), red, .04, (math.radians(90), 0, 0)); poly(star(.24, .42), .05, (0, y + .3, z + 1.9), g, .015, (math.radians(90), 0, 0))
    for s in (-1, 1): box((.14, .95, .12), (s * .62, y, z + 1.08), g, .04); cyl(.055, .46, (s * .62, y - .4, z + .84), g, .01, v=20); ball(.12, (s * .62, y - .48, z + 1.1), g); ball(.13, (s * .65, y + .48, z + 2.45), g)
    crown((0, y + .46, z + 3.0), .52)
    # the canopy
    box((4.1, 1.7, .22), (0, 4.6, 5.55), g, .05); box((3.9, 1.5, .5), (0, 4.6, 5.3), red, .02); [poly([(-.24, 0), (.24, 0), (0, -.34)], .05, (-1.7 + k * .485, 3.82, 5.12), (red, deep)[k % 2], .015, (math.radians(90), 0, 0)) for k in range(8)]; [ball(.055, (-1.7 + k * .485, 3.82, 4.76), g) for k in range(8)]
    curtain(-1.95, .95, 4.6, red, 4.95, 5, .7, .75); curtain(1.0, .95, 4.6, red, 4.95, 5, .7, -.75); curtain(-1.3, 2.6, 4.5, deep, 5.25, 9, .7); crown((0, 4.2, 5.66), .62)
    # in front, on its cushion, what is handed down: the crown and the sceptre
    for s in (-1, 1): cyl(.045, .95, (s * 2.05, 1.2, .5), g, .01, v=20); cyl(.24, .06, (s * 2.05, 1.2, .03), g, .02); ball(.09, (s * 2.05, 1.2, 1.0), g); cyl(.045, .95, (s * 2.05, -1.0, .5), g, .01, v=20); cyl(.24, .06, (s * 2.05, -1.0, .03), g, .02); ball(.09, (s * 2.05, -1.0, 1.0), g); c = bpy.data.curves.new('corda', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .035; sp = c.splines.new('POLY'); sp.points.add(16); [setattr(sp.points[i], 'co', (s * 2.05, 1.2 - 2.2 * i / 16, .9 - .38 * math.sin(math.pi * i / 16), 1)) for i in range(17)]; o = bpy.data.objects.new('corda', c); bpy.context.collection.objects.link(o); c.materials.append(red)
    for s in (-1, 1): person((s * 2.75, 3.1, 0), '#7d1f2a' if s < 0 else '#1f3d30', s=1.12, turn=s * 14, tie=GOLD, hair='#6a6660' if s < 0 else '#2a1c14', trousers='#e4dac2')
    world('#6b5f55', .5); light((-6, -5, 7), 900, 4, (1, .93, .8), (0, 4, 2)); light((6, -4, 5), 420, 5, (1, .9, .78), (0, 4, 2)); light((0, 1.5, 7.5), 380, 2, (1, .94, .82), (0, 4, 1.5))
    camera((0, -9.6, 2.6), (0, 4, 2.9), 46); shoot('modo-monarchia', 1120, 620)
def crisi():
    opaque(); g = gold(.35)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 16, 8), rotation=(math.radians(90), 0, 0)); o = bpy.context.object; o.scale = (60, 26, 1); put(o, sky('#0f1f1b', '#315a4d', .9), smooth=False)
    for i in range(-8, 9):   # wet paving, that holds the lights
        for j in range(-4, 7): box((1.0, 1.0, .1), (i * 1.02, j * 1.02, -.05), mat(('#2b302e', '#262b29', '#303634')[(i * 3 + j * 5) % 3], .1, (.16, .24, .2)[(i + j) % 3]), .02)
    palace((0, 6.4, 0), 11.5, 11, 2, '#77756c', '#9b988c', lambda f, b: (f, b) in ((1, 2), (1, 5), (1, 8), (0, 1)), 1.7, power=1.3, wallmat=plaster('#7f8078', '#6f7069', .85))
    # the chain of barriers with their red lamps
    for x in (-3.9, -2.35, 2.35, 3.9): box((1.35, .34, .16), (x, 2.2, .08), mat('#8d8a80', 0, .85), .03); mesh([(x - .67, 2.36, .1), (x + .67, 2.36, .1), (x + .67, 2.04, .1), (x - .67, 2.04, .1), (x - .67, 2.26, .85), (x + .67, 2.26, .85), (x + .67, 2.14, .85), (x - .67, 2.14, .85)], [[0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7], [1, 2, 6, 5], [4, 5, 6, 7]], mat('#9a968a', 0, .85), .02); [box((.18, .012, .5), (x - .45 + k * .3, 2.075, .5), mat((RED, IVORY)[k % 2], 0, .7), 0, (math.radians(7), 0, 0)) for k in range(4)]; ball(.075, (x, 2.2, .93), glow('#ff3a1e', 5))
    # an armoured car of the guard, stopped across the square
    before = set(bpy.data.objects); a = mat('#3b4a3e', .2, .55); box((2.5, 1.25, .6), (0, 0, .72), a, .1); box((1.5, 1.05, .45), (-.25, 0, 1.2), a, .12); cyl(.4, .28, (-.2, 0, 1.52), a, .05); cyl(.05, 1.2, (.6, 0, 1.55), mat('#262c28', .5, .4), .01, (0, math.radians(90), 0), v=20); [cyl(.34, .26, (x, s * .62, .34), mat('#141614', 0, .8), .05, (math.radians(90), 0, 0), v=36) for x in (-.8, 0, .8) for s in (-1, 1)]; [cyl(.16, .3, (x, s * .62, .34), mat('#4b524c', .5, .5), .01, (math.radians(90), 0, 0), v=24) for x in (-.8, 0, .8) for s in (-1, 1)]; [ball(.075, (1.27, s * .42, .78), glow('#ffe7b0', 30)) for s in (-1, 1)]; group(before, (-4.5, 4.0, 0), .95, -28)
    for k, x in enumerate((-1.45, -.72, .72, 1.45)): person((x, 2.35, 0), '#34453a', s=1.02, turn=(k - 1.5) * 5, helmet='#4f5f52', trousers='#26302a')
    for s in (-1, 1): box((.5, .06, .95), (s * 1.08, 2.02, .72), mat('#7f8a88', .3, .1), .05)
    # who came to the square: from behind, a sign and a flag held high
    for k in range(9): x = -4.4 + k * 1.1; person((x + (.14 if k % 2 else -.1), -1.7 + (k % 3) * .3, 0), ('#4a2b28', '#2b3f36', '#3d3d38', '#5a4a34')[k % 4], s=.98 + (k % 3) * .05, turn=180, hair=('#1c1410', '#4a3020', '#7d7a74')[k % 3], arm=150 if k in (1, 4) else None)
    flag((2.05, -1.5, 2.3), 1.05, .64, amp=.1, pole=1.9); box((1.1, .05, .7), (-2.45, -1.35, 2.45), mat(IVORY, 0, .8), .01, (0, math.radians(-6), 0)); cyl(.025, 1.3, (-2.45, -1.32, 1.6), mat('#7a5a3a', 0, .7), 0, v=12); [box((w, .02, .07), (-2.45, -1.385, 2.62 - k * .17), mat((RED, '#2b302e', '#2b302e')[k], 0, .7), 0, (0, math.radians(-6), 0)) for k, w in enumerate((.8, .66, .74))]
    for x, lean in ((-6.4, 15), (6.6, -17)):   # the searchlights: one soft cone each, brighter in the middle and lost in the sky
        m = bpy.data.materials.new('fascio'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); N = n.nodes.new; L = n.links.new; o = N('ShaderNodeOutputMaterial'); mix = N('ShaderNodeMixShader'); tr = N('ShaderNodeBsdfTransparent'); em = N('ShaderNodeEmission'); em.inputs[0].default_value = hexc('#dfe9d6'); em.inputs[1].default_value = .8
        lw = N('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; inv = N('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; po = N('ShaderNodeMath'); po.operation = 'POWER'; po.inputs[1].default_value = 2.2; co = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); up = N('ShaderNodeMath'); up.operation = 'SUBTRACT'; up.inputs[0].default_value = 1; ml = N('ShaderNodeMath'); ml.operation = 'MULTIPLY'; k = N('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .2; k.use_clamp = True
        L(lw.outputs[1], inv.inputs[1]); L(inv.outputs[0], po.inputs[0]); L(co.outputs['Generated'], sp.inputs[0]); L(sp.outputs[2], up.inputs[1]); L(po.outputs[0], ml.inputs[0]); L(up.outputs[0], ml.inputs[1]); L(ml.outputs[0], k.inputs[0]); L(k.outputs[0], mix.inputs[0]); L(tr.outputs[0], mix.inputs[1]); L(em.outputs[0], mix.inputs[2]); L(mix.outputs[0], o.inputs[0]); cone(.12, 1.5, 13, (x + math.sin(math.radians(lean)) * 6.5, 11.5, 6.6 * math.cos(math.radians(lean))), m, (0, math.radians(lean), 0), 96)
    for x, y, e in ((-3.2, 1.0, 95), (3.3, .9, 105), (0, -3.2, 45)): d = bpy.data.lights.new('fumogeno', 'POINT'); d.energy = e; d.color = (1, .22, .1); d.shadow_soft_size = .4; o = bpy.data.objects.new('fumogeno', d); bpy.context.collection.objects.link(o); o.location = (x, y, 1.1)
    world('#4c5a54', .6); rig((0, 4, 2), 1200, 560, 420, 9, (.86, .95, .9), (.8, .92, .88)); light((0, 3.4, .3), 260, 5, (1, .8, .56), (0, 6.4, 3), 'facciata')
    camera((0, -9.2, 2.75), (0, 4, 2.75), 43, shift=.035); shoot('modo-crisi', 1120, 620)
# the bundle: one stage, two worlds — what a Crown hands down and what a night of crisis leaves, the flag of the Country between them
def modo_insieme():
    opaque(); g = gold(.24); velvet = noise('#1a4634', '#123526', 30, .92); iv = noise('#e9dfc6', '#cdbf9f', 2.2, .28)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 9, 4), rotation=(math.radians(90), 0, 0)); o = bpy.context.object; o.scale = (40, 18, 1); put(o, sky('#08130f', '#1f4536', .9), smooth=False)
    box((30, 14, .2), (0, 2, -.9), mat('#0d1814', .1, .22), 0)
    cyl(3.7, .5, (0, 0, -.55), velvet, .08); ring(3.72, .06, (0, 0, -.32), g); ring(3.72, .04, (0, 0, -.8), g); cyl(3.1, .2, (0, 0, -.22), iv, .05); ring(3.1, .045, (0, 0, -.1), g)
    # the Crown: a red cushion on a short column, the sceptre leaning on it
    red = mat('#8d1f2c', 0, .72); column((-1.55, .1, -.12), .82, .46, iv, g); box((1.35, 1.25, .26), (-1.55, .1, .86), red, .13)
    for sx in (-1, 1):
        for sy in (-1, 1): ball(.075, (-1.55 + sx * .66, .1 + sy * .6, .86), g); cyl(.02, .22, (-1.55 + sx * .66, .1 + sy * .6, .74), g, 0, v=10)
    crown((-1.55, .1, .97), 1.05); cyl(.05, 1.75, (-1.55, -.66, 1.02), g, .01, (math.radians(8), math.radians(90), 0), v=20); ball(.12, (-.66, -.66, 1.02), g); ball(.08, (-2.43, -.66, 1.02), g)
    # the crisis: the barrier across, the red lamp on it, the sealed decree
    conc = mat('#8d8a80', 0, .85); box((1.55, .5, .2), (1.6, .1, -.02), conc, .04)
    for x in (1.0, 2.2): box((.12, .12, 1.0), (x, .1, .55), mat('#4b5250', .6, .4), .02)
    for z in (.62, 1.02):
        box((1.75, .1, .24), (1.6, .02, z), mat(IVORY, .1, .5), .03)
        for k in range(4): box((.2, .115, .245), (.93 + k * .45, .02, z), mat(RED, .1, .45), .01, (0, math.radians(30), 0))
    cyl(.13, .14, (1.6, .02, 1.22), mat('#262c28', .5, .4), .02); ball(.13, (1.6, .02, 1.35), glow('#ff4a2a', 9))
    paper = mat('#e9dfc6', 0, .75); box((.85, 1.1, .03), (1.35, -1.15, -.08), paper, .005, (0, 0, math.radians(-14)))
    for k in range(5): box((.56, .045, .006), (1.38 - .01 * k, -.82 - k * .14, -.06), mat('#4a4438', 0, .9), 0, (0, 0, math.radians(-14)))
    cyl(.17, .05, (1.42, -1.55, -.05), mat('#8d1f2c', .2, .35), .015)
    # between the two, the flag of the Country, and the gold laurel of who reaches the top
    flag((0, 1.25, 1.55), 1.15, .72, amp=.11, pole=1.8, foot=None)
    for side in (-1, 1):
        for k in range(9):
            a = math.radians(-78 + k * 15); x = side * (.35 + math.cos(a) * .95); z = .72 + math.sin(a) * .62
            o = ball(.13, (x * .72, -1.35, z * .5 - .06), gold(.3)); o.scale = (.42, .3, 1.15); o.rotation_euler = (0, -side * a * .75 + side * math.radians(20), 0)
    world('#3d5248', .55); rig((0, 0, .9), 760, 300, 520, 7.5, (1, .9, .74), (.82, .95, .9))
    light((-3.2, -1.2, 3.4), 90, 1.2, (1, .86, .62), (-1.55, .1, 1.2), 'corona'); light((3.4, 1.4, 2.6), 110, 1.0, (1, .35, .2), (1.6, .1, .9), 'allarme')
    camera((0, -10.8, 4.6), (0, 0, .95), 54); shoot('modo-insieme', 1120, 620)
run({'modo-monarchia': monarchia, 'modo-crisi': crisi, 'modo-insieme': modo_insieme})
