import { trades } from "./trades.ts";
import { prefs } from "./settings.ts";
import { C } from "./config.ts";
import { dial, gauge } from "./signs.ts";
import { T } from "./words.ts";
import {
  Run,
  worth,
  bulk,
  boss,
  RING,
  RIVERS,
  STAMPEDE,
  type Face,
  type Loot,
  type Mob,
  type Point,
  type Zone,
  ENGINE,
} from "./rules.ts";
import { rarities } from "./gear.ts";
import { cfg } from "./feel/config.js";
import * as feel from "./feel.ts";
import { frame, sprite, sheets, recolour } from "./atlas.ts";
import { town, vents } from "./town.ts";
// Set in style.css. Named here because a canvas cannot read a class.
const FONT = "Fog, Tahoma, sans-serif";
type Pen = CanvasRenderingContext2D;
let g: Pen;
export const bodies =
  "cup scissors pot clock cabinet umbrella iron suitcase tram sheet paper".split(
    " ",
  );
// Skill order in config to effect clips.
const clips = [
  "ember",
  "wave",
  "rain",
  "sweep",
  "soot",
  "ember",
  "shard",
  "shard",
  "mirror",
  "envelope",
  "seal",
  "envelope",
  "wave",
  "wave",
  "wave",
  "mirror",
  "mirror",
  "mirror",
  "ember",
  "ember",
  "ember",
  "seal",
  "seal",
  "seal",
  "soot",
  "seal",
  "soot",
];
const shares: Record<string, HTMLCanvasElement> = {};
function box(x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}
function orb(x: number, y: number, r: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}
function ring(
  x: number,
  y: number,
  r: number,
  c: string,
  width = 3,
  share = 1,
) {
  g.strokeStyle = c;
  g.lineWidth = width;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), -Math.PI / 2, Math.PI * 2 * share - Math.PI / 2);
  g.stroke();
}
// Soft lights are painted once per colour and size, then reused every frame.
function glow(x: number, y: number, r: number, c: string) {
  const key = c + r;
  if (!shares[key]) {
    const s = (shares[key] = document.createElement("canvas"));
    s.width = s.height = r * 2;
    const p = s.getContext("2d")!,
      a = p.createRadialGradient(r, r, 0, r, r, r);
    a.addColorStop(0, c);
    a.addColorStop(1, c.slice(0, 7) + "00");
    p.fillStyle = a;
    p.fillRect(0, 0, r * 2, r * 2);
  }
  g.drawImage(shares[key], Math.round(x - r), Math.round(y - r));
}
function rand(i: number) {
  return Math.abs(Math.sin(i * 526.52) * 1734) % 1;
}
// Which sprite set the main trade's object is showing, and the light it gives.
// A walker drawn in sprites.png, or the plain one until it is.
const walker = (name = "plain") =>
  sheets.sprites.clips[name + ".south.idle"] ? name : "plain";
const carrying: ((r: Run) => [string, string, number])[] = [
  (r) => {
    const f = r.charge / r.furnaceNeed;
    return f >= 0.8
      ? ["sweep.full", "#fff1baaa", 15]
      : f >= 0.3
        ? ["sweep.filling", "#b9a87888", 15]
        : ["sweep.empty", "#99513377", 15];
  },
  (r) =>
    r.t >= r.readyAt
      ? ["mirror.ready", "#88b6ab99", -6]
      : ["mirror.used", "#36626a77", -6],
  (r) =>
    r.t - r.pressed < 0.35
      ? ["carrier.stamping", "#86eee0aa", 14]
      : ["carrier.idle", "#3fa79c77", 14],
  // Warm light that grows as the bell fills.
  (r) => ["bell", r.charge > r.bellNeed * 0.7 ? "#ffe0a3cc" : "#e0a45a88", 14],
  (r) => [
    walker("clock"),
    r.charge > r.watchEvery - 1 ? "#d7ecffcc" : "#6f9cc877",
    14,
  ],
  (r) => [walker("lamp"), r.posts.length ? "#ffce7899" : "#c98f4566", 14],
  (r) => [walker("weaver"), "#d99aa088", 14],
  // Dimmer than the others, and heavier as it fills.
  (r) => [walker("undertaker"), r.coffin ? "#a9b4b055" : "#a9b4b088", 14],
];
const carried = (r: Run): [string, string, number] =>
  carrying[r.path]?.(r) ?? ["plain", "#fff1baaa", 11];
