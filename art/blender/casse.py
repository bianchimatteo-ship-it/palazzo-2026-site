# Politicando 2026: the three chests, closed and in the seven moments of their opening. Same outline and colours as the drawings of src/ui/prize-art.js (which stay as the fallback), with real materials.
#   Blender -b --factory-startup -P art/blender/casse.py -- <output folder> [argento|tricolore|presidenziale]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import Vector
ANGLES = (0, 14, 34, 58, 82, 104, 110)
W, D, H = 2.6, 1.55, 1.12
KINDS = {
  'argento': dict(body=lambda: noise('#9da4a6', '#878e91', 9, .36, .92, (1, 1, .08)), edge=('#d3d7d6', .96, .24), cloth='#8c9694', inside='#c9cfcd'),
  'tricolore': dict(body=lambda: noise('#8f2b26', '#6d1d1b', 5, .3, .05, (1, 1, .3)), edge=(GOLD, .95, .25), cloth='#1f6a4a', inside='#5c1b19'),
  'presidenziale': dict(body=lambda: noise('#22386f', '#17274f', 5, .28, .05, (1, 1, .3)), edge=(GOLD, .95, .22), cloth='#a63a32', inside='#1a2a55')}
def wedge(points, w, m, bevel=.03, taper=1.0):
    """a profile in the plane YZ, pulled along X; `taper` narrows the lowest points"""
    low, high = min(p[1] for p in points), max(p[1] for p in points); half = lambda z: w / 2 * (taper + (1 - taper) * (z - low) / (high - low))
    n = len(points); v = [(-half(z), y, z) for y, z in points] + [(half(z), y, z) for y, z in points]
    return mesh(v, [list(range(n))[::-1], list(range(n, 2 * n))] + [[k, (k + 1) % n, (k + 1) % n + n, k + n] for k in range(n)], m, bevel, True)
