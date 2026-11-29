# Sound design « AZERTY — Le Royaume de Briques » : aucune voix, tout est synthétisé.
# Ambiances, nappes, thème au célesta, bruitages LEGO / clavier, calés sur story.py.
# Usage : python3 audio.py  -> out/film.wav (48 kHz stéréo)
import os, math
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from story import SCENES, timeline, beats, hop_path

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
STARTS, TOTAL = timeline()
N = int((TOTAL + 2) * SR)
DRY = np.zeros((2, N), np.float32)   # bruitages secs
WET = np.zeros((2, N), np.float32)   # envoi réverbe
MUS = np.zeros((2, N), np.float32)   # musique / nappes
rng = np.random.default_rng(2026)

# ------------------------------------------------------------------ outils
def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.uniform(-1, 1, int(d * SR)).astype(np.float32)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)

def filt(x, kind, f, order=2):
    f = np.atleast_1d(f) / (SR / 2); f = np.clip(f, 1e-4, .999)
    return sosfilt(butter(order, f if len(f) > 1 else f[0], btype=kind, output='sos'), x).astype(np.float32)

def env(d, a=.005, r=.1, shape=1.0):
    t = T(d); e = np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, np.maximum(0, (d - t) / max(r, 1e-4)))
    return (e ** shape).astype(np.float32)

def dec(d, tau, a=.002):
    t = T(d); return (np.minimum(1, t / a) * np.exp(-t / tau)).astype(np.float32)

def osc(freq, d, wave='sine', ph=0.0):
    t = T(d)
    if callable(freq): f = freq(t)
    else: f = np.full_like(t, freq)
    p = np.cumsum(f) / SR + ph
    if wave == 'sine': return np.sin(2 * np.pi * p).astype(np.float32)
    if wave == 'saw': return (2 * (p % 1) - 1).astype(np.float32)
    if wave == 'square': return np.sign(np.sin(2 * np.pi * p)).astype(np.float32)
    if wave == 'tri': return (1 - 4 * np.abs((p % 1) - .5)).astype(np.float32)

def put(buf, t0, sig, gain=1.0, pan=0.0, wet=0.0):
    s0 = int(t0 * SR)
    if s0 >= N: return
    if s0 < 0: sig = sig[-s0:]; s0 = 0
    n = min(len(sig), N - s0)
    if sig.ndim == 1:
        l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        buf[0, s0:s0 + n] += sig[:n] * gain * l * 1.41; buf[1, s0:s0 + n] += sig[:n] * gain * r * 1.41
        if wet: WET[0, s0:s0 + n] += sig[:n] * gain * wet * l; WET[1, s0:s0 + n] += sig[:n] * gain * wet * r
    else:
        buf[:, s0:s0 + n] += sig[:, :n] * gain
        if wet: WET[:, s0:s0 + n] += sig[:, :n] * gain * wet

def sfx(t0, sig, g=1.0, pan=0.0, wet=.25): put(DRY, t0, sig, g, pan, wet)
def mus(t0, sig, g=1.0, pan=0.0, wet=.4): put(MUS, t0, sig, g, pan, wet)

# ------------------------------------------------------------------ briques sonores
def plastic_click(pitch=3200, g=1.0):
    """« Clac » de brique LEGO : transitoire + deux résonances courtes."""
    d = .09
    s = filt(noise(d), 'highpass', 1800) * dec(d, .004) * 1.2
    s += osc(pitch, d) * dec(d, .012) * .5 + osc(pitch * 1.48, d) * dec(d, .008) * .3
    return s * g

def keystroke(big=0):
    d = .25
    s = filt(noise(d), 'bandpass', [1500, 6000]) * dec(d, .006) * .9          # contact
    s += osc(lambda t: 220 - 80 * t / d, d) * dec(d, .035) * (1.2 if big else .6)  # « thock »
    s2 = filt(noise(d), 'bandpass', [2500, 7000]) * dec(d, .004) * .6           # relâchement
    o = int(.07 * SR); s[o:] += s2[:len(s) - o]
    if big: s += osc(lambda t: 90 - 30 * t, d) * dec(d, .08) * .9
    return s

