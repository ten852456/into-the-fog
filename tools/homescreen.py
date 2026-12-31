"""The icons for a phone's home screen, made from our own logo.

    python tools/homescreen.py

Whole steps only, so every dot of the logo stays a square.
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).parent.parent / "public"
logo = Image.open(OUT / "logo.png").convert("RGBA")


def icon(name, size, times):
    # A soft light behind the wheel, darker to the edge, in steps like the rest.
    im = Image.new("RGBA", (size, size), "#0b111c")
    px, mid = im.load(), size / 2
    for y in range(size):
        for x in range(size):
            step = size // 64 or 1
            a, b = x // step * step + step / 2, y // step * step + step / 2
            d = ((a - mid) ** 2 + (b - mid) ** 2) ** 0.5 / mid
            px[x, y] = (
                (58, 42, 30, 255) if d < 0.5 else (34, 32, 36, 255) if d < 0.78 else (17, 24, 36, 255)
            )
    big = logo.resize((64 * times, 64 * times), Image.NEAREST)
    at = (size - 64 * times) // 2
    im.alpha_composite(big, (at, at))
    im.convert("RGB").save(OUT / name, optimize=True)


icon("icon-192.png", 192, 2)
icon("icon-512.png", 512, 7)
# Launchers may cut this one to a circle: the wheel stays inside the middle.
icon("icon-mask-512.png", 512, 5)
icon("icon-180.png", 180, 2)