const hand = { south: -17, north: 17, east: 19, west: -19 };
function wedge(q: Point, radius: number, angle: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(q.x, q.y);
  g.arc(q.x, q.y, radius, angle - C.mirror.arc, angle + C.mirror.arc);
  g.fill();
}
// Thick Soot: the light reaches less far. Danger marks are drawn over it.
function dusky(reach: number, x: number, y: number, w: number, h: number) {
  const a = g.createRadialGradient(x, y, reach * 0.7, x, y, reach * 1.35);
  a.addColorStop(0, "#060a1200");
  a.addColorStop(1, "#060a12b8");
  g.fillStyle = a;
  g.fillRect(x - w, y - h, w * 2, h * 2);
}
// Cinders in the object: sparks low around the feet, smoke while a flaw is left.
const heat = ["#ff9a4a", "#8fc4ff", "#ffe3a0", "#ff8f80", "#b5fff0", "#d3a8f0"];
function embers(r: Run, t: number) {
  r.cinders.forEach((c, n) => {
    const a = t * 1.1 + n * 2.1,
      x = r.p.x + Math.cos(a) * 26,
      y = r.p.y + 14 + Math.sin(a) * 9;
    if (c.left) orb(x, y - 5 - ((t * 12) % 10), 5, "#66757f55");
    orb(x, y, 4, heat[c.k]);
    box(x - 1, y - 1, 3, 3, "#fffbe8");
  });
  const b = r.burnt,
    age = b ? r.t - b.at : 9;
  if (b && age < 0.7)
    ring(b.x, b.y, 30 + age * 190, heat[b.k], 7 * (1 - age / 0.7));
}
// Each jump in power stays visible around the walker for the rest of the run:
// a turning pair, then a ring, then a crown of light.
function power(r: Run) {
  if (r.path < 0) return;
  const { x, y } = r.p,
    t = prefs.quiet ? 0 : r.t,
    [clip, bright, soft] = trades[r.path].aura,
    small = clip === "seal" ? "icons" : "effects";
  embers(r, t);
  if (r.engine) glow(x, y, 104, soft);
  if (r.branch >= 0) {
    const n = r.branch ? 12 : 4;
    ring(x, y + 6, 40, soft, 6);
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n - t * 0.8;
      box(x + Math.cos(a) * 40 - 2, y + 6 + Math.sin(a) * 40 - 2, 5, 5, bright);
    }
  }
  if (r.woken) {
    const n = r.engine ? 5 : 2;
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n + t * 1.7;
      sprite(
        g,
        small,
        clip,
        x + Math.cos(a) * 34,
        y + Math.sin(a) * 26,
        small === "icons" ? 0 : 0.09,
      );
    }
  }
  // The wide rune fills this arc with every step.
  const wide = r.skills.find((s) => s.r.includes(2));
  if (wide) {
    const full = wide.walked / C.rune.walk;
    ring(x, y, 26, "#0b111c", 6);
    ring(x, y, 26, C.skills[wide.id][4], full === 1 ? 5 : 3, full);
  }
  // Forged pieces: brass sparks at +4, a second turning ring at +7.
  const best = Math.max(...r.kit.marks);
  for (let i = 0; i < best * 4; i++) {
    const a = (i * Math.PI) / (best * 2) - t * 1.3,
      d = i % 2 && best > 1 ? 54 : 47;
    box(
      x + Math.cos(a) * d - 1,
      y + 8 + Math.sin(a) * d * 0.55 - 1,
      3,
      3,
      "#fff1ba",
    );
  }
  if (r.kit.marks[1] && r.t >= r.guardAt) ring(x, y, 31, "#afeadeaa", 3);
  if (r.t - r.guarded < 0.4)
    ring(x, y, 31 + (r.t - r.guarded) * 120, "#afeade", 5);
  if (r.worn(5) && r.still >= 1.2 && r.t >= r.canopyAt)
    sprite(g, "monsters", "umbrella.warning", x, y - 22, 0, shadowed());
  if (r.ward > r.t) {
    orb(x, y, 33, "#afeade33");
    ring(x, y, 33, "#afeade", 4, Math.min(1, (r.ward - r.t) / 6));
  }
  // The moment itself: one wave of light across the street.
  const f = r.flare;
  if (f && r.t - f.at < 0.9) {
    const u = (r.t - f.at) / 0.9;
    for (const k of [1, 0.72, 0.45])
      ring(x, y, 420 * u * k, k === 1 ? bright : soft, 10 * (1 - u) + 1);
  }
}
function hero(r: Run) {
  const t = r.t,
    { x, y } = r.p,
    [set, light, drop] = carried(r);
  box(x - 13, y + 20, 26, 6, "#0b111c88");
  const action = r.cause
    ? "defeat"
    : r.immune - t > C.iframes - 0.19
      ? "hit"
      : r.moving
        ? "walk"
        : "idle";
  const seconds =
    action === "defeat"
      ? t - r.fallAt
      : action === "hit"
        ? C.iframes - (r.immune - t)
        : t;
  const lean = pose(r);
  glow(x + hand[r.face] + lean.x, y + drop, 58, light);
  sprite(
    g,
    "sprites",
    `${set}.${r.face}.${action}`,
    x + lean.x,
    y + 16 + lean.y,
    seconds,
  );
  tool(r, x + lean.x, y + lean.y);
  raising(r, x, y);
}
// Three beats: draw back just before a skill is ready, lunge as it lands, then
// settle. The walker's place never waits for any of it.
function pose(r: Run) {
  if (prefs.quiet || r.cause) return { x: 0, y: 0 };
  const last = feel.stage.swing,
    since = last ? r.t - last.at : 9;
  let k = 0,
    angle = last?.angle ?? 0;
  if (last) {
    const w = feel.weightOf(last.skill),
      strike = w.strike / 1000,
      settle = w.settle / 1000;
    if (since < strike) k = 1;
    else if (since < strike + settle) k = 1 - (since - strike) / settle;
    k *= 5 * w.force;
  }
  if (k < 0.5) {
    const own = r.skills.find(
      (s) =>
        s.id >= 3 &&
        s.next > r.t &&
        s.next - r.t < feel.weightOf(s.id).wind / 1000,
    );
    const foe = own && r.nearest(r.p, 300);
    if (own && foe) {
      const w = feel.weightOf(own.id);
      angle = Math.atan2(foe.y - r.p.y, foe.x - r.p.x);
      k = -3.4 * w.force * (1 - ((own.next - r.t) * 1000) / w.wind);
    }
  }
  return { x: Math.cos(angle) * k, y: Math.sin(angle) * k * 0.6 };
}
// Heavy tools go up over the walker first, and a line closes until they fall.
function raising(r: Run, x: number, y: number) {
  if (r.cause) return;
  for (const s of r.skills) {
    const all = C.raise[s.id],
      left = s.next - r.t;
    if (!all || left <= 0 || left > all) continue;
    const range = C.skills[s.id][2],
      foe = r.nearest(r.p, range || 260);
    if (!foe) continue;
    const u = 1 - left / all,
      side = foe.x < r.p.x ? -1 : 1;
    g.save();
    g.globalAlpha = 0.35 + 0.65 * u;
    g.translate(x - side * 20 * u, y - 24 - 26 * u);
    g.rotate(-side * 1.1 * u);
    g.scale(1.2 + 0.5 * u, 1.2 + 0.5 * u);
    sprite(g, "icons", RAISED[s.id], 0, 0);
    g.restore();
    ring(x, y, 34, C.skills[s.id][4], 3, u);
  }
}
const RAISED: Record<number, string> = {
  12: "handbell",
  13: "drop",
  23: "thimble",
  24: "spade",
};
// The trade's own tool sweeps through the blow, heavier trades more slowly.
function tool(r: Run, x: number, y: number) {
  const s = feel.stage.swing;
  if (!s || prefs.quiet || r.cause) return;
  const w = feel.weightOf(s.skill),
    age = (r.t - s.at) * 1000,
    whole = w.strike + w.settle;
  if (age > whole) return;
  const u = Math.min(1, age / w.strike),
    fade = Math.max(0, (age - w.strike) / w.settle),
    turn = s.angle - 1.5 + 2.2 * u + 0.5 * fade,
    size = 1 + w.force * 0.35;
  g.save();
  g.globalAlpha = 1 - fade * fade;
  g.translate(x + Math.cos(turn) * 24 * size, y + Math.sin(turn) * 20 * size);
  g.rotate(turn + Math.PI / 4);
  g.scale(size, size);
  sprite(g, "icons", trades[r.path]?.swing ?? "wick", 0, 0);
  g.restore();
}
let shade: HTMLCanvasElement;
// The art pack drew our fire, wax and furnace in the colours danger uses. Ours
// turn teal and pale gold here, exact colour for colour, so red-orange is left
// for danger alone.
const calm: Record<number, number> = {
  0xdf4631: 0x3fa79c,
  0xff7952: 0x86eee0,
  0x9d2c29: 0x2a7d78,
  0x571f29: 0x1c4f52,
  0xeca557: 0xe9d9a0,
  0xffce78: 0xfff1ba,
  0xc47942: 0xb9a878,
  0x995133: 0x7d8a72,
  0x6c3930: 0x4b6a60,
};
function ours(name: string) {
  const c = recolour(name, (r, v, b) => {
    const k = calm[(r << 16) | (v << 8) | b];
    return k === undefined ? [r, v, b] : [k >> 16, (k >> 8) & 255, k & 255];
  });
  // Buttons and cards show icons through CSS, which needs an address.
  Object.assign(sheets[name], { image: c, url: c.toDataURL() });
}
export function warm() {
  ours("effects");
  ours("icons");
  // The reflection keeps the walker's outline in flat teal.
  shade = recolour("sprites", (r, v, b) => {
    const k = (r + v + b) / 765;
    return k < 0.12
      ? [0x25, 0x45, 0x52]
      : k < 0.4
        ? [0x55, 0x88, 0x87]
        : [0xc2, 0xdf, 0xc3];
  });
}
function ghost(x: number, y: number, face: Face, alpha: number, t: number) {
  g.globalAlpha = alpha;
  sprite(g, "sprites", `mirror.ready.${face}.walk`, x, y + 16, t, shade);
  g.globalAlpha = 1;
}
function house(x: number, y: number, w: number, c: string, i: number) {
  box(x - w / 2, y, w, 70, c);
  for (let j = 0; j < w * 0.55; j++) {
    const a = Math.floor(j * 0.87) + Math.floor(((j * j) / w) * 0.46);
    box(x - a, y - w * 0.55 + j, 2 * a + 1, 2, c);
  }
  for (let j = -1; j <= 1; j++)
    if (rand(i + j) > 0.5) box(x + j * w * 0.29 - 1, y + 5, 3, 5, "#995133");
}
export function title(ctx: Pen, width: number, height: number, t: number) {
  g = ctx;
  g.imageSmoothingEnabled = false;
  g.save();
  g.scale(2, 2);
  const w = Math.ceil(width / 2),
    h = Math.ceil(height / 2),
    x = Math.floor(w / 2),
    y = Math.floor(h * 0.61);
  // Stepped sky in the art pack's own colours.
  const sky = [
    "#0b111c",
    "#111f2c",
    "#192f3b",
    "#254552",
    "#36626a",
    "#558887",
  ];
  sky.forEach((c, i) => {
    const top = Math.floor((y * i ** 0.9) / 5.4);
    box(0, top, w, h, c);
    if (i)
      for (let j = 0; j < w; j += 4) box(j + (i % 2) * 2, top - 2, 2, 2, c);
  });
  for (let i = 1; i < 90; i++)
    box(rand(i) * w, rand(i + 300) * y * 0.6, 1, 1, "#c2dfc3aa");
  glow(x, y - 58, 90, "#88b6ab88");
  orb(x, y - 56, 31, "#88b6ab");
  orb(x - 2, y - 58, 28, "#c2dfc3");
  for (let i = 1; i < 26; i++)
    box(
      ((rand(i) * w + t * 2) % (w + 80)) - 80,
      y - 95 + rand(i + 4) * 92,
      rand(i + 8) * 80,
      2,
      "#c2dfc324",
    );
  for (let j = 0; j < 3; j++)
    for (let i = -24; i <= 24; i++) {
      const a = i * 31 + j * 12 + rand(i + j * 40) * 9;
      if (Math.abs(a) < 26) continue;
      house(
        x + a,
        y - 26 + 16 * j - rand(i + 54 * j) * 30,
        28 + j * 9,
        ["#254552", "#192f3b", "#111f2c"][j],
        i + j,
      );
    }
  for (let i = -6; i <= 6; i++) {
    if (!i) continue;
    const a = x + i * 53,
      b = y - 61 - rand(i + 38) * 33;
    for (let j = 0; j < 8; j++) {
      const age = (t * 7 + j * 5) % 40;
      orb(a + age * 0.66, b - age, 4 + age * 0.28, "#111f2c50");
    }
    box(a - 4, b, 9, 60, "#111f2c");
    box(a - 5, b, 11, 3, "#6c3930");
  }
  box(0, y + 12, w, h, "#0b111c");
  // The same buildings that stand on the stage.
  const row: [string, number][] = [
    ["works", -268],
    ["shop", -375],
    ["tower", -164],
    ["shop", -72],
    ["post", 78],
    ["boiler", 160],
    ["shop", 232],
    ["tower", 316],
    ["works", 408],
  ];
  for (const [clip, a] of row) sprite(g, "town", clip, x + a, y + 17);
  for (const a of [-1, 1]) {
    const u = x + a * Math.min(w * 0.4, 118);
    sprite(g, "town", "lamp", u, y + 30);
    glow(u, y - 47, 44, "#eca55777");
  }
  for (let i = 0; i < 9; i++)
    box(
      x - 38 - i * 7,
      y + 16 + i * 4,
      76 + i * 14,
      4,
      i % 2 ? "#111f2c" : "#192f3b",
    );
  for (let i = 0; i < 160; i++)
    box(
      rand(i + 10) * w,
      y + 18 + rand(i) * 70,
      4 + rand(i + 6) * 20,
      1,
      "#36626a55",
    );
  glow(x - 17, y + 13, 58, "#ffce7899");
  sprite(g, "sprites", "plain.south.idle", x, y + 18, t);
  for (let i = 0; i < 40; i++)
    box(
      rand(i) * w,
      y + 16 - ((rand(i + 6) * 110 + t * 6) % 110),
      1,
      1,
      "#eca557",
    );
  g.restore();
}
// Red with ivory teeth always means "leave before this fills".
// The filling lies under everyone. The edge is drawn after every effect, so a
// busy screen can never hide it.
function threat(
  q: Point,
  r: number,
  left: number,
  total: number,
  over: boolean,
) {
  if (!over) {
    orb(q.x, q.y, r, "#ff583648");
    orb(q.x, q.y, r * Math.max(0, Math.min(1, 1 - left / total)), "#ff583666");
    return;
  }
  ring(q.x, q.y, r + 2, "#0b111c", 8);
  ring(q.x, q.y, r, "#ff5836", 4);
  const n = Math.round(r / 8);
  g.fillStyle = "#fff0bf";
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    g.beginPath();
    g.moveTo(q.x + Math.cos(a - 0.07) * r, q.y + Math.sin(a - 0.07) * r);
    g.lineTo(q.x + Math.cos(a + 0.07) * r, q.y + Math.sin(a + 0.07) * r);
    g.lineTo(q.x + Math.cos(a) * (r - 13), q.y + Math.sin(a) * (r - 13));
    g.fill();
  }
}
// A straight road something is about to charge along.
function lane(
  from: Point,
  to: Point,
  wide: number,
  ready: number,
  over: boolean,
) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  g.save();
  g.translate(from.x, from.y);
  g.rotate(Math.atan2(to.y - from.y, to.x - from.x));
  if (!over) {
    g.fillStyle = "#ff583655";
    g.fillRect(0, -wide / 2, length, wide);
    g.fillStyle = "#ff583677";
    g.fillRect(0, -wide / 2, length * ready, wide);
  } else {
    for (const s of [-1, 1]) {
      g.fillStyle = "#0b111c";
      g.fillRect(0, (s * wide) / 2 - 3, length, 6);
      g.fillStyle = "#ff5836";
      g.fillRect(0, (s * wide) / 2 - 1.5, length, 3);
    }
    // Teeth point into the road on both sides.
    g.fillStyle = "#ff5836";
    for (let u = 6; u < length - 12; u += 24)
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(u, (s * wide) / 2);
        g.lineTo(u + 12, (s * wide) / 2);
        g.lineTo(u + 6, (s * wide) / 2 - s * 9);
        g.fill();
      }
    // Chevrons show which way it will travel.
    g.fillStyle = "#fff0bf";
    for (let u = 34; u < length - 8; u += 36) {
      g.beginPath();
      g.moveTo(u, -8);
      g.lineTo(u + 11, 0);
      g.lineTo(u, 8);
      g.lineTo(u + 4, 0);
      g.fill();
    }
  }
  g.restore();
}
function dangers(r: Run, over: boolean) {
  const t = r.t,
    ready = (at: number, windup: number) =>
      Math.max(0, Math.min(1, 1 - (at - t) / windup));
  for (const m of r.mobs)
    if (m.dash)
      lane(
        m.dash.from,
        m.dash.to,
        (bulk(m) + C.playerRadius) * 2,
        ready(m.dash.at, (boss(m.id) ? C.rail : C.dash).windup),
        over,
      );
  // Filled while they gather. Once they run only its edges are left.
  for (const v of r.runs) {
    const runs = t > v.at;
    if (runs && !over) continue;
    g.globalAlpha = runs ? 0.5 : 1;
    lane(v.from, v.to, v.wide, ready(v.at, C.flank.warning), over);
    g.globalAlpha = 1;
  }
  const a = r.tram;
  if (a) {
    const v = C.rules.trams,
      far = C.arena + 200;
    if (t < a.at + 0.5)
      lane(
        { x: -a.way * far, y: a.y },
        { x: a.way * far, y: a.y },
        v.wide * 2,
        ready(a.at, v.warning),
        over,
      );
    if (over && t >= a.at) {
      const q = r.tramAt(a);
      g.save();
      g.translate(Math.round(q.x), Math.round(q.y));
      g.scale(2 * a.way, 2);
      for (const i of [2, 1]) {
        box(-i * 42 - 20, -20, 40, 32, "#0b111c");
        box(-i * 42 - 18, -18, 36, 28, "#558887");
        for (const w of [-12, 0, 12])
          box(-i * 42 + w - 4, -12, 8, 10, "#ffce78");
      }
      sprite(g, "monsters", "tram.warning", 0, -4, t);
      g.restore();
    }
  }
  for (const q of r.vents)
    threat(q, C.rules.vents.radius, q.at - t, C.rules.vents.warning, over);
  for (const q of r.pools) {
    if (q.hot) {
      const R = C.press.radius;
      if (over) {
        ring(q.x, q.y, R - 1, "#0b111c", 5);
        ring(q.x, q.y, R - 1, "#ff5836", 3);
        g.fillStyle = "#fff0bf";
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047;
          g.beginPath();
          g.moveTo(q.x + Math.cos(a - 0.16) * R, q.y + Math.sin(a - 0.16) * R);
          g.lineTo(q.x + Math.cos(a + 0.16) * R, q.y + Math.sin(a + 0.16) * R);
          g.lineTo(q.x + Math.cos(a) * (R - 8), q.y + Math.sin(a) * (R - 8));
          g.fill();
        }
        continue;
      }
      g.globalAlpha = Math.min(1, (q.until - t) / 0.5);
      orb(q.x, q.y, R, "#5a1c14");
      ring(q.x, q.y, R - 1, "#ff5836", 3);
      for (let i = -1; i <= 1; i++)
        box(
          q.x + i * 9 - 2,
          q.y - 6 - Math.sin(t * 7 + i) * 3,
          3,
          11,
          "#ff5836",
        );
      g.globalAlpha = 1;
      continue;
    }
    const { windup, radius: R } = q.thrown ? C.camp.throw : C.pool;
    if (t < q.at) {
      threat(q, R, q.at - t, windup, over);
      if (!over) continue;
      const u = 1 - (q.at - t) / windup,
        x = q.from.x + (q.x - q.from.x) * u,
        y = q.from.y + (q.y - q.from.y) * u - Math.sin(u * Math.PI) * 74;
      orb(x, y, 8, "#0b111c");
      orb(x, y, 6, q.thrown ? "#d7e3dd" : "#c298cc");
      orb(x - 2, y - 2, 2, "#fff0bf");
      continue;
    }
    g.globalAlpha = Math.min(1, (q.until - t) / 0.35);
    if (over) ring(q.x, q.y, R - 2, "#ff5836", 4);
    else {
      orb(q.x, q.y, R, "#332b49");
      orb(q.x, q.y, R - 4, "#5a1c14");
      for (let i = 0; i < 11; i++) {
        const u = (t * 1.6 + rand(i + 3)) % 1,
          a = i * 2.4,
          d = R * 0.8 * Math.sqrt(rand(i + 9));
        ring(
          q.x + Math.cos(a) * d,
          q.y + Math.sin(a) * d - u * 7,
          2 + u * 5,
          "#ffce78",
          2,
        );
      }
    }
    g.globalAlpha = 1;
  }
  const q = r.steam ?? r.warning;
  if (q && q.at > t) threat(q, C.blast, q.at - t, C.warning, over);
}
// Street lamps: dark, ready to light, or burning with a pool of slow light.
function lamps(r: Run) {
  const c = C.rules.lamps;
  for (const l of r.lamps) {
    if (Math.abs(l.x - r.p.x) > 900 || Math.abs(l.y - r.p.y) > 640) continue;
    const lit = r.t < l.lit;
    if (lit) {
      g.globalAlpha = Math.min(1, (l.lit - r.t) / 2);
      orb(l.x, l.y, c.radius, "#fff1ba26");
      ring(l.x, l.y, c.radius, "#e9d9a0", 3);
      ring(l.x, l.y, c.radius - 7, "#fff1ba66", 3, (l.lit - r.t) / c.seconds);
      g.globalAlpha = 1;
      glow(l.x, l.y - 78, 58, "#fff1babb");
    } else if (r.t >= l.rest) {
      ring(l.x, l.y, c.reach, "#88b6ab77", 2);
      ring(l.x, l.y, c.reach, "#fff1ba", 6, l.hold / c.hold);
    }
    sprite(g, "town", "lamp", l.x, l.y + 6);
    if (!lit) box(l.x - 9, l.y - 91, 19, 22, "#111f2caa");
  }
}
// A found piece stands on its rarity's shape, so colour is never the only sign.
function loot(r: Run, s: Loot) {
  const age = r.t - s.at,
    up = Math.max(0, 1 - age / 0.35),
    bob = prefs.quiet ? 0 : Math.sin(r.t * 4 + s.x) * 2,
    y = s.y - Math.sin(up * Math.PI) * 34 + bob,
    { color, shape } =
      s.card === undefined
        ? rarities[s.item!.rarity]
        : { color: "#f2d8ea", shape: "" };
  if (!prefs.quiet) {
    g.fillStyle = color + "33";
    g.fillRect(Math.round(s.x) - 7, Math.round(s.y) - 90, 14, 90);
    g.fillRect(Math.round(s.x) - 3, Math.round(s.y) - 90, 6, 90);
  }
  box(s.x - 17, y - 17, 34, 34, "#0b111c");
  box(s.x - 15, y - 15, 30, 30, color);
  box(s.x - 12, y - 12, 24, 24, "#192f3b");
  sprite(
    g,
    "gear",
    s.item ? ["tool", "coat", "charm"][s.item.slot] + s.item.kind : "memory",
    s.x,
    y,
  );
  if (shape) label(shape, s.x, y - 22, color, 16);
}
// Steam from the street, tea, hot footsteps and other things worn pieces do.
function wornGround(r: Run) {
  const t = r.t;
  for (const q of r.spills) {
    g.globalAlpha = Math.min(0.85, (q.until - t) / 0.6);
    orb(q.x, q.y, q.r, "#39534f88");
    ring(q.x, q.y, q.r, "#b9a878", 3);
    ring(q.x + 14, q.y - 8, q.r * 0.4, "#e9d9a088", 2);
    g.globalAlpha = 1;
  }
  for (const q of r.trail) {
    g.globalAlpha = Math.max(0, 1 - (t - q.at) / C.worn.trail.seconds) * 0.8;
    box(q.x - 9, q.y + 10, 18, 10, "#995133");
    box(q.x - 5, q.y + 12, 10, 5, "#fff1ba");
    g.globalAlpha = 1;
  }
  for (const q of r.steamed) {
    const u = (t - q.at) / 0.6;
    g.globalAlpha = 1 - u;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        d = C.rules.vents.radius * u * (0.4 + rand(i));
      orb(
        q.x + Math.cos(a) * d,
        q.y + Math.sin(a) * d - u * 40,
        10 + u * 16,
        "#c2dfc377",
      );
    }
    g.globalAlpha = 1;
  }
  const b = r.jaws;
  if (b && t - b.at < 0.6) {
    const u = (t - b.at) / 0.6,
      gap = Math.abs(Math.cos(u * Math.PI)) * 70 + 6;
    g.globalAlpha = 1 - u * 0.7;
    ring(b.x, b.y, 130, "#b9a878", 3);
    g.fillStyle = "#fff0bf";
    for (const s of [-1, 1])
      for (let i = -3; i <= 3; i++) {
        g.beginPath();
        g.moveTo(b.x + i * 26 - 13, b.y + s * gap + s * 26);
        g.lineTo(b.x + i * 26 + 13, b.y + s * gap + s * 26);
        g.lineTo(b.x + i * 26, b.y + s * gap);
        g.fill();
      }
    g.globalAlpha = 1;
  }
  if (t - r.stopped < 0.7) {
    const u = (t - r.stopped) / 0.7;
    ring(r.p.x, r.p.y, 210 * Math.min(1, u * 2), "#c298cc", 5 * (1 - u) + 1);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(
        r.p.x + Math.cos(a) * 190 * u - 3,
        r.p.y + Math.sin(a) * 190 * u - 3,
        6,
        6,
        "#f2d8ea",
      );
    }
  }
}
function wornAir(r: Run) {
  const t = r.t;
  for (const s of r.slashes) {
    const u = (t - s.at) / 0.3;
    if (s.reach < 0) {
      // A small suitcase flies at one enemy.
      const d = -s.reach * u;
      box(
        s.x + Math.cos(s.angle) * d - 7,
        s.y + Math.sin(s.angle) * d - 6,
        14,
        12,
        "#0b111c",
      );
      box(
        s.x + Math.cos(s.angle) * d - 5,
        s.y + Math.sin(s.angle) * d - 4,
        10,
        8,
        "#e9d9a0",
      );
      continue;
    }
    g.strokeStyle = "#fff0bf";
    g.lineWidth = 7 * (1 - u) + 1;
    g.beginPath();
    g.arc(
      s.x,
      s.y,
      s.reach * (0.6 + 0.35 * u),
      s.angle - 0.75,
      s.angle - 0.75 + 1.5 * Math.min(1, u * 1.6),
    );
    g.stroke();
  }
  const b = r.wraith;
  if (b) {
    const u = (t - b.at) * C.worn.cut.speed;
    g.save();
    g.globalAlpha = 0.8;
    g.translate(b.x + Math.cos(b.angle) * u, b.y + Math.sin(b.angle) * u);
    g.rotate(b.angle + Math.PI / 2);
    sprite(g, "monsters", "scissors.move", 0, 0, t * 2, shadowed());
    g.restore();
  }
  const a = r.lastTram;
  if (a && t - a.at < 0.6) {
    const u = (t - a.at) / 0.6;
    g.save();
    g.globalAlpha = 0.65 * (1 - u * 0.5);
    g.translate(a.x, a.y);
    g.rotate(a.angle);
    box(-420, -44, 840, 3, "#c2dfc3");
    box(-420, 41, 840, 3, "#c2dfc3");
    g.translate(-420 + 840 * u, 0);
    g.scale(1.5, 1.5);
    sprite(g, "monsters", "tram.move", 0, 0, t, shadowed());
    g.restore();
  }
  for (const q of r.wisps) {
    glow(q.x, q.y, 26, "#fff1ba99");
    sprite(g, "effects", "ember", q.x, q.y, (t * 0.7) % 0.34);
  }
}
// Friendly shapes borrowed from enemies are always flat teal.
let pale: HTMLCanvasElement | undefined;
const shadowed = () =>
  (pale ??= recolour("monsters", (r, v, b) =>
    r + v + b < 110
      ? [0x25, 0x45, 0x52]
      : r + v + b < 420
        ? [0x55, 0x88, 0x87]
        : [0xc2, 0xdf, 0xc3],
  ));
