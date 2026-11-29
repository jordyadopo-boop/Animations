# AZERTY — LE ROYAUME DE BRIQUES : découpage minuté (scènes, caméra, sous-titres FR/EN, sons).
# Film muet de voix : tout passe par l'image, le sound design et les sous-titres bilingues.
# Temps en secondes, locaux à chaque scène. Coordonnées image en pixels source (2752 x 1536).

FPS = 30
W, H = 1920, 1080
XFADE = 0.8  # fondu enchaîné entre deux scènes

# couleurs des noms de personnages (sous-titres)
C = {
    'NARRATEUR': (235, 205, 140), 'LE CURSEUR': (120, 200, 255), 'ÉCHAP': (190, 195, 205),
    'ENTRÉE': (245, 200, 70), 'ESPACE': (240, 240, 235), 'TAB': (255, 150, 60),
    'MAJ': (190, 140, 255), 'VERR. MAJ': (255, 80, 70), 'RETOUR ARRIÈRE': (255, 160, 60),
    'SUPPR': (255, 225, 80), 'CTRL': (90, 150, 255), 'ALT': (110, 220, 130), 'ALTGR': (200, 120, 255),
    'LES ACCENTS': (255, 210, 90), 'VIRGULE': (255, 230, 150), 'POINT': (255, 230, 150),
    "POINT D'INTERROGATION": (255, 230, 150), 'LES FLÈCHES': (100, 230, 220), 'DÉBUT': (100, 230, 220),
    'FIN': (100, 230, 220), 'PAGES': (100, 230, 220), 'F1': (255, 190, 90), 'LES SENTINELLES': (255, 190, 90),
    'IMPR. ÉCRAN': (230, 240, 255), "L'OMBRE": (255, 50, 50), 'Z': (90, 255, 140),
}
EN_NAME = {
    'NARRATEUR': 'NARRATOR', 'LE CURSEUR': 'THE CURSOR', 'ÉCHAP': 'ESC', 'ENTRÉE': 'ENTER', 'ESPACE': 'SPACE',
    'MAJ': 'SHIFT', 'VERR. MAJ': 'CAPS LOCK', 'RETOUR ARRIÈRE': 'BACKSPACE', 'SUPPR': 'DELETE',
    'LES ACCENTS': 'THE ACCENTS', 'VIRGULE': 'COMMA', 'POINT': 'FULL STOP', "POINT D'INTERROGATION": 'QUESTION MARK',
    'LES FLÈCHES': 'THE ARROWS', 'DÉBUT': 'HOME', 'FIN': 'END', 'PAGES': 'PAGE UP / DOWN', 'LES SENTINELLES': 'THE SENTINELS',
    'IMPR. ÉCRAN': 'PRINT SCREEN', "L'OMBRE": 'THE SHADOW',
}