def chest(kind):
    k = KINDS[kind]; body, edge = k['body'](), mat(*k['edge']); dark = mat('#14120f', .2, .6); lining = mat(k['cloth'], 0, .85); g = gold(.24); pieces = []
    y0, y1 = -D / 2, D / 2
    # the case: four walls and a floor, so that it is really empty inside
    wedge([(y0 + .06, 0), (y1 - .06, 0), (y1, H), (y1 - .1, H), (y1 - .16, .12), (y0 + .16, .12), (y0 + .1, H), (y0, H)], W, body, .025, .93)
    for s in (-1, 1): mesh([(s * W / 2 * .93, y0 + .08, .01), (s * W / 2 * .93, y1 - .08, .01), (s * W / 2 * .995, y1 - .02, H), (s * W / 2 * .995, y0 + .02, H), (s * (W / 2 * .93 - .1), y0 + .08, .01), (s * (W / 2 * .93 - .1), y1 - .08, .01), (s * (W / 2 - .1), y1 - .02, H), (s * (W / 2 - .1), y0 + .02, H)], [[0, 1, 2, 3], [7, 6, 5, 4], [0, 3, 7, 4], [1, 5, 6, 2], [3, 2, 6, 7], [0, 4, 5, 1]], body)
    box((W - .3, D - .3, .34), (0, 0, .78), lining, .12)
    rim = lambda z, t: [box((W + .06, .12, t), (0, y, z), edge, .02) for y in (y0, y1)] + [box((.12, D + .1, t), (s * W / 2, 0, z), edge, .02) for s in (-1, 1)]
    rim(H - .03, .11)
    for s in (-1, 1):   # corners of the front, high and low
        box((.34, .07, .1), (s * (W / 2 - .15), y0 - .02, H - .17), edge, .02); box((.1, .08, .36), (s * (W / 2 - .045), y0 - .02, H - .27), edge, .02)
        box((.34, .07, .1), (s * (W / 2 - .26), y0 + .04, .07), edge, .02); box((.1, .08, .36), (s * (W / 2 - .15), y0 + .035, .19), edge, .02)
        for x, z in ((.22, H - .17), (.33, .07)): ball(.028, (s * (W / 2 - x), y0 - .06 + (.05 if z < .2 else 0), z), g)
    front = lambda size, at, m, b=.01: box(size, (at[0], y0 - .005 + (H - at[1]) * .05, at[1]), m, b, (math.radians(-2.6), 0, 0))
    if kind == 'argento':
        for n in range(-5, 6): front((.012, .02, .78), (n * .21, .56), mat('#6d7478', .8, .4), 0)
    else:
        for z in (.2, .88): front((W - .74, .03, .022), (0, z), g, .004)
        for x in (-.93, .93): front((.022, .03, .68), (x, .54), g, .004)
    if kind == 'presidenziale':
        for x in (-.72, .72): ring(.2, .016, (x, y0 - .01, .54), g, (math.radians(87), 0, 0)); poly(star(.13, .42), .03, (x, y0 - .03, .54), g, .008, (math.radians(87), 0, 0))
    # the lid, on its hinge
    pivot = bpy.data.objects.new('cerniera', None); bpy.context.collection.objects.link(pivot); pivot.location = (0, y1, H + .03); before = set(bpy.data.objects)
    arc = [(y0 - .02, H + .04), (y0 - .02, H + .2)] + [(-(D / 2 + .02) * math.cos(a), H + .2 + .42 * math.sin(a)) for a in [math.pi * n / 12 for n in range(1, 12)]] + [(y1 + .02, H + .2), (y1 + .02, H + .04)]
    wedge(arc, W + .04, body, .03, 1.0)
    inner = [(y0 + .1, H + .03), (y0 + .1, H + .16)] + [(-(D / 2 - .1) * math.cos(a), H + .16 + .33 * math.sin(a)) for a in [math.pi * n / 10 for n in range(1, 10)]] + [(y1 - .1, H + .16), (y1 - .1, H + .03)]
    wedge(inner, W - .2, lining, .02, 1.0); [box((W + .08, .1, .1), (0, y, H + .07), edge, .02) for y in (y0 - .02, y1)]; [box((.1, D + .06, .1), (s * (W / 2 + .02), 0, H + .07), edge, .02) for s in (-1, 1)]
    poly(star(.27, .42), .05, (0, 0, H + .005), g, .015, (0, 0, math.pi))
    def band(x, w, m, out=.025, a0=0, a1=12):
        p = [(-(D / 2 + .02 + out) * math.cos(a), H + .2 + (.42 + out) * math.sin(a)) for a in [math.pi * n / 12 for n in range(a0, a1 + 1)]]; q = [(y * .97, z - .03) for y, z in p]
        o = wedge(([(y0 - .02 - out, H + .1)] if a0 == 0 else []) + p + q[::-1] + ([(y0, H + .1)] if a0 == 0 else []), w, m, .006, 1.0); o.location.x = x; return o
    if kind == 'argento':
        for x in (-1.05, 1.05): band(x, .13, edge)
    if kind == 'presidenziale':
        for n in range(-2, 3): poly(star(.085, .42), .04, (n * .4, y0 + .13, H + .42), g, .01, (math.radians(46), 0, 0))
        for x in (-1.2, 1.2): band(x, .1, edge)
    if kind == 'tricolore':
        for n, c in enumerate((GREEN, IVORY, RED)): band((n - 1) * .13, .13, mat(c, 0, .55), .03); box((.13, .03, 1.02), ((n - 1) * .13, y0 + .005, .52), mat(c, 0, .55), .005, (math.radians(-2.6), 0, 0)).name = 'fondo'
        for x in (-1.17, 1.17): band(x, .1, edge)
    # the seal, held by the lid
    f = lambda y, z=H + .02: (0, y0 - y, z); r = (math.radians(90), 0, 0)
    shield = lambda s, m, y, d=.06: poly([(-s, s * .95), (s, s * .95), (s, -.1 * s), (s * .55, -.78 * s), (0, -1.12 * s), (-s * .55, -.78 * s), (-s, -.1 * s)], d, f(y), m, .015, r)
    if kind == 'argento':
        shield(.27, edge, .09); cyl(.19, .06, f(.15), mat(RED, .1, .4, .5), .015, r); [box((.022, .03, .1), (x, y0 - .19, H), mat(IVORY, 0, .4), .004) for x in (-.07, 0, .07)]; box((.2, .03, .024), (0, y0 - .19, H - .06), mat(IVORY, 0, .4), .004); poly([(-.12, 0), (.12, 0), (0, .07)], .03, (0, y0 - .19, H + .06), mat(IVORY, 0, .4), .003, r)
    if kind == 'tricolore':
        for s, c in ((-1, GREEN), (1, RED)):
            o = ring(.2, .075, (s * .27, y0 - .11, H + .05), mat(c, 0, .5), r); o.scale = (1.25, .72, 1); o.rotation_euler = (math.radians(90), math.radians(-s * 14), 0)
            poly([(0, 0), (s * .3, -.46), (s * .12, -.42), (s * .08, -.54), (-s * .06, -.02)], .03, (0, y0 - .13, H), mat(c, 0, .5), .008, r)
        cyl(.2, .08, f(.17), g, .02, r); cyl(.155, .05, f(.22), mat(IVORY, 0, .4), .01, r); poly(star(.12, .42), .03, f(.26), g, .006, r)
    if kind == 'presidenziale':
        shield(.27, g, .09); shield(.215, mat(RED, .1, .35, .5), .13); poly(star(.13, .42), .04, f(.18, H + .02), mat(IVORY, .1, .35), .008, r)
        for s in (-1, 1):
            for n in range(6): a = math.radians(150 + n * 20) if s < 0 else math.radians(30 - n * 20); o = ball(.082, (math.cos(a) * .39, y0 - .09, H + math.sin(a) * .39), g); o.scale = (.4, .3, 1); o.rotation_euler = (0, -a + math.radians(32 * s), 0)
    for o in set(bpy.data.objects) - before:
        if o.name.startswith('fondo'): continue
        o.parent = pivot; o.matrix_parent_inverse = pivot.matrix_basis.inverted()
    bpy.context.view_layer.update()
    # the ground takes only the shadow
    bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, -.005)); bpy.context.object.is_shadow_catcher = True
    world('#6f756e', .42); light((-4, -5, 6.5), 620, 2.6, (1, .97, .9), (0, 0, .8)); light((5, -3.4, 3.4), 260, 3.6, (.93, .97, 1), (0, 0, .8)); light((1.5, 4.5, 5), 380, 2.4, (1, .94, .82), (0, 0, 1)); light((0, -7, 1.4), 120, 5, (1, 1, 1), (0, 0, .8))
    lamp = bpy.data.lights.new('dentro', 'POINT'); lamp.color = (1, .82, .48); lamp.shadow_soft_size = .5; lo = bpy.data.objects.new('dentro', lamp); bpy.context.collection.objects.link(lo); lo.location = (0, -.1, H + .1)
    camera((0, -10.6, 3.4), (0, 0, 1.36), 84)
    s = bpy.context.scene; s.cycles.samples = 56
    for n, angle in enumerate(ANGLES):
        pivot.rotation_euler = (math.radians(-angle), 0, 0); lamp.energy = 0 if n == 0 else 26 + 20 * n
        s.render.resolution_x, s.render.resolution_y = 576, 480; s.render.filepath = os.path.join(OUT, f'cassa-{kind}-{n}.png'); bpy.ops.render.render(write_still=True)
    pivot.rotation_euler = (0, 0, 0); lamp.energy = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f'cassa-{kind}.blend'), compress=True)
run({k: (lambda k=k: chest(k)) for k in KINDS})
