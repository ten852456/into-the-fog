import { trades } from "./trades.ts";
import { actors, ground, previewHero, strikes } from "./art.ts";
import { prefs } from "./settings.ts";
import { asset, cards, sheets } from "./atlas.ts";
import { C } from "./config.ts";
import { T } from "./words.ts";
import { ic } from "./lines.ts";
import { sign } from "./signs.ts";
import {
  ENGINE,
  Run,
  boss,
  dist,
  mapPoint,
  type Point,
  type Skill,
  profile,
} from "./rules.ts";
// Stats and HUD marks are vector outlines. Skills, runes and objects use icons.png.
const marks = [
  "M4 21L20 5L28 4L27 12L11 27ZM6 15L17 26M10 22L4 29",
  "M18 3H28L16 14H25L7 30L13 18H5Z",
  "M4 8L16 3L28 8L26 20L16 29L6 20ZM16 7V24M9 12H23",
  "M16 28L4 15C0 4 12 2 16 10C20 2 32 4 28 15Z",
  "M16 3A13 13 0 1 0 16.1 3ZM16 7V17L23 20",
  "M4 16L12 7L23 9L28 16L17 27ZM4 16H28L12 7L17 27L23 9",
  "M16 4A12 12 0 1 0 16.1 4ZM16 9A7 7 0 1 0 16.1 9Z",
  "M17 2L11 12L18 15L9 30M18 15L27 21M11 12L4 10",
];
const pixels = [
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
  "split",
  "bounce",
  "wide",
  "burn",
  "repeat",
  "pull",
];
function pixel(sheet: string, clip: string, scale: number, style = "ico") {
  const s = sheets[sheet],
    n = s.clips[clip].frames[0],
    [w, h] = s.cell;
  return `<i aria-hidden="true" class="${style}" style="width:${w * scale}px;height:${h * scale}px;background:url(${s.url ?? asset(sheet + ".png")}) ${-(n % s.columns) * w * scale}px ${-Math.floor(n / s.columns) * h * scale}px/${s.image.width * scale}px ${s.image.height * scale}px"></i>`;
}
// Whole multiples of 24 px only, so the pixel icons stay sharp.
// Skills of later trades, whose numbers start where the runes already are.
const later: Record<number, string> = {
  12: "toll",
  13: "drop",
  14: "note",
  15: "tick",
  16: "minute",
  17: "rewind",
  18: "thrust",
  19: "moths",
  20: "oil",
  21: "snare",
  22: "gather",
  23: "thimble",
  24: "spade",
  25: "tape",
  26: "earth",
};
export const runeIcon = (i: number, size = 24) => icon(12 + i, size);
export const skillArt = (id: number, size = 24) =>
  later[id]
    ? pixel("icons", later[id], Math.max(1, Math.round(size / 24)))
    : icon(id, size);
export function icon(id: number, size = 24) {
  if (id < 18)
    return pixel("icons", pixels[id], Math.max(1, Math.round(size / 24)));
  return `<svg aria-hidden="true" class="ico" width="${size}" height="${size}" viewBox="0 0 32 32"><path d="${marks[id - 18]}" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.25"/></svg>`;
}
// A bound engine from engines.png, 48 px each.
// One coal for the object, by its number in config.
const coals = ["soot", "quick", "brass", "warm", "wide", "valve"];
export const cinderArt = (k: number, scale = 1) =>
  pixel("cinders", coals[k], scale);
export const engineArt = (k: number, scale = 1) =>
  pixel("engines", Object.keys(sheets.engines.clips)[k], scale);
// A skill or an engine at the size of the skill bar.
export const skillIcon = (id: number) =>
  id < ENGINE ? skillArt(id, 48) : engineArt(id - ENGINE);
export const tool = (path: number, scale = 1) =>
  pixel("icons", trades[path].tool, scale);
const art = (path: number, part: string, w: number, h: number) =>
  `<img class="art" src="${asset(`portrait-${cards[path]}-${part}.png`)}" width="${w}" height="${h}" alt="" decoding="sync">`;
