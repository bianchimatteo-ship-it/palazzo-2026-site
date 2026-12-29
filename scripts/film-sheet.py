#!/usr/bin/env python3
"""The sheets and the films of the frames kept by POLITICANDO_FILM (scripts/lib/browser.mjs).
   film-sheet.py FOLDER list                                   the moving stretches: start, length, frames, longest wait between two frames
   film-sheet.py FOLDER sheet OUT.png FROM_MS TO_MS [N] [W]    N frames, equally spaced in time, side by side with their instant
   film-sheet.py FOLDER film OUT.webp FROM_MS TO_MS [W]        the stretch as an animated picture, at its real speed
Times are in milliseconds from the first frame (with CLOCK=1: the clock of the computer, as in steps.json). Only real frames, never one drawn here."""
import os, sys
from PIL import Image, ImageDraw
folder, what = sys.argv[1:3]
frames = sorted((int(n.split('-')[0]), int(n.split('-')[1][:-4]), n) for n in os.listdir(folder) if n.endswith('.jpg')); zero = 0 if os.environ.get('CLOCK') else frames[0][0]; frames = [(t - zero, os.path.join(folder, n)) for t, _, n in frames]
if what == 'list':
    start = 0
    for i in range(1, len(frames) + 1):
        if i == len(frames) or frames[i][0] - frames[i - 1][0] > 400:
            part = [t for t, _ in frames[start:i]]
            if len(part) >= 8: gaps = [b - a for a, b in zip(part, part[1:])]; print(f'{part[0]:>7} → {part[-1]:>7}  {part[-1] - part[0]:>5} ms  {len(part):>4} fotogrammi  attesa più lunga {max(gaps)} ms')
            start = i
    sys.exit()
out, a, b = sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); part = [f for f in frames if a <= f[0] <= b]
if what == 'sheet':
    n = int(sys.argv[6]) if len(sys.argv) > 6 else 6; w = int(sys.argv[7]) if len(sys.argv) > 7 else 320
    picks = [min(part, key=lambda f: abs(f[0] - (a + (b - a) * k / (n - 1)))) for k in range(n)]; images = [Image.open(p).convert('RGB') for _, p in picks]; h = max(round(i.height * w / i.width) for i in images); sheet = Image.new('RGB', (n * (w + 6) - 6, h + 18), '#111'); pen = ImageDraw.Draw(sheet)
    for k, (image, (t, _)) in enumerate(zip(images, picks)): sheet.paste(image.resize((w, round(image.height * w / image.width))), (k * (w + 6), 18)); pen.text((k * (w + 6) + 3, 3), f'{t - a} ms', fill='#eee')
    sheet.save(out)
else:
    w = int(sys.argv[6]) if len(sys.argv) > 6 else 480; images, times, last = [], [], -99
    for t, p in part:
        if t - last < 38: continue
        image = Image.open(p).convert('RGB'); images.append(image.resize((w, round(image.height * w / image.width)))); times.append(t); last = t
    size = images[0].size; images = [i if i.size == size else i.resize(size) for i in images]
    images[0].save(out, save_all=True, append_images=images[1:], duration=[max(20, y - x) for x, y in zip(times, times[1:])] + [900], loop=0, quality=62, method=4)
print(out, len(part))
