# The files of the opening screen, from the pictures of apertura.py (src/art/apertura*.webp).
#   blender --background --factory-startup --python-exit-code 1 --python art/blender/apertura-file.py -- <folder of the pictures> [folder to write in]     (Blender only for its numpy and for reading pictures; cwebp writes the files)
# apertura.webp: the hall with the lamps off, going out at the edges into the colour of the page (the official logo stands before it on a plane of its own: the page has it from the first instant). apertura-<lamp>.webp: what that lamp adds to the hall, with its
# transparency, so that the page lights it with the opacity alone. apertura-logo.webp: the light of the four lamps on the logo, to be laid over it.
import bpy, os, sys, subprocess
import numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]; HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.abspath(argv[0]); OUT = os.path.abspath(argv[1]) if len(argv) > 1 else os.path.join(HERE, '..', '..', 'src', 'art')
SIDE, LIGHT = 1080, 540; PAGE = np.array([0x0a, 0x14, 0x10]) / 255
def load(path, w=SIDE, h=SIDE):
    im = bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    k = max(1, int(im.size[0] / w))   # a whole number of pixels first (their mean), then the last step
    p = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(p); p = p.reshape(im.size[1], im.size[0], 4)[::-1].astype('f8'); p[..., :3] *= p[..., 3:]
    if k > 1: H, W = p.shape[0] // k * k, p.shape[1] // k * k; p = p[:H, :W].reshape(H // k, k, W // k, k, 4).mean(axis=(1, 3))
    y, x = (np.arange(h) + .5) * p.shape[0] / h - .5, (np.arange(w) + .5) * p.shape[1] / w - .5; y0, x0 = np.clip(np.floor(y).astype(int), 0, p.shape[0] - 1), np.clip(np.floor(x).astype(int), 0, p.shape[1] - 1); y1, x1 = np.minimum(y0 + 1, p.shape[0] - 1), np.minimum(x0 + 1, p.shape[1] - 1)
    fy, fx = np.clip(y - y0, 0, 1)[:, None, None], np.clip(x - x0, 0, 1)[None, :, None]; q = (p[y0][:, x0] * (1 - fx) + p[y0][:, x1] * fx) * (1 - fy) + (p[y1][:, x0] * (1 - fx) + p[y1][:, x1] * fx) * fy
    q[..., :3] /= np.maximum(q[..., 3:], 1e-4); return q
def write(px, path):
    h, w = px.shape[:2]; px = np.concatenate([px, np.ones((h, w, 1))], axis=2) if px.shape[2] == 3 else px; im = bpy.data.images.new('x', w, h, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(np.clip(px, 0, 1)[::-1].astype('f4').ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save()
def save(px, name, quality):
    png = os.path.join(SRC, f'_{name}.png'); f = os.path.join(OUT, f'{name}.webp'); write(px, png); subprocess.run(['cwebp', '-quiet', '-m', '6', '-q', str(quality), '-alpha_q', '75', '-sharp_yuv', png, '-o', f], check=True); print(f'FILE {name:18} {px.shape[1]}  {os.path.getsize(f) / 1024:.0f} KB')
box = [float(v) for v in open(os.path.join(SRC, 'foglio.txt')).read().split()]; x0, y0, x1, y1 = [round(v * SIDE) for v in box]
logo = load(os.path.join(HERE, '..', '..', 'icons', 'logo-politicando.webp'), x1 - x0, y1 - y0); rgb, a = np.zeros((SIDE, SIDE, 3)), np.zeros((SIDE, SIDE, 1)); rgb[y0:y1, x0:x1] = logo[..., :3]; a[y0:y1, x0:x1] = logo[..., 3:]
yy, xx = np.mgrid[0:SIDE, 0:SIDE] / (SIDE - 1); edge = lambda v, m: np.clip(v / m, 0, 1); ease = lambda v: v * v * (3 - 2 * v); soft = (ease(edge(xx, .16)) * ease(edge(1 - xx, .16)) * ease(edge(yy, .2)) * ease(edge(1 - yy, .16)))[..., None]   # nothing is cut: the hall goes out into the page
scene = lambda name: PAGE * (1 - soft) + np.maximum(load(os.path.join(SRC, name + '.png'))[..., :3], PAGE * .5) * soft
grain = np.random.default_rng(2026).uniform(-.5, .5, (SIDE, SIDE, 1)) / 255   # half a step of noise: a slow gradient has no stairs
def over(more, start, name, quality, k):
    alpha = np.clip((more / np.maximum(1 - start, .02)).max(axis=2, keepdims=True), 0, 1); color = np.where(alpha > 0, start + more / np.maximum(alpha, 1e-4), 0).clip(0, 1); h, w = alpha.shape[:2]; h, w = h // k * k, w // k * k
    px = np.concatenate([color * alpha, alpha], axis=2)[:h, :w].reshape(h // k, k, w // k, k, 4).mean(axis=(1, 3)); px[..., :3] /= np.maximum(px[..., 3:], 1e-4); fine = np.random.default_rng(7).uniform(-.5, .5, (h // k, w // k, 1)) / 255; px[..., 3:] = np.where(px[..., 3:] < .006, 0, px[..., 3:] + fine); save(px, name, quality); return alpha, color
start = scene('apertura-spenta'); save(start + grain, 'apertura', 82); total = start.copy()
for lamp in ('verde', 'bianca', 'rossa', 'oro'):
    alpha, color = over(np.clip(scene(f'apertura-{lamp}') - start, 0, 1), start, f'apertura-{lamp}', 58, SIDE // LIGHT); total = total * (1 - alpha) + color * alpha
sheet = sum(gain * load(os.path.join(SRC, f'carta-{lamp}.png'))[..., :3] for lamp, gain in (('verde', 1.0), ('bianca', .8), ('rossa', 1.0), ('oro', .9)))   # the logo answers with its own colours, brighter where the lamps arrive
bright = np.clip(rgb * (1 + sheet) + .05 * sheet, 0, 1); more = np.clip(bright - rgb, 0, 1) * a; alpha, color = over(more[y0:y1, x0:x1], rgb[y0:y1, x0:x1], 'apertura-logo', 62, 1)
total = total * (1 - a) + rgb * a; total[y0:y1, x0:x1] = total[y0:y1, x0:x1] * (1 - alpha) + color * alpha
write(total, os.path.join(SRC, '_tutto.png'))
