# Politicando 2026: the backgrounds of the profile, the rooms, the entrances and the victories (src/ui/profile-items.js). What moves is a layer of its own (a leaf of the door, the dome, the laurel): the game moves it by code, nothing here is a film.
#   Blender -b --factory-startup -P art/blender/profilo.py -- <output folder> [name ...]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from pezzi import *
from mathutils import Vector
def backdrop(top, low, y=18, size=(70, 30), z=9, power=1.0):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y, z), rotation=(math.radians(90), 0, 0)); o = bpy.context.object; o.scale = (size[0], size[1], 1); put(o, sky(top, low, power), smooth=False)
def ground(color, rough=.4, metal=0.0): bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0)); put(bpy.context.object, mat(color, metal, rough), smooth=False)
def paving(a, b, nx=14, ny=8, rough=.4):
    for i in range(-nx, nx + 1):
        for j in range(-3, ny): box((.99, .99, .1), (i, j, -.05), mat((a, b)[(i + j) % 2], .05, rough), .01)
def dome(at, r=1.0, m=None, t=None):
    x, y, z = at; m = m or mat('#8f948c', .2, .5); t = t or mat('#c9c2ae', 0, .6); cyl(r * 1.06, r * .5, (x, y, z + r * .25), t, .02, v=48); [column((x + math.cos(a) * r * 1.1, y + math.sin(a) * r * 1.1, z), r * .5, r * .06, t, t, 12) for a in [k * math.pi / 8 for k in range(16)]]
    cyl(r * 1.2, r * .08, (x, y, z + r * .52), t, .01, v=48); o = ball(r, (x, y, z + r * .55), m); o.scale = (1, 1, 1.12); [setattr(q.co, 'z', max(0, q.co.z)) for q in o.data.vertices];   # half a ball: nothing hangs under the drum
    [ring(r * 1.004, r * .018, (x, y, z + r * .55), t, (math.radians(90), 0, k * math.pi / 6)) for k in range(6)]; cyl(r * .17, r * .34, (x, y, z + r * 1.8), t, .01, v=24); ball(r * .16, (x, y, z + r * 2.02), m); cyl(r * .012, r * .4, (x, y, z + r * 2.25), gold(.3), 0, v=8)
def cypress(x, y, h, m): cone(.2 * h / 2, .01, h, (x, y, h / 2), m, v=14)
def pine(x, y, h, m, t): cyl(.05, h, (x, y, h / 2), t, 0, v=10); [setattr(ball(r, (x + dx, y + dy, h + dz), m), 'scale', (1.25, 1, .55)) for r, dx, dy, dz in ((.62, 0, 0, 0), (.42, -.55, .1, .1), (.42, .55, -.1, .08), (.46, .1, .2, .22))]
W, H = 1280, 480
# ---------- backgrounds, 640 x 240 on the page ----------
def palazzo_():
    opaque(); backdrop('#5d7d74', '#cfd0ba', 26, (110, 22), 9); paving('#8b8576', '#7b7567', 18, 9, .5)
    palace((2.0, 6, 0), 10.6, 11, 2, '#c6b088', '#e6dcc2', lambda f, b: (f * 3 + b * 2) % 5 < 2, 1.6); g = mat('#335a44', 0, .9); b = mat('#5a4636', 0, .9); [pine(x, 9.5, h, g, b) for x, h in ((-7.4, 4.2), (-5.5, 4.9))]; [cypress(x, 8.2, h, g) for x, h in ((-4.6, 3.4), (-8.9, 3.0))]; [box((30, .5, .7), (-19, 9, .35), g, .1)]
    for x in (-3.9, 7.9): cyl(.05, 2.0, (x, 3.4, 1.0), mat('#2a332f', .5, .4), .01, v=16); cyl(.13, .1, (x, 3.4, .05), mat('#2a332f', .5, .4), .02, v=24); ball(.15, (x, 3.4, 2.1), glow('#f6e0b4', 1.3))
    world('#8d968c', .6); rig((2, 6, 1.8), 1700, 620, 300, 9.5, (1, .9, .74)); camera((0, -9.6, 2.7), (0, 6, 2.7), 31, shift=.045); shoot('card-palazzo', W, H)
