# The music and the effects of the four adverts: written for Politicando and computed here note by note (no samples, no recordings of others), so nothing has to be licensed.
#   <python of Blender> art/blender/video/suono.py <output folder> [video…]   →  <video>.wav, 48 kHz stereo
import os, sys, wave, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from copioni import VIDEO
SR = 48000; R = np.random.default_rng(2026); t_ = lambda d: np.arange(int(d * SR)) / SR; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(n, a, r, s=1.0): e = np.full(n, s); a, r = min(n, int(a * SR)), min(n, int(r * SR)); e[:a] = np.linspace(0, s, a) if a else e[:a]; e[n - r:] *= np.linspace(1, 0, r) ** 1.5 if r else 1; return e
def band(x, lo=20, hi=20000): f = np.fft.rfftfreq(len(x), 1 / SR); X = np.fft.rfft(x); g = 1 / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / max(lo, 1)) ** 6)); return np.fft.irfft(X * g, len(x))
noise = lambda d: R.standard_normal(int(d * SR))
# --- instruments
def pizz(m, d=.55, v=1): t = t_(d); f = hz(m); return v * sum(np.sin(2 * np.pi * f * k * t * (1 + .0002 * k * k)) * np.exp(-t * (5 + 3.2 * k)) / k ** 1.15 for k in range(1, 9)) * np.minimum(1, t / .003) + v * .12 * band(noise(d), 700, 4500) * np.exp(-t * 90)
def bass(m, d=.5, v=1): t = t_(d); f = hz(m); return v * (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + .25 * np.sin(6 * np.pi * f * t) * np.exp(-t * 11)) * np.exp(-t * 3.2) * env(len(t), .006, .06)
def piano(m, d=1.8, v=1): t = t_(d); f = hz(m); return v * .8 * sum((np.sin(2 * np.pi * f * k * t * np.sqrt(1 + .0004 * k * k)) + np.sin(2 * np.pi * f * 1.0011 * k * t * np.sqrt(1 + .0004 * k * k))) * np.exp(-t * (1.1 + .8 * k + f / 900)) / k ** 1.5 for k in range(1, 10)) * .5 * env(len(t), .002, .12)
def strings(m, d, v=1, a=.25):
    t = t_(d); x = 0
    for c in (-.09, -.035, .03, .085): f = hz(m + c); p = f * t + .0016 * f / 5 * np.sin(2 * np.pi * (5 + c * 6) * t + c * 40) + c * 7; x = x + 2 * (p % 1) - 1
    return v * .25 * band(x, 90, 2600 if m > 55 else 1500) * env(len(t), a, min(.5, d * .4))
