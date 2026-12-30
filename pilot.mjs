// Test drivers only. The game never loads this file.
import { C } from "./config.ts";
import { dist, bulk } from "./rules.ts";
const memory = new WeakMap();
const steps = [0.12, 0.3, 0.5, 0.8, 1.15];
function toLane(p, { from, to }) {
  const x = to.x - from.x,
    y = to.y - from.y;
  const k = ((p.x - from.x) * x + (p.y - from.y) * y) / (x * x + y * y || 1);
  const u = Math.max(0, Math.min(1, k));
  return dist(p, { x: from.x + u * x, y: from.y + u * y });
}
export function circle(r, seed = 1) {
  const a = r.t * (0.54 + seed * 0.085) + seed;
  return { x: Math.sin(a), y: Math.cos(a) };
}
// The map gift or bargain worth walking to right now.
function errand(r, speed) {
  const gift = C.map.stops[r.event],
    list = gift ? [{ ...gift, end: gift.start + C.map.duration }] : [];
  if (r.risky && r.hp > C.hp * 0.6)
    list.push({ ...C.risk, end: C.risk.start + C.map.duration });
  return list.find(
    (s) =>
      dist(s, r.p) / speed < s.end - r.t - C.map.hold && dist(s, r.p) < 1100,
  );
}
// Answers every screen through the same rules the game uses. A person who reads
// the cards: builds first, two stats on the way, health when hurt.
export function answer(r, branch = 0) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; r.decision && i < 40; i++) {
    const kind = r.decision;
    if (kind === "branch") r.choosePath(branch);
    if (kind === "risk") r.answer(r.hp > C.risk.pain + 40);
    if (kind === "rune") {
      const c = pick(r.runeCards());
      if (!c) return;
      r.engrave(c.s, c.i);
    }
    if (kind === "awaken") r.wakeSkill(pick(r.sleepers));
    if (kind === "level") {
      const cards = r.cards(),
        by = (k) => cards.find((c) => c.kind === k);
      const low = r.hp < C.hp * 0.55;
      r.take(
        (r.stats.reduce((a, b) => a + b) < 2 && r.choice > 3 && by("stat")) ||
          by("new") ||
          by("up") ||
          by("stat") ||
          (low && by("heal")) ||
          by("coins"),
      );
    }
  }
}
// Plans about four times a second, notices a warning a third of a second late and
// now and then keeps walking the way it already was. An attentive person, not an ace.
export function dodge(r, { reaction = 0.35, plan = 0.24, slip = 0.12 } = {}) {
  const m = memory.get(r) ?? { at: 0, x: 0, y: 1 };
  memory.set(r, m);
  if (r.t < m.at) return m;
  m.at = r.t + plan;
  if (Math.random() < slip) return m;
  const t = r.t,
    noticed = (at, warning) => t >= at - warning + reaction;
  const speed = C.speed * (1 + C.speedStep * r.stats[1]);
  const mobs = r.mobs.filter((v) => dist(v, r.p) < 230);
  const lanes = mobs
    .filter((v) => v.dash && noticed(v.dash.at, C.dash.windup))
    .map((v) => v.dash);
  const rings = [
    ...r.pools
      .filter((q) => noticed(q.at, C.pool.windup))
      .map((q) => ({ ...q, radius: C.pool.radius })),
    ...[r.steam, r.warning]
      .filter((q) => q && q.at > t && noticed(q.at, C.warning))
      .map((q) => ({ ...q, until: q.at + 0.1, radius: C.blast })),
  ];
  const prize = r.sparks
    .filter((s) => !s.pulling)
    .sort((a, b) => dist(r.p, a) - dist(r.p, b))[0];
  const stop = errand(r, speed);
  let best = -Infinity;
  for (let i = 0; i <= 16; i++) {
    const a = (i * Math.PI) / 8,
      x = i === 16 ? 0 : Math.cos(a),
      y = i === 16 ? 0 : Math.sin(a);
    let score = (x * m.x + y * m.y) * 0.4;
    if (prize)
      score +=
        ((x * (prize.x - r.p.x) + y * (prize.y - r.p.y)) / dist(prize, r.p)) *
        1.6;
    if (stop)
      score +=
        ((x * (stop.x - r.p.x) + y * (stop.y - r.p.y)) /
          Math.max(40, dist(stop, r.p))) *
        2.2;
    for (const s of steps) {
      const p = { x: r.p.x + x * speed * s, y: r.p.y + y * speed * s };
      const edge = C.arena - Math.max(Math.abs(p.x), Math.abs(p.y));
      if (edge < 80) score -= (80 - edge) / 25;
      for (const v of mobs) {
        if (v.dash) continue;
        const d = dist(v, p),
          gap = d - Math.min(d, C.enemies[v.id][2] * s) * 0.6 - bulk(v);
        if (gap < 42) score -= ((42 - gap) / 42) ** 2 * (gap < 12 ? 7 : 3);
      }
      for (const lane of lanes)
        if (t + s < lane.end + 0.1 && toLane(p, lane) < 34)
          score -= t + s > lane.at - 0.1 ? 9 : 2;
      for (const q of rings)
        if (t + s < q.until && dist(p, q) < q.radius + 14)
          score -= t + s > q.at - 0.12 ? 9 : 1.5;
    }
    if (score > best) {
      best = score;
      m.nx = x;
      m.ny = y;
    }
  }
  m.x = m.nx;
  m.y = m.ny;
  return m;
}