def impact(d=1.5, f0=90, g=1.0):
    s = osc(lambda t: f0 * np.exp(-t * 2.5) + 30, d) * dec(d, .35) * 1.2
    s += filt(noise(d), 'lowpass', 900) * dec(d, .18) * .9
    s += filt(noise(d), 'highpass', 2500) * dec(d, .03) * .4
    return s * g

def clatter(d=1.6, n=60, g=1.0, pan_spread=.8):
    """Pluie de petites briques qui retombent."""
    out = np.zeros((2, int(d * SR) + SR), np.float32)
    for i in range(n):
        t = d * (rng.random() ** 1.6); c = plastic_click(rng.uniform(2200, 5200), rng.uniform(.15, .55) * (1 - t / d * .6))
        p = rng.uniform(-pan_spread, pan_spread); s0 = int(t * SR)
        out[0, s0:s0 + len(c)] += c * math.cos((p + 1) * math.pi / 4); out[1, s0:s0 + len(c)] += c * math.sin((p + 1) * math.pi / 4)
    return out * g

def whoosh(d=1.2, f0=400, f1=2500, g=1.0):
    """Souffle filtré dont la fréquence glisse (filtre passe-bande variable, boucle simple)."""
    x = noise(d); n = len(x); fc = f0 * (f1 / f0) ** (np.arange(n) / n)
    a = np.exp(-2 * np.pi * fc / SR); out = np.empty(n, np.float32); y1 = y2 = 0.0
    xl = x.tolist(); al = a.tolist()
    for i in range(n):
        y1 = (1 - al[i]) * xl[i] + al[i] * y1; y2 = (1 - al[i]) * y1 + al[i] * y2; out[i] = y1 - y2
    t = T(d); e = np.sin(np.pi * t / d) ** 2
    return out * e * 5 * g

def bell(f, d=2.5, g=1.0, bright=1.0):
    s = osc(f, d) * dec(d, d / 3.5) + osc(f * 2.76, d) * dec(d, d / 9) * .35 * bright + osc(f * 5.4, d) * dec(d, d / 20) * .15 * bright
    return s * g

def shimmer(d=3.0, dens=12, lo=1800, hi=6500, g=1.0):
    out = np.zeros((2, int((d + 2) * SR)), np.float32)
    for i in range(int(d * dens)):
        t = rng.uniform(0, d); b = bell(rng.uniform(lo, hi), 1.2, rng.uniform(.05, .2))
        p = rng.uniform(-.9, .9); s0 = int(t * SR)
        out[0, s0:s0 + len(b)] += b * math.cos((p + 1) * math.pi / 4); out[1, s0:s0 + len(b)] += b * math.sin((p + 1) * math.pi / 4)
    return out * g

def drone(d, freqs, cutoff=900, detune=.004, g=1.0, a=2.0, r=2.0):
    s = np.zeros(int(d * SR), np.float32)
    for f in freqs:
        for k in (-1, 0, 1):
            s += osc(f * (1 + k * detune), d, 'saw', rng.random()) * .2
    s = filt(s, 'lowpass', cutoff)
    return s * env(d, a, r) * g

def pad_stereo(d, freqs, cutoff=1200, g=1.0, a=2.5, r=2.5):
    L = drone(d, freqs, cutoff, .005, g, a, r); R = drone(d, freqs, cutoff, .006, g, a, r)
    return np.stack([L, R])

def wind(d, lo=200, hi=900, g=1.0, lfo=.12):
    t = T(d); x = filt(noise(d), 'bandpass', [lo, hi])
    m = .55 + .45 * np.sin(2 * np.pi * lfo * t + rng.random() * 6) * np.sin(2 * np.pi * lfo * .37 * t + 1)
    return x * m * env(d, 2, 2) * g

def distort(x, k=4.0): return np.tanh(x * k) / np.tanh(k)

