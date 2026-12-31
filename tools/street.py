# Two more things of the street, at the end of public/monsters.png: a wet sheet for
# Laundry Row and an old newspaper for Last Station.   python tools/street.py
# PLAIN PLACEHOLDERS in the final size. They are only drawn while the clips are
# missing; delete the clips first to draw them again.
import json, math
from PIL import Image, ImageDraw

INK, CLOTH, FOLD, WET = (11, 17, 28, 255), (199, 214, 216, 255), (140, 164, 172, 255), (84, 116, 134, 255)
PAPER, SHADE, LINE = (214, 204, 176, 255), (166, 152, 122, 255), (92, 84, 70, 255)
RED = (200, 64, 31, 255)


def rim(im):
    a, out = im.load(), im.copy()
    for y in range(80):
        for x in range(80):
            if not a[x, y][3] and any(
                0 <= x + i < 80 and 0 <= y + j < 80 and a[x + i, y + j][3]
                for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))
            ):
                out.putpixel((x, y), INK)
    return out


def cloth(f, hit=False, gone=0.0):
    im = Image.new("RGBA", (80, 80))
    d = ImageDraw.Draw(im)
    top, low = 22 + gone * 22, 56
    pts = [(26, top + 4), (32, top), (48, top), (54, top + 4)]
    for i in range(9):
        x = 57 - i * 4.25
        pts.append((x + math.sin(f * 1.57 + i) * 1.5, low + (4 if i % 2 else -2) + math.sin(f * 1.57 + i * 1.3) * 2))
    d.polygon(pts, fill=WET if hit else CLOTH)
    for x in (33, 41, 49):
        d.line([(x, top + 9), (x + math.sin(f * 1.57 + x) * 2, low - 4)], fill=FOLD, width=2)
    if gone < 0.5:
        for x in (35, 44):
            d.rectangle([x, top + 9, x + 2, top + 14], fill=INK)
            d.rectangle([x, top + 9, x + 1, top + 10], fill=RED)
        for x in (31, 47):
            d.rectangle([x, top - 3, x + 2, top + 2], fill=SHADE)
    for i in range(3):
        d.rectangle([30 + i * 9, low + 4 + (f * 2 + i * 3) % 6, 31 + i * 9, low + 6 + (f * 2 + i * 3) % 6], fill=WET)
    return rim(im)


def paper(f, hit=False, gone=0.0):
    im = Image.new("RGBA", (80, 80))
    d = ImageDraw.Draw(im)
    flap = (9, 3, -5, 3)[f % 4] * (1 - gone)
    y = 40 + gone * 12
    d.polygon([(40, y), (20, y - flap - 6), (17, y - flap + 8), (40, y + 11)], fill=PAPER if not hit else SHADE)
    d.polygon([(40, y), (60, y - flap - 6), (63, y - flap + 8), (40, y + 11)], fill=SHADE if not hit else PAPER)
    for i in range(3):
        d.line([(23, y - flap * 0.8 - 1 + i * 3), (36, y + 1 + i * 3)], fill=LINE)
        d.line([(57, y - flap * 0.8 - 1 + i * 3), (44, y + 1 + i * 3)], fill=LINE)
    if gone < 0.5:
        d.rectangle([34, y - 1, 36, y + 2], fill=RED)
        d.rectangle([44, y - 1, 46, y + 2], fill=RED)
    return rim(im)


meta = json.load(open("public/monsters.json"))
if "sheet.move" not in meta["clips"]:
    old = Image.open("public/monsters.png").convert("RGBA")
    like = {k: meta["clips"]["suitcase." + k] for k in ("move", "hit", "defeat")}
    out = Image.new("RGBA", (old.width, old.height + 160))
    out.paste(old, (0, 0))
    first = old.height // 80 * meta["columns"]
    for row, (name, fn) in enumerate((("sheet", cloth), ("paper", paper))):
        base = first + row * meta["columns"]
        cells = [fn(i) for i in range(4)]
        cells += [fn(i, True) for i in range(2)]
        cells += [fn(i, False, (i + 1) / 4) for i in range(4)]
        for i, im in enumerate(cells):
            if i > 5:
                im.putalpha(im.getchannel("A").point(lambda v, k=i - 5: int(v * (1 - k * 0.2))))
            out.paste(im, (i * 80, old.height + row * 80))
        for k, at in (("move", 0), ("hit", 4), ("defeat", 6)):
            n = len(like[k]["frames"])
            meta["clips"][f"{name}.{k}"] = {**like[k], "frames": [base + at + i for i in range(n)]}
    out.save("public/monsters.png", optimize=True)
    json.dump(meta, open("public/monsters.json", "w"), indent=2)
