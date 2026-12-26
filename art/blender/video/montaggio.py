# The adverts put together: the frames of the shots, the words over them, the sound. Two steps:
#   python3 art/blender/video/montaggio.py <work folder> <video> [first last]      lays the words over the frames → <work>/pronti/<video>/00001.jpg (needs Pillow)
#   Blender -b --factory-startup --python art/blender/video/montaggio.py -- <work folder> <video> <out.mp4>      frames + <work>/audio/<video>.wav → H.264, 1080 × 1920, 30 a second
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
from copioni import VIDEO
IVORY, GOLD, DARK = (242, 236, 220), (196, 166, 106), (18, 24, 21)
def frames_of(v):   # words that go on over the next shot do not come in again: they are already there
    out, last = [], set()
    for n, d, w in v: w = [(k, a - 20 if x in last else a, b or d, x) for k, a, b, x in w]; out += [(n, i + 1, d, w) for i in range(d)]; last = {x for k, a, b, x in w if b >= d}
    return out
def words():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter; from functools import lru_cache
    F = lambda name, size: ImageFont.truetype(os.path.join(ROOT, 'src/fonts', name + '.woff2'), size); font = lru_cache(None)(F); BOLD, TEXT, SERIF = 'manrope-latin-800-normal', 'manrope-latin-700-normal', 'newsreader-latin-500-normal'
    def runs(line):   # *gold* words
        return [(p, i % 2 == 1) for i, p in enumerate(line.split('*')) if p]
    def width(line, f): return f.getlength(line.replace('*', ''))
    def fit(lines, name, size, room):
        while max(width(l, font(name, size)) for l in lines) > room: size -= 2
        return font(name, size), size
    def write(d, x, y, line, f, color=IVORY, gold=GOLD):
        for text, g in runs(line): d.text((x, y), text, font=f, fill=gold if g else color, anchor='ls'); x += f.getlength(text)
    @lru_cache(None)
    def card(kind, text):   # the words as a picture of the whole screen, transparent
        im = Image.new('RGBA', (1080, 1920)); d = ImageDraw.Draw(im); lines = text.split('|')
        if kind == 'titolo':
            f, z = fit(lines, BOLD, 138, 940); step = int(z * 1.1); y = {1: 262, 2: 300, 3: 250}[len(lines)]; shade = Image.new('RGBA', im.size); sd = ImageDraw.Draw(shade)
            for k, l in enumerate(lines): sd.text((540, y + k * step + 6), l.replace('*', ''), font=f, fill=(4, 12, 9, 235), anchor='ms', stroke_width=10, stroke_fill=(4, 12, 9, 235))
            low = y + step * (len(lines) - 1) + 150; veil = Image.new('L', (1, 1920)); [veil.putpixel((0, q), int(130 * min(1, max(0, (low + 130 - q) / 260)))) for q in range(1920)]; im.paste((8, 20, 15), (0, 0, 1080, 1920)); im.putalpha(veil.resize(im.size)); im = Image.alpha_composite(im, shade.filter(ImageFilter.GaussianBlur(16))); d = ImageDraw.Draw(im); [write(d, 540 - width(l, f) / 2, y + k * step, l, f, gold=(222, 188, 112)) for k, l in enumerate(lines)]
        if kind == 'sotto':
            f, z = fit(lines, TEXT, 64, 780); step = int(z * 1.24); w = max(width(l, f) for l in lines); h = step * len(lines) + 34; b = 1396; d.rounded_rectangle((500 - w / 2 - 32, b - h, 500 + w / 2 + 32, b), 20, fill=(*DARK, 236), outline=(*GOLD, 130), width=2); [write(d, 500 - width(l, f) / 2, b - h + 17 + int(z * .96) + k * step, l, f) for k, l in enumerate(lines)]
        if kind == 'gioco': f = font(BOLD, 40); w = f.getlength(text); d.rounded_rectangle((540 - w / 2 - 32, 0, 540 + w / 2 + 32, 72), 36, fill=(*GOLD, 255)); d.text((540, 51), text, font=f, fill=DARK, anchor='ms')   # moved under the big words by frame()
        if kind == 'cartello':
            f = font(TEXT, 42); w = f.getlength(text); d.rounded_rectangle((540 - w / 2 - 34, 168, 540 + w / 2 + 34, 246), 39, fill=(20, 56, 43, 236), outline=(*GOLD, 255), width=3); d.text((540, 222), text, font=f, fill=IVORY, anchor='ms')
        if kind == 'logo': l = Image.open(os.path.join(ROOT, 'icons/logo-politicando-640.webp')).convert('RGBA'); im.alpha_composite(l, (220, 292))
        if kind == 'frase': f, z = fit([text], SERIF, 88, 900); write(d, 540 - width(text, f) / 2, 1196, text, f)
        if kind == 'tasto': f, z = fit([text], BOLD, 54, 700); w = f.getlength(text); d.rounded_rectangle((540 - w / 2 - 56, 1256, 540 + w / 2 + 56, 1372), 58, fill=(29, 90, 65, 255), outline=(*GOLD, 255), width=4); d.text((540, 1333), text, font=f, fill=IVORY, anchor='ms')
        return im
    def lay(base, im, a, dy=0, zoom=1.0, at=(540, 400)):
        if a <= 0: return
        if zoom != 1: x, y = at; k = 1 / zoom; im = im.transform(im.size, Image.AFFINE, (k, 0, x - x * k, 0, k, y - y * k), Image.BICUBIC)
        if a < 1: im = im.copy(); im.putalpha(im.getchannel('A').point(lambda p: int(p * a)))
        base.alpha_composite(im, (0, int(dy))) if dy >= 0 else base.alpha_composite(im, (0, 0), (0, int(-dy)))
    soft = lambda x: 1 - (1 - max(0, min(1, x))) ** 3
    def under(titles, i):   # just below the big words that are there now
        now = [t for t in titles if t[1] <= i <= (t[2] or 10 ** 6)] or titles[-1:]; lines = now[0][3].split('|'); f, z = fit(lines, BOLD, 138, 940); return int(({1: 262, 2: 300, 3: 250}[len(lines)]) + int(z * 1.1) * (len(lines) - 1) + z * .28 + 26)
    def frame(base, i, d, w, first):
        base = base.convert('RGBA')
        for kind, a, b, text in w:
            b = b or d
            if not a <= i <= b: continue
            k = i - a + 1
            if kind == 'titolo': p = 1 if first and a == 1 else soft(k / 5); lay(base, card(kind, text), p, 0, 1 + .16 * (1 - soft(k / 6)))   # it arrives large and stops
            elif kind == 'sotto': lay(base, card(kind, text), soft(k / 4), 12 * (1 - soft(k / 5)))
            elif kind == 'gioco': lay(base, card(kind, text), 1, under([x for x in w if x[0] == 'titolo'], i))
            elif kind == 'cartello': lay(base, card(kind, text), soft(k / 5), -14 * (1 - soft(k / 6)))
            else: line, cta = text.split('|'); lay(base, card('logo', ''), soft((i + 2) / 10), 0, .94 + .06 * soft((i + 2) / 16), (540, 612)); lay(base, card('frase', line), soft((k - 4) / 9), 14 * (1 - soft((k - 4) / 10))); lay(base, card('tasto', cta), soft((k - 14) / 8), 14 * (1 - soft((k - 14) / 9)))
        return base.convert('RGB')
    return frame
