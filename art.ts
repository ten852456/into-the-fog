import { prefs } from "./settings.ts";
import { C } from "./config.ts";
import { Run, worth, bulk, type Face, type Point, type Zone } from "./rules.ts";
import { sprite, sheets, recolour } from "./atlas.ts";
import { build, town, vents } from "./town.ts";
type Pen = CanvasRenderingContext2D;
let g: Pen;
const bodies = ["cup", "scissors", "pot", "clock", "cabinet"];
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
function carried(r: Run): [string, string, number] {
  if (r.path === 0) {
    const f = r.charge / r.furnaceNeed;
    return f >= 0.8
      ? ["sweep.full", "#ffce78aa", 15]
      : f >= 0.3
        ? ["sweep.filling", "#c4794288", 15]
        : ["sweep.empty", "#99513377", 15];
  }
  if (r.path === 1)
    return r.t >= r.readyAt
      ? ["mirror.ready", "#88b6ab99", -6]
      : ["mirror.used", "#36626a77", -6];
  if (r.path === 2)
    return r.t - r.pressed < 0.35
      ? ["carrier.stamping", "#ff7952aa", 14]
      : ["carrier.idle", "#df463177", 14];
  return ["plain", "#ffce78aa", 11];
}
const hand = { south: -17, north: 17, east: 19, west: -19 };
function wedge(q: Point, radius: number, angle: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(q.x, q.y);
  g.arc(q.x, q.y, radius, angle - C.mirror.arc, angle + C.mirror.arc);
  g.fill();
}
// The trade's own effect and colour, for auras and object marks.
const trades = [
  ["ember", "#ffce78", "#eca55788"],
  ["shard", "#c2dfc3", "#88b6ab88"],
  ["seal", "#ff7952", "#df463177"],
];
// Each jump in power stays visible around the walker for the rest of the run:
// a turning pair, then a ring, then a crown of light.
function power(r: Run) {
  if (r.path < 0) return;
  const { x, y } = r.p,
    t = prefs.quiet ? 0 : r.t,
    [clip, bright, soft] = trades[r.path],
    small = clip === "seal" ? "icons" : "effects";
  if (r.awakened) glow(x, y, 104, soft);
  if (r.branch >= 0) {
    const n = r.branch ? 12 : 4;
    ring(x, y + 6, 40, soft, 6);
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n - t * 0.8;
      box(x + Math.cos(a) * 40 - 2, y + 6 + Math.sin(a) * 40 - 2, 5, 5, bright);
    }
  }
  if (r.woken) {
    const n = r.awakened ? 5 : 2;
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
    ring(x, y, 26, C.skills[wide.id][7], full === 1 ? 5 : 3, full);
  }
  if (r.ward > r.t) {
    orb(x, y, 33, "#afeade33");
    ring(x, y, 33, "#afeade", 4, Math.min(1, (r.ward - r.t) / C.spare.shield));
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
  power(r);
  glow(x + hand[r.face], y + drop, 58, light);
  sprite(g, "sprites", `${set}.${r.face}.${action}`, x, y + 16, seconds);
}
let shade: HTMLCanvasElement;
export function warm() {
  build();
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
function threat(q: Point, r: number, left: number, total: number) {
  orb(q.x, q.y, r, "#df463148");
  orb(q.x, q.y, r * Math.max(0, Math.min(1, 1 - left / total)), "#ff795266");
  ring(q.x, q.y, r + 2, "#0b111c", 8);
  ring(q.x, q.y, r, "#ff7952", 4);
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
function dangers(r: Run) {
  const t = r.t;
  for (const m of r.mobs) {
    if (!m.dash) continue;
    const { from, to, at } = m.dash,
      length = Math.hypot(to.x - from.x, to.y - from.y),
      wide = (C.enemies[1][4] + C.playerRadius) * 2,
      ready = Math.max(0, Math.min(1, 1 - (at - t) / C.dash.windup));
    g.save();
    g.translate(from.x, from.y);
    g.rotate(Math.atan2(to.y - from.y, to.x - from.x));
    g.fillStyle = "#df463155";
    g.fillRect(0, -wide / 2, length, wide);
    g.fillStyle = "#ff795277";
    g.fillRect(0, -wide / 2, length * ready, wide);
    for (const s of [-1, 1]) {
      g.fillStyle = "#0b111c";
      g.fillRect(0, (s * wide) / 2 - 3, length, 6);
      g.fillStyle = "#ff7952";
      g.fillRect(0, (s * wide) / 2 - 1.5, length, 3);
    }
    // Chevrons show which way the blades will travel.
    g.fillStyle = "#fff0bf";
    for (let u = 34; u < length - 8; u += 36) {
      g.beginPath();
      g.moveTo(u, -8);
      g.lineTo(u + 11, 0);
      g.lineTo(u, 8);
      g.lineTo(u + 4, 0);
      g.fill();
    }
    g.restore();
  }
  for (const q of r.pools) {
    const R = C.pool.radius;
    if (t < q.at) {
      threat(q, R, q.at - t, C.pool.windup);
      const u = 1 - (q.at - t) / C.pool.windup,
        x = q.from.x + (q.x - q.from.x) * u,
        y = q.from.y + (q.y - q.from.y) * u - Math.sin(u * Math.PI) * 74;
      orb(x, y, 8, "#0b111c");
      orb(x, y, 6, "#c298cc");
      orb(x - 2, y - 2, 2, "#fff0bf");
      continue;
    }
    g.globalAlpha = Math.min(1, (q.until - t) / 0.35);
    orb(q.x, q.y, R, "#332b49");
    orb(q.x, q.y, R - 4, "#571f29");
    ring(q.x, q.y, R - 2, "#ff7952", 4);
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
    g.globalAlpha = 1;
  }
  const q = r.steam ?? r.warning;
  if (q && q.at > t) threat(q, C.blast, q.at - t, C.warning);
}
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
    g.fillStyle = big ? "#c47942" : "#995133";
    g.fillRect(-s, -s, s * 2, s * 2);
    g.fillStyle = big ? "#ffce78" : "#eca557";
    g.fillRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
    g.restore();
  }
}
function label(text: string, x: number, y: number, c = "#fff0bf", size = 16) {
  g.font = `bold ${size}px Tahoma`;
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
    orb(b.x, b.y, b.radius * u * 0.6, "#ff795277");
    ring(b.x, b.y, b.radius * u, "#ffce78", kind ? 8 : 4);
    around(kind ? 8 : 4, b.radius * u * 0.75, "ember");
  } else if (kind === 1) {
    // The mark repeats the cut: two crossing slashes.
    for (const s of [-1, 1]) {
      g.strokeStyle = s > 0 ? "#fff0bf" : "#ff7952";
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
    ring(x, y, R, "#eca55788", 2);
    ring(x, y, R * u, "#ffce78", 4);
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
      (e.strong ? "เงาแรง " : "เงามาช้า ") + Math.max(0, e.at - t).toFixed(1),
      e.x,
      e.y - 40,
      "#c2dfc3",
    );
  }
  if (r.marked) {
    const m = r.marked,
      size = bulk(m) + 13;
    ring(m.x, m.y, size, "#0b111c", 7);
    ring(m.x, m.y, size, "#df4631", r.is(2, 0) ? 6 : 4);
    if (r.is(2, 0))
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + (prefs.quiet ? 0 : t);
        box(
          m.x + Math.cos(a) * (size + 7) - 4,
          m.y + Math.sin(a) * (size + 7) - 4,
          8,
          8,
          "#ffce78",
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
        "#ffce78",
      );
  }
  for (const b of r.bursts) {
    const age = t - b.at,
      u = Math.min(1, age / 0.34);
    if (age > 0.42) continue;
    if (b.kind > 2) {
      reaction(b, b.kind - 3, u, age);
      continue;
    }
    const kind = ["furnace", "mirror", "stamp"][b.kind];
    if (b.kind === 0) {
      ring(b.x, b.y, b.radius * u, "#ffce78", 6 * (1 - u) + 2);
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
    } else ring(b.x, b.y, b.radius * u, "#ff7952", 3);
    sprite(g, "effects", kind, b.x, b.y, age);
  }
  const c = r.callout;
  if (c && t - c.at < C.mirror.show)
    label(
      `${C.relics[1].name} ${c.value}${c.strong ? "!" : ""}`,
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
      k = C.skills[e.skill][7];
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
    ring(z.x, z.y, R, "#6c393088", 16);
    ring(z.x, z.y, R, "#eca55799", 5);
    for (let i = 0; i < 8; i++)
      flame(
        z.x + Math.cos(i * 0.785) * R,
        z.y + Math.sin(i * 0.785) * R - 6,
        i,
      );
  } else if (id === 10) {
    // Wax drips into a glowing pool around its seal.
    // Amber, because solid red always means danger to you.
    orb(z.x, z.y, R, "#41272a99");
    orb(z.x, z.y, R * 0.72, "#c4794255");
    sprite(g, "icons", "seal", z.x, z.y);
    for (let i = 0; i < 3; i++)
      flame(z.x + (i - 1) * R * 0.55, z.y - R * 0.3, i);
  } else if (id === 2) {
    // Ash glows in scattered cinders.
    orb(z.x, z.y, R, "#41272a99");
    for (let i = 0; i < 9; i++) {
      const d = R * 0.85 * Math.sqrt((i + 0.3) / 9);
      box(
        z.x + Math.cos(i * 2.4) * d - 3,
        z.y + Math.sin(i * 2.4) * d - 3,
        6,
        6,
        Math.sin(t * 8 + i) > 0 ? "#ffce78" : "#c47942",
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
export function field(ctx: Pen, w: number, h: number, r: Run) {
  g = ctx;
  g.imageSmoothingEnabled = false;
  const t = r.t,
    cx = Math.round(r.p.x),
    cy = Math.round(r.p.y);
  box(0, 0, w, h, "#0b111c");
  town(g, cx, cy, w, h);
  g.save();
  g.translate(Math.floor(w / 2) - cx, Math.floor(h / 2) - cy);
  const seen = (p: Point, pad = 60) =>
    Math.abs(p.x - cx) < w / 2 + pad && Math.abs(p.y - cy) < h / 2 + pad;
  for (const [x, y] of vents) {
    if (!seen({ x, y })) continue;
    for (let j = 0; j < 3; j++) {
      const u = (t * 0.4 + j / 3 + rand(x)) % 1;
      orb(x + u * 24, y - 56 * u, 6 + u * 16, "#88b6ab1f");
    }
  }
  for (const [i, s] of C.map.stops.entries()) {
    if (!seen(s, 160)) continue;
    if (i === r.event) {
      orb(s.x, s.y, C.map.radius, "#eca5572e");
      ring(s.x, s.y, C.map.radius, "#c47942", 3);
      ring(s.x, s.y, C.map.radius, "#ffce78", 6, r.hold / C.map.hold);
      const bob = prefs.quiet ? 0 : Math.sin(t * 4) * 4;
      box(s.x - 5, s.y - 140 + bob, 10, 10, "#ffce78");
      box(s.x - 2, s.y - 130 + bob, 4, 5, "#ffce78");
    }
    const sx = s.x - cx + w / 2,
      sy = s.y - cy + h / 2;
    if (sx > 84 && sx < w - 84 && sy > 150 && sy < h - 110)
      label(s.name, s.x, s.y + 32);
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
    label(s.name, s.x, s.y + 40);
  }
  sparks(r, seen);
  ground(g, r);
  dangers(r);
  for (const d of r.defeated)
    if (seen(d))
      sprite(g, "monsters", bodies[d.id] + ".defeat", d.x, d.y, t - d.at);
  hero(r);
  actors(g, r);
  relic(r);
  g.restore();
  // Slow fog banks drift over the street but stay faint around the walker.
  for (let i = 1; i < 12; i++) {
    const span = w + 460;
    glow(
      ((((rand(i) * span + t * (9 + (i % 4) * 4) - cx * 0.35) % span) + span) %
        span) -
        230,
      ((((rand(i + 7) * (h + 400) - cy * 0.35) % (h + 400)) + h + 400) %
        (h + 400)) -
        200,
      220,
      "#88b6ab22",
    );
  }
  if (prefs.numbers) {
    g.font = "bold 14px Tahoma";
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
  const k = C.skills[b.skill][7],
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
export function actors(ctx: Pen, r: Run) {
  const old = g;
  g = ctx;
  const t = r.t,
    halfW = innerWidth / 2 + 60,
    halfH = innerHeight / 2 + 60;
  for (const m of [...r.mobs].sort((a, b) => a.y - b.y)) {
    if (Math.abs(m.x - r.p.x) > halfW || Math.abs(m.y - r.p.y) > halfH)
      continue;
    const size = bulk(m),
      name = bodies[m.id],
      aiming = m.dash && t < m.dash.at,
      boiling = m.id >= 3 && r.warning && r.warning.at > t;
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
          name + (boiling ? ".warning" : flash ? ".hit" : ".move"),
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
      ring(m.x, m.y + size * 0.6, size + 8, "#ffce78", 3);
      g.save();
      g.translate(Math.round(m.x + shake), Math.round(m.y));
      g.scale(2, 2);
      draw(0, 0);
      g.restore();
      const up = m.y - size - 34;
      box(m.x - 15, up - 15, 30, 30, "#0b111c");
      box(m.x - 13, up - 13, 26, 26, "#c47942");
      box(m.x - 11, up - 11, 22, 22, "#203966");
      sprite(g, "icons", "repeat", m.x, up);
    } else draw(m.x + shake, m.y);
    // Closed doors on the last boss: one brass plate for each still standing.
    for (let i = 0; i < (m.doors ?? 0); i++) {
      const a = (i * Math.PI * 2) / C.doors.count + (prefs.quiet ? 0 : t * 0.6);
      for (const [w, k] of [
        [15, "#0b111c"],
        [10, "#c47942"],
        [4, "#ffce78"],
      ] as [number, string][]) {
        g.strokeStyle = k;
        g.lineWidth = w;
        g.beginPath();
        g.arc(m.x, m.y, size + 20, a, a + 1.7);
        g.stroke();
      }
    }
    if (still) ring(m.x, m.y, size + 5, "#7cebd5", 3);
    if ((m.soot ?? 0) > t) {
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
    if ((m.mark ?? 0) > t)
      sprite(g, "icons", "seal", m.x + size * 0.4, m.y - size - 10);
    g.globalAlpha = 1;
  }
  for (const b of r.hits) {
    const age = t - b.time,
      u = Math.min(1, age / C.hitDuration),
      clip = clips[b.skill];
    g.globalAlpha = Math.max(0, 1 - u * 0.75);
    if (b.line) {
      g.strokeStyle = "#c4794266";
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
        ring(b.x, b.y, b.radius * 0.8, "#c4794255", 8);
        sprite(
          g,
          "effects",
          clip,
          b.x + Math.cos(a) * b.radius * 0.8,
          b.y + Math.sin(a) * b.radius * 0.8,
          age,
        );
      }
    } else if (b.skill === 6 || b.skill === 8) {
      for (let i = 0; i < 6; i++)
        fly(
          b.x + Math.cos(i * 1.05) * b.radius * u * 0.8,
          b.y + Math.sin(i * 1.05) * b.radius * u * 0.8,
          0,
        );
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
export function previewHero(ctx: Pen, path: number) {
  const set = ["sweep.empty", "mirror.ready", "carrier.idle"][path] ?? "plain";
  sprite(ctx, "sprites", set + ".east.idle", 0, 16);
}
