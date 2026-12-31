# Shared by the picture scripts of the later trades: colours, a pen, an outline and
# a way to add clips to a sheet. A second run replaces them.
import json, os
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


def flame(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=RED)
    d.polygon([(x - r, y), (x, y - r * 2.2), (x + r, y)], fill=RED)
    k = r * 0.6
    d.ellipse([x - k, y - k, x + k, y + k], fill=HOT)
    d.polygon([(x - k, y), (x, y - k * 2), (x + k, y)], fill=HOT)
    d.rectangle([x, y - 1, x, y + 1], fill=W)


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



def missing(path, make):
    if not os.path.exists(path):
        make().save(path, optimize=True)