def colle():
    opaque(); backdrop('#2f4c47', '#b3b69c', 28, (110, 24), 9); paving('#7a7365', '#6a6457', 18, 9, .45)
    palace((2.4, 7.4, .3), 13.2, 13, 3, '#c9a883', '#ece0c6', lambda f, b: (f * 7 + b * 5) % 6 < 3, 1.35); a = mat('#cbbd9f', 0, .6); box((1.3, 1.3, .5), (-5.9, 4.4, .25), a, .03); box((1.0, 1.0, .8), (-5.9, 4.4, .85), a, .03); mesh([(-6.25, 4.05, 1.25), (-5.55, 4.05, 1.25), (-5.55, 4.75, 1.25), (-6.25, 4.75, 1.25), (-6.1, 4.2, 5.3), (-5.7, 4.2, 5.3), (-5.7, 4.6, 5.3), (-6.1, 4.6, 5.3), (-5.9, 4.4, 5.65)], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 8], [5, 6, 8], [6, 7, 8], [7, 4, 8]], a)
    for s in (-1, 1): box((.6, .6, .7), (-5.9 + s * 1.45, 4.0, .35), a, .02); urn((-5.9 + s * 1.45, 4.0, .7), a, gold(.35), .85)
    world('#7f867a', .55); rig((1.6, 7, 2), 1900, 640, 320, 10, (1, .84, .64)); camera((0, -9.6, 3.0), (0, 7, 3.0), 29, shift=.055); shoot('card-quirinale', W, H)
def tempio():
    opaque(); backdrop('#1f4d3d', '#7fae90', 20, (80, 16), 6); iv, t = noise('#e8e0ca', '#cfc4a6', 2.5, .4), mat('#d8caa2', 0, .45); ground('#3a6650', .8); x = 3.0
    for k in range(4): box((7.4 - k * .42, 3.2 - k * .4, .16), (x, 5.2, .08 + k * .16), iv, .02)
    for k in range(6): column((x - 2.5 + k, 4.35, .64), 2.7, .2, iv, t)
    box((5.6, 1.9, 2.6), (x, 6.0, 1.95), plaster('#5c8f74', '#4d7d64', .8), .02); box((.95, .1, 1.9), (x, 5.0, 1.6), glow('#f3c878', 1.0), 0); box((6.1, 2.6, .34), (x, 5.35, 3.5), iv, .02); box((6.3, 2.8, .1), (x, 5.35, 3.72), t, .02); poly([(-3.2, 0), (3.2, 0), (0, 1.15)], 2.6, (x, 5.35, 3.8), iv, .03, (math.radians(90), 0, 0)); poly([(-2.6, .1), (2.6, .1), (0, .98)], .05, (x, 3.99, 3.84), mat(GREEN, 0, .6), .01, (math.radians(90), 0, 0)); cyl(.32, .08, (x, 3.93, 4.27), gold(.25), .02, (math.radians(90), 0, 0)); poly(star(.2, .42), .05, (x, 3.86, 4.27), mat(GREEN_D, .1, .4), .01, (math.radians(90), 0, 0))
    [dome((dx, 13, .4), r, mat('#47785f', .05, .7), mat('#5b8f73', 0, .75)) for dx, r in ((-8.2, 1.5), (-3.6, .9))]; [box((r * 2.5, r * 2.2, .9), (dx, 13, .0), mat('#40705a', 0, .85), .02) for dx, r in ((-8.2, 1.5), (-3.6, .9))]; [box((1.6, 2, h), (-11 + q * 1.9, 13.5, h / 2), mat('#40705a', 0, .85), .02) for q, h in enumerate((1.6, 2.2, 1.3, 1.9, 1.2, 1.7))]
    for y in (-.4, .9, 2.2): person((-4.2 + y * .5, 1.5 + y, 0), ('#2b3f36', '#7a2f2a', '#3c3d3a')[int(y + .5) % 3], s=1.0, turn=150, hair=('#1c1410', '#6a4a2c', '#8a8780')[int(y + .5) % 3])
    world('#7d9888', .6); rig((x - 1, 5, 2), 1500, 560, 320, 9); camera((0, -9, 2.45), (0, 5, 2.45), 34, shift=.02); shoot('card-servizio-pubblico', W, H)
def aula_():
    opaque(); wall = noise('#5a4234', '#463226', 8, .6, 0, (1, 1, .3)); g = gold(.3); box((22, .3, 9), (0, 9.6, 4), wall, 0); [box((.5, .3, 6), (x, 9.4, 3.4), noise('#7a5a44', '#5f4433', 8, .5, 0, (1, 1, .3)), .03) for x in range(-9, 10, 2)]; box((22, .4, .22), (0, 9.36, 5.1), g, .02); box((20, 20, .1), (0, 4, -.06), mat('#7a2a28', 0, .9), 0)
    benches((0, 1.4, 0), 7, 2.0, .66, .27, people=5); box((4.6, .9, 1.0), (0, .6, .5), noise('#6b3a2a', '#4a2519', 9, .3, 0, (6, 1, 1)), .05); box((4.8, 1.0, .08), (0, .6, 1.02), g, .02); box((2.6, .06, 1.5), (0, 9.34, 4.0), mat(GREEN_D, 0, .7), .02); box((2.75, .05, 1.65), (0, 9.37, 4.0), g, .02); poly(star(.42, .42), .06, (0, 9.27, 4.0), g, .02, (math.radians(90), 0, 0)); [standard((s * 2.35, 8.9, 1.9), 2.7, s, drop=1.35) for s in (-1, 1)]
    world('#857a6a', .6); rig((0, 5.5, 1.4), 1300, 520, 460, 8, (1, .93, .82)); camera((0, -6.6, 4.2), (0, 5.4, 2.35), 29); shoot('card-sala-istituzioni', W, H); return
