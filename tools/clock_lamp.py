# The Clockmaker's and the Lamplighter's own pictures.   python tools/clock_lamp.py
# Icons are final and go at the end of public/icons.png and public/gear.png; a
# second run replaces them. Cards and portraits are PLAIN PLACEHOLDERS and are only
# made while the file is missing, so drawn ones are never overwritten.
import json, math, os
from PIL import Image, ImageDraw

INK, D, B, G, Y, W = "#0b111c", "#6c3930", "#995133", "#d9983a", "#ffce78", "#fff1ba"
TEAL, PALE, ICE = "#36626a", "#88b6ab", "#d7f3ea"
SLATE, GREY = "#35414d", "#66757f"
RED, HOT, BLUE, SKY = "#c8401f", "#ff7b36", "#3f77c9", "#bfe3ff"


def pen(n=24):
    im = Image.new("RGBA", (n, n))
    return im, ImageDraw.Draw(im)


def rim(im):
    n = im.width
    a, out = im.load(), im.copy()
    for y in range(n):
        for x in range(n):
            if a[x, y][3] == 0 and any(
                0 <= x + i < n and 0 <= y + j < n and a[x + i, y + j][3]
                for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))
            ):
                out.putpixel((x, y), (11, 17, 28, 255))
    return out


def dial(d, x, y, r, hands=((0, -0.6), (0.45, 0.2)), face=W, case=G):
    d.ellipse([x - r, y - r, x + r, y + r], fill=case)
    d.arc([x - r, y - r, x + r, y + r], 180, 290, fill=Y)
    k = r - 2
    d.ellipse([x - k, y - k, x + k, y + k], fill=face)
    for i, j in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        d.point([(x + i * (k - 1), y + j * (k - 1))], fill=B)
    for i, j in hands:
        d.line([(x, y), (x + i * k, y + j * k)], fill=INK)


def flame(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=RED)
    d.polygon([(x - r, y), (x, y - r * 2.2), (x + r, y)], fill=RED)
    k = r * 0.6
    d.ellipse([x - k, y - k, x + k, y + k], fill=HOT)
    d.polygon([(x - k, y), (x, y - k * 2), (x + k, y)], fill=HOT)
    d.rectangle([x, y - 1, x, y + 1], fill=W)


def watch():
    im, d = pen()
    d.ellipse([9, 0, 14, 5], outline=G, width=1)
    d.rectangle([11, 4, 12, 6], fill=B)
    dial(d, 12, 14, 8, ((0, -0.7), (-0.55, 0.25)))
    # The way its hands run: backwards.
    d.arc([4, 6, 20, 22], 200, 250, fill=RED)
    d.polygon([(4, 9), (4, 13), (8, 12)], fill=RED)
    return rim(im)


def tick():
    im, d = pen()
    d.line([(4, 20), (12, 11)], fill=Y, width=3)
    d.line([(20, 20), (12, 5)], fill=G, width=3)
    d.ellipse([10, 9, 14, 13], fill=B)
    for x, y in ((12, 1), (3, 21)):
        d.rectangle([x - 1, y, x + 1, y], fill=W)
        d.rectangle([x, y - 1, x, y + 1], fill=W)
    return rim(im)


def minute():
    im, d = pen()
    dial(d, 12, 12, 9, (), face=TEAL, case=PALE)
    d.rectangle([8, 7, 10, 16], fill=ICE)
    d.rectangle([14, 7, 16, 16], fill=ICE)
    return rim(im)


def rewind():
    im, d = pen()
    for x, k in ((19, W), (13, PALE), (7, TEAL)):
        d.ellipse([x - 2, 11, x + 2, 20], fill=k)
        d.rectangle([x - 1, 8, x + 1, 9], fill=k)
    d.arc([4, 1, 19, 13], 190, 350, fill=Y, width=2)
    d.polygon([(2, 3), (2, 9), (8, 8)], fill=Y)
    return rim(im)


def coat():
    im, d = pen()
    d.polygon([(7, 3), (16, 3), (21, 8), (19, 11), (17, 9), (18, 21), (5, 21), (6, 9), (4, 11), (2, 8)], fill=SLATE)
    d.line([(11, 4), (11, 21)], fill=INK)
    for y in (8, 13, 18):
        d.ellipse([12, y - 1, 15, y + 2], fill=G)
        d.point([(13, y)], fill=W)
    d.polygon([(8, 3), (15, 3), (11, 8)], fill=RED)
    return rim(im)


def spring():
    im, d = pen()
    for i, r in enumerate((9, 7, 5, 3)):
        d.arc([12 - r, 12 - r, 12 + r, 12 + r], 40 * i, 300 + 40 * i, fill=(G, Y, G, W)[i], width=2)
    d.line([(20, 14), (22, 20)], fill=G, width=2)
    return rim(im)


def pole(long=False):
    im, d = pen()
    a, b = ((2, 22), (18, 4)) if long else ((4, 21), (16, 7))
    d.line([a, b], fill=B, width=3)
    d.line([(a[0] + 1, a[1] - 2), b], fill=G, width=1)
    d.line([(b[0] - 3, b[1]), (b[0] + 1, b[1] + 3)], fill=G, width=2)
    if long:
        d.line([(7, 14), (11, 18)], fill=Y, width=1)
    flame(d, b[0] + 2, b[1] - 1 + (1 if long else 0), 2.4 if long else 3)
    return rim(im)


