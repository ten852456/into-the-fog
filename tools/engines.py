# Draws the sixteen bound engines for cards and the skill bar, 48 x 48 each.
#   python tools/engines.py     (needs Pillow; writes public/engines.png and .json)
import json, math
from PIL import Image, ImageDraw

INK = "#0b111c"
D, B, G, Y, W = "#6c3930", "#995133", "#d9983a", "#ffce78", "#fff1ba"
RED, HOT = "#c8401f", "#ff7b36"
TEAL, PALE, ICE = "#36626a", "#88b6ab", "#d7f3ea"
SMOKE = ["#1b2430", "#35414d", "#66757f"]
NIGHT, BLUE = "#203966", "#5b86c2"


def pen():
    im = Image.new("RGBA", (48, 48))
    return im, ImageDraw.Draw(im)


def outline(im):
    a, out = im.load(), im.copy()
    b = out.load()
    for y in range(48):
        for x in range(48):
            if a[x, y][3] == 0 and any(
                0 <= x + i < 48 and 0 <= y + j < 48 and a[x + i, y + j][3]
                for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))
            ):
                b[x, y] = (11, 17, 28, 255)
    return out


def flame(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=RED)
    d.polygon([(x - r, y), (x, y - r * 2.1), (x + r, y)], fill=RED)
    k = r * 0.65
    d.ellipse([x - k, y - k, x + k, y + k * 1.1], fill=HOT)
    d.polygon([(x - k, y), (x, y - k * 2), (x + k, y)], fill=HOT)
    k = r * 0.32
    d.ellipse([x - k, y - k, x + k, y + k], fill=W)


def wheel():
    im, d = pen()
    for i in range(3):
        a = i * 2 * math.pi / 3 - 1.2
        for j in range(12):
            # Each arm bends back as it turns, hotter towards the hub.
            r = 9 + j * 1.15
            b = a - j * 0.075
            x, y = 24 + math.cos(b) * r, 24 + math.sin(b) * r
            w = 4.2 - j * 0.16
            d.ellipse([x - w, y - w, x + w, y + w], fill=RED if j > 8 else HOT)
        for j in range(9):
            r = 9 + j * 1.15
            b = a - j * 0.075
            x, y = 24 + math.cos(b) * r, 24 + math.sin(b) * r
            d.ellipse([x - 1.8, y - 1.8, x + 1.8, y + 1.8], fill=Y if j < 6 else HOT)
    for i in range(8):
        a = i * math.pi / 4
        x, y = 24 + math.cos(a) * 9, 24 + math.sin(a) * 9
        d.rectangle([x - 2, y - 2, x + 2, y + 2], fill=B)
    d.ellipse([15, 15, 33, 33], fill=G)
    d.ellipse([17, 16, 31, 30], fill=Y)
    d.ellipse([19, 19, 29, 29], fill=D)
    d.ellipse([21, 21, 27, 27], fill=HOT)
    d.rectangle([23, 23, 25, 25], fill=W)
    return outline(im)


def snow():
    im, d = pen()
    # A brass hopper with burnt snow sifting out of it.
    d.polygon([(7, 7), (41, 7), (31, 19), (17, 19)], fill=G)
    d.polygon([(7, 7), (17, 7), (21, 19), (17, 19)], fill=Y)
    d.polygon([(35, 7), (41, 7), (31, 19), (28, 19)], fill=B)
    d.rectangle([5, 4, 43, 7], fill=Y)
    d.rectangle([5, 7, 43, 8], fill=B)
    d.rectangle([19, 19, 29, 22], fill=B)
    for x, y, r, c in ((12, 9, 4, 1), (21, 6, 5, 2), (31, 7, 4, 1), (26, 4, 3, 2)):
        d.ellipse([x - r, y - 3 - r, x + r, y - 3 + r], fill=SMOKE[c])
    im = outline(im)
    d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(((24, 25), (17, 28), (31, 29), (23, 32), (12, 34), (36, 35), (28, 37), (18, 39), (9, 42), (33, 42), (24, 44), (40, 43))):
        c = SMOKE[2] if i % 3 else HOT
        d.rectangle([x - 2, y, x + 2, y], fill=c)
        d.rectangle([x, y - 2, x, y + 2], fill=c)
        d.point([(x, y)], fill=ICE if i % 3 else W)
    return im