def drappo():
    opaque(); backdrop('#1c2420', '#33403a', 9, (40, 20), 3); w = 1.35
    for k, c in enumerate((GREEN, IVORY, '#b03a30')):   # a real cloth, that falls from above on the right
        v, f, n, r = [], [], 26, 46
        for j in range(r + 1):
            for i in range(n + 1): u = (k + i / n) / 3; t = j / r; x = 1.7 + (u - .5) * w * 3 + (1 - t) * -1.5; v.append((x + math.sin(t * 5 + u * 3) * .12, 3 + math.sin(u * 13 + t * 3.2) * (.22 + .22 * (1 - t)) + math.sin(t * 7) * .1, -1.4 + t * 6.4))
        for j in range(r):
            for i in range(n): a = j * (n + 1) + i; f.append([a, a + 1, a + n + 2, a + n + 1])
        m = mat(c, 0, .55); m.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .4; mesh(v, f, m, 0, True)
    box((40, .05, .05), (0, 1.4, -.02), gold(.25), .01); world('#6a716a', .5); rig((1.4, 3, 1.8), 980, 420, 260, 7.5, (1, .96, .88)); camera((0, -9, 1.7), (0, 3, 1.75), 52); shoot('card-tricolore', W, H)
def marmo():
    m = veins('#c3c6c1', '#8f9691', .34, .4, .07); opaque(); box((16, .3, 7), (0, 3, 2), m, 0)
    g = mat('#d9dcda', .95, .2); [box((16, .12, .06), (0, 2.8, z), g, .01) for z in (.2, 3.8)]; before = set(bpy.data.objects); r = (math.radians(90), 0, 0); cyl(1.05, .16, (0, 0, 0), g, .04, r); cyl(.92, .1, (0, -.06, 0), mat('#4b5250', .3, .4), .02, r); iv = mat('#e9ebe8', .1, .3); poly([(-.62, 0), (.62, 0), (0, .36)], .12, (0, -.14, .16), iv, .02, r); [box((.12, .12, .46), (x, -.14, -.1), iv, .01) for x in (-.42, -.14, .14, .42)]; box((1.24, .14, .1), (0, -.14, -.38), iv, .01); box((1.4, .14, .08), (0, -.14, -.48), iv, .01); group(before, (2.55, 2.75, 2.0), .95)
    world('#8b908c', .6); rig((0, 3, 2), 900, 420, 200, 7.5, (1, .98, .94), soft=6); camera((0, -9, 2), (0, 3, 2), 55); shoot('card-marmo', W, H)
def notte():
    opaque(); backdrop('#0d1c19', '#3f655b', 30, (110, 22), 9); ground('#232c29', .5); d, t = mat('#59625f', .2, .55), mat('#8d8672', 0, .6); dome((0, 12, 1.6), 2.0, d, t); box((9, 3, 1.7), (0, 12, .85), noise('#7d735f', '#655c4c', 3, .8), .03)
    for k in range(9): window(-3.8 + k * .95, 10.4, .95, .38, .7, k % 3 != 1, t, 1.5, pediment=False)
    for k in range(26):
        x = -15 + k * 1.2; h = .9 + (k * 37 % 11) * .16; 
        if abs(x) > 4.2: box((1.15, 1.6, h), (x, 11 + (k % 3), h / 2), mat('#4a5751', 0, .9), .02); [box((.13, .04, .18), (x - .32 + q * .32, 10.17 + (k % 3), h * .55), glow('#f3b85c', 1.4) if (k + q) % 2 else mat('#26312d', 0, .5), 0) for q in range(3)]
    dome((-9.4, 14, 1.8), .9, d, t); dome((8.8, 14, 1.5), 1.1, d, t); [pine(x, 9.4, h, mat('#2c4a3c', 0, .9), mat('#4a3a2c', 0, .9)) for x, h in ((-5.6, 2.3), (5.4, 2.6), (6.7, 2.1))]
    world('#4a5a54', .55); light((0, 6, .3), 420, 6, (1, .82, .56), (0, 12, 3), 'facciata'); rig((0, 12, 3), 1100, 420, 700, 11, (.86, .95, .9), (.86, .95, .9)); camera((0, -9, 2.6), (0, 12, 2.6), 35, shift=.075); shoot('card-notte-repubblica', W, H)
