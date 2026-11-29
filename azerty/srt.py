# Exporte les sous-titres en .srt (FR et EN) depuis story.py
from story import SCENES, timeline, EN_NAME
st, _ = timeline()
def ts(x):
    h, m, s = int(x // 3600), int(x % 3600 // 60), x % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int((s % 1) * 1000):03d}'
for lang in ('fr', 'en'):
    out, k = [], 1
    for sc, t0 in zip(SCENES, st):
        for a, b, name, fr, en in sc['subs']:
            nm = name if lang == 'fr' else EN_NAME.get(name, name)
            out.append(f'{k}\n{ts(t0 + a)} --> {ts(t0 + b)}\n[{nm}] {fr if lang == "fr" else en}\n'); k += 1
    open(f'out/AZERTY_{lang}.srt', 'w').write('\n'.join(out))
print('ok')
