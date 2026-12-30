# The Bell Ringer's own pictures.   python tools/ringer.py   (needs Pillow)
# Icons are final and go at the end of public/icons.png and public/gear.png; a
# second run replaces them. Card and portraits are PLAIN PLACEHOLDERS, waiting for
# drawn ones of the same name and size: bell.png and portrait-bell-*.png.
import json, sys
from PIL import Image, ImageDraw

PAL = {
    "#": "#0b111c", "d": "#6c3930", "b": "#995133", "g": "#d9983a", "y": "#ffce78",
    "w": "#fff1ba", "t": "#36626a", "p": "#88b6ab", "i": "#d7f3ea", "s": "#35414d",
    "m": "#66757f", "r": "#c8401f", "h": "#ff7b36",
}
BELL = [
    ".........####...........", ".........#dd#...........", ".........#bd#...........",
    ".........#bd#...........", "........##gg##..........", ".......#yyggbb#.........",
    ".......#ywggbb#.........", "......#yywgg#bb#........", "......#ywggg#gb#........",
    "......#ywgg#gbb#........", ".....#yywggg#gbb#.......", ".....#ywwgg#ggbb#.......",
    ".....#ywggg#ggbb#.......", "....#yywgggg#gbbb#......", "....#ywwgggggggbb#......",
    "...##############.......",
]