# ---------- the rooms, 400 x 340: the middle stays quiet, a person stands there; the floor meets the wall at four fifths of the height ----------
def room(wall, floor_a, floor_b, trim, w=9.4, y=3.2, h=6.2):
    opaque(); box((w + 4, .3, h), (0, y + .15, h / 2), wall, 0); box((w + 4, .36, .34), (0, y, .17), trim, .02); box((w + 4, .4, .16), (0, y, h - .7), trim, .02); box((w + 4, .3, .06), (0, y - .02, 1.75), trim, .01)
    for i in range(-7, 8):
        for j in range(-4, 5): box((.99, .99, .1), (i, j - .3, -.05), (floor_a, floor_b)[(i + j) % 2], .006)
def view(name): camera((0, -8.2, 2.25), (0, 3.2, 2.5), 48); shoot(name, 960, 816)
def shelf(x, y, w, h, wood):
    box((w, .5, h), (x, y, h / 2), wood, .02); cols = ('#6d2a26', '#2b4a3a', '#8a7440', '#3a4246', '#a89a78', '#4c3a30')
    for k in range(4):
        z = .5 + k * (h - .7) / 4; box((w - .16, .06, (h - .9) / 4), (x, y - .24, z + (h - .9) / 8), mat('#17140f', 0, .9), 0); px = x - w / 2 + .14
        while px < x + w / 2 - .16:
            t = .06 + ((int(px * 137) * 7 + k * 3) % 5) * .014; bh = (h - .9) / 4 * (.62 + ((int(px * 91) + k) % 4) * .09); box((t, .2, bh), (px + t / 2, y - .3, z + bh / 2), mat(cols[(int(px * 53) + k * 2) % 6], 0, .6), .004); px += t + .006
def plant(x, y, s=1.0):
    cone(.2 * s, .28 * s, .5 * s, (x, y, .25 * s), mat('#8d8676', 0, .6), v=32); g = mat('#2f6a47', 0, .6)
    for k in range(22):   # leaves that start from the earth of the pot and bend outwards
        a = k * 2.4; l, bend, wide = (1.0 + (k * 7 % 5) * .13) * s, .28 + (k * 5 % 7) * .11, .085 * s; v = []
        for j in range(9): t = j / 8; out, up, w = l * bend * t ** 1.6, l * (t - .38 * bend * t * t), wide * math.sin(math.pi * min(.97, t * .9 + .08)) ** .8; c = (x + math.cos(a) * out, y + math.sin(a) * out * .7, .48 * s + up); v += [(c[0] - math.sin(a) * w, c[1] + math.cos(a) * w, c[2]), (c[0], c[1], c[2] - w * .35), (c[0] + math.sin(a) * w, c[1] - math.cos(a) * w, c[2])]
        mesh(v, [f for j in range(8) for f in ([3 * j, 3 * j + 1, 3 * j + 4, 3 * j + 3], [3 * j + 1, 3 * j + 2, 3 * j + 5, 3 * j + 4])], mat(('#2f6a47', '#3a7853', '#28593c')[k % 3], 0, .55), 0, True)
    cyl(.25 * s, .02, (x, y, .49 * s), mat('#3b2f26', 0, .95), 0, v=32)
def light_room(warm=(1, .93, .82), k=1.0): world('#7c817a', .55); rig((0, 2, 1.7), 640 * k, 330 * k, 190 * k, 6.8, warm)
def studio_():
    wd, g = noise('#6f4a32', '#54351f', 8, .4, 0, (1, 1, 5)), gold(.3); room(mat('#7d8a7c', 0, .85), noise('#8a6644', '#6d4d31', 7, .3, 0, (6, 1, 1)), noise('#7f5c3d', '#63462c', 7, .3, 0, (6, 1, 1)), mat('#e2dcc8', 0, .5))
    shelf(3.35, 2.75, 1.9, 4.3, wd); box((1.5, .1, 2.9), (-2.9, 3.05, 2.9), glow('#dfe8dc', 1.1), 0); [box((.09, .16, 3.0), (-2.9 + dx, 2.98, 2.9), mat('#e8e2d0', 0, .5), .01) for dx in (-.78, 0, .78)]; [box((1.64, .16, .09), (-2.9, 2.98, z), mat('#e8e2d0', 0, .5), .01) for z in (1.42, 2.9, 4.38)]
    for s in (-1, 1): box((.42, .16, 3.5), (-2.9 + s * 1.05, 2.86, 2.75), noise('#2f5a45', '#23462f', 12, .9, 0, (7, 1, .2)), .05)
    box((1.05, .08, .8), (0, 3.02, 3.35), g, .02); box((.93, .1, .68), (0, 3.0, 3.35), mat('#39584a', 0, .7), 0); poly([(-.46, -.3), (-.2, .02), (.02, -.14), (.22, .06), (.46, -.3)], .03, (0, 2.93, 3.35), mat('#6d8a5c', 0, .7), .004, (math.radians(90), 0, 0))
    box((2.0, .95, .1), (-2.75, 1.35, 1.02), wd, .02); [box((.5, .85, .95), (-2.75 + s * .7, 1.35, .5), wd, .02) for s in (-1, 1)]; box((.5, .34, .03), (-2.9, 1.2, 1.09), mat(IVORY, 0, .7), .003); cyl(.13, .04, (-3.4, 1.4, 1.09), g, .01); cyl(.018, .42, (-3.4, 1.4, 1.3), g, 0, v=12); o = ball(.17, (-3.4, 1.32, 1.52), mat('#1f6a4a', .1, .2, .6)); o.scale = (1.4, .8, .6)
    plant(2.05, 2.5, 1.15); box((4.4, 3.0, .025), (0, .3, .012), mat('#5b2624', 0, .95), .005); box((4.1, 2.7, .03), (0, .3, .013), mat('#2f4a3c', 0, .95), .005); light_room(); view('room-studio')