// Quiet copper chips on the ground. Only large ones carry a bright core.
function sparks(r: Run, seen: (p: Point, pad?: number) => boolean) {
  const { base, root, most } = C.xp.size;
  for (const p of r.sparks) {
    if (!seen(p, 24)) continue;
    const s = Math.min(most, base + root * Math.sqrt(worth(p))),
      big = s > 7;
    g.save();
    g.translate(
      Math.round(p.x),
      Math.round(p.y + (big && !prefs.quiet ? Math.sin(r.t * 3 + p.x) : 0)),
    );
    g.rotate(Math.PI / 4);
    g.fillStyle = "#0b111c";
    g.fillRect(-s - 1.5, -s - 1.5, s * 2 + 3, s * 2 + 3);
    g.fillStyle = big ? "#b9a878" : "#995133";
    g.fillRect(-s, -s, s * 2, s * 2);
    g.fillStyle = big ? "#fff1ba" : "#e9d9a0";
    g.fillRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
    g.restore();
  }
}
function label(text: string, x: number, y: number, c = "#fff0bf", size = 16) {
  g.font = `bold ${size}px ${FONT}`;
  g.textAlign = "center";
  g.lineWidth = 5;
  g.strokeStyle = "#0b111c";
  g.strokeText(text, x, y);
  g.fillStyle = c;
  g.fillText(text, x, y);
}
// Two states meeting. Each has its own shape so they can be told apart.
function reaction(
  b: Point & { radius: number },
  kind: number,
  u: number,
  age: number,
) {
  const around = (n: number, d: number, clip: string) => {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n + kind;
      sprite(
        g,
        "effects",
        clip,
        b.x + Math.cos(a) * d,
        b.y + Math.sin(a) * d,
        age,
      );
    }
  };
  if (kind === 0 || kind === 3) {
    // Soot goes off: a dark puff with fire breaking through.
    g.globalAlpha = 1 - u * 0.7;
    orb(b.x, b.y, b.radius * u, "#241b23aa");
    orb(b.x, b.y, b.radius * u * 0.6, "#e9d9a055");
    ring(b.x, b.y, b.radius * u, "#fff1ba", kind ? 8 : 4);
    around(kind ? 8 : 4, b.radius * u * 0.75, "ember");
  } else if (kind === 1) {
    // The mark repeats the cut: two crossing slashes.
    for (const s of [-1, 1]) {
      g.strokeStyle = s > 0 ? "#fff0bf" : "#86eee0";
      g.lineWidth = 6 * (1 - u) + 1;
      g.beginPath();
      g.moveTo(b.x - 30, b.y - 30 * s);
      g.lineTo(b.x - 30 + 60 * u, b.y - 30 * s + 60 * s * u);
      g.stroke();
    }
  } else if (kind === 2) {
    // Broken glass flies to the neighbours.
    g.strokeStyle = "#c2dfc3";
    g.lineWidth = 4 * (1 - u) + 1;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      g.beginPath();
      g.moveTo(b.x + Math.cos(a) * 12, b.y + Math.sin(a) * 12);
      g.lineTo(
        b.x + Math.cos(a) * b.radius * u,
        b.y + Math.sin(a) * b.radius * u,
      );
      g.stroke();
    }
    around(3, b.radius * u * 0.7, "shard");
  } else if (kind === 4) {
    around(4, b.radius * u * 0.6, "ember");
    around(3, b.radius * u * 0.9, "shard");
  } else {
    ring(b.x, b.y, b.radius * u, "#988d87", 5);
    around(5, b.radius * u * 0.7, "soot");
  }
  g.globalAlpha = 1;
}
// Everything the trade's object is doing on the ground and in the air.
function relic(r: Run) {
  const t = r.t,
    { x, y } = r.p;
  if (r.path === 0 && r.fullAt) {
    const u = Math.min(1, (t - r.fullAt) / C.furnace.hold);
    const R = r.is(0, 0)
      ? C.branch.ember.radius
      : r.is(0, 1)
        ? C.branch.sooty.radius
        : C.furnace.radius;
    ring(x, y, R, "#e9d9a088", 2);
    ring(x, y, R * u, "#fff1ba", 4);
  }
  if (r.echo) {
    const e = r.echo,
      u = 1 - (e.at - t) / C.mirror.lag;
    // The slice it will cut, following the foe until the swing lands.
    const aim = Math.atan2(e.foe.y - e.y, e.foe.x - e.x);
    wedge(e, C.mirror.radius, aim, e.strong ? "#88b6ab33" : "#88b6ab1c");
    ring(e.x, e.y, 34, "#254552", 7);
    ring(e.x, e.y, 34, "#c2dfc3", 4, u);
    g.setLineDash([7, 7]);
    g.strokeStyle = "#88b6ab";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(e.x, e.y);
    g.lineTo(e.foe.x, e.foe.y);
    g.stroke();
    g.setLineDash([]);
    ghost(e.x, e.y, e.face, 0.85, t);
    label(
      T.reflection(e.strong, Math.max(0, e.at - t).toFixed(1)),
      e.x,
      e.y - 40,
      "#c2dfc3",
    );
  }
  for (const w of r.tolls) {
    const u = (t - w.at) / C.bell.grow;
    if (u < 0 || u > 1) continue;
    const q = w.back ? r.p : w,
      d = Math.max(2, w.radius * (w.back ? 1 - u : u));
    // Two bright rims close together, thin when the echo comes home.
    ring(q.x, q.y, d, w.back ? "#f2b36b" : "#ffe0a3", w.back ? 3 : 7);
    ring(q.x, q.y, Math.max(1, d - 14), "#e0a45a77", 3);
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + (w.back ? 0.3 : 0);
      box(
        q.x + Math.cos(a) * d - 2,
        q.y + Math.sin(a) * d - 2,
        4,
        4,
        "#fff6dc",
      );
    }
  }
  for (const q of r.plots) {
    // Turned earth, with clods at its edge.
    const left = Math.min(1, (q.until - t) * 2),
      up = Math.min(1, (t - q.at) / 0.25);
    g.globalAlpha = left;
    orb(q.x, q.y, q.radius * up, "#3a262077");
    orb(q.x, q.y, q.radius * 0.72 * up, "#0b111c55");
    for (let i = 0; i < 16; i++) {
      const a = i * 0.3927 + (i % 2) * 0.12,
        d = q.radius * (i % 2 ? 0.96 : 0.86) * up;
      box(
        q.x + Math.cos(a) * d - 4,
        q.y + Math.sin(a) * d - 3,
        8,
        5,
        i % 3 ? "#5a3a2c" : "#7a4f39",
      );
    }
    g.globalAlpha = 1;
  }
  if (r.path === 7) {
    const c = r.coffin,
      shape = (cx: number, cy: number, k: number, lid: boolean) => {
        const pts = [
          [-3, -8],
          [3, -8],
          [5, -4],
          [3, 8],
          [-3, 8],
          [-5, -4],
        ];
        for (const [grow, col] of [
          [1.25, "#0b111c"],
          [1, "#5a3a2c"],
          [0.72, lid ? "#7a4f39" : "#0b111c"],
        ] as [number, string][]) {
          g.fillStyle = col;
          g.beginPath();
          pts.forEach(([px, py], i) =>
            g[i ? "lineTo" : "moveTo"](cx + px * k * grow, cy + py * k * grow),
          );
          g.fill();
        }
        if (lid)
          for (const [j, w] of [
            [-4, 4],
            [4, 3],
          ])
            box(cx - w * k, cy + j * k, w * 2 * k, 2, "#d9983a");
      };
    if (c) {
      const u = Math.min(1, (t - c.at) / 0.14),
        left = (c.until - t) / r.coffinStay;
      // It has come down, and stands open.
      ring(
        c.x,
        c.y,
        C.coffin.draw * (0.9 + 0.1 * Math.sin(t * 5)),
        "#a9b4b044",
        3,
      );
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + t * 0.7,
          d = C.coffin.draw * (1 - ((t * 0.9 + i * 0.13) % 1));
        box(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 3, 3, "#dfe6e2");
      }
      shape(c.x, c.y - 90 * (1 - u) * (1 - u), 4.2, false);
      ring(c.x, c.y, 46, "#dfe6e2", 2, Math.max(0, left));
    } else {
      // How full it is, as a ring close to the walker.
      const u = Math.min(1, r.charge / r.coffinCap);
      if (u > 0) ring(x, y + 4, 31, "#dfe6e2aa", 3, u);
      shape(x - 13, y - 6, 1.9 + u * 0.5, true);
    }
    for (const q of r.takings) {
      const u = (t - q.at) / 0.34,
        to = q.to ?? { x: x - 13, y: y - 6 },
        s = 1 - u * 0.75;
      g.save();
      g.globalAlpha = 1 - u * 0.4;
      g.translate(
        q.x + (to.x - q.x) * u * u,
        q.y + (to.y - q.y) * u * u - 26 * Math.sin(u * Math.PI),
      );
      g.scale(s * 0.6, s * 0.6);
      sprite(g, "monsters", bodies[q.id] + ".move", 0, 0, 0);
      g.restore();
    }
    g.globalAlpha = 1;
  }
  for (const q of r.pulls) {
    const u = (t - q.at) / 0.4;
    if (u > 1) continue;
    // Strings from all around, closing on the heap.
    g.strokeStyle = "#e7a9ad";
    g.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236,
        d = q.radius * (1 - u);
      g.beginPath();
      g.moveTo(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d);
      g.lineTo(q.x + Math.cos(a) * d * 0.55, q.y + Math.sin(a) * d * 0.55);
      g.stroke();
    }
  }
  if (r.path === 5) {
    // Lines of light, brighter where they were lit last, and the lamps on them.
    const wide = C.poles.wide * (r.woken ? 1.5 : 1),
      wave = prefs.quiet ? 0 : Math.sin(t * 7) * 0.12;
    for (const [a, b] of r.lines)
      for (const [w, k] of [
        [wide * 2, "#ff7b361c"],
        [wide, "#ff9a4a33"],
        [5 + wave * 10, "#ffce78bb"],
        [2, "#fff6dc"],
      ] as [number, string][]) {
        g.strokeStyle = k;
        g.lineWidth = Math.max(1, w);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
      }
    for (const q of r.posts) {
      const left = (q.until - t) / r.postLast,
        up = Math.min(1, (t - q.at) / 0.2);
      glow(q.x, q.y - 10, 34, "#ffb35c77");
      box(q.x - 2, q.y - 14 * up, 4, 16 * up, "#6c3930");
      box(q.x - 6, q.y + 1, 12, 4, "#0b111c");
      box(q.x - 6, q.y - 26 * up, 12, 13, "#0b111c");
      box(q.x - 4, q.y - 24 * up, 8, 9, "#d9983a");
      box(q.x - 2, q.y - 22 * up, 4, 5, "#fff6dc");
      // How long it still burns.
      ring(q.x, q.y - 4, 17, "#ffce78", 2, Math.max(0, left));
    }
  }
  if (r.path === 4) {
    // A dial on the street: twelve marks, and one hand that runs backwards.
    const R = C.watch.near,
      u = Math.min(1, r.charge / r.watchEvery),
      hot = u > 0.86;
    ring(x, y, R, hot ? "#d7ecff99" : "#6f9cc855", hot ? 4 : 2);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236 - Math.PI / 2,
        k = i % 3 ? 4 : 7;
      box(
        x + Math.cos(a) * R - k / 2,
        y + Math.sin(a) * R - k / 2,
        k,
        k,
        i / 12 > 1 - u || (!i && hot) ? "#d7ecff" : "#6f9cc8",
      );
    }
    const a = -Math.PI / 2 - u * Math.PI * 2;
    g.strokeStyle = "#d7ecff88";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44);
    g.lineTo(x + Math.cos(a) * (R - 8), y + Math.sin(a) * (R - 8));
    g.stroke();
  }
  for (const n of r.notes) {
    const u = (t - n.at) / (n.until - n.at);
    if (u > 1) continue;
    ring(n.x, n.y, 15, "#0b111c", 6);
    ring(n.x, n.y, 15, "#ffe9c4", 3, u);
    sprite(g, "icons", "note", n.x, n.y);
  }
  // Only the newest reactions are drawn. The object always is.
  const states = r.bursts.filter((b) => b.kind > 2),
    old = new Set(
      states.slice(0, Math.max(0, states.length - (press > 0.5 ? 2 : 5))),
    );
  for (const b of r.bursts) {
    if (old.has(b)) continue;
    const age = t - b.at,
      u = Math.min(1, age / 0.34);
    if (age > 0.42) continue;
    if (b.kind > 2) {
      reaction(b, b.kind - 3, u, age);
      continue;
    }
    if (b.kind < 0) {
      ring(b.x, b.y, b.radius * u, trades[r.path].tint, 5);
      continue;
    }
    const kind = ["furnace", "mirror", "stamp"][b.kind];
    if (b.kind === 0) {
      ring(b.x, b.y, b.radius * u, "#fff1ba", 6 * (1 - u) + 2);
      for (let i = 0; i < 14; i++) {
        const a = i * 0.449,
          d = b.radius * u * (i % 2 ? 0.92 : 0.6);
        sprite(
          g,
          "effects",
          (r.is(0, 0) ? i % 4 : !(i % 3)) ? "ember" : "soot",
          b.x + Math.cos(a) * d,
          b.y + Math.sin(a) * d,
          age,
        );
      }
    } else if (b.kind === 1) {
      const a = b.angle ?? 0,
        half = C.mirror.arc;
      g.globalAlpha = 1 - u * 0.6;
      wedge(b, b.radius, a, "#88b6ab66");
      // A bright edge sweeps across the whole slice, shards flying ahead of it.
      const edge = a - half + half * 2 * u;
      for (const [w, c] of [
        [20, "#558887"],
        [11, "#88b6ab"],
        [4, "#fff0bf"],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.arc(b.x, b.y, b.radius - 12, a - half, edge);
        g.stroke();
        // Closer edge and the blade itself, so a narrow phone shows the swing too.
        g.beginPath();
        g.arc(b.x, b.y, b.radius * 0.58, a - half, edge);
        g.lineTo(b.x + Math.cos(edge) * 36, b.y + Math.sin(edge) * 36);
        g.stroke();
      }
      for (let i = 0; i < 9; i++) {
        const v = a - half + (half * 2 * i) / 8,
          d = b.radius * (0.35 + 0.6 * u);
        sprite(
          g,
          "effects",
          "shard",
          b.x + Math.cos(v) * d,
          b.y + Math.sin(v) * d,
          age,
        );
      }
      ghost(
        b.x + Math.cos(a) * 26 * u,
        b.y + Math.sin(a) * 26 * u,
        r.face,
        1 - u * 0.5,
        t,
      );
      g.globalAlpha = 1;
    } else ring(b.x, b.y, b.radius * u, "#86eee0", 3);
    sprite(g, "effects", kind, b.x, b.y, age);
  }
}
// The bound engine at work. Ours, so it lies under every enemy with the rest.
function engine(r: Run) {
  const e = r.engine;
  if (!e) return;
  const c = r.machine,
    { x, y } = r.p,
    t = r.t,
    rest = r.engineRest,
    slow = prefs.quiet ? 0.5 : 1;
  if (e.k === 6) {
    // Three bells on one thin rail. The next to ring is lit.
    ring(x, y, c.far!, "#c98f4533", 3);
    const next = e.skill.casts % c.cars!;
    for (let i = 0; i < c.cars!; i++) {
      const a = e.angle + (i * Math.PI * 2) / c.cars!,
        px = x + Math.cos(a) * c.far!,
        py = y + Math.sin(a) * c.far!;
      if (i === next && !rest) glow(px, py, 30, "#ffe0a388");
      g.globalAlpha = rest ? 0.5 : 1;
      sprite(g, "icons", "handbell", px, py);
      g.globalAlpha = 1;
    }
  }
  if (e.k === 14)
    for (const q of e.falls) {
      const u = (t - q.at) / 0.34;
      if (u > 1) continue;
      for (let i = 0; i < c.arms!; i++) {
        const a = (i * Math.PI * 2) / c.arms!,
          d = 40 + (c.long! - 40) * u;
        g.strokeStyle = "#0b111c";
        g.lineWidth = 6;
        for (const [w, k] of [
          [6, "#0b111c"],
          [3, "#dfe6e2"],
        ] as [number, string][]) {
          g.strokeStyle = k;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d);
          g.lineTo(q.x + Math.cos(a) * (d - 26), q.y + Math.sin(a) * (d - 26));
          g.stroke();
        }
      }
    }
  if (e.k === 15) {
    const q = r.hearse;
    g.save();
    g.beginPath();
    g.ellipse(x, y, c.far!, c.far! * 0.82, 0, 0, 7);
    g.setLineDash([3, 14]);
    g.strokeStyle = "#a9b4b055";
    g.lineWidth = 3;
    g.stroke();
    g.setLineDash([]);
    ring(q.x, q.y, c.radius!, "#a9b4b04d", 3);
    g.translate(Math.round(q.x), Math.round(q.y));
    // It faces the way it drives.
    if (Math.sin(e.angle) > 0) g.scale(-1, 1);
    const s = sheets.engines,
      i = s.clips.hearse.frames[0];
    g.drawImage(
      s.image,
      (i % s.columns) * 48,
      Math.floor(i / s.columns) * 48,
      48,
      48,
      -40,
      -44,
      80,
      80,
    );
    g.restore();
  }
  if (e.k === 13 && e.puppet) {
    const m = e.puppet;
    g.strokeStyle = "#e7a9ad";
    g.lineWidth = 2;
    for (const n of [-6, 0, 6]) {
      g.beginPath();
      g.moveTo(x + n * 0.4, y - 26);
      g.lineTo(m.x + n, m.y - 46);
      g.stroke();
    }
    ring(m.x, m.y, c.radius!, "#d99aa055", 3);
  }
  if (e.k === 10) {
    const o = r.posts.at(-1) ?? r.p;
    for (const side of [0, Math.PI]) {
      const a = e.angle + side,
        n = { x: -Math.sin(a), y: Math.cos(a) },
        end = {
          x: o.x + Math.cos(a) * c.long!,
          y: o.y + Math.sin(a) * c.long!,
        };
      for (const [w, k] of [
        [c.wide!, "#ffb35c2e"],
        [c.wide! * 0.45, "#ffe0a35c"],
      ] as [number, string][]) {
        g.fillStyle = k;
        g.beginPath();
        g.moveTo(o.x, o.y);
        g.lineTo(end.x + n.x * w, end.y + n.y * w);
        g.lineTo(end.x - n.x * w, end.y - n.y * w);
        g.fill();
      }
    }
    glow(o.x, o.y, 40, "#ffe0a3aa");
  }
  if (e.k === 11 && e.head) {
    const h = e.head;
    glow(h.x, h.y, 60, "#ff7b3677");
    ring(h.x, h.y, c.wide!, "#ff9a4a55", 3);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + t * 9 * slow;
      sprite(
        g,
        "effects",
        "ember",
        h.x + Math.cos(a) * 22,
        h.y + Math.sin(a) * 16,
        (t * 0.6 + i * 0.05) % 0.3,
      );
    }
  }
  if (e.k === 8) {
    // The rod hangs from above the walker, the weight is all brass.
    const q = r.bob,
      top = { x, y: y - 190 };
    g.strokeStyle = "#0b111c";
    g.lineWidth = 9;
    for (const [w, k] of [
      [9, "#0b111c"],
      [5, "#c98f45"],
    ] as [number, string][]) {
      g.strokeStyle = k;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(top.x, top.y);
      g.lineTo(q.x, q.y);
      g.stroke();
    }
    ring(q.x, q.y, c.radius!, "#bfe3ff55", 3);
    orb(q.x, q.y, 34, "#0b111c");
    orb(q.x, q.y, 30, "#d9983a");
    orb(q.x - 6, q.y - 8, 15, "#ffce78");
    box(q.x - 12, q.y - 14, 6, 6, "#fff1ba");
  }
  if (e.k === 7)
    for (const q of e.falls) {
      ring(q.x, q.y, c.radius!, "#cfe9df2e", 2);
      ring(q.x, q.y, 14, "#cfe9df", 2, 1 - rest);
      sprite(g, "icons", "handbell", q.x, q.y);
    }
  if (e.k === 0) {
    // Three bent arms of fire on brass spokes. While it cools they smoke.
    const cold = rest > 0;
    ring(x, y + 4, 38, "#0b111c", 9);
    ring(x, y + 4, 38, cold ? "#6c3930" : "#d9983a", 5);
    if (cold) ring(x, y + 4, 38, "#ffce78", 5, 1 - rest);
    for (let i = 0; i < c.arms!; i++) {
      const a = e.angle + (i * Math.PI * 2) / c.arms!;
      if (!cold) wedge2(x, y, c.long!, a - 0.5, a, "#ff7b3626");
      for (let j = 0; j < 9; j++) {
        const d = 42 + (j * (c.long! - 42)) / 8,
          b = a - j * 0.045,
          px = x + Math.cos(b) * d,
          py = y + Math.sin(b) * d;
        if (cold) orb(px, py - ((t * 14 * slow + j * 5) % 18), 5, "#66757f40");
        else {
          orb(px, py, 21 - j * 0.7, "#c8401f77");
          orb(px, py, 13 - j * 0.5, "#ff7b36cc");
          orb(px, py, 6 - j * 0.3, "#ffce78");
          sprite(g, "effects", "ember", px, py + 5, (t + j * 0.05 + i) % 0.34);
        }
      }
      for (const [w, k] of [
        [7, "#0b111c"],
        [4, cold ? "#6c3930" : "#ffce78"],
      ] as [number, string][]) {
        g.strokeStyle = k;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * 34, y + 4 + Math.sin(a) * 34);
        g.lineTo(x + Math.cos(a) * 58, y + 4 + Math.sin(a) * 58);
        g.stroke();
      }
    }
  }
  if (e.k === 1)
    for (const [n, q] of e.falls.entries()) {
      // A dark drift, with burnt flakes still coming down on it.
      const k = Math.min(1, (t - q.at) * 4) * Math.min(1, (q.until - t) * 2);
      g.globalAlpha = k;
      orb(q.x, q.y, c.radius!, "#141a22a0");
      orb(q.x - 14, q.y + 6, c.radius! * 0.7, "#2a333d90");
      ring(q.x, q.y, c.radius!, "#9aa7ad88", 2);
      for (let i = 0; i < 16; i++) {
        const a = rand(i + n * 17 + 3) * 6.28,
          d = Math.sqrt(rand(i + n * 5)) * c.radius! * 0.9,
          u = (t * 0.9 * slow + rand(i)) % 1,
          fx = q.x + Math.cos(a) * d,
          fy = q.y + Math.sin(a) * d * 0.9 - 46 * (1 - u),
          hot = i % 4 === 0;
        box(fx - 2, fy, 5, 1, hot ? "#ff7b36" : "#c3ccd1");
        box(fx, fy - 2, 1, 5, hot ? "#ffce78" : "#c3ccd1");
      }
      g.globalAlpha = 1;
    }
  if (e.k === 2) {
    for (const w of e.waves) {
      const u = Math.min(1, (t - w.at) / c.grow!),
        d = c.radius! * u;
      g.globalAlpha = 1 - u * 0.7;
      ring(
        w.x,
        w.y,
        d,
        w.sharp ? "#d7f3ea" : "#ffce78",
        w.sharp ? 3 : 8 - u * 5,
      );
      if (w.sharp)
        for (let i = 0; i < 12; i++) {
          const a = i * 0.5236 + 0.2;
          sprite(
            g,
            "effects",
            "shard",
            w.x + Math.cos(a) * d,
            w.y + Math.sin(a) * d,
            u * 0.3,
          );
        }
      else ring(w.x, w.y, d * 0.82, "#fff1ba", 2);
      g.globalAlpha = 1;
    }
    // Silent: the ring round the walker is cracked and slowly mends.
    if (rest > 0) {
      ring(x, y, 44, "#0b111c", 6);
      ring(x, y, 44, "#88b6ab", 3, 1 - rest);
      for (let i = 0; i < 5; i++)
        box(
          x + Math.cos(i * 1.26) * 44 - 3,
          y + Math.sin(i * 1.26) * 44 - 3,
          6,
          6,
          "#36626a",
        );
    } else
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + t * 0.6 * slow;
        box(
          x + Math.cos(a) * 42 - 2,
          y + Math.sin(a) * 34 - 4,
          4,
          9,
          i % 2 ? "#d7f3ea" : "#88b6ab",
        );
      }
  }
  if (e.k === 3 && r.beam) {
    const [a, b] = r.beam,
      s = e.trail.find((q) => q.at >= t - c.lag!) ?? { ...r.p };
    g.lineCap = "round";
    if (r.moving)
      for (const [w, k] of [
        [c.wide! * 2, "#cfe9ff22"],
        [c.wide!, "#a6efe644"],
        [9, "#cfe9ffaa"],
        [3, "#ffffff"],
      ] as [number, string][]) {
        g.strokeStyle = k;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
      }
    g.lineCap = "butt";
    if (r.moving) {
      ghost(s.x, s.y, r.face, 0.55, t);
      glow(s.x, s.y, 46, "#a9d2ffaa");
    } else ring(x, y, 40, "#5b86c288", 3);
  }
  if (e.k === 4 && e.head) {
    // Cars follow the exact way the first one flew.
    const at = (s: number) => {
      let q = e.trail[e.trail.length - 1];
      for (const v of e.trail) if (v.at <= t - s && v.at >= e.head!.gone) q = v;
      return q;
    };
    for (let i = c.cars! - 1; i >= 0; i--) {
      const q = at(i * 0.062),
        p = at(i * 0.062 + 0.05),
        a = Math.atan2(q.y - p.y, q.x - p.x);
      if (t - i * 0.062 < e.head.gone) continue;
      if (!prefs.quiet && !(i % 2)) orb(p.x, p.y - 16, 7 + i, "#c3ccd13c");
      g.save();
      g.translate(Math.round(q.x), Math.round(q.y));
      g.rotate(a);
      if (Math.abs(a) > Math.PI / 2) g.scale(1, -1);
      box(-15, -10, 30, 20, "#0b111c");
      box(-13, -8, 26, 16, i ? "#e2d3a2" : "#fff1ba");
      box(-13, -8, 26, 2, "#ffffff");
      g.strokeStyle = "#995133";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-13, -8);
      g.lineTo(0, 3);
      g.lineTo(13, -8);
      g.stroke();
      if (!i) {
        orb(12, 2, 6, "#c8401f");
        orb(12, 2, 3, "#ff7b36");
      }
      g.restore();
    }
    ring(e.head.x, e.head.y, c.wide!, "#fff1ba55", 2);
  }
  if (e.k === 5)
    for (const q of e.falls) {
      const u = 1 - (q.until - t) / c.wick!,
        tall = Math.round(20 - 13 * u),
        X = Math.round(q.x),
        Y = Math.round(q.y);
      ring(X, Y, c.radius!, "#ffce7844", 2);
      ring(X, Y, c.radius! * u, "#ffce78aa", 3);
      glow(X, Y - tall, 34, "#ffce7888");
      box(X - 6, Y - tall - 1, 13, tall + 9, "#0b111c");
      box(X - 4, Y - tall, 9, tall + 6, "#e7d9b0");
      box(X - 4, Y - tall, 3, tall + 6, "#fff1ba");
      box(X - 9, Y + 5, 19, 4, "#d9983a");
      const f = prefs.quiet ? 0 : Math.round(Math.sin(t * 20 + X));
      box(X - 3 + f, Y - tall - 9, 6, 8, "#ff7b36");
      box(X - 1 + f, Y - tall - 12, 2, 10, "#ffce78");
      box(X - 1, Y - tall - 5, 3, 4, "#fff1ba");
    }
}
function wedge2(
  x: number,
  y: number,
  d: number,
  a: number,
  b: number,
  c: string,
) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, d, a, b);
  g.fill();
}
// Marks that belong to an enemy or name a blow stay readable above the crowd.
function relicMarks(r: Run) {
  const t = r.t;
  if (r.marked) {
    const m = r.marked,
      size = bulk(m) + 13;
    ring(m.x, m.y, size, "#0b111c", 7);
    ring(m.x, m.y, size, "#3fa79c", r.is(2, 0) ? 6 : 4);
    if (r.is(2, 0))
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + (prefs.quiet ? 0 : t);
        box(
          m.x + Math.cos(a) * (size + 7) - 4,
          m.y + Math.sin(a) * (size + 7) - 4,
          8,
          8,
          "#fff1ba",
        );
      }
    const up = m.y - size - 14;
    sprite(g, "icons", "stamp", m.x, up);
    // One brass pip for each time the mark has moved on, six to a row.
    for (let i = 0; i < r.rank; i++)
      box(
        m.x - 23 + (i % 6) * 8,
        up - 19 - Math.floor(i / 6) * 8,
        6,
        6,
        "#fff1ba",
      );
  }
  const c = r.callout;
  if (c && t - c.at < C.mirror.show)
    label(
      `${T.relics[1].name} ${c.value}${c.strong ? "!" : ""}`,
      c.x,
      c.y - 58 - (prefs.quiet ? 0 : (t - c.at) * 22),
      c.strong ? "#fff0bf" : "#c2dfc3",
      20,
    );
}
// Fire left by runes, the soot cloud and echoes. Drawn under everyone.
export function ground(ctx: Pen, r: Run) {
  const old = g;
  g = ctx;
  const t = r.t;
  for (const z of r.zones) patch(z, t);
  const c = r.cloud;
  if (c) {
    g.globalAlpha = Math.min(0.9, (c.until - t) / 0.5);
    orb(c.x, c.y, c.radius, "#241b2388");
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + (prefs.quiet ? 0 : t * 0.35),
        d = c.radius * 0.8 * Math.sqrt((i + 0.5) / 9);
      orb(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 26, "#332b49aa");
      sprite(
        g,
        "effects",
        "soot",
        c.x + Math.cos(a) * d,
        c.y + Math.sin(a) * d,
        (t * 0.4 + i * 0.07) % 0.34,
      );
    }
    ring(c.x, c.y, c.radius, "#a29a86", 3);
    g.globalAlpha = 1;
  }
  // The echo rune leaves your outline behind until it casts again.
  for (const e of r.ghosts) {
    const u = (t - e.at) / (e.until - e.at),
      k = C.skills[e.skill][4];
    orb(e.x, e.y + 14, 20, k + "33");
    ring(e.x, e.y, 28, k, 3, u);
    ghost(e.x, e.y, e.face, 0.6, t);
    sprite(g, "icons", skillIcons[e.skill], e.x, e.y - 36);
  }
  g = old;
}
const skillIcons = [
  "wick",
  "bell",
  "ash",
  "brush",
  "soot",
  "coal",
  "shard",
  "refract",
  "shadow",
  "letter",
  "seal",
  "return",
  "toll",
  "drop",
  "note",
  "tick",
  "minute",
  "rewind",
  "thrust",
  "moths",
  "oil",
  "snare",
  "gather",
  "thimble",
  "spade",
  "tape",
  "earth",
];
// The fire rune burns in the shape of the skill that dropped it.
function patch(z: Zone, t: number) {
  const id = z.skill.id,
    R = z.radius,
    flame = (x: number, y: number, i: number) =>
      sprite(g, "effects", "ember", x, y, (t * 0.7 + i * 0.09) % 0.34);
  g.globalAlpha = Math.min(1, (z.until - t) / 0.4);
  if (id === 3) {
    // A brush stroke burns as a ring you can stand inside.
    ring(z.x, z.y, R, "#39534f88", 16);
    ring(z.x, z.y, R, "#e9d9a099", 5);
    for (let i = 0; i < 8; i++)
      flame(
        z.x + Math.cos(i * 0.785) * R,
        z.y + Math.sin(i * 0.785) * R - 6,
        i,
      );
  } else if (id === 10) {
    // Wax drips into a glowing pool around its seal.
    // Amber, because solid red always means danger to you.
    orb(z.x, z.y, R, "#1c3a3c99");
    orb(z.x, z.y, R * 0.72, "#b9a87855");
    sprite(g, "icons", "seal", z.x, z.y);
    for (let i = 0; i < 3; i++)
      flame(z.x + (i - 1) * R * 0.55, z.y - R * 0.3, i);
  } else if (id === 2) {
    // Ash glows in scattered cinders.
    orb(z.x, z.y, R, "#1c3a3c99");
    for (let i = 0; i < 9; i++) {
      const d = R * 0.85 * Math.sqrt((i + 0.3) / 9);
      box(
        z.x + Math.cos(i * 2.4) * d - 3,
        z.y + Math.sin(i * 2.4) * d - 3,
        6,
        6,
        Math.sin(t * 8 + i) > 0 ? "#fff1ba" : "#b9a878",
      );
    }
    flame(z.x, z.y - 8, 0);
  } else {
    // Coal and the turning wheel of fire: a tight row of flames.
    orb(z.x, z.y, R * 0.8, "#99513355");
    for (let i = -1; i <= 1; i++) flame(z.x + i * R * 0.45, z.y - 6, i + 1);
  }
  g.globalAlpha = 1;
}
let dim = 1,
  sheet: HTMLCanvasElement | undefined;
