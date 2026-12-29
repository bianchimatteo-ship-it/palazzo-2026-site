#!/usr/bin/env python3
"""The four funds packs, from the PNG of art/blender/fondi.py to the webp the game loads (src/art/).
   python3 scripts/build-fondi.py <folder of the PNG>      (needs Pillow, only here: nothing of this runs in the game)
All four stand on one canvas and are reduced by one factor: a coin has the same size in all of them."""
import pathlib, sys
from PIL import Image
NAMES = ('fondi-6000', 'fondi-15000', 'fondi-40000', 'fondi-100000')
out = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'art'
pictures = {name: Image.open(pathlib.Path(sys.argv[1]) / f'{name}.png').convert('RGBA') for name in NAMES}
boxes = {name: p.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() for name, p in pictures.items()}
W, H = (max(b[i + 2] - b[i] for b in boxes.values()) for i in (0, 1))   # one canvas, the size of the largest pile
for name, picture in pictures.items():
    cut = picture.crop(boxes[name]); sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sheet.paste(cut, ((W - cut.width) // 2, H - cut.height))   # standing on the same floor
    sheet = sheet.resize((420, round(H * 420 / W)), Image.LANCZOS)
    sheet.save(out / f'{name}.webp', quality=86, method=6); print(name, sheet.size, (out / f'{name}.webp').stat().st_size)
