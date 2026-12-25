# Politicando 2026: the frame of the wheel and its token, modelled and rendered from this script alone (no add-on, no external file).
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/blender/ruota.py -- <output folder> [name ...]
# Every object is a scene built from nothing; the .blend of each one is written beside its picture, so that it can be opened and changed by hand. The game uses only the .webp made from the pictures (scripts/build-ruota.py).
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import Vector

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
run(ALL)
