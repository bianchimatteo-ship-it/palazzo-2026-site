#!/usr/bin/env python3
"""The pictures of the wheel, from the PNG of art/blender/ruota.py to the webp the game loads (src/art/).
   python3 scripts/build-ruota.py <folder of the PNG>      (needs Pillow, only here: nothing of this runs in the game)"""
import pathlib, sys
from PIL import Image
out = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'art'; out.mkdir(exist_ok=True)
for name, size in (('ruota-cornice', 760), ('ruota-cornice-argento', 760), ('gettone-ruota', 240), ('premio-fondi', 260), ('premio-tesoreria', 260), ('premio-capitale', 260), ('premio-preparazione', 260)):
    picture = Image.open(pathlib.Path(sys.argv[1]) / f'{name}.png').convert('RGBA')
    if name.startswith('premio'): picture = picture.crop(picture.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())   # the object only, without the empty border
    picture.thumbnail((size, size), Image.LANCZOS)
    picture.save(out / f'{name}.webp', quality=86, method=6); print(name, picture.size, (out / f'{name}.webp').stat().st_size)