# ------------------------------------------------------------------ ambiances par scène (nappe + bruit de fond)
D = lambda *ns: [mtof(n) for n in ns]
AMB = {
    'night':  dict(ch=D(38, 45, 50, 57, 62), cut=700, wind=(250, 900, .35)),
    'cold':   dict(ch=D(37, 44, 49, 56), cut=500, wind=(400, 1400, .12), hum=55),
    'canyon': dict(ch=D(33, 40, 45, 52, 57), cut=650, wind=(150, 700, .28)),
    'violet': dict(ch=D(34, 41, 46, 49, 53), cut=800, wind=(300, 900, .12)),
    'site':   dict(ch=D(36, 43, 48), cut=500, wind=(80, 400, .35)),
    'magic':  dict(ch=D(38, 45, 50, 54, 57, 64), cut=1400, wind=(500, 2000, .08)),
    'gold':   dict(ch=D(41, 48, 53, 57, 60, 65), cut=1500, wind=(600, 2000, .06)),
    'cyan':   dict(ch=D(35, 42, 47, 50, 54), cut=700, wind=(200, 800, .2)),
    'sunset': dict(ch=D(40, 47, 52, 56, 59), cut=1100, wind=(300, 1200, .3)),
    'doom':   dict(ch=D(26, 33, 38, 39), cut=400, wind=(60, 300, .5)),
    'hope':   dict(ch=D(38, 45, 50, 54, 57), cut=900, wind=(400, 1500, .1)),
    'sunrise': dict(ch=D(38, 45, 50, 54, 57, 62, 66), cut=1800, wind=(400, 1600, .12)),
}

def ambience(t0, kind, d):
    a = AMB[kind]
    mus(t0, pad_stereo(d + 1, a['ch'], a['cut'], .22, 2.5, 2.5), wet=.5)
    lo, hi, g = a['wind']
    for ch in (-.6, .6): sfx(t0, wind(d + 1, lo, hi, g * .5), pan=ch, wet=.2)
    if 'hum' in a: sfx(t0, osc(a['hum'], d + 1) * env(d + 1, 2, 2) * .05, wet=0)