def bell(m, d=2.2, v=1): t = t_(d); f = hz(m); return v * sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * q) for k, a, q in ((1, 1, 2.6), (2.756, .45, 5), (5.404, .22, 9), (8.93, .08, 16))) * np.minimum(1, t / .002)
def brass(m, d, v=1): t = t_(d); f = hz(m); o = np.minimum(1, t / .09); return v * .3 * sum(np.sin(2 * np.pi * f * k * t + .15 * np.sin(2 * np.pi * 5 * t)) * o ** (k * .6) / k ** (1.15) for k in range(1, 9)) * env(len(t), .03, .16)
# --- drums
def kick(v=1): t = t_(.32); return v * np.sin(2 * np.pi * (48 * t + 62 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 11)
def snap(v=1): t = t_(.2); return v * .5 * band(noise(.2), 1100, 7000) * np.exp(-t * 32) * (1 + .8 * (np.sin(2 * np.pi * 90 * t) > 0) * (t < .03))
def hat(v=1, d=.06): return v * .22 * band(noise(d), 7000, 17000) * np.exp(-t_(d) * 70)
def brush(v=1): t = t_(.16); return v * .2 * band(noise(.16), 2500, 11000) * np.sin(np.pi * t / .16) ** 2
def timp(m, v=1): t = t_(1.3); f = hz(m); return v * (np.sin(2 * np.pi * f * t * (1 + .02 * np.exp(-t * 20))) + .4 * np.sin(2 * np.pi * f * 1.5 * t) * np.exp(-t * 3)) * np.exp(-t * 3.4) + v * .15 * band(noise(1.3), 60, 700) * np.exp(-t * 30)
# --- effects
def knock(v=1): t = t_(.3); return v * (1.1 * np.sin(2 * np.pi * 96 * t) * np.exp(-t * 24) + .8 * np.sin(2 * np.pi * 171 * t) * np.exp(-t * 38) + .5 * band(noise(.3), 200, 2200) * np.exp(-t * 60))
def thud(v=1): t = t_(.8); return v * (1.3 * np.sin(2 * np.pi * (44 * t + 30 * (1 - np.exp(-t * 18)) / 18)) * np.exp(-t * 6.5) + .5 * band(noise(.8), 80, 900) * np.exp(-t * 20) + .25 * band(noise(.8), 1500, 5000) * np.exp(-t * 55))
def whoosh(d=.45, v=1, up=True): t = t_(d); p = t / d; x = band(noise(d), 300, 1800) * (1 - p) + band(noise(d), 1200, 7000) * p; return v * .5 * (x if up else x[::-1]) * np.sin(np.pi * p ** (1.8 if up else .7)) ** 2
def stamp(v=1): return v * (np.pad(thud(1), (0, 0)) + np.pad(knock(.8), (0, len(thud(1)) - len(knock(1)))))
def buzz(v=1): t = t_(.42); return v * .35 * band(np.sign(np.sin(2 * np.pi * 158 * t)) * (.7 + .3 * np.sin(2 * np.pi * 31 * t)), 90, 1500) * env(len(t), .01, .03)
def crowd(d, v=1):
    x = np.zeros(int(d * SR))
    for lo, hi, a in ((180, 420, 1), (500, 900, .7), (1100, 1900, .35), (2300, 3200, .16)): m = np.interp(t_(d), np.linspace(0, d, int(d * 7) + 2), R.uniform(.45, 1, int(d * 7) + 2)); x += a * band(noise(d), lo, hi) * m * 2.2
    return v * .3 * x * env(len(x), .12, .35)
def claps(d, v=1):
    x = np.zeros(int(d * SR) + SR)
    for k in range(int(d * 46)): i = int(R.uniform(0, d) * SR); c = band(noise(.05), 700 + R.uniform(0, 500), 4200) * np.exp(-t_(.05) * 110); x[i:i + len(c)] += c * R.uniform(.2, .8)
    return v * .3 * x[:int(d * SR)] * env(int(d * SR), .1, .4)
def tap(v=1): t = t_(.05); return v * .5 * np.sin(2 * np.pi * 1250 * t) * np.exp(-t * 130) + v * .15 * band(noise(.05), 2500, 8000) * np.exp(-t * 200)
def shutter(v=1): x = np.zeros(int(.14 * SR)); a = band(noise(.03), 2000, 9000) * np.exp(-t_(.03) * 150); x[:len(a)] += a; x[int(.06 * SR):int(.06 * SR) + len(a)] += .7 * a; return v * .6 * x
def creak(d=.5, v=1): t = t_(d); p = np.cumsum(70 + 60 * t / d + 18 * np.sin(2 * np.pi * 7 * t)) / SR; return v * .3 * band((p % 1) ** 6, 350, 2600) * env(len(t), .05, .15)
def slide(d, v=1): return v * .35 * band(noise(d), 260, 2100) * (.6 + .4 * np.sin(2 * np.pi * 23 * t_(d))) * env(int(d * SR), .06, .15)
def tick(v=1): t = t_(.04); return v * .5 * np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 170) + v * .3 * np.sin(2 * np.pi * 3900 * t) * np.exp(-t * 260)
def drop_power(v=1): t = t_(1.1); return v * .5 * np.sin(2 * np.pi * np.cumsum(230 * np.exp(-t * 2.8) + 28) / SR) * np.exp(-t * 2)
def riser(d, v=1): t = t_(d); return v * .4 * band(noise(d), 500, 6000) * (t / d) ** 3