// Full figure for the trade, pause and end screens, always at its own size.
export const bust = (path: number, mood: "calm" | "hurt" = "calm") =>
  art(path, mood, 200, 260);
export const face = (path: number, mood: "calm" | "hurt" = "calm") =>
  art(path, mood + "-face", 96, 96);
export function chart(r: Run, size: number) {
  const p = (v: { x?: number; y: number }) =>
    mapPoint({ x: v.x ?? 0, y: v.y }, size);
  const density = new Map<number, number>(),
    grid = C.map.grid,
    u = size / grid;
  let ink = "";
  for (const m of r.mobs) {
    const { x, y } = p(m);
    if (boss(m.id))
      ink += `<path transform="translate(${Math.max(6, Math.min(size - 6, x))} ${Math.max(6, Math.min(size - 6, y))})" d="M-7 -5L-3 0L0 -6L3 0L7 -5L6 5H-6Z" fill="#ff6876" stroke="#fff"/>`;
    else {
      const k = Math.floor(x / u) + grid * Math.floor(y / u);
      if (x >= 0 && x < size && y >= 0 && y < size)
        density.set(k, (density.get(k) || 0) + 1);
    }
  }
  const zones = [...density]
    .map(
      ([k, n]) =>
        `<rect x="${(k % grid) * u}" y="${Math.floor(k / grid) * u}" width="${u}" height="${u}" fill="#e99163" opacity="${Math.min(0.86, 0.18 + n * 0.1)}"/>`,
    )
    .join("");
  const story = r.stage,
    marks =
      r.lamps
        .map((l) => {
          const { x, y } = p(l),
            lit = r.t < l.lit;
          return `<circle cx="${x}" cy="${y}" r="${size > 150 ? 7 : 3.5}" fill="${lit ? "#ffce78" : r.t >= l.rest ? "#1c3643" : "#0a1a23"}" stroke="${r.t >= l.rest || lit ? "#ffce78" : "#667784"}" stroke-width="1.5"/>`;
        })
        .join("") +
      (r.oil
        ? `<circle cx="${p(r.oil).x}" cy="${p(r.oil).y}" r="4" fill="#fff1ba" stroke="#10171b"/>`
        : "") +
      (r.closing
        ? [
            [r.safe!, "#ff5836", ""],
            [r.closing.to, "#fff1ba", "3 3"],
          ]
            .map(([q, k, dash]) => {
              const o = q as Point & { r: number },
                { x, y } = p(o);
              return `<circle cx="${x}" cy="${y}" r="${(o.r / C.arena / 2) * size}" fill="none" stroke="${k}" stroke-width="2" stroke-dasharray="${dash}"/>`;
            })
            .join("")
        : "") +
      (r.tram
        ? `<path d="M0 ${p(r.tram).y}h${size}" stroke="#ff7952" stroke-width="5"/>`
        : "") +
      r.loot
        .map((l) => {
          const { x, y } = p(l);
          return `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#8fe0b4" stroke="#10171b"/>`;
        })
        .join("");
  const places = (story ? [] : C.map.stops)
    .map((s, i) => {
      const { x, y } = p(s);
      return `<g transform="translate(${x} ${y}) scale(${size > 150 ? 1.7 : 1})">${i === r.event ? '<path d="M0 -12L12 0L0 12L-12 0Z" fill="#61441c" stroke="#ffcf54" stroke-width="2"/>' : ""}<path fill="#e6c28c" stroke="#261f21" d="${["M-4 5V-2L0 -7L4 -2V5Z", "M-6 5V-3L-1 0V-6H4V5Z", "M-6 -4H6V5H-6ZM-6 -4L0 1L6 -4"][i]}"/>${size > 150 ? `<text x="0" y="16" font-size="10" font-weight="bold" fill="#fff3bf" text-anchor="middle">${i + 1}</text>` : ""}</g>`;
    })
    .join("");
  const d = p(C.risk);
  const bargain = `<path transform="translate(${d.x} ${d.y})" d="M0 -8L8 0L0 8L-8 0Z" fill="${r.risky ? "#c298cc" : "#332b49"}" stroke="${r.risky ? "#fff0bf" : "#667784"}" stroke-width="1.5"/>`;
  const { x, y } = p(r.p);
  return `<svg width="${size}" height="${size}" viewBox="-6 -6 ${size + 12} ${size + 12}" aria-hidden="true"><rect width="${size}" height="${size}" fill="#0a1a23" stroke="#c99654" stroke-width="2"/>${[0.31, 0.55, 0.79].map((n) => `<path d="M0 ${size * n}h${size}" stroke="#354044" stroke-width="2" stroke-dasharray="5 3"/>`).join("")}${zones}${places}${story || r.settled ? "" : bargain}${marks}${ink}<path transform="translate(${x} ${y})" fill="#89fff1" stroke="#10171b" d="M0 -7L6 5L0 3L-6 5Z"/></svg>`;
}
export function pointers(r: Run) {
  const cols = [
    ...r.mobs
      .filter((m) => boss(m.id))
      .map((m) => ({ ...m, name: T.signs.boss, art: sign("danger.boss") })),
  ];
  const e = C.map.stops[r.event];
  const items: (Point & { name: string; art: string })[] = [
    ...cols,
    ...r.mobs
      .filter((m) => m.elite)
      .map((m) => ({
        ...m,
        name: r.can("rune") ? T.signs.ember : T.signs.gear,
        art: ic("giant"),
      })),
    ...r.loot.map((l) => ({
      ...l,
      name: l.item ? T.signs.drop : T.signs.memory,
      art: l.item ? ic("bag") : thing("memory"),
    })),
    ...(r.oil ? [{ ...r.oil, name: T.signs.oil, art: ic("oil") }] : []),
    ...(e ? [{ ...e, name: T.signs.gift, art: ic("gift") }] : []),
    ...(r.risky ? [{ ...C.risk, name: T.risk, art: ic("spark") }] : []),
  ];
  return items
    .map((m, i) => {
      const x = m.x - r.p.x,
        y = m.y - r.p.y;
      if (Math.abs(x) < innerWidth / 2 && Math.abs(y) < innerHeight / 2)
        return "";
      const k = Math.min(
        (innerWidth / 2 - 64) / Math.abs(x),
        (innerHeight / 2 -
          (innerHeight < 540 ? (y > 0 ? 125 : 75) : y > 0 ? 240 : 195)) /
          Math.abs(y),
      );
      const left = innerWidth / 2 + x * k,
        // Never over the object in the lower left corner.
        low = left < 150 ? innerHeight - 236 : innerHeight,
        top = Math.min(low, innerHeight / 2 + y * k + i * 42);
      return `<span class="arrow" style="left:${left}px;top:${top}px"><span style="transform:rotate(${Math.atan2(y, x)}rad)">➤</span>${m.art}<span>${Math.ceil(dist(r.p, m) / C.map.units)}</span><span class="sr">${m.name}</span></span>`;
    })
    .join("");
}
// One cast at a moment between 0 and 1, by the rules of the game itself.
function moment(
  path: number,
  s: Skill,
  runes: number[],
  points: number[][],
  phase: number,
  quiet: boolean,
) {
  const run = new Run(path);
  run.mobs = points.map(([x, y], i) => ({
    x,
    y,
    id: [0, 1, 2, 0][i % 4],
    hp: 900,
    flash: 0,
  }));
  run.nextSteam = 999;
  run.cast({ ...s, r: runes, walked: C.rune.walk });
  const time = phase * 1.4;
  // Repeats happen at their own moments, in order.
  for (;;) {
    const i = run.pending.findIndex((h) => h.at < time);
    if (i < 0) break;
    const [h] = run.pending.splice(i, 1);
    run.t = h.at;
    h.fn();
  }
  const progress = quiet ? 1 : Math.min(1, phase * 3);
  run.mobs.forEach((m, i) => {
    m.x = points[i][0] + (m.x - points[i][0]) * progress;
    m.y = points[i][1] + (m.y - points[i][1]) * progress;
    m.flash = 0;
  });
  run.t = time;
  for (const h of run.hits)
    h.time = time - Math.min(0.17, (time - h.time) * 0.46);
  return run;
}
const still = () =>
  !!prefs.quiet || matchMedia("(prefers-reduced-motion:reduce)").matches;