# ------------------------------------------------------------------ catalogue de bruitages
def cue(t0, name, p, sc):
    g = 1.0
    if name == 'amb': return ambience(t0, p['kind'], p['dur'])
    if name == 'key': return sfx(t0, keystroke(p.get('big', 0)), .9, rng.uniform(-.2, .2), .15)
    if name == 'boom':
        sfx(t0, impact(3.5, 70, 1.0), 1.0, 0, .6); sfx(t0, filt(noise(3), 'lowpass', 120) * dec(3, .8), .8)
        return
    if name == 'shimmer': return sfx(t0, shimmer(p['dur'], 10), .7, wet=.6)
    if name == 'whoosh': return sfx(t0, whoosh(p['dur'], 300, 3000), .5, 0, .4)
    if name == 'snow':
        s = shimmer(p['dur'], 3, 4000, 9000, .5); return sfx(t0, s, .4, wet=.6)
    if name == 'lamp':
        d = p['dur']; h = (osc(100, d) * .5 + osc(200, d) * .25 + osc(300, d) * .12) * env(d, 1, 1) * .035
        return sfx(t0, h, 1, .5, 0)
    if name == 'heartbeat':
        for b in beats(t0, p['n'], p['period'], p.get('slow', 1.0)):
            lub = osc(lambda t: 60 - 20 * t, .25) * dec(.25, .06) * .9
            sfx(b, lub, .9, 0, .2); sfx(b + .18, lub * .6, .9, 0, .2)
            sfx(b, osc(1320, .5) * dec(.5, .12) * .15 + osc(1980, .5) * dec(.5, .06) * .06, .8, -.3, .5)  # « bip » lumineux
        return
    if name == 'crackle':
        d = .35; x = filt(noise(d), 'highpass', 1500) * (rng.random(int(d * SR)) > .7) * env(d, .002, .1)
        return sfx(t0, x, .5, .4, .2)
    if name == 'dissolve':
        d = p['dur']; t = T(d); dens = .002 + .02 * (t / d)
        g_ = (rng.random(len(t)) < dens) * rng.uniform(.1, .6, len(t))
        grains = filt(g_.astype(np.float32), 'bandpass', [3000, 9000]) * 2.5
        hiss = filt(noise(d), 'bandpass', [2000, 7000]) * (t / d) * .12
        s = (grains + hiss) * env(d, 1, 2.5)
        sfx(t0, s, .7, .3, .3); sfx(t0, wind(d, 600, 3000, .25), 1, .6)
        return
    if name == 'glass':
        s = sum(osc(f, 6) * dec(6, 2.5 / (i + 1)) * .2 for i, f in enumerate((880, 1290, 1915, 2770)))
        return sfx(t0, s, .4, 0, .7)
    if name == 'blade':
        sfx(t0, whoosh(.5, 2000, 7000), .5, .5, .3); return sfx(t0 + .3, bell(3400, 1.5, .2), 1, .5, .5)
    if name == 'clang':
        s = sum(osc(f, 2.5) * dec(2.5, .9 / (i * .5 + 1)) * .25 for i, f in enumerate((420, 1063, 1680, 2440, 3610)))
        s += filt(noise(2.5), 'highpass', 2000) * dec(2.5, .02)
        return sfx(t0, s, .8, -.4, .5)
    if name == 'sheath':
        d = .6; s = filt(noise(d), 'bandpass', [2500, 6000]) * env(d, .05, .1) * .5
        sfx(t0, s, .6, .5, .2); return sfx(t0 + .58, plastic_click(2500), .8, .5)
    if name == 'deep':
        d = p['dur']; s = (osc(41, d) + osc(82, d) * .4 + osc(61.5, d) * .25) * env(d, 1.2, 1.5) * .35
        return sfx(t0, s, .9, 0, .6)
    if name == 'rise':
        d = p['dur']; s = osc(lambda t: 300 * 2 ** (t / d * 2), d) * env(d, .5, .5) * .12
        sfx(t0, s, 1, 0, .6); return sfx(t0, shimmer(d, 8, 2000, 7000), .5, wet=.6)
    if name == 'stone':
        sfx(t0, impact(2.5, 55, 1.0), 1, 0, .5)
        return sfx(t0, filt(noise(2), 'lowpass', 400) * dec(2, .5) * (.6 + .4 * np.sin(T(2) * 70)), .6)
    if name == 'roar':
        d = p['dur']; t = T(d)
        f = lambda t: 95 * (1 + .06 * np.sin(2 * np.pi * 6 * t)) * (1 + .3 * np.exp(-t * 2))
        s = sum(osc(lambda tt, k=k: f(tt) * k, d, 'saw') for k in (1, 1.5, 2.02)) * .3 + filt(noise(d), 'bandpass', [300, 2500]) * .5
        s = distort(filt(s, 'bandpass', [150, 3000]) * env(d, .05, .8), 3) * .5
        return sfx(t0, s, .9, .5, .4)
    if name == 'axe': return sfx(t0, whoosh(.45, 600, 3500), .7, .6, .2)
    if name == 'pages':
        d = p['dur']; t = T(d); s = filt(noise(d), 'bandpass', [1500, 6000]) * (np.sin(2 * np.pi * 14 * t) > .3) * env(d, .1, .3) * .3
        return sfx(t0, s, .6, -.2, .3)
    if name == 'jackhammer':
        d = p['dur']; t = T(d); gate = ((t * 24) % 1 < .35).astype(np.float32)
        s = (filt(noise(d), 'bandpass', [500, 3000]) * .6 + osc(55, d) * .5) * gate * env(d, .05, .1)
        sfx(t0, s, .55, -.6, .2); return sfx(t0, clatter(d, int(d * 25), .6), 1)
    if name == 'wreck':
        sfx(t0 - .6, whoosh(.7, 200, 1200), .6, .4)
        chain = clatter(.6, 30, .4, .3); sfx(t0 - .5, chain, 1)
        sfx(t0, impact(2.0, 80, 1.0), 1, .6, .5); return sfx(t0 + .05, clatter(1.8, 90, 1.0), 1, wet=.3)
    if name == 'slowmo':
        d = p['dur']; s = osc(lambda t: 50 - 15 * t / d, d) * env(d, .3, 3) * .4 + filt(noise(d), 'lowpass', 300) * env(d, .3, 3) * .3
        sfx(t0, s, 1, 0, .7)
        for k in range(4): sfx(t0 + 1 + k * 2.1, osc(lambda t: 55 - 20 * t, .4) * dec(.4, .12), .8, 0, .5)
        return
    if name == 'copy':
        for k, f in enumerate((1568, 2093)): sfx(t0 + k * .09, osc(f, .2) * dec(.2, .05) * .3, .7, -.4, .4)
        return
    if name == 'burst':
        sfx(t0, impact(2.0, 120, .7), 1, 0, .6); return sfx(t0, shimmer(2.5, 40, 1500, 8000), 1, wet=.6)
    if name == 'coins':
        d = p['dur']; out = np.zeros((2, int((d + 2) * SR)), np.float32)
        for i in range(int(d * 4)):
            tt = rng.uniform(0, d); b = bell(rng.uniform(2500, 5500), .6, rng.uniform(.04, .12), 1.5); pp = rng.uniform(-.8, .8); s0 = int(tt * SR)
            out[0, s0:s0 + len(b)] += b * (1 - pp) / 2; out[1, s0:s0 + len(b)] += b * (1 + pp) / 2
        return sfx(t0, out, 1, wet=.5)
    if name == 'tick': return sfx(t0, osc(1800, .09) * dec(.09, .015) * .4 + plastic_click(2600, .3), 1, -.2, .4)
    if name == 'tock': return sfx(t0, osc(900, .15) * dec(.15, .03) * .6, 1, .2, .4)
    if name == 'question':
        s = osc(lambda t: 520 * (1 + .5 * np.clip((t - .25) / .3, 0, 1)), .9) * env(.9, .02, .3) * .18
        return sfx(t0, s, 1, 0, .6)
    if name == 'march':
        d = p['dur']; k = 0
        while k * .5 < d:
            tt = t0 + k * .5; sfx(tt, plastic_click(1800 + 300 * (k % 2), .35), 1, -.3 + .2 * (k % 4), .3)
            if k % 2 == 0: sfx(tt, osc(lambda t: 90 - 40 * t, .3) * dec(.3, .08) * .5, 1, 0, .3)
            k += 1
        return
    if name == 'portal':
        d = p['dur']; t = T(d); s = (osc(110, d) + osc(110.7, d) + osc(165, d) * .5) * (.6 + .4 * np.sin(2 * np.pi * .3 * t)) * env(d, 2, 2) * .05
        return sfx(t0, s, 1, .3, .4)
    if name == 'pageflip':
        d = .35; return sfx(t0, filt(noise(d), 'bandpass', [1200, 5000]) * env(d, .02, .25) * .4, .7, .3, .2)
    if name == 'flags':
        d = p['dur']; t = T(d); s = filt(noise(d), 'bandpass', [300, 1600]) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 3 * t + np.sin(t)))) * env(d, 1.5, 1.5) * .2
        return sfx(t0, s, 1, .2, .2)
    if name == 'lantern':
        d = p['dur']; t = T(d); pops = (rng.random(len(t)) < .0006).astype(np.float32)
        s = filt(pops, 'bandpass', [1000, 5000]) * 3 + filt(noise(d), 'lowpass', 400) * .12
        return sfx(t0, s * env(d, 1, 1), .5, -.5, .2)
    if name == 'horn':
        for k, (n_, dd) in enumerate(((62, .35), (67, .35), (71, 1.2))):
            s = filt(sum(osc(mtof(n_) * m, dd, 'saw') * .25 for m in (1, 1.003)), 'lowpass', 2200) * env(dd, .04, .3)
            mus(t0 + k * .3, s, .5, -.4, .6)
        return
    if name == 'refresh':
        sfx(t0, whoosh(1.0, 800, 4000), .4, 0, .4); return sfx(t0 + .8, bell(2093, 1.5, .3), 1, 0, .5)
    if name == 'shutter':
        sfx(t0, plastic_click(3800, 1.0), 1); sfx(t0 + .06, plastic_click(2200, .8), 1)
        return sfx(t0, filt(noise(.05), 'highpass', 4000) * .5, 1)
    if name == 'rumble':
        d = p['dur']; t = T(d); s = filt(noise(d), 'lowpass', 90) * (1 + t / d) * env(d, 2, 3) * 1.2
        return sfx(t0, s, 1, 0, .3)
    if name == 'titan':
        d = p['dur']
        for f, pan in ((38, -.6), (52, 0), (71, .6)):  # trois têtes, trois grondements
            s = sum(osc(lambda t, f=f: f * (1 + .03 * np.sin(2 * np.pi * 3 * t)) * k, d, 'saw') * .3 for k in (1, 1.5, 2.01))
            s = distort(filt(s, 'lowpass', 900) * env(d, .1, 1.2), 3) * .45
            sfx(t0, s, 1, pan, .5)
        return
    if name == 'glitch':
        d = .45; x = noise(d); x = np.round(x * 4) / 4
        s = np.repeat(x[::40], 40)[:len(x)] * (np.sin(2 * np.pi * 30 * T(d)) > 0) * env(d, .005, .05) * .35
        return sfx(t0, s, 1, rng.uniform(-.5, .5), .2)
    if name == 'smash':
        sfx(t0, impact(1.8, 70, .9), 1, rng.uniform(-.4, .4), .5); return sfx(t0, clatter(1.4, 60, .8), 1, wet=.3)
    if name == 'flatline':
        d = p['dur']; s = osc(lambda t: 880 * np.exp(-t * 1.6), d) * env(d, .01, 1.0) * .14
        sfx(t0, filt(s, 'lowpass', 3000), 1, 0, .6); return sfx(t0, osc(lambda t: 120 * np.exp(-t), d) * env(d, .05, 1) * .3, 1, 0, .4)
    if name == 'glow':
        d = p['dur']; s = (osc(lambda t: 110 * (1 + t / d), d) + osc(lambda t: 165 * (1 + t / d), d) * .6) * env(d, 3, 1) * .08
        return sfx(t0, s, 1, 0, .6)
    if name == 'rewind':
        d = p['dur']; t = T(d)
        warble = osc(lambda t: 1500 + 2500 * (t / d) + 600 * np.sin(2 * np.pi * 13 * t), d, 'saw') * .04
        warble = filt(warble, 'bandpass', [800, 6000]) * env(d, .2, .5)
        sfx(t0, warble, 1, 0, .3)
        rev = clatter(d, 200, .7)[:, :int(d * SR)][:, ::-1].copy()  # clatter à l'envers : les briques remontent
        sfx(t0, rev * np.linspace(.3, 1, rev.shape[1])[None], 1, wet=.3)
        sfx(t0, whoosh(d, 200, 6000), .5, 0, .5)
        return sfx(t0 + d - .3, impact(1.5, 100, .5), 1, 0, .5)
    if name == 'click':
        sfx(t0, plastic_click(3000, 1.4), 1, 0, .4); sfx(t0 + .03, plastic_click(1900, 1.0), 1, 0, .4)
        return sfx(t0 + .05, shimmer(1.5, 20, 2500, 7000), .6, wet=.6)
    if name == 'floppy':
        d = p['dur']; t = T(d)
        step = (osc(lambda t: 140 + 60 * np.sign(np.sin(2 * np.pi * 2.3 * t)), d, 'square') * .08)
        gate = (np.sin(2 * np.pi * 3.1 * t) > -.2).astype(np.float32)
        s = filt(step * gate, 'bandpass', [150, 2500]) * env(d, .05, .3)
        sfx(t0, s, .9, .2, .2)
        for k in range(8): sfx(t0 + k * d / 8, plastic_click(1600, .3), 1, .2)
        return
    if name == 'gallop':
        d = p['dur']; k = 0; tt = 0.0
        while tt < d:
            pan = -.8 + 1.6 * tt / d
            for o in (0, .09, .19): sfx(t0 + tt + o, plastic_click(1300 + rng.uniform(-200, 200), .3) + osc(400, .09) * dec(.09, .01) * .2, 1, pan, .3)
            tt += .42
        return
    if name == 'choir':  # nappe de cordes chaudes (pas de voix)
        d = p['dur']
        for ch, a in ((D(50, 57, 62, 66, 69), 0), (D(47, 54, 59, 62, 66), 5), (D(43, 50, 55, 59, 62), 10)):
            dd = min(7, d - a)
            if dd > 0: mus(t0 + a, pad_stereo(dd + 1, ch, 2200, .3, 2, 2.5), wet=.6)
        return
    if name == 'bling':
        sfx(t0, shimmer(2.5, 30, 2000, 8000), 1, wet=.7); return sfx(t0, bell(1046.5, 4, .5), 1, 0, .7)
    raise KeyError(name)