def chime():
    im, d = pen()
    d.arc([14, 0, 34, 16], 180, 360, fill=G, width=2)
    d.rectangle([5, 9, 43, 13], fill=G)
    d.rectangle([5, 9, 43, 10], fill=Y)
    d.rectangle([5, 13, 43, 13], fill=B)
    for i, (x, n) in enumerate(((9, 18), (17, 25), (31, 25), (39, 18))):
        d.line([(x, 13), (x, 17)], fill=Y)
        d.polygon([(x - 3, 17), (x + 3, 19), (x + 2, 17 + n), (x - 1, 14 + n)], fill=PALE)
        d.polygon([(x - 3, 17), (x, 18), (x - 1, 14 + n)], fill=ICE)
        d.line([(x + 2, 20), (x + 1, 14 + n)], fill=TEAL)
    d.line([(24, 13), (24, 18)], fill=Y)
    d.polygon([(21, 18), (27, 18), (30, 30), (18, 30)], fill=Y)
    d.polygon([(26, 18), (27, 18), (30, 30), (27, 30)], fill=B)
    d.rectangle([17, 30, 31, 32], fill=G)
    d.ellipse([22, 32, 26, 37], fill=W)
    return outline(im)


def lantern():
    im, d = pen()

    def lamp(x, y, frame, lit, core, dark):
        d.arc([x - 5, y - 13, x + 5, y - 3], 180, 360, fill=frame, width=2)
        d.polygon([(x - 7, y - 7), (x + 7, y - 7), (x + 4, y - 11), (x - 4, y - 11)], fill=frame)
        d.rectangle([x - 6, y - 7, x + 6, y + 9], fill=dark)
        d.rectangle([x - 4, y - 5, x + 4, y + 7], fill=lit)
        d.rectangle([x - 2, y - 2, x + 2, y + 5], fill=core)
        d.rectangle([x - 7, y + 9, x + 7, y + 12], fill=frame)

    for w, c in ((9, "#4f8f97"), (5, PALE), (2, ICE)):
        d.line([(13, 17), (35, 31)], fill=c, width=w)
    lamp(12, 16, G, Y, W, B)
    lamp(36, 32, BLUE, NIGHT, "#a9d2ff", "#13223c")
    return outline(im)


def train():
    im, d = pen()
    # A folded letter for an engine, a wax seal for its lamp, two envelopes behind.
    d.rectangle([4, 24, 15, 35], fill="#c9b98a")
    d.polygon([(4, 24), (15, 24), (9, 30)], fill=W)
    d.rectangle([17, 23, 28, 35], fill="#e2d3a2")
    d.polygon([(17, 23), (28, 23), (22, 29)], fill=W)
    d.rectangle([30, 19, 44, 35], fill=W)
    d.polygon([(30, 19), (44, 19), (37, 27)], fill="#d9c992")
    d.line([(30, 19), (37, 27), (44, 19)], fill=B)
    d.rectangle([32, 11, 37, 19], fill=G)
    d.rectangle([31, 9, 38, 11], fill=Y)
    d.ellipse([39, 26, 46, 33], fill=RED)
    d.ellipse([41, 28, 44, 31], fill=HOT)
    d.rectangle([4, 35, 45, 36], fill=B)
    for x in (9, 22, 34, 42):
        d.ellipse([x - 4, 34, x + 4, 42], fill=G)
        d.ellipse([x - 2, 36, x + 2, 40], fill=D)
    for x, y, r in ((29, 7, 3), (22, 5, 4), (14, 6, 3)):
        d.ellipse([x - r, y - r, x + r, y + r], fill=SMOKE[2])
    return outline(im)


def candles():
    im, d = pen()
    for x, h in ((11, 15), (24, 21), (37, 12)):
        top = 38 - h
        d.rectangle([x - 4, top, x + 4, 38], fill="#e7d9b0")
        d.rectangle([x - 4, top, x - 2, 38], fill=W)
        d.rectangle([x + 3, top + 1, x + 4, 38], fill="#b39171")
        d.rectangle([x + 1, top, x + 2, top + 5], fill=W)
        d.line([(x, top - 3), (x, top)], fill=INK)
        flame(d, x, top - 5, 3.4)
    d.rectangle([4, 38, 44, 41], fill=G)
    d.rectangle([4, 38, 44, 38], fill=Y)
    d.rectangle([8, 42, 40, 43], fill=B)
    d.ellipse([19, 35, 29, 45], fill=RED)
    d.ellipse([22, 38, 26, 42], fill=HOT)
    return outline(im)


def handbell(d, x, y, k, lit=True):
    # A small brass bell on a short handle, its mouth down.
    d.rectangle([x - 1, y - 9 * k, x + 1, y - 4 * k], fill=D)
    d.polygon([(x - 2 * k, y - 4 * k), (x + 2 * k, y - 4 * k), (x + 4 * k, y + 3 * k), (x - 4 * k, y + 3 * k)], fill=G)
    d.polygon([(x - 2 * k, y - 4 * k), (x - k, y - 4 * k), (x - 2 * k, y + 3 * k), (x - 4 * k, y + 3 * k)], fill=Y)
    d.rectangle([x - 5 * k, y + 3 * k, x + 5 * k, y + 4 * k], fill=B)
    d.ellipse([x - k, y + 4 * k, x + k, y + 6 * k], fill=W if lit else D)


