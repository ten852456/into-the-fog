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
// What a thrown pot, a hot trail and a plain puddle really cover, and how long
// each is announced.
const reach = (q) =>
    q.hot ? C.press.radius : q.thrown ? C.camp.throw.radius : C.pool.radius,
  notice = (q) =>
    q.hot ? 0.25 : q.thrown ? C.camp.throw.windup : C.pool.windup;
// Plans about four times a second, notices a warning a third of a second late and
// now and then keeps walking the way it already was. An attentive person, not an ace.
//   ahead   looks this many seconds down each way, with everybody coming along
//   misses  share of warnings not seen at all
//   stops   how often a minute they stand still to look at something, and how long
export function dodge(
  r,
  {
    reaction = 0.35,
    plan = 0.24,
    slip = 0.12,
    sight = 230,
    room = 42,
    ahead = 0,
    misses = 0,
    stops = [0, 0],
  } = {},
) {
  const m = memory.get(r) ?? { at: 0, x: 0, y: 1, blind: new Map() };
  memory.set(r, m);
  if (r.t < m.at) return m;
  m.at = r.t + plan;
  if (stops[0] && Math.random() < (stops[0] * plan) / 60) {
    m.at = r.t + stops[1] * (0.6 + Math.random() * 0.8);
    m.x = m.y = 0;
    return m;
  }
  if (Math.random() < slip) return m;
  // One warning is seen or it is not. It does not get a second roll of the dice.
  const seen = (at) => {
    if (!misses) return true;
    if (!m.blind.has(at)) m.blind.set(at, Math.random() < misses);
    return !m.blind.get(at);
  };
  const t = r.t,
    noticed = (at, warning) => t >= at - warning + reaction && seen(at);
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
  for (const v of r.runs)
    if (noticed(v.at, C.flank.warning))
      lanes.push({ ...v, wide: v.wide / 2 + 6 });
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
      .filter((q) => dist(q, r.p) < 260 && noticed(q.at, notice(q)))
      .map((q) => ({ ...q, radius: reach(q) })),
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
  if (ahead)
    return foresee(r, m, ahead, speed, mobs, lanes, rings, prize, stop, room);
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
// Somebody who sees where a crowd will be, not only where it is: every way is
// walked in the head, then a second turn half way, and the enemies come along.
const ways = Array.from({ length: 16 }, (_, i) => [
  Math.cos((i * Math.PI) / 8),
  Math.sin((i * Math.PI) / 8),
]);
function foresee(r, m, ahead, speed, all, lanes, rings, prize, stop, room) {
  const t = r.t,
    dt = 0.12,
    n = Math.round(ahead / dt),
    foes = all
      .filter((v) => !v.dash && !v.hung && !v.taken)
      .sort((a, b) => dist(a, r.p) - dist(b, r.p))
      .slice(0, 70)
      .map((v) => ({
        x: v.x,
        y: v.y,
        vx: v.vx ?? 0,
        vy: v.vy ?? 0,
        // A pack runs straight on. The rest turn after the walker.
        own: !!v.march,
        pace: v.march
          ? 0
          : Math.max(35, Math.min(140, Math.hypot(v.vx ?? 0, v.vy ?? 0))),
        wide: bulk(v) + C.playerRadius,
        small: v.small,
      })),
    walk = (first, second, half) => {
      let x = r.p.x,
        y = r.p.y,
        cost = 0;
      const xs = foes.map((f) => f.x),
        ys = foes.map((f) => f.y);
      for (let k = 1; k <= n; k++) {
        const w = k <= half ? first : second,
          s = k * dt,
          soon = 1.25 - k / n;
        x += w[0] * speed * dt;
        y += w[1] * speed * dt;
        const edge = C.arena - Math.max(Math.abs(x), Math.abs(y));
        if (edge < 90) cost += (90 - edge) / 60;
        const safe = r.safe,
          next = r.closing?.to,
          p = { x, y };
        if (safe && dist(p, safe) > safe.r - 25) cost += 3;
        if (next && dist(p, next) > next.r - 25)
          cost += t > r.closing.at - 4 ? 1.5 : 0.4;
        for (let i = 0; i < foes.length; i++) {
          const f = foes[i];
          let dx = x - xs[i],
            dy = y - ys[i],
            d = Math.hypot(dx, dy) || 1;
          if (f.own) {
            xs[i] += f.vx * dt;
            ys[i] += f.vy * dt;
          } else {
            xs[i] += (dx / d) * f.pace * dt;
            ys[i] += (dy / d) * f.pace * dt;
          }
          dx = x - xs[i];
          dy = y - ys[i];
          d = Math.hypot(dx, dy) - f.wide;
          if (d < 4) cost += 5 * soon;
          else if (d < room) cost += ((room - d) / room) ** 2 * 0.5 * soon;
        }
        for (const lane of lanes)
          if (t + s < lane.end + 0.1 && toLane(p, lane) < lane.wide)
            cost += t + s > lane.at - 0.1 ? 8 : 0.4;
        for (const q of rings)
          if (t + s < q.until && dist(p, q) < q.radius + 14)
            cost += t + s > q.at - 0.12 ? 8 : 0.3;
      }
      return [cost, x, y];
    },
    want = (w) =>
      (w[0] * m.x + w[1] * m.y) * 0.3 +
      (prize
        ? ((w[0] * (prize.x - r.p.x) + w[1] * (prize.y - r.p.y)) /
            (dist(prize, r.p) || 1)) *
          0.8
        : 0) +
      (stop
        ? ((w[0] * (stop.x - r.p.x) + w[1] * (stop.y - r.p.y)) /
            Math.max(40, dist(stop, r.p))) *
          1.4
        : 0) +
      (r.stage && r.loiter > 0.25
        ? ((w[0] * (r.p.x - r.haunt.x) + w[1] * (r.p.y - r.haunt.y)) /
            (dist(r.p, r.haunt) || 1)) *
          2 *
          r.loiter
        : 0),
    half = Math.round(n / 2),
    list = ways
      .map((w, i) => ({ w, i, cost: walk(w, w, n)[0] - want(w) }))
      .sort((a, b) => a.cost - b.cost);
  // Only when no straight way is clean is a turn thought about.
  let best = list[0];
  if (best.cost > 1.5)
    for (const { w, i } of list.slice(0, 7))
      for (const turn of [-5, -3, 3, 5]) {
        const c = walk(w, ways[(i + turn + 16) % 16], half)[0] - want(w);
        if (c < best.cost) best = { w, i, cost: c };
      }
  m.x = best.w[0];
  m.y = best.w[1];
  return m;
}
// How late each notices a warning, how often they plan, and how often they
// keep walking wrongly. "average" is the driver that wins 77% of the free mode.
export const players = {
  // A new person: late, short-sighted, misses warnings, stops to look, and takes
  // cards by their picture.
  weak: {
    reaction: 0.6,
    plan: 0.42,
    slip: 0.35,
    sight: 130,
    room: 30,
    careless: 0.8,
    misses: 0.4,
    stops: [5, 0.8],
  },
  // Somebody after an evening. Sees most things and looks at what is close.
  average: {
    reaction: 0.35,
    plan: 0.24,
    slip: 0.12,
    careless: 0.15,
    misses: 0.1,
    stops: [1, 0.5],
  },
  // Knows the game: reads the crowd, leaves early, builds on purpose.
  strong: {
    reaction: 0.22,
    plan: 0.15,
    slip: 0.02,
    sight: 330,
    room: 46,
    careless: 0,
    ahead: 1.5,
  },
  // Nobody is this good for three minutes. Shows how much can be avoided at all.
  skilled: {
    reaction: 0.12,
    plan: 0.09,
    slip: 0,
    sight: 380,
    room: 46,
    careless: 0,
    ahead: 1.9,
  },
};
