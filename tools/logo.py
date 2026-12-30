# Draws the title emblem and the browser icon: a glowing cinder held in a brass
# cog. Every size is drawn on its own grid, so none is a scaled copy.
#   python tools/logo.py
import math
from pathlib import Path
from PIL import Image

OUT = Path(__file__).parent.parent / "public"
INK = "#0b111c"
BRASS = ["#5a2f2a", "#995133", "#d9983a", "#ffce78", "#fff1ba"]
COAL = ["#1c1418", "#3a2226", "#6c3930"]
HEAT = ["#c8401f", "#ff7b36", "#ffce78", "#fff6d8"]


def rgb(c, a=255):
    return tuple(int(c[i : i + 2], 16) for i in (1, 3, 5)) + (a,)


def draw(n, teeth, outer, root, hole, coal, claws, spark):
    im = Image.new("RGBA", (n, n))
    px = im.load()
    mid = (n - 1) / 2

    def cog(x, y):
        dx, dy = x - mid, y - mid
        r, a = math.hypot(dx, dy), math.atan2(dy, dx)
        u = (a / (2 * math.pi) * teeth + 0.25) % 1
        edge = outer if u < 0.5 else root
        if r > edge:
            return False
        if r >= hole:
            return True
        # Claws reach in from the ring and hold the cinder.
        return any(
            abs((a - c + math.pi) % (2 * math.pi) - math.pi) * r < max(1, n / 26)
            and r > coal - n / 26
            for c in claws
        )

    # A broken lump: seven uneven corners, and one forked crack across it.
    corners = [
        (mid + coal * k * math.cos(a), mid + coal * k * math.sin(a))
        for a, k in (
            (-2.0, 1.0), (-1.0, 0.92), (-0.1, 1.06), (0.8, 0.9),
            (1.7, 1.04), (2.6, 0.95), (-2.85, 1.05),
        )
    ]
    crack = [
        ((-0.75, -0.35), (-0.2, -0.05)), ((-0.2, -0.05), (0.2, -0.4)),
        ((0.2, -0.4), (0.3, -0.85)), ((-0.2, -0.05), (0.1, 0.35)),
        ((0.1, 0.35), (0.72, 0.3)), ((0.1, 0.35), (-0.15, 0.85)),
    ] if n > 40 else [
        ((-0.7, -0.3), (0, 0)), ((0, 0), (0.5, -0.55)), ((0, 0), (0.25, 0.7)),
    ]

    def cinder(x, y):
        # Largest distance over the edges, 1 at the rim.
        worst = 0
        for (x1, y1), (x2, y2) in zip(corners, corners[1:] + corners[:1]):
            nx, ny = y2 - y1, x1 - x2
            size = math.hypot(nx, ny)
            nx, ny = nx / size, ny / size
            worst = max(worst, ((x - mid) * nx + (y - mid) * ny) / ((x1 - mid) * nx + (y1 - mid) * ny))
        return worst

    def heat(x, y):
        best = 99
        for (ax, ay), (bx, by) in crack:
            ax, ay, bx, by = (mid + v * coal for v in (ax, ay, bx, by))
            wx, wy = bx - ax, by - ay
            u = max(0, min(1, ((x - ax) * wx + (y - ay) * wy) / (wx * wx + wy * wy)))
            best = min(best, math.hypot(x - ax - u * wx, y - ay - u * wy))
        return best

    for y in range(n):
        for x in range(n):
            dx, dy = x - mid, y - mid
            r = math.hypot(dx, dy)
            if cog(x, y):
                rim = not all(
                    cog(x + i, y + j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))
                )
                # Lit from the upper left, and from the cinder along the hole.
                lit = (-dx * 0.6 - dy * 0.8) / outer
                shade = 1.7 + lit * 1.7
                if r < hole + n / 16:
                    shade += 1.1
                if abs(r - (hole + root) / 2) < n / 60:
                    shade -= 0.9
                band = max(0, min(4, round(shade)))
                px[x, y] = rgb(INK if rim and r > hole + 1 else BRASS[band])
                continue
            q = cinder(x, y)
            if q < 1:
                d, w = heat(x, y), n / 40
                if d < w * 0.5:
                    c = HEAT[3]
                elif d < w * 0.9:
                    c = HEAT[2]
                elif d < w * 1.45:
                    c = HEAT[1]
                elif q > 0.8:
                    # The lit edge of the lump, brighter to the upper left.
                    c = COAL[2] if dx + dy > 0 else HEAT[1]
                else:
                    c = COAL[1] if dx * 0.4 + dy < 0 else COAL[0]
                px[x, y] = rgb(c)
            elif r < hole:
                near = (r / coal - 1) / (hole / coal - 1)
                px[x, y] = rgb(HEAT[0] if near < 0.45 else "#7a2418" if near < 0.8 else "#3f1514")
    for x, y, c in spark:
        px[x, y] = rgb(c)
    return im


third = 2 * math.pi / 3
held = [-math.pi / 2 + third * i for i in range(3)]
draw(64, 10, 30.5, 25.5, 17.5, 13.6, held, []).save(OUT / "logo.png", optimize=True)
draw(32, 8, 15.8, 12.6, 9, 6.9, held, []).save(OUT / "favicon.png", optimize=True)
