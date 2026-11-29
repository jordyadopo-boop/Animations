# Moteur de rendu « AZERTY — Le Royaume de Briques ».
# Anime les images fixes : caméra 2.5D (carte de profondeur), particules, lumières, découpes,
# sous-titres bilingues FR/EN. Rendu parallèle -> ffmpeg.
# Usage : python3 render.py [--workers 4] [--stills 12.5,40] [--from 0 --to 30] [--out out/film_video.mp4]
import os, sys, math, argparse, subprocess, time
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from story import SCENES, FPS, W, H, XFADE, C, EN_NAME, timeline, beats, hop_path

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = lambda name, size: ImageFont.truetype(os.path.join(HERE, 'fonts', name), size)
STARTS, TOTAL = timeline()
SRC_W, SRC_H = 2752, 1536
BASE = W / SRC_W  # zoom 1 = largeur remplie

# ---------------------------------------------------------------- outils
def smooth(x):
    x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)

def ramp(t, a, b):
    return smooth((t - a) / (b - a)) if b != a else float(t >= a)

def pulse(t, t0, attack=0.04, decay=0.35):
    if t < t0: return 0.0
    d = t - t0
    return min(1.0, d / attack) * math.exp(-max(0, d - attack) / decay)

_cache = {}
def load(name):
    if name not in _cache:
        if name.startswith('cut/'):
            p = os.path.join(HERE, name)
            im = cv2.imread(p, cv2.IMREAD_UNCHANGED)
            if name.endswith('.jpg'): im = np.ascontiguousarray(im[..., ::-1])
            _cache[name] = im
        else:
            img = cv2.imread(os.path.join(HERE, 'assets', name + '.jpg'))[..., ::-1].copy()
            dep = cv2.imread(os.path.join(HERE, 'depth', name + '.png'), 0).astype(np.float32) / 255
            _cache[name] = (img, dep)
    return _cache[name]

UU, VV = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))

def blob(r):
    k = f'blob{r}'
    if k not in _cache:
        n = int(r * 3) * 2 + 1; y, x = np.mgrid[:n, :n] - n // 2
        _cache[k] = np.exp(-(x * x + y * y) / (2 * r * r)).astype(np.float32)
    return _cache[k]

def add_sprite(fr, x, y, spr, color, amt):
    """Ajoute (additif) un sprite mono-canal coloré en (x, y) écran."""
    h, w = spr.shape; x0, y0 = int(x) - w // 2, int(y) - h // 2
    a0, b0 = max(0, -y0), max(0, -x0); a1, b1 = min(h, H - y0), min(w, W - x0)
    if a1 <= a0 or b1 <= b0: return
    fr[y0 + a0:y0 + a1, x0 + b0:x0 + b1] += spr[a0:a1, b0:b1, None] * (np.array(color, np.float32) * amt)

def glow(fr, x, y, r, color, amt):
    if amt <= 0.003: return
    r = max(2, int(r))
    if r > 140:  # gros halo : calcul à basse résolution
        sc = r / 140; g = blob(140); n = int(g.shape[0] * sc) | 1
        add_sprite(fr, x, y, cv2.resize(g, (n, n)), color, amt)
    else:
        add_sprite(fr, x, y, blob(r), color, amt)

def paste_rgba(fr, x, y, rgba, alpha_mul=1.0):
    """Colle une image RGBA float (0-1) centrée en (x, y) écran."""
    h, w = rgba.shape[:2]; x0, y0 = int(round(x - w / 2)), int(round(y - h / 2))
    a0, b0 = max(0, -y0), max(0, -x0); a1, b1 = min(h, H - y0), min(w, W - x0)
    if a1 <= a0 or b1 <= b0: return
    s = rgba[a0:a1, b0:b1]; a = s[..., 3:4] * alpha_mul
    reg = fr[y0 + a0:y0 + a1, x0 + b0:x0 + b1]
    reg *= (1 - a); reg += s[..., :3] * a

# ---------------------------------------------------------------- caméra
def cam_at(sc, t):
    ks = sc['cam']
    if t <= ks[0][0]: return ks[0][1:]
    for a, b in zip(ks, ks[1:]):
        if t <= b[0]:
            e = smooth((t - a[0]) / (b[0] - a[0]))
            return tuple(a[i] + (b[i] - a[i]) * e for i in range(1, 8))
    return ks[-1][1:]

class Cam:
    def __init__(self, z, cx, cy, px, py, kz, roll, shake=(0, 0, 0)):
        self.s = BASE * z; self.cx = cx * SRC_W + shake[0]; self.cy = cy * SRC_H + shake[1]
        self.px, self.py, self.kz = px, py, kz; r = math.radians(roll + shake[2])
        self.cr, self.sr = math.cos(r), math.sin(r)
        # garde le cadre dans l'image
        hw, hh = W / 2 / self.s, H / 2 / self.s
        self.cx = min(max(self.cx, hw + 4), SRC_W - hw - 4); self.cy = min(max(self.cy, hh + 4), SRC_H - hh - 4)

    def maps(self, dep):
        du, dv = (UU - W / 2) / self.s, (VV - H / 2) / self.s
        X0 = self.cx + du * self.cr - dv * self.sr; Y0 = self.cy + du * self.sr + dv * self.cr
        d = cv2.remap(dep, X0 * (dep.shape[1] / SRC_W), Y0 * (dep.shape[0] / SRC_H), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) - 0.5
        f = 1 - self.kz * d
        return self.cx + (X0 - self.cx) * f + d * self.px, self.cy + (Y0 - self.cy) * f + d * self.py

    def to_screen(self, x, y, d=0.5):
        d -= 0.5; f = 1 - self.kz * d
        X0 = self.cx + (x - d * self.px - self.cx) / f; Y0 = self.cy + (y - d * self.py - self.cy) / f
        dx, dy = X0 - self.cx, Y0 - self.cy
        return W / 2 + (dx * self.cr + dy * self.sr) * self.s, H / 2 + (-dx * self.sr + dy * self.cr) * self.s

def depth_at(dep, x, y):
    return float(dep[int(min(dep.shape[0] - 1, y * dep.shape[0] / SRC_H)), int(min(dep.shape[1] - 1, x * dep.shape[1] / SRC_W))])

