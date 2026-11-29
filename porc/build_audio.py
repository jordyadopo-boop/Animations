"""Voix (edge-tts, timing mot par mot), musique piano, bruitages, timeline.json et sous-titres ASS mot par mot."""
import asyncio, ssl, os, json, hashlib, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
import edge_tts, edge_tts.communicate
from script import SCRIPT, VOICES

edge_tts.communicate._SSL_CTX = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")
def _mkssml_fr(tc, escaped_text):
    if isinstance(escaped_text, bytes): escaped_text = escaped_text.decode("utf-8")
    return ("<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='fr-FR'>"
            f"<voice name='{tc.voice}'><prosody pitch='{tc.pitch}' rate='{tc.rate}' volume='{tc.volume}'>"
            f"{escaped_text}</prosody></voice></speak>")
edge_tts.communicate.mkssml = _mkssml_fr

SR, FPS = 48000, 24
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "tts_cache"); os.makedirs(CACHE, exist_ok=True)
OUT = os.path.join(HERE, "build"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(11)

async def tts(text, spk):
    v = VOICES[spk]
    key = hashlib.md5((text + json.dumps(v) + "wb").encode()).hexdigest()
    mp3, js = os.path.join(CACHE, key + ".mp3"), os.path.join(CACHE, key + ".json")
    if not (os.path.exists(mp3) and os.path.exists(js)):
        for attempt in range(5):
            try:
                c = edge_tts.Communicate(text, v["voice"], rate=v["rate"], pitch=v["pitch"], boundary="WordBoundary")
                words, audio = [], bytearray()
                async for ch in c.stream():
                    if ch["type"] == "audio": audio += ch["data"]
                    elif ch["type"] == "WordBoundary":
                        words.append([ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7, ch["text"]])
                open(mp3, "wb").write(audio); json.dump(words, open(js, "w")); break
            except Exception as e:
                print("retry", e); await asyncio.sleep(2 ** attempt)
    words = json.load(open(js))
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", mp3, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    idx = np.where(np.abs(a) > 0.01)[0]
    s0 = max(0, idx[0] - 800); a = a[s0: idx[-1] + 2400]
    off = s0 / SR
    words = [[max(0, w0 - off), w1 - off, w] for w0, w1, w in words]
    return a, words

def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)

