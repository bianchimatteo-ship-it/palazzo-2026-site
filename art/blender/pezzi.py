# Politicando 2026: the larger pieces the scenes of this folder are made of — a palace, a flag in the wind, a person, the benches of the chamber. Not a program: the other files import it.
import math, bpy
from comune import *
from mathutils import Vector
WIN = lambda lit, power=1.0: glow('#f3b85c', power) if lit else mat('#33403b', 0, .32)   # lit: a lamp in the room, not a hole of white; dark: glass, never black

def flag(at, w=1.0, h=.62, colors=(GREEN, IVORY, RED), amp=.07, lean=0.0, pole=1.6, n=60, foot=None):
    x, y, z = at
    if foot is not None: pole = z + h + .08 - foot; cyl(.2, .1, (x, y, foot + .05), mat('#8d8676', 0, .7), .02, v=40)   # outdoors the staff goes down to its foot
    if pole: cyl(.022, pole, (x, y, z - pole / 2 + h + .08), gold(.3), .004, v=16); ball(.05, (x, y, z + h + .12), gold(.25))
    for k, c in enumerate(colors):
        v, f = [], []; m = n // 3
        for i in range(m + 1):
            t = (k + i / m) / 3; dx = t * w; off = math.sin(t * 7.2) * amp * t * 1.6
            v += [(x + dx, y + off, z + lean * t + math.sin(t * 5) * amp * .3), (x + dx, y + off, z + h + lean * t + math.sin(t * 5) * amp * .3)]
        for i in range(m): f.append([2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1])
        mm = mat(c, 0, .7); mesh(v, f, mm, 0, True)

def standard(at, h=3.1, side=1, colors=(GREEN, IVORY, RED), drop=1.55, w=.62, eu=False):
    """a flag indoors: the staff stands on its foot, the cloth hangs in folds from the top (there is no wind in a room)"""
    x, y, z = at; g = gold(.28); cyl(.26, .07, (x, y, z + .035), g, .02, v=48); cone(.17, .06, .16, (x, y, z + .14), g, v=32); cyl(.026, h, (x, y, z + h / 2), g, .004, v=20); ball(.055, (x, y, z + h + .05), g); cone(.045, .004, .2, (x, y, z + h + .17), g, v=20)
    n, r, top = 54, 26, z + h - .06
    def point(u, t):   # u from the staff to the free edge, t from the top to the bottom: gathered above, open below
        o = w * (.34 + .66 * min(1, t * 1.25) ** .7); f = math.sin(u * math.pi * 6.5 + .5) * (.035 + .055 * t); return (x + side * (.02 + u * o + math.sin(u * 13) * .02 * t), y - .05 - f - u * .05, top - u * .34 * (1 - t * .55) - t * drop)
    for k, c in enumerate(colors):
        m = n // len(colors); v = [point((k + i / m) / len(colors), j / r) for j in range(r + 1) for i in range(m + 1)]; mm = mat(c, 0, .72); mm.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .25
        mesh(v, [[j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i] for j in range(r) for i in range(m)], mm, 0, True)