def consiglio():
    wd, g = noise('#5b3a28', '#40271a', 8, .35, 0, (1, 1, 5)), gold(.28); room(noise('#2f4c3e', '#263f33', 16, .8, 0, (1, 1, 1)), noise('#5d5148', '#4a4038', 4, .22), noise('#8b8172', '#776d5f', 4, .22), wd)
    [box((.34, .2, 5.4), (x, 3.0, 2.7), wd, .02) for x in (-4.4, -2.3, 2.3, 4.4)]; [box((1.9 if x else 4.1, .1, 1.35), (x, 3.04, 1.02), wd, .02) for x in (-3.35, 0, 3.35)]; [box((1.12, .05, .95), (x, 2.98, 1.02), noise('#6b4632', '#543322', 8, .35, 0, (1, 1, 5)), .03) for x in (-1.36, 0, 1.36)]
    poly([(-.62, .55), (.62, .55), (.62, -.2), (0, -.78), (-.62, -.2)], .1, (0, 2.95, 4.0), g, .03, (math.radians(90), 0, 0)); poly([(-.52, .46), (.52, .46), (.52, -.16), (0, -.65), (-.52, -.16)], .1, (0, 2.9, 4.0), mat(GREEN_D, .1, .4, .5), .02, (math.radians(90), 0, 0)); poly(star(.3, .42), .05, (0, 2.82, 4.0), g, .01, (math.radians(90), 0, 0))
    [standard((s * 1.42, 2.5, 0), 3.7, s) for s in (-1, 1)]
    for s in (-1, 1):
        box((2.9, 1.0, .12), (s * 3.2, .5, 1.02), wd, .03); box((2.7, .8, .95), (s * 3.2, .55, .5), noise('#4a2f20', '#362115', 8, .4, 0, (1, 1, 5)), .02); box((2.92, .03, .05), (s * 3.2, -.01, 1.02), g, .005)
        for k in range(3): x = s * (2.3 + k * .85); box((.34, .26, .015), (x, .35, 1.09), mat(IVORY, 0, .7), .002); cyl(.012, .3, (x + .26 * s, .6, 1.22), mat('#1c1f1e', .5, .3), 0, (.3, 0, 0), 10); ball(.03, (x + .26 * s, .55, 1.37), mat('#1c1f1e', .3, .4)); box((.55, .5, .1), (x, 1.55, .62), mat('#7a2a28', 0, .8), .04); box((.55, .1, .85), (x, 1.82, 1.1), mat('#7a2a28', 0, .8), .05)
    cyl(.02, 1.2, (0, 1.2, 5.6), g, 0, v=10); [ball(.13, (math.cos(a) * .62, 1.2 + math.sin(a) * .62, 4.95), glow('#ffe9bd', 1.7)) for a in [k * math.pi / 4 for k in range(8)]]; ring(.62, .03, (0, 1.2, 4.82), g); light_room((1, .9, .74), .95); view('room-sala-consiglio')