def peal():
    im, d = pen()
    # Three bells on one wheel rim, the top one ringing.
    d.ellipse([8, 8, 40, 40], outline=B, width=3)
    d.ellipse([20, 20, 28, 28], fill=G)
    for a in (-90, 30, 150):
        x, y = 24 + math.cos(math.radians(a)) * 16, 24 + math.sin(math.radians(a)) * 16
        d.line([(24, 24), (x, y)], fill=B, width=2)
    for a, lit in ((30, False), (150, False), (-90, True)):
        x, y = 24 + math.cos(math.radians(a)) * 15, 25 + math.sin(math.radians(a)) * 15
        handbell(d, x, y, 1.5, lit)
    im = outline(im)
    d = ImageDraw.Draw(im)
    for r in (9, 13):
        d.arc([24 - r, 12 - r, 24 + r, 12 + r], 195, 235, fill=PALE)
        d.arc([24 - r, 12 - r, 24 + r, 12 + r], 305, 345, fill=PALE)
    return im


def cobbles():
    im, d = pen()
    # Street stones, and a chime standing up from each one that was stepped on.
    for x, y, w in ((3, 34, 13), (17, 38, 14), (32, 33, 13), (10, 41, 12), (26, 42, 12)):
        d.rounded_rectangle([x, y, x + w, y + 6], 3, fill=SMOKE[1])
        d.rectangle([x + 2, y, x + w - 3, y + 1], fill=SMOKE[2])
    for x, y, k in ((9, 27, 1.5), (24, 24, 2.1), (39, 26, 1.5)):
        handbell(d, x, y, k)
    im = outline(im)
    d = ImageDraw.Draw(im)
    for x, y, r in ((9, 27, 8), (24, 24, 11), (39, 26, 8)):
        d.arc([x - r, y - r, x + r, y + r], 200, 340, fill=PALE)
    return im


def clockface(d, x, y, r, hands, face=W):
    d.ellipse([x - r, y - r, x + r, y + r], fill=G)
    d.arc([x - r, y - r, x + r, y + r], 170, 290, fill=Y, width=2)
    k = r - 3
    d.ellipse([x - k, y - k, x + k, y + k], fill=face)
    for i in range(12):
        a = i * math.pi / 6
        d.point([(x + math.cos(a) * (k - 1.5), y + math.sin(a) * (k - 1.5))], fill=B)
    for i, j, w in hands:
        d.line([(x, y), (x + i * k, y + j * k)], fill=INK, width=w)


def pendulum():
    im, d = pen()
    # A clock case at the top, its weight far out to one side, and where it was.
    d.rectangle([17, 2, 31, 6], fill=B)
    d.rectangle([17, 2, 31, 3], fill=G)
    for x, y, c in ((9, 31, SMOKE[1]), (16, 38, SMOKE[2])):
        d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=c)
    d.line([(24, 6), (37, 33)], fill=G, width=3)
    d.line([(23, 6), (36, 33)], fill=Y, width=1)
    d.ellipse([29, 27, 46, 44], fill=G)
    d.ellipse([31, 28, 43, 40], fill=Y)
    d.ellipse([34, 31, 38, 35], fill=W)
    return outline(im)


def midnight():
    im, d = pen()
    clockface(d, 24, 26, 18, ((0, -0.85, 3), (0, -0.6, 3)), face=NIGHT)
    d.line([(24, 26), (24, 13)], fill=W, width=2)
    d.arc([14, 16, 34, 36], 300, 60, fill=BLUE, width=2)
    im = outline(im)
    d = ImageDraw.Draw(im)
    for x, y in ((6, 8), (42, 8), (4, 40), (44, 41)):
        d.rectangle([x - 2, y, x + 2, y], fill=ICE)
        d.rectangle([x, y - 2, x, y + 2], fill=ICE)
    return im


def lighthouse():
    im, d = pen()
    d.polygon([(24, 13), (47, 4), (47, 22)], fill=Y)
    d.polygon([(24, 13), (47, 9), (47, 17)], fill=W)
    d.polygon([(24, 13), (2, 8), (2, 18)], fill=G)
    d.rectangle([20, 20, 27, 43], fill=D)
    d.rectangle([20, 20, 22, 43], fill=B)
    d.rectangle([15, 42, 32, 45], fill=B)
    d.rectangle([17, 7, 30, 20], fill=G)
    d.rectangle([19, 9, 28, 18], fill=W)
    d.polygon([(15, 7), (32, 7), (24, 1)], fill=B)
    return outline(im)


