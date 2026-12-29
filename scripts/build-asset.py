#!/usr/bin/env python3
"""The pictures of the game made with Blender, from the PNG of art/blender/*.py to the webp the game loads (src/art/). The list below is the whole of it: name of the PNG, name in the game, box, quality.
   python3 scripts/build-asset.py <folder of the PNG> [name ...]      (needs Pillow, only here: nothing of this runs in the game)
   Without a PNG in the folder a picture is left as it is; the four small icons are made from the large ones already in src/art/. The wheel and its prizes have their own list: scripts/build-ruota.py."""
import pathlib, sys
from PIL import Image, ImageChops, ImageEnhance, ImageFilter
root = pathlib.Path(__file__).resolve().parent.parent; out = root / 'src' / 'art'; src = pathlib.Path(sys.argv[1]); only = sys.argv[2:]
def save(picture, name, quality, alpha=True):
    picture = picture if alpha else picture.convert('RGB'); picture.save(out / f'{name}.webp', quality=quality, method=6, alpha_quality=88); print(f'{name:28} {picture.size[0]}x{picture.size[1]}  {(out / f"{name}.webp").stat().st_size:>7}')
def crop(picture, pad=2):
    box = picture.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); return picture.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(picture.width, box[2] + pad), min(picture.height, box[3] + pad)))
