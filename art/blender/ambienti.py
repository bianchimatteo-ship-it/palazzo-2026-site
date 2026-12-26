# Politicando 2026: the places where the scenes of Società e istituzioni happen (src/ui/country-scene-view.js). Only the place: the people, their gestures, the votes and the words are drawn and moved by the game over it.
# The floor meets the wall at three fifths of the height, as in the drawn rooms (src/ui/room-art.js), so that a person stands well in both.
#   Blender -b --factory-startup -P art/blender/ambienti.py -- <output folder> [ambiente-commissione|ambiente-piazza|ambiente-palazzo|ambiente-trattativa]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from pezzi import *
from mathutils import Vector
def floor(m1, m2, s=1.0):
    for i in range(-9, 10):
        for j in range(-5, 5): box((s * .995, s * .995, .1), (i * s, j * s, -.05), (m1, m2)[(i + j) % 2], .006)
def wall(m, trim, h=7, y=3.6): box((24, .3, h), (0, y + .15, h / 2), m, 0); box((24, .36, .3), (0, y, .15), trim, .02); box((24, .4, .14), (0, y, 4.9), trim, .02)
def view(name): camera((0, -7.6, 2.5), (0, 3.6, 1.75), 42); shoot(name, 1120, 630)
def lights(warm=(1, .94, .84), k=1.0, amb='#6f716a'): world(amb, .55); rig((0, 2.8, 1.7), 820 * k, 420 * k, 240 * k, 7.5, warm)
def painting(x, y, z, w, h, other=False):
    """a landscape in its frame: sky, hills, a tower or a cypress. Flat shapes, one before the other"""
    r = (math.radians(90), 0, 0); box((w, .06, h), (x, y + .05, z), mat('#a9b79f', 0, .8), 0); flat = lambda pts, c, k: poly([(p * w / 2, q * h / 2) for p, q in pts], .008, (x, y + .012 - k * .008, z), mat(c, 0, .85), .001, r)
    flat([(-1, -.9), (1, -.9), (1, .05), (.5, .28), (0, .02), (-.5, .22), (-1, 0)], '#6f8a74', 0); flat([(-1, -1), (1, -1), (1, -.3), (.3, -.05), (-.4, -.35), (-1, -.15)], '#4a6a54', 1); flat([(-1, -1), (1, -1), (1, -.62), (-.1, -.5), (-1, -.7)], '#33503f', 2)
    flat([(-.42, -.6), (-.22, -.6), (-.22, .34), (-.42, .34)] if other else [(.3, -.58), (.44, -.58), (.4, .1), (.37, .42), (.34, .1)], '#c9b48c' if other else '#274234', 3)
def commissione():
    opaque(); wd, g = noise('#5d3d2a', '#442b1d', 8, .35, 0, (1, 1, 5)), gold(.3); wall(noise('#51655a', '#45574d', 6, .8), wd); floor(noise('#7b7466', '#6b6558', 4, .3), noise('#6a6457', '#5c574b', 4, .3))
    [box((1.75, .14, 1.45), (x * 1.95, 3.55, 1.05), wd, .02) for x in range(-5, 6)]; [box((1.4, .16, 1.1), (x * 1.95, 3.52, 1.05), noise('#6b4833', '#523524', 8, .35, 0, (1, 1, 5)), .03) for x in range(-5, 6)]; box((24, .3, .08), (0, 3.5, 1.85), g, .01)
    for x in (-5.6, 5.6): box((1.5, .1, 2.4), (x, 3.55, 3.4), glow('#e6eadc', 1.2), 0); [box((.08, .16, 2.5), (x + d, 3.48, 3.4), mat('#e0d9c5', 0, .5), .01) for d in (-.76, 0, .76)]; [box((1.6, .16, .08), (x, 3.48, z), mat('#e0d9c5', 0, .5), .01) for z in (2.2, 3.4, 4.6)]
    box((2.9, .1, 1.35), (0, 3.5, 3.4), g, .02); box((2.76, .12, 1.21), (0, 3.48, 3.4), mat(GREEN_D, 0, .6), .01); poly(star(.36, .42), .05, (0, 3.4, 3.4), g, .015, (math.radians(90), 0, 0)); [standard((s * 2.35, 2.95, 0), 4.1, s) for s in (-1, 1)]
    # the horseshoe of the members, with their lamps and papers
    box((24, .9, .1), (0, 2.1, 1.0), wd, .03); box((24, .12, .95), (0, 1.75, .5), noise('#6b4833', '#523524', 8, .35, 0, (1, 1, 5)), .02); box((24, .03, .05), (0, 1.66, .99), g, .005)
    for k in range(9): x = -6.4 + k * 1.6; box((.4, .28, .015), (x, 2.0, 1.06), mat(IVORY, 0, .7), .002); cyl(.012, .32, (x + .34, 2.1, 1.2), mat('#1c1f1e', .5, .3), 0, (.35, 0, 0), 10); ball(.032, (x + .34, 2.04, 1.36), mat('#1c1f1e', .3, .4)); cyl(.045, .15, (x - .34, 2.05, 1.12), mat('#d8e4e2', .1, .1), .005, v=16)
    lights(); view('ambiente-commissione')
