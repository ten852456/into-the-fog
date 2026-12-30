"""Cuts the brass frame out of a trade card, with nothing inside it.

public/frame.png is used for tall cards: its corners keep their shape and only
the straight pipes between them grow. Run: python tools/frame.py
"""
from PIL import Image

card = Image.open("public/sweep.png").convert("RGBA")
w, h = card.size
pipe, bolt = 11, 9
for y in range(h):
    for x in range(w):
        inside = pipe <= x < w - pipe and pipe <= y < h - pipe
        # Round bolts in the corners reach a little further in.
        cx, cy = (5 if x < w / 2 else w - 6), (5 if y < h / 2 else h - 6)
        if inside and (x - cx) ** 2 + (y - cy) ** 2 > (bolt + 1) ** 2:
            card.putpixel((x, y), (0, 0, 0, 0))
card.save("public/frame.png", optimize=True)