want = lambda name: not only or name in only
# the small icon of each resource: the object of the prize, sharpened for 16–26 points
for name in ('fondi', 'capitale', 'preparazione', 'tesoreria'):
    if not want(f'icona-{name}'): continue
    big = crop(Image.open(out / f'premio-{name}.webp').convert('RGBA')); big.thumbnail((72, 72), Image.LANCZOS); big = ImageEnhance.Brightness(big).enhance(1.4) if name == 'capitale' else big; box = Image.new('RGBA', (72, 72)); box.alpha_composite(big, ((72 - big.width) // 2, (72 - big.height) // 2)); save(box, f'icona-{name}', 90)
# the three chests: closed and open cut close to the case for the lists; the strip of the opening (seven moments side by side, loaded only when a chest is opened) on one box for all seven, so that nothing jumps
def frame(boxes, ratio=1.2, pad=.03):
    x0, y0, x1, y1 = min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes); w, h = (x1 - x0) * (1 + 2 * pad), (y1 - y0) * (1 + 2 * pad); w, h = max(w, h * ratio), max(h, w / ratio); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return tuple(round(v) for v in (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2))
def cut(picture, box, size):   # a box may go out of the picture: what is out is empty; the soft shadow fades before the edge
    out_ = picture.crop(box).resize(size, Image.LANCZOS); edge = Image.new('L', size, 0); m = round(size[0] * .06); edge.paste(255, (m, 0, size[0] - m, size[1] - m // 2)); edge = edge.filter(ImageFilter.GaussianBlur(m / 2)); a = out_.getchannel('A'); soft = ImageChops.multiply(a, edge); out_.putalpha(Image.composite(a, soft, a.point(lambda v: 255 if v > 190 else 0))); return out_
solid = lambda picture: picture.getchannel('A').point(lambda v: 255 if v > 190 else 0).getbbox()
for kind in ('argento', 'tricolore', 'presidenziale'):
    frames = [src / f'cassa-{kind}-{k}.png' for k in range(7)]
    if not want(f'cassa-{kind}') or not all(f.exists() for f in frames): continue
    pictures = [Image.open(f).convert('RGBA') for f in frames]; boxes = [solid(p) for p in pictures]
    save(cut(pictures[0], frame(boxes[:1]), (480, 400)), f'cassa-{kind}', 84); save(cut(pictures[-1], frame(boxes[-1:]), (480, 400)), f'cassa-{kind}-aperta', 82)
    strip = Image.new('RGBA', (480 * 7, 400)); [strip.paste(cut(p, frame(boxes), (480, 400)), (480 * k, 0)) for k, p in enumerate(pictures)]; save(strip, f'cassa-{kind}-apre', 72)
# scenes and backgrounds (opaque) and the layers that the game moves (with their transparency)
for name, size, quality in (('modo-monarchia', (960, 531), 80), ('modo-crisi', (960, 531), 80), ('modo-insieme', (960, 531), 80), *((f'card-{n}', (960, 360), 78) for n in ('palazzo', 'quirinale', 'servizio-pubblico', 'sala-istituzioni', 'tricolore', 'marmo', 'notte-repubblica')), ('intro-aula', (960, 540), 78), ('intro-picchetto', (960, 540), 78), *((f'room-{n}', (800, 680), 76) for n in ('studio', 'sala-consiglio', 'sala-istituzioni', 'cortile-onore')), *((f'ambiente-{n}', (960, 540), 74) for n in ('commissione', 'piazza', 'palazzo', 'trattativa'))):
    if want(name) and (src / f'{name}.png').exists(): save(Image.open(src / f'{name}.png').convert('RGB').resize(size, Image.LANCZOS), name, quality, False)
for name, size, quality in (('intro-aula-anta', (196, 600), 82), ('picchetto-guardia', (280, 640), 84), ('intro-argento-anta', (200, 480), 82), ('win-legislatura-cupola', (420, 420), 84), ('win-argento-alloro', (420, 420), 84)):
    if want(name) and (src / f'{name}.png').exists(): save(Image.open(src / f'{name}.png').convert('RGBA').resize(size, Image.LANCZOS), name, quality)

# the reactions, the stage and the two marks; the reliefs of the logo: from the grey enamel only what the light adds (white) and takes away (black), to lie over any colour
for name in ('applauso', 'sorpreso', 'daccordo', 'calma', 'react-stretta', 'react-idea', 'react-campanella', 'react-ovazione'):
    if want(f'reazione-{name}') and (src / f'reazione-{name}.png').exists():
        p = Image.open(src / f'reazione-{name}.png').convert('RGBA'); x0, y0, x1, y1 = solid(p); r = max(x1 - x0, y1 - y0) * .53; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; save(p.crop(tuple(round(v) for v in (cx - r, cy - r, cx + r, cy + r))).resize((160, 160), Image.LANCZOS), f'reazione-{name}', 84)
if want('partito-palco') and (src / 'partito-palco.png').exists(): save(Image.open(src / 'partito-palco.png').convert('RGB').resize((1120, 560), Image.LANCZOS), 'partito-palco', 78, False)
for name in ('politigram', 'facepolis'):
    if want(f'social-{name}') and (src / f'social-{name}.png').exists():
        p = Image.open(src / f'social-{name}.png').convert('RGBA'); x0, y0, x1, y1 = solid(p); r = max(x1 - x0, y1 - y0) * .53; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; save(p.crop(tuple(round(v) for v in (cx - r, cy - r, cx + r, cy + r))).resize((192, 192), Image.LANCZOS), f'social-{name}', 86)
if want('partito-rilievi') and (src / 'partito-rilievi.png').exists():
    sheet = Image.open(src / 'partito-rilievi.png').convert('RGBA'); step = sheet.width // 3
    for k, name in enumerate(('cerchio', 'scudo', 'quadrato', 'esagono', 'goccia', 'rombo', 'ottagono', 'arco', 'pentagono')):
        p = sheet.crop((k % 3 * step, k // 3 * step, k % 3 * step + step, k // 3 * step + step)).resize((180, 180), Image.LANCZOS); light, alpha = p.convert('L').filter(ImageFilter.GaussianBlur(.6)), p.getchannel('A'); base = sorted(light.crop((65, 65, 115, 115)).getdata())[1250]
        rel = Image.new('RGBA', p.size); rel.putdata([((255, 255, 255, round(min(1, (v - base) / (255 - base) * 1.15) * a)) if v >= base else (0, 0, 0, round(min(1, (base - v) / base * .95) * a))) for v, a in zip(light.getdata(), alpha.getdata())]); rel.save(out / f'rilievo-{name}.webp', quality=50, method=6, alpha_quality=55); print(f'rilievo-{name}', (out / f'rilievo-{name}.webp').stat().st_size)