class Mix:
    def __init__(s, frames, hook): n = int(frames / 30 * SR) + SR * 3; s.n = int(frames / 30 * SR); s.hook = int(hook / 30 * SR); s.dry = np.zeros((2, n)); s.wet = np.zeros((2, n)); s.fx = np.zeros((2, n))
    def add(s, x, at, pan=0.0, rev=.2, fx=False):   # at: frame
        i = int(at / 30 * SR); x = x[:s.dry.shape[1] - i]; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); b = s.fx if fx else s.dry
        for c, g in ((0, l), (1, r)): b[c, i:i + len(x)] += x * g; s.wet[c, i:i + len(x)] += x * g * rev
    def done(s, path):
        ir_t = t_(1.5); out = []
        for c in (0, 1): ir = band(R.standard_normal(len(ir_t)), 180, 5200) * np.exp(-ir_t * 4.2); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); n = s.wet.shape[1] + len(ir); out.append(np.fft.irfft(np.fft.rfft(s.wet[c], n) * np.fft.rfft(ir, n), n)[:s.wet.shape[1]])
        # the music goes down a little under the effects
        e = np.abs(s.fx).max(0); w = int(.08 * SR); e = np.convolve(e, np.ones(w) / w, 'same'); duck = 1 - .45 * np.clip(e / .5, 0, 1); x = (s.dry * duck * .8 + s.fx + np.array(out) * .55)[:, :s.n]; g = np.interp(np.arange(s.n), [0, s.hook, s.hook + SR * .4], [1.45, 1.45, 1]); x = x * g
        for c in (0, 1): X = np.fft.rfft(x[c]); f = np.fft.rfftfreq(s.n, 1 / SR); x[c] = np.fft.irfft(X * (1 + 1.5 / (1 + (2600 / np.maximum(f, 1)) ** 3)) * (1 - .97 / (1 + (f / 42) ** 6)), s.n)   # clear also from the speaker of a phone
        f = int(.5 * SR); x[:, -f:] *= np.linspace(1, 0, f) ** 1.3
        for _ in range(4): x = limiter(x * 10 ** ((-14.5 - loudness(x)) / 20))   # the level that the social apps expect
        with wave.open(path, 'wb') as w_: w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((x.T * 32767).astype('<i2').tobytes())
        print(os.path.basename(path), round(s.n / SR, 2), 's ·', round(loudness(x), 1), 'LUFS · picco', round(20 * np.log10(np.abs(x).max()), 1), 'dB')

def loudness(x):   # integrated loudness (ITU-R BS.1770, with its two gates), in LUFS
    n = x.shape[1]; f = np.fft.rfftfreq(n, 1 / SR); z = np.exp(-2j * np.pi * f / SR); H = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z * z) / (1 - 1.69065929318241 * z + .73248077421585 * z * z) * (1 - 2 * z + z * z) / (1 - 1.99004745483398 * z + .99007225036621 * z * z)
    y = np.fft.irfft(np.fft.rfft(x, axis=1) * H, n, axis=1); w, h = int(.4 * SR), int(.1 * SR); p = np.array([(y[:, i:i + w] ** 2).mean(1).sum() for i in range(0, n - w, h)]); L = -.691 + 10 * np.log10(p + 1e-12); p = p[L > -70]; L = L[L > -70]; k = p[L > -.691 + 10 * np.log10(p.mean()) - 10]; return -.691 + 10 * np.log10(k.mean())
def limiter(x, top=.84):   # the peaks are held for a few thousandths of a second, without squashing the rest
    w = int(.004 * SR); m = np.maximum(np.abs(x).max(0), 1e-9); g = np.minimum(1, top / m); n = len(g) // w + 2; b = np.pad(g, (0, n * w - len(g)), constant_values=1).reshape(n, w).min(1); b = np.minimum(np.minimum(b, np.r_[b[1:], 1]), np.r_[1, b[:-1]])
    for i in range(1, n): b[i] = min(b[i], b[i - 1] + .012)   # it lets go slowly
    return np.clip(x * np.interp(np.arange(x.shape[1]), np.arange(n) * w + w / 2, b), -top, top)