# ------------------------------------------------------------------ thème au célesta
THEME = [(0, 74), (.5, 78), (1, 81), (1.5, 79), (2, 78), (2.75, 76), (3.5, 74), (4.5, 76), (5, 78), (5.5, 76), (6, 73), (7, 74)]
def celesta(t0, notes=THEME, g=.5, transpose=0, tempo=1.0):
    for dt, n in notes:
        f = mtof(n + transpose)
        mus(t0 + dt * tempo, bell(f, 3.0, g * .35, .7) + bell(f * 2, 3.0, g * .08, .5), 1, rng.uniform(-.3, .3), .6)

# ------------------------------------------------------------------ montage
for sc, t0 in zip(SCENES, STARTS):
    for name, t, p in sc['sfx']:
        cue(t0 + t, name, p, sc)
    for (a, b, nm, fr, en) in sc['subs']:  # petit « tic » de touche à chaque réplique
        sfx(t0 + a - .1, keystroke(0), .18, rng.uniform(-.3, .3), .2)
    if 'hops' in sc:  # Tab saute de case en case
        for h in sc['hops']:
            sfx(t0 + h, osc(lambda t: 320 + 900 * t, .18) * env(.18, .005, .08) * .25, 1, .2, .4)
            sfx(t0 + h + .75, plastic_click(3000, .9), 1, .1, .3)

