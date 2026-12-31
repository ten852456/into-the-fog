// What each trade's object does, in the order of trades.ts. A new trade adds one
// entry and touches nobody else's.
import { C } from "./config.ts";
import {
  BELL,
  bulk,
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
  // Damage was done, by a skill, the object or anything else.
  dealt?: (r: Run, m: Mob, real: number, by: unknown) => void;
  // How fast an enemy walks near it, 1 for as always.
  slow?: (r: Run, m: Mob) => number;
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
// The hand runs back to twelve, and everything it kept strikes at once.
const watchStep = (r: Run, dt: number) => {
  const c = C.watch,
    { quick } = C.branch,
    upright = r.is(4, 0);
  r.charge += dt;
  if (r.charge < r.watchEvery) return;
  const reach = c.radius * (upright ? quick.radius : 1);
  // Nobody there: the hand waits at twelve.
  if (!r.nearest(r.p, reach)) return;
  r.charge = r.lent = 0;
  r.temper();
  const strike = (share: number) => {
    const n = Math.max(c.share, r.around(r.p, reach).length);
    r.release(
      r.p,
      r.p,
      reach,
      (c.damage * (upright ? quick.damage : 1) + kept / n / r.keep / r.force) *
        share,
      MARK,
    );
  };
  const kept = r.stored;
  r.stored = 0;
  strike(1);
  if (r.woken) r.pending.push({ at: r.t + 0.45, fn: () => strike(0.5) });
};
// A lamp every few steps, and light that burns and holds between them.
const poleStep = (r: Run, dt: number) => {
  const c = C.poles,
    { closed, burst } = C.branch,
    upright = r.is(5, 0),
    turned = r.is(5, 1),
    out = (q: Point) => {
      // Reversed lamps end in a blast.
      if (turned) r.release(q, q, burst.radius, c.damage * burst.damage, FIRE);
    };
  // Distance fills it, so a walker who stands lights nothing.
  if (r.moving)
    r.charge += Math.hypot(r.velocity.x, r.velocity.y) * dt * r.tempo;
  if (r.charge >= c.step / (r.rushing ? 2 : 1)) {
    r.charge = r.lent = 0;
    r.posts.push({ ...r.p, at: r.t, until: r.t + r.postLast });
    r.temper();
    r.stir();
    if (r.posts.length > r.postMost) out(r.posts.shift()!);
  }
  while (r.posts.length && r.t >= r.posts[0].until) out(r.posts.shift()!);
  r.held.clear();
  if (r.singed.size > 200)
    for (const [m, at] of r.singed) if (at < r.t) r.singed.delete(m);
  const lines = r.lines,
    wide = c.wide * (r.woken ? 1.5 : 1),
    damage =
      c.damage *
      (upright ? closed.damage : 1) *
      (r.woken ? 1.3 : 1) *
      (r.own(11) ? 0.85 : 1);
  if (!lines.length) return;
  for (const m of r.mobs) {
    if (m.hp <= 0) continue;
    for (const [a, b] of lines) {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        u = Math.max(
          0,
          Math.min(
            1,
            ((m.x - a.x) * dx + (m.y - a.y) * dy) / (dx * dx + dy * dy || 1),
          ),
        );
      if (dist(m, { x: a.x + u * dx, y: a.y + u * dy }) > wide + bulk(m))
        continue;
      r.held.add(m);
      if (r.t >= (r.singed.get(m) ?? 0)) {
        r.singed.set(m, r.t + c.every);
        r.touchRelic(m, damage, FIRE);
      }
      break;
    }
  }
};
// Up with the nearest few. The threads let go by themselves: see fell().
const shuttleStep = (r: Run, dt: number) => {
  const c = C.shuttle;
  r.charge += dt;
  if (r.charge < r.liftEvery) return;
  const near = r
    .around(r.p, c.near)
    .filter((m) => !m.hung)
    .sort((a, b) => dist(a, r.p) - dist(b, r.p));
  // Nobody close: the shuttle waits.
  if (!near.length) return;
  r.charge = r.lent = 0;
  let n = 0;
  for (const m of near) {
    if (n >= r.liftMost) break;
    if (r.hoist(m, r.hangTime + Math.random() * 0.15)) n++;
  }
  r.temper();
  r.stir();
};
// The weak go in while it is on the back. Full, it comes down ahead and stands
// open, and nobody is taken from around the walker until it is back.
const coffinStep = (r: Run, dt: number) => {
  const c = C.coffin,
    { shut, open } = C.branch,
    turned = r.is(7, 1),
    fits = (m: Mob) =>
      m.hp > 0 &&
      !m.taken &&
      !m.elite &&
      ![3, 4, 8].includes(m.id) &&
      r.health(m) <= r.coffinTake * ((m.sized ?? 0) > r.t ? C.sized.fits : 1),
    box = r.coffin;
  if (box) {
    const reach = c.draw * (turned ? 1.25 : 1);
    for (const m of r.around(box, reach)) {
      if (fits(m) && dist(m, box) < 78) {
        r.takeIn(m, box);
        continue;
      }
      // Its open lid draws them, though never a giant.
      if (m.elite || [3, 4, 8].includes(m.id)) continue;
      const d = dist(m, box) || 1,
        k = Math.min(1, (c.pull * dt) / d);
      if (d > 30) {
        m.x += (box.x - m.x) * k;
        m.y += (box.y - m.y) * k;
      }
    }
    if (r.t >= box.until) r.coffin = undefined;
    return;
  }
  for (const m of r.around(r.p, c.near * (turned ? open.near : 1)))
    if (r.charge < r.coffinCap && fits(m)) r.takeIn(m);
  const full = r.charge >= r.coffinCap,
    tired = r.charge >= r.coffinCap / 2 && r.t - r.tookAt > c.late;
  if (!full && !tired) return;
  // Down where the walker is going, or where most of them are.
  const v = r.velocity,
    foe = r.nearest(r.p, 260),
    a =
      Math.hypot(v.x, v.y) > 20
        ? Math.atan2(v.y, v.x)
        : foe
          ? Math.atan2(foe.y - r.p.y, foe.x - r.p.x)
          : r.facing,
    q = { x: r.p.x + Math.cos(a) * c.ahead, y: r.p.y + Math.sin(a) * c.ahead },
    load = Math.min(1.2, r.charge / r.coffinCap),
    land = (share: number) =>
      r.release(
        q,
        r.p,
        c.radius * (r.is(7, 0) ? shut.radius : 1),
        c.damage * (0.4 + 0.9 * load) * (r.own(15) ? 0.85 : 1) * share,
        SOOT,
      );
  r.charge = r.lent = 0;
  r.coffin = { ...q, at: r.t, until: r.t + r.coffinStay, load };
  land(1);
  if (r.engine?.k === 14) r.nails(q);
  if (r.woken) r.pending.push({ at: r.t + 0.55, fn: () => land(0.6) });
  r.temper();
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
      // Each death close by draws air through the stove.
      if (dist(m, r.p) <= C.furnace.near) r.hasten(C.brisk.draught);
    },
  },
  {
    step: mirrorStep,
    // The kill is thrown back to the skill that made it.
    died(r, m) {
      const s = r.skills.find((s) => s.id === m.by);
      if (!s) return;
      r.hasten(C.brisk.glint, [s]);
      r.jumped = r.t;
    },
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
      // The round goes on: whoever would have waited longest is next.
      const { each, seconds } = C.brisk.round;
      if (r.beat(each, m) || m === r.marked) {
        const late = r.skills
          .filter((s) => s.id < 100)
          .sort((a, b) => b.next - a.next)[0];
        if (late) r.hasten(seconds, [late]);
        r.jumped = r.t;
      }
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
  {
    step: bellStep,
    // Full swing: everything rings on one stroke.
    died(r, m) {
      const { each, seconds } = C.brisk.swing;
      if (!r.beat(each, m)) return;
      r.swung = !r.swung;
      r.hasten(seconds);
    },
  },
  {
    step: watchStep,
    // Twelve fall, and the hand jumps on, for its own strike as well.
    died(r, m) {
      const { each, seconds } = C.brisk.hand;
      if (!r.beat(each, m)) return;
      r.hasten(seconds);
      r.charge += r.lend(0.1) * r.watchEvery;
    },
    dealt(r, m, real, by) {
      // Its own strike is spent. All else near the walker is partly kept.
      if (by !== "relic" && dist(m, r.p) < C.watch.near + 60)
        r.stored +=
          real *
          (r.is(4, 1) ? C.branch.deep.keep : C.watch.keep) *
          (r.own(9) ? 1.4 : 1);
    },
    slow: (r, m) =>
      dist(m, r.p) < C.watch.near
        ? 1 -
          (r.is(4, 1) ? C.branch.deep.slow : C.watch.slow) *
            (m.elite || m.id === 3 || m.id === 4 || m.id === 8 ? 0.4 : 1)
        : 1,
  },
  {
    step: poleStep,
    // Who falls in the light leaves oil for the next lamp.
    died(r, m) {
      if (!r.held.has(m)) return;
      r.charge += r.lend(C.brisk.oil.lamp) * C.poles.step;
      r.hasten(C.brisk.oil.seconds);
    },
    slow: (r, m) =>
      r.held.has(m)
        ? 1 -
          (r.is(5, 0) ? C.branch.closed.hold : C.poles.hold) *
            (m.elite || m.id === 3 || m.id === 4 || m.id === 8 ? 0.4 : 1)
        : 1,
  },
  {
    step: shuttleStep,
    // While somebody hangs, each death sends the shuttle back sooner.
    died(r, m) {
      if (!m.hung && !r.mobs.some((v) => v.hung)) return;
      r.charge += r.lend(C.brisk.thread.lift) * r.liftEvery;
      r.hasten(C.brisk.thread.seconds);
    },
  },
  {
    step: coffinStep,
    // Each one laid in pulls the straps tight: up and on sooner.
    died(r, m) {
      if (!m.taken) return;
      if (r.coffin) r.coffin.until -= r.lend(C.brisk.strap.back) * r.coffinStay;
      r.hasten(C.brisk.strap.seconds);
    },
    dealt(r, m, real) {
      // Those it never takes still add a little.
      if ((m.elite || [3, 4, 8].includes(m.id)) && !r.coffin)
        r.charge = Math.min(
          r.coffinCap,
          r.charge + (real / (m.most ?? real)) * r.coffinCap * C.coffin.boss,
        );
    },
    slow: (r, m) => (r.plots.some((q) => dist(q, m) < q.radius) ? 0.5 : 1),
  },
];