async def main():
    t = 0.0
    scenes, lines, cues, words_all, tracks = [], [], {}, [], []
    for it in SCRIPT:
        k = it[0]
        if k == "scene":
            if scenes: scenes[-1]["end"] = t
            scenes.append({"id": it[1], "start": t})
        elif k == "pause": t += it[1]
        elif k == "cue": cues[it[1]] = t
        elif k == "say":
            spk, text, expr = it[1], it[2], it[3]
            a, ws = await tts(text, spk)
            d = len(a) / SR
            tracks.append((t, a, spk))
            for w0, w1, w in ws: words_all.append({"start": t + w0, "end": t + w1, "w": w, "spk": spk})
            lines.append({"speaker": spk, "start": t, "end": t + d, "expr": expr, "text": text})
            t += d + 0.28
    scenes[-1]["end"] = t
    T = t
    N = int(T * SR) + SR
    voice = np.zeros(N, np.float32); env = {}
    for st, a, spk in tracks:
        i = int(st * SR); voice[i:i + len(a)] += a
        e = env.setdefault(spk, np.zeros(N, np.float32)); e[i:i + len(a)] += a
    nf = int(T * FPS) + 2; hop = SR // FPS; envs = {}
    for spk, e in env.items():
        v = np.array([np.sqrt(np.mean(e[j * hop:(j + 1) * hop] ** 2)) if j * hop < N else 0 for j in range(nf)])
        v = v / (np.percentile(v[v > 0.005], 95) + 1e-6)
        envs[spk] = [round(float(min(1.0, x)), 3) for x in v]
    sc = {s["id"]: s for s in scenes}
    tt = np.arange(N) / SR
    music = np.zeros(N); sfx = np.zeros(N)

    def seg_env(s, e, fi=1.0, fo=1.2):
        w = np.zeros(N); i0, i1 = int(s * SR), min(N, int(e * SR)); w[i0:i1] = 1
        r = np.arange(i1 - i0) / SR
        w[i0:i1] *= np.clip(r / fi, 0, 1) * np.clip((e - s - r) / fo, 0, 1); return w

    # ---- piano doux : note = fondamentale + harmoniques, attaque courte, decroissance longue
    def piano(m, at, vol, dec=1.6, L=4.0):
        i0 = int(at * SR); n = int(L * SR); i1 = min(N, i0 + n)
        if i0 >= N: return
        x = np.arange(i1 - i0) / SR; f = mtof(m)
        s = np.zeros(i1 - i0)
        for h, g in ((1, 1), (2, 0.42), (3, 0.18), (4, 0.09), (5, 0.04)):
            s += g * np.sin(2 * np.pi * f * h * x * (1 + 0.0004 * h * h)) * np.exp(-x * dec * (1 + 0.5 * (h - 1)))
        s *= np.clip(x / 0.004, 0, 1)
        music[i0:i1] += vol * s

    def piano_part(s, e, chords, bar=2.4, vol=0.06, mel=None):
        b = 0; ts = s
        while ts < e - 0.5:
            ch = chords[b % len(chords)]
            piano(ch[0] - 12, ts, vol * 0.9, 0.9, 5)
            for k, m in enumerate(ch[1:]):  # arpege lent
                piano(m, ts + 0.3 * (k + 1), vol * 0.55, 1.3)
            if mel:
                mm = mel[b % len(mel)]
                if mm: piano(mm, ts + bar * 0.5, vol * 0.75, 1.1)
            b += 1; ts += bar

    def pad(s, e, notes, vol=0.012):
        i0, i1 = int(s * SR), min(N, int(e * SR)); x = tt[i0:i1]; sig = np.zeros(i1 - i0)
        for m in notes:
            for det in (-0.1, 0.1): sig += np.sin(2 * np.pi * mtof(m) * (1 + det / 100) * x)
        out = np.zeros(N); out[i0:i1] = lp(sig, 900) * vol; return out * seg_env(s, e, 2.0, 2.0)

    def noise_bed(s, e, lo, hi, vol, fi=1.0, fo=1.0, mod=0.0):
        n = rng.standard_normal(N); b = bp(n, lo, hi) * vol
        if mod: b *= 1 + mod * np.sin(2 * np.pi * 0.23 * tt)
        return b * seg_env(s, e, fi, fo)

    def chirps(s, e, rate, vol, f=4200):  # grillons
        out = np.zeros(N); ts = s
        while ts < e:
            i0 = int(ts * SR); L = int(SR * 0.12); i1 = min(N, i0 + L); x = np.arange(i1 - i0) / SR
            out[i0:i1] += vol * np.sin(2 * np.pi * f * x) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 45 * x))) * np.sin(np.pi * x / 0.12)
            ts += 1 / rate * (0.7 + 0.6 * rng.random())
        return out * seg_env(s, e, 1, 1)

    def ding(at, vol=0.12, f=1318):
        i0 = int(at * SR); L = int(SR * 2.5); i1 = min(N, i0 + L); x = np.arange(i1 - i0) / SR
        sfx[i0:i1] += vol * np.exp(-x * 2.2) * (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 2.01 * x) + 0.2 * np.sin(2 * np.pi * f * 3.98 * x))

    def tick(at, vol=0.08):
        i0 = int(at * SR); L = int(SR * 0.08); i1 = min(N, i0 + L); x = np.arange(i1 - i0) / SR
        sfx[i0:i1] += vol * np.exp(-x * 60) * bp(rng.standard_normal(i1 - i0), 1500, 6000)

    def whoosh(at, vol=0.05, d=0.8):
        i0 = int((at - d / 2) * SR); L = int(SR * d); i1 = min(N, i0 + L); x = np.arange(i1 - i0) / L
        sfx[i0:i1] += vol * np.sin(np.pi * x) ** 2 * bp(rng.standard_normal(i1 - i0), 300, 2500)

    # musique : piano leger et joyeux (ville, maquis, etal) -> tension (maladie, file) -> silence -> revelation
    A = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]
    piano_part(0.2, cues["s12"], A, 2.0, 0.05, [76, 74, 72, 74, 76, 79, 77, 74])
    T1 = [[57, 60, 64], [56, 60, 63], [53, 57, 60], [52, 56, 59]]
    piano_part(cues["s12"], cues["s17"], T1, 1.6, 0.045, [69, 68, 65, 64])
    music += pad(cues["s14"], cues["s17"] + 1.0, [45, 52, 57], 0.012)
    piano(45, cues["s17"], 0.05, 0.4, 6)
    piano_part(cues["s18"], cues["s21"], [[53, 57, 60, 65], [55, 59, 62, 67]], 2.2, 0.035, [None, 72])
    # revelation : coup sourd + accord dissonant, puis silence, puis accord grave a la fin
    tick(cues["s21"] + 0.2, 0.12)
    for m in (38, 50, 56, 61): piano(m, cues["s21"] + 0.25, 0.09, 0.5, 6)
    music += pad(cues["s22"], T + 0.5, [38, 45, 51], 0.014)
    piano(26, cues["fin"], 0.08, 0.3, 6); ding(cues["fin"] + 0.05, 0.08, 523)
    # ambiances
    sfx += noise_bed(0, sc["ville"]["end"], 200, 1800, 0.012, 0.6, 0.8, 0.5)
    sfx += noise_bed(sc["maquis"]["start"], sc["maquis"]["end"], 250, 1500, 0.012, 0.6, 0.6, 0.4)
    sfx += noise_bed(sc["etal"]["start"], sc["etal"]["end"], 200, 1600, 0.008, 0.6, 0.6, 0.5)
    sfx += noise_bed(sc["etal"]["start"], sc["etal"]["end"], 2500, 7000, 0.004, 0.6, 0.6, 0.8)  # grillade
    sfx += noise_bed(sc["maladie"]["start"], sc["maladie"]["end"], 300, 2500, 0.006, 1, 1, 0.7)
    sfx += noise_bed(sc["file"]["start"], sc["file"]["end"], 200, 2200, 0.03, 0.8, 0.8, 0.6)    # foule
    sfx += noise_bed(sc["paquet"]["start"], cues["s21"], 200, 2200, 0.012, 0.6, 0.3, 0.5)
    # les malades : toux, bourdon grave
    def cough(at, vol=0.05):
        for k in range(2 + int(rng.random() * 2)):
            i0 = int((at + k * 0.28) * SR); L = int(SR * 0.22); i1 = min(N, i0 + L); x = np.arange(i1 - i0) / SR
            sfx[i0:i1] += vol * np.exp(-x * 14) * bp(rng.standard_normal(i1 - i0), 250, 1800) * (1 - np.exp(-x * 200))
    M0, M1 = sc["malades"]["start"], sc["malades"]["end"]
    for k in range(14): cough(M0 + 0.3 + k * (M1 - M0 - 1) / 14 + rng.random() * 0.3, 0.035 + 0.03 * rng.random())
    sfx += noise_bed(M0, M1, 200, 1500, 0.008, 0.8, 0.8, 0.5)
    for s_ in scenes[1:]: whoosh(s_["start"], 0.035, 0.7)
    venv = lp(np.abs(voice).astype(np.float64), 4)
    duck = 1 - 0.45 * np.clip(venv / 0.05, 0, 1)
    mix = voice + (music * duck + sfx * (0.7 + 0.3 * duck)) * 0.9
    mix = mix[: int((T + 0.3) * SR)]
    raw = os.path.join(OUT, "mix_raw.f32"); np.stack([mix, mix], 1).astype(np.float32).tofile(raw)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", raw,
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), os.path.join(OUT, "audio.wav")], check=True)
    os.remove(raw)
    tl = {"duration": T, "fps": FPS, "scenes": scenes, "lines": lines, "cues": cues, "words": words_all, "env": envs}
    json.dump(tl, open(os.path.join(OUT, "timeline.json"), "w"))

    # ---- sous-titres mot par mot (style TikTok : gros, blanc, contour noir epais, au centre)
    def ts(x): return f"{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}"
    ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 2", "",
           "[V4+ Styles]",
           "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
           "Style: W,Inter ExtraBold,104,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,1,0,1,9,4,5,60,60,0,1",
           "Style: Q,Inter ExtraBold,104,&H0080E8FF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,1,0,1,9,4,5,60,60,0,1",
           "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    W = words_all
    for i, w in enumerate(W):
        end = W[i + 1]["start"] if i + 1 < len(W) and W[i + 1]["start"] - w["end"] < 0.6 else w["end"] + 0.25
        st = "W" if w["spk"] == "lionel" else "Q"   # les autres voix en jaune clair
        pop = r"{\pos(540,1180)\fscx82\fscy82\t(0,70,\fscx100\fscy100)}"
        ass.append(f"Dialogue: 0,{ts(w['start'])},{ts(max(end, w['start'] + 0.12))},{st},,0,0,0,,{pop}{w['w']}")
    open(os.path.join(OUT, "subs.ass"), "w").write("\n".join(ass) + "\n")
    print(f"duree {T:.1f}s, {len(W)} mots, {len(scenes)} scenes")
    for k, v in cues.items(): print(k, round(v, 2), end="  ")
    print()

asyncio.run(main())
