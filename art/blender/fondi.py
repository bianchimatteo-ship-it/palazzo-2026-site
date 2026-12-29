# Politicando 2026: the four funds packs of the shop. One coin is always 1.000 €, so the pile says how much one receives: 6, 15, 40 and 100 coins. Same coin, same camera and same light for all four.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/blender/fondi.py -- <output folder> [name ...]
# The game uses only the .webp made from these pictures (scripts/build-fondi.py).
import os, sys, math
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import Vector

R, STEP = .6, .19   # radius of a coin, distance between two coins of a stack (the gap keeps them countable when the picture is small)

# every stack: (x, depth, coins). The back stacks are the tall ones, so that each one stays visible.
PILES = {
    6000:   [(-.66, 0, 4), (.66, -.25, 2)],
    15000:  [(-1.3, .15, 6), (0, .3, 5), (1.3, -.1, 4)],
    40000:  [(-1.95, .8, 8), (-.65, .9, 10), (.65, .85, 9), (1.95, .8, 7), (-1.3, -.6, 3), (0, -.55, 2), (1.3, -.6, 1)],
    100000: [(-2.6, 1.7, 13), (-1.3, 1.8, 15), (0, 1.75, 16), (1.3, 1.8, 14), (2.6, 1.7, 12),
             (-1.95, .35, 7), (-.65, .4, 9), (.65, .35, 8), (1.95, .4, 6)],
}

def coin(at, top):
    cyl(R, .14, at, gold(.3), .035, v=64)
    if top:
        face = Vector(at) + Vector((0, 0, .075)); ring(.46, .03, face, gold(.2)); poly(star(.3, .44), .045, face, gold(.18), .01)

def pile(amount):
    stacks = PILES[amount]
    assert sum(n for _, _, n in stacks) * 1000 == amount
    for i, (x, y, n) in enumerate(stacks):
        for k in range(n):
            jitter = (.035 if (k + i) % 3 == 0 else -.025 if (k + i) % 3 == 1 else 0)
            coin((x + jitter, y - jitter * .6, .07 + k * STEP), k == n - 1)
    studio((0, .4, 1.0))
    camera((3.0, -13.0, 8.2), (0, .5, 1.05), 70, ortho=8.4)
    shoot(f'fondi-{amount}', 900, 660)

run({f'fondi-{amount}': (lambda a=amount: pile(a)) for amount in PILES})
