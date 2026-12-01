"""Crée les icônes de l'application (tour de briques + casque) avec Pillow."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

DOSSIER = Path(__file__).resolve().parent.parent / "icones"
DOSSIER.mkdir(exist_ok=True)


def icone(taille):
    s = taille / 512
    im = Image.new("RGB", (taille, taille), "#FFB300")
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, taille, taille], radius=int(90 * s), fill="#FFB300")
    d.ellipse([int(60 * s), int(380 * s), int(452 * s), int(560 * s)], fill="#FB8C00")
    briques = [("#E53935", 136, 330, 240), ("#1E88E5", 156, 250, 200), ("#43A047", 176, 170, 160)]
    for col, x, y, w in briques:
        d.rounded_rectangle([int(x * s), int(y * s), int((x + w) * s), int((y + 72) * s)], radius=int(12 * s), fill=col)
        for k in range(w // 60):
            cx = x + 30 + k * 60
            d.rounded_rectangle([int((cx - 14) * s), int((y - 14) * s), int((cx + 14) * s), int((y + 4) * s)], radius=int(5 * s), fill=col)
    d.pieslice([int(150 * s), int(40 * s), int(362 * s), int(250 * s)], 180, 360, fill="#FDD835", outline="#F57F17", width=max(1, int(8 * s)))
    d.rounded_rectangle([int(120 * s), int(138 * s), int(392 * s), int(168 * s)], radius=int(12 * s), fill="#FBC02D")
    d.rectangle([int(244 * s), int(52 * s), int(268 * s), int(140 * s)], fill="#FFF59D")
    return im


for t in (180, 192, 512):
    icone(t).save(DOSSIER / f"icone-{t}.png")
    print("ok", t)
sys.exit(0)
