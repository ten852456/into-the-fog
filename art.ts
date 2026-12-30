import { prefs } from "./settings.ts";
import { C } from "./config.ts";
import { Run, worth, type Face, type Point } from "./rules.ts";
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
    const f = r.charge / C.furnace.need;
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
// Everything the main trade's object is doing on the ground and in the air.
function relic(r: Run) {
  const t = r.t,
    { x, y } = r.p;
  if (r.path === 0 && r.fullAt) {
    const u = Math.min(1, (t - r.fullAt) / C.furnace.hold);
    ring(x, y, C.furnace.radius, "#eca55788", 2);
    ring(x, y, C.furnace.radius * u, "#ffce78", 4);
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
      size = C.enemies[m.id][4] + 13;
    ring(m.x, m.y, size, "#0b111c", 7);
    ring(m.x, m.y, size, "#df4631", 4);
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
    const kind = ["furnace", "mirror", "stamp"][b.kind];
    if (b.kind === 0) {
      ring(b.x, b.y, b.radius * u, "#ffce78", 6 * (1 - u) + 2);
      for (let i = 0; i < 14; i++) {
        const a = i * 0.449,
          d = b.radius * u * (i % 2 ? 0.92 : 0.6);
        sprite(
          g,
          "effects",
          i % 3 ? "soot" : "ember",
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
  sparks(r, seen);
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
    const size = C.enemies[m.id][4],
      name = bodies[m.id],
      aiming = m.dash && t < m.dash.at,
      boiling = m.id >= 3 && r.warning && r.warning.at > t;
    // Newcomers step out of the fog instead of popping in.
    g.globalAlpha = Math.min(1, 0.15 + (t - (m.born ?? -9)) * 2);
    box(m.x - size, m.y + size, size * 2, 5, "#0b111c88");
    const shake = aiming && !prefs.quiet ? Math.round(Math.sin(t * 60) * 2) : 0;
    const flash = m.flash > t;
    sprite(
      g,
      "monsters",
      name + (boiling ? ".warning" : flash ? ".hit" : ".move"),
      m.x + shake,
      m.y,
      flash && !boiling ? C.flash - (m.flash - t) : t + (m.born ?? 0),
    );
    if ((m.slow ?? 0) > t) {
      orb(m.x, m.y + size, size * 0.8, "#241b23bb");
      sprite(g, "effects", "soot", m.x, m.y + size - 4, (t * 0.5) % 0.34);
    }
    if ((m.mark ?? 0) > t) sprite(g, "icons", "seal", m.x, m.y - size - 16);
    g.globalAlpha = 1;
  }
  for (const b of r.hits) {
    const age = t - b.time,
      u = Math.min(1, age / C.hitDuration),
      fire = b.color === "#ff6633",
      clip = fire ? "ember" : clips[b.skill];
    g.globalAlpha = Math.max(0, 1 - u * 0.75);
    if (b.line) {
      g.strokeStyle = "#c4794266";
      g.lineWidth = Math.min(16, b.radius * 0.5);
      g.beginPath();
      g.moveTo(b.from.x, b.from.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    orb(b.x, b.y, b.radius, (fire ? "#df4631" : b.color) + "1c");
    ring(
      b.x,
      b.y,
      b.radius * (b.skill === 1 ? u : 1),
      fire ? "#eca557" : b.color,
      2,
    );
    const turn = Math.atan2(b.y - b.from.y, b.x - b.from.x),
      fly = (x: number, y: number, angle: number) => {
        g.save();
        g.translate(Math.round(x), Math.round(y));
        g.rotate(angle);
        if (Math.abs(angle) > Math.PI / 2) g.scale(1, -1);
        sprite(g, "effects", clip, 0, 0, age);
        g.restore();
      };
    if (fire || b.skill === 2 || b.skill === 4) {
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
export function previewHero(ctx: Pen) {
  sprite(ctx, "sprites", "plain.east.idle", 0, 16);
}
