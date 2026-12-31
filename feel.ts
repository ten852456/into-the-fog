// Turns what the rules report into weight: sound, a push of the picture, debris
// and a small camera nudge. Nothing here changes the fight or slows walking.
import { trades } from "./trades.ts";
import { cfg } from "./feel/config.js";
import { impact } from "./feel/impact.js";
import { audio } from "./feel/sound.js";
import { prefs } from "./settings.ts";
import { C } from "./config.ts";
import { boss, ENGINE, type Mob, type Run } from "./rules.ts";
type Weight = "light" | "medium" | "heavy";
// The lab's numbers with this player's settings on top.
const desk = { ...cfg };
export const sound = audio(desk);
// Other sounds in place of the game's own. Only the compare page does this.
export function swap(instead: Record<string, unknown>) {
  Object.assign(desk, { instead });
  sound.renew();
}
const hit = impact(sound, desk);
export function tune() {
  desk.music = Number(prefs.music) / 100;
  desk.effects = Number(prefs.effects) / 100;
  desk.reduceShake = desk.reduceFlash = !!prefs.quiet;
  sound.update();
}
const beats: Record<string, string> = { ...cfg.trades, ...cfg.later };
const skills = [
  "spark",
  "bell",
  "ash",
  "brush",
  "soot",
  "ember",
  "shard",
  "mirror",
  "afterimage",
  "letter",
  "seal",
  "return",
  // The bell ringer: rings weigh like the bell, a note is lighter.
  "bell",
  "bell",
  "mirror",
  // The clockmaker: light ticks, a heavy end of the minute.
  "seal",
  "ash",
  "afterimage",
  // The lamplighter: a heavy pole, light moths.
  "ember",
  "letter",
  "ember",
  // The weaver: light threads, a heavy thimble.
  "letter",
  "seal",
  "ash",
  // The undertaker: iron and earth, a light tape.
  "brush",
  "letter",
  "soot",
] as const;
// Fire wheel and candles hit hard, paper and light barely make a sound.
const engines: Weight[] = [
  "heavy",
  "medium",
  "medium",
  "light",
  "light",
  "heavy",
  "medium",
  "medium",
  "heavy",
  "heavy",
  "medium",
  "heavy",
  "heavy",
  "medium",
  "medium",
  "heavy",
];
const weigh = (id: number) =>
  id < skills.length
    ? (cfg.skills[skills[id]] as Weight)
    : engines[id - ENGINE];
export const weightOf = (id: number) => cfg.weights[weigh(id)];
const materials = [
  "china",
  "iron",
  "iron",
  "brass",
  "wood",
  "wood",
  "iron",
  "wood",
  "brass",
  "wood",
  "wood",
] as const;
export type Chip = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  at: number;
  life: number;
  color: string;
  size: number;
};
export const stage = {
  chips: [] as Chip[],
  shake: 0,
  shakeAt: -9,
  // How far heavy blows part the fog.
  bend: 0,
  // Last own swing, for the tool in the hero's hand.
  swing: undefined as undefined | { skill: number; angle: number; at: number },
};
let felled = 0,
  rang = 0;
export function reset() {
  felled = rang = 0;
  Object.assign(stage, {
    chips: [],
    shake: 0,
    shakeAt: -9,
    bend: 0,
    swing: undefined,
  });
  streak = 0;
  warned = 0;
}
let streak = 0,
  picked = 0,
  warned = 0;