def lay_words(work, name, first=1, last=10 ** 6):
    from PIL import Image; frame = words(); out = os.path.join(work, 'pronti', name); os.makedirs(out, exist_ok=True); miss = 0
    for k, (n, i, d, w) in enumerate(frames_of(VIDEO[name]), 1):
        if not first <= k <= last: continue
        p = os.path.join(work, 'f', n, f'{i:04d}.jpg')
        if not os.path.exists(p): miss += 1; continue
        frame(Image.open(p), i, d, w, k <= d).save(os.path.join(out, f'{k:05d}.jpg'), quality=95, subsampling=0)
    print(name, first, last, 'mancanti', miss)
def join(work, name, out):
    import bpy; s = bpy.context.scene; folder = os.path.join(work, 'pronti', name); files = sorted(f for f in os.listdir(folder) if f.endswith('.jpg')); n = sum(x[1] for x in VIDEO[name]); assert len(files) == n, (len(files), n)
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage, s.render.fps, s.frame_start, s.frame_end = 1080, 1920, 100, 30, 1, n; s.view_settings.view_transform = 'Standard'; e = s.sequence_editor_create(); strips = e.strips
    im = strips.new_image('immagini', os.path.join(folder, files[0]), 1, 1); [im.elements.append(f) for f in files[1:]]; strips.new_sound('suono', os.path.join(work, 'audio', name + '.wav'), 2, 1)
    r = s.render; r.use_sequencer = True
    if hasattr(r.image_settings, 'media_type'): r.image_settings.media_type = 'VIDEO'
    r.image_settings.file_format = 'FFMPEG'; f = r.ffmpeg; f.format, f.codec, f.constant_rate_factor, f.gopsize = 'MPEG4', 'H264', 'NONE', 30; f.video_bitrate, f.maxrate, f.minrate, f.buffersize = 12000, 16000, 0, 24000; f.audio_codec, f.audio_bitrate, f.audio_mixrate, f.audio_channels = 'AAC', 256, 48000, 'STEREO'; r.filepath = out; r.use_file_extension = False; bpy.ops.render.render(animation=True); print('FATTO', out, os.path.getsize(out) // 1024, 'KB', flush=True)
if __name__ == '__main__':
    if '--' in sys.argv: join(*sys.argv[sys.argv.index('--') + 1:])
    else: lay_words(sys.argv[1], sys.argv[2], *(int(x) for x in sys.argv[3:]))