def istituzioni():
    iv, g = noise('#e2dac4', '#cabf9f', 2.4, .35), gold(.28); room(noise('#a8a08c', '#958c77', 3, .7), veins('#d9d4c4', '#a49c86', .9, .12), veins('#4f5f55', '#33413a', .9, .12), iv)
    [column((x, 2.7, 0), 5.2, .27, iv, g) for x in (-4.0, -2.45, 2.45, 4.0)]; poly(arch(1.65, 3.95), .1, (0, 3.03, .02), plaster('#4a6a5b', '#3f5d50', .85), 0, (math.radians(90), 0, 0));   # one niche, one piece
    [ball(.055, (math.cos(math.pi * i / 40) * 1.7, 2.96, 3.95 + math.sin(math.pi * i / 40) * 1.7), g) for i in range(41)]; [box((.1, .12, 3.95), (s * 1.7, 2.96, 1.98), g, .01) for s in (-1, 1)]
    poly(star(.42, .42), .08, (0, 2.9, 4.35), g, .02, (math.radians(90), 0, 0)); [standard((s * 1.2, 2.45, 0), 3.35, s, w=.5) for s in (-1, 1)]
    for s in (-1, 1): box((.62, .62, 1.15), (s * 3.2, 1.7, .58), iv, .03); urn((s * 3.2, 1.7, 1.15), iv, g)
    box((1.7, 7, .02), (0, -.2, .012), mat('#8d2f2c', 0, .95), .003); [box((.07, 7, .026), (s * .76, -.2, .012), g, 0) for s in (-1, 1)]; light_room((1, .95, .86), 1.05); view('room-sala-istituzioni')
# ---------- entrances and victories, 640 x 360: the still part and, apart, what moves ----------
DOOR_W, DOOR_H = 1.5, 3.1   # half the width of the door of the chamber, and the height where its round top begins: the leaves are drawn on the same measures
def porta(lit=True, silver=False):
    """one leaf of the door, flat: the game turns the two of them. In the chamber it is half of an arch, as the opening it closes; the silver one is straight"""
    w = noise('#5a6266', '#454c50', 7, .35, .8, (1, 1, .2)) if silver else noise('#6f4730', '#573522', 7, .42, 0, (7, 1, .8)); g = mat('#d9dcda', .95, .22) if silver else gold(.3); r = (math.radians(90), 0, 0)
    if not silver:
        W1, H1 = DOOR_W, DOOR_H   # x = 0 at the hinge, W1 where the two leaves meet; the round top rises towards the middle
        outline = [(0, 0), (W1, 0), *((W1 - W1 * math.cos(t), H1 + W1 * math.sin(t)) for t in [math.pi / 2 * (1 - k / 24) for k in range(25)])]
        def band(z0, z1, y, m, d): box((W1 - 2 * d, .05, z1 - z0), (W1 / 2, y, (z0 + z1) / 2), m, .025)
        poly(outline, .16, (0, 0, 0), w, .012, r)
        for z0, z1 in ((.22, 1.28), (1.5, 2.86)): band(z0, z1, -.09, g, .16); band(z0 + .045, z1 - .045, -.105, w, .2); ring(.21, .018, (W1 / 2, -.15, (z0 + z1) / 2), g, r); poly(star(.145, .42), .035, (W1 / 2, -.16, (z0 + z1) / 2), g, .01, r)
        up = lambda d: [(W1 - (W1 - d) * math.cos(t), H1 + (W1 - d) * math.sin(t)) for t in [math.pi / 2 * k / 24 for k in range(25)] if (W1 - d) * math.cos(t) >= d * .9]
        poly([(W1 - .16, 3.08), *reversed(up(.16)), (.16, 3.08)], .05, (0, -.09, 0), g, .008, r); poly([(W1 - .205, 3.125), *reversed(up(.205)), (.205, 3.125)], .05, (0, -.11, 0), w, .008, r)
        box((W1 - .04, .05, .05), (W1 / 2, -.09, 1.39), g, .01); box((W1 - .04, .05, .05), (W1 / 2, -.09, 2.97), g, .01); box((.05, .05, H1 + W1 - .1), (W1 - .03, -.09, (H1 + W1) / 2), g, .01); [box((.09, .1, .3), (.05, -.08, z), g, .015) for z in (.6, 2.1, 3.0)]
        ball(.07, (W1 - .13, -.16, 1.44), g); ring(.1, .017, (W1 - .13, -.18, 1.33), g, r); studio((W1 / 2, 0, 2.2)); light((-3, -7, 3), 180, 5, (1, .96, .88), (W1 / 2, 0, 2.3), 'fronte'); camera((W1 / 2, -10, 2.3), (W1 / 2, 0, 2.3), 50, 4.6); return
    box((1.5, .16, 3.6), (0, 0, 1.8), w, .02)
    for z, h in ((.75, 1.05), (1.95, .95), (3.0, .8)): box((1.1, .06, h), (0, -.09, z), g, .02); box((1.02, .1, h - .08), (0, -.1, z), w, .03); ring(.2, .02, (0, -.16, z), g, r); poly(star(.14, .42), .04, (0, -.17, z), g, .01, r)
    for z in (.2, 1.42, 2.52): box((1.44, .05, .05), (0, -.09, z), g, .01)
    ball(.075, (.6, -.16, 1.7), g); ring(.1, .018, (.6, -.18, 1.58), g, r); studio((0, 0, 1.8)); camera((0, -10, 1.8), (0, 0, 1.8), 50, 3.62)