def person(at, coat='#2b2d2a', skin='#d8a884', hair='#2a1c14', s=1.0, turn=0.0, tie=None, arm=None, helmet=None, trousers='#1c1e1d'):
    """a standing figure, about 1.75 high: the same simple proportions as the figures of the game. `arm`: degrees of the right arm from hanging (0) to up (180)"""
    before = set(bpy.data.objects); c, k = mat(coat, 0, .7), mat(skin, 0, .55)
    for x in (-.1, .1): cyl(.082, .82, (x, 0, .42), mat(trousers, 0, .75), .02, v=20); o = ball(.1, (x, -.05, .05), mat('#14120f', .1, .35)); o.scale = (.85, 1.5, .55)
    o = cone(.2, .245, .62, (0, 0, 1.1), c, v=32, bevel=.05); o.scale = (1, .66, 1); o = ball(.245, (0, 0, 1.38), c); o.scale = (1, .66, .5)
    for x in (-1, 1):
        a = math.radians(arm) if arm and x > 0 else math.radians(9); d = Vector((x * math.sin(a), -.12 if not arm else -.3, -math.cos(a))).normalized(); p = Vector((x * .25, 0, 1.38)); q = d.to_track_quat('Z', 'Y').to_euler()
        cyl(.066, .6, p + d * .28, c, .03, q, v=20); ball(.068, p + d * .62, k)
    if tie: poly([(-.09, .3), (.09, .3), (0, -.06)], .02, (0, -.166, 1.12), mat(IVORY, 0, .6), .002, (math.radians(90), 0, 0)); poly([(-.028, .27), (.028, .27), (.035, 0), (0, -.06), (-.035, 0)], .02, (0, -.18, 1.14), mat(tie, 0, .5), .002, (math.radians(90), 0, 0))
    cyl(.06, .14, (0, 0, 1.5), k, .01, v=20); o = ball(.142, (0, 0, 1.68), k); o.scale = (.9, .95, 1.12)
    if helmet: o = ball(.17, (0, .005, 1.735), mat(helmet, .3, .35)); o.scale = (1, 1.06, .82)
    elif hair: o = ball(.152, (0, .028, 1.722), mat(hair, 0, .8)); o.scale = (.95, .95, .98)
    for x in (-.05, .05): ball(.017, (x, -.131, 1.695), mat('#1b1512', 0, .3)); box((.045, .012, .01), (x, -.137, 1.735), mat(hair or '#2a1c14', 0, .8), .002)
    ball(.022, (0, -.142, 1.665), k); box((.05, .01, .009), (0, -.133, 1.615), mat('#8f4a3c', 0, .6), .002)
    return group(before, at, s, turn)
def group(before, at, s=1.0, turn=0.0):
    e = bpy.data.objects.new('gruppo', None); bpy.context.collection.objects.link(e)
    for o in set(bpy.data.objects) - before - {e}:
        if o.parent is None: o.parent = e
    e.location = at; e.scale = (s, s, s); e.rotation_euler = (0, 0, math.radians(turn)); return e

def column(at, h, r, m, trim, v=40):
    x, y, z = at; cone(r, r * .84, h, (x, y, z + h / 2), m, v=v)
    box((r * 2.6, r * 2.6, h * .035), (x, y, z + h * .017), trim, .01); box((r * 2.5, r * 2.5, h * .035), (x, y, z + h - .01), trim, .01); ring(r * .98, r * .13, (x, y, z + h * .055), trim)
def window(x, y, z, w, h, lit, trim, power=1.0, arch=False, pediment=True):
    box((w, .05, h), (x, y - .01, z), WIN(lit, power), 0); box((w * .06, .07, h), (x, y - .02, z), trim, 0); box((w, .07, w * .06), (x, y - .02, z + h * .12), trim, 0)
    for s in (-1, 1): box((w * .16, .1, h * 1.04), (x + s * w * .57, y - .02, z), trim, .006)
    box((w * 1.5, .16, h * .07), (x, y - .04, z - h * .55), trim, .008); box((w * 1.42, .14, h * .07), (x, y - .04, z + h * .55), trim, .008)
    if pediment: poly([(-w * .72, 0), (w * .72, 0), (0, w * .34)], .1, (x, y - .05, z + h * .59), trim, .006, (math.radians(90), 0, 0))