# ---------------------------------------------------------------- particules (sans état : position = f(t))
def particles(fr, t, seed, n, area, vel, size, color, life=6.0, amt=1.0, twinkle=0.0, sway=0.0, fade_in=0.0):
    rng = np.random.default_rng(seed)
    x0 = rng.uniform(area[0], area[2], n); y0 = rng.uniform(area[1], area[3], n)
    vx = vel[0] * rng.uniform(.6, 1.4, n); vy = vel[1] * rng.uniform(.6, 1.4, n)
    sz = rng.uniform(size[0], size[1], n); ph = rng.uniform(0, life, n); tw = rng.uniform(0, 6.28, n)
    k = (t + ph) % life; a = np.sin(np.pi * k / life) ** 0.6 * amt * min(1.0, t / fade_in if fade_in else 1)
    if twinkle: a = a * (1 - twinkle + twinkle * (0.5 + 0.5 * np.sin(t * 5 + tw)))
    xs = x0 + vx * k + sway * np.sin(t * 1.3 + tw) * 20; ys = y0 + vy * k
    for i in range(n):
        glow(fr, xs[i], ys[i], sz[i], color, a[i])

def sparks_burst(fr, t, t0, seed, cx, cy, n, speed, color, life=1.6, grav=0.0, size=(2, 5)):
    if t < t0 or t > t0 + life: return
    rng = np.random.default_rng(seed); k = t - t0
    ang = rng.uniform(0, 6.283, n); sp = speed * rng.uniform(.3, 1, n); sz = rng.uniform(*size, n)
    a = (1 - k / life) ** 1.5
    for i in range(n):
        glow(fr, cx + math.cos(ang[i]) * sp[i] * k, cy + math.sin(ang[i]) * sp[i] * k + grav * k * k, sz[i], color, a)

def debris(fr, t, seed, n, origin, dirx, speed, color, life=1.4, t0=0.0, period=None, grav=900, size=(5, 14)):
    """Éclats de briques (petits carrés) projetés."""
    rng = np.random.default_rng(seed)
    ang = rng.normal(0, .55, n) + (0 if dirx > 0 else math.pi) - .5 * dirx
    sp = speed * rng.uniform(.3, 1, n); sz = rng.uniform(*size, n); off = rng.uniform(0, life, n)
    cols = np.array(color, np.float32)
    for i in range(n):
        k = ((t - t0 + off[i]) % (period or life)) if period else (t - t0)
        if k < 0 or k > life: continue
        x = origin[0] + math.cos(ang[i]) * sp[i] * k; y = origin[1] + math.sin(ang[i]) * sp[i] * k + grav * k * k / 2
        s = int(sz[i]); x0, y0 = int(x), int(y)
        if 0 <= x0 < W - s and 0 <= y0 < H - s:
            sh = 0.55 + 0.45 * ((i * 37) % 10) / 10
            fr[y0:y0 + s, x0:x0 + s] = fr[y0:y0 + s, x0:x0 + s] * 0.2 + cols * sh * 0.8

