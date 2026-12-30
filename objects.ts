// What each trade's object does, in the order of trades.ts. A new trade adds one
// entry and touches nobody else's.
import { C } from "./config.ts";
import {
  BELL,
  dist,
  FIRE,
  MARK,
  NONE,
  SHARD,
  SOOT,
  type Mob,
  type Point,
  type Run,
} from "./rules.ts";
type Thing = {
  step: (r: Run, dt: number) => void;
  // An enemy fell.
  died?: (r: Run, m: Mob) => void;
  // True when the object took the blow instead of the walker.
  block?: (r: Run, from: Point) => boolean;
};
const furnaceStep = (r: Run) => {
  const { furnace, branch, woken } = C;
  if (r.charge >= r.furnaceNeed) {
    r.fullAt ||= r.t;
    if (r.t >= r.fullAt + furnace.hold) {
      r.charge = r.fullAt = 0;
      r.temper();
      const ember = r.is(0, 0),
        sooty = r.is(0, 1),
        touch = ember ? FIRE : SOOT,
        radius =
          (ember
            ? branch.ember.radius
            : sooty
              ? branch.sooty.radius
              : furnace.radius) * (r.own(1) ? 0.85 : 1),
        damage = furnace.damage * (ember ? branch.ember.damage : 1);
      r.release(r.p, r.p, radius, damage, touch);
      if (r.woken)
        r.pending.push({
          at: r.t + woken.furnace.delay,
          fn: () => {
            r.release(
              r.p,
              r.p,
              radius * woken.furnace.wider,
              damage * woken.furnace.share,
              touch,
            );
            if (sooty) r.gatherCloud(r.p, branch.sooty.cloud);
          },
        });
      else if (sooty) r.gatherCloud(r.p, branch.sooty.cloud);
    }
  }
};
const mirrorStep = (r: Run) => {
  const { mirror, branch, woken } = C;
  if (!r.echo && r.t >= r.swingAt) {
    const foe = r.nearest(r.p, mirror.near);
    if (foe) {
      r.swingAt = r.t + (mirror.swing * (r.rushing ? 0.5 : 1)) / r.tempo;
      r.echo = {
        ...r.p,
        at: r.t + mirror.lag,
        face: r.face,
        foe,
        strong: false,
      };
    }
  }
  if (r.echo && r.t >= r.echo.at) {
    const e = r.echo,
      alive = r.mobs.includes(e.foe as Mob) && (e.foe as Mob).hp > 0,
      aim =
        alive && dist(e, e.foe) <= mirror.radius
          ? e.foe
          : (r.nearest(e, mirror.radius) ?? e.foe),
      angle = Math.atan2(aim.y - e.y, aim.x - e.x),
      damage =
        mirror.damage *
        (r.own(3) ? 0.85 : 1) *
        (1 + (r.level - 1) * mirror.level) *
        (e.strong ? (r.is(1, 0) ? branch.guard.block : mirror.block) : 1);
    let value = 0;
    r.temper();
    if (e.strong && r.is(1, 0))
      value = r.release(e, e, mirror.radius, damage, SHARD);
    else {
      value = r.release(e, e, mirror.radius, damage, SHARD, angle);
      // Awake, a second reflection covers your back.
      if (r.woken)
        value += r.release(
          e,
          e,
          mirror.radius,
          damage * woken.mirror.share,
          SHARD,
          angle + Math.PI,
        );
    }
    if (r.is(1, 1))
      for (const m of r
        .around(e, branch.shards.reach)
        .sort((a, b) => dist(b, e) - dist(a, e))
        .slice(0, branch.shards.count)) {
        value += r.touchRelic(m, damage * branch.shards.share, SHARD);
        r.hits.push({
          x: m.x,
          y: m.y,
          from: { x: e.x, y: e.y },
          line: false,
          time: r.t,
          color: C.skills[7][4],
          radius: 26,
          skill: 7,
          rune: -1,
        });
      }
    if (value)
      r.callout = {
        x: e.x,
        y: e.y,
        value: Math.round(value),
        at: r.t,
        strong: e.strong,
      };
    r.echo = undefined;
  }
};
const stampStep = (r: Run) => {
  const { stamp, branch, woken } = C;

  if (
    r.marked &&
    (!r.mobs.includes(r.marked) || dist(r.marked, r.p) > stamp.near * 1.5)
  )
    r.marked = undefined;
  if (!r.marked && r.t >= r.moveAt)
    for (const m of r.mobs)
      if (m.hp > (r.marked?.hp ?? 0) && dist(m, r.p) <= stamp.near)
        r.marked = m;
  if (r.marked && r.t >= r.stampAt) {
    const m = r.marked,
      damage = stamp.damage * (1 + r.rank * stamp.grow);
    r.stampAt =
      r.t +
      (stamp.every / r.tempo) *
        (r.woken ? woken.stamp.every : 1) *
        (r.rushing ? 0.5 : 1) *
        (r.own(5) ? 1.15 : 1);
    r.pressed = r.t;
    r.presses++;
    r.release(
      m,
      r.p,
      stamp.radius * (r.woken ? woken.stamp.wider : 1) * (r.own(5) ? 1.6 : 1),
      damage,
      MARK,
    );
    if (r.is(2, 0) && r.presses % branch.hunt.each === 0)
      r.rank = Math.min(r.rankCap, r.rank + 1);
    if (r.is(2, 1))
      for (const n of r
        .around(m, branch.chain.reach, m)
        .filter((n) => dist(n, m) > stamp.radius)
        .slice(0, branch.chain.count)) {
        r.touchRelic(n, damage * branch.chain.share, MARK);
        r.hits.push({
          x: n.x,
          y: n.y,
          from: { x: m.x, y: m.y },
          line: false,
          time: r.t,
          color: C.skills[10][4],
          radius: 24,
          skill: 9,
          rune: -1,
        });
      }
  }
};
// Out goes the toll, and its echo comes home to wherever the walker is by then.
const bellStep = (r: Run, dt: number) => {
  const c = C.bell,
    { full, back } = C.branch,
    upright = r.is(3, 0),
    turned = r.is(3, 1);
  if (r.moving)
    r.charge +=
      c.rate *
      dt *
      Math.min(
        c.crowd,
        r.around(r.p, c.near).reduce((n, m) => n + (m.small ? 1 : c.big), 0),
      );
  if (r.charge >= r.bellNeed) {
    r.charge = 0;
    r.temper();
    r.stir();
    r.tolls.push({
      ...r.p,
      at: r.t,
      back: false,
      radius: c.radius * (upright ? full.radius : 1),
      done: new Set(),
    });
  }
  const soft = r.own(7) ? 0.5 : 1;
  for (const w of [...r.tolls]) {
    const u = (r.t - w.at) / c.grow;
    if (u < 0) continue;
    const q = w.back ? r.p : w,
      front = w.radius * Math.min(1, w.back ? 1 - u : u);
    for (const m of r.mobs) {
      if (m.hp <= 0 || w.done.has(m)) continue;
      const d = dist(m, q);
      if (w.back ? d < front || d > w.radius * 1.1 : d > front) continue;
      w.done.add(m);
      r.touchRelic(
        m,
        c.damage * (w.back ? (turned ? back.echo : c.echo) : 1),
        w.back ? SHARD : BELL,
      );
      // Upright pushes out. Reversed draws in first and throws out after.
      const by =
        turned && !w.back
          ? -Math.max(0, d - 90) * back.pull
          : w.back && !turned
            ? 0
            : c.push * (upright ? full.push : turned ? back.push : 1);
      if (by && m.hp > 0) r.shove(m, by * soft, q);
    }
    if (u < 1) continue;
    r.tolls.splice(r.tolls.indexOf(w), 1);
    const n = w.back ? 1 : r.woken ? 2 : 1;
    if (!w.back)
      for (let i = 0; i < n; i++)
        r.tolls.push({
          ...w,
          at: r.t + c.wait + i * 0.55,
          back: true,
          // It turns round beyond those it has just pushed.
          radius: w.radius + c.push * (upright ? full.push : 1) * soft,
          done: new Set(),
        });
  }
};
export const objects: Thing[] = [
  {
    step: furnaceStep,
    died(r, m) {
      if (
        !m.relic &&
        dist(m, r.p) <= C.furnace.near &&
        r.charge < r.furnaceNeed
      )
        r.charge += m.small ? 0.34 : 1;
    },
  },
  {
    step: mirrorStep,
    block(r, m) {
      if (r.t < r.readyAt) return false;
      r.immune = r.t + C.iframes;
      r.readyAt = r.t + r.blockEvery;
      r.meet("relic");
      r.echo = {
        ...r.p,
        at: r.t + C.mirror.lag,
        face: r.face,
        foe: m === r.p ? { ...m } : m,
        strong: true,
      };
      return true;
    },
  },
  {
    step: stampStep,
    died(r, m) {
      if (m !== r.marked) return;
      r.temper();
      r.marked = undefined;
      // The hunter's mark goes off when its target falls.
      if (r.is(2, 0))
        r.release(
          m,
          m,
          C.branch.hunt.radius,
          C.branch.hunt.blast * (1 + r.rank * C.stamp.grow),
          NONE,
        );
      r.rank = Math.min(r.rankCap, r.rank + 1);
      r.moveAt = r.t + C.stamp.move;
    },
  },
  { step: bellStep },
];
