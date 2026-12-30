# Draws the art added for the stages: four monsters, gear icons and memory cards.
# python tools/forge.py     (needs Pillow; writes into public/)
import json, math, random
from PIL import Image, ImageDraw

INK = "#0b111c"
OUT = "public/"


def pen(w, h):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def outline(im):
    # One dark pixel around every shape, like the rest of the pack.
    a = im.load()
    out = im.copy()
    b = out.load()
    for y in range(im.height):
        for x in range(im.width):
            if a[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                u, v = x + dx, y + dy
                if 0 <= u < im.width and 0 <= v < im.height and a[u, v][3]:
                    b[x, y] = (11, 17, 28, 255)
                    break
    return out


def eyes(d, x, y, gap=7):
    for s in (-1, 1):
        u = x + s * gap
        d.line([(u - 2 * s - (s > 0), y + 1), (u + 2 * s, y - 1)], fill="#ff7952")
        d.point([(u - s, y + 1), (u, y + 1)], fill="#fff0bf")


def umbrella(f, wide=False):
    im, d = pen(80, 80)
    r = 26 if wide else 15
    y = 38 + (f % 2) - (4 if wide else 0)
    d.rectangle([39, y - 2, 41, y + 17], fill="#c47942")
    d.rectangle([39, y + 16, 45, y + 18], fill="#eca557")
    d.rectangle([44, y + 13, 46, y + 17], fill="#eca557")
    h = 17 if wide else 21
    d.pieslice([40 - r, y - h, 40 + r, y + h], 180, 360, fill="#564469")
    d.pieslice([40 - r + 5, y - h, 40 + r - 5, y + h], 180, 360, fill="#87659c")
    d.pieslice([40 - r // 3, y - h, 40 + r // 3, y + h], 180, 360, fill="#c298cc")
    n = 6 if wide else 4
    w = 2 * r / n
    for i in range(n):
        d.ellipse([40 - r + i * w, y - 3, 40 - r + (i + 1) * w - 1, y + 3], fill=(0, 0, 0, 0))
    d.rectangle([39, y - h - 4, 40, y - h], fill="#ffce78")
    d.rectangle([33, y - 10, 47, y - 5], fill=INK)
    eyes(d, 40, y - 8, 4)
    # A tear in the cloth.
    d.line([(40 + r // 2, y - h + 6), (40 + r // 2 + 3, y - h + 11)], fill=INK)
    return im


def iron(f):
    im, d = pen(80, 80)
    y = 40 + (f % 2)
    d.polygon([(22, y + 9), (56, y + 9), (56, y - 4), (40, y - 4), (28, y + 2)], fill="#667784")
    d.polygon([(26, y + 4), (54, y + 4), (54, y - 2), (41, y - 2), (31, y + 1)], fill="#988d87")
    d.rectangle([20, y + 8, 57, y + 11], fill="#ff7952")
    d.rectangle([24 + f, y + 10, 50 + f, y + 11], fill="#ffce78")
    d.rectangle([37, y - 15, 54, y - 11], fill="#995133")
    d.rectangle([37, y - 15, 54, y - 14], fill="#c47942")
    d.rectangle([37, y - 11, 40, y - 4], fill="#6c3930")
    d.rectangle([51, y - 11, 54, y - 4], fill="#6c3930")
    d.rectangle([35, y - 1, 50, y + 5], fill=INK)
    eyes(d, 42, y + 2, 4)
    for i in range(3):
        x = 26 + i * 12
        d.point([(x + f % 3, y + 14), (x + 1 + f % 3, y + 15)], fill="#ffce78")
    return im


def suitcase(f):
    im, d = pen(80, 80)
    y = 40 + (f % 2)
    gap = 3 + f % 2
    d.rectangle([35, y - 20, 45, y - 18], fill="#c47942")
    d.rectangle([35, y - 20, 36, y - 14], fill="#c47942")
    d.rectangle([44, y - 20, 45, y - 14], fill="#c47942")
    d.rectangle([21, y - 14, 59, y - 1], fill="#995133")
    d.rectangle([21, y - 14, 59, y - 12], fill="#c47942")
    d.rectangle([22, y + gap, 58, y + 14], fill="#6c3930")
    d.rectangle([22, y - 1, 58, y + gap], fill=INK)
    for i in range(8):
        x = 24 + i * 4
        d.polygon([(x, y - 1), (x + 3, y - 1), (x + 1, y + 2)], fill="#fff0bf")
    d.polygon([(44, y - 1), (54, y + 1), (52, y + 7), (43, y + 4)], fill="#c2dfc3")
    for x in (27, 51):
        d.rectangle([x, y - 14, x + 3, y - 2], fill="#eca557")
        d.rectangle([x, y + gap + 1, x + 3, y + 14], fill="#eca557")
    d.rectangle([33, y - 10, 48, y - 5], fill=INK)
    eyes(d, 40, y - 8, 4)
    d.rectangle([53, y - 9, 57, y - 5], fill="#df4631")
    d.rectangle([25 + 2 * (f % 2), y + 15, 30 + 2 * (f % 2), y + 17], fill="#eca557")
    d.rectangle([49 - 2 * (f % 2), y + 15, 54 - 2 * (f % 2), y + 17], fill="#eca557")
    return im


def tram(f, angry=False):
    im, d = pen(80, 80)
    y = 40 + (f % 2)
    a = "#df4631" if angry else "#558887"
    b = "#ff7952" if angry else "#88b6ab"
    d.line([(40, y - 30), (52 + f % 2, y - 38)], fill="#eca557", width=2)
    d.rounded_rectangle([13, y - 29, 67, y + 24], 9, fill="#254552")
    d.rounded_rectangle([15, y - 27, 65, y + 22], 8, fill=a)
    d.rectangle([13, y - 27, 67, y - 22], fill="#eca557")
    d.rectangle([28, y - 26, 52, y - 23], fill=INK)
    d.line([(31, y - 25), (49, y - 25)], fill="#fff0bf")
    for x in (18, 43):
        d.rectangle([x, y - 19, x + 19, y - 5], fill=INK)
        d.rectangle([x + 2, y - 17, x + 17, y - 7], fill="#192f3b")
    for s, x in ((1, 21), (-1, 58)):
        d.line([(x, y - 15), (x + 11 * s, y - 10)], fill="#ff7952", width=3)
        d.line([(x + 3 * s, y - 11), (x + 9 * s, y - 9)], fill="#fff0bf", width=2)
    d.rectangle([15, y - 2, 65, y + 1], fill=b)
    d.ellipse([33, y - 1, 47, y + 13], fill="#eca557")
    d.ellipse([35, y + 1, 45, y + 11], fill="#fff0bf" if angry else "#ffce78")
    d.rectangle([13, y + 14, 67, y + 19], fill="#6c3930")
    d.rectangle([18, y + 19, 62, y + 29], fill=INK)
    for i in range(7):
        x = 19 + i * 6
        d.polygon([(x, y + 19), (x + 5, y + 19), (x + 2, y + 28)], fill="#fff0bf")
    d.rectangle([17, y + 5, 23, y + 9], fill="#df4631")
    d.rectangle([57, y + 5, 63, y + 9], fill="#df4631")
    return im


def hit(im, shift):
    im = im.copy()
    d = ImageDraw.Draw(im)
    box = im.getbbox()
    y = box[1] + 6
    for s, x in ((1, box[0] - 9 + shift), (-1, box[2] + 8 - shift)):
        d.line([(x, y), (x + 5 * s, y + 7)], fill="#fff0bf", width=2)
    return im


def defeat(im, k):
    # Falls apart downwards in blocks.
    rnd = random.Random(7)
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    x0, y0, x1, y1 = im.getbbox()
    for y in range(y0, y1, 4):
        for x in range(x0, x1, 4):
            if rnd.random() < (0.12, 0.35, 0.55, 0.72)[k]:
                continue
            fall = (0, 0.3, 0.62, 0.86)[k]
            v = int(y + (y1 - y) * fall)
            u = x + int((x - 40) * 0.12 * k)
            out.alpha_composite(im.crop((x, y, x + 4, y + 4)), (max(0, min(76, u)), min(76, v)))
    return out


def monsters():
    old = Image.open(OUT + "monsters.png").convert("RGBA").crop((0, 0, 960, 400))
    sheet = Image.new("RGBA", (960, 720), (0, 0, 0, 0))
    sheet.paste(old, (0, 0))
    meta = json.load(open(OUT + "monsters.json"))
    rows = [
        ("umbrella", umbrella, lambda f: umbrella(f, True)),
        ("iron", iron, None),
        ("suitcase", suitcase, None),
        ("tram", tram, lambda f: tram(f, True)),
    ]
    for r, (name, draw, warn) in enumerate(rows):
        frames = [draw(f) for f in range(4)]
        frames += [hit(frames[0], 0), hit(frames[1], 3)]
        frames += [defeat(frames[0], k) for k in range(4)]
        frames += [warn(f) for f in range(2)] if warn else []
        base = (5 + r) * 12
        for i, im in enumerate(frames):
            sheet.paste(outline(im), (i * 80, (5 + r) * 80))
        clip = lambda a, n, ms, loop: {"frames": [base + a + i for i in range(n)], "ms": ms, "loop": loop}
        meta["clips"][name + ".move"] = clip(0, 4, 135, True)
        meta["clips"][name + ".hit"] = clip(4, 2, 95, False)
        meta["clips"][name + ".defeat"] = clip(6, 4, 110, False)
        if warn:
            meta["clips"][name + ".warning"] = clip(10, 2, 150, True)
    sheet.save(OUT + "monsters.png", optimize=True)
    json.dump(meta, open(OUT + "monsters.json", "w"), indent=2)


def sheet(name, cell, columns, draws):
    rows = math.ceil(len(draws) / columns)
    im = Image.new("RGBA", (cell[0] * columns, cell[1] * rows), (0, 0, 0, 0))
    clips = {}
    for i, (key, draw) in enumerate(draws.items()):
        im.paste(draw(), (i % columns * cell[0], i // columns * cell[1]))
        clips[key] = {"frames": [i], "ms": 0, "loop": False}
    im.save(OUT + name + ".png", optimize=True)
    json.dump(
        {"image": name + ".png", "cell": cell, "columns": columns, "anchor": [cell[0] // 2, cell[1] // 2], "clips": clips},
        open(OUT + name + ".json", "w"),
        indent=2,
    )


def small(fn):
    def go():
        im, d = pen(24, 24)
        fn(d)
        return outline(im)

    return go


def wire(d):
    d.line([(4, 19), (12, 11)], fill="#eca557", width=3)
    d.polygon([(10, 9), (15, 14), (21, 8), (16, 3)], fill="#995133")
    for i in range(4):
        d.line([(12 + i * 2, 5 + i * 2 - 2), (14 + i * 2, 3 + i * 2 - 2)], fill="#c2dfc3")
    d.line([(11, 9), (16, 4)], fill="#c47942")


def hammer(d):
    d.line([(6, 20), (15, 8)], fill="#c47942", width=3)
    d.polygon([(8, 5), (13, 1), (21, 8), (17, 12)], fill="#667784")
    d.line([(9, 5), (13, 2)], fill="#c2dfc3")
    d.rectangle([17, 8, 20, 11], fill="#988d87")


def snuffer(d):
    d.ellipse([3, 14, 9, 20], outline="#eca557", width=2)
    d.ellipse([14, 14, 20, 20], outline="#eca557", width=2)
    d.line([(8, 15), (17, 3)], fill="#c2dfc3", width=2)
    d.line([(15, 15), (6, 3)], fill="#88b6ab", width=2)
    d.rectangle([14, 3, 20, 7], fill="#667784")


def coat(a, b, trim):
    def go(d):
        d.polygon([(8, 3), (15, 3), (21, 9), (19, 20), (4, 20), (2, 9)], fill=a)
        d.polygon([(12, 5), (16, 20), (19, 20), (20, 10)], fill=b)
        d.line([(12, 4), (12, 20)], fill=INK)
        d.line([(8, 3), (12, 8), (15, 3)], fill=trim)
        for y in (10, 14, 18):
            d.point((10, y), fill=trim)

    return go


def watch(d):
    d.ellipse([4, 7, 19, 21], fill="#c47942")
    d.ellipse([6, 9, 17, 19], fill="#fff0bf")
    d.line([(11, 14), (11, 11)], fill=INK)
    d.line([(11, 14), (14, 16)], fill="#df4631")
    d.rectangle([10, 4, 13, 6], fill="#ffce78")
    d.arc([8, 1, 15, 7], 180, 360, fill="#ffce78")


def key(d):
    d.ellipse([3, 3, 12, 12], outline="#ffce78", width=3)
    d.line([(11, 11), (20, 20)], fill="#eca557", width=3)
    d.line([(16, 19), (19, 16)], fill="#ffce78", width=2)
    d.line([(13, 16), (16, 13)], fill="#ffce78", width=2)


def coin(d):
    d.ellipse([3, 3, 20, 20], fill="#eca557")
    d.ellipse([5, 5, 18, 18], fill="#c47942")
    d.pieslice([6, 6, 17, 17], 90, 270, fill="#ffce78")
    d.pieslice([6, 6, 17, 17], 270, 450, fill="#6c3930")
    d.point([(9, 11), (14, 11)], fill=INK)


def bigbrush(d):
    d.line([(4, 20), (12, 11)], fill="#c47942", width=3)
    d.ellipse([7, 1, 21, 15], fill="#254552")
    for i in range(10):
        a = i * math.pi / 5
        x, y = 14 + math.cos(a) * 7, 8 + math.sin(a) * 7
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill="#a29a86")
    d.ellipse([11, 5, 17, 11], fill="#88b6ab")


def stove(d):
    d.rectangle([4, 12, 19, 20], fill="#254552")
    d.rectangle([6, 4, 17, 11], fill="#36626a")
    d.rectangle([4, 11, 19, 12], fill="#eca557")
    d.rectangle([7, 15, 16, 18], fill="#fff0bf")
    d.rectangle([9, 6, 14, 9], fill="#ffce78")
    d.rectangle([10, 1, 13, 4], fill="#667784")


def glove(d):
    d.rectangle([6, 9, 16, 20], fill="#c2dfc3")
    for i, h in enumerate((4, 2, 3, 5)):
        d.rectangle([6 + i * 3, h, 7 + i * 3, 10], fill="#c2dfc3")
    d.line([(17, 12), (20, 9)], fill="#c2dfc3", width=2)
    d.rectangle([6, 17, 16, 20], fill="#558887")
    d.polygon([(10, 12), (13, 10), (12, 15)], fill="#fff0bf")


def pocketglass(d):
    d.ellipse([3, 6, 20, 21], fill="#c47942")
    d.ellipse([5, 8, 18, 19], fill="#88b6ab")
    d.line([(8, 9), (12, 14), (10, 18)], fill=INK)
    d.line([(12, 14), (17, 12)], fill=INK)
    d.rectangle([10, 2, 13, 6], fill="#ffce78")
    d.point([(8, 12), (9, 11)], fill="#fff0bf")


def cape(d):
    d.polygon([(9, 3), (14, 3), (21, 19), (2, 19)], fill="#285393")
    d.polygon([(12, 5), (18, 19), (21, 19), (14, 3)], fill="#203966")
    d.rectangle([5, 12, 13, 18], fill="#fff0bf")
    d.line([(5, 12), (9, 15), (13, 12)], fill="#c47942")
    d.rectangle([10, 3, 13, 5], fill="#ffce78")


def longstamp(d):
    d.line([(17, 3), (9, 13)], fill="#c47942", width=4)
    d.ellipse([15, 1, 20, 6], fill="#995133")
    d.rectangle([3, 12, 13, 16], fill="#eca557")
    d.rectangle([2, 17, 14, 20], fill="#558887")


def money(d):
    d.ellipse([4, 3, 19, 19], fill="#ffce78")
    d.ellipse([6, 5, 17, 17], outline="#995133")
    d.line([(11, 8), (11, 14)], fill="#995133", width=2)


def scrap(d):
    d.polygon([(3, 17), (8, 7), (13, 12), (11, 19)], fill="#667784")
    d.polygon([(12, 19), (14, 8), (20, 12), (19, 19)], fill="#988d87")
    d.line([(8, 8), (12, 12)], fill="#c2dfc3")
    d.rectangle([13, 3, 17, 6], fill="#c47942")


def anvil(d):
    d.rectangle([3, 8, 20, 12], fill="#667784")
    d.polygon([(3, 8), (8, 8), (8, 13), (1, 9)], fill="#988d87")
    d.rectangle([9, 12, 15, 16], fill="#254552")
    d.rectangle([6, 16, 18, 19], fill="#667784")
    d.line([(9, 8), (19, 8)], fill="#c2dfc3")
    d.point([(12, 4), (16, 5), (9, 5), (14, 2)], fill="#ffce78")


def memory(d):
    d.rectangle([5, 2, 18, 21], fill="#c47942")
    d.rectangle([7, 4, 16, 19], fill="#332b49")
    d.ellipse([8, 8, 15, 15], fill="#fff0bf")
    d.ellipse([10, 7, 16, 13], fill="#332b49")


# Memory cards: the object as it was before it was forgotten, in a warm room.
def scene(sky, floor, fn):
    def go():
        im = Image.new("RGBA", (64, 80), "#6c3930")
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 63, 79], outline=INK)
        d.rectangle([1, 1, 62, 78], outline="#eca557")
        d.rectangle([4, 4, 59, 75], fill=INK)
        steps = 6
        for i in range(steps):
            d.rectangle([5, 5 + i * 8, 58, 74], fill=sky[min(i * len(sky) // steps, len(sky) - 1)])
        d.rectangle([5, 55, 58, 74], fill=floor[0])
        for x in range(5, 58, 9):
            d.line([(x, 55), (x - 4, 74)], fill=floor[1])
        d.line([(5, 55), (58, 55)], fill=floor[1])
        layer, p = pen(64, 80)
        fn(p, d)
        im.alpha_composite(outline(layer))
        frame = ImageDraw.Draw(im)
        frame.rectangle([0, 0, 63, 79], outline=INK)
        for x, y in ((1, 1), (59, 1), (1, 75), (59, 75)):
            frame.rectangle([x, y, x + 3, y + 3], fill="#ffce78")
        return im

    return go


WARM = (["#41272a", "#6c3930", "#995133", "#c47942"], ["#41272a", "#571f29"])
DAWN = (["#254552", "#36626a", "#558887", "#88b6ab"], ["#192f3b", "#111f2c"])
DUSK = (["#332b49", "#564469", "#87659c", "#c298cc"], ["#241b23", "#332b49"])


def m_cup(d, b):
    b.rectangle([36, 12, 52, 34], fill="#c2dfc3")
    b.rectangle([43, 12, 45, 34], fill="#6c3930")
    d.rectangle([14, 52, 50, 55], fill="#c2dfc3")
    d.polygon([(19, 34), (43, 34), (38, 51), (24, 51)], fill="#fff0bf")
    d.rectangle([21, 34, 41, 36], fill="#995133")
    d.arc([39, 36, 49, 46], 270, 90, fill="#fff0bf", width=2)
    for i in range(3):
        d.line([(24 + i * 6, 30), (26 + i * 6, 26), (24 + i * 6, 22)], fill="#f2d8ea")


def m_scissors(d, b):
    d.polygon([(8, 60), (56, 60), (50, 70), (14, 70)], fill="#9d2c29")
    d.line([(20, 26), (38, 48)], fill="#f2d8ea", width=3)
    d.line([(44, 26), (26, 48)], fill="#c2dfc3", width=3)
    d.ellipse([18, 45, 29, 57], outline="#eca557", width=3)
    d.ellipse([35, 45, 46, 57], outline="#eca557", width=3)
    d.point((32, 40), fill=INK)
    d.line([(10, 65), (54, 65)], fill="#fff0bf")


def m_pot(d, b):
    b.rectangle([12, 58, 52, 74], fill="#241b23")
    for i in range(4):
        d.polygon([(17 + i * 8, 60), (21 + i * 8, 52), (25 + i * 8, 60)], fill="#ff7952")
        d.polygon([(19 + i * 8, 60), (21 + i * 8, 56), (23 + i * 8, 60)], fill="#ffce78")
    d.rounded_rectangle([15, 32, 49, 52], 5, fill="#87659c")
    d.rectangle([13, 29, 51, 33], fill="#c298cc")
    d.ellipse([29, 23, 35, 29], fill="#ffce78")
    d.arc([8, 34, 18, 46], 90, 270, fill="#eca557", width=2)
    d.arc([46, 34, 56, 46], 270, 90, fill="#eca557", width=2)
    d.ellipse([20, 12, 28, 18], fill="#f2d8ea")
    d.ellipse([35, 8, 45, 16], fill="#f2d8ea")


def m_umbrella(d, b):
    for i in range(12):
        x, y = 8 + (i * 17) % 48, 8 + (i * 11) % 44
        b.line([(x, y), (x - 2, y + 5)], fill="#c2dfc3")
    d.pieslice([9, 18, 55, 58], 180, 360, fill="#df4631")
    d.pieslice([19, 18, 45, 58], 180, 360, fill="#ff7952")
    d.rectangle([31, 36, 33, 64], fill="#eca557")
    # Two pairs of boots share it.
    for x, k in ((20, "#ffce78"), (25, "#ffce78"), (38, "#88b6ab"), (43, "#88b6ab")):
        d.rectangle([x, 60, x + 3, 67], fill=k)
        d.rectangle([x, 66, x + 5, 68], fill=k)


def m_iron(d, b):
    d.rectangle([6, 56, 57, 60], fill="#988d87")
    d.polygon([(12, 55), (50, 55), (50, 42), (32, 42), (19, 48)], fill="#667784")
    d.line([(20, 48), (33, 43), (49, 43)], fill="#c2dfc3")
    d.rectangle([31, 32, 49, 35], fill="#995133")
    d.rectangle([31, 35, 34, 42], fill="#6c3930")
    d.rectangle([46, 35, 49, 42], fill="#6c3930")
    d.polygon([(8, 60), (30, 60), (26, 72), (12, 72)], fill="#fff0bf")
    d.line([(19, 61), (19, 71)], fill="#88b6ab")
    b.line([(8, 14), (56, 18)], fill="#ffce78")
    for x in (14, 30, 44):
        b.polygon([(x, 16), (x + 9, 17), (x + 8, 28), (x + 1, 28)], fill="#c2dfc3")


def m_suitcase(d, b):
    b.rectangle([8, 14, 56, 40], fill="#254552")
    b.line([(8, 27), (56, 27)], fill="#ffce78")
    d.rectangle([26, 34, 38, 36], fill="#c47942")
    d.rectangle([26, 36, 28, 39], fill="#c47942")
    d.rectangle([36, 36, 38, 39], fill="#c47942")
    d.rectangle([12, 39, 52, 66], fill="#995133")
    d.rectangle([12, 39, 52, 42], fill="#c47942")
    for x in (19, 42):
        d.rectangle([x, 39, x + 3, 66], fill="#eca557")
    d.rectangle([26, 48, 37, 55], fill="#fff0bf")
    d.line([(28, 50), (35, 50)], fill="#6c3930")
    d.line([(28, 53), (33, 53)], fill="#6c3930")


def m_clock(d, b):
    d.ellipse([10, 14, 54, 58], fill="#eca557")
    d.ellipse([14, 18, 50, 54], fill="#fff0bf")
    for i in range(12):
        a = i * math.pi / 6
        x, y = 32 + math.cos(a) * 15, 36 + math.sin(a) * 15
        d.rectangle([x - 1, y - 1, x, y], fill="#6c3930")
    d.line([(32, 36), (32, 24)], fill=INK, width=2)
    d.line([(32, 36), (40, 41)], fill="#df4631", width=2)
    d.rectangle([24, 58, 40, 66], fill="#995133")
    d.rectangle([20, 66, 44, 69], fill="#c47942")


def m_cabinet(d, b):
    d.rectangle([14, 16, 50, 66], fill="#995133")
    d.rectangle([12, 12, 52, 17], fill="#eca557")
    d.rectangle([18, 20, 46, 62], fill="#241b23")
    d.polygon([(14, 18), (7, 22), (7, 68), (14, 64)], fill="#c47942")
    d.polygon([(50, 18), (57, 22), (57, 68), (50, 64)], fill="#c47942")
    # Small clothes still hang inside.
    d.line([(18, 26), (46, 26)], fill="#ffce78")
    for x, k in ((21, "#df4631"), (29, "#88b6ab"), (37, "#c298cc")):
        d.polygon([(x, 28), (x + 7, 28), (x + 7, 43), (x, 43)], fill=k)
    d.ellipse([24, 52, 32, 60], fill="#eca557")
    d.ellipse([33, 54, 39, 60], fill="#eca557")


def m_tram(d, b):
    for i in range(20):
        b.point((7 + (i * 23) % 50, 7 + (i * 13) % 28), fill="#fff0bf")
    d.line([(32, 24), (42, 14)], fill="#ffce78")
    d.rounded_rectangle([14, 23, 50, 62], 5, fill="#558887")
    d.rectangle([14, 25, 50, 29], fill="#eca557")
    for x in (18, 34):
        d.rectangle([x, 33, x + 12, 43], fill="#ffce78")
    d.rectangle([21, 37, 24, 43], fill="#6c3930")
    d.rectangle([38, 35, 42, 43], fill="#9d2c29")
    d.ellipse([28, 47, 36, 55], fill="#fff0bf")
    d.rectangle([12, 60, 52, 64], fill="#6c3930")
    d.line([(6, 70), (58, 70)], fill="#988d87")


if __name__ == "__main__":
    monsters()
    sheet(
        "gear",
        [24, 24],
        9,
        {
            "tool0": small(wire),
            "tool1": small(hammer),
            "tool2": small(snuffer),
            "coat0": small(coat("#285393", "#203966", "#ffce78")),
            "coat1": small(coat("#6c3930", "#41272a", "#c2dfc3")),
            "coat2": small(coat("#eca557", "#c47942", "#fff0bf")),
            "charm0": small(watch),
            "charm1": small(key),
            "charm2": small(coin),
            "own0": small(bigbrush),
            "own1": small(stove),
            "own2": small(glove),
            "own3": small(pocketglass),
            "own4": small(cape),
            "own5": small(longstamp),
            "coin": small(money),
            "scrap": small(scrap),
            "anvil": small(anvil),
            "memory": small(memory),
        },
    )
    sheet(
        "memories",
        [64, 80],
        9,
        {
            "cup": scene(*WARM, m_cup),
            "scissors": scene(*DAWN, m_scissors),
            "pot": scene(*WARM, m_pot),
            "clock": scene(*DUSK, m_clock),
            "cabinet": scene(*DAWN, m_cabinet),
            "umbrella": scene(*DAWN, m_umbrella),
            "iron": scene(*WARM, m_iron),
            "suitcase": scene(*DUSK, m_suitcase),
            "tram": scene(*DUSK, m_tram),
        },
    )