def palace(at, w=8.0, bays=9, floors=2, wall='#b99a72', trim='#dccaa4', lit=lambda f, b: (f * 5 + b * 3) % 4 != 0, fh=1.35, portal=True, tower=True, tri=True, power=1.0, wallmat=None, deep=None):
    """the front of a Roman palace, seen from -Y: rows of windows, cornices, the arched door, the small tower with the clock and the flag"""
    x0, y, z0 = at; m, t = wallmat or plaster(wall, deep or '#%02x%02x%02x' % tuple(round(int(wall[i:i + 2], 16) * .88) for i in (1, 3, 5))), mat(trim, 0, .6); h = floors * fh + .35
    box((w, 1.6, h), (x0, y + .8, z0 + h / 2), m, .02); box((w + .2, 1.9, .16), (x0, y + .75, z0 + h), t, .02); box((w + .4, 2.0, .09), (x0, y + .75, z0 + h + .12), t, .02); box((w + .1, 1.7, .22), (x0, y + .78, z0 + .11), t, .02)
    for f in range(1, floors): box((w + .06, 1.7, .08), (x0, y + .79, z0 + f * fh + .22), t, .01)
    step = w / bays
    for f in range(floors):
        for b in range(bays):
            if portal and f == 0 and abs(b - (bays - 1) / 2) < 1: continue
            window(x0 - w / 2 + step * (b + .5), y, z0 + f * fh + .92, step * .42, fh * .52, lit(f, b), t, power, pediment=f % 2 == 1)
    if portal:
        box((step * 1.5, .3, fh * 1.02), (x0, y - .06, z0 + fh * .5), t, .02); poly(arch(step * .43, fh * .62), .34, (x0, y - .07, z0 + .01), glow('#f3b85c', power * .9), 0, (math.radians(90), 0, 0))
        for s in (-1, 1): column((x0 + s * step * .66, y - .3, z0), fh * .98, step * .1, t, t, 24)
        box((step * 1.9, .62, .1), (x0, y - .26, z0 + fh * 1.03), t, .012)
        for k in range(9): cyl(.022, .17, (x0 - step * .84 + k * step * .21, y - .5, z0 + fh * 1.03 + .13), t, 0, v=10)
        box((step * 1.84, .06, .04), (x0, y - .5, z0 + fh * 1.03 + .23), t, .006)
    if tower:
        box((1.15, .9, .95), (x0, y + .7, z0 + h + .6), m, .02); box((1.35, 1.1, .1), (x0, y + .7, z0 + h + 1.1), t, .015); cyl(.27, .08, (x0, y + .24, z0 + h + .66), t, .01, (math.radians(90), 0, 0)); cyl(.225, .1, (x0, y + .23, z0 + h + .66), glow('#f4ead0', .8), 0, (math.radians(90), 0, 0))
        for a, l in ((0.5, .15), (2.4, .19)): box((.022, .03, l), (x0 + math.sin(a) * l / 2, y + .17, z0 + h + .66 + math.cos(a) * l / 2), mat('#1d1a14', 0, .5), 0, (0, a, 0))
        if tri: flag((x0, y + .7, z0 + h + 1.75), 1.0, .6, pole=1.1)
    return h
def benches(at=(0, 0, 0), rows=5, r0=1.5, dr=.62, dz=.2, wood='#6b3a2a', cloth='#8f2f2c', half=78, people=0):
    """the half circle of the chamber, open towards -Y"""
    x0, y0, z0 = at; w, c, g = noise(wood, '#4a2519', 9, .35, 0, (1, 1, 6)), mat(cloth, 0, .8), gold(.32); n = 40
    def arc(r1, r2, z1, z2, m):
        v, f = [], []
        for i in range(n + 1):
            a = math.radians(90 - half + 2 * half * i / n); u, q = math.cos(a), math.sin(a); v += [(x0 + r1 * u, y0 + r1 * q, z1), (x0 + r2 * u, y0 + r2 * q, z1), (x0 + r2 * u, y0 + r2 * q, z2), (x0 + r1 * u, y0 + r1 * q, z2)]
        for i in range(n): b = 4 * i; f += [[b + 0, b + 4, b + 7, b + 3], [b + 3, b + 7, b + 6, b + 2], [b + 2, b + 6, b + 5, b + 1]]
        f += [[0, 3, 2, 1], [4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3]]; return mesh(v, f, m)
    for k in range(rows):
        r, z = r0 + k * dr, z0 + k * dz
        arc(r, r + dr, z0 - .05, z + .02, w); arc(r + .02, r + .09, z, z + .34, w); arc(r - .01, r + .16, z + .34, z + .375, w); arc(r + .02, r + .03, z + .3, z + .325, g); arc(r + .3, r + .42, z, z + .4, c)
        if people:
            m = int((r + .3) * 5.4)
            for i in range(m):
                a = math.radians(90 - half + 6 + (2 * half - 12) * (i + .5) / m)
                if (i * 7 + k * 5) % 10 < people: q = (x0 + (r + .27) * math.cos(a), y0 + (r + .27) * math.sin(a), z + .38); o = ball(.1, q, mat(('#22272a', '#3a2320', '#28342d', '#4a4a45', '#1a1c22')[(i + k) % 5], 0, .8)); o.scale = (1.1, .8, 1.2); ball(.062, (q[0], q[1], q[2] + .17), mat(('#d8a884', '#c08a62', '#e6bf9c', '#8a5a3c')[(i * 3 + k) % 4], 0, .6))
