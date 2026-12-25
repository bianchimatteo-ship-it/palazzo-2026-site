# Politicando 2026: the pieces for the party made by the player (src/ui/party-stage.js). Nothing here has the colours of a party: they stay free and the game puts them.
#   partito-rilievi   the nine shapes of the logo (src/ui/party-logo.js LOGO_SHAPES) as enamel pins in neutral grey, three by three; scripts/build-asset.py keeps only their light and shadow, to lie over the colour chosen
#   partito-palco     the stage of the first assembly: two banners, a panel and a lectern in white cloth, coloured by the game; the audience from behind
#   Blender -b --factory-startup -P art/blender/partito.py -- <output folder> [name]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from pezzi import *
from mathutils import Vector
def cubic(p0, p1, p2, p3, n=14): return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3)) for t in [k / n for k in range(1, n + 1)]]
def arc(cx, cy, r, a, b, n=36): return [(cx + r * math.cos(math.radians(a + (b - a) * k / n)), cy + r * math.sin(math.radians(a + (b - a) * k / n))) for k in range(n + 1)]
# the same outlines as the paths of LOGO_SHAPES, in a box of 120
SHAPES = {
 'cerchio': arc(60, 60, 54, 0, 355, 71), 'scudo': [(60, 6), (106, 22), (106, 56)] + cubic((106, 56), (106, 86), (86, 104), (60, 114)) + cubic((60, 114), (34, 104), (14, 86), (14, 56)) + [(14, 22)],
 'quadrato': arc(94, 26, 18, -90, 0, 10) + arc(94, 94, 18, 0, 90, 10) + arc(26, 94, 18, 90, 180, 10) + arc(26, 26, 18, 180, 270, 10), 'esagono': [(60, 4), (108, 32), (108, 88), (60, 116), (12, 88), (12, 32)],
 'goccia': [(60, 5)] + cubic((60, 5), (85, 33), (103, 52), (103, 73)) + arc(60, 73, 43, 0, 180, 40)[1:] + cubic((17, 73), (17, 52), (35, 33), (60, 5))[:-1], 'rombo': [(60, 4), (112, 60), (60, 116), (8, 60)],
 'ottagono': [(38, 6), (82, 6), (114, 38), (114, 82), (82, 114), (38, 114), (6, 82), (6, 38)], 'arco': [(16, 112)] + arc(60, 56, 44, 180, 360, 40) + [(104, 112)], 'pentagono': [(60, 6), (112, 44), (92, 110), (28, 110), (8, 44)] }
