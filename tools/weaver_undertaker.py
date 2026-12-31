# The Weaver's and the Undertaker's own pictures.
#   python tools/weaver_undertaker.py
# Icons are final. Cards and portraits are PLAIN PLACEHOLDERS and are only made
# while the file is missing, so drawn ones are never overwritten.
from PIL import Image, ImageDraw
from pens import B, D, G, GREY, HOT, ICE, INK, PALE, RED, SLATE, TEAL, W, Y, append, missing, pen, rim

BONE, SHADE, ROSE, WOOD, DARK = "#efe3c2", "#b9a878", "#b5656a", "#5a3a2c", "#3a2620"


def shuttle():
    im, d = pen()
    d.polygon([(1, 13), (8, 7), (16, 7), (22, 11), (16, 17), (8, 18)], fill=BONE)
    d.polygon([(1, 13), (8, 18), (16, 17), (22, 11), (15, 14), (8, 15)], fill=SHADE)
    d.rectangle([8, 10, 15, 13], fill=DARK)
    for x in (9, 11, 13):
        d.line([(x, 10), (x + 1, 13)], fill=ROSE)
    d.line([(15, 11), (20, 4)], fill=ROSE)
    return rim(im)


def snare():
    im, d = pen()
    d.line([(3, 21), (12, 10)], fill=ROSE)
    d.line([(4, 21), (13, 11)], fill=W)
    d.ellipse([11, 2, 21, 12], outline=ROSE, width=2)
    d.arc([11, 2, 21, 12], 180, 280, fill=W)
    d.rectangle([2, 19, 5, 22], fill=BONE)
    return rim(im)


def gather():
    im, d = pen()
    for x, y in ((2, 4), (21, 5), (3, 20), (20, 20), (12, 1)):
        d.line([(x, y), (12, 12)], fill=ROSE)
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=PALE)
    d.ellipse([8, 8, 16, 16], fill=TEAL)
    d.ellipse([9, 8, 13, 12], fill=PALE)
    return rim(im)


def thimble():
    im, d = pen()
    d.line([(12, 0), (12, 5)], fill=ROSE)
    d.polygon([(8, 5), (16, 5), (18, 17), (6, 17)], fill=G)
    d.polygon([(8, 5), (11, 5), (10, 17), (6, 17)], fill=Y)
    for y in (8, 11, 14):
        for x in range(9 + y % 2, 16, 3):
            d.point([(x, y)], fill=D)
    d.rectangle([5, 17, 19, 19], fill=B)
    d.line([(3, 22), (7, 21)], fill=PALE)
    d.line([(17, 21), (21, 22)], fill=PALE)
    return rim(im)


def needle():
    im, d = pen()
    d.line([(3, 21), (19, 4)], fill=PALE, width=2)
    d.line([(4, 20), (19, 4)], fill=W)
    d.ellipse([16, 2, 21, 7], outline=PALE)
    d.arc([2, 6, 20, 24], 230, 350, fill=ROSE)
    return rim(im)


def bobbin():
    im, d = pen()
    d.rectangle([5, 3, 18, 6], fill=GREY)
    d.rectangle([5, 17, 18, 20], fill=GREY)
    d.rectangle([5, 3, 18, 3], fill=PALE)
    d.rectangle([8, 7, 15, 16], fill=ROSE)
    for y in (8, 10, 12, 14):
        d.line([(8, y + 1), (15, y)], fill=DARK)
    return rim(im)


def box(d, x, y, k, lid=True):
    # A plain six-sided box, seen from the front.
    p = lambda a: [(x + i * k, y + j * k) for i, j in a]
    d.polygon(p([(-3, -8), (3, -8), (5, -4), (3, 8), (-3, 8), (-5, -4)]), fill=WOOD)
    d.polygon(p([(-3, -8), (0, -8), (0, 8), (-3, 8), (-5, -4)]), fill="#7a4f39")
    if lid:
        for j, w in ((-4, 4.6), (4, 3.4)):
            d.line(p([(-w, j), (w, j)]), fill=G, width=max(1, int(k)))
    else:
        d.polygon(p([(-2, -6), (2, -6), (3.4, -3.6), (2, 6), (-2, 6), (-3.4, -3.6)]), fill=INK)


def coffin():
    im, d = pen()
    box(d, 12, 12, 1.25)
    d.line([(4, 6), (20, 17)], fill=B, width=2)
    d.rectangle([11, 11, 13, 13], fill=Y)
    return rim(im)


def spade():
    im, d = pen()
    d.line([(20, 3), (10, 13)], fill=B, width=3)
    d.line([(17, 1), (22, 6)], fill=G, width=2)
    d.polygon([(11, 9), (15, 13), (9, 21), (3, 21), (3, 15)], fill=GREY)
    d.polygon([(11, 9), (12, 11), (5, 19), (3, 20), (3, 15)], fill=PALE)
    return rim(im)