def places(v): out, f = [], 0; [out.append((n, f, d)) or None for n, f, d in ((s[0], sum(q[1] for q in v[:i]), s[1]) for i, s in enumerate(v))]; return out
B = 15   # a beat
def common(mix, P):   # what every advert does: a breath at the cuts, the taps on the phone, the sounds of the scenes
    for i, (n, f, d) in enumerate(P):
        if i: mix.add(whoosh(.36, .28 if n.startswith('tele') else .2), f - 7, .5 * (-1) ** i, .15, True)
        if n == 'comizio': mix.add(crowd(d / 30 + .3, .7), f, 0, .4, True); mix.add(claps(d / 30 + .2, .45), f + 4, .2, .35, True)
        if n[8:] in ('ruota', 'pass', 'profilo'): [mix.add(bell(m, 1.4, .13), f + 2 + k * 3, -.4 + k * .27, .6, True) for k, m in enumerate((84, 88, 91, 96))]; mix.add(whoosh(.5, .4), f - 9, 0, .3, True)   # something new comes in
        if n.endswith('-ruota'): [mix.add(tick(.3), f + 6 + k * 4, .2, .2, True) for k in range(int((d - 10) / 4))]
        if n == 'stretta': mix.add(thud(.22), f + 14, 0, .2, True)
        if n == 'chiusura': mix.add(bell(79, 2.6, .28), f + 14, .1, .6, True); mix.add(bell(86, 2.4, .16), f + 20, -.2, .6, True)
        if n == 'v1-portone': mix.add(creak(1.4, .5), f + 12, 0, .6, True); mix.add(riser(1.8, .3), f + 14, 0, .5, True)
        if n == 'aula': mix.add(creak(.7, .4), f + 1, 0, .6, True); mix.add(claps(1.7, .3), f + 14, 0, .7, True)