def tube(points, r, z, m):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; s = c.splines.new('POLY'); s.points.add(len(points) - 1); s.use_cyclic_u = True
    for q, p in zip(s.points, points): q.co = (p[0], p[1], z, 1)
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def rilievi():
    face, rim = mat('#8c8c8c', 0, .28, .5), mat('#8c8c8c', .25, .3, .4)
    for k, (name, pts) in enumerate(SHAPES.items()):
        cx, cy = (k % 3 - 1) * 1.2, (1 - k // 3) * 1.2; at = [((x - 60) / 100 + cx, (60 - y) / 100 + cy) for x, y in pts]
        poly(at, .06, (0, 0, 0), face, 0); tube(at, .024, .035, rim); inner = [(cx + (x - cx) * .86, cy + (y - cy) * .86) for x, y in at]; tube(inner, .006, .031, rim)
    world('#8a8a8a', .55); light((-3.4, 3.6, 3.2), 230, 1.5, (1, 1, 1), (0, 0, 0)); light((3, -2, 4), 60, 4, (1, 1, 1), (0, 0, 0)); camera((0, 0, 9), (0, 0, 0), 60, ortho=3.6); bpy.context.scene.view_settings.view_transform = 'Standard'; shoot('partito-rilievi', 1080, 1080)
def where(name, points):
    from bpy_extras.object_utils import world_to_camera_view as w; s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = 1280, 640; bpy.context.view_layer.update(); print('DOVE', name, ' '.join(f'{v.x * 640:.1f},{(1 - v.y) * 320:.1f}' for v in (w(s, s.camera, Vector(p)) for p in points)), flush=True)
def palco():
    opaque(); wd = noise('#4d3628', '#38261c', 8, .4, 0, (1, 1, 5)); cloth = mat('#e6e5e0', 0, .8); g = gold(.3)
    box((22, .3, 9), (0, 4.15, 4), noise('#29352f', '#1f2924', 6, .85), 0); box((22, 6, .5), (0, 3, .25), wd, .02); box((22, .05, .06), (0, -.02, .5), g, .01); box((40, 12, .1), (0, -6, -.05), mat('#1b1f1d', 0, .8), 0)
    corners = lambda x, w, y, a, b: [(x - w / 2, y, b), (x + w / 2, y, b), (x + w / 2, y, a), (x - w / 2, y, a)]
    box((3.0, .1, 2.5), (0, 3.9, 3.25), wd, .02); box((2.84, .06, 2.34), (0, 3.83, 3.25), cloth, 0); quads = {'pannello': corners(0, 2.84, 3.8, 2.08, 4.42)}
    for s in (-1, 1):
        n = 40; w, a, b = 1.5, 1.05, 5.0; x0 = s * 3.1 - w / 2; v = [(x0 + w * i / n, 3.7 + .045 * math.sin(i / n * math.pi * 5), z) for z in (a, b) for i in range(n + 1)]; mesh(v, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], cloth, smooth=True); cyl(.045, w + .2, (s * 3.1, 3.7, 5.03), g, .01, (0, math.radians(90), 0), 24); quads['stendardo' + ('A' if s < 0 else 'B')] = corners(s * 3.1, w, 3.66, a, b)
        flag((s * 5.0, 3.4, 2.6), .8 * s, 1.0, pole=2.6, amp=.1)
    box((1.05, .5, 1.0), (0, 1.75, 1.0), wd, .04); box((1.2, .62, .08), (0, 1.72, 1.53), wd, .02); box((.86, .04, .72), (0, 1.48, 1.0), cloth, .01); quads['leggio'] = corners(0, .86, 1.45, .64, 1.36); [cyl(.012, .34, (s * .16, 1.8, 1.72), mat('#1c1f1e', .5, .3), 0, (.3, 0, 0), 10) for s in (-1, 1)]; [ball(.035, (s * .16, 1.75, 1.88), mat('#1c1f1e', .3, .4)) for s in (-1, 1)]
    hair = ('#2a1c14', '#4a3224', '#7d7a74', '#1d1613', '#6b4a2c', '#8f8a80'); coat = ('#28302c', '#3a2a28', '#2c3331', '#403a30', '#232826')
    for r in range(2):
        for k in range(11): x = -5.2 + k * 1.04 + (r % 2) * .5; y = -1.6 - r * 1.2; z = -.35 - r * .3; ball(.17, (x, y, z + .98), mat(hair[(k * 5 + r * 2) % 6], 0, .7)); o = ball(.32, (x, y, z + .5), mat(coat[(k * 3 + r) % 5], 0, .8)); o.scale = (1.05, .6, .9); cyl(.07, .2, (x, y + .02, z + .8), mat('#c39272', 0, .6), 0, v=16)
    world('#525a56', .5); light((-4, -3, 7.5), 620, 1.6, (1, .95, .85), (0, 3.6, 2.6)); light((4, -3, 7.5), 620, 1.6, (1, .95, .85), (0, 3.6, 2.6)); light((0, -5, 6), 160, 5, (.94, .98, 1), (0, 3, 2)); camera((0, -8.4, 2.4), (0, 3.8, 2.42), 48); [where(k, v) for k, v in quads.items()]; shoot('partito-palco', 1280, 640)
run({'partito-rilievi': rilievi, 'partito-palco': palco})