# Caméra : liste de clés (t, zoom, cx, cy, parallaxe_x, parallaxe_y, poussée_profondeur, roulis_deg)
#   cx, cy en fraction de l'image ; zoom 1 = l'image remplit l'écran ; parallaxe en px source.
SCENES = [
    dict(id='titre', img='01_plaine', dur=11, look='title',
         cam=[(0, 1.35, .5, .45, -30, 0, 0, 0), (11, 1.22, .5, .45, 30, 0, .02, 0)],
         subs=[], sfx=[('amb', 0, dict(kind='night', dur=11))]
         + [('key', 1.2 + i * .55, dict(big=1)) for i in range(6)]
         + [('boom', 4.7, {}), ('shimmer', 5.0, dict(dur=3)), ('whoosh', 9.8, dict(dur=1.5))]),

    dict(id='plaine', img='01_plaine', dur=24, look='night',
         cam=[(0, 1.55, .62, .32, -20, -6, 0, 0), (9, 1.30, .55, .42, 0, 0, .03, 0), (16, 1.6, .30, .55, 18, 0, .05, 0), (24, 1.85, .25, .60, 26, 4, .07, 0)],
         subs=[(2.0, 6.0, 'NARRATEUR', "Sous la lumière d'une lampe oubliée, il existe un royaume de plastique.", "Beneath the light of a forgotten lamp lies a kingdom of plastic."),
               (6.5, 10.5, 'NARRATEUR', "Cent cinq habitantes. Cent cinq touches.", "One hundred and five inhabitants. One hundred and five keys."),
               (11.0, 14.5, 'NARRATEUR', "On l'appelle… AZERTY.", "They call it… AZERTY."),
               (16.0, 21.0, 'LE CURSEUR', "Je clignote… donc j'existe.", "I blink… therefore I am.")],
         sfx=[('amb', 0, dict(kind='night', dur=24)), ('snow', 0, dict(dur=24)), ('lamp', 0, dict(dur=24)),
              ('heartbeat', 14.0, dict(n=8, period=1.0)), ('crackle', 21.6, {}), ('crackle', 22.2, {})]),

    dict(id='conseil', img='02_conseil', dur=24, look='cold',
         cam=[(0, 1.45, .5, .50, 0, -8, 0, 0), (12, 1.18, .5, .52, 0, 0, .02, 0), (24, 1.32, .5, .58, 0, 6, .05, 0)],
         subs=[(1.5, 5.0, 'NARRATEUR', "Mais un matin, plus rien ne s'écrivait.", "But one morning, nothing could be written anymore."),
               (5.5, 10.0, 'ÉCHAP', "Annulez tout ! Je ferme, je fuis, je fais disparaître les fenêtres…", "Cancel everything! I close, I flee, I make windows vanish…"),
               (10.3, 13.8, 'ÉCHAP', "…mais un royaume vide, je ne sais pas le remplir.", "…but an empty kingdom, I don't know how to fill."),
               (14.5, 18.5, 'ENTRÉE', "Moi, Entrée, je valide et je passe à la ligne.", "I am Enter. I confirm, and I start a new line."),
               (18.8, 22.5, 'ENTRÉE', "Mais pour valider… il faut d'abord des mots.", "But to confirm anything… first, we need words.")],
         sfx=[('amb', 0, dict(kind='cold', dur=24)), ('dissolve', 3.0, dict(dur=17)), ('glass', 0.2, {}),
              ('blade', 6.0, {}), ('clang', 19.2, {}), ('sheath', 21.0, {})]),

    dict(id='espace', img='03_espace', dur=20, look='dawn',
         cam=[(0, 1.40, .55, .30, -25, -10, 0, 0), (10, 1.15, .52, .42, 0, 0, .03, 0), (20, 1.30, .58, .36, 25, 8, .05, 0)],
         subs=[(1.5, 6.0, 'ESPACE', "Je suis Espace. Je ne dessine rien : je sépare les mots.", "I am Space. I draw nothing: I separate words."),
               (6.3, 10.3, 'ESPACE', "Sans moi… toutneseraitquunseulcri.", "Without me… everythingwouldbeonebigscream."),
               (11.0, 15.0, 'TAB', "Et moi, Tabulation : je fais bondir le curseur de case en case !", "And I'm Tab: I make the cursor leap from field to field!"),
               (15.3, 19.0, 'TAB', "Suivant ! Suivant ! Suivant !", "Next! Next! Next!")],
         hops=[1.0, 3.6, 6.4, 11.2, 12.6, 15.4, 16.6, 17.8],
         sfx=[('amb', 0, dict(kind='canyon', dur=20)), ('deep', 1.4, dict(dur=4.5)), ('deep', 6.2, dict(dur=4))]),

    dict(id='grand_a', img='04_grand_a', dur=24, look='violet',
         cam=[(0, 1.35, .38, .45, -15, 0, 0, 0), (10, 1.15, .45, .45, 0, 0, .02, 0), (11, 1.25, .62, .48, 0, 0, .02, 0), (19, 1.45, .75, .55, 10, 0, .04, 0), (24, 1.30, .45, .48, -10, 0, .04, 0)],
         subs=[(1.5, 5.5, 'MAJ', "Maintiens-moi, et une lettre devient majuscule.", "Hold me down, and a letter becomes a capital."),
               (5.8, 10.0, 'MAJ', "Je réveille aussi le haut des touches : les chiffres, le point, la barre oblique.", "I also wake the top of every key: numbers, full stop, slash."),
               (11.0, 15.5, 'VERR. MAJ', "MOI, JE CRIE ! JE SUIS VERROUILLAGE MAJUSCULE !", "I SHOUT! I AM CAPS LOCK!"),
               (15.8, 19.2, 'VERR. MAJ', "ON M'OUBLIE ALLUMÉ… ET ON LE REGRETTE.", "PEOPLE FORGET I'M ON… AND REGRET IT."),
               (20.2, 23.2, 'MAJ', "…Doucement.", "…Gently.")],
         sfx=[('amb', 0, dict(kind='violet', dur=24)), ('rise', 1.0, dict(dur=4)), ('stone', 5.0, {}),
              ('roar', 11.0, dict(dur=3.2)), ('axe', 11.6, {}), ('axe', 13.0, {}), ('roar', 15.8, dict(dur=2.6)),
              ('pages', 8.0, dict(dur=3)), ('pages', 20.5, dict(dur=2))]),

    dict(id='demolition', img='05_demolition', dur=20, look='dust',
         cam=[(0, 1.25, .5, .48, 0, 0, 0, 0), (10, 1.12, .5, .5, 0, 0, .03, 0), (20, 1.32, .5, .5, 0, 0, .06, 0)],
         subs=[(1.5, 5.0, 'RETOUR ARRIÈRE', "J'efface à gauche : ce qui vient d'être écrit.", "I erase to the left: what was just written."),
               (5.5, 9.5, 'SUPPR', "Moi, j'efface à droite : ce qui suit le curseur.", "I erase to the right: whatever follows the cursor."),
               (10.5, 14.5, 'RETOUR ARRIÈRE', "Nous ne détruisons pas.", "We don't destroy."),
               (15.0, 19.0, 'SUPPR', "Nous permettons de corriger.", "We let you fix things.")],
         sfx=[('amb', 0, dict(kind='site', dur=20)), ('jackhammer', 1.0, dict(dur=3.5)), ('wreck', 6.0, {}),
              ('jackhammer', 7.8, dict(dur=1.5)), ('wreck', 9.3, {}), ('slowmo', 10.2, dict(dur=9))]),

    dict(id='mages', img='06_mages', dur=24, look='magic',
         cam=[(0, 1.30, .45, .5, -35, 0, 0, -1.0), (12, 1.15, .5, .5, 0, 0, .03, 0), (24, 1.35, .52, .48, 35, 0, .06, 1.0)],
         subs=[(1.5, 4.5, 'CTRL', "Seul, je ne fais rien. Je combine.", "Alone, I do nothing. I combine."),
               (5.0, 8.5, 'ALT', "Moi, je voyage entre les fenêtres.", "I travel between windows."),
               (9.0, 13.5, 'ALTGR', "Et moi, AltGr, j'ouvre le troisième étage des touches…", "And I, AltGr, open the third floor of the keys…"),
               (13.8, 17.2, 'ALTGR', "…l'arobase, l'euro, les crochets. Le trésor caché.", "…the at sign, the euro, the brackets. The hidden treasure."),
               (17.6, 21.6, 'CTRL', "Ctrl + C, je copie. Ctrl + V, je colle.", "Ctrl + C, I copy. Ctrl + V, I paste.")],
         sfx=[('amb', 0, dict(kind='magic', dur=24)), ('shimmer', 0.5, dict(dur=6)), ('shimmer', 9, dict(dur=8)),
              ('pages', 5.2, dict(dur=2)), ('copy', 18.4, {}), ('copy', 20.2, {}), ('burst', 22.0, {})]),

    dict(id='accents', img='07_accents', dur=20, look='gold',
         cam=[(0, 1.30, .5, .40, -20, -10, 0, 0), (10, 1.12, .5, .48, 0, 0, .03, 0), (20, 1.32, .55, .52, 20, 5, .05, 0)],
         subs=[(1.5, 6.0, 'LES ACCENTS', "Nous sommes les accents : é, è, ç, à, ù.", "We are the accents: é, è, ç, à, ù."),
               (6.3, 9.8, 'LES ACCENTS', "Sans nous, « où » deviendrait « ou ».", "Without us, “où” (where) would become “ou” (or)."),
               (10.0, 13.5, 'LES ACCENTS', "Nous sommes l'âme du français.", "We are the soul of French."),
               (14.0, 15.7, 'VIRGULE', "Je respire.", "I breathe."),
               (16.0, 17.5, 'POINT', "Je termine.", "I end."),
               (17.8, 19.9, "POINT D'INTERROGATION", "Et moi… je doute ?", "And me… I wonder?")],
         sfx=[('amb', 0, dict(kind='gold', dur=20)), ('coins', 0, dict(dur=20)), ('tick', 14.2, {}), ('tock', 16.2, {}), ('question', 17.8, {})]),

    dict(id='fleches', img='08_fleches', dur=20, look='cyan',
         cam=[(0, 1.35, .35, .55, -20, 0, 0, 0), (10, 1.18, .5, .5, 0, 0, .04, 0), (20, 1.55, .78, .38, 15, 0, .08, 0)],
         subs=[(1.5, 6.0, 'LES FLÈCHES', "Haut, bas, gauche, droite. Nous déplaçons le curseur sans rien effacer.", "Up, down, left, right. We move the cursor without erasing a thing."),
               (7.0, 11.0, 'DÉBUT', "Début : je vous ramène au commencement de la ligne.", "Home: I take you back to the start of the line."),
               (11.3, 14.8, 'FIN', "Fin : je vous emmène au bout… de la ligne.", "End: I take you to the very end… of the line."),
               (15.5, 19.3, 'PAGES', "Et nous, on tourne les pages. Précédente… suivante.", "And we turn the pages. Previous… next.")],
         sfx=[('amb', 0, dict(kind='cyan', dur=20)), ('march', 0.5, dict(dur=19)), ('portal', 0, dict(dur=20)), ('pageflip', 16.8, {}), ('pageflip', 18.3, {})]),

    dict(id='fkeys', img='09_fkeys', dur=20, look='sunset',
         cam=[(0, 1.40, .22, .45, -25, 0, 0, 0), (9, 1.25, .45, .42, 0, 0, .02, 0), (15.5, 1.45, .80, .42, 15, 0, .04, 0), (20, 1.50, .82, .42, 18, 0, .05, 0)],
         subs=[(1.5, 5.5, 'F1', "F1 : au secours ! J'appelle l'aide.", "F1: help! I summon the help pages."),
               (6.0, 10.3, 'LES SENTINELLES', "F5, je rafraîchis. F11, plein écran. F12, les outils.", "F5, I refresh. F11, full screen. F12, the tools."),
               (11.0, 15.0, 'IMPR. ÉCRAN', "Et moi, Impr. écran, je capture l'instant…", "And I, Print Screen, capture the moment…"),
               (16.6, 19.4, 'IMPR. ÉCRAN', "…pour l'éternité.", "…forever.")],
         flash=15.5,
         sfx=[('amb', 0, dict(kind='sunset', dur=20)), ('flags', 0, dict(dur=20)), ('lantern', 0, dict(dur=20)),
              ('horn', 1.4, {}), ('refresh', 6.6, {}), ('shutter', 15.5, {})]),

    dict(id='ombre', img='10_ombre', dur=21, look='red',
         cam=[(0, 1.10, .5, .55, 0, 0, 0, 0), (8, 1.25, .5, .40, 0, -8, .04, 0), (21, 1.55, .5, .30, 0, -14, .09, 0)],
         subs=[(0.8, 3.8, 'NARRATEUR', "Alors vint l'Ombre.", "Then came the Shadow."),
               (4.2, 7.6, 'NARRATEUR', "Trois têtes. Un seul geste.", "Three heads. One single move."),
               (8.5, 12.8, "L'OMBRE", "GESTIONNAIRE DES TÂCHES. FIN DE TÂCHE.", "TASK MANAGER. END TASK."),
               (13.3, 18.0, "L'OMBRE", "TOUT DOIT S'ARRÊTER.", "EVERYTHING MUST STOP.")],
         sfx=[('amb', 0, dict(kind='doom', dur=21)), ('rumble', 0, dict(dur=21)), ('titan', 8.4, dict(dur=4.5)),
              ('titan', 13.2, dict(dur=5)), ('glitch', 9.0, {}), ('glitch', 12.0, {}), ('glitch', 14.5, {}),
              ('smash', 3.0, {}), ('smash', 6.5, {}), ('smash', 10.6, {}), ('smash', 17.2, {})]),

    dict(id='extinction', img='01_plaine', dur=9, look='dying',
         cam=[(0, 3.0, .245, .63, 0, 0, 0, 0), (9, 3.6, .245, .62, 0, 0, .03, 0)],
         subs=[(1.2, 6.0, 'LE CURSEUR', "Je… m'éteins…", "I'm… fading…")],
         sfx=[('heartbeat', 0.3, dict(n=5, period=1.0, slow=1.5)), ('flatline', 6.6, dict(dur=2.4))]),

    dict(id='ctrlz', img='11_ctrlz', dur=25, look='rewind',
         cam=[(0, 1.75, .5, .64, 0, 0, 0, 0), (9.5, 1.55, .5, .62, 0, 0, .02, 0), (17, 1.12, .5, .5, 0, 0, .05, 0), (25, 1.20, .5, .48, 0, 0, .06, 0)],
         subs=[(2.0, 5.2, 'ENTRÉE', "Il reste une combinaison.", "There's one combination left."),
               (6.0, 7.6, 'CTRL', "Ctrl…", "Ctrl…"),
               (8.0, 9.6, 'Z', "…Z.", "…Z."),
               (11.5, 16.5, 'NARRATEUR', "Ctrl + Z. Annuler. Le royaume se reconstruit, brique par brique.", "Ctrl + Z. Undo. The kingdom rebuilds itself, brick by brick."),
               (17.5, 22.8, 'Z', "Je ne suis pas la dernière lettre. Je suis le droit à l'erreur.", "I'm not the last letter. I am the right to make mistakes.")],
         rewind=(9.6, 17.0),
         sfx=[('amb', 0, dict(kind='hope', dur=25)), ('glow', 0.5, dict(dur=9)), ('key', 6.1, dict(big=1)), ('key', 8.1, dict(big=1)),
              ('rewind', 9.6, dict(dur=7.4)), ('click', 23.4, {})]),

    dict(id='sauvegarde', img='12_sauvegarde', dur=28, look='sunrise',
         cam=[(0, 1.55, .45, .62, -20, 0, 0, 0), (9, 1.30, .5, .45, 0, 0, .03, 0), (20, 1.15, .5, .35, 10, -6, .05, 0), (28, 1.45, .5, .20, 15, -10, .08, 0)],
         subs=[(2.0, 4.0, 'CTRL', "Ctrl + S.", "Ctrl + S."),
               (4.5, 7.8, 'NARRATEUR', "Et le royaume fut sauvegardé.", "And the kingdom was saved."),
               (9.0, 12.5, 'ESPACE', "Aucune touche ne sert à rien.", "No key is useless."),
               (13.0, 17.2, 'ENTRÉE', "Il n'y a que des rôles qu'on n'a pas encore compris.", "There are only roles we haven't understood yet."),
               (18.5, 24.0, 'NARRATEUR', "Cent cinq touches. Une seule phrase reste à écrire : la vôtre.", "One hundred and five keys. One sentence left to write: yours.")],
         flash=26.0,
         sfx=[('amb', 0, dict(kind='sunrise', dur=28)), ('key', 2.1, dict(big=1)), ('floppy', 2.4, dict(dur=3.2)),
              ('gallop', 8.0, dict(dur=10)), ('choir', 9.0, dict(dur=17)), ('bling', 25.8, {})]),

    dict(id='fin', img=None, dur=12, look='end', cam=[], subs=[],
         sfx=[('key', 1.0 + i * .35, dict(big=0)) for i in range(6)] + [('boom', 3.4, {}), ('shimmer', 3.6, dict(dur=5))]),
]


