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
  for (const l of r.loot)
    if (dist(l, r.p) < 420) list.push({ x: l.x, y: l.y, end: r.t + 99 });
  if (r.hp < r.full * 0.6)
    for (const l of r.lamps)
      if (r.t >= l.rest && dist(l, r.p) < 420)
        list.push({ x: l.x, y: l.y, end: r.t + 99 });
  if (r.oil) list.push({ x: r.oil.x, y: r.oil.y, end: r.t + 99 });
  if (r.risky && r.hp > r.full * 0.6)
    list.push({ ...C.risk, end: C.risk.start + C.map.duration });
  return list.find(
    (s) =>
      dist(s, r.p) / speed < s.end - r.t - C.map.hold && dist(s, r.p) < 1100,
  );
}
// Answers every screen through the same rules the game uses. A person who reads
// the cards: builds first, two stats on the way, health when hurt.
export function answer(r, branch = 0, onGear = () => {}, careless = 0) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; r.decision && i < 40; i++) {
    const kind = r.decision;
    r.asked = { ...r.asked, [kind]: (r.asked?.[kind] ?? 0) + 1 };
    if (kind === "gear") onGear(r.finds.shift());
    if (kind === "branch") r.choosePath(branch);
    if (kind === "risk") r.answer(r.hp > C.risk.pain + 40);
    if (kind === "stoke") r.stoke(pick(r.cinderCards));
    if (kind === "bind")
      if (Math.random() < 0.95) r.bind(pick(r.bindable));
      else r.leave();
    if (kind === "level") {
      const cards = r.cards(),
        by = (k) => cards.find((c) => c.kind === k);
      if (Math.random() < careless) {
        r.take(pick(cards));
        continue;
      }
      const low = r.hp < r.full * 0.55;
      r.take(
        (r.stats.reduce((a, b) => a + b) < 2 && r.choice > 1 && by("stat")) ||
          by("new") ||
          // Half of the players have found out which skills belong together and
          // raise those first. Nothing on screen says so.
          cards.find(
            (c) =>
              c.kind === "up" &&
              (r.knows ??= Math.random() < 0.5) &&
              r.couples.some((v) => v.parts.includes(c.id)),
          ) ||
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
export function dodge(
  r,
  { reaction = 0.35, plan = 0.24, slip = 0.12, sight = 230, room = 42 } = {},
) {
  const m = memory.get(r) ?? { at: 0, x: 0, y: 1 };
  memory.set(r, m);
  if (r.t < m.at) return m;
  m.at = r.t + plan;
  if (Math.random() < slip) return m;
  const t = r.t,
    noticed = (at, warning) => t >= at - warning + reaction;
  const speed = C.speed * (1 + C.speedStep * r.stats[1]);
  // Less light, less seen.
  if (r.flaw("light")) sight = Math.min(sight, r.flaw("light"));
  const mobs = r.mobs.filter((v) => dist(v, r.p) < sight);
  const lanes = mobs
    .filter((v) => v.dash && noticed(v.dash.at, C.dash.windup))
    .map((v) => ({ ...v.dash, wide: bulk(v) + 23 }));
  const far = r.mobs.find((v) => v.id === 8 && v.dash);
  if (far && !mobs.includes(far) && noticed(far.dash.at, C.rail.windup))
    lanes.push({ ...far.dash, wide: bulk(far) + 23 });
  if (r.tram && noticed(r.tram.at, C.rules.trams.warning))
    lanes.push({
      from: { x: -C.arena, y: r.tram.y },
      to: { x: C.arena, y: r.tram.y },
      at: r.tram.at,
      end: r.tram.end,
      wide: C.rules.trams.wide + 20,
    });
  const rings = [
    ...r.pools
      .filter((q) => noticed(q.at, C.pool.windup))
      .filter((q) => dist(q, r.p) < 260)
      .map((q) => ({ ...q, radius: q.hot ? C.press.radius : C.pool.radius })),
    ...r.vents
      .filter((q) => noticed(q.at, C.rules.vents.warning))
      .map((q) => ({ ...q, until: q.at + 0.1, radius: C.rules.vents.radius })),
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
    // The street fills up around someone who stays, so people move along.
    if (r.stage && r.loiter > 0.25) {
      const hx = r.p.x - r.haunt.x,
        hy = r.p.y - r.haunt.y,
        size = Math.hypot(hx, hy) || 1;
      score += ((x * hx + y * hy) / size) * 2.4 * r.loiter;
    }
    for (const s of steps) {
      const p = { x: r.p.x + x * speed * s, y: r.p.y + y * speed * s };
      const edge = C.arena - Math.max(Math.abs(p.x), Math.abs(p.y));
      if (edge < 80) score -= (80 - edge) / 25;
      // Stay in the ring, and head for the next one as soon as it is shown.
      const now = r.safe,
        ring = r.closing?.to;
      if (now && dist(p, now) > now.r - 25) score -= 6;
      if (ring && dist(p, ring) > ring.r - 25)
        score -= t > r.closing.at - 4 ? 3 : 1;
      for (const v of mobs) {
        if (v.dash) continue;
        // Where it is going, as anyone sees who watches a crowd for a moment.
        const u = Math.min(s, 0.8),
          d =
            v.vx === undefined
              ? dist(v, p)
              : Math.hypot(v.x + v.vx * u - p.x, v.y + v.vy * u - p.y),
          gap =
            v.vx === undefined
              ? d - Math.min(d, C.enemies[v.id][1] * s) * 0.6 - bulk(v)
              : d - bulk(v);
        if (gap < room)
          score -= ((room - gap) / room) ** 2 * (gap < 12 ? 7 : 3);
      }
      for (const lane of lanes)
        if (t + s < lane.end + 0.1 && toLane(p, lane) < lane.wide)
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