def piazza():
    opaque(); bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 26, 6), rotation=(math.radians(90), 0, 0)); o = bpy.context.object; o.scale = (90, 14, 1); put(o, sky('#6f8f8a', '#dccfae', 1.0), smooth=False)
    floor(noise('#9a9484', '#86806f', 5, .6), noise('#8d8777', '#7a7464', 5, .6)); bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -.06)); put(bpy.context.object, mat('#857f70', 0, .8), smooth=False)
    palace((0, 7.2, 0), 9.6, 9, 2, '#cdb893', '#ece2c8', lambda f, b: False, 1.75, power=.7)
    for s in (-1, 1):   # two lower wings that close the square, a row of trees, the lamps
        palace((s * 10.2, 9.2, 0), 8.2, 7, 1, '#c3b08c', '#e2d8bf', lambda f, b: False, 1.9, portal=False, tower=False); [cone(.52, .02, 3.4, (s * (5.75 + k * .95), 8.3, 1.75), mat('#2c4a38', 0, .9), v=20) for k in range(2)]
        cyl(.05, 2.4, (s * 4.7, 2.6, 1.2), mat('#2a332f', .5, .4), .01, v=16); cyl(.14, .12, (s * 4.7, 2.6, .06), mat('#2a332f', .5, .4), .02, v=24); ball(.17, (s * 4.7, 2.6, 2.5), mat('#f3ecd8', 0, .3))
    [flag((s * 3.6, 5.2, 3.0), 1.0 * s, .62, amp=.12, foot=0) for s in (-1, 1)]
    world('#94a19c', .8); d = bpy.data.lights.new('sole', 'SUN'); d.energy = 2.3; d.angle = .12; d.color = (1, .92, .78); o = bpy.data.objects.new('sole', d); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(46), math.radians(-26), 0); view('ambiente-piazza')
def palazzo_():
    opaque(); iv, g = noise('#ded5bd', '#c9bd9c', 2.6, .4), gold(.28); wall(noise('#7b8a7c', '#6c7a6d', 5, .7), iv); floor(veins('#d4cdba', '#9b927c', .8, .14), veins('#46544b', '#2f3b34', .8, .14))
    [column((x, 3.2, 0), 4.9, .26, iv, g) for x in (-6.6, -4.4, -2.2, 2.2, 4.4, 6.6)]; box((2.5, .1, 3.5), (0, 3.55, 1.75), noise('#5b3a28', '#40271a', 8, .35, 0, (1, 1, 5)), .02); [box((.95, .08, h), (s * .56, 3.46, z), noise('#6f4a34', '#523524', 8, .3, 0, (1, 1, 5)), .03) for s in (-1, 1) for z, h in ((.8, 1.1), (2.3, 1.5))]; box((2.9, .2, .22), (0, 3.45, 3.6), iv, .02); poly([(-1.5, 0), (1.5, 0), (0, .6)], .16, (0, 3.45, 3.72), iv, .02, (math.radians(90), 0, 0)); poly(star(.17, .42), .05, (0, 3.34, 3.92), g, .01, (math.radians(90), 0, 0)); [ball(.055, (s * .1, 3.38, 1.55), g) for s in (-1, 1)]
    for x in (-3.3, 3.3): box((1.3, .08, 1.7), (x, 3.52, 3.0), g, .02); painting(x, 3.44, 3.0, 1.14, 1.54, x > 0)
    for x in (-5.5, 5.5): box((1.1, .1, 2.9), (x, 3.55, 2.7), glow('#e6eadc', 1.2), 0); [box((.07, .16, 3.0), (x + d, 3.48, 2.7), iv, .01) for d in (-.55, 0, .55)]; [box((1.2, .16, .07), (x, 3.48, z), iv, .01) for z in (1.25, 2.4, 4.15)]
    [standard((s * 1.62, 2.75, 0), 3.4, s) for s in (-1, 1)]; box((2.3, 14, .02), (0, -2, .012), mat('#7d2a28', 0, .95), .003); [box((.09, 14, .026), (s * 1.02, -2, .012), g, 0) for s in (-1, 1)]
    for s in (-1, 1): box((.7, .7, 1.1), (s * 4.4, 1.6, .55), iv, .03); urn((s * 4.4, 1.6, 1.1), iv, g, 1.05)
    lights((1, .95, .86), 1.05); view('ambiente-palazzo')