def thrust():
    im, d = pen()
    d.line([(1, 13), (15, 13)], fill=B, width=3)
    d.line([(1, 12), (15, 12)], fill=G, width=1)
    d.polygon([(14, 7), (23, 13), (14, 19)], fill=RED)
    d.polygon([(14, 10), (20, 13), (14, 16)], fill=HOT)
    d.rectangle([14, 13, 17, 13], fill=W)
    for y in (6, 19):
        d.line([(3, y), (9, y)], fill=PALE)
    return rim(im)


def moths():
    im, d = pen()
    for x, y, k in ((7, 8, W), (17, 6, PALE), (12, 17, Y)):
        d.polygon([(x, y), (x - 5, y - 4), (x - 4, y + 3)], fill=k)
        d.polygon([(x, y), (x + 5, y - 4), (x + 4, y + 3)], fill=k)
        d.rectangle([x, y - 2, x, y + 3], fill=D)
    return rim(im)


def oil():
    im, d = pen()
    for x, y, w in ((2, 18, 7), (8, 20, 8), (15, 17, 7)):
        d.ellipse([x, y - 1, x + w, y + 3], fill=SLATE)
        d.rectangle([x + 2, y, x + 4, y], fill=PALE)
    for x, y, r in ((6, 14, 2.2), (12, 15, 2.8), (18, 13, 2.2)):
        flame(d, x, y, r)
    return rim(im)


def globe():
    im, d = pen()
    d.rectangle([9, 1, 14, 3], fill=G)
    d.ellipse([4, 3, 19, 18], fill=TEAL)
    d.arc([4, 3, 19, 18], 170, 260, fill=ICE, width=2)
    flame(d, 12, 12, 2.6)
    d.rectangle([7, 18, 16, 20], fill=B)
    d.rectangle([7, 18, 16, 18], fill=Y)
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


append("icons", {
    "tick": tick, "minute": minute, "rewind": rewind, "watch": watch,
    "thrust": thrust, "moths": moths, "oil": oil, "pole": pole,
})
append("gear", {"own8": coat, "own9": spring, "own10": lambda: pole(True), "own11": globe})


# ---- Placeholders: a flat shape and the thing it carries, nothing more.
def person(w, h, hurt, who):
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    u = w / 100
    cloth, face = ("#2c3b48", "#7b6a5d") if not hurt else ("#3a2c33", "#6b5a52")
    d.ellipse([16 * u, 74 * u, 84 * u, 204 * u], fill=cloth)
    d.ellipse([34 * u, 24 * u, 70 * u, 72 * u], fill=face)
    if who == "clock":
        # A round cap, and a watch held up on a chain.
        d.pieslice([30 * u, 14 * u, 74 * u, 62 * u], 180, 360, fill=cloth)
        x, y, r = 82 * u, 46 * u, 13 * u
        d.line([(x, y - r), (62 * u, 92 * u)], fill="#995133", width=max(1, int(2 * u)))
        d.ellipse([x - r, y - r, x + r, y + r], fill="#d9983a")
        d.ellipse([x - r * 0.75, y - r * 0.75, x + r * 0.75, y + r * 0.75], fill="#fff1ba" if not hurt else "#66757f")
        d.line([(x, y), (x, y - r * 0.6)], fill="#0b111c", width=max(1, int(2 * u)))
        d.line([(x, y), (x - r * 0.5, y + r * 0.2)], fill="#0b111c", width=max(1, int(2 * u)))
    else:
        # A tall hat, and a pole with a small flame.
        d.rectangle([28 * u, 28 * u, 76 * u, 34 * u], fill=cloth)
        d.rectangle([36 * u, 6 * u, 68 * u, 30 * u], fill=cloth)
        d.line([(88 * u, 20 * u), (74 * u, h)], fill="#995133", width=max(2, int(4 * u)))
        if not hurt:
            glow = Image.new("RGBA", (w, h))
            ImageDraw.Draw(glow).ellipse([68 * u, -4 * u, 108 * u, 36 * u], fill=(255, 206, 120, 70))
            im.alpha_composite(glow)
            flame(ImageDraw.Draw(im), 88 * u, 16 * u, 5 * u)
    return im


def missing(path, make):
    if not os.path.exists(path):
        make().save(path, optimize=True)


def card(who):
    im = Image.new("RGBA", (260, 390))
    d = ImageDraw.Draw(im)
    for y in range(390):
        k = y / 390
        d.line([(0, y), (260, y)], fill=(int(22 + 16 * k), int(50 - 14 * k), int(60 - 16 * k), 255))
    im.alpha_composite(person(236, 330, False, who), (12, 60))
    im.alpha_composite(Image.open("public/frame.png").convert("RGBA"))
    return im


for who in ("clock", "lamp"):
    missing(f"public/{who}.png", lambda: card(who))
    for mood in ("calm", "hurt"):
        for part, (w, h) in (("", (200, 260)), ("-face", (96, 96))):
            missing(f"public/portrait-{who}-{mood}{part}.png", lambda: person(w, h, mood == "hurt", who))