def tape():
    im, d = pen()
    d.ellipse([2, 8, 14, 20], fill=B)
    d.ellipse([4, 10, 12, 18], fill=G)
    d.ellipse([7, 13, 9, 15], fill=INK)
    d.polygon([(8, 7), (22, 4), (22, 8), (9, 11)], fill=W)
    for x in (12, 15, 18, 21):
        d.line([(x, 6), (x, 8)], fill=RED if x == 21 else INK)
    return rim(im)


def earth():
    im, d = pen()
    d.ellipse([1, 11, 22, 22], fill=DARK)
    d.ellipse([5, 13, 18, 20], fill=INK)
    for x, y in ((4, 12), (9, 10), (15, 10), (19, 13), (6, 20), (16, 20)):
        d.ellipse([x - 2, y - 2, x + 2, y + 1], fill=WOOD)
        d.point([(x - 1, y - 1)], fill=SHADE)
    d.rectangle([11, 2, 12, 11], fill=SHADE)
    d.rectangle([10, 2, 13, 4], fill=BONE)
    return rim(im)


def coat():
    im, d = pen()
    d.polygon([(8, 3), (15, 3), (20, 9), (18, 11), (16, 9), (18, 22), (5, 22), (7, 9), (5, 11), (3, 9)], fill="#20262f")
    d.polygon([(8, 3), (11, 3), (9, 22), (5, 22), (7, 9)], fill=SLATE)
    d.polygon([(9, 3), (14, 3), (12, 9)], fill=PALE)
    d.rectangle([14, 11, 16, 12], fill=GREY)
    return rim(im)


def handles():
    im, d = pen()
    for y in (4, 14):
        d.rectangle([3, y, 7, y + 4], fill=G)
        d.rectangle([16, y, 20, y + 4], fill=G)
        d.arc([4, y - 2, 19, y + 9], 10, 170, fill=Y, width=2)
        d.point([(5, y + 1), (18, y + 1)], fill=W)
    return rim(im)


append("icons", {
    "snare": snare, "gather": gather, "thimble": thimble, "shuttle": shuttle,
    "spade": spade, "tape": tape, "earth": earth, "coffin": coffin,
})
append("gear", {"own12": needle, "own13": bobbin, "own14": coat, "own15": handles})


# ---- Placeholders: a flat shape and the thing it carries, nothing more.
def person(w, h, hurt, who):
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    u = w / 100
    cloth, face = ("#2c3b48", "#7b6a5d") if not hurt else ("#3a2c33", "#6b5a52")
    if who == "undertaker":
        # The box shows over one shoulder.
        box(d, 74 * u, 70 * u, 6.4 * u)
        d.rectangle([30 * u, 22 * u, 70 * u, 27 * u], fill="#151b22")
        d.rectangle([37 * u, 8 * u, 63 * u, 24 * u], fill="#151b22")
    d.ellipse([16 * u, 76 * u, 84 * u, 206 * u], fill=cloth)
    d.ellipse([34 * u, 24 * u, 66 * u, 74 * u], fill=face)
    if who == "weaver":
        # A headscarf, and threads from a raised hand.
        d.pieslice([30 * u, 16 * u, 70 * u, 66 * u], 170, 370, fill="#6b3a42")
        for x in (74, 80, 86):
            d.line([(x * u, 0), (80 * u, 54 * u)], fill=ROSE, width=max(1, int(1.4 * u)))
        d.polygon([(70 * u, 56 * u), (80 * u, 50 * u), (92 * u, 54 * u), (82 * u, 61 * u)], fill=BONE if not hurt else SHADE)
    else:
        d.line([(30 * u, 84 * u), (66 * u, 128 * u)], fill=B, width=max(2, int(4 * u)))
    return im


def card(who):
    im = Image.new("RGBA", (260, 390))
    d = ImageDraw.Draw(im)
    for y in range(390):
        k = y / 390
        d.line([(0, y), (260, y)], fill=(int(22 + 16 * k), int(50 - 14 * k), int(60 - 16 * k), 255))
    im.alpha_composite(person(236, 330, False, who), (12, 60))
    im.alpha_composite(Image.open("public/frame.png").convert("RGBA"))
    return im


for who in ("weaver", "undertaker"):
    missing(f"public/{who}.png", lambda: card(who))
    for mood in ("calm", "hurt"):
        for part, (w, h) in (("", (200, 260)), ("-face", (96, 96))):
            missing(f"public/portrait-{who}-{mood}{part}.png", lambda: person(w, h, mood == "hurt", who))
