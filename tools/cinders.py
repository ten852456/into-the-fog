# Draws the six cinders for the object, 24 x 24 each: one lump of coal, and what
# is inside it.   python tools/cinders.py   (needs Pillow; writes public/cinders.*)
import json
from PIL import Image

INK, COAL, FACE, EDGE = "#0b111c", "#1f2731", "#35414d", "#66757f"
LUMP = [
    "........................",
    "........................",
    "........######..........",
    "......##oooooo###.......",
    ".....#ooeeeeoooff#......",
    "....#ooeeeooooofff#.....",
    "...#ooeeoooooooffff#....",
    "...#oeeooooooooofff#....",
    "..#ooeoooooooooooff##...",
    "..#oooooooooooooofff#...",
    "..#ooooooooooooooofff#..",
    ".#oooooooooooooooofff#..",
    ".#ooooooooooooooooffc#..",
    ".#oooooooooooooooofcc#..",
    ".#ffoooooooooooooffcc#..",
    "..#fffooooooooooffcc#...",
    "..#ffffoooooooofffcc#...",
    "...#cffffooooffffcc#....",
    "...#ccffffffffffccc#....",
    "....##ccccfffcccc##.....",
    "......##ccccccc##.......",
    "........#######.........",
    "........................",
    "........................",
]
# Hot heart: dark, mid, light. Then the mark on it, from x 6 and y 6, 11 wide.
KINDS = {
    "soot": (["#6b3524", "#c8401f", "#ff9a4a"], [
        "...bbbbb...", ".bbaaaaabb.", "bbaamlmaabb", "baammlmmaab", "bamllwllmab",
        "bamlwwwlmab", "bamllwllmab", "baammlmmaab", "bbaamlmaabb", ".bbaaaaabb.", "...bbbbb...",
    ]),
    "quick": (["#203966", "#3f77c9", "#bfe3ff"], [
        ".......ll..", "......lw...", ".....lwm...", "....lwm....", "...lwwlll..",
        "...lllwwm..", ".....mwm...", "....mwm....", "...mwm.....", "...wm......", "..wm.......",
    ]),
    "brass": (["#6c3930", "#c98f45", "#ffe3a0"], [
        "bmmmmlmmmmb", "bmlllwlllmb", "bmlwwwwmmmb", "bmlwllmmmmb", "bmlwlmmmbmb",
        "bmlwlmmmbmb", ".bmllmmbmb.", ".bmllmmbmb.", "..bmlmmmb..", "...bmmmb...", "....bbb....",
    ]),
    "warm": (["#7a2430", "#e2483d", "#ffc2a0"], [
        "..mm...mm..", ".mllm.mllm.", "mlwwlmllllm", "mlwllllllmm", "mllllllllmm",
        "mmllllllmmm", ".mmllllmmm.", "..mmllmmm..", "...mmmmm...", "....mmm....", ".....m.....",
    ]),
    "wide": (["#1d5a55", "#3fa79c", "#b5fff0"], [
        ".....l.....", "....lwl....", "...l.w.l...", ".....w.....", ".l...m...l.",
        "lwwwm.mwwwl", ".l...m...l.", ".....w.....", "...l.w.l...", "....lwl....", ".....l.....",
    ]),
    "valve": (["#54366b", "#a06bc0", "#ead0ff"], [
        "...mmmmm...", "..mlllllm..", ".mlm.w.mlm.", "mlm..w..mlm", "ml...w...lm",
        "mlwwwwwwwlm", "ml...w...lm", "mlm..w..mlm", ".mlm.w.mlm.", "..mlllllm..", "...mmmmm...",
    ]),
}
rgb = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5)) + (255,)
out = Image.new("RGBA", (24 * len(KINDS), 24))
for n, (heat, mark) in enumerate(KINDS.values()):
    lump = {"#": INK, "o": FACE, "e": EDGE, "f": COAL, "c": heat[0]}
    ink = {"a": heat[0], "b": heat[0], "m": heat[1], "l": heat[2], "w": "#fffbe8"}
    for y, line in enumerate(LUMP):
        for x, c in enumerate(line):
            if c in lump:
                out.putpixel((n * 24 + x, y), rgb(lump[c]))
    for y, line in enumerate(mark):
        for x, c in enumerate(line):
            if c in ink:
                out.putpixel((n * 24 + 5 + x, 6 + y), rgb(ink[c]))
out.save("public/cinders.png", optimize=True)
json.dump(
    {
        "cell": [24, 24],
        "columns": len(KINDS),
        "anchor": [12, 12],
        "clips": {k: {"frames": [i], "ms": 0, "loop": False} for i, k in enumerate(KINDS)},
    },
    open("public/cinders.json", "w"),
)