def urn(at, m, trim, s=1.0):
    """a stone vase with two rings, for the pedestals of a hall"""
    x, y, z = at; cone(.2 * s, .09 * s, .14 * s, (x, y, z + .07 * s), m, v=32); o = ball(.3 * s, (x, y, z + .42 * s), m); o.scale = (1, 1, 1.05); cone(.17 * s, .27 * s, .22 * s, (x, y, z + .76 * s), m, v=32); ring(.27 * s, .025 * s, (x, y, z + .87 * s), trim); ring(.2 * s, .02 * s, (x, y, z + .68 * s), trim)

def guard(at=(0, 0, 0), turn=0.0, s=1.0, side=1):
    """a guard of honour at attention, the sabre held upright in front of the shoulder: helmet with crest and falling plume, cuirass, white gloves, high boots. `side`: the hand of the sabre"""
    before = set(bpy.data.objects); steel, g, cloth, white, skin = mat('#c9cdca', .92, .24), gold(.24), mat('#1d2b26', 0, .75), mat('#ece7da', 0, .6), mat('#d8a884', 0, .55); r = (math.radians(90), 0, 0)
    limb = lambda a, b, ra, rb, m: cone(ra, rb, (Vector(b) - Vector(a)).length, (Vector(a) + Vector(b)) / 2, m, (Vector(b) - Vector(a)).to_track_quat('Z', 'Y').to_euler(), 32)
    for x in (-.105, .105):
        limb((x, 0, .5), (x * 1.05, 0, .95), .088, .12, white); limb((x, 0, .1), (x, 0, .54), .072, .1, mat('#15171a', .1, .28)); cyl(.112, .05, (x, 0, .55), mat('#15171a', .1, .28), .015, v=32); o = ball(.095, (x, -.07, .06), mat('#15171a', .1, .28)); o.scale = (.82, 1.75, .62)
    o = cone(.2, .19, .2, (0, 0, .97), cloth, v=40); o.scale = (1, .7, 1); o = cyl(.2, .06, (0, 0, 1.03), g, .012, v=48); o.scale = (1, .74, 1)
    prof = [(.175, 1.05), (.2, 1.14), (.232, 1.26), (.246, 1.37), (.225, 1.46), (.15, 1.52)]; n = 48; v = [(q * math.cos(2 * math.pi * k / n), q * .72 * math.sin(2 * math.pi * k / n) - (.018 if math.sin(2 * math.pi * k / n) < 0 else 0), z) for q, z in prof for k in range(n)]   # the cuirass
    mesh(v, [[j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k] for j in range(len(prof) - 1) for k in range(n)], steel, 0, True); poly(star(.062, .42), .02, (0, -.202, 1.33), g, .005, r)
    for x in (-1, 1): o = ball(.1, (x * .235, 0, 1.45), g); o.scale = (1.05, .85, .42); [limb((x * (.185 + k * .02), -.055 + k * .022, 1.43), (x * (.2 + k * .022), -.06 + k * .022, 1.36), .008, .006, g) for k in range(6)]
    # the free arm along the side, the other bent: the hand holds the hilt in front
    limb((-side * .25, 0, 1.42), (-side * .3, .015, 1.15), .072, .062, cloth); limb((-side * .3, .015, 1.17), (-side * .29, -.03, .9), .06, .05, cloth); ball(.063, (-side * .3, .015, 1.16), cloth); cyl(.06, .1, (-side * .29, -.028, .91), white, .012, v=28); o = ball(.056, (-side * .288, -.035, .82), white); o.scale = (.72, .95, 1.2)
    limb((side * .25, 0, 1.42), (side * .31, .0, 1.17), .072, .062, cloth); ball(.063, (side * .31, 0, 1.16), cloth); limb((side * .31, 0, 1.16), (side * .25, -.26, 1.17), .06, .05, cloth); o = cyl(.06, .1, (side * .256, -.235, 1.17), white, .012, (math.radians(90), 0, 0), 28); o = ball(.058, (side * .248, -.31, 1.175), white)
    x, y = side * .248, -.315; cyl(.016, .17, (x, y, 1.17), g, .003, v=16); ring(.05, .01, (x + side * .03, y, 1.17), g, r); box((.12, .03, .022), (x, y, 1.265), g, .006); mesh([(x - .02, y, 1.27), (x + .02, y, 1.27), (x, y - .007, 1.27), (x, y + .007, 1.27), (x - .017, y, 2.02), (x + .017, y, 2.02), (x, y - .005, 2.02), (x, y + .005, 2.02), (x, y, 2.14)], [[0, 2, 6, 4], [2, 1, 5, 6], [1, 3, 7, 5], [3, 0, 4, 7], [4, 6, 8], [6, 5, 8], [5, 7, 8], [7, 4, 8]], mat('#dfe3e0', .95, .16))
    # the head
    cyl(.062, .12, (0, 0, 1.55), skin, .01, v=28); cyl(.072, .055, (0, 0, 1.525), g, .012, v=32); o = ball(.128, (0, 0, 1.69), skin); o.scale = (.86, .95, 1.14)
    for q in (-1, 1): o = ball(.0165, (q * .045, -.112, 1.7), mat('#221813', 0, .3)); box((.044, .012, .01), (q * .046, -.119, 1.733), mat('#3a261a', 0, .8), .003); o = ball(.026, (q * .108, 0, 1.685), skin); o.scale = (.5, .8, 1.2)
    o = ball(.02, (0, -.127, 1.665), skin); o.scale = (.8, 1, 1.3); box((.045, .01, .008), (0, -.116, 1.615), mat('#94503f', 0, .6), .003)
    o = ball(.146, (0, .008, 1.765), steel); o.scale = (.94, 1.05, .86); o = cyl(.15, .034, (0, .004, 1.752), g, .01, v=48); o.scale = (.95, 1.06, 1); o = ball(.1, (0, -.115, 1.752), steel); o.scale = (1, .8, .1); poly(star(.036, .42), .014, (0, -.158, 1.8), g, .004, r)
    for k in range(15): t = math.radians(-58 + k * 11); o = ball(.034, (0, -.012 + math.sin(t) * .15, 1.77 + math.cos(t) * .155), g); o.scale = (.42, 1, 1)   # the comb, and the plume that falls behind
    red = mat('#97271f', 0, .85)
    for k in range(9): t = k / 8; o = ball(.062 - .018 * t, (0, .12 + .075 * math.sin(t * 2.6), 1.9 - t * .44), red); o.scale = (.78, .9, 1.35)
    for q in (-1, 1): limb((q * .112, -.03, 1.745), (q * .068, -.085, 1.585), .009, .009, g)
    return group(before, at, s, turn)