def anta(): porta(); shoot('intro-aula-anta', 326, 1000)
def anta_argento(): porta(silver=True); shoot('intro-argento-anta', 300, 720)
def ingresso_aula():
    opaque(); wall = plaster('#6d8074', '#5f7267', .85); g = gold(.28); iv = noise('#e2d8bf', '#cfc3a2', 2.4, .5); w, h = DOOR_W, DOOR_H; r = (math.radians(90), 0, 0)
    benches((0, 5, 0), 6, 1.5, .55, .24, people=6); box((20, 20, .1), (0, 8, -.06), mat('#7a2a28', 0, .9), 0); box((16, .3, 9), (0, 12, 4), noise('#7d5c45', '#69492f', 5, .6, 0, (1, 1, .3)), 0); box((2.5, .06, 1.3), (0, 11.7, 3.9), mat(GREEN_D, 0, .7), .02); box((2.62, .05, 1.42), (0, 11.74, 3.9), g, .02); poly(star(.38, .42), .06, (0, 11.64, 3.9), g, .02, r)
    poly(pierced(9, 8, [(0, w, h)]), .7, (0, 1.75, 0), wall, 0, r)   # the wall, with its door
    frame = lambda a_, b_, y, d, m: poly(gate(a_, b_, h), d, (0, y, 0), m, .012, r); frame(w, w + .34, 1.38, .12, iv); frame(w + .1, w + .15, 1.3, .05, g); frame(w + .27, w + .31, 1.3, .05, g); box((.5, .2, .56), (0, 1.3, h + w + .2), iv, .04)
    for s in (-1, 1):
        box((.56, .2, .4), (s * (w + .17), 1.34, .2), iv, .02); box((3.4, .1, .32), (s * (w + 2.1), 1.38, .16), iv, .02); box((3.4, .08, .07), (s * (w + 2.1), 1.38, 1.55), iv, .01); poly([(-1.1, -.42), (1.1, -.42), (1.1, .42), (-1.1, .42)], .04, (s * (w + 1.75), 1.38, .92), wall, .03, r)
        poly([(-.62, -.95), (.62, -.95), (.62, .95), (-.62, .95)], .05, (s * (w + 1.3), 1.37, 2.95), g, .02, r); poly([(-.54, -.87), (.54, -.87), (.54, .87), (-.54, .87)], .05, (s * (w + 1.3), 1.35, 2.95), plaster('#486557', '#3f5a4d', .85), .01, r); poly(star(.24, .42), .05, (s * (w + 1.3), 1.31, 2.95), g, .015, r)
    box((2.5, 12, .02), (0, -1, .01), mat('#8f2f2c', 0, .9), 0); [box((.09, 12, .03), (s * 1.14, -1, .012), g, 0) for s in (-1, 1)]; [person((s * (w + .95), .35, 0), '#22302a', s=1.12, turn=s * -14, tie=GOLD) for s in (-1, 1)]
    world('#858a7e', .55); light((0, 6, 7.5), 1000, 5, (1, .93, .8), (0, 6, 1), 'aula'); rig((0, 1.4, 2.2), 760, 380, 160, 7.5); camera((0, -9.4, 2.3), (0, 2, 2.3), 44); shoot('intro-aula', 1120, 630)
