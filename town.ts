import { C } from "./config.ts";
import { sprite, recolour, sheets } from "./atlas.ts";
import { grates, type Point } from "./rules.ts";
// The whole stage is painted once, with seeded placement so it never repeats.
const edge = 720; // Fogbound outskirts kept beyond the playable square.
let painted: HTMLCanvasElement, shown: number | undefined;
// -1 is the free mode's town, 0-2 the districts. Painted when a run starts and
// kept until another look is needed, so only one is ever in memory.
export function build(look: number) {
  if (look !== shown) painted = paint(look);
  shown = look;
}
export const vents: number[][] = [];
// Each district shifts the pack's blue-green stone to its own colour. Warm
// colours stay, so lamps and brass still read as light.
const dyes = [
  (r: number, g: number, b: number) => [r, g, b],
  (r: number, g: number, b: number) => [b * 0.92 + 4, g * 0.8, r * 1.15 + 6],
  (r: number, g: number, b: number) => [r * 1.35 + 12, g * 0.74, b * 1.22 + 6],
];
function paint(look: number) {
  vents.length = 0;
  const change = dyes[Math.max(0, look)],
    dye = (r: number, g: number, b: number) =>
      b > r + 4
        ? change(r, g, b).map((v) => Math.min(255, Math.round(v)))
        : [r, g, b],
    known = new Map<string, string>(),
    ink = (k: string) => {
      if (look < 1) return k;
      if (!known.has(k)) {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16));
        known.set(
          k,
          "#" +
            dye(r, g, b)
              .map((v) => v.toString(16).padStart(2, "0"))
              .join("") +
            k.slice(7),
        );
      }
      return known.get(k)!;
    },
    stone = look < 1 ? sheets.town.image : recolour("town", dye);
  // Spots that must stay walkable and visible.
  const { lamps, trams } = C.rules,
    keep: Point[] = [
      look < 0
        ? C.map.stops
        : look === 0
          ? lamps.spots.map(([x, y]) => ({ x, y }))
          : look === 1
            ? grates
            : [],
    ].flat();
  let seed = 90125 + (look + 1) * 777;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const half = C.arena + edge,
    c = document.createElement("canvas");
  c.width = c.height = half * 2;
  const g = c.getContext("2d")!;
  g.translate(half, half);
  const box = (x: number, y: number, w: number, h: number, k: string) => {
    g.fillStyle = ink(k);
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  // Four floor tiles, drawn from a shuffled mix, then uneven wear on top.
  for (let y = -half; y < half; y += 128)
    for (let x = -half; x < half; x += 128) {
      const n = Math.floor(rnd() * 4);
      g.drawImage(stone, n * 128, 0, 128, 128, x, y, 128, 128);
    }
  // Whole bricks change tone in drifting patches: 32 by 16, offset every other row.
  const waves = Array.from({ length: 7 }, () => [
    0.002 + rnd() * 0.009,
    0.002 + rnd() * 0.009,
    rnd() * 7,
  ]);
  for (let row = 0; row < half / 8; row++)
    for (let col = -1; col < half / 16; col++) {
      const x = col * 32 + (row % 2) * 16 - half,
        y = row * 16 - half;
      let v = rnd() * 0.9 - 0.45;
      for (const [a, b, p] of waves) v += Math.sin(x * a + y * b + p) * 0.42;
      if (v > 0.8)
        box(x + 1, y + 1, 30, 14, v > 1.3 ? "#36626a40" : "#25455266");
      else if (v < -0.75)
        box(x + 1, y + 1, 30, 14, v < -1.3 ? "#0b111c70" : "#111f2c70");
      else if (rnd() > 0.985) box(x + 3, y + 3, 26, 10, "#41272a55");
    }
  // Tram lines wander across town instead of following a grid.
  // At the station they run straight, because the tram really uses them.
  const wander = [
    (u: number) => [u, -190 + Math.sin(u / 290) * 120 + Math.sin(u / 97) * 14],
    (u: number) => [150 + Math.sin(u / 340 + 1) * 210, u],
    (u: number) => [u, 690 + Math.sin(u / 410 + 2) * 95 - u * 0.12],
  ];
  const lines =
    look === 2 ? trams.tracks.map((y) => (u: number) => [u, y]) : wander;
  for (const line of lines)
    for (let u = -half; u < half; u += 4) {
      const [x, y] = line(u),
        [x2, y2] = line(u + 4),
        a = Math.atan2(y2 - y, x2 - x);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      if (Math.round(u / 4) % 6 === 0) {
        box(-4, -21, 9, 43, "#0b111c");
        box(-3, -20, 7, 41, "#41272a");
      }
      for (const v of [-13, 10]) {
        box(-1, v, 7, 4, "#0b111c");
        box(-1, v, 7, 2, "#667784");
      }
      g.restore();
    }
  // Puddles, drains, spilled coal and paper lie flat on the ground.
  for (let i = 0; i < 190; i++) {
    const x = (rnd() * 2 - 1) * half,
      y = (rnd() * 2 - 1) * half,
      kind = Math.floor(rnd() * 4);
    if (kind === 0) {
      const w = 26 + rnd() * 62;
      for (let j = -5; j <= 5; j++) {
        const b = w * Math.sqrt(1 - (j / 6) ** 2) * (0.8 + rnd() * 0.25);
        box(x - b / 2, y + j * 2, b, 2, j < -2 ? "#192f3b" : "#111f2c");
        if (j % 3 === 0) box(x - b / 4, y + j * 2, b * 0.3, 1, "#36626a");
      }
    } else if (kind === 1) {
      box(x - 15, y - 9, 30, 18, "#0b111c");
      box(x - 14, y - 8, 28, 16, "#36626a");
      for (let j = 0; j < 6; j++)
        box(x - 12 + j * 4.4, y - 6, 2, 12, "#0b111c");
    } else
      for (let j = 0; j < 9; j++) {
        const a = x + rnd() * 44 - 22,
          b = y + rnd() * 24 - 12;
        if (kind === 2)
          box(a, b, 4 + rnd() * 5, 4, pick(["#241b23", "#0b111c", "#41272a"]));
        else if (j < 4) box(a, b, 7, 5, pick(["#a29a86", "#667784"]));
      }
  }
  // Worn stone circles mark the three optional stops.
  if (look === 1)
    for (const q of grates) {
      for (const [r, k] of [
        [34, "#0b111c"],
        [31, "#667784"],
        [27, "#0b111c"],
      ] as [number, string][]) {
        g.fillStyle = k;
        g.beginPath();
        g.arc(q.x, q.y, r, 0, 7);
        g.fill();
      }
      for (let j = -2; j <= 2; j++)
        box(q.x + j * 10 - 2, q.y - 24, 4, 48, "#558887");
    }
  for (const s of look < 0 ? C.map.stops : [])
    for (const [r, k] of [
      [104, "#111f2c"],
      [100, "#254552"],
      [94, "#192f3b"],
      [62, "#254552"],
      [59, "#192f3b"],
    ] as [number, string][]) {
      g.fillStyle = k;
      g.beginPath();
      g.ellipse(s.x, s.y, r, r * 0.92, 0, 0, 7);
      g.fill();
    }
  // Awnings and lit windows differ from shop to shop.
  const swap = (awning: string, dark: number) => {
    const a = [1, 3, 5].map((i) => parseInt(awning.slice(i, i + 2), 16));
    return recolour("town", (r, h, b) =>
      r === 0x6c && h === 0x39 && b === 0x30
        ? a
        : r === 0x99 && h === 0x51 && rnd() < dark
          ? [0x41, 0x27, 0x2a]
          : look < 1
            ? [r, h, b]
            : dye(r, h, b),
    );
  };
  const coats: CanvasImageSource[] = [
    stone,
    swap("#285393", 0),
    swap("#564469", 1),
    swap("#558887", 0),
    swap("#571f29", 1),
  ];
  // Scattered with a minimum spacing. The best of several tries avoids twins nearby.
  type Prop = { x: number; y: number; kind: string; coat: number };
  const props: Prop[] = [];
  const kinds = [
    "shop shop shop boiler boiler lamp lamp crates crates cart yard pipes pipes",
    "shop shop shop shop lamp crates crates cart yard",
    "boiler boiler boiler pipes pipes pipes washing washing washing shop crates",
    "cart cart yard yard lamp lamp lamp crates crates sign sign shop",
  ][look + 1].split(" ");
  for (let i = 0; i < 5200 && props.length < 150; i++) {
    const x = (rnd() * 2 - 1) * (half - 60),
      y = (rnd() * 2 - 1) * (half - 60);
    const wide = look < 0 ? 190 : look === 1 ? 105 : 120;
    if (
      keep.some(
        (s) => Math.hypot(s.x - x, s.y - y - (look < 0 ? 40 : -20)) < wide,
      )
    )
      continue;
    if (look === 2 && trams.tracks.some((v) => y > v - 45 && y < v + 135))
      continue;
    if (Math.hypot(x, y - 40) < 150) continue;
    const near = props.filter(
      (p) => Math.hypot(p.x - x, (p.y - y) * 1.15) < 390,
    );
    if (near.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.15) < 172)) continue;
    const kind = pick(kinds);
    if (near.filter((p) => p.kind === kind).length > (kind === "shop" ? 1 : 0))
      continue;
    // Neighbouring props never share a look; shops choose from the least used.
    const taken = near.filter((p) => p.kind === kind || kind !== "shop"),
      free = coats
        .map((_, n) => n)
        .filter((n) => !taken.some((p) => p.coat === n));
    const used = (n: number) =>
      props.filter((p) => p.kind === kind && p.coat === n).length;
    const coat = (free.length ? free : coats.map((_, n) => n)).sort(
      (a, b) => used(a) - used(b) || a - b,
    )[0];
    props.push({ x, y, kind, coat });
  }
  props.sort((a, b) => a.y - b.y);
  const put = (clip: string, x: number, y: number, coat = 0) =>
    sprite(g, "town", clip, x, y, 0, coats[coat]);
  const crate = (x: number, y: number, s: number) => {
    box(x - s / 2 - 1, y - s - 1, s + 2, s + 2, "#0b111c");
    box(x - s / 2, y - s, s, s, "#6c3930");
    box(x - s / 2, y - s, s, 2, "#995133");
    box(x - s / 2 + 3, y - s + 5, s - 6, s - 9, "#41272a");
    for (let j = 3; j < s - 4; j++)
      box(x - s / 2 + j, y - s + 2 + j, 3, 2, "#995133");
  };
  let shops = 0;
  for (const { x, y, kind, coat } of props) {
    if (Math.max(Math.abs(x), Math.abs(y)) < C.arena + 40)
      box(x - 52, y - 3, 104, 9, "#0b111c66");
    if (kind === "shop") {
      // Five awnings times five neighbours, so two shops rarely match.
      const side = shops % 2 ? 1 : -1,
        beside = shops++ % 5;
      if (beside === 0) {
        crate(x + side * 72, y + 4, 25);
        crate(x + side * 95, y + 8, 18);
      }
      if (beside === 1) put("lamp", x + side * 76, y + 9);
      if (beside === 3) put("boiler", x + side * 77, y + 4);
      if (beside === 4) put("rail", x + side * 118, y);
      put("shop", x, y, coat);
    } else if (kind === "boiler") {
      put("pipe", x - 66, y + 1);
      if (coat % 2) put("pipe", x + 62, y - 26);
      put("boiler", x, y);
      if (coat > 2) put("boiler", x + 49, y + 13);
      vents.push([x, y - 64]);
    } else if (kind === "lamp") {
      put("lamp", x, y);
      if (coat % 2) put("rail", x + 70, y + 2);
    } else if (kind === "yard") {
      put("rail", x - 64, y - 34);
      put("rail", x + 64, y - 34);
      crate(x + 20, y, 24);
      put("rail", x - 90, y + 18);
    } else if (kind === "pipes") {
      put("pipe", x - 64, y);
      put("pipe", x + 64, y);
      if (coat % 2) put("pipe", x + 20, y - 17);
      box(x - 6, y - 24, 13, 29, "#0b111c");
      box(x - 4, y - 22, 9, 25, "#995133");
      box(x - 4, y - 22, 3, 25, "#c47942");
    } else if (kind === "cart") {
      box(x - 35, y - 27, 71, 19, "#0b111c");
      box(x - 33, y - 25, 67, 15, "#203966");
      box(x - 33, y - 25, 67, 3, "#407bc0");
      box(x + 34, y - 14, 25, 4, "#6c3930");
      for (const v of [-20, 18])
        for (const [r, k] of [
          [12, "#0b111c"],
          [10, "#995133"],
          [7, "#241b23"],
          [2, "#c47942"],
        ] as [number, string][]) {
          g.fillStyle = k;
          g.beginPath();
          g.arc(x + v, y - 7, r, 0, 7);
          g.fill();
        }
      for (let j = 0; j < 4; j++) crate(x - 22 + j * 14, y - 26, 12);
    } else if (kind === "washing") {
      // Sheets nobody came back for.
      for (const v of [-58, 58]) box(x + v - 2, y - 62, 5, 64, "#6c3930");
      for (let j = -56; j < 58; j += 2)
        box(x + j, y - 60 + Math.round(6 - (j / 24) ** 2), 2, 2, "#a29a86");
      for (const [v, k] of [
        [-48, "#88b6ab"],
        [-18, "#c2dfc3"],
        [16, "#a29a86"],
      ] as [number, string][]) {
        box(x + v - 1, y - 55, 27, 33 + (coat % 3) * 4, "#0b111c");
        box(x + v, y - 54, 25, 31 + (coat % 3) * 4, k);
        box(x + v + 17, y - 54, 3, 31 + (coat % 3) * 4, "#667784");
      }
    } else if (kind === "sign") {
      // A platform sign with the name scratched out.
      for (const v of [-30, 28]) box(x + v, y - 52, 4, 54, "#254552");
      box(x - 40, y - 62, 82, 26, "#0b111c");
      box(x - 38, y - 60, 78, 22, "#203966");
      box(x - 26, y - 51, 54, 4, "#a29a86");
      box(x - 14, y - 53, 20, 8, "#203966");
      box(x - 38, y - 8, 78, 6, "#6c3930");
    } else {
      crate(x - 15, y, 28);
      crate(x + 16, y + 5, 23);
      if (coat % 2) crate(x - 7, y - 28, 21);
    }
  }
  (look < 0 ? ["tower", "works", "post"] : []).forEach((clip, i) => {
    const s = C.map.stops[i];
    put(clip, s.x, s.y + 6);
  });
  // The wash keeps the town dimmer than anything that moves.
  box(-half, -half, half * 2, half * 2, "#0b111c5c");
  // The playable square ends at a brass kerb. Everything past it sinks into fog.
  const a = C.arena;
  for (const [x, y, w, h] of [
    [-half, -half, half * 2, edge],
    [-half, a, half * 2, edge],
    [-half, -a, edge, a * 2],
    [a, -a, edge, a * 2],
  ])
    box(x, y, w, h, "#0b111ca8");
  g.strokeStyle = "#0b111c";
  g.lineWidth = 12;
  g.strokeRect(-a - 6, -a - 6, a * 2 + 12, a * 2 + 12);
  g.strokeStyle = "#995133";
  g.lineWidth = 4;
  g.strokeRect(-a - 6, -a - 6, a * 2 + 12, a * 2 + 12);
  return c;
}
export function town(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const half = C.arena + edge;
  g.drawImage(
    painted,
    Math.round(x + half - w / 2),
    Math.round(y + half - h / 2),
    w,
    h,
    0,
    0,
    w,
    h,
  );
}
