# Politicando 2026: the column in the FOREGROUND of the opening screen. One column of the same stone as the hall, close to the camera, lit from behind by the gold lamp: the page puts it at the left edge and, mirrored, at the right one,
# and moves it apart while the eye goes into the hall (that is what gives the picture its depth).
#   blender --background --factory-startup --python-exit-code 1 --python art/blender/apertura-primo.py -- <folder>        (PROVA=1: small and quick)
# It writes apertura-primo.png (transparent) and its .blend; cwebp makes of it src/art/apertura-primo.webp.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *
from pezzi import column
reset(); s = bpy.context.scene; quick = bool(os.environ.get('PROVA'))
s.render.resolution_x, s.render.resolution_y = 320, 1280; s.render.resolution_percentage = 40 if quick else 100; s.cycles.samples = 24 if quick else 160
s.world.node_tree.nodes['Background'].inputs[1].default_value = .05
stone, trim = noise('#5b615b', '#454a45', 5, .55, 0, (1, 1, 2)), noise('#8b8e84', '#6f736a', 4, .45)
column((0, 0, 0), 9.0, .62, stone, trim, v=72)
for k in range(14):   # the flutes: thin shadows along the shaft
    a = math.tau * k / 14; cyl(.022, 8.0, (math.cos(a) * .575, math.sin(a) * .575, 4.6), mat('#343934', 0, .7), 0, v=12)
ring(.64, .035, (0, 0, .92), gold(.25)); ring(.56, .035, (0, 0, 8.3), gold(.25))
light((3.2, 1.6, 6.5), 900, 1.6, (1, .80, .48), (0, 0, 4.4), 'oro-dietro'); light((2.8, -2.2, 2.2), 130, 2.5, (1, .86, .62), (0, 0, 2.5), 'oro-basso'); light((-3.5, -4.0, 7.0), 200, 4.0, (.80, .93, .86), (0, 0, 4), 'riempimento')
camera((0, -22, 4.6), (0, 0, 4.6), lens=85, ortho=2.3 * 4)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'apertura-primo.blend'), compress=True)
s.render.filepath = os.path.join(OUT, 'apertura-primo.png'); bpy.ops.render.render(write_still=True)