def timeline():
    """Début absolu de chaque scène (les scènes se chevauchent de XFADE)."""
    t, out = 0.0, []
    for i, s in enumerate(SCENES):
        out.append(t)
        t += s['dur'] - (XFADE if i < len(SCENES) - 1 else 0)
    return out, t


if __name__ == '__main__':
    starts, total = timeline()
    for s, t0 in zip(SCENES, starts):
        print(f"{t0:7.2f}  {s['id']:12s} {s['dur']:5.1f}s  {len(s['subs'])} sous-titres")
    print(f'durée totale : {total:.1f} s ({int(total // 60)} min {total % 60:.0f} s)')


def beats(t0, n, period=1.0, slow=1.0):
    """Instants des battements de cœur du curseur (ralentissent si slow > 1)."""
    out, t = [], t0
    for k in range(n):
        out.append(t)
        t += period * (1 + (slow - 1) * k / max(1, n - 1))
    return out


def hop_path(hops, t):
    """Position (dx, dy, angle) de Tab : sauts de case en case le long du pont."""
    spots = [(0, 0), (-270, -85), (-540, -170)]
    seq = [0, 1, 2, 1, 0, 1, 2, 1, 0]
    D = 0.75
    pos = 0
    for i, h in enumerate(hops):
        a, b = spots[seq[i]], spots[seq[i + 1]]
        if t < h:
            break
        if t < h + D:
            p = (t - h) / D
            e = p * p * (3 - 2 * p)
            x = a[0] + (b[0] - a[0]) * e
            y = a[1] + (b[1] - a[1]) * e - 170 * 4 * p * (1 - p)
            ang = (8 if b[0] < a[0] else -8) * 4 * p * (1 - p) * 2
            return x, y, ang, p
        pos = i + 1
    x, y = spots[seq[pos]]
    import math
    return x, y + 8 * math.sin(t * 2 * math.pi * 0.6), 2 * math.sin(t * 1.7), -1