# ---------------------------------------------------------------- textes
def keycap(ch, size=150):
    k = f'key{ch}{size}'
    if k in _cache: return _cache[k]
    pad = 30; im = Image.new('RGBA', (size + pad * 2, size + pad * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([pad + 6, pad + 12, pad + size + 6, pad + size + 12], 22, fill=(0, 0, 0, 150))
    im = im.filter(ImageFilter.GaussianBlur(8)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([pad, pad, pad + size, pad + size], 22, fill=(28, 30, 36, 255))
    d.rounded_rectangle([pad + 12, pad + 8, pad + size - 12, pad + size - 22], 18, fill=(48, 51, 60, 255))
    f = FONT('SourceSans3-ExtraBold.ttf', int(size * .52))
    d.text((pad + size / 2, pad + size / 2 - 8), ch, font=f, fill=(238, 240, 245, 255), anchor='mm')
    a = np.asarray(im).astype(np.float32) / 255; a[..., :3] *= 1; _cache[k] = a
    return a

def text_rgba(lines, glow_col=None):
    """lines : [(texte, police, taille, couleur, espacement)] -> RGBA float centré."""
    key = ('txt', tuple(lines), glow_col)
    if key in _cache: return _cache[key]
    fonts = [FONT(f, s) for _, f, s, _, _ in lines]
    hs = [int(s * 1.25) for _, _, s, _, _ in lines]
    wd = max(int(fn.getlength(tx)) + int(sp * len(tx)) for (tx, _, _, _, sp), fn in zip(lines, fonts)) + 120
    ht = sum(hs) + 120
    im = Image.new('RGBA', (wd, ht), (0, 0, 0, 0)); sh = Image.new('RGBA', (wd, ht), (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(im), ImageDraw.Draw(sh); y = 60
    for (tx, _, s, col, sp), fn, hh in zip(lines, fonts, hs):
        tw = fn.getlength(tx) + sp * len(tx); x = (wd - tw) / 2
        for ch in tx:
            ds.text((x, y), ch, font=fn, fill=(0, 0, 0, 230)); d.text((x, y), ch, font=fn, fill=tuple(col) + (255,))
            x += fn.getlength(ch) + sp
        y += hh
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    if glow_col:
        g = Image.new('RGBA', (wd, ht), tuple(glow_col) + (0,)); g.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(14)))
        sh = Image.alpha_composite(sh, g)
    out = np.asarray(Image.alpha_composite(sh, im)).astype(np.float32) / 255
    _cache[key] = out
    return out

def wrap(text, font, maxw):
    words, lines, cur = text.split(' '), [], ''
    for w_ in words:
        tst = (cur + ' ' + w_).strip()
        if font.getlength(tst) > maxw and cur: lines.append(cur); cur = w_
        else: cur = tst
    return lines + [cur]

def subtitle(name, fr, en):
    key = ('sub', name, fr, en)
    if key in _cache: return _cache[key]
    fN, fF, fE = FONT('Cinzel-Bold.ttf', 29), FONT('SourceSans3-SemiBold.ttf', 46), FONT('SourceSans3-Italic.ttf', 35)
    rows = [(f'{name}' + (f'  ·  {EN_NAME[name]}' if name in EN_NAME else ''), fN, C.get(name, (255, 255, 255)), 4, 40)]
    rows += [(l, fF, (255, 255, 255), 0, 54) for l in wrap(fr, fF, 1500)]
    rows += [(l, fE, (200, 214, 232), 0, 42) for l in wrap(en, fE, 1500)]
    wd, ht = 1700, sum(r[4] for r in rows) + 40
    im = Image.new('RGBA', (wd, ht), (0, 0, 0, 0)); sh = Image.new('RGBA', (wd, ht), (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(im), ImageDraw.Draw(sh); y = 16
    for tx, fn, col, sp, hh in rows:
        tw = fn.getlength(tx) + sp * len(tx); x = (wd - tw) / 2
        if sp:
            for ch in tx:
                ds.text((x, y), ch, font=fn, fill=(0, 0, 0, 255)); d.text((x, y), ch, font=fn, fill=tuple(col) + (255,)); x += fn.getlength(ch) + sp
        else:
            for ox, oy in ((0, 0), (2, 2)):
                ds.text((x + ox, y + oy), tx, font=fn, fill=(0, 0, 0, 255), stroke_width=3, stroke_fill=(0, 0, 0, 255))
            d.text((x, y), tx, font=fn, fill=tuple(col) + (255,))
        y += hh
    sh = sh.filter(ImageFilter.GaussianBlur(5))
    out = np.asarray(Image.alpha_composite(sh, Image.alpha_composite(sh, im))).astype(np.float32) / 255
    _cache[key] = out
    return out

# ---------------------------------------------------------------- étalonnage global
_vig = None
def finish(fr, t_abs):
    global _vig
    if _vig is None:
        r = np.sqrt(((UU - W / 2) / (W / 2)) ** 2 * 0.8 + ((VV - H / 2) / (H / 2)) ** 2 * 0.9)
        _vig = (1 - 0.42 * np.clip(r - 0.35, 0, 1) ** 1.6)[..., None].astype(np.float32)
        rng = np.random.default_rng(7); _cache['grain'] = rng.normal(0, 1, (H + 64, W + 64)).astype(np.float32)
    fr *= _vig
    g = _cache['grain']; k = int(t_abs * FPS) * 7919
    ox, oy = k % 64, (k // 64) % 64
    fr += g[oy:oy + H, ox:ox + W, None] * 0.018
    return fr

def grade(fr, sat=1.0, gain=(1, 1, 1), lift=0.0, contrast=1.0):
    if sat != 1.0:
        l = fr.mean(axis=2, keepdims=True); fr[:] = l + (fr - l) * sat
    if contrast != 1.0: fr[:] = (fr - 0.5) * contrast + 0.5
    if gain != (1, 1, 1): fr *= np.array(gain, np.float32)
    if lift: fr += lift
    return fr

# ---------------------------------------------------------------- scènes
def base_render(sc, t, shake=(0, 0, 0), img=None, dep=None, cam_t=None):
    im0, dp0 = load(sc['img'])
    img = im0 if img is None else img; dep = dp0 if dep is None else dep
    cam = Cam(*cam_at(sc, t if cam_t is None else cam_t), shake=shake)
    mx, my = cam.maps(dep)
    fr = cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32) / 255
    return fr, cam, dep

def shake_at(t, amp, seed=0, freq=9.0):
    if amp <= 0: return (0, 0, 0)
    n = lambda o: math.sin(t * freq * 1.7 + o) * .5 + math.sin(t * freq * 3.1 + o * 2) * .3 + math.sin(t * freq * 5.3 + o * 3) * .2
    return (amp * n(seed), amp * n(seed + 10) * .7, amp * 0.02 * n(seed + 20))

def sc_titre(sc, t):
    fr, cam, dep = base_render(sc, t)
    sig = 14 * (1 - ramp(t, 5, 10)) + 1
    fr = cv2.GaussianBlur(fr, (0, 0), sig)
    fr *= 0.35 + 0.25 * ramp(t, 0, 4)
    particles(fr, t, 11, 70, (0, -50, W, H), (6, 40), (2, 5), (1, .95, .9), life=8, amt=.5, twinkle=.4)
    word = 'AZERTY'; size = 150; gap = 172; x0 = W / 2 - gap * 2.5
    for i, ch in enumerate(word):
        t0 = 1.2 + i * .55
        if t < t0 - .25: continue
        p = (t - (t0 - .25)) / .25
        y = H * .40 - (1 - min(1, p)) * 260 if p < 1 else H * .40 - abs(math.sin((t - t0) * 9)) * 18 * math.exp(-(t - t0) * 5)
        glow(fr, x0 + i * gap, H * .40 + 30, 110, (1, .8, .45), .35 * pulse(t, t0, .02, .6) + .08 * ramp(t, 4.6, 6))
        paste_rgba(fr, x0 + i * gap, y, keycap(ch, size), min(1, p * 2))
    glow(fr, W / 2, H * .40, 700, (1, .75, .4), .25 * pulse(t, 4.7, .05, 1.2))
    a = ramp(t, 5.0, 6.5)
    if a > 0:
        paste_rgba(fr, W / 2, H * .62, text_rgba(((
            'LE ROYAUME DE BRIQUES', 'Cinzel-Black.ttf', 64, (240, 215, 160), 10),), (255, 190, 90)), a)
        paste_rgba(fr, W / 2, H * .71, text_rgba((('THE BRICK KINGDOM', 'Cinzel-Bold.ttf', 34, (200, 210, 225), 12),)), ramp(t, 5.8, 7.2))
    fade = ramp(t, 0, 1.2)
    return fr * fade

def sc_plaine(sc, t):
    fl = 1 - .35 * pulse(t, 21.6, .02, .12) - .45 * pulse(t, 22.2, .02, .2)
    fr, cam, dep = base_render(sc, t)
    fr *= fl
    grade(fr, gain=(1.0, 1.0, 1.06))
    # lampe : faisceau doré
    glow(fr, *cam.to_screen(2200, -150, .2), 900 * cam.s, (1, .8, .45), .18 * fl)
    particles(fr, t, 1, 90, (900, 0, W, 800), (-10, 18), (1.5, 4), (1, .85, .55), life=7, amt=.55 * fl, twinkle=.5, sway=1)
    # neige
    particles(fr, t, 2, 160, (-100, -100, W + 100, H), (12, 70), (1.5, 3.5), (.95, .97, 1), life=14, amt=.55, sway=1.5)
    particles(fr, t, 3, 14, (0, -200, W, H), (20, 110), (8, 16), (.9, .93, 1), life=9, amt=.18, sway=2)
    # le curseur : respiration puis battements
    bt = beats(14.0, 8, 1.0)
    p = 0.45 + 0.25 * math.sin(t * 2.2) if t < 14 else 0.35 + max(pulse(t, b, .03, .3) for b in bt)
    if t > 21.6: p *= fl
    x, y = cam.to_screen(672, 960, depth_at(dep, 672, 960))
    glow(fr, x, y, 70 * cam.s / BASE, (.45, .8, 1), .55 * p)
    glow(fr, x, y, 220 * cam.s / BASE, (.3, .6, 1), .22 * p)
    return fr

def sc_conseil(sc, t):
    im0, dp0 = load(sc['img'])
    bg = load('cut/02_bg.jpg'); mk = load('cut/02_mask.png')
    if 'dz' not in _cache:  # champ de dissolution : queue d'abord, puis la pointe
        ys, xs = np.nonzero(mk > 128); x0, x1 = xs.min(), xs.max()
        rng = np.random.default_rng(5); nz = cv2.GaussianBlur(rng.random(mk.shape).astype(np.float32), (0, 0), 6)
        nz = (nz - nz.min()) / (nz.max() - nz.min())
        F = np.clip((np.arange(mk.shape[1])[None, :] - x0) / (x1 - x0), 0, 1).astype(np.float32)
        _cache['dz'] = (1 - F) * .65 + nz * .35  # haute valeur = disparaît en dernier
        idx = rng.choice(len(xs), 700, replace=False); _cache['dz_pts'] = (xs[idx], ys[idx], _cache['dz'][ys[idx], xs[idx]])
        _cache['dz_box'] = (max(0, ys.min() - 10), ys.max() + 10, max(0, x0 - 10), x1 + 10)
    p = 0.08 + 0.92 * ramp(t, 3.0, 20.0) * 1.08 if t > 3 else 0.0
    a0, a1, b0, b1 = _cache['dz_box']; img = im0.copy()
    if p > 0:
        F = _cache['dz'][a0:a1, b0:b1]; alive = np.clip((F - p) / 0.04, 0, 1) * (mk[a0:a1, b0:b1] / 255.0)
        rim = np.clip(1 - np.abs(F - p) / 0.02, 0, 1) * (mk[a0:a1, b0:b1] / 255.0)
        reg = im0[a0:a1, b0:b1] * (alive[..., None]) + bg[a0:a1, b0:b1] * (1 - alive[..., None])
        reg += rim[..., None] * np.array([120, 170, 230]) * .6 * (p < 1)
        img[a0:a1, b0:b1] = np.clip(reg, 0, 255).astype(np.uint8)
    fr, cam, dep = base_render(sc, t, img=img)
    grade(fr, gain=(.95, 1.0, 1.08))
    glow(fr, *cam.to_screen(1376, 40, .3), 500 * cam.s, (.6, .75, 1), .16)
    particles(fr, t, 21, 70, (0, 0, W, H), (-6, 14), (1.5, 3.5), (.75, .85, 1), life=9, amt=.35, twinkle=.4)
    # poussière du curseur emportée par le vent
    xs, ys, Fv = _cache['dz_pts']
    for i in range(0, len(xs)):
        tb = 3.0 + (Fv[i] / 1.08 - 0.08 / 1.08) / 0.92 * 17.0  # instant où ce point se désagrège
        k = t - tb
        if 0 < k < 3.5:
            sx, sy = xs[i] + 90 * k + 25 * k * k, ys[i] - 55 * k - 6 * math.sin(k * 3 + i)
            X, Y = cam.to_screen(sx, sy, .62)
            glow(fr, X, Y, 1.6 + (i % 3), (.8, .85, .95), .7 * (1 - k / 3.5))
    # coup de bouclier
    glow(fr, *cam.to_screen(940, 760, .6), 160, (1, .85, .4), .5 * pulse(t, 19.2, .02, .35))
    return fr

def sc_espace(sc, t):
    bg = load('cut/03_bg.jpg'); dbg = load('cut/03_depth.png').astype(np.float32) / 255
    spr = load('cut/03_fig.png'); pos = (1380, 140)
    fr, cam, dep = base_render(sc, t, img=bg, dep=dbg)
    grade(fr, gain=(1.03, 1.0, 1.0))
    glow(fr, *cam.to_screen(350, 60, .2), 800 * cam.s, (1, .75, .4), .25)
    particles(fr, t, 31, 110, (0, 0, W, H), (8, -10), (1.5, 4.5), (1, .8, .5), life=8, amt=.55, twinkle=.5, sway=1)
    dx, dy, ang, ph = hop_path(sc['hops'], t)
    h, w = spr.shape[:2]; cxs, cys = pos[0] + w / 2 + dx, pos[1] + h / 2 + dy
    X, Y = cam.to_screen(cxs, cys, .55)
    k = cam.s * 1.0
    if 'figf' not in _cache:
        f = spr.astype(np.float32) / 255; f = np.dstack([f[..., 2::-1], f[..., 3]]); _cache['figf'] = f
    f = _cache['figf']; nw, nh = int(w * k), int(h * k)
    M = cv2.getRotationMatrix2D((nw / 2, nh / 2), ang, 1.0)
    sp = cv2.warpAffine(cv2.resize(f, (nw, nh), interpolation=cv2.INTER_AREA), M, (nw, nh), flags=cv2.INTER_LINEAR)
    # traînée lumineuse pendant le saut
    if ph >= 0:
        for j in range(6):
            tt = t - j * 0.04; ddx, ddy, _, pp = hop_path(sc['hops'], tt)
            Xj, Yj = cam.to_screen(pos[0] + w / 2 + ddx, pos[1] + h / 2 + ddy, .55)
            glow(fr, Xj, Yj, 40 * k, (1, .55, .2), .07 * (1 - j / 6))
    paste_rgba(fr, X, Y, sp)
    for hp in sc['hops']:
        dx2, dy2, _, _ = hop_path(sc['hops'], hp + .76)
        Xl, Yl = cam.to_screen(pos[0] + w / 2 + dx2, pos[1] + h + dy2 - 20, .55)
        sparks_burst(fr, t, hp + .74, int(hp * 10), Xl, Yl, 22, 160, (1, .75, .4), life=.7, grav=200)
    return fr

def sc_grand_a(sc, t):
    sh = shake_at(t, 7 * (pulse(t, 11.0, .05, 1.8) + .8 * pulse(t, 15.8, .05, 1.5)), 4, 14)
    fr, cam, dep = base_render(sc, t, shake=sh)
    grade(fr, gain=(1.02, .98, 1.05))
    red = .22 * (pulse(t, 11.0, .05, 1.2) + .8 * pulse(t, 15.8, .05, 1.0))
    if red > 0.005: fr[..., 0] += red * .8; fr[..., 1:] *= 1 - red * .6
    glow(fr, *cam.to_screen(150, 40, .2), 700 * cam.s, (1, .8, .45), .2)
    xa, ya = cam.to_screen(975, 490, .7)
    g = .3 + .5 * ramp(t, 1, 5) * (1 - .6 * ramp(t, 5.2, 6.5)) + .2 * math.sin(t * 3)
    glow(fr, xa, ya, 70 * cam.s / BASE, (1, .9, .4), .5 * g)
    glow(fr, *cam.to_screen(1550, 650, .5), 380 * cam.s / BASE, (1, .85, .5), .35 * pulse(t, 5.0, .1, .9))
    sparks_burst(fr, t, 5.0, 4, xa, ya, 40, 280, (1, .85, .4), life=1.4)
    particles(fr, t, 41, 80, (0, 0, W, H), (5, -12), (1.5, 4), (.9, .8, 1), life=9, amt=.45, twinkle=.5)
    if t > 11: debris(fr, t, 42, 20, cam.to_screen(2250, 1300, .8), 1, 260, (.25, .24, .24), life=1.2, t0=11.0, grav=700)
    return fr

def sc_demolition(sc, t):
    slow = ramp(t, 10.2, 11.2)
    hit = 0.0
    for c in (6.0, 9.3): hit += pulse(t, c, .02, .5)
    jack = (1.0 <= t <= 4.5) or (7.8 <= t <= 9.3)
    sh = shake_at(t, (5 if jack else 0) * (1 - slow) + 16 * hit * (1 - slow), 1, 22)
    fr, cam, dep = base_render(sc, t, shake=sh)
    grade(fr, gain=(1.03, 1.0, .96), contrast=1.04)
    glow(fr, *cam.to_screen(450, 0, .2), 700 * cam.s, (1, .8, .45), .22)
    # temps ralenti : les particules avancent lentement
    tp = t if t < 10.2 else 10.2 + (t - 10.2) * 0.15
    jx, jy = cam.to_screen(620, 950, .75)
    if jack or t > 10.2:
        debris(fr, tp, 51, 45, (jx, jy), -1, 650, (.42, .40, .38), life=1.1, period=1.1, grav=800, size=(4, 12))
        particles(fr, tp, 52, 50, (jx - 400, jy - 300, jx + 50, jy + 100), (-60, -30), (6, 18), (.75, .65, .5), life=3, amt=.25)
    bx, by = cam.to_screen(2300, 680, .75)
    for c, sd in ((6.0, 53), (9.3, 54)):
        if tp >= c: debris(fr, tp, sd, 70, (bx, by), 1, 900, (.75, .15, .12), life=1.6, t0=c, grav=900, size=(5, 16))
        sparks_burst(fr, tp, c, sd, bx, by, 30, 500, (1, .7, .4), life=.6)
    particles(fr, t, 55, 90, (0, 0, W, H), (10, -6), (1.5, 4), (1, .85, .6), life=7, amt=.5, twinkle=.3)
    if slow > 0: grade(fr, sat=1 - .25 * slow, gain=(1 + .04 * slow, 1, 1 - .03 * slow))
    return fr

def sc_mages(sc, t):
    fr, cam, dep = base_render(sc, t)
    grade(fr, gain=(.98, 1.0, 1.05))
    hx, hy = cam.to_screen(1350, 770, .6)
    burst = pulse(t, 22.0, .03, .6)
    hp = (.5 + .2 * math.sin(t * 4) + .3 * ramp(t, 9, 14)) * (1 - ramp(t, 22.0, 22.3))
    glow(fr, hx, hy, 260 * cam.s / BASE, (.4, .9, 1), .35 * hp)
    glow(fr, hx + 160 * cam.s / BASE, hy, 200 * cam.s / BASE, (1, .8, .3), .3 * hp)
    glow(fr, hx, hy, 600 * cam.s / BASE, (1, .85, .5), .8 * burst)
    sparks_burst(fr, t, 22.0, 61, hx, hy, 160, 700, (1, .85, .45), life=2.0, grav=120, size=(2, 6))
    # étincelles en spirale autour de l'hologramme
    for i in range(40):
        a = t * 1.3 + i * .157; r = (120 + 60 * math.sin(i * 1.7 + t)) * cam.s / BASE
        glow(fr, hx + math.cos(a) * r * 1.6, hy + math.sin(a) * r * .5 - 40, 2.5, (.5, .95, 1), .45 * hp)
    glow(fr, *cam.to_screen(965, 445, .7), 60 * cam.s / BASE, (.3, .55, 1), .5 + .25 * math.sin(t * 5))
    for xx in (1590, 1790): glow(fr, *cam.to_screen(xx, 455, .5), 45 * cam.s / BASE, (.75, .3, 1), .4 + .2 * math.sin(t * 3 + xx))
    glow(fr, *cam.to_screen(2190, 950, .7), 40 * cam.s / BASE, (1, .75, .3), .4 + .2 * math.sin(t * 2.5))
    # copier / coller : flash bleu
    for c in (18.4, 20.2): glow(fr, *cam.to_screen(965, 445, .7), 300 * cam.s / BASE, (.4, .65, 1), .35 * pulse(t, c, .03, .4))
    particles(fr, t, 62, 120, (0, 0, W, H), (0, -20), (1.5, 4), (.55, .85, 1), life=8, amt=.5, twinkle=.6, sway=1)
    return fr

def sc_accents(sc, t):
    fr, cam, dep = base_render(sc, t)
    glow(fr, *cam.to_screen(2700, 150, .2), 900 * cam.s, (1, .8, .35), .22)
    particles(fr, t, 71, 26, (-100, -200, W + 100, H * .7), (0, 60), (7, 15), (1, .8, .3), life=10, amt=.28, sway=1)
    particles(fr, t, 72, 140, (0, 0, W, H), (-4, 18), (1.5, 4), (1, .85, .45), life=8, amt=.6, twinkle=.7)
    xs = [490, 900, 1280, 1700, 2120]
    for i, xx in enumerate(xs):
        k = .25 + .2 * math.sin(t * 2 + i)
        if t < 6: k += .5 * pulse(t, 2.0 + i * .7, .05, .6)
        glow(fr, *cam.to_screen(xx, 1000, .7), 90 * cam.s / BASE, (1, .82, .35), .3 * k)
    # le point d'interrogation qui hésite
    a = ramp(t, 17.8, 18.4)
    if a > 0:
        q = text_rgba((('?', 'Cinzel-Black.ttf', 150, (255, 215, 110), 0),), (255, 170, 60))
        ang = 12 * math.sin((t - 17.8) * 3.5); M = cv2.getRotationMatrix2D((q.shape[1] / 2, q.shape[0] / 2), ang, 1)
        qq = cv2.warpAffine(q, M, (q.shape[1], q.shape[0]))
        paste_rgba(fr, W * .5 + 30 * math.sin((t - 17.8) * 2), H * .2 + 10 * math.sin(t * 3), qq, a)
    return fr

def sc_fleches(sc, t):
    fr, cam, dep = base_render(sc, t)
    grade(fr, gain=(.96, 1.02, 1.04))
    hp = .55 + .25 * math.sin(t * 2.4) + .3 * pulse(t, 7.0, .1, 1.5)
    ep = .55 + .25 * math.sin(t * 2.4 + 2) + .3 * pulse(t, 11.3, .1, 1.5)
    glow(fr, *cam.to_screen(470, 330, .6), 260 * cam.s / BASE, (.3, 1, .9), .3 * hp)
    glow(fr, *cam.to_screen(2230, 170, .3), 240 * cam.s / BASE, (.3, 1, .95), .3 * ep)
    glow(fr, *cam.to_screen(2200, 560, .3), 200 * cam.s / BASE, (.3, .9, 1), .25 * ep)
    for i, xx in enumerate((495, 950, 1525, 1800)):
        yy = 640 if i < 2 else 600
        glow(fr, *cam.to_screen(xx, yy, .6), 35 * cam.s / BASE, (.4, 1, 1), .35 + .3 * pulse(t, 1.5 + i * .9, .05, .5))
    particles(fr, t, 81, 120, (0, 0, W, H), (6, -14), (1.5, 4), (.4, 1, .9), life=8, amt=.5, twinkle=.6, sway=1)
    return fr

def sc_fkeys(sc, t):
    fz = sc['flash']
    frozen = fz <= t < fz + 1.1
    te = fz if frozen else t
    fr, cam, dep = base_render(sc, te)
    grade(fr, gain=(1.03, 1.0, .97))
    glow(fr, *cam.to_screen(2600, 100, .2), 900 * cam.s, (1, .78, .4), .22)
    fl = .6 + .25 * math.sin(te * 13) * math.sin(te * 7.3) + .15 * math.sin(te * 29)
    glow(fr, *cam.to_screen(832, 722, .7), 110 * cam.s / BASE, (1, .7, .3), .55 * fl)
    glow(fr, *cam.to_screen(832, 722, .7), 340 * cam.s / BASE, (1, .6, .25), .18 * fl)
    lx, ly = cam.to_screen(2205, 620, .6)
    glow(fr, lx, ly, 90 * cam.s / BASE, (.9, .95, 1), .4 + .2 * math.sin(te * 2))
    for j, col in enumerate(((1, .3, .3), (1, .8, .2), (.3, 1, .4), (.3, .6, 1), (.7, .3, 1))):  # arc-en-ciel
        a = te * .8 + j * .25
        glow(fr, lx - 260 * math.cos(a) - j * 30, ly + 120 * math.sin(a), 30, col, .12)
    particles(fr, te, 91, 110, (0, 0, W, H), (-6, -12), (1.5, 4), (1, .8, .45), life=8, amt=.55, twinkle=.5)
    if frozen:
        k = t - fz; grade(fr, sat=.7)
        fr[:] = fr * (1 - math.exp(-k * 8)) + math.exp(-k * 8)
        b = int(28 * (1 - ramp(k, .6, 1.1)))
        if b > 0: fr[:b] = 1; fr[-b:] = 1; fr[:, :b] = 1; fr[:, -b:] = 1
    return fr

def sc_ombre(sc, t):
    amp = 3 + 6 * ramp(t, 0, 8) + 10 * max(pulse(t, c, .03, .6) for c in (3.0, 6.5, 10.6, 17.2)) + 6 * ramp(t, 8.4, 9) * (1 - ramp(t, 18, 21))
    fr, cam, dep = base_render(sc, t, shake=shake_at(t, amp, 7, 11))
    grade(fr, contrast=1.06, gain=(1.05, .95, .95))
    pr = .5 + .5 * math.sin(t * 5)
    for (x, y) in ((1328, 330), (1486, 330), (919, 360), (977, 360), (1745, 362), (1851, 362)):
        X, Y = cam.to_screen(x, y, .7)
        glow(fr, X, Y, 22 * cam.s / BASE, (1, .1, .05), .9); glow(fr, X, Y, 70 * cam.s / BASE, (1, .15, .05), .35 * pr)
    for x, y in ((454, 358), (2490, 385)):
        glow(fr, *cam.to_screen(x, y, .4), 300 * cam.s / BASE, (1, .1, .05), .12 + .12 * (math.sin(t * 17) > .3))
    debris(fr, t, 101, 50, (W / 2, H * .45), 1, 700, (.12, .1, .1), life=1.8, period=1.8, grav=200, size=(8, 30))
    debris(fr, t, 102, 50, (W / 2, H * .45), -1, 700, (.18, .06, .06), life=1.8, period=1.8, grav=200, size=(8, 30))
    particles(fr, t, 103, 90, (0, 0, W, H), (0, -40), (1.5, 4), (1, .25, .1), life=5, amt=.6, twinkle=.4)
    for c in (9.0, 12.0, 14.5):  # glitch « fin de tâche »
        g = 1 - ramp(t, c + .05, c + .45) if t >= c else 0
        if g > 0:
            rng = np.random.default_rng(int(t * 30))
            for _ in range(7):
                y0 = int(rng.integers(0, H - 60)); hh = int(rng.integers(8, 60)); sft = int(rng.integers(-80, 80) * g)
                fr[y0:y0 + hh] = np.roll(fr[y0:y0 + hh], sft, axis=1)
            fr[..., 0] = np.roll(fr[..., 0], int(12 * g), axis=1); fr[..., 2] = np.roll(fr[..., 2], -int(12 * g), axis=1)
            fr[::3] *= 1 - .3 * g
    fr *= 1 - .45 * ramp(t, 17.5, 21)
    return fr

def sc_extinction(sc, t):
    fr, cam, dep = base_render(sc, t)
    dark = ramp(t, 3.5, 8.2)
    grade(fr, sat=1 - .7 * ramp(t, 1, 6), gain=(.9, .95, 1.05))
    fr *= (1 - dark) * .85
    bt = beats(0.3, 5, 1.0, 1.5)
    p = max(pulse(t, b, .03, .35) for b in bt) * (1 - ramp(t, 4.5, 6.6))
    X, Y = cam.to_screen(672, 960, .9)
    glow(fr, X, Y, 140 * cam.s / BASE, (.45, .8, 1), .5 * p + .1 * (1 - ramp(t, 4, 6.6)))
    glow(fr, X, Y, 360 * cam.s / BASE, (.3, .6, 1), .2 * p)
    particles(fr, t, 111, 60, (-100, -100, W + 100, H), (12, 60), (2, 5), (.9, .95, 1), life=14, amt=.4 * (1 - dark), sway=1.5)
    return fr

def sc_ctrlz(sc, t):
    r0, r1 = sc['rewind']
    wave = ramp(t, r0, r1 - 1.5)  # front de l'onde (0 -> 1)
    fr, cam, dep = base_render(sc, t)
    rev = fr.copy()
    # côté non restauré : sombre et désaturé
    dk = fr.mean(axis=2, keepdims=True) * np.array([.25, .32, .3], np.float32)
    wx = -200 + wave * (W + 400)
    m = np.clip((UU - wx) / 160, 0, 1)[..., None]  # 1 = encore détruit
    m = m * (1 - ramp(t, r1 - 1.6, r1))
    fr = rev * (1 - m) + dk * m
    edge = np.exp(-((UU - wx) / 60) ** 2)[..., None] * (r0 <= t <= r1)
    fr += edge * np.array([.2, 1, .8], np.float32) * .45
    zx, zy = cam.to_screen(1376, 960, .75)
    zg = ramp(t, .3, 3) * (.6 + .3 * math.sin(t * 3)) + .8 * pulse(t, 8.1, .03, .8) + .4 * pulse(t, 6.1, .03, .5)
    glow(fr, zx, zy, 120 * cam.s / BASE, (.3, 1, .45), .45 * zg); glow(fr, zx, zy, 420 * cam.s / BASE, (.2, 1, .5), .2 * zg)
    if r0 <= t <= r1 + .5:  # briques qui remontent (retour en arrière)
        k = ramp(t, r0, r1)
        rng = np.random.default_rng(121); n = 150
        sx, sy = rng.uniform(0, W, n), rng.uniform(H * .55, H * 1.1, n)
        ex, ey = rng.choice([W * .3, W * .72], n) + rng.normal(0, 160, n), rng.uniform(H * .1, H * .55, n)
        off = rng.uniform(0, .5, n); cols = rng.choice(4, n)
        pal = np.array([[.8, .75, .65], [.7, .2, .15], [.85, .85, .9], [.35, .55, .85]], np.float32)
        for i in range(n):
            kk = smooth((k - off[i] * .6) / .7)
            if 0 < kk < 1:
                x, y = sx[i] + (ex[i] - sx[i]) * kk, sy[i] + (ey[i] - sy[i]) * kk
                glow(fr, x, y, 4 + (i % 4) * 1.5, pal[cols[i]] * 1.2, .9 * (1 - kk * .6))
                glow(fr, x, y + 14 * (1 - kk), 9, (.3, 1, .8), .22 * (1 - kk))
        fr[::4] *= .93
    particles(fr, t, 122, 90, (0, 0, W, H), (0, -30), (1.5, 4), (.4, 1, .75), life=7, amt=.45 * ramp(t, 0, 3), twinkle=.5)
    fr = fr * ramp(t, 0, 1.2)
    fr += .5 * pulse(t, 23.4, .02, .25)
    return fr

def sc_sauvegarde(sc, t):
    fr, cam, dep = base_render(sc, t)
    grade(fr, gain=(1.03, 1.0, .97))
    fx, fy = cam.to_screen(1376, 345, .45)
    g = .45 + .2 * math.sin(t * 2) + .5 * pulse(t, 2.4, .05, 1.5) + 1.2 * pulse(t, 25.8, .03, .3)
    glow(fr, fx, fy, 240 * cam.s / BASE, (1, .78, .3), .35 * g)
    glow(fr, fx, fy, 700 * cam.s / BASE, (1, .7, .3), .15 * g)
    for i in range(12):  # rayons
        a = i * .5236 + t * .05; L = 900 * cam.s / BASE
        for j in range(1, 8):
            glow(fr, fx + math.cos(a) * L * j / 8, fy + math.sin(a) * L * j / 8, 30 + j * 6, (1, .8, .45), .025 * g * (1 - j / 9))
    for x in (667, 2167): glow(fr, *cam.to_screen(x, 80, .5), 70 * cam.s / BASE, (1, .7, .2), .35 + .1 * math.sin(t * 4 + x))
    glow(fr, *cam.to_screen(2100, 450, .1), 900 * cam.s, (1, .8, .45), .2)
    particles(fr, t, 131, 140, (0, 0, W, H * 1.1), (4, -26), (1.5, 4.5), (1, .85, .5), life=9, amt=.6, twinkle=.5, sway=1)
    particles(fr, t, 132, 25, (0, 0, W, H), (0, -40), (6, 14), (1, .85, .5), life=8, amt=.15)
    fl = ramp(t, sc['flash'], sc['flash'] + .8)
    if fl > 0: fr = fr * (1 - fl) + fl
    return fr

def sc_fin(sc, t):
    fr = np.zeros((H, W, 3), np.float32)
    fr += .02
    particles(fr, t, 141, 120, (0, -50, W, H + 50), (0, -16), (1.5, 4), (1, .82, .45), life=10, amt=.5, twinkle=.6, sway=1)
    word = 'AZERTY'; size = 92; gap = 106; x0 = W / 2 - gap * 2.5
    for i, ch in enumerate(word):
        t0 = 1.0 + i * .35
        if t < t0 - .15: continue
        p = min(1, (t - t0 + .15) / .15)
        paste_rgba(fr, x0 + i * gap, H * .30 - (1 - p) * 60, keycap(ch, size), p)
    glow(fr, W / 2, H * .30, 500, (1, .75, .4), .2 * pulse(t, 3.4, .05, 1.5))
    a = ramp(t, 3.4, 4.6)
    if a > 0:
        paste_rgba(fr, W / 2, H * .47, text_rgba((('LE ROYAUME DE BRIQUES', 'Cinzel-Black.ttf', 60, (240, 215, 160), 10),), (255, 190, 90)), a)
        paste_rgba(fr, W / 2, H * .555, text_rgba((('THE BRICK KINGDOM', 'Cinzel-Bold.ttf', 30, (200, 210, 225), 12),)), a)
    b = ramp(t, 5.2, 6.4)
    if b > 0:
        paste_rgba(fr, W / 2, H * .68, text_rgba((("Aucune touche ne sert à rien.", 'SourceSans3-SemiBold.ttf', 40, (255, 255, 255), 1),
                                                  ("No key is useless.", 'SourceSans3-Italic.ttf', 32, (200, 214, 232), 1))), b)
    c = ramp(t, 7.0, 8.0)
    if c > 0: paste_rgba(fr, W / 2, H * .84, text_rgba((('FIN  ·  THE END', 'Cinzel-Bold.ttf', 36, (240, 215, 160), 14),)), c)
    return fr * (1 - ramp(t, 10.5, 12))

RENDER = {s['id']: globals()['sc_' + s['id']] for s in SCENES}

# ---------------------------------------------------------------- composition
def subs_layer(fr, sc, t):
    for (a, b, name, frx, enx) in sc['subs']:
        if a - .25 <= t <= b + .3:
            al = min(ramp(t, a - .25, a + .1), 1 - ramp(t, b, b + .3))
            img = subtitle(name, frx, enx)
            band = np.clip((VV[:, :1] - (H - img.shape[0] - 90)) / 160, 0, 1)[..., None] * .55 * al
            fr *= 1 - band
            paste_rgba(fr, W / 2, H - 40 - img.shape[0] / 2, img, al)

def frame(t_abs):
    out = None
    for i, (sc, t0) in enumerate(zip(SCENES, STARTS)):
        t = t_abs - t0
        if t < 0 or t > sc['dur']: continue
        fr = RENDER[sc['id']](sc, t)
        subs_layer(fr, sc, t)
        w = 1.0
        if i > 0 and t < XFADE: w = smooth(t / XFADE)
        out = fr * w if out is None else out * (1 - w) + fr * w
    if out is None: out = np.zeros((H, W, 3), np.float32)
    finish(out, t_abs)
    return (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)

def render_range(args):
    a, b, path = args
    ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', path], stdin=subprocess.PIPE)
    t0 = time.time()
    for i in range(a, b):
        ff.stdin.write(frame(i / FPS).tobytes())
        if (i - a) % 150 == 0: print(f'[{a}-{b}] {i - a}/{b - a}  {(time.time() - t0) / (i - a + 1) * 1000:.0f} ms/img', flush=True)
    ff.stdin.close(); ff.wait()
    return path

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--workers', type=int, default=4); ap.add_argument('--stills'); ap.add_argument('--out', default='out/film_video.mp4')
    ap.add_argument('--from', dest='t0', type=float, default=0); ap.add_argument('--to', dest='t1', type=float, default=TOTAL)
    a = ap.parse_args(); os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
    if a.stills:
        for s in a.stills.split(','):
            p = os.path.join(HERE, 'out', f'still_{float(s):07.2f}.jpg'); Image.fromarray(frame(float(s))).save(p, quality=90); print(p)
        sys.exit()
    from multiprocessing import Pool
    n0, n1 = int(a.t0 * FPS), int(a.t1 * FPS); per = math.ceil((n1 - n0) / a.workers)
    jobs = [(n0 + k * per, min(n1, n0 + (k + 1) * per), os.path.join(HERE, 'out', f'part{k}.mp4')) for k in range(a.workers) if n0 + k * per < n1]
    with Pool(len(jobs)) as p: parts = p.map(render_range, jobs)
    lst = os.path.join(HERE, 'out', 'parts.txt'); open(lst, 'w').write('\n'.join(f"file '{p}'" for p in parts))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', os.path.join(HERE, a.out)], check=True)
    print('vidéo :', a.out)