def running():
    im, d = pen()
    # A line of small lamps and one flame running along it.
    pts = ((6, 38), (17, 25), (31, 29), (42, 13))
    for a, b in zip(pts, pts[1:]):
        d.line([a, b], fill=RED, width=4)
        d.line([a, b], fill=Y, width=1)
    for x, y in pts:
        d.rectangle([x - 1, y, x + 1, y + 9], fill=D)
        d.rectangle([x - 3, y - 4, x + 3, y + 2], fill=G)
        d.rectangle([x - 1, y - 2, x + 1, y + 1], fill=W)
    flame(d, 24, 23, 6)
    return outline(im)


ROSE, BONE, WOOD = "#b5656a", "#efe3c2", "#5a3a2c"


def loom():
    im, d = pen()
    # A frame over the street, and three small things hanging from it.
    d.rectangle([4, 4, 43, 8], fill=B)
    d.rectangle([4, 4, 43, 5], fill=G)
    d.rectangle([4, 8, 7, 44], fill=B)
    d.rectangle([40, 8, 43, 44], fill=B)
    for x, y, c in ((14, 26, PALE), (24, 34, ICE), (34, 22, PALE)):
        d.line([(x, 8), (x, y)], fill=ROSE, width=1)
        d.line([(x - 4, 8), (x, y)], fill=ROSE, width=1)
        d.ellipse([x - 4, y, x + 4, y + 8], fill=TEAL)
        d.ellipse([x - 3, y, x + 1, y + 4], fill=c)
    return outline(im)


def puppet():
    im, d = pen()
    # A cross of wood, four strings, and a heavy pot on them.
    d.line([(10, 5), (38, 11)], fill=B, width=4)
    d.line([(29, 2), (19, 15)], fill=G, width=3)
    for x, y in ((10, 5), (38, 11), (29, 2), (19, 15)):
        d.line([(x, y), (24 + (x - 24) * 0.45, 31)], fill=ROSE)
    d.ellipse([12, 26, 36, 45], fill=TEAL)
    d.ellipse([14, 27, 28, 37], fill=PALE)
    d.rectangle([14, 26, 34, 29], fill=SMOKE[2])
    return outline(im)


def crate(d, x, y, k):
    p = lambda a: [(x + i * k, y + j * k) for i, j in a]
    d.polygon(p([(-3, -8), (3, -8), (5, -4), (3, 8), (-3, 8), (-5, -4)]), fill=WOOD)
    d.polygon(p([(-3, -8), (0, -8), (0, 8), (-3, 8), (-5, -4)]), fill="#7a4f39")
    for j, w in ((-4, 4.6), (4, 3.4)):
        d.line(p([(-w, j), (w, j)]), fill=G, width=2)


def nails():
    im, d = pen()
    for i in range(8):
        a = i * math.pi / 4 + 0.39
        x, y = math.cos(a), math.sin(a)
        d.line([(24 + x * 13, 24 + y * 13), (24 + x * 22, 24 + y * 22)], fill=PALE, width=2)
        d.rectangle([24 + x * 13 - 1, 24 + y * 13 - 1, 24 + x * 13 + 1, 24 + y * 13 + 1], fill=ICE)
    crate(d, 24, 24, 1.5)
    return outline(im)


def hearse():
    im, d = pen()
    d.rectangle([6, 18, 40, 33], fill=INK)
    d.rectangle([6, 14, 40, 18], fill=SMOKE[1])
    d.rectangle([6, 14, 40, 14], fill=SMOKE[2])
    for x in (7, 21, 36):
        d.rectangle([x, 18, x + 2, 33], fill=B)
    d.rectangle([12, 24, 33, 30], fill=WOOD)
    d.rectangle([12, 24, 33, 25], fill="#7a4f39")
    d.rectangle([4, 33, 43, 35], fill=G)
    for x in (13, 34):
        d.ellipse([x - 7, 31, x + 7, 45], outline=B, width=2)
        d.ellipse([x - 2, 36, x + 2, 40], fill=Y)
    d.line([(43, 34), (47, 28)], fill=B, width=2)
    d.rectangle([43, 14, 46, 19], fill=Y)
    return outline(im)


names = ["wheel", "snow", "chime", "lantern", "train", "candles", "peal", "cobbles", "pendulum", "midnight", "lighthouse", "running", "loom", "puppet", "nails", "hearse"]
drawn = (wheel, snow, chime, lantern, train, candles, peal, cobbles, pendulum, midnight, lighthouse, running, loom, puppet, nails, hearse)
out = Image.new("RGBA", (48 * len(drawn), 48))
for i, fn in enumerate(drawn):
    out.paste(fn(), (i * 48, 0))
out.save("public/engines.png", optimize=True)
json.dump(
    {
        "cell": [48, 48],
        "columns": len(drawn),
        "anchor": [24, 24],
        "clips": {n: {"frames": [i], "ms": 0, "loop": False} for i, n in enumerate(names)},
    },
    open("public/engines.json", "w"),
)