def grid(rows, ox=0, oy=0):
    im = Image.new("RGBA", (24, 24))
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c in PAL and 0 <= x + ox < 24 and 0 <= y + oy < 24:
                k = PAL[c]
                im.putpixel((x + ox, y + oy), tuple(int(k[i : i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


def small_bell(d, x, y, k=1.0, body="#d9983a", light="#ffce78"):
    d.rectangle([x - 1, y - 6 * k, x, y - 3 * k], fill=PAL["b"])
    d.polygon([(x - 2 * k, y - 3 * k), (x + 1.5 * k, y - 3 * k), (x + 3.5 * k, y + 3 * k), (x - 4 * k, y + 3 * k)], fill=body)
    d.line([(x - 2 * k, y - 2 * k), (x - 3 * k, y + 2 * k)], fill=light)
    d.rectangle([x - 4 * k, y + 3 * k, x + 3.5 * k, y + 3 * k], fill=PAL["d"])


def rim(im):
    a, out = im.load(), im.copy()
    for y in range(24):
        for x in range(24):
            if a[x, y][3] == 0 and any(
                0 <= x + i < 24 and 0 <= y + j < 24 and a[x + i, y + j][3]
                for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))
            ):
                out.putpixel((x, y), (11, 17, 28, 255))
    return out


def handbell():
    im = grid(BELL, 1, 2)
    d = ImageDraw.Draw(im)
    d.rectangle([4, 18, 19, 19], fill=PAL["b"])
    d.rectangle([5, 18, 9, 18], fill=PAL["y"])
    d.rectangle([10, 20, 13, 21], fill=PAL["w"])
    return rim(im)


def toll():
    # A bell with rings running out of it to both sides.
    im = Image.new("RGBA", (24, 24))
    d = ImageDraw.Draw(im)
    small_bell(d, 12, 12, 1.4)
    for r in (9, 11):
        d.arc([12 - r, 12 - r, 12 + r, 12 + r], 140, 220, fill=PAL["i"])
        d.arc([12 - r, 12 - r, 12 + r, 12 + r], -40, 40, fill=PAL["i"])
    return rim(im)


def drop():
    # A bell on a cut rope, falling on the stones.
    im = Image.new("RGBA", (24, 24))
    d = ImageDraw.Draw(im)
    for y in range(1, 7, 2):
        d.rectangle([11, y, 12, y], fill=PAL["w"])
    small_bell(d, 12, 13, 1.5)
    for x0, y0, x1, y1 in ((3, 20, 7, 21), (10, 21, 14, 22), (17, 20, 21, 21)):
        d.rectangle([x0, y0, x1, y1], fill=PAL["p"])
    d.line([(4, 17), (6, 15)], fill=PAL["i"])
    d.line([(20, 17), (18, 15)], fill=PAL["i"])
    return rim(im)


def note():
    # Two footsteps, and a note standing where they were.
    im = Image.new("RGBA", (24, 24))
    d = ImageDraw.Draw(im)
    d.ellipse([2, 19, 7, 21], fill=PAL["m"])
    d.ellipse([9, 20, 14, 22], fill=PAL["m"])
    d.rectangle([15, 3, 16, 14], fill=PAL["w"])
    d.polygon([(16, 3), (21, 6), (21, 9), (16, 6)], fill=PAL["w"])
    d.ellipse([10, 12, 16, 16], fill=PAL["y"])
    d.arc([5, 5, 19, 19], 150, 215, fill=PAL["p"])
    return rim(im)


def rope():
    # Own piece: a second bell rope, coiled.
    im = Image.new("RGBA", (24, 24))
    d = ImageDraw.Draw(im)
    for i in range(3):
        d.ellipse([4, 4 + i * 4, 17, 11 + i * 4], outline=PAL["g"], width=2)
        d.arc([4, 4 + i * 4, 17, 11 + i * 4], 160, 260, fill=PAL["w"], width=1)
    d.line([(16, 15), (19, 21)], fill=PAL["r"], width=3)
    return rim(im)


def clapper():
    # Own piece: a clapper dipped in wax.
    im = Image.new("RGBA", (24, 24))
    d = ImageDraw.Draw(im)
    d.ellipse([9, 2, 14, 7], outline=PAL["g"], width=2)
    d.rectangle([11, 7, 12, 14], fill=PAL["b"])
    d.ellipse([7, 12, 16, 21], fill=PAL["g"])
    d.ellipse([7, 15, 16, 21], fill=PAL["r"])
    d.rectangle([9, 14, 10, 16], fill=PAL["w"])
    return rim(im)


def append(name, clips):
    meta = json.load(open(f"public/{name}.json"))
    sheet = Image.open(f"public/{name}.png").convert("RGBA")
    w, h = meta["cell"]
    old = [c for k, c in meta["clips"].items() if k not in clips]
    first = max(max(c["frames"]) for c in old) + 1
    rows = -(-(first + len(clips)) // meta["columns"])
    out = Image.new("RGBA", (sheet.width, rows * h))
    out.paste(sheet.crop((0, 0, sheet.width, min(sheet.height, out.height))), (0, 0))
    for i, (k, fn) in enumerate(clips.items()):
        n = first + i
        x, y = (n % meta["columns"]) * w, (n // meta["columns"]) * h
        out.paste(Image.new("RGBA", (w, h)), (x, y))
        out.paste(fn(), (x, y))
        meta["clips"][k] = {**next(iter(meta["clips"].values())), "frames": [n]}
    out.save(f"public/{name}.png", optimize=True)
    json.dump(meta, open(f"public/{name}.json", "w"))


append("icons", {"toll": toll, "drop": drop, "note": note, "handbell": handbell})
append("gear", {"own6": rope, "own7": clapper})


# ---- Placeholders
def person(w, h, hurt):
    # A flat grey-blue shape in a hood, holding up a lit bell. Nothing more.
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    u = w / 100
    cloth, face = ("#2c3b48", "#7b6a5d") if not hurt else ("#3a2c33", "#6b5a52")
    d.ellipse([50 * u - 34 * u, 74 * u, 50 * u + 34 * u, 74 * u + 130 * u], fill=cloth)
    d.ellipse([32 * u, 22 * u, 72 * u, 72 * u], fill=cloth)
    d.ellipse([40 * u, 34 * u, 66 * u, 68 * u], fill=face)
    d.rectangle([68 * u, 46 * u, 76 * u, 92 * u], fill=cloth)
    bx, by, k = 78 * u, 34 * u, 3.4 * u
    if not hurt:
        for r, a in ((26, 40), (18, 70)):
            glow = Image.new("RGBA", (w, h))
            ImageDraw.Draw(glow).ellipse([bx - r * u, by - r * u, bx + r * u, by + r * u], fill=(255, 206, 120, a))
            im.alpha_composite(glow)
        d = ImageDraw.Draw(im)
    small_bell(d, bx, by, k)
    return im


for mood in ("calm", "hurt"):
    size = Image.open(f"public/portrait-sweep-{mood}.png").size
    full = person(size[0], size[1], mood == "hurt")
    full.save(f"public/portrait-bell-{mood}.png", optimize=True)
    fs = Image.open(f"public/portrait-sweep-{mood}-face.png").size
    person(fs[0], fs[1], mood == "hurt").save(f"public/portrait-bell-{mood}-face.png", optimize=True)
card = Image.new("RGBA", (260, 390), "#16323c")
d = ImageDraw.Draw(card)
for y in range(390):
    k = y / 390
    d.line([(0, y), (260, y)], fill=(int(22 + 16 * k), int(50 - 14 * k), int(60 - 16 * k), 255))
card.alpha_composite(person(236, 330, False), (12, 60))
card.alpha_composite(Image.open("public/frame.png").convert("RGBA"))
card.save("public/bell.png", optimize=True)