def v1(mix, P):   # plucked strings and a double bass, a step that sneaks; the whole orchestra opens with the door
    F = {n: f for n, f, d in P}; end = P[-1][1]; add = mix.add
    add(whoosh(.24, .8, True), 1, 0, .1, True); add(thud(1.25), 7, 0, .4, True); add(slide(.12, .5), 9, 0, .2, True); add(thud(.5), 15, .1, .3, True); add(thud(.25), 19, -.1, .2, True)
    for k, m in enumerate((62, 65, 69)): add(pizz(m + 12, .5, .55), 28 + k * 7, -.4 + k * .4, .4)
    add(crowd(3.2, .5), 3, 0, .4, True); add(claps(1.5, .3), 50, 0, .4, True); add(timp(38, .9), 46, 0, .4); [add(brass(m, .7, .5), 46, p, .4) for m, p in ((62, -.4), (65, 0), (69, .4))]; add(crowd(4.5, .3), 294, 0, .4, True)   # the two parties cheer
    add(pizz(74, .5, .7), 52, 0, .4); [add(tick(.35), 58 + k * 8, 0, .3) for k in range(5)]; add(whoosh(.3, .6), 66, 0, .2, True); add(thud(.35), 76, 0, .2, True)
    prog = [(38, (62, 65, 69)), (38, (62, 65, 69)), (43, (62, 67, 70)), (45, (61, 64, 69)), (46, (62, 65, 70)), (43, (62, 67, 70)), (45, (61, 67, 69)), (45, (61, 64, 67))]; tune = (74, 77, 76, 74, 69, None, 70, 69, 67, 70, 69, 67, 64, None, 65, 61)
    f0 = P[1][1]; beats = (F['v1-portone'] - f0) // B
    for b in range(beats):
        f = f0 + b * B; root, ch = prog[(b // 4) % 8]; full = f >= F['tele-v1-regole']; more = f >= F['comizio']
        if b % 2 == 0: add(bass(root + (7 if b % 4 == 2 else 0), .42, .75), f, 0, .1)
        else: [add(pizz(m, .35, .3), f, .35, .3) for m in ch]
        if full or b % 8 < 6: n = tune[b % 16]; n and add(pizz(n, .5, .55), f, -.35, .35); n and b % 4 == 3 and add(pizz(n + 1, .3, .35), f + 7.5, -.35, .35)
        add(hat(.5), f + 7.5, .3, .05); add(brush(.8), f, -.2, .1) if b % 2 else None
        if full: add(kick(.6), f) if b % 4 in (0, 2) else add(snap(.5), f, .1, .25)
        if full and b % 4 == 0: [add(strings(m, 2.1, .32, .1), f, p, .4) for m, p in zip(ch, (-.5, 0, .5))]
        if more: add(hat(.35), f + 3.75, .3, .05); add(hat(.35), f + 11.25, .3, .05); b % 4 == 0 and add(strings(tune[b % 16] or 69, 1.0, .5, .05), f, .1, .4)
    g = F['v1-portone']; [add(strings(m, 4.2, .5, 1.4), g, p, .5) for m, p in ((38, 0), (50, -.3), (57, .3), (62, -.5), (65, .5), (69, 0))]; [add(timp(38, .35 + k * .05), g + k * B, 0, .3) for k in range(0, 8, 2)]; [add(tick(.3), g + k * B, 0, .4) for k in range(8)]; add(brass(62, .5, .3), g + 104, 0, .4)
    finale(mix, end, 38, (62, 66, 69, 74), (69, 74, 78, 81))
def finale(mix, f, root, chord, up):   # the same four notes close all the adverts: it is the sound of the brand
    mix.add(timp(root, 1), f, 0, .4); mix.add(bass(root, 1.4, .8), f); [mix.add(strings(m, 3.6, .42, .04), f, p, .5) for m, p in zip(chord, (-.6, -.2, .2, .6))]; [mix.add(brass(m, 1.3, .32), f, p, .45) for m, p in zip(chord[1:], (-.3, 0, .3))]
    for k, m in enumerate(up): mix.add(piano(m, 1.8, .6), f + 15 + k * 7.5, -.3 + k * .2, .5); mix.add(bell(m + 12, 1.6, .12), f + 15 + k * 7.5, .3 - k * .2, .6)
    mix.add(piano(root + 12, 2.4, .5), f + 45, 0, .5); mix.add(timp(root, .6), f + 45, 0, .4)
def v2(mix, P):   # knocks; then a piano that walks, and strings that grow at every door
    F = {n: f for n, f, d in P}; end = P[-1][1]; add = mix.add
    for k, f in enumerate((1, 6)): add(knock(1.2 + k * .15), f, .1, .3, True); add(knock(.5), f + 2, -.1, .3, True)
    add(thud(1.25), 13, 0, .5, True); add(creak(.35, .6), 14, -.4, .3, True); add(crowd(3.4, .8), 16, 0, .4, True); add(claps(3.0, .5), 24, 0, .4, True); add(timp(33, 1), 14, 0, .4); [add(brass(m, .5, .5), 14, p, .4) for m, p in ((57, -.4), (60, 0), (64, .4))]; add(timp(36, 1), 44, 0, .4); [add(brass(m, 1.3, .55), 44, p, .45) for m, p in ((60, -.4), (64, 0), (67, .4), (72, .1))]; [add(bell(m, 1.4, .25), 46 + k * 5, .3 - k * .2, .6) for k, m in enumerate((79, 84, 88, 91))]; [add(shutter(.8), f, p, .3, True) for f, p in ((25, -.6), (34, .5), (45, 0), (66, -.4), (84, .5), (104, -.3))]
    prog = [(45, (57, 60, 64)), (41, (57, 60, 65)), (48, (55, 60, 64)), (43, (55, 59, 62))]; tune = (76, None, 74, 72, 72, None, 69, 72, 67, None, 72, 74, 74, 71, 67, None); f0 = P[1][1]; stop, back = F['v2-crisi'], F['aula']
    for b in range((F['aula'] - f0) // B):
        f = f0 + b * B; root, ch = prog[(b // 4) % 4]; new = f < F['v2-consiglio']; lv = .85 if new else min(1, .35 + .65 * (f - f0) / (stop - f0))
        if stop <= f < back:   # the crisis: only the heart, and a held string
            add(timp(33, .5), f, 0, .3); add(timp(33, .3), f + 4, 0, .3); f == stop and [add(strings(m, (back - stop) / 30, .45, .6), f, p, .5) for m, p in ((45, 0), (52, -.3), (57, .3), (58, -.5), (64, .5))]; b % 2 or add(piano(69 + (b // 2) % 2, 1.2, .4), f, .3, .5); continue
        for k, m in enumerate((ch[0], ch[2], ch[1], ch[2])): add(piano(m, .7, .34 + .1 * lv), f + k * 3.75, -.2, .3)
        if b % 4 == 0: add(piano(root, 2, .6), f, 0, .3); add(bass(root - 12 if root > 45 else root, 1.8, .55), f); [add(strings(m + 12 * (lv > .8 and m > 58), 2.15, .2 + .3 * lv, .15), f, p, .45) for m, p in zip((root, *ch), (0, -.5, .1, .5))]
        n = tune[b % 16]; n and add(piano(n, 1.1, .55), f, .2, .4)
        if new or f >= F['tele-v2-scelta']: add(kick(.55), f) if b % 4 in (0, 2) else add(brush(1), f, .1, .2); add(hat(.35), f + 7.5, .3)
        if new or f >= F['tele-v2-scena']: b % 4 in (1, 3) and add(snap(.45), f, 0, .3); n and add(strings(n, .55, .4, .03), f, 0, .4)
    add(drop_power(.5), stop, 0, .3, True); add(riser(1.0, .5), back - 30, 0, .3, True); g = F['aula']; [add(strings(m, 2.3, .5, .3), g, p, .5) for m, p in ((43, 0), (55, -.4), (59, .4), (62, -.1), (67, .2))]; [add(timp(43, .3 + .1 * k), g + k * 7.5, 0, .3) for k in range(8)]
    finale(mix, end, 36, (60, 64, 67, 72), (67, 72, 76, 79))
def v3(mix, P):   # a light beat with a clock in it; it stops for a moment whenever somebody loses something
    F = {n: f for n, f, d in P}; end = P[-1][1]; add = mix.add
    [add(pizz(m, .4, .5), 1 + k * 5, .2 * k - .2, .3) for k, m in enumerate((72, 76, 79))]; add(slide(.35, .9), 14, .4, .2, True); add(whoosh(.35, .8, False), 18, .2, .2, True); add(thud(1.1), 30, 0, .3, True); add(slide(.4, .6), 44, -.2, .2, True); add(thud(.4), 57, 0, .2, True); [add(pizz(m, .35, .5), 62 + k * 6, 0, .3) for k, m in enumerate((67, 66, 65, 64))]; add(tick(.6), 90, 0, .3); add(timp(36, .8), 45, 0, .4); [add(brass(m, .5, .42), 45, p, .4) for m, p in ((60, -.4), (64, 0), (67, .4))]
    prog = [(48, (60, 64, 67, 70)), (45, (61, 64, 67, 69)), (50, (60, 62, 65, 69)), (43, (59, 62, 65, 67))]; tune = (79, 76, None, 72, 73, None, 76, None, 77, 74, None, 72, 71, None, 74, 77); f0 = P[1][1]; hold = F['v3-telefono']
    for b in range((hold - f0) // B):
        f = f0 + b * B; root, ch = prog[(b // 4) % 4]; full = f >= F['tele-v3-regole']; big = f >= F['tele-v3-corsa']; up = 2 if big else 0
        add(tick(.35 if b % 2 else .5), f, .4, .1); add(bass(root + up + (0, 4, 7, 9)[b % 4], .42, .7), f, 0, .08)
        if b % 2 or b % 4 == 2: [add(piano(m + up, .3, .28), f + (7.5 if b % 4 == 2 else 0), -.3, .2) for m in ch]
        if full: add(kick(.75), f) if b % 2 == 0 else add(snap(.65), f, 0, .2); add(hat(.6), f + 7.5, .3); b % 4 == 3 and add(kick(.5), f + 7.5); n = tune[b % 16]; n and add(bell(n + up, .5, .26), f, .3, .3); n and add(pizz(n + up, .4, .4), f, -.2, .3)
        if big: add(hat(.4), f + 3.75, .4); add(hat(.4), f + 11.25, .4); b % 4 == 0 and [add(strings(m + up + 12, 2.0, .2, .08), f, p, .4) for m, p in zip(ch, (-.5, -.2, .2, .5))]
    [add(tick(.6), hold + k * B, 0, .4) for k in range(7)]; add(buzz(1.1), hold + 17, 0, .1, True); add(buzz(.8), hold + 32, 0, .1, True); [add(pizz(m, .4, .5), hold + 45 + k * B, .2, .4) for k, m in enumerate((62, 65, 67))]; add(riser(.8, .5), hold + 80, 0, .3, True)
    finale(mix, end, 36, (60, 64, 67, 72), (67, 72, 76, 79))
def v4(mix, P):   # a music box in three; the orchestra comes in piece by piece, like the buildings
    F = {n: f for n, f, d in P}; end = P[-1][1]; add = mix.add
    for k, m in enumerate((79, 83, 86, 83, 79, 74)): add(bell(m, .9, .4), 1 + k * 5, .3, .5)
    add(slide(.8, 1.0), 5, .4, .2, True); add(thud(.6), 27, .5, .2, True); [add(knock(.3), 24 + k * 4, .5, .2, True) for k in range(3)]; add(slide(.8, .9), 33, -.3, .2, True); add(thud(.5), 50, -.5, .2, True); add(slide(.4, .5), 60, .1, .2, True); [add(knock(.2), 64 + k * 5, 0, .2, True) for k in range(3)]; [add(bell(m, .7, .3), 80 + k * 7, 0, .5) for k, m in enumerate((74, 79, 83))]
    add(timp(43, .8), 42, 0, .4); [add(brass(m, 1.0, .42), 42, p, .45) for m, p in ((59, -.4), (62, 0), (67, .4))]
    prog = [(43, (59, 62, 67)), (43, (59, 62, 67)), (40, (59, 64, 67)), (48, (60, 64, 67)), (45, (60, 64, 69)), (50, (57, 60, 66)), (43, (59, 62, 67)), (50, (57, 62, 66))]; tune = (83, None, 86, 83, 81, 79, 76, None, 79, 84, 83, 79, 81, None, 84, 78, 81, 86, 83, None, 79, 81, 78, 74); f0 = P[1][1]; stop, back = F['v4-buio'], F['tele-v4-ruota']
    for b in range((end - f0) // B):
        f = f0 + b * B; root, ch = prog[(b // 3) % 8]; s = f >= F['tele-v4-scelta']; o = f >= F['v4-timbro']; h = f >= back
        if stop <= f < back: add(timp(31, .5), f, 0, .3) if b % 2 == 0 else add(timp(31, .28), f - 10, 0, .3); f == stop and [add(strings(m, (back - stop) / 30, .42, .5), f, p, .5) for m, p in ((43, 0), (50, -.3), (55, .3), (58, -.5), (61, .5))]; b % 3 or add(bell(74 - b % 2, 1.2, .22), f, .3, .6); continue
        n = tune[b % 24]; n and add(bell(n, .8, .38 if not o else .26), f, .25, .45)
        if b % 3 == 0: add(bass(root, .7, .7), f); s and add(piano(root, 1, .35), f, 0, .3)
        else: [add(pizz(m, .3, .28), f, -.3, .3) for m in ch]
        if s: n and add(pizz(n - 12, .5, .5), f, -.1, .3); b % 3 and add(brush(.7), f, .2, .1)
        if o: b % 3 == 0 and ([add(strings(m, 1.6, .34, .08), f, p, .45) for m, p in zip(ch, (-.5, 0, .5))], add(kick(.5), f)); n and add(strings(n - 12, .6, .4, .03), f, .1, .4)
        if h: n and add(brass(n - 12, .42, .35), f, 0, .35); add(hat(.4), f + 7.5, .3); b % 3 == 0 and add(timp(root - 0, .4), f, 0, .3)
    add(stamp(1.1), F['v4-timbro'] + 7, 0, .3, True); [add(tick(.4), F['v4-timbro'] + 20 + k * 4, -.6 + k * .1, .4, True) for k in range(12)]; add(drop_power(1), stop + 3, 0, .3, True); [add(thud(.35), stop + 23 + k * 2, .5 - k, .3, True) for k in range(2)]; add(riser(1.0, .5), back - 30, 0, .3, True); add(thud(.4), F['v4-bandiera'] + 29, 0, .3, True); add(crowd(1.4, .3), F['v4-bandiera'] + 30, 0, .6, True)
    finale(mix, end, 43, (59, 62, 67, 71), (74, 79, 83, 86))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for (name, v), make in zip(VIDEO.items(), (v1, v2, v3, v4)):
        if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
        P = places(v); mix = Mix(sum(s[1] for s in v), v[0][1]); common(mix, P); make(mix, P); mix.done(os.path.join(out, name + '.wav'))