function veil(w: number, h: number, alpha: number, draw: () => void) {
  const under = g;
  sheet ??= document.createElement("canvas");
  if (sheet.width !== w || sheet.height !== h) {
    sheet.width = w;
    sheet.height = h;
  }
  const top = sheet.getContext("2d")!;
  top.setTransform(1, 0, 0, 1, 0, 0);
  top.clearRect(0, 0, w, h);
  top.imageSmoothingEnabled = false;
  top.setTransform(under.getTransform());
  g = top;
  draw();
  g = under;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = alpha;
  g.drawImage(sheet, 0, 0);
  g.restore();
}
// Bits of china, iron, wood and brass knocked loose by a blow.
function chips(t: number) {
  if (prefs.quiet) return;
  for (const c of feel.stage.chips.slice(
    -Math.round((light() ? 40 : 160) * (1 - 0.84 * press)),
  )) {
    const u = t - c.at,
      k = u / c.life;
    g.globalAlpha = 1 - k * k;
    const x = c.x + c.dx * u,
      y = c.y + c.dy * u + 170 * u * u;
    box(x - 1, y - 1, c.size + 2, c.size + 2, "#0b111c");
    box(x, y, c.size, c.size, c.color);
  }
  g.globalAlpha = 1;
}
// A can of oil on a bright plate, seen from far away.
function oil(r: Run) {
  const q = r.oil;
  if (!q) return;
  const bob = prefs.quiet ? 0 : Math.sin(r.t * 4) * 3;
  g.fillStyle = "#fff1ba30";
  g.fillRect(Math.round(q.x) - 12, Math.round(q.y) - 130, 24, 130);
  glow(q.x, q.y - 6, 58, "#fff1baaa");
  ring(q.x, q.y + 8, 26, "#fff1ba", 3);
  box(q.x - 11, q.y - 14 + bob, 22, 24, "#0b111c");
  box(q.x - 9, q.y - 12 + bob, 18, 20, "#b9a878");
  box(q.x - 9, q.y - 12 + bob, 5, 20, "#fff1ba");
  box(q.x - 4, q.y - 20 + bob, 8, 8, "#0b111c");
  box(q.x - 2, q.y - 18 + bob, 4, 6, "#e9d9a0");
  box(q.x + 1, q.y - 6 + bob, 5, 8, "#86eee0");
}
// Full Lamp: a wide pale light under everyone. It blinks before it ends.
function lit(r: Run) {
  if (!r.glowing) return;
  const left = r.glowEnd - r.t,
    fading = left < C.glow.warning,
    k = fading && !prefs.quiet ? 0.45 + 0.35 * Math.sin(r.t * 14) : 0.85;
  g.globalAlpha = k;
  glow(r.p.x, r.p.y, 300, "#fff1ba88");
  g.globalAlpha = 1;
  ring(r.p.x, r.p.y, 118, "#fff1ba", 4, left / C.glow.seconds);
  if (!prefs.quiet)
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + r.t * 0.4;
      g.strokeStyle = "#fff1ba55";
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(r.p.x + Math.cos(a) * 128, r.p.y + Math.sin(a) * 128);
      g.lineTo(r.p.x + Math.cos(a) * 170, r.p.y + Math.sin(a) * 170);
      g.stroke();
    }
}
// Ground the fog has taken, its toothed edge, and a dashed line for the next.
function closing(r: Run, w: number, h: number, over: boolean) {
  const f = r.closing,
    now = r.safe;
  if (!f || !now) return;
  if (!over) {
    g.fillStyle = "#5a2a2b88";
    g.beginPath();
    g.rect(r.p.x - w, r.p.y - h, w * 2, h * 2);
    g.arc(now.x, now.y, now.r, 0, Math.PI * 2, true);
    g.fill();
    return;
  }
  if (r.t < f.at + C.closing.walk) {
    g.setLineDash([16, 12]);
    ring(f.to.x, f.to.y, f.to.r, "#0b111c", 8);
    ring(f.to.x, f.to.y, f.to.r, "#fff1ba", 4);
    g.setLineDash([]);
  }
  ring(now.x, now.y, now.r + 3, "#0b111c", 9);
  ring(now.x, now.y, now.r, "#ff5836", 4);
  // Teeth point the way the fog moves, drawn only where they can be seen.
  g.fillStyle = "#ff5836";
  const n = Math.round(now.r / 5);
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n,
      x = now.x + Math.cos(a) * now.r,
      y = now.y + Math.sin(a) * now.r;
    if (Math.abs(x - r.p.x) > w / 2 + 20 || Math.abs(y - r.p.y) > h / 2 + 20)
      continue;
    g.beginPath();
    g.moveTo(
      now.x + Math.cos(a - 7 / now.r) * now.r,
      now.y + Math.sin(a - 7 / now.r) * now.r,
    );
    g.lineTo(
      now.x + Math.cos(a + 7 / now.r) * now.r,
      now.y + Math.sin(a + 7 / now.r) * now.r,
    );
    g.lineTo(
      now.x + Math.cos(a) * (now.r - 13),
      now.y + Math.sin(a) * (now.r - 13),
    );
    g.fill();
  }
}
// The extra streets: less light each time, all of it under the enemies so they
// stay clear. Only the walker's lantern keeps its circle.
const nightfall = ["#0a1c36", "#1b1030", "#08060c"];
function dusk(r: Run, w: number, h: number, cx: number, cy: number) {
  const a = r.alley;
  if (!a) return;
  const n = r.street - 1,
    x = w / 2,
    y = h / 2,
    since = r.t - (r.streetEnd - C.more.seconds),
    before = n ? C.more.kinds[n - 1].dark : 0,
    k = before + (a.dark - before) * Math.min(1, since / 1.6),
    flicker = prefs.quiet || n < 2 ? 0 : Math.sin(r.t * 9) * 4,
    light = g.createRadialGradient(
      x,
      y,
      40 + flicker,
      x,
      y,
      [330, 260, 200][n] + flicker,
    ),
    hue = nightfall[n],
    hex = (v: number) =>
      Math.round(255 * Math.min(1, v))
        .toString(16)
        .padStart(2, "0");
  light.addColorStop(0, hue + hex(k * 0.25));
  light.addColorStop(1, hue + hex(k + 0.12));
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  // Fixed to the ground, so they pass by like the street itself.
  const spot = (i: number, wide: number, tall: number) => [
    ((((rand(i) * wide * 7 - cx) % wide) + wide) % wide) - 60,
    ((((rand(i + 50) * tall * 7 - cy) % tall) + tall) % tall) - 60,
  ];
  if (!n)
    for (const [i, q] of r.puddles.entries()) {
      // Real water: enemies wade in it. Rings show where drops land.
      const a = Math.round(q.x - cx + x),
        b = Math.round(q.y - cy + y);
      if (a < -90 || a > w + 90 || b < -60 || b > h + 60) continue;
      const pool = (k: number, ink: string) => {
        g.fillStyle = ink;
        g.beginPath();
        g.ellipse(a, b, q.r * k, q.r * 0.55 * k, 0, 0, 7);
        g.fill();
      };
      pool(1, "#0b1c30d0");
      pool(0.93, "#3f7794a8");
      pool(0.62, "#6fb0cc70");
      for (let j = 0; j < 3; j++) {
        const u = prefs.quiet ? 0.4 : (r.t * 1.4 + rand(i * 3 + j)) % 1,
          px = a + (rand(i + j * 7) - 0.5) * q.r,
          py = b + (rand(i + j * 5 + 3) - 0.5) * q.r * 0.5;
        g.strokeStyle = `rgba(214,240,250,${0.55 * (1 - u)})`;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(px, py, 3 + u * 15, 1.5 + u * 6, 0, 0, 7);
        g.stroke();
      }
    }
  else
    for (let i = 1; i < (n > 1 ? 16 : 11); i++) {
      // Eyes in the dark. They close when the walker comes near.
      const [a, b] = spot(i, w + 120, h + 120),
        away = Math.hypot(a - x, b - y);
      if (away < 150 || (!prefs.quiet && (r.t * 0.6 + rand(i) * 9) % 5 < 0.25))
        continue;
      const ink = n > 1 ? "#c298ccb0" : "#e9d9a090";
      box(a - 5, b, 3, 3, ink);
      box(a + 3, b, 3, 3, ink);
    }
}
// The Street Wakes, before and while it comes. The light stutters and dust runs
// the way the crowd will walk. Nothing marks a side, a path or a gap.
function waking(r: Run, w: number, h: number) {
  const o = r.horde;
  if (!o) return;
  const t = r.t,
    warned = t < o.at,
    u = warned
      ? Math.min(1, (t - o.warned) / 1.2)
      : Math.max(0, 1 - (t - o.at) / 4);
  if (u <= 0) return;
  if (warned) {
    // Uneven blinks, a little longer towards the end.
    const k = prefs.quiet
      ? 0.5
      : Math.max(
          0,
          Math.sin(t * 11) * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1),
        );
    g.fillStyle = `rgba(6,10,18,${(0.12 + 0.42 * k) * u})`;
    g.fillRect(0, 0, w, h);
  }
  const ways =
    o.kind === RIVERS
      ? [o.angle, o.angle + 1.57 * o.turn]
      : o.kind === STAMPEDE
        ? [0, Math.PI]
        : [o.angle];
  g.fillStyle = `rgba(196,176,140,${0.34 * u})`;
  for (let i = 1; i < (prefs.quiet ? 24 : 70); i++) {
    const v = prefs.quiet
        ? rand(i)
        : (rand(i) + t * (0.32 + rand(i + 4) * 0.4)) % 1,
      px = rand(i + 11),
      py = rand(i + 31);
    let x: number, y: number;
    if (o.kind === RING) {
      // From everywhere at once.
      const a = rand(i + 7) * 6.283,
        d = (1 - v) * Math.max(w, h) * 0.62;
      x = w / 2 + Math.cos(a) * d;
      y = h / 2 + Math.sin(a) * d;
    } else {
      const a = ways[i % ways.length],
        far = (v - 0.5) * (Math.max(w, h) + 120);
      x = px * w - Math.cos(a) * far;
      y = py * h - Math.sin(a) * far;
    }
    const s = 2 + (i % 3);
    g.fillRect(Math.round(x), Math.round(y), s, s);
  }
}
// Rain, drifting ash, then the last sparks of the lantern.
function weather(r: Run, w: number, h: number) {
  if (!r.alley) return;
  const n = r.street - 1,
    t = r.t;
  if (!n) {
    // The rain leans with the gust, and white streaks run along the street.
    const lean = r.wind * 34,
      many = prefs.quiet ? 26 : 90;
    g.strokeStyle = "#b9dcec70";
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 1; i < many; i++) {
      const u = prefs.quiet ? rand(i) : (rand(i) + t * (1.5 + rand(i + 3))) % 1,
        long = 16 + rand(i + 5) * 16,
        a = (rand(i + 9) * 1.4 - 0.2) * w + (u - 0.5) * lean * 8,
        b = u * (h + 60) - 40;
      g.moveTo(a, b);
      g.lineTo(a + (lean * long) / 26, b + long);
    }
    g.stroke();
    if (r.wind) {
      const k = Math.abs(r.wind),
        way = Math.sign(r.wind);
      g.fillStyle = `rgba(230,245,250,${0.34 * k})`;
      for (let i = 1; i < 16; i++) {
        const u = prefs.quiet ? rand(i) : (rand(i) + t * (0.9 + rand(i))) % 1;
        g.fillRect(
          (way > 0 ? u : 1 - u) * (w + 200) - 100,
          Math.round(rand(i + 20) * h),
          50 + rand(i + 2) * 90,
          2,
        );
      }
    }
    return;
  }
  if (prefs.quiet) return;
  for (let i = 1; i < [0, 30, 20][n]; i++) {
    const u = (rand(i) + t * [0, 0.12, 0.16][n]) % 1,
      x = (rand(i + 9) + Math.sin(t * 0.5 + i) * 0.03) * w,
      y = (n > 1 ? 1 - u : u) * h;
    box(x, y, 2, n > 1 ? 2 : 3, n > 1 ? "#ffce7899" : "#c9bfd088");
  }
}
// The two answers of One More Street, and the way home, as small stages. Drawn
// at half size and doubled, like the title.
export function scene(
  canvas: HTMLCanvasElement,
  kind: "home" | "walk" | "bank",
  path: number,
  street = 0,
) {
  const c = canvas.getContext("2d")!,
    still =
      prefs.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches,
    start = performance.now(),
    w = canvas.width / 2,
    h = canvas.height / 2,
    x = w / 2,
    floor = Math.round(h * 0.8),
    set = walker(trades[path]?.hero),
    paint = () => {
      if (!canvas.isConnected) return;
      const t = still ? 1.6 : (performance.now() - start) / 1000,
        old = g;
      g = c;
      g.save();
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.scale(2, 2);
      if (kind === "walk") ahead(t);
      else inside(t);
      g.restore();
      g = old;
      if (!still) requestAnimationFrame(paint);
    },
    ground = (a: string, b: string) => {
      box(0, floor, w, h, a);
      for (let i = 0; i < 26; i++)
        box(rand(i) * w, floor + 3 + rand(i + 9) * (h - floor), 9, 1, b);
    };
  // A lit door at the end of the way.
  const inside = (t: number) => {
    box(0, 0, w, h, "#14202c");
    for (let i = 0; i < 20; i++)
      box(rand(i) * w, rand(i + 40) * floor * 0.6, 1, 1, "#c2dfc399");
    ground("#26303a", "#3b4650");
    sprite(g, "town", "shop", x, floor + 2);
    glow(x, floor - 26, 62, "#ffce78bb");
    box(x - 11, floor - 38, 22, 38, "#6c3930");
    box(x - 9, floor - 36, 18, 36, "#ffce78");
    box(x - 9, floor - 36, 6, 36, "#fff1ba");
    g.fillStyle = "#ffce7855";
    g.beginPath();
    g.moveTo(x - 9, floor);
    g.lineTo(x + 9, floor);
    g.lineTo(x + 30, h);
    g.lineTo(x - 30, h);
    g.fill();
    if (kind === "home") {
      sprite(g, "sprites", set + ".north.idle", x + 1, floor + 14, t);
      return;
    }
    // Banking: the walker turns round at the door and the coins fly home.
    const tin = x + 34,
      joy = still || t < 2.1 ? 0 : Math.max(0, Math.sin((t - 2.1) * 7)) * 9,
      // One glad jump when the last coin is in, and light bursts from the tin.
      jump = t < 3 ? joy : 0;
    if (t > 1.9)
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236 + t * 0.5,
          far = 34 + Math.min(1, (t - 1.9) * 3) * 16;
        g.strokeStyle = i % 2 ? "#ffce7888" : "#fff1ba66";
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(tin + Math.cos(a) * 18, floor - 4 + Math.sin(a) * 18);
        g.lineTo(tin + Math.cos(a) * far, floor - 4 + Math.sin(a) * far);
        g.stroke();
      }
    sprite(g, "sprites", set + ".south.idle", x - 8, floor + 14 - jump, t);
    glow(tin, floor + 2, 26, "#ffce7899");
    for (let i = 0; i < 12; i++) {
      const u = t * 1.5 - 0.5 - i * 0.12;
      if (u < 0 || u > 1) continue;
      const a = 6 + rand(i) * 20,
        px = a + (tin - a) * u,
        py = floor - 10 + rand(i + 3) * 12 - Math.sin(u * 3.14) * (54 + i * 2);
      box(px - 2, py - 3, 5, 6, "#8b5a1c");
      box(px - 1, py - 2, 3, 4, "#ffce78");
    }
    const fullness = Math.min(1, Math.max(0, (t - 0.7) / 1.3)),
      hop = still ? 0 : Math.max(0, Math.sin(t * 24)) * (fullness % 1 ? 1 : 0);
    box(tin - 11, floor - 10 - hop, 22, 17, "#0b111c");
    box(tin - 9, floor - 8 - hop, 18, 13, "#8593a1");
    box(tin - 9, floor - 8 - hop, 5, 13, "#d7e3dd");
    const pile = Math.round(7 * fullness);
    for (let i = 0; i < pile; i++)
      box(
        tin - 8 + i,
        floor - 10 - i - hop,
        16 - i * 2,
        2,
        i % 2 ? "#ffce78" : "#d9983a",
      );
  };
  // The next street, darker each time.
  const ahead = (t: number) => {
    const deep = [0.3, 0.5, 0.72][street];
    box(0, 0, w, h, ["#122a3c", "#241a3a", "#0c0a12"][street]);
    for (const [clip, a] of [
      ["tower", -46],
      ["works", 48],
    ] as [string, number][])
      sprite(g, "town", clip, x + a, floor - 4);
    ground("#141d27", "#2a3744");
    box(0, 0, w, h, nightfall[street] + ["66", "99", "cc"][street]);
    // What waits there looks back.
    for (let i = 0; i < 3 + street * 2; i++) {
      if ((t * 0.7 + rand(i) * 7) % 4 < 0.2) continue;
      const a = 12 + rand(i + 21) * (w - 24),
        b = floor - 14 - rand(i + 5) * 34;
      box(a, b, 3, 3, "#ffe08a");
      box(a + 7, b, 3, 3, "#ffe08a");
    }
    for (let i = 0; i < 5; i++)
      glow(
        ((rand(i) * w + t * 5) % (w + 60)) - 30,
        floor - 8 - rand(i + 4) * 20,
        30,
        "#8fa8b430",
      );
    glow(x, floor + 4, 40 - deep * 18, "#ffce78aa");
    sprite(g, "sprites", set + ".north.walk", x, floor + 14, still ? 0 : t);
    if (!street && !still)
      for (let i = 0; i < 24; i++) {
        const u = (rand(i) + t * 1.6) % 1;
        box(rand(i + 9) * w, u * h, 1, 6, "#a9d2e680");
      }
  };
  paint();
}
// How full the screen around the walker is, from 0 to 1.
let press = 0;
// The cool picture draws less of our own. Danger stays whole.
const light = () => Number(prefs.pace) > 0;
function crowding(r: Run, w: number, h: number) {
  let n = 0;
  for (const m of r.mobs)
    if (Math.abs(m.x - r.p.x) < w / 2 && Math.abs(m.y - r.p.y) < h / 2) n++;
  // The same number is far denser on a phone than on a wide screen.
  const full = Math.max(28, Math.min(70, (w * h) / 9000)),
    k = Math.max(0, Math.min(1, (n - full * 0.4) / full));
  press += (k - press) * 0.12;
}
// Fog drifts in from the edges, parts around the lantern and gives way for a
// moment to a heavy blow. The middle of the screen always stays clear.
let edges: HTMLCanvasElement | undefined;
function fog(r: Run, w: number, h: number, cx: number, cy: number) {
  const t = prefs.quiet ? 0 : r.t,
    x = w / 2,
    y = h / 2,
    clear = Math.min(w, h) * 0.34 + feel.stage.bend + 3 * Math.sin(t * 8);
  if (!edges || edges.width !== w || edges.height !== h) {
    edges = document.createElement("canvas");
    edges.width = w;
    edges.height = h;
    const p = edges.getContext("2d")!,
      a = p.createRadialGradient(x, y, 40, x, y, Math.max(w, h) * 0.72);
    a.addColorStop(0, "#ffeab71c");
    a.addColorStop(0.45, "#718a960a");
    a.addColorStop(1, "#01081378");
    p.fillStyle = a;
    p.fillRect(0, 0, w, h);
  }
  g.drawImage(edges, 0, 0);
  // Drifting banks are the dearest part of the picture for what they add.
  if (light()) return;
  for (let i = 1; i < 16; i++) {
    const span = w + 460,
      tall = h + 400,
      a =
        ((((rand(i) * span + t * (9 + (i % 4) * 4) - cx * 0.35) % span) +
          span) %
          span) -
        230,
      b =
        ((((rand(i + 7) * tall - cy * 0.35 + Math.sin(i + t * 0.5) * 22) %
          tall) +
          tall) %
          tall) -
        200,
      d = Math.hypot(a - x, b - y) || 1,
      k = Math.max(1, (clear + 90) / d);
    glow(x + (a - x) * k, y + (b - y) * k, 190, "#a9c6cf20");
  }
}
export function field(ctx: Pen, w: number, h: number, r: Run) {
  g = ctx;
  g.imageSmoothingEnabled = false;
  const t = r.t,
    cx = Math.round(r.p.x),
    cy = Math.round(r.p.y);
  box(0, 0, w, h, "#0b111c");
  town(g, cx, cy, w, h);
  dusk(r, w, h, cx, cy);
  g.save();
  const since = t - feel.stage.shakeAt,
    jolt =
      since >= 0 && since < 0.14 && !prefs.quiet
        ? feel.stage.shake * (1 - since / 0.14)
        : 0;
  g.translate(
    Math.floor(w / 2) - cx + Math.round(Math.sin(t * 91) * jolt),
    Math.floor(h / 2) - cy + Math.round(Math.cos(t * 77) * jolt),
  );
  const seen = (p: Point, pad = 60) =>
    Math.abs(p.x - cx) < w / 2 + pad && Math.abs(p.y - cy) < h / 2 + pad;
  for (const [x, y] of vents) {
    if (!seen({ x, y })) continue;
    for (let j = 0; j < 3; j++) {
      const u = (t * 0.4 + j / 3 + rand(x)) % 1;
      orb(x + u * 24, y - 56 * u, 6 + u * 16, "#88b6ab1f");
    }
  }
  for (const [i, s] of (r.stage ? [] : C.map.stops).entries()) {
    if (!seen(s, 160)) continue;
    if (i === r.event) {
      orb(s.x, s.y, C.map.radius, "#e9d9a02e");
      ring(s.x, s.y, C.map.radius, "#b9a878", 3);
      ring(s.x, s.y, C.map.radius, "#fff1ba", 6, r.hold / C.map.hold);
      const bob = prefs.quiet ? 0 : Math.sin(t * 4) * 4;
      box(s.x - 5, s.y - 140 + bob, 10, 10, "#fff1ba");
      box(s.x - 2, s.y - 130 + bob, 4, 5, "#fff1ba");
    }
    const sx = s.x - cx + w / 2,
      sy = s.y - cy + h / 2;
    if (sx > 84 && sx < w - 84 && sy > 150 && sy < h - 110)
      label(T.stops[i], s.x, s.y + 32);
  }
  if (r.risky && seen(C.risk, 160)) {
    const s = C.risk;
    orb(s.x, s.y, C.map.radius, "#56446955");
    ring(s.x, s.y, C.map.radius, "#c298cc", 3);
    ring(s.x, s.y, C.map.radius, "#fff0bf", 6, r.hold / C.map.hold);
    box(s.x - 20, s.y - 4, 40, 20, "#0b111c");
    box(s.x - 18, s.y - 2, 36, 16, "#564469");
    box(s.x - 14, s.y - 8, 28, 6, "#c298cc");
    sprite(g, "icons", "seal", s.x, s.y - 26);
    label(T.risk, s.x, s.y + 40);
  }
  crowding(r, w, h);
  lamps(r);
  lit(r);
  sparks(r, seen);
  closing(r, w, h, false);
  dangers(r, false);
  // Everything of ours goes on one sheet under the enemies. The setting and any
  // danger close by fade that whole sheet, never the danger.
  const near = feel.danger(r) < 70 ? cfg.warningDim : 1;
  dim += (near - dim) * 0.16;
  veil(w, h, (Number(prefs.ours) / 100) * dim * (1 - 0.5 * press), () => {
    ground(g, r);
    wornGround(r);
    power(r);
    relic(r);
    engine(r);
    strikes(g, r);
    wornAir(r);
  });
  // Broken enemies sink into the street. In a crowd only the newest are drawn.
  const fallen = r.defeated.slice(-Math.round(24 - 16 * press));
  for (const d of fallen)
    if (seen(d)) {
      g.globalAlpha = (0.75 - 0.4 * press) * Math.max(0, 1 - (t - d.at) / 0.5);
      sprite(g, "monsters", bodies[d.id] + ".defeat", d.x, d.y, t - d.at);
    }
  g.globalAlpha = 1;
  actors(g, r);
  relicMarks(r);
  // A dark ring of clear ground keeps the walker findable in any crowd.
  if (press > 0.05) {
    g.globalAlpha = Math.min(1, press * 1.6);
    ring(cx, cy + 4, 27, "#0b111cd0", 9);
    ring(cx, cy + 4, 23, "#fff1ba", 2);
    g.globalAlpha = 1;
  }
  hero(r);
  chips(t);
  oil(r);
  for (const s of r.loot) if (seen(s)) loot(r, s);
  // The street wakes differently: one slow blink of its lamps.
  const change = (t - r.shiftAt) / 1.5;
  if (change >= 0 && change < 1 && !prefs.quiet) {
    g.globalAlpha = Math.sin(change * Math.PI) * 0.34;
    g.fillStyle =
      ["#1b2a44", "#33506a", "#4a2f5e"][r.stage?.look ?? 0] ?? "#1b2a44";
    g.fillRect(cx - w, cy - h, w * 2, h * 2);
    g.globalAlpha = 1;
  }
  if (r.has(r.wet))
    for (let i = 0; i < 5; i++) {
      const u = (t * 1.6 + i * 0.2) % 1;
      box(cx - 12 + i * 6, cy - 14 + u * 34, 2, 4, "#c7d6d8");
    }
  if (r.flaw("light")) dusky(r.flaw("light"), cx, cy, w, h);
  closing(r, w, h, true);
  dangers(r, true);
  g.restore();
  fog(r, w, h, cx, cy);
  weather(r, w, h);
  waking(r, w, h);
  if (prefs.numbers) {
    g.font = `bold 14px ${FONT}`;
    g.textAlign = "center";
    g.fillStyle = "#fff0bf";
    for (const n of r.numbers)
      g.fillText(
        String(n.value),
        w / 2 + n.x - cx,
        h / 2 + n.y - cy - 18 - (t - n.at) * 40,
      );
  }
}
// What a rune adds to the look of a hit, in that skill's own colour.
function runeMark(b: Run["hits"][number], u: number) {
  if (b.rune < 0) return;
  const k = C.skills[b.skill][4],
    a = Math.atan2(b.y - b.from.y, b.x - b.from.x);
  if (b.rune === 0) {
    // Split: a bright road with arrowheads for each direction.
    g.strokeStyle = k;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(b.from.x, b.from.y);
    g.lineTo(b.x, b.y);
    g.stroke();
    g.fillStyle = "#fff0bf";
    for (const v of [0.35, 0.6, 0.85]) {
      const x = b.from.x + (b.x - b.from.x) * v,
        y = b.from.y + (b.y - b.from.y) * v;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
      g.lineTo(x + Math.cos(a + 2.4) * 8, y + Math.sin(a + 2.4) * 8);
      g.lineTo(x + Math.cos(a - 2.4) * 8, y + Math.sin(a - 2.4) * 8);
      g.fill();
    }
  } else if (b.rune === 1 && b.hop) {
    // Bounce: an arch between targets, thicker with every jump.
    const mx = (b.from.x + b.x) / 2,
      my = (b.from.y + b.y) / 2 - 46;
    g.strokeStyle = k;
    g.lineWidth = 2 + b.hop * 1.5;
    g.beginPath();
    g.moveTo(b.from.x, b.from.y);
    g.quadraticCurveTo(mx, my, b.x, b.y);
    g.stroke();
    ring(b.x, b.y, 14 + b.hop * 5, "#fff0bf", 3);
  } else if (b.rune === 2) {
    // Wide: the skill's own pieces race along the edge.
    const n = Math.round(b.radius / 16);
    ring(b.x, b.y, b.radius * (0.4 + 0.6 * u), k, 7 * (1 - u) + 2);
    for (let i = 0; i < n; i++) {
      const v = (i * Math.PI * 2) / n;
      sprite(
        g,
        "effects",
        clips[b.skill],
        b.x + Math.cos(v) * b.radius * u,
        b.y + Math.sin(v) * b.radius * u,
        u * 0.3,
      );
    }
  } else if (b.rune === 5) {
    // Pull: streaks run inwards to the middle.
    g.strokeStyle = k;
    g.lineWidth = 4;
    const R = b.radius * 1.5;
    for (let i = 0; i < 10; i++) {
      const v = i * 0.628 + u * 1.2,
        d = R * (1 - u * 0.8);
      g.beginPath();
      g.moveTo(b.x + Math.cos(v) * d, b.y + Math.sin(v) * d);
      g.lineTo(
        b.x + Math.cos(v + 0.25) * d * 0.72,
        b.y + Math.sin(v + 0.25) * d * 0.72,
      );
      g.stroke();
    }
  }
}
// Shared by the live field and both sides of each rune comparison.
// One of the many, from a sheet drawn smaller once. No squash, no glow, and in
// a thick crowd only every state that changes how it moves.
let little: HTMLCanvasElement | undefined;
const LITTLE = 0.78;
function many(m: Mob, t: number, thick: boolean) {
  const s = sheets.monsters,
    [w, h] = s.cell;
  if (!little) {
    little = document.createElement("canvas");
    little.width = s.image.width * LITTLE;
    little.height = s.image.height * LITTLE;
    const p = little.getContext("2d")!;
    p.imageSmoothingQuality = "high";
    p.drawImage(s.image, 0, 0, little.width, little.height);
  }
  const flash = m.flash > t,
    i = frame(
      "monsters",
      bodies[m.id] + (flash ? ".hit" : ".move"),
      flash
        ? C.flash - (m.flash - t)
        : (m.still ?? 0) > t
          ? 0
          : t + (m.born ?? 0),
    ),
    kick = m.kick && t - m.kick.at < 0.16 ? 1 - (t - m.kick.at) / 0.16 : 0,
    x = Math.round(m.x + (kick ? m.kick!.x * kick : 0)),
    y = Math.round(m.y + (kick ? m.kick!.y * kick : 0)),
    size = bulk(m),
    a = w * LITTLE,
    b = h * LITTLE;
  g.globalAlpha = Math.min(1, 0.15 + (t - (m.born ?? -9)) * 2);
  box(x - size, y + size - 1, size * 2, 4, "#0b111c80");
  g.drawImage(
    little,
    (i % s.columns) * a,
    Math.floor(i / s.columns) * b,
    a,
    b,
    x - s.anchor[0] * LITTLE,
    y - s.anchor[1] * LITTLE,
    a,
    b,
  );
  // Rears back before it throws, so the one who did it can be seen.
  if (m.post && m.post.next - t < 0.3)
    box(x - 4, y - size - 8, 8, 6, "#ff5836");
  if ((m.soot ?? 0) > t) box(x - size, y + size - 1, size * 2, 3, "#6f7d8a");
  if (!thick) {
    if ((m.burn ?? 0) > t)
      sprite(
        g,
        "effects",
        "ember",
        x - 5,
        y - 4,
        (t * 0.6 + m.x * 0.01) % 0.34,
      );
    if ((m.crack ?? 0) > t) {
      box(x - 1, y - size, 2, size, "#c2f4ff");
      box(x + 1, y, 2, size * 0.7, "#c2f4ff");
    }
  }
  g.globalAlpha = 1;
}
export function actors(ctx: Pen, r: Run) {
  const old = g;
  g = ctx;
  const t = r.t,
    halfW = innerWidth / 2 + 60,
    halfH = innerHeight / 2 + 60;
  // Only those on screen are sorted and drawn at all.
  const near = r.mobs.filter(
    (m) => Math.abs(m.x - r.p.x) < halfW && Math.abs(m.y - r.p.y) < halfH,
  );
  const thick = near.length > 70;
  // Those on threads are drawn last, above the street and over everybody.
  const up = near.filter((m) => m.hung);
  for (const f of r.falls) {
    const u = (t - f.at) / 0.3;
    if (u > 1) continue;
    ring(f.x, f.y, f.size + C.shuttle.radius * u, "#ffe9c4", 5 * (1 - u) + 1);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05,
        d = f.size + 50 * u;
      box(
        f.x + Math.cos(a) * d - 2,
        f.y + Math.sin(a) * d * 0.7 - 2,
        4,
        4,
        "#b9a878",
      );
    }
  }
  for (const m of near.sort((a, b) => a.y - b.y)) {
    if (m.hung) continue;
    if (m.small) {
      many(m, t, thick);
      continue;
    }
    if (m.lead) {
      // A leader: a crown of spikes in the danger colour turns round it.
      const R = bulk(m) + 10;
      ring(m.x, m.y + 3, R, "#0b111c", 7);
      ring(m.x, m.y + 3, R, "#c8401f", 3);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.7854 + (prefs.quiet ? 0 : t * 0.8);
        box(
          m.x + Math.cos(a) * (R + 4) - 3,
          m.y + 3 + Math.sin(a) * (R + 4) - 3,
          6,
          6,
          "#ff7952",
        );
      }
    }
    if (m.brute) {
      // Plated: a double brass ring round it.
      ring(m.x, m.y + 4, bulk(m) + 7, "#0b111c", 6);
      ring(m.x, m.y + 4, bulk(m) + 7, "#d9983a", 3);
      ring(m.x, m.y + 4, bulk(m) + 2, "#ffce78", 2);
    }
    const size = bulk(m),
      name = bodies[m.id],
      aiming = m.dash && t < m.dash.at,
      boiling = boss(m.id) && r.warning && r.warning.at > t;
    // Newcomers step out of the fog instead of popping in.
    g.globalAlpha = Math.min(1, 0.15 + (t - (m.born ?? -9)) * 2);
    box(m.x - size, m.y + size, size * 2, 5, "#0b111c88");
    const shake = aiming && !prefs.quiet ? Math.round(Math.sin(t * 60) * 2) : 0;
    const flash = m.flash > t,
      still = (m.still ?? 0) > t,
      draw = (x: number, y: number) =>
        sprite(
          g,
          "monsters",
          name +
            (boiling || (m.shut ?? 0) > t || (m.dash && boss(m.id))
              ? ".warning"
              : flash
                ? ".hit"
                : ".move"),
          x,
          y,
          flash && !boiling
            ? C.flash - (m.flash - t)
            : still
              ? 0
              : t + (m.born ?? 0),
        );
    if (m.elite) {
      // Twice the size, on a gold ring, carrying its rune overhead.
      ring(m.x, m.y + size * 0.6, size + 8, "#0b111c", 7);
      ring(m.x, m.y + size * 0.6, size + 8, "#fff1ba", 3);
      g.save();
      g.translate(Math.round(m.x + shake), Math.round(m.y));
      g.scale(2, 2);
      draw(0, 0);
      g.restore();
      const up = m.y - size - 34;
      box(m.x - 15, up - 15, 30, 30, "#0b111c");
      box(m.x - 13, up - 13, 26, 26, "#b9a878");
      box(m.x - 11, up - 11, 22, 22, "#203966");
      if (!r.stage || r.can("rune")) sprite(g, "icons", "repeat", m.x, up);
      else sprite(g, "gear", "scrap", m.x, up);
    } else if (m.kick && t - m.kick.at < m.kick.hold + 0.2) {
      // Struck: held for a blink, knocked away, then back where it really is.
      const { x, y, at, hold, squash } = m.kick,
        u = Math.max(0, (t - at - hold) / 0.2),
        k = (1 - u) ** 2 * Math.min(1, u * 6),
        q = squash * (1 - u);
      g.save();
      g.translate(Math.round(m.x + x * k), Math.round(m.y + y * k + size * q));
      g.scale(1 + q, 1 - q);
      draw(0, 0);
      g.restore();
    } else draw(m.x + shake, m.y);
    // Closed doors on the last boss: one brass plate for each still standing.
    for (let i = 0; i < (m.doors ?? 0); i++) {
      const a = (i * Math.PI * 2) / C.doors.count + (prefs.quiet ? 0 : t * 0.6);
      for (const [w, k] of [
        [15, "#0b111c"],
        [10, "#b9a878"],
        [4, "#fff1ba"],
      ] as [number, string][]) {
        g.strokeStyle = k;
        g.lineWidth = w;
        g.beginPath();
        g.arc(m.x, m.y, size + 20, a, a + 1.7);
        g.stroke();
      }
    }
    if ((m.shut ?? 0) > t) {
      // Everyone inside this ring is sheltered until it closes.
      // In a crowd the rings alone say enough.
      if (press < 0.4) orb(m.x, m.y, C.canopy.radius, "#87659c33");
      ring(
        m.x,
        m.y,
        C.canopy.radius,
        "#c298cc",
        3,
        (m.shut! - t) / C.canopy.seconds,
      );
    }
    if (still) ring(m.x, m.y, size + 5, "#7cebd5", 3);
    if ((m.soot ?? 0) > t && press > 0.5)
      box(m.x - size, m.y + size, size * 2, 4, "#6f7d8a");
    else if ((m.soot ?? 0) > t) {
      orb(m.x, m.y + size, size * 0.8, "#241b23bb");
      sprite(g, "effects", "soot", m.x, m.y + size - 4, (t * 0.5) % 0.34);
    }
    if ((m.crack ?? 0) > t) {
      // A white split down the body, dark edges so it reads on any enemy.
      for (const [w, k] of [
        [5, "#0b111c"],
        [2.5, "#c2f4ff"],
      ] as [number, string][]) {
        g.strokeStyle = k;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(m.x + 2, m.y - size);
        g.lineTo(m.x - 5, m.y - size * 0.3);
        g.lineTo(m.x + 5, m.y);
        g.lineTo(m.x - 3, m.y + size * 0.8);
        g.moveTo(m.x + 5, m.y);
        g.lineTo(m.x + size * 0.8, m.y - 5);
        g.stroke();
      }
    }
    if ((m.burn ?? 0) > t)
      sprite(
        g,
        "effects",
        "ember",
        m.x - size * 0.5,
        m.y - size * 0.5,
        (t * 0.6 + m.x * 0.01) % 0.34,
      );
    g.globalAlpha = 1;
  }
  states(r);
  for (const m of up) {
    const h = m.hung!,
      rise = Math.min(1, (t - h.at) / 0.22),
      drop = Math.max(0, 1 - (h.until - t) / 0.12),
      lift = 46 * rise * (1 - drop * drop),
      sway = prefs.quiet ? 0 : Math.sin(t * 5 + m.x) * 3 * rise;
    // Its shadow stays on the street, where it will come down.
    box(m.x - bulk(m), m.y + bulk(m) - 1, bulk(m) * 2, 5, "#0b111c99");
    g.strokeStyle = "#e7a9ad";
    g.lineWidth = 1.5;
    // One short thread each while many hang, three for a few.
    for (const n of up.length > 9 ? [0] : [-5, 0, 5]) {
      g.beginPath();
      g.moveTo(m.x + n * 2 + sway, m.y - lift - (up.length > 9 ? 46 : 80));
      g.lineTo(m.x + n, m.y - lift - bulk(m) + 3);
      g.stroke();
    }
    g.save();
    g.translate(sway, -lift);
    if (m.small) many(m, t, false);
    else sprite(g, "monsters", bodies[m.id] + ".move", m.x, m.y, 0);
    g.restore();
    g.globalAlpha = 1;
  }
  g = old;
}
// What an enemy suffers, as small gauges over its head that run empty. Two at
// most each, and in a crowd only over those that matter or stand closest.
const STATES = ["stunned", "shielded", "marked", "cracked", "burning", "soot"];
function states(r: Run) {
  const t = r.t,
    list = r.mobs
      .map((m) => {
        const left = [
          (m.still ?? 0) - t,
          (m.shut ?? 0) - t,
          (m.mark ?? 0) - t,
          (m.crack ?? 0) - t,
          (m.burn ?? 0) - t,
          (m.soot ?? 0) - t,
        ];
        return {
          m,
          on: left
            .map((n, i) => ({ i, share: n / STATE_TIME[i] }))
            .filter((v) => v.share > 0)
            .slice(0, 2),
          far:
            Math.hypot(m.x - r.p.x, m.y - r.p.y) -
            (boss(m.id) || m.elite ? 999 : 0),
        };
      })
      .filter((v) => v.on.length)
      .sort((a, b) => a.far - b.far)
      .slice(0, C.stateMarks);
  // Larger over the few that matter most, as long as the crowd leaves room.
  const wide = innerWidth < 600 && press < 0.6 ? 6 : 0;
  for (const [n, { m, on }] of list.entries())
    on.forEach(({ i, share }, k) =>
      (n < wide ? dial : gauge)(
        g,
        STATES[i],
        Math.min(1, share),
        m.x + (k - (on.length - 1) / 2) * (n < wide ? 23 : 14),
        m.y - bulk(m) - (m.elite ? 58 : n < wide ? 16 : 12),
      ),
    );
}
const STATE_TIME = [
  1.4,
  C.canopy.seconds,
  C.mark.seconds,
  C.crack.seconds,
  C.burn.seconds,
  C.soot.seconds,
];
// Our own hits. Drawn under every enemy.
export function strikes(ctx: Pen, r: Run) {
  const old = g;
  g = ctx;
  const t = r.t;
  // Late builds land dozens of hits at once. The newest keep their full shape,
  // the rest fade to a small sprite so danger and enemies stay readable.
  const many = r.hits.length,
    full = many - Math.round(9 - 5 * press);
  for (const [n, b] of r.hits.entries()) {
    if (n < many - (press > 0.5 || light() ? 10 : 22)) continue;
    const plain = n < full,
      age = t - b.time,
      u = Math.min(1, age / C.hitDuration),
      clip = clips[b.skill] ?? "ember";
    g.globalAlpha = Math.max(0, 1 - u * 0.75) * (many > 9 ? 0.72 : 1);
    if (plain) {
      g.globalAlpha *= 0.5;
      sprite(g, "effects", clip, b.x, b.y, age);
      g.globalAlpha = 1;
      continue;
    }
    if (b.line) {
      g.strokeStyle = "#b9a87866";
      g.lineWidth = Math.min(16, b.radius * 0.5);
      g.beginPath();
      g.moveTo(b.from.x, b.from.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    orb(b.x, b.y, b.radius, b.color + "1c");
    ring(b.x, b.y, b.radius * (b.skill === 1 ? u : 1), b.color, 2);
    runeMark(b, u);
    const turn = Math.atan2(b.y - b.from.y, b.x - b.from.x),
      fly = (x: number, y: number, angle: number) => {
        g.save();
        g.translate(Math.round(x), Math.round(y));
        g.rotate(angle);
        if (Math.abs(angle) > Math.PI / 2) g.scale(1, -1);
        sprite(g, "effects", clip, 0, 0, age);
        g.restore();
      };
    if (b.skill === 2 || b.skill === 4) {
      const n = Math.max(3, Math.min(9, Math.round(b.radius / 13)));
      for (let i = 0; i < n; i++) {
        const d = b.radius * 0.72 * Math.sqrt((i + 0.4) / n);
        sprite(
          g,
          "effects",
          clip,
          b.x + Math.cos(i * 2.4) * d,
          b.y + Math.sin(i * 2.4) * d,
          age,
        );
      }
    } else if (b.skill === 3) {
      // The brush head sweeps the edge it can reach.
      for (let i = 0; i < 4; i++) {
        const a = u * 5 + (i * Math.PI) / 2;
        ring(b.x, b.y, b.radius * 0.8, "#b9a87855", 8);
        sprite(
          g,
          "effects",
          clip,
          b.x + Math.cos(a) * b.radius * 0.8,
          b.y + Math.sin(a) * b.radius * 0.8,
          age,
        );
      }
    } else if (b.skill === 6) {
      // It breaks, and each piece goes its own way.
      const { count, top, far } = C.shatter,
        n = b.top ? top : count;
      for (let i = 0; i < n; i++) {
        const a = turn + ((i + 0.5) * 2 * Math.PI) / n,
          d = far * (1 - (1 - u) ** 2),
          c = Math.cos(a),
          s = Math.sin(a);
        g.strokeStyle = "#dffbf5";
        g.lineWidth = 5 * (1 - u) + 1;
        g.beginPath();
        g.moveTo(b.x + c * d * 0.45, b.y + s * d * 0.45);
        g.lineTo(b.x + c * d, b.y + s * d);
        g.stroke();
        fly(b.x + c * d, b.y + s * d, 0);
      }
    } else if (b.skill === 8) {
      for (let i = 0; i < 6; i++)
        fly(
          b.x + Math.cos(i * 1.05) * b.radius * u * 0.8,
          b.y + Math.sin(i * 1.05) * b.radius * u * 0.8,
          0,
        );
    } else if (b.skill === 24) {
      // The spade's way through the air, in front of the walker.
      const mid = Math.atan2(b.y - b.from.y, b.x - b.from.x),
        a = mid - 1.2 + 2.4 * u;
      g.strokeStyle = b.color + "aa";
      g.lineWidth = 12 * (1 - u) + 2;
      g.beginPath();
      g.arc(b.from.x, b.from.y, b.radius * 1.35, mid - 1.2, a);
      g.stroke();
      g.save();
      g.translate(
        b.from.x + Math.cos(a) * b.radius * 1.2,
        b.from.y + Math.sin(a) * b.radius * 1.2,
      );
      g.rotate(a + 2.4);
      g.scale(1.6, 1.6);
      sprite(g, "icons", "spade", 0, 0);
      g.restore();
    } else if (b.skill === 25) {
      const k = Math.sin(Math.min(1, u * 1.3) * Math.PI);
      for (const [w, c] of [
        [7, "#0b111c"],
        [4, "#efe3c2"],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(b.from.x, b.from.y);
        g.lineTo(
          b.from.x + (b.x - b.from.x) * k,
          b.from.y + (b.y - b.from.y) * k,
        );
        g.stroke();
      }
      for (let i = 1; i < 9; i++)
        box(
          b.from.x + ((b.x - b.from.x) * k * i) / 9 - 1,
          b.from.y + ((b.y - b.from.y) * k * i) / 9 - 2,
          2,
          5,
          "#2a1608",
        );
    } else if (b.skill === 26) ring(b.x, b.y, b.radius * u, b.color, 3);
    else if (b.skill === 21) {
      // A thread out to the one that is snared.
      g.strokeStyle = "#e7a9ad";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(b.from.x, b.from.y);
      g.quadraticCurveTo(
        (b.from.x + b.x) / 2,
        (b.from.y + b.y) / 2 - 34 * (1 - u),
        b.x,
        b.y,
      );
      g.stroke();
      ring(b.x, b.y, 18 * (1 - u) + 5, "#f3d3d3", 2);
    } else if (b.skill === 22) ring(b.x, b.y, b.radius * (1 - u), b.color, 4);
    else if (b.skill === 23 || b.skill === ENGINE + 12) {
      ring(b.x, b.y, b.radius * u, b.color, 6 * (1 - u) + 2);
      if (b.skill === 23)
        sprite(g, "icons", "thimble", b.x, b.y - 60 * Math.max(0, 1 - u * 4));
    } else if (b.skill === 18) {
      // The pole itself, out and back, its flame in front.
      const k = Math.sin(Math.min(1, u * 1.2) * Math.PI),
        ex = b.from.x + (b.x - b.from.x) * k,
        ey = b.from.y + (b.y - b.from.y) * k;
      for (const [w, c] of [
        [9, "#0b111c"],
        [5, "#995133"],
        [2, "#ffce78"],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(b.from.x, b.from.y);
        g.lineTo(ex, ey);
        g.stroke();
      }
      sprite(g, "effects", "ember", ex, ey, age);
    } else if (b.skill === 19) {
      const x0 = b.from.x + (b.x - b.from.x) * u,
        y0 = b.from.y + (b.y - b.from.y) * u + Math.sin(u * 14) * 8;
      sprite(g, "icons", "moths", x0, y0);
    } else if ((b.skill > 14 && b.skill < 18) || b.skill === ENGINE + 9) {
      // Time: a dial that opens, with the skill's own sign in the middle.
      ring(b.x, b.y, b.radius * (0.55 + 0.45 * u), b.color, 4 * (1 - u) + 1);
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236,
          d = b.radius * (0.55 + 0.45 * u) - 7;
        box(
          b.x + Math.cos(a) * d - 1,
          b.y + Math.sin(a) * d - 1,
          3,
          3,
          "#fff6dc",
        );
      }
      if (b.skill < ENGINE)
        sprite(
          g,
          "icons",
          ["tick", "minute", "rewind"][b.skill - 15],
          b.x,
          b.y,
        );
    } else if (b.skill >= 12 && b.skill !== ENGINE + 5) {
      // Bells: a rim that runs out, and what rang in the middle.
      ring(b.x, b.y, b.radius * u, b.color, 5 * (1 - u) + 2);
      if (b.skill === 13)
        sprite(g, "icons", "drop", b.x, b.y - 26 * Math.max(0, 1 - u * 3));
      else if (b.skill >= ENGINE)
        sprite(g, "icons", "handbell", b.x, b.y - 4 * Math.sin(u * 9));
      else sprite(g, "effects", "wave", b.x, b.y, age);
    } else if (b.skill === ENGINE + 5) {
      // Candles going up: a flat ring of flame and wax.
      orb(b.x, b.y, b.radius * u, "#ff7b3640");
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236,
          d = b.radius * (0.25 + 0.65 * u);
        sprite(
          g,
          "effects",
          "ember",
          b.x + Math.cos(a) * d,
          b.y + Math.sin(a) * d,
          age,
        );
      }
    } else if (b.skill === 1 || b.skill === 10)
      sprite(g, "effects", clip, b.x, b.y, age);
    else
      fly(
        b.from.x + (b.x - b.from.x) * u,
        b.from.y + (b.y - b.from.y) * u,
        clip === "ember" ? 0 : turn,
      );
    g.globalAlpha = 1;
  }
  g = old;
}
export function previewHero(ctx: Pen, path: number, seconds = -1) {
  const set = walker(trades[path]?.hero);
  sprite(
    ctx,
    "sprites",
    set + (seconds < 0 ? ".east.idle" : ".east.walk"),
    0,
    16,
    Math.max(0, seconds),
  );
}