def trattativa():
    opaque(); wd, g = noise('#4f3425', '#38241a', 8, .3, 0, (1, 1, 5)), gold(.3); wall(noise('#33433b', '#293730', 7, .8), wd, y=3.6); floor(noise('#4a3b30', '#3b2e25', 6, .35, 0, (5, 1, 1)), noise('#443529', '#36291f', 6, .35, 0, (5, 1, 1)))
    [box((.24, .16, 5), (x, 3.5, 2.5), wd, .02) for x in (-6, -3.6, -1.2, 1.2, 3.6, 6)]; box((24, .16, .09), (0, 3.5, 1.6), wd, .01)
    for x in (-2.4, 2.4): box((1.5, .08, 1.1), (x, 3.55, 3.1), g, .02); painting(x, 3.47, 3.1, 1.36, .96, x > 0)
    box((1.1, .1, 2.7), (0, 3.52, 2.8), glow('#2c4a48', .55), 0); [box((w, .02, h), (x, 3.46, 1.46 + h / 2), mat('#12201e', 0, .9), 0) for x, w, h in ((-.38, .28, .34), (-.1, .26, .5), (.17, .28, .3), (.42, .22, .42))]; [box((.07, .16, 2.8), (d, 3.46, 2.8), wd, .01) for d in (-.56, 0, .56)]; [box((1.2, .16, .07), (0, 3.46, z), wd, .01) for z in (1.42, 2.6, 4.18)]; [ball(.018, ((k * .37) % 1 - .5, 3.43, 1.5 + (k * .23) % .26), glow('#f3b85c', 2)) for k in range(12)]
    for s in (-1, 1):   # two lamps on low cabinets, the only lights of the night
        box((1.5, .55, .9), (s * 3.75, 3.1, .45), wd, .03); cyl(.05, .5, (s * 3.75, 3.05, 1.15), g, .01, v=20); cone(.36, .22, .42, (s * 3.75, 3.05, 1.55), glow('#ffd9a0', 1.6), v=40); d = bpy.data.lights.new('lampada', 'POINT'); d.energy = 90; d.color = (1, .78, .5); d.shadow_soft_size = .3; o = bpy.data.objects.new('lampada', d); bpy.context.collection.objects.link(o); o.location = (s * 3.75, 2.6, 1.7)
    o = cyl(2.6, .12, (0, .9, .98), wd, .04, v=128); o.scale = (1.35, .52, 1); o = cyl(2.52, .02, (0, .9, 1.05), mat('#2d4a3c', 0, .7), 0, v=128); o.scale = (1.3, .48, 1); cyl(.4, .9, (0, .9, .47), wd, .04)
    for x, y in ((-2.0, .7), (-.7, 1.4), (.8, 1.3), (2.1, .8)): box((.4, .3, .02), (x, y, 1.07), mat(IVORY, 0, .7), .002, (0, 0, x * .12)); cyl(.045, .13, (x + .36, y + .1, 1.12), mat('#d8e4e2', .1, .1), .005, v=16)
    lights((1, .88, .72), .9, '#56625c'); view('ambiente-trattativa')
run({'ambiente-commissione': commissione, 'ambiente-piazza': piazza, 'ambiente-palazzo': palazzo_, 'ambiente-trattativa': trattativa})