const chip = (r: Run, m: Mob, n: number, force: number) => {
  const color = cfg.materials[materials[m.id]],
    away = Math.atan2(m.y - r.p.y, m.x - r.p.x);
  for (let i = 0; i < n && stage.chips.length < cfg.particles; i++) {
    const a = away + (Math.random() - 0.5) * 2.2,
      v = (60 + Math.random() * 130) * (0.6 + force * 0.5);
    stage.chips.push({
      x: m.x,
      y: m.y,
      dx: Math.cos(a) * v,
      dy: Math.sin(a) * v - 40,
      at: r.t,
      life: 0.28 + Math.random() * 0.3,
      color,
      size: 2 + Math.floor(Math.random() * 3),
    });
  }
};
// Call after every step of the rules.
export function after(r: Run) {
  const trade = trades[r.path]?.feel ?? "Sweep",
    t = r.t,
    now = t * 1000;
  stage.chips = stage.chips.filter((c) => t - c.at < c.life);
  for (const s of r.swings) {
    if (s.skill >= 3) stage.swing = s;
    hit.wind(trade, weigh(s.skill));
  }
  // One response for each enemy, and only the strongest few are heard.
  const seen = new Map<Mob, { real: number; by: Run["blows"][number]["by"] }>();
  for (const b of r.blows) {
    const old = seen.get(b.m);
    if (!old || b.real > old.real) seen.set(b.m, b);
  }
  const list = [...seen].sort(
    ([a, x], [b, y]) =>
      Number(boss(b.id)) - Number(boss(a.id)) || y.real - x.real,
  );
  let shake = 0;
  for (const [n, [m, b]] of list.entries()) {
    if (n > 13) break;
    const id = typeof b.by === "string" ? -1 : b.by.id,
      dead = m.hp <= 0,
      weight: Weight =
        b.by === "relic"
          ? beats[trade] === "light"
            ? "medium"
            : "heavy"
          : id >= 0
            ? weigh(id)
            : "light",
      big = !!m.elite || boss(m.id);
    // Quiet answer for the small ones, so one swing is one sound.
    if (n < 3 || big) {
      const out = hit.land({
        trade,
        material: materials[m.id],
        weight,
        type:
          dead && big
            ? "kill"
            : boss(m.id)
              ? "boss"
              : b.by === "react"
                ? "reaction"
                : "normal",
        marked: b.by === "relic" && r.path === 2,
        now,
      });
      shake = Math.max(shake, weight === "heavy" || big ? out.shake : 0);
      kick(r, m, out.push, out.pause, weight);
    } else kick(r, m, desk.push * cfg.weights[weight].force * 0.8, 0, weight);
    chip(
      r,
      m,
      dead ? (big ? 16 : 5) : weight === "heavy" ? 3 : 1,
      cfg.weights[weight].force,
    );
  }
  if (shake && t - stage.shakeAt > 0.12) {
    stage.shake = shake;
    stage.shakeAt = t;
    stage.bend = Math.min(26, stage.bend + shake * 6);
  }
  stage.bend *= 0.94;
  // A rush through the crowd: every blow of it lands heavier and rings higher.
  if (r.kills > felled && r.rush > 0.25 && t - rang > 0.075) {
    rang = t;
    sound.play("cut", Math.round(r.rush * 12));
    if (r.rush > 0.6 && t - stage.shakeAt > 0.12) {
      stage.shake = 1 + r.rush * 1.6;
      stage.shakeAt = t;
      stage.bend = Math.min(26, stage.bend + 2);
    }
  }
  felled = r.kills;
  if (r.collected > picked) {
    streak = Math.min(12, streak + 1);
    sound.play("spark", streak);
  } else if (streak && !r.sparks.some((s) => s.pulling)) streak = 0;
  picked = r.collected;
  // A warning speaks once, never as a stream.
  const near = danger(r) < 90;
  if (near && now - warned > cfg.warningGap) {
    warned = now;
    sound.play("warning");
  }
}
function kick(r: Run, m: Mob, push: number, pause: number, weight: Weight) {
  if (prefs.quiet) return;
  const d = Math.hypot(m.x - r.p.x, m.y - r.p.y) || 1,
    // Big things barely move, and nothing slides over the hero.
    k = Math.min(18, push * 0.6) * (boss(m.id) ? 0.15 : m.elite ? 0.3 : 1);
  m.kick = {
    x: ((m.x - r.p.x) / d) * k,
    y: ((m.y - r.p.y) / d) * k,
    at: r.t,
    hold: pause / 1000,
    squash: weight === "heavy" ? 0.24 : weight === "medium" ? 0.15 : 0.08,
  };
}
// Distance from the hero to the edge of the nearest announced danger, 0 inside.
export function danger(r: Run, p: { x: number; y: number } = r.p) {
  const { t } = r;
  let best = Infinity;
  const ring = (q: { x: number; y: number }, radius: number) =>
      (best = Math.min(
        best,
        Math.max(0, Math.hypot(q.x - p.x, q.y - p.y) - radius),
      )),
    lane = (
      a: { x: number; y: number },
      b: { x: number; y: number },
      half: number,
    ) => {
      const x = b.x - a.x,
        y = b.y - a.y,
        u = Math.max(
          0,
          Math.min(
            1,
            ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1),
          ),
        );
      ring({ x: a.x + x * u, y: a.y + y * u }, half);
    };
  for (const q of r.pools)
    ring(
      q,
      q.hot ? C.press.radius : q.thrown ? C.camp.throw.radius : C.pool.radius,
    );
  for (const q of r.vents) ring(q, C.rules.vents.radius);
  for (const q of [r.steam, r.warning]) if (q && q.at > t) ring(q, C.blast);
  for (const m of r.mobs) if (m.dash) lane(m.dash.from, m.dash.to, 26);
  if (r.safe)
    best = Math.min(
      best,
      Math.max(0, r.safe.r - Math.hypot(p.x - r.safe.x, p.y - r.safe.y)),
    );
  if (r.tram)
    lane(
      { x: -C.arena, y: r.tram.y },
      { x: C.arena, y: r.tram.y },
      C.rules.trams.wide,
    );
  return best;
}
// Which music layers play: calm town, pressure, or a boss in the street.
export function mood(r: Run) {
  if (r.glowing) return "glow";
  return r.mobs.some((m) => boss(m.id)) || (r.horde && r.t >= r.horde.at)
    ? "boss"
    : r.hp < r.full * 0.35 || r.t > C.duration * 0.72
      ? "danger"
      : "town";
}