// A trade at work: the figure walks in, then uses its first skill, and again.
export function act(canvas: HTMLCanvasElement, path: number, s: Skill) {
  const ctx = canvas.getContext("2d")!,
    w = canvas.width / 2,
    h = canvas.height / 2,
    f = profile(s),
    far = f.range > 0,
    // Most of a close skill's circle fits, and the figure stays readable.
    zoom = far ? 1.3 : Math.max(0.95, Math.min(1.3, h / 2 / (f.radius + 14))),
    // Far skills start at the left edge, close ones from the middle.
    from = far ? w * 0.2 : w * 0.5,
    span = far
      ? Math.min(f.range, (w * 0.72) / zoom)
      : Math.min(f.radius * 0.72, (w * 0.4) / zoom),
    points = far
      ? [
          [0.62, 0],
          [0.78, -0.2],
          [0.86, 0.18],
          [1, -0.05],
          [1.02, 0.3],
        ].map(([x, y]) => [x * span, y * span])
      : Array.from({ length: 7 }, (_, i) => {
          const a = (i * Math.PI * 2) / 7 + 0.3;
          return [Math.cos(a) * span, Math.sin(a) * span * 0.72];
        }),
    quiet = still(),
    start = performance.now(),
    mine = (canvas.dataset.shows = String(start));
  const paint = () => {
    // Another card was lifted, or the screen closed.
    if (!canvas.isConnected || canvas.dataset.shows !== mine) return;
    const at = quiet ? 0.8 : ((performance.now() - start) % 2400) / 2400,
      walk = Math.min(1, at / 0.3),
      phase = Math.max(0, (at - 0.3) / 0.7);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(Math.round(from), Math.round(h / 2));
    ctx.scale(zoom, zoom);
    const run =
      walk < 1
        ? new Run(path)
        : moment(path, s, [], points, Math.max(0.001, phase), quiet);
    if (walk < 1)
      run.mobs = points.map(([x, y], i) => ({
        x: x * (1.35 - 0.35 * walk),
        y: y * (1.35 - 0.35 * walk),
        id: [0, 1, 2, 0][i % 4],
        hp: 900,
        flash: 0,
      }));
    ground(ctx, run);
    if (walk === 1) strikes(ctx, run);
    ctx.save();
    ctx.translate(-46 * (1 - walk), 0);
    previewHero(ctx, path, walk < 1 ? at * 2.4 : -1);
    ctx.restore();
    actors(ctx, run);
    if (!quiet) requestAnimationFrame(paint);
  };
  paint();
}
// Run the same casts and draw the same sprites as the field. Slow down each impact.
export function demo(
  canvas: HTMLCanvasElement,
  path: number,
  s: Skill,
  // Below 0 shows the skill alone, across the whole strip.
  rune: number,
  // Only the side with the rune, on a canvas half as wide.
  half = false,
) {
  const ctx = canvas.getContext("2d")!;
  // Twice the shown size, so the pixel art survives being scaled down.
  ctx.scale(2, 2);
  if (half) ctx.translate(-160, 0);
  const f = profile(s),
    reach = f.range ? Math.min(134, f.range * 0.78) : f.radius * 0.7;
  const alone = rune < 0,
    wide = alone ? 305 : 159;
  const points = alone
    ? // Spread along the whole strip, so width and reach can be compared.
      [
        [70, -30],
        [105, 28],
        [150, -8],
        [195, 34],
        [225, -34],
        [280, 6],
        [330, -26],
        [360, 30],
      ]
    : !rune
      ? [
          [reach, 0],
          [reach * 0.36, -47],
          [reach * 0.36, 47],
          [reach + 40, 12],
        ]
      : [
          [reach, 0],
          [reach + 14, -30],
          [reach + 30, 31],
          [reach + 60, 0],
        ];
  const quiet = still();
  const start = performance.now();
  const paint = () => {
    if (!canvas.isConnected) return;
    const phase = quiet ? 0.72 : ((performance.now() - start) % 1750) / 1750;
    ctx.clearRect(0, 0, 320, 72);
    for (let side = half ? 1 : 0; side < (alone ? 1 : 2); side++) {
      const run = moment(path, s, side ? [rune] : [], points, phase, quiet);
      ctx.save();
      ctx.translate(15 + 160 * side, 36);
      ctx.beginPath();
      ctx.rect(-15, -36, wide, 72);
      ctx.clip();
      const scale = alone ? 0.72 : Math.min(0.62, (wide - 28) / (reach + 73));
      ctx.scale(scale, scale);
      ground(ctx, run);
      strikes(ctx, run);
      previewHero(ctx, path);
      actors(ctx, run);
      ctx.restore();
      // Static cues preserve the distinction during a pause or with motion disabled.
      if (side) {
        ctx.save();
        ctx.translate(160, 0);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffe499";
        ctx.fillStyle = "#ffe499";
        const x = f.range ? 15 + reach * scale : 25,
          y = 36;
        const ray = (a: number, b: number, c: number, d: number) => {
          ctx.beginPath();
          ctx.moveTo(a, b);
          ctx.lineTo(c, d);
          ctx.stroke();
          ctx.save();
          ctx.translate(c, d);
          ctx.rotate(Math.atan2(d - b, c - a));
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-7, -4);
          ctx.lineTo(-7, 4);
          ctx.fill();
          ctx.restore();
        };
        if (rune === 0) {
          ray(19, 36, x - 6, 36);
          ray(19, 36, 15 + reach * 0.36 * scale, 14);
          ray(19, 36, 15 + reach * 0.36 * scale, 58);
        }
        if (rune === 1) {
          ray(19, 36, x - 6, 36);
          ray(x, 32, x + 10, 15);
        }
        if (rune === 2) {
          ctx.beginPath();
          ctx.ellipse(
            f.range ? x : 21,
            y,
            Math.min(57, f.radius * (1 + C.rune.wide) * scale),
            31,
            0,
            0,
            7,
          );
          ctx.stroke();
        }
        if (rune === 3)
          for (let j = -2; j <= 2; j++) {
            ctx.fillStyle = "#86eee0";
            ctx.beginPath();
            ctx.moveTo(x + j * 10 - 5, 51);
            ctx.lineTo(x + j * 10 + 1, 34 + Math.sin(phase * 21 + j) * 6);
            ctx.lineTo(x + j * 10 + 5, 51);
            ctx.fill();
          }
        if (rune === 4) {
          ctx.font = "bold 17px Tahoma";
          ctx.fillText("×2", 122, 20);
          ray(24, 29, x - 8, 29);
          ray(24, 43, x - 8, 43);
        }
        if (rune === 5) {
          const center = f.range ? x : 24;
          ray(center + 55, 11, center + 12, 27);
          ray(center + 55, 61, center + 12, 45);
        }
        ctx.restore();
      }
    }
    if (!quiet) requestAnimationFrame(paint);
  };
  paint();
}

// Pieces, coins and scrap from gear.png, and memory cards.
export const thing = (clip: string, scale = 1) => pixel("gear", clip, scale);
export const memoryArt = (clip: string, scale = 1) =>
  sheets.memories ? pixel("memories", clip, scale, "ico memory") : "";
// One still figure of an enemy, cropped close.
export function figure(clip: string, scale = 1) {
  const s = sheets.monsters,
    n = s.clips[clip + ".move"].frames[0],
    w = 48,
    x = (n % s.columns) * 80 + 16,
    y = Math.floor(n / s.columns) * 80 + 16;
  return `<i aria-hidden="true" class="ico" style="width:${w * scale}px;height:${w * scale}px;background:url(${asset("monsters.png")}) ${-x * scale}px ${-y * scale}px/${s.image.width * scale}px ${s.image.height * scale}px"></i>`;
}