S = dict(zip([s['id'] for s in SCENES], STARTS))
celesta(S['titre'] + 5.2, g=.6)
celesta(S['plaine'] + 3.0, g=.35, tempo=1.25)
celesta(S['accents'] + 2.0, g=.3, transpose=3)
celesta(S['ctrlz'] + 17.5, g=.5)
celesta(S['sauvegarde'] + 9.0, g=.7)
celesta(S['sauvegarde'] + 17.5, g=.55, transpose=12, tempo=.9)
celesta(S['fin'] + 3.6, g=.5, tempo=1.1)

# ------------------------------------------------------------------ réverbe + mixage
print('réverbe…', flush=True)
d = 3.2; t = T(d)
ir = np.stack([filt(noise(d), 'lowpass', 6000) * np.exp(-t / .75), filt(noise(d), 'lowpass', 6000) * np.exp(-t / .78)])
ir[:, :int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR))
ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
rev = np.stack([fftconvolve(WET[c], ir[c])[:N] for c in range(2)]).astype(np.float32)

# la musique s'efface pendant le gel de l'image (Impr. écran) et sous l'Ombre
duck = np.ones(N, np.float32)
fz = S['fkeys'] + 15.5; a, b = int(fz * SR), int((fz + 1.1) * SR); duck[a:b] = .15
mix = DRY + MUS * .8 * duck + rev * .55
mix[:, a:b] *= np.linspace(.3, 1, b - a)[None] ** 2
# fondu final
end = int(TOTAL * SR); mix[:, end - 2 * SR:end] *= np.linspace(1, 0, 2 * SR)[None]; mix[:, end:] = 0
mix = filt(mix[0], 'highpass', 25, 2), filt(mix[1], 'highpass', 25, 2)
mix = np.stack(mix)
# nivellement par scène (cible en dB RMS), transitions douces
TARGET = {'ombre': -19, 'extinction': -25, 'titre': -22, 'fin': -23}
gains = []
for sc, t0 in zip(SCENES, STARTS):
    a_, b_ = int(t0 * SR), int((t0 + sc['dur']) * SR)
    r = 20 * np.log10(np.sqrt((mix[:, a_:b_] ** 2).mean()) + 1e-9)
    gains.append(np.clip((TARGET.get(sc['id'], -22) - r) * .75, -8, 9))
r0 = 20 * np.log10(np.sqrt((mix ** 2).mean()))
gc = np.zeros(N, np.float32); prev = None
for (sc, t0), gdb in zip(zip(SCENES, STARTS), gains):
    a_, b_ = int(t0 * SR), int((t0 + sc['dur']) * SR); gc[a_:b_] = gdb
    if prev is not None:  # rampe sur le fondu
        x0 = int((t0 - .5) * SR); x1 = int((t0 + 1.5) * SR); gc[x0:x1] = np.linspace(prev, gdb, x1 - x0)
    prev = gdb
gc[int(STARTS[-1] * SR) + int(SCENES[-1]['dur'] * SR):] = prev
mix = mix * (10 ** (gc / 20))[None]
pk = np.percentile(np.abs(mix), 99.97); mix = mix / pk * 1.0
mix = np.tanh(mix) * .78  # limiteur doux
out = (np.clip(mix, -1, 1).T * 32767).astype(np.int16)
import wave
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
with wave.open(os.path.join(HERE, 'out', 'film.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out[:end].tobytes())
print('out/film.wav', f'{TOTAL:.1f}s')
