# Politicando 2026: the marks of the two social networks of the game, the same shapes as the drawings in src/ui/social-brands.js (which stay for the small sizes and for when the file does not arrive).
#   Blender -b --factory-startup -P art/blender/social.py -- <output folder> [social-politigram|social-facepolis]
import os, sys, math, bpy
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
UP = (math.radians(90), 0, 0); P = lambda x, y: ((x - 24) / 12, (24 - y) / 12)
def arc(cx, cy, r, a, b, n=10): return [(cx + r * math.cos(math.radians(a + (b - a) * k / n)), cy + r * math.sin(math.radians(a + (b - a) * k / n))) for k in range(n + 1)]
flat = lambda pts, depth, y, m, bevel=.05: poly([P(*p) for p in pts], depth, (0, y, 0), m, bevel, UP)
def shot(name): studio((0, 0, 0)); light((0, -8, 3), 160, 5, (1, 1, 1), (0, 0, 0)); camera((-1.5, -12.5, 2.2), (0, 0, -.02), 92); shoot(name, 640, 640)
def politigram():
    iv, g, gr = mat('#f3ecda', 0, .32, .5), gold(.28), mat('#1d6344', .1, .35, .5)
    out = arc(10, 13, 6, 180, 270) + arc(38, 13, 6, 270, 360) + arc(38, 30, 6, 0, 90) + [(24, 36), (15, 43), (15, 36)] + arc(10, 30, 6, 90, 180); flat(out, .5, 0, iv, .09); flat([(24 + (x - 24) * 1.03, 24.6 + (y - 24) * 1.03) for x, y in out], .3, .3, g, .1)
    [box((1.42, .16, .24), (P(24, y)[0], -.4, P(24, y)[1]), gr, .06) for y in (14, 29.5)]; [cyl(.125, .86, (P(x, 0)[0], -.4, P(0, 21.8)[1]), gr, .03, v=32) for x in (18.5, 24, 29.5)]; shot('social-politigram')
def facepolis():
    iv, g, rd = mat('#f3ecda', 0, .32, .5), gold(.28), mat('#9a332b', .1, .35, .5)
    flat([(24, 3.5), (43, 14), (43, 18), (5, 18)], .8, 0, g, .08); flat([(8, 19), (40, 19), (40, 37)] + arc(35, 37, 5, 0, 90) + arc(13, 37, 5, 90, 180), .56, 0, iv, .07); box((3.3, .8, .12), (0, 0, P(0, 18.6)[1]), g, .03)
    for x in (16, 32): o = ball(.24, (P(x, 0)[0], -.33, P(0, 25)[1]), rd); o.scale = (1, .5, 1)
    flat([(20, 27.6), (20, 40), (31, 33.8)], .2, -.38, rd, .06); shot('social-facepolis')
run({'social-politigram': politigram, 'social-facepolis': facepolis})