def cortile(room_=False):
    """the state gate where the guard of honour stands: the guards are a layer of their own (picchetto-guardia), placed by the game"""
    opaque(); backdrop('#2f4c47', '#b9b796', 26, (90, 22), 9); paving('#8b8474', '#7a7466', 14, 9, .5); w, h = 1.35, 2.5; r = (math.radians(90), 0, 0); iv, g = noise('#e6dcc2', '#d2c6a5', 2.4, .55), gold(.3); wall = plaster('#c4aa80', '#b59b72', .85)
    poly(pierced(9, 5.6, [(-4.3, .82, 2.1), (0, w, h), (4.3, .82, 2.1)]), .8, (0, 5.4, 0), wall, 0, r)
    frame = lambda x, a_, b_, z0, y, d, m: poly(gate(a_, b_, z0, x), d, (0, y, 0), m, .012, r); frame(0, w, w + .3, h, 4.95, .12, iv); [frame(x, .82, 1.02, 2.1, 4.95, .1, iv) for x in (-4.3, 4.3)]; box((.44, .2, .5), (0, 4.9, h + w + .16), iv, .04)
    for x in (-2.35, 2.35, -6.2, 6.2): column((x, 4.75, 0), 4.7, .24, iv, iv)
    box((16, 1.2, .3), (0, 5.2, 4.9), iv, .03); box((16.2, 1.4, .1), (0, 5.2, 5.1), iv, .02); [cyl(.06, .5, (-7.4 + k * .4, 4.8, 5.42), iv, 0, v=12) for k in range(38)]; box((16, .3, .1), (0, 4.8, 5.7), iv, .02)
    [box((6.2, .2, 6), (x, 7.6, 3), plaster('#d9d2bb', '#cbc3aa', .85), 0) for x in (-4.6, 4.6)]; box((16, .2, 3), (0, 9.4, 1.5), plaster('#5d8068', '#4f7059', .9), 0); [cypress(x, 8.8, 2.9, mat('#335a44', 0, .9)) for x in (-1.0, 1.0)]; light((0, 7, 4.4), 420, 3, (1, .88, .64), (0, 7.4, 1), 'passaggio')
    box((2.1, 14, .02), (0, .2, .01), mat('#8f2f2c', 0, .9), 0); [box((.09, 14, .03), (s * .94, .2, .012), g, 0) for s in (-1, 1)]; [light((x, 6.6, 3.6), 260, 2.4, (1, .95, .84), (x, 7.6, 1.6), 'portico') for x in (-4.3, 4.3)]
    world('#8d968c', .6); rig((0, 4.6, 2.2), 1250, 520, 260, 8.5, (1, .88, .7)); 
    if room_: flag((0, 5.4, 6.7), 1.15, .7, pole=1.6); camera((0, -9.4, 2.3), (0, 4, 2.3), 48, shift=.13); shoot('room-cortile-onore', 960, 816)
    else: camera((0, -9.4, 2.3), (0, 4, 2.3), 42, shift=.02); shoot('intro-picchetto', 1120, 630)
def guardia(): guard(turn=-12); studio((0, 0, 1.1)); camera((0, -9, 1.3), (0, 0, 1.1), 105, 2.42); shoot('picchetto-guardia', 420, 960)
def cupola(): dome((0, 0, 0), 1.5, gold(.3), noise('#ece2c8', '#cdbf9c', 3, .4)); box((4.6, 4.2, .16), (0, 0, -.1), noise('#ece2c8', '#cdbf9c', 3, .4), .02); box((5.2, 4.6, .16), (0, 0, -.26), gold(.35), .02); flag((0, 0, 3.7), 1.1, .66, pole=.7); studio((0, 0, 1.4)); camera((0, -11, 1.9), (.1, 0, 1.95), 66); shoot('win-legislatura-cupola', 640, 640)
def alloro(silver, name):
    g = mat('#d3d8d8', .95, .22) if silver else gold(.24); l = mat('#aab0b0', .9, .34) if silver else gold(.36); r = (math.radians(90), 0, 0)
    for s in (-1, 1):
        for k in range(13):
            a = math.radians(-78 + k * 12.5); c = Vector((s * math.cos(a) * 1.5, 0, 1.75 + math.sin(a) * 1.5))
            for q, off in ((1, 34), (-1, -34), (0, 0)):
                if q == 0 and k < 12: continue
                e = ball(.3, (c.x + s * q * .17 * math.cos(a), -.04 * q, c.z + q * .17 * math.sin(a)), (g, l)[(k + q) % 2]); e.scale = (.3, .14, 1); e.rotation_euler = (0, s * (-(a) + math.radians(off)), 0)
        ring(1.5, .035, (0, 0, 1.75), l, r) if s > 0 else None
    poly(star(.86, .44), .2, (0, -.05, 1.75), g, .07, r); box((1.9, .3, .5), (0, -.1, .12), g, .06); box((1.72, .1, .34), (0, -.24, .12), mat('#39403f' if silver else GREEN_D, .3, .35, .5), .03); poly(star(.14, .42), .05, (0, -.31, .12), g, .01, r)
    studio((0, 0, 1.7)); camera((0, -11, 2.0), (0, 0, 1.72), 74); shoot(name, 640, 640)
run({'card-palazzo': palazzo_, 'card-quirinale': colle, 'card-servizio-pubblico': tempio, 'card-sala-istituzioni': aula_, 'card-tricolore': drappo, 'card-marmo': marmo, 'card-notte-repubblica': notte, 'room-studio': studio_, 'room-sala-consiglio': consiglio, 'room-sala-istituzioni': istituzioni, 'intro-aula': ingresso_aula, 'intro-aula-anta': anta, 'intro-picchetto': cortile, 'room-cortile-onore': lambda: cortile(True), 'picchetto-guardia': guardia, 'intro-argento-anta': anta_argento, 'win-legislatura-cupola': cupola, 'win-argento-alloro': lambda: alloro(True, 'win-argento-alloro')})
