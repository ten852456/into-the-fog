import { C, type Night } from "./config.ts";
export type Point = { x: number; y: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const skill = (id: number) => ({
  id,
  l: 1,
  r: [] as number[],
  damage: 0,
  next: 0,
  casts: 0,
  // Distance walked since the last cast, for the wide rune.
  walked: 0,
  awake: false,
});
export type Skill = ReturnType<typeof skill>;
// Fire, bell, soot, shard, mark, none: what a hit brings with it.
export const FIRE = 0,
  BELL = 1,
  SOOT = 2,
  SHARD = 3,
  MARK = 4,
  NONE = 5;
// Empty when the rune fits, otherwise the reason it does not.
export function refusal(s: Skill, r: number) {
  if (!C.runes[r]) return "ไม่มีรูนนี้";
  if (!(r in C.fits[s.id])) return C.refuse[r];
  if (s.r.length >= C.sockets) return "ช่องรูนเต็มแล้ว";
  return "";
}
export const compatible = (s: Skill, r: number) => !refusal(s, r);
export function socket(s: Skill, r: number) {
  if (!compatible(s, r)) return false;
  s.r.push(r);
  return true;
}
// Numbers and level III traits of a skill. Runes act in cast(), not here.
export function profile(s: Skill) {
  const [, , , damage, delay, range, radius, color] = C.skills[s.id],
    top = s.l === C.maxLevel,
    has = (r: number) => s.r.includes(r);
  return {
    range,
    delay,
    color,
    radius: radius * (s.id === 10 && top ? 1.6 : 1),
    damage:
      damage * (1 + (s.l - 1) * C.levelGain) * (has(0) ? C.rune.split : 1),
    // Targets beyond the first.
    extra: Number(s.id === 10) + Number(top && [0, 5, 7, 11].includes(s.id)),
    // Quick repeats from where you stand now.
    repeat: Number(s.id === 8) + Number(top && [1, 6, 8].includes(s.id)),
    hops: Number(s.id === 7) + Number(top && s.id === 9),
    split: has(0),
    bounce: has(1),
    wide: has(2),
    fire: has(3),
    echo: has(4),
    pull: has(5),
  };
}
export type Card = {
  kind: "new" | "up" | "stat" | "heal" | "coins" | "shield";
  id: number;
};
type Mob = Point & {
  id: number;
  hp: number;
  flash: number;
  // The four states, each the time it ends.
  burn?: number;
  soot?: number;
  mark?: number;
  crack?: number;
  burnAt?: number;
  burnHit?: number;
  burnBy?: Skill;
  // No reaction before this time.
  calm?: number;
  still?: number;
  elite?: boolean;
  doors?: number;
  born?: number;
  rest?: number;
  relic?: boolean;
  dash?: { from: Point; to: Point; at: number; end: number };
};
export const bulk = (m: { id: number; elite?: boolean }) =>
  C.enemies[m.id][4] * (m.elite ? C.elites.size : 1);
// Bosses and rune carriers are never pushed, pulled or stopped.
const heavy = (m: Mob) => m.id >= 3 || !!m.elite;
type Spark = Point & {
  id: number;
  // EXP held. Left out means the plain value for that enemy.
  worth?: number;
  pulling?: boolean;
};
export const worth = (s: Spark) => s.worth ?? C.xp.values[s.id];
export type Face = "south" | "north" | "east" | "west";
type Hit = Point & {
  skill: number;
  from: Point;
  radius: number;
  color: string;
  time: number;
  line: boolean;
  // Rune that shaped this hit, for drawing. -1 is none.
  rune: number;
  // How many times this shot has already jumped.
  hop?: number;
};
export type Zone = Point & {
  skill: Skill;
  radius: number;
  at: number;
  next: number;
  until: number;
  damage: number;
};
export function reward(i: number) {
  return ["ฟื้นชีวิต " + C.map.heal, "ไอน้ำกำจัดศัตรูรอบตัว", "เลือกรูนฟรี 1 ชิ้น"][i];
}
export function mapPoint(p: Point, size: number) {
  return {
    x: ((p.x / C.arena + 1) * size) / 2,
    y: ((p.y / C.arena + 1) * size) / 2,
  };
}
const clamp = (a: number) => Math.max(-C.arena, Math.min(C.arena, a));
const bound = (p: Point) => ({ x: clamp(p.x), y: clamp(p.y) });
export class Run {
  fallAt = 0;
  source = "";
  attack = "";
  direction = "";
  moving = false;
  face: Face = "south";
  // Smoothed walking velocity and turning rate, read by scissors and pots.
  velocity = { x: 0, y: 0 };
  turn = 0;
  pools: (Point & { from: Point; at: number; until: number })[] = [];
  // Main trade object. Only the fields of the chosen trade ever change.
  nextPool = 0;
  charge = 0;
  fullAt = 0;
  readyAt = 0;
  swingAt = 0;
  echo?: Point & { at: number; face: Face; foe: Point; strong: boolean };
  // Total of the last reflection, shown beside its name for a moment.
  callout?: Point & { value: number; at: number; strong: boolean };
  marked?: Mob;
  rank = 0;
  moveAt = 0;
  stampAt = 0;
  pressed = -9;
  relicDamage = 0;
  reactDamage = 0;
  // Object bursts. `kind` 0-2 is the trade, 3+ is the reaction number plus 3.
  bursts: (Point & {
    from: Point;
    kind: number;
    at: number;
    radius: number;
    angle?: number;
  })[] = [];
  tip = "";
  tipUntil = 0;
  ahead(seconds: number) {
    const { x, y } = this.velocity,
      w = this.turn,
      s = Math.abs(w) < 0.02 ? seconds : Math.sin(w * seconds) / w,
      c = Math.abs(w) < 0.02 ? 0 : (1 - Math.cos(w * seconds)) / w;
    return bound({ x: this.p.x + x * s - y * c, y: this.p.y + y * s + x * c });
  }
  // Sparks join instead of piling up. Their EXP is always added, never dropped.
  drop(s: Spark) {
    const join = (a: Spark, b: Spark) => {
      a.worth = worth(a) + worth(b);
      a.id = Math.max(a.id, b.id);
    };
    const waiting = this.sparks.filter((v) => !v.pulling);
    let near: Spark | undefined;
    for (const v of waiting)
      if (dist(v, s) <= C.xp.merge && (!near || dist(v, s) < dist(near, s)))
        near = v;
    if (near) return join(near, s);
    this.sparks.push(s);
    waiting.push(s);
    if (waiting.length <= C.xp.most) return;
    let pair = [waiting[0], waiting[1]];
    for (const [i, a] of waiting.entries())
      for (const b of waiting.slice(i + 1))
        if (dist(a, b) < dist(pair[0], pair[1])) pair = [a, b];
    // The one nearer the walker stays where it is.
    pair.sort((a, b) => dist(a, this.p) - dist(b, this.p));
    join(pair[0], pair[1]);
    this.sparks.splice(this.sparks.indexOf(pair[1]), 1);
  }
  explain(key: string, text: string) {
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.tip = text;
    this.tipUntil = this.t + C.tipSeconds;
  }
  // One activation of the trade's object.
  // With an angle it only reaches enemies inside the mirror's arc.
  release(
    q: Point,
    from: Point,
    radius: number,
    damage: number,
    touch: number,
    angle?: number,
  ) {
    this.explain("relic", C.relics[this.path].first);
    this.bursts.push({
      x: q.x,
      y: q.y,
      from: { x: from.x, y: from.y },
      kind: this.path,
      at: this.t,
      radius,
      angle,
    });
    let total = 0;
    for (const m of this.mobs) {
      if (m.hp <= 0 || dist(m, q) > radius + bulk(m)) continue;
      if (angle !== undefined) {
        const off = Math.atan2(m.y - q.y, m.x - q.x) - angle;
        if (
          dist(m, q) > bulk(m) * 2 &&
          Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > C.mirror.arc
        )
          continue;
      }
      total += this.touchRelic(m, damage, touch);
    }
    return total;
  }
  touchRelic(m: Mob, damage: number, touch: number) {
    const d = this.deal(m, damage * this.keep, "relic");
    m.relic = m.hp <= 0;
    this.affect(m, touch, damage * this.keep);
    return d;
  }
  // Every point of damage in the game passes through here.
  deal(m: Mob, amount: number, by: Skill | "relic" | "react") {
    const b = C.branch;
    let d = amount * (1 + this.stats[0] * C.powerStep);
    if (this.is(0, 0) && dist(m, this.p) < b.ember.near) d *= 1 + b.ember.bonus;
    if (this.is(2, 0) && m === this.marked) d *= 1 + b.hunt.bonus;
    if (m.doors) d *= C.doors.guard;
    const real = Math.max(0, Math.min(m.hp, d));
    if (by === "relic") this.relicDamage += real;
    else if (by === "react") this.reactDamage += real;
    else by.damage += real;
    this.numbers.push({ x: m.x, y: m.y, value: Math.round(d), at: this.t });
    m.hp -= d;
    m.flash = this.t + C.flash;
    return real;
  }
  has(until?: number) {
    return (until ?? 0) > this.t;
  }
  is(path: number, branch: number) {
    return this.path === path && this.branch === branch;
  }
  around(q: Point, radius: number, except?: Mob) {
    return this.mobs.filter(
      (m) => m !== except && m.hp > 0 && dist(m, q) <= radius + bulk(m),
    );
  }
  name(text: string, at: Point) {
    if (this.seen.has(text)) return;
    this.seen.add(text);
    this.labels.push({
      x: at.x,
      y: at.y,
      text,
      // Two at most on screen. Later names wait for their turn.
      until: Math.max(this.t, this.labels.at(-2)?.until ?? 0) + C.firstUse,
    });
  }
  // Plain state changes. These never start a reaction.
  ignite(m: Mob, damage: number, by?: Skill) {
    if (!this.has(m.burn)) m.burnAt = this.t + C.burn.every;
    m.burnHit = Math.max(this.has(m.burn) ? (m.burnHit ?? 0) : 0, damage);
    m.burnBy = by;
    m.burn = this.t + C.burn.seconds * this.night("burn");
    this.name(C.states[0].name, m);
  }
  smear(m: Mob) {
    m.soot = this.t + C.soot.seconds;
    this.name(C.states[1].name, m);
  }
  seal(m: Mob) {
    m.mark = this.t + C.mark.seconds;
    this.name(C.states[2].name, m);
  }
  split(m: Mob) {
    m.crack = this.t + C.crack.seconds;
    this.name(C.states[3].name, m);
  }
  // A hit brings a state. If it meets another state the two react, once.
  affect(m: Mob, touch: number, damage: number, by?: Skill) {
    if (touch === NONE) return;
    const x = C.react,
      free = this.t >= (m.calm ?? 0) && this.recent < x.most;
    const neighbours = () =>
      this.around(m, x.near, m)
        .sort((a, b) => dist(a, m) - dist(b, m))
        .slice(0, x.neighbours);
    if (touch === FIRE) {
      this.light(m);
      if (free && this.has(m.soot)) {
        this.react(0, m, x.radius);
        m.soot = m.burn = 0;
        for (const n of this.around(m, x.radius))
          this.deal(n, x.burst * this.keep, "react");
      } else if (m.hp > 0) this.ignite(m, damage * C.burn.share, by);
    } else if (touch === SOOT) {
      if (free && this.has(m.burn)) {
        this.react(0, m, x.radius);
        m.soot = m.burn = 0;
        for (const n of this.around(m, x.radius))
          this.deal(n, x.burst * this.keep, "react");
        return;
      }
      if (free && this.has(m.mark)) {
        this.react(5, m, x.near);
        m.mark = 0;
        for (const n of neighbours()) {
          this.smear(n);
          this.deal(n, x.burst * 0.5 * this.keep, "react");
        }
      }
      this.smear(m);
    } else if (touch === SHARD) {
      if (free && this.has(m.mark)) {
        this.react(1, m, 40);
        m.mark = 0;
        this.deal(m, damage * x.repeat, "react");
      } else if (free && this.has(m.burn)) {
        this.react(4, m, x.near);
        for (const n of neighbours()) this.ignite(n, m.burnHit ?? 0, m.burnBy);
      }
      this.split(m);
    } else if (touch === BELL) {
      if (free && this.has(m.crack)) {
        this.react(2, m, x.near);
        m.crack = 0;
        for (const n of neighbours()) this.deal(n, damage * x.split, "react");
      }
    } else if (touch === MARK) this.seal(m);
  }
  recent = 0;
  recentAt = 0;
  reactions = 0;
  react(kind: number, m: Mob, radius: number) {
    m.calm = this.t + C.react.rest;
    this.recent++;
    this.reactions++;
    this.name(C.reactions[kind].name, m);
    this.bursts.push({
      x: m.x,
      y: m.y,
      from: { x: m.x, y: m.y },
      kind: 3 + kind,
      at: this.t,
      radius,
    });
    if (m.doors && !--m.doors) this.opened(m);
  }
  opened(m: Mob) {
    m.doors = 0;
    this.explain("open", "บานตู้พังแล้ว · โจมตีได้เต็มแรง");
  }
  // There is only ever one soot cloud. New soot makes it larger and moves it.
  cloud?: Point & { until: number; radius: number };
  gatherCloud(q: Point, radius = C.cloud.radius) {
    const old = this.cloud;
    this.cloud = {
      ...bound(q),
      until: this.t + C.cloud.seconds,
      radius: Math.min(C.cloud.most, old ? old.radius + C.cloud.grow : radius),
    };
    this.name(C.reactions[3].name, q);
  }
  // Fire touching the cloud sets all of it off.
  light(q: Point) {
    const c = this.cloud;
    if (!c || dist(c, q) > c.radius) return;
    this.cloud = undefined;
    this.recent++;
    this.reactions++;
    this.name(C.reactions[0].name, c);
    this.bursts.push({
      x: c.x,
      y: c.y,
      from: { x: c.x, y: c.y },
      kind: 6,
      at: this.t,
      radius: c.radius * 1.2,
    });
    const boss = this.mobs.find((m) => m.doors && dist(m, c) < c.radius * 1.4);
    if (boss && !--boss.doors!) this.opened(boss);
    for (const m of this.around(c, c.radius * 1.2)) {
      m.calm = this.t + C.react.rest;
      m.soot = 0;
      this.deal(m, C.cloud.burst * this.keep, "react");
    }
  }
  // Burning, soot clouds, patches of fire and the boss doors.
  stateStep(dt: number) {
    if (this.t >= this.recentAt) {
      this.recent = 0;
      this.recentAt = this.t + 0.1;
    }
    for (const m of this.mobs) {
      if (m.hp <= 0) continue;
      if (this.has(m.burn) && this.t >= (m.burnAt ?? 0)) {
        m.burnAt = this.t + C.burn.every;
        this.deal(m, m.burnHit ?? 0, m.burnBy ?? "react");
      }
      if (m.doors && this.t > (m.born ?? 0) + C.doors.seconds) this.opened(m);
    }
    if (this.cloud) {
      const follow = this.skills.find((s) => s.id === 4 && s.awake);
      if (follow) {
        this.cloud.x += (this.p.x - this.cloud.x) * Math.min(1, dt * 5);
        this.cloud.y += (this.p.y - this.cloud.y) * Math.min(1, dt * 5);
      }
      if (this.t >= this.cloud.until) this.cloud = undefined;
      else
        for (const m of this.around(this.cloud, this.cloud.radius)) {
          m.soot = this.t + 0.5;
        }
    }
    this.zones = this.zones.filter((z) => this.t < z.until);
    for (const z of this.zones) {
      if (this.t < z.next) continue;
      z.next = this.t + C.rune.zoneEvery;
      this.light(z);
      for (const m of this.around(z, z.radius)) {
        this.deal(m, z.damage, z.skill);
        this.affect(m, FIRE, z.damage, z.skill);
      }
    }
  }
  zones: Zone[] = [];
  // Leaves fire on the ground. The oldest patch goes out when there are too many.
  scorch(q: Point, s: Skill, damage: number, radius: number, seconds: number) {
    if (this.zones.length >= C.rune.zoneMost) this.zones.shift();
    this.zones.push({
      x: q.x,
      y: q.y,
      skill: s,
      radius,
      damage,
      at: this.t,
      next: this.t + C.rune.zoneEvery,
      until: this.t + seconds,
    });
  }
  // Drags the crowd to a point, never closer than `stop` to the walker.
  gather(q: Point, radius: number, stop: number) {
    let sooty = 0;
    for (const m of this.around(q, radius)) {
      if (this.has(m.soot)) sooty++;
      if (heavy(m)) continue;
      const reach = dist(m, this.p) || 1,
        most = stop ? Math.max(0, 1 - stop / reach) : 1,
        k = Math.min(most, C.rune.drag);
      m.x += (q.x - m.x) * k;
      m.y += (q.y - m.y) * k;
    }
    if (sooty > 1) {
      const c = stop ? this.nearest(q, radius) : undefined;
      this.gatherCloud(c ?? q);
    }
  }
  nearest(q: Point, range: number) {
    let best: Mob | undefined;
    for (const m of this.mobs)
      if (
        m.hp > 0 &&
        dist(m, q) <= range &&
        (!best || dist(m, q) < dist(best, q))
      )
        best = m;
    return best;
  }
  get woken() {
    return this.path >= 0 && this.t >= C.wake;
  }
  // Current numbers of the object, after waking and the branch.
  get furnaceNeed() {
    if (this.path !== 0 || this.branch < 0) return C.furnace.need;
    return C.branch[this.branch ? "sooty" : "ember"].need;
  }
  get blockEvery() {
    return this.is(1, 0) ? C.branch.guard.every : C.mirror.every;
  }
  get rankCap() {
    return this.is(2, 0) ? C.branch.hunt.cap : C.stamp.cap;
  }
  relicStep() {
    const { furnace, mirror, stamp, branch, woken } = C;
    if (this.path === 0 && this.charge >= this.furnaceNeed) {
      this.fullAt ||= this.t;
      if (this.t >= this.fullAt + furnace.hold) {
        this.charge = this.fullAt = 0;
        const ember = this.is(0, 0),
          sooty = this.is(0, 1),
          touch = ember ? FIRE : SOOT,
          radius = ember
            ? branch.ember.radius
            : sooty
              ? branch.sooty.radius
              : furnace.radius,
          damage = furnace.damage * (ember ? branch.ember.damage : 1);
        this.release(this.p, this.p, radius, damage, touch);
        if (this.woken)
          this.pending.push({
            at: this.t + woken.furnace.delay,
            fn: () => {
              this.release(
                this.p,
                this.p,
                radius * woken.furnace.wider,
                damage * woken.furnace.share,
                touch,
              );
              if (sooty) this.gatherCloud(this.p, branch.sooty.cloud);
            },
          });
        else if (sooty) this.gatherCloud(this.p, branch.sooty.cloud);
      }
    }
    if (this.path === 1 && !this.echo && this.t >= this.swingAt) {
      const foe = this.nearest(this.p, mirror.near);
      if (foe) {
        this.swingAt = this.t + mirror.swing;
        this.echo = {
          ...this.p,
          at: this.t + mirror.lag,
          face: this.face,
          foe,
          strong: false,
        };
      }
    }
    if (this.path === 1 && this.echo && this.t >= this.echo.at) {
      const e = this.echo,
        alive = this.mobs.includes(e.foe as Mob) && (e.foe as Mob).hp > 0,
        aim =
          alive && dist(e, e.foe) <= mirror.radius
            ? e.foe
            : (this.nearest(e, mirror.radius) ?? e.foe),
        angle = Math.atan2(aim.y - e.y, aim.x - e.x),
        damage =
          mirror.damage *
          (1 + (this.level - 1) * mirror.level) *
          (e.strong ? (this.is(1, 0) ? branch.guard.block : mirror.block) : 1);
      let value = 0;
      if (e.strong && this.is(1, 0))
        value = this.release(e, e, mirror.radius, damage, SHARD);
      else {
        value = this.release(e, e, mirror.radius, damage, SHARD, angle);
        // Awake, a second reflection covers your back.
        if (this.woken)
          value += this.release(
            e,
            e,
            mirror.radius,
            damage * woken.mirror.share,
            SHARD,
            angle + Math.PI,
          );
      }
      if (this.is(1, 1))
        for (const m of this.around(e, branch.shards.reach)
          .sort((a, b) => dist(b, e) - dist(a, e))
          .slice(0, branch.shards.count)) {
          value += this.touchRelic(m, damage * branch.shards.share, SHARD);
          this.hits.push({
            x: m.x,
            y: m.y,
            from: { x: e.x, y: e.y },
            line: false,
            time: this.t,
            color: C.skills[7][7],
            radius: 26,
            skill: 7,
            rune: -1,
          });
        }
      if (value)
        this.callout = {
          x: e.x,
          y: e.y,
          value: Math.round(value),
          at: this.t,
          strong: e.strong,
        };
      this.echo = undefined;
    }
    if (this.path === 2) {
      if (
        this.marked &&
        (!this.mobs.includes(this.marked) ||
          dist(this.marked, this.p) > stamp.near * 1.5)
      )
        this.marked = undefined;
      if (!this.marked && this.t >= this.moveAt)
        for (const m of this.mobs)
          if (m.hp > (this.marked?.hp ?? 0) && dist(m, this.p) <= stamp.near)
            this.marked = m;
      if (this.marked && this.t >= this.stampAt) {
        const m = this.marked,
          damage = stamp.damage * (1 + this.rank * stamp.grow);
        this.stampAt =
          this.t + stamp.every * (this.woken ? woken.stamp.every : 1);
        this.pressed = this.t;
        this.presses++;
        this.release(
          m,
          this.p,
          stamp.radius * (this.woken ? woken.stamp.wider : 1),
          damage,
          MARK,
        );
        if (this.is(2, 0) && this.presses % branch.hunt.each === 0)
          this.rank = Math.min(this.rankCap, this.rank + 1);
        if (this.is(2, 1))
          for (const n of this.around(m, branch.chain.reach, m)
            .filter((n) => dist(n, m) > stamp.radius)
            .slice(0, branch.chain.count)) {
            this.touchRelic(n, damage * branch.chain.share, MARK);
            this.hits.push({
              x: n.x,
              y: n.y,
              from: { x: m.x, y: m.y },
              line: false,
              time: this.t,
              color: C.skills[10][7],
              radius: 24,
              skill: 9,
              rune: -1,
            });
          }
      }
    }
  }
  presses = 0;
  died(m: Mob) {
    if (
      this.path === 0 &&
      !m.relic &&
      dist(m, this.p) <= C.furnace.near &&
      this.charge < this.furnaceNeed
    )
      this.charge++;
    if (m === this.marked) {
      this.marked = undefined;
      // The hunter's mark goes off when its target falls.
      if (this.is(2, 0))
        this.release(
          m,
          m,
          C.branch.hunt.radius,
          C.branch.hunt.blast * (1 + this.rank * C.stamp.grow),
          NONE,
        );
      this.rank = Math.min(this.rankCap, this.rank + 1);
      this.moveAt = this.t + C.stamp.move;
    }
  }
  // Regular enemies' health multiplier. The objects keep pace with it.
  get toughness() {
    return (1 + this.t * C.growth + this.dusk * C.tough) * this.night("health");
  }
  get keep() {
    return this.toughness ** C.keep;
  }
  get dusk() {
    return Math.max(0, this.t - C.late);
  }
  most(c: { start: number; each: number; most: number }) {
    return Math.min(c.most, 1 + Math.floor((this.t - c.start) / c.each));
  }
  // Returns true while a scissors aims or dashes and must not walk normally.
  dashStep(m: Mob, d: number) {
    const c = C.dash;
    if (!m.dash) {
      if (
        this.t < c.start ||
        this.t < (m.rest ?? 0) ||
        d > c.near ||
        d < c.min ||
        this.mobs.filter((n) => n.dash).length >= this.most(c)
      )
        return false;
      const aim = this.ahead(c.windup + d / c.speed),
        length = dist(m, aim) || 1,
        k = (length + c.past) / length;
      m.dash = {
        from: { x: m.x, y: m.y },
        to: { x: m.x + (aim.x - m.x) * k, y: m.y + (aim.y - m.y) * k },
        at: this.t + c.windup,
        end: this.t + c.windup + (length + c.past) / c.speed,
      };
      this.explain("dash", "กรรไกรเล็งเส้นแดง · ก้าวออกด้านข้าง");
    }
    const { from, to, at, end } = m.dash,
      k = Math.max(0, Math.min(1, (this.t - at) / (end - at)));
    m.x = from.x + (to.x - from.x) * k;
    m.y = from.y + (to.y - from.y) * k;
    if (k === 1) {
      m.dash = undefined;
      m.rest =
        this.t + c.rest * (0.8 + Math.random() * 0.4) * this.night("dash");
    }
    return true;
  }
  poolStep(m: Mob, d: number) {
    const c = C.pool;
    if (
      this.t < c.start ||
      this.t < (m.rest ?? 0) ||
      d > c.near ||
      d < c.min ||
      this.t < this.nextPool ||
      this.pools.length >= this.most(c)
    )
      return;
    const q = this.ahead(c.windup),
      wide = Math.random() * Math.PI * 2,
      off = this.moving ? Math.random() * c.scatter : 0;
    q.x += Math.cos(wide) * off;
    q.y += Math.sin(wide) * off;
    // Leave gaps between puddles so there is always a way out.
    if (this.pools.some((v) => dist(v, q) < c.radius * 1.5)) return;
    m.rest = this.t + c.rest * (0.8 + Math.random() * 0.4);
    this.nextPool = this.t + c.gap;
    this.pools.push({
      ...q,
      from: { x: m.x, y: m.y },
      at: this.t + c.windup,
      until: this.t + c.windup + c.seconds,
    });
    this.explain("pool", "หม้อสาดน้ำเดือดดักหน้า · เปลี่ยนทิศเดิน");
  }
  sparks: Spark[] = [];
  level = 1;
  xp = 0;
  queued = 0;
  nextSteam = C.steam.start;
  steam?: Point & { at: number };
  get needed() {
    const { curve, growth } = C.xp;
    return (
      curve[this.level - 1] ??
      curve[curve.length - 1] + (this.level - curve.length) * growth
    );
  }
  gain(amount: number) {
    this.xp += amount;
    while (this.xp >= this.needed) {
      this.xp -= this.needed;
      this.level++;
      this.queued++;
    }
  }
  claim() {
    if (!this.queued) return false;
    this.queued--;
    this.choice++;
    this.mend(C.heal);
    return true;
  }
  mend(amount: number) {
    this.hp = Math.min(C.hp, this.hp + amount * this.night("heal"));
  }
  // Number from tonight's event, or 1 when it does not touch this.
  night(k: Exclude<keyof Night, "name" | "bad" | "good" | "cost">, none = 1) {
    return C.nights[this.tonight]?.[k] ?? none;
  }
  get decision() {
    if (this.open && this.branch < 0 && this.path >= 0) return "branch";
    if (this.bargain) return "risk";
    if (this.runes && this.runed < this.skills.length) return "rune";
    if (this.t >= C.awaken && !this.awakened && this.sleepers.length)
      return "awaken";
    if (this.queued) return "level";
    return "";
  }
  // Time each jump in power arrived.
  spikes: Record<string, number> = {};
  spike(key: string) {
    if (key in this.spikes) return;
    this.spikes[key] = this.t;
    this.flare = { key, at: this.t };
  }
  flare?: { key: string; at: number };
  // Steps left before all five skills are level III.
  get unfinished() {
    return (
      (C.slots - this.skills.length) * C.maxLevel +
      this.skills.reduce((n, s) => n + C.maxLevel - s.l, 0)
    );
  }
  get runed() {
    return this.skills.filter((s) => s.r.length).length;
  }
  get sleepers() {
    return this.skills.filter((s) => s.l === C.maxLevel && s.r.length);
  }
  // The very last level waits for the late hour, so no build is done too soon.
  get waiting() {
    return this.unfinished === 1 && this.t < C.awaken;
  }
  // Three things to choose from at a level.
  cards(): Card[] {
    const shuffle = <T>(a: T[]) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const fresh = shuffle(
      this.skills.length < this.limit
        ? this.pool.filter((i) => !this.skills.some((s) => s.id === i))
        : [],
    ).map((id): Card => ({ kind: "new", id }));
    const ups = shuffle(
      this.waiting ? [] : this.skills.filter((s) => s.l < C.maxLevel),
    ).map((s): Card => ({ kind: "up", id: s.id }));
    const stats = [0, 1, 2]
      .filter((i) => this.stats[i] < C.statCap)
      .sort((a, b) => this.stats[a] - this.stats[b])
      .map((id): Card => ({ kind: "stat", id }));
    const spare = (["heal", "coins", "shield"] as const).map((kind): Card => ({
      kind,
      id: 0,
    }));
    if (!this.unfinished) return spare;
    // One new skill at least while a slot is empty, and a stat every other level.
    const first = [...fresh.splice(0, 1), ...ups.splice(0, 1)],
      rest = shuffle([...fresh, ...ups]);
    if (this.choice % 2 && stats.length) rest.unshift(stats.shift()!);
    return [...first, ...rest, ...stats, ...spare].slice(0, 3);
  }
  // Skills this run can still meet: three shared ones and three of the trade.
  get pool() {
    const own = this.path * 3 + 3;
    return this.path < 0 ? [0, 1, 2] : [0, 1, 2, own, own + 1, own + 2];
  }
  take(c: Card) {
    if (!this.claim()) return false;
    if (c.kind === "new") this.learn(c.id);
    if (c.kind === "up") {
      const s = this.skills.find((s) => s.id === c.id);
      if (s) s.l = Math.min(C.maxLevel, s.l + 1);
    }
    if (c.kind === "stat")
      this.stats[c.id] = Math.min(C.statCap, this.stats[c.id] + 1);
    if (c.kind === "heal") this.mend(C.spare.heal);
    if (c.kind === "coins") this.coins += C.spare.coins;
    if (c.kind === "shield") this.ward = this.t + C.spare.shield;
    if (!this.unfinished) this.spike("cap");
    return true;
  }
  // Rune and skill pairs to choose from. Different skills first.
  runeCards(): { s: Skill; i: number }[] {
    const open = this.skills
      .flatMap((s) => C.runes.map((_, i) => ({ s, i, k: Math.random() })))
      .filter(({ s, i }) => compatible(s, i))
      .sort((a, b) => a.k - b.k);
    const first = open.filter(
      (o, n) => open.findIndex((v) => v.s === o.s) === n,
    );
    return [...first, ...open.filter((o) => !first.includes(o))].slice(0, 3);
  }
  // Runes come from bosses, rune carriers, the post office and the bargain.
  award() {
    this.runes++;
    this.cashRunes();
    const ward = this.night("ward", 0);
    if (ward) this.ward = Math.max(this.ward, this.t + ward);
  }
  engrave(s: Skill, i: number) {
    if (!this.runes || !socket(s, i)) return false;
    this.runes--;
    this.cashRunes();
    return true;
  }
  // With every socket of all five skills filled, spare runes become coins.
  cashRunes() {
    if (this.runed < C.slots || !this.runes) return;
    const coins = this.runes * C.coins.rune;
    this.runes = 0;
    this.coins += coins;
    this.say("รูนครบแล้ว · ได้ " + coins + " เหรียญ");
  }
  say(text: string) {
    this.message = text;
    this.until = this.t + 3;
  }
  wakeSkill(s: Skill) {
    if (this.awakened || this.t < C.awaken || !this.sleepers.includes(s))
      return false;
    s.awake = true;
    this.awakened = s;
    this.spike("awaken");
    return true;
  }
  choosePath(branch: number) {
    if (!this.open || this.branch >= 0 || !C.branches[this.path]?.[branch])
      return false;
    this.branch = branch;
    this.spike("branch");
    return true;
  }
  // The bargain hurts now and calls a rune carrier.
  answer(yes: boolean) {
    this.bargain = false;
    if (!yes) return;
    this.hp = Math.max(1, this.hp - C.risk.pain);
    this.coins += C.risk.coins;
    this.spawn(2, true);
    this.say("ตัวถือรูนมาแล้ว · กำจัดเพื่อรับรูน");
  }
  // Coins to keep once the run is over.
  get purse() {
    return Math.round(
      (this.coins +
        this.kills * C.coins.kill +
        (this.won && !this.cause ? C.coins.win : 0)) *
        this.night("coins"),
    );
  }

  collected = 0;
  numbers: (Point & { value: number; at: number })[] = [];
  claimed = new Set<number>();
  hold = 0;
  runes = 0;
  bargain = false;
  coins = 0;
  ward = 0;
  branch = -1;
  awakened?: Skill;
  message = "";
  until = 0;
  seen = new Set<string>();
  labels: (Point & { text: string; until: number })[] = [];
  defeated: (Point & { id: number; at: number })[] = [];
  get event() {
    return C.map.stops.findIndex(
      (s, i) =>
        !this.claimed.has(i) &&
        this.t >= s.start &&
        this.t < s.start + C.map.duration,
    );
  }
  // The bargain is separate from the three gifts and is offered once.
  get risky() {
    return (
      !this.settled &&
      this.t >= C.risk.start &&
      this.t < C.risk.start + C.map.duration
    );
  }
  settled = false;
  eventStep(dt: number) {
    if (this.risky && dist(this.p, C.risk) <= C.map.radius) {
      this.hold += dt;
      if (this.hold >= C.map.hold) {
        this.hold = 0;
        this.settled = this.bargain = true;
      }
      return;
    }
    const i = this.event,
      stop = C.map.stops[i];
    if (!stop || dist(this.p, stop) > C.map.radius) {
      this.hold = 0;
      return;
    }
    this.hold += dt;
    if (this.hold < C.map.hold) return;
    this.hold = 0;
    this.claimed.add(i);
    this.say(reward(i));
    if (i === 0) this.mend(C.map.heal);
    if (i === 1) {
      for (const m of this.mobs)
        if (m.id < 3 && dist(m, this.p) < C.map.blast && !m.elite) m.hp = 0;
      this.hits.push({
        ...this.p,
        from: { ...this.p },
        radius: C.map.blast,
        time: this.t,
        color: "#9df6ef",
        skill: 1,
        line: false,
        rune: -1,
      });
    }
    if (i === 2) this.award();
  }
  advice() {
    const best = [...this.skills].sort((a, b) => b.damage - a.damage)[0];
    const name = C.skills[best.id][0];
    if (this.cause && this.stats[2] === 0)
      return "เก็บ " + name + " ไว้ แล้วเพิ่มความอึดก่อนเจอบอส";
    if (best.l < C.maxLevel)
      return (
        "เร่ง " + name + " ถึงระดับ " + C.maxLevel + " · " + C.skills[best.id][2]
      );
    if (!best.r.length) return "กำจัดตัวถือรูนให้ทัน แล้วใส่รูนให้ " + name;
    if (this.reactions < 60) return "ลองจับคู่สถานะให้มากขึ้น · ดูได้ในสมุดคำ";
    return (
      "ใช้ " +
      name +
      " คู่กับ" +
      (this.stats[0] <= this.stats[1]
        ? "พลังที่สูงขึ้นเพื่อเร่งกำจัดบอส"
        : "ความเร็วที่สูงขึ้นเพื่อหลบวงแดง")
    );
  }

  p = { x: 0, y: 0 };
  hp = C.hp;
  t = 0;
  kills = 0;
  stats = [0, 0, 0];
  skills: Skill[];
  path: number;
  tonight: number;
  constructor(path = -1, start = path < 0 ? 0 : 3 + path * 3, night = -1) {
    this.path = path;
    this.skills = [skill(start)];
    this.tonight = night;
  }
  open = false;
  won = false;
  cause = "";
  choice = 0;
  mobs: Mob[] = [];
  hits: Hit[] = [];
  pending: { at: number; fn: () => void }[] = [];
  next = 0;
  wave = 1;
  mini = false;
  final = false;
  immune = 0;
  warning?: Point & { at: number };
  get limit() {
    return C.slots - Number(!this.open);
  }
  learn(id: number) {
    if (
      this.skills.length < this.limit &&
      !this.skills.some((s) => s.id === id)
    )
      this.skills.push(skill(id));
  }
  carriers = 0;
  spawn(id: number, elite = false) {
    const a = Math.random() * Math.PI * 2,
      r =
        id >= 3
          ? C.bossSpawn
          : this.t < C.xp.opening
            ? C.xp.openingRadius
            : C.spawnRadius * this.night("near");
    this.mobs.push({
      id,
      x: this.p.x + Math.cos(a) * r,
      y: this.p.y + Math.sin(a) * r,
      hp:
        C.enemies[id][1] *
        (id >= 3 ? 1 : this.toughness) *
        (elite ? C.elites.health : 1),
      elite,
      doors: id === 4 ? C.doors.count : 0,
      crack:
        id < 3 && Math.random() < this.night("cracked", 0) ? this.t + 60 : 0,
      flash: 0,
      born: this.t,
      rest: this.t + 1.2,
    });
  }
  hurt(
    id: number,
    m: Point = this.p,
    blast = false,
    attack = blast ? "ระเบิดวงแดง" : "ชน",
    damage: number = id < 0 ? C.steam.damage : C.enemies[id][3],
  ) {
    // Aimed attacks keep a flat cost. Bumping into things gets worse after dusk.
    const telegraphed = id < 0 || attack !== "ชน";
    if (this.immune > this.t || this.ward > this.t || this.cause) return;
    if (this.path === 1 && this.t >= this.readyAt) {
      this.immune = this.t + C.iframes;
      this.readyAt = this.t + this.blockEvery;
      this.explain("relic", C.relics[1].first);
      this.echo = {
        ...this.p,
        at: this.t + C.mirror.lag,
        face: this.face,
        foe: m === this.p ? { ...m } : m,
        strong: true,
      };
      return;
    }
    this.source = id < 0 ? "ท่อไอน้ำ" : C.enemies[id][0];
    this.attack = attack;
    this.direction = blast
      ? "ใต้เท้า"
      : ["ขวา", "ขวาล่าง", "ล่าง", "ซ้ายล่าง", "ซ้าย", "ซ้ายบน", "บน", "ขวาบน"][
          (Math.round(
            (Math.atan2(m.y - this.p.y, m.x - this.p.x) * 4) / Math.PI,
          ) +
            8) %
            8
        ];
    this.immune = this.t + C.iframes;
    this.hp -=
      (damage *
        (telegraphed ? 1 : 1 + this.dusk * (id < 3 ? C.bite : C.bossBite))) /
      (1 + C.armorStep * this.stats[2]) /
      (1 + (C.branchArmor[this.path]?.[this.branch] ?? 0));
    if (this.hp <= 0) this.cause = this.source;
  }
  interval(s: Skill) {
    return C.skills[s.id][4];
  }
  // `from` is where a repeat starts. Repeats never repeat again.
  cast(s: Skill, from?: Point, scale = 1) {
    const f = profile(s),
      x = C.rune,
      p = { ...(from ?? this.p) },
      full = f.wide ? Math.min(1, s.walked / x.walk) : 0,
      branch = C.branch;
    if (f.wide) {
      f.radius *= 1 + full * x.wide;
      f.damage *= 0.9 + full * x.heavy;
    }
    f.damage *= scale;
    const targets = this.mobs
      .filter((m) => m.hp > 0 && dist(m, p) <= f.range + (m.elite ? 20 : 0))
      .sort((a, b) => dist(a, p) - dist(b, p));
    if ([2, 11].includes(s.id)) targets.reverse();
    if (f.range && !targets.length) return;
    if (!from) {
      s.next = this.t + this.interval(s);
      s.casts++;
      for (let i = 1; i <= f.repeat; i++)
        this.pending.push({
          at: this.t + i * 0.26,
          fn: () => this.cast(s, this.p, 0.67),
        });
      if (f.echo) {
        this.ghosts.push({
          ...p,
          face: this.face,
          skill: s.id,
          at: this.t,
          until: this.t + x.ghost,
        });
        this.pending.push({
          at: this.t + x.ghost,
          fn: () => this.cast(s, p, x.ghostShare),
        });
      }
    }
    const touch = s.id === 3 && this.is(0, 0) ? FIRE : C.touch[s.id];
    const strike = (
      a: Point,
      q: Point,
      o: { radius?: number; share?: number; line?: boolean; hop?: number } = {},
    ) => {
      const line = o.line ?? [5, 9].includes(s.id),
        radius = f.radius * (o.radius ?? 1),
        damage = f.damage * (o.share ?? 1),
        dx = q.x - a.x,
        dy = q.y - a.y;
      if (f.pull)
        this.gather(
          q,
          radius * x.pull + (f.range ? 40 : 0),
          f.range ? 0 : C.pullStop,
        );
      this.hits.push({
        x: q.x,
        y: q.y,
        skill: s.id,
        from: { x: a.x, y: a.y },
        line,
        time: this.t,
        color: f.color,
        radius,
        rune: s.r[0] ?? -1,
        hop: o.hop,
      });
      if (touch === FIRE) this.light(q);
      for (const m of this.mobs) {
        if (m.hp <= 0) continue;
        const u = line
          ? Math.max(
              0,
              Math.min(
                1,
                ((m.x - a.x) * dx + (m.y - a.y) * dy) /
                  (dx * dx + dy * dy || 1),
              ),
            )
          : 1;
        if (dist(m, { x: a.x + u * dx, y: a.y + u * dy }) > radius + bulk(m))
          continue;
        this.deal(m, damage, s);
        this.affect(m, touch, damage, s);
        if (s.id === 2 && s.l === C.maxLevel && !from)
          this.pending.push({
            at: this.t + 0.5,
            fn: () => m.hp > 0 && this.affect(m, FIRE, damage, s),
          });
        if (s.id === 1 && s.l === C.maxLevel && !from) this.split(m);
        if (s.id === 1 && !heavy(m) && m.hp > 0) {
          if (!f.pull) {
            const k = C.bellPush / (dist(m, p) || 1);
            m.x += (m.x - p.x) * k;
            m.y += (m.y - p.y) * k;
          }
          if (s.awake) m.still = this.t + 0.8;
          // Ringing the bell also breaks a dash that is still being aimed.
          if (m.dash && this.t < m.dash.at) {
            m.dash = undefined;
            m.rest = this.t + C.dash.rest / 2;
          }
        }
      }
      // The brush gathers a crowd in front of you, never on top of you.
      if (s.id === 3 && s.l === C.maxLevel && !f.pull)
        this.gather(p, radius, C.pullStop);
      if (s.id === 4 && s.l === C.maxLevel && !from) this.gatherCloud(q);
      if (f.fire)
        this.scorch(
          line ? { x: a.x + dx * 0.6, y: a.y + dy * 0.6 } : q,
          s,
          damage * x.zoneShare,
          Math.max(46, Math.min(96, radius * 0.75)),
          x.zone,
        );
    };
    if (s.awake && !from) this.awakenStep(s, f, p, targets, strike);
    if (!f.range) strike(p, p);
    else {
      const more =
        Number(this.is(1, 1) && [6, 7].includes(s.id)) +
        Number(this.is(2, 1) && [9, 10].includes(s.id)) +
        (s.awake && s.id === 9 ? 4 : 0);
      const angle = (m: Point) => Math.atan2(m.y - p.y, m.x - p.x);
      let aims: Mob[] = [];
      if (f.split) {
        // Three ways at once: each next target sits in another direction.
        for (const m of targets)
          if (
            aims.length < 3 + more + f.extra &&
            aims.every((v) => {
              const d = angle(v) - angle(m);
              return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.62;
            })
          )
            aims.push(m);
      }
      for (const m of targets)
        if (aims.length < 1 + f.extra + more && !aims.includes(m)) aims.push(m);
      for (const m of aims) {
        let q = { x: m.x, y: m.y };
        strike(p, q, { line: s.awake && s.id === 7 ? true : undefined });
        if (s.id === 11) {
          const origin = q;
          this.pending.push({
            at: this.t + C.returnDelay,
            fn: () => {
              const marked = this.mobs.filter(
                (v) => v.hp > 0 && this.has(v.mark),
              );
              let at = origin;
              const stops = marked
                .slice(0, s.awake ? 5 : 1)
                .map((v) => ({ x: v.x, y: v.y }));
              for (const v of stops.length ? stops : [{ ...this.p }]) {
                strike(at, v);
                at = v;
              }
            },
          });
        }
        const jumps = f.hops + (f.bounce ? x.hops : 0),
          used = new Set<Mob>(aims);
        for (let i = 0; i < jumps; i++) {
          const v = this.nearestTo(q, C.chain, used);
          if (!v) break;
          used.add(v);
          const a = q;
          q = { x: v.x, y: v.y };
          strike(a, q, {
            share: f.bounce ? 0.8 * x.hop ** (i + 1) : 0.8,
            hop: i + 1,
            line: s.awake && s.id === 7 ? true : undefined,
          });
        }
      }
    }
    if (!from) s.walked = 0;
  }
  ghosts: (Point & {
    face: Face;
    skill: number;
    at: number;
    until: number;
  })[] = [];
  nearestTo(q: Point, range: number, except: Set<Mob>) {
    let best: Mob | undefined;
    for (const m of this.mobs)
      if (
        m.hp > 0 &&
        !except.has(m) &&
        dist(m, q) <= range &&
        (!best || dist(m, q) < dist(best, q))
      )
        best = m;
    return best;
  }
  // What an awakened skill adds to each of its own casts.
  awakenStep(
    s: Skill,
    f: ReturnType<typeof profile>,
    p: Point,
    targets: Mob[],
    strike: (
      a: Point,
      q: Point,
      o?: { radius?: number; share?: number; line?: boolean },
    ) => void,
  ) {
    const ring = (n: number, r: number, turn = 0) =>
      Array.from({ length: n }, (_, i) => ({
        x: p.x + Math.cos((i * 2 * Math.PI) / n + turn) * r,
        y: p.y + Math.sin((i * 2 * Math.PI) / n + turn) * r,
      }));
    if (s.id === 0 && s.casts % 2)
      for (const q of ring(8, 190)) strike(p, q, { line: true, share: 0.7 });
    if (s.id === 2)
      for (const q of ring(3, 130, s.casts)) strike(p, q, { share: 0.7 });
    if (s.id === 3)
      this.pending.push({
        at: this.t + 0.25,
        fn: () => strike(this.p, this.p, { radius: 1.5, share: 0.6 }),
      });
    if (s.id === 4) this.gatherCloud(p);
    if (s.id === 5)
      for (const q of ring(3, 92, s.casts * 0.7))
        this.scorch(q, s, f.damage * 0.2, 46, 0.9);
    if (s.id === 6)
      for (const m of targets.slice(0, 2)) {
        const q = { x: m.x, y: m.y };
        this.pending.push({
          at: this.t + 0.45,
          fn: () => strike(q, this.p, { line: true, radius: 0.4, share: 0.8 }),
        });
      }
    if (s.id === 8) strike(p, p, { radius: 1.7, share: 0.8 });
    if (s.id === 10)
      for (const m of this.mobs
        .filter((m) => m.hp > 0 && this.has(m.mark))
        .slice(0, 8))
        strike(m, m, { radius: 1.7, share: 0.9 });
  }
  step(dt: number, x: number, y: number) {
    this.t += dt;
    const v =
      (C.speed * this.night("walk") * (1 + C.speedStep * this.stats[1]) * dt) /
      Math.max(1, Math.hypot(x, y));
    const old = { ...this.p },
      heading = Math.atan2(this.velocity.y, this.velocity.x),
      walked = this.moving;
    this.p = bound({ x: this.p.x + x * v, y: this.p.y + y * v });
    this.moving = !!(x || y);
    for (const s of this.skills)
      s.walked = Math.min(C.rune.walk, s.walked + dist(old, this.p));
    if (this.woken) this.spike("wake");
    this.velocity = {
      x: (this.p.x - old.x) / dt,
      y: (this.p.y - old.y) / dt,
    };
    let bend = Math.atan2(this.velocity.y, this.velocity.x) - heading;
    bend =
      this.moving && walked ? Math.atan2(Math.sin(bend), Math.cos(bend)) : 0;
    const rate = Math.max(-C.foresight, Math.min(C.foresight, bend / dt));
    this.turn += (rate - this.turn) * Math.min(1, dt * 4);
    if (this.moving)
      this.face =
        Math.abs(x) > Math.abs(y)
          ? x > 0
            ? "east"
            : "west"
          : y > 0
            ? "south"
            : "north";
    this.bursts = this.bursts.filter((b) => this.t - b.at < 0.5);
    this.ghosts = this.ghosts.filter((g) => this.t < g.until);
    this.pools = this.pools.filter((q) => this.t < q.until);
    for (const q of this.pools)
      if (this.t >= q.at && dist(q, this.p) < C.pool.radius)
        this.hurt(2, q, true, "น้ำเดือด", C.pool.damage);
    this.numbers = this.numbers.filter((v) => this.t - v.at < 0.53);
    this.sparks = this.sparks.filter((s) => {
      const d = dist(s, this.p);
      if (!s.pulling && d > C.xp.pull * this.night("pull")) return true;
      s.pulling = true;
      const k = Math.min(1, (dt * C.xp.velocity) / (d || 1));
      s.x += (this.p.x - s.x) * k;
      s.y += (this.p.y - s.y) * k;
      if (d * (1 - k) > C.xp.grab) return true;
      this.collected++;
      this.gain(worth(s) * this.night("exp"));
      return false;
    });
    if (this.t >= this.nextSteam) {
      this.nextSteam += C.steam.interval * this.night("steam");
      if (!this.mobs.some((m) => m.id >= 3))
        this.steam = { ...this.p, at: this.t + C.warning };
    }
    if (this.steam && this.t >= this.steam.at) {
      if (dist(this.steam, this.p) < C.blast) this.hurt(-1, this.steam, true);
      const scald = this.night("scald", 0);
      if (scald)
        for (const m of this.around(this.steam, C.blast))
          this.deal(m, scald * this.keep, "react");
      this.steam = undefined;
    }
    this.eventStep(dt);
    this.labels = this.labels.filter((n) => this.t < n.until);
    this.defeated = this.defeated.filter((n) => this.t - n.at < 0.44);
    if (this.t >= C.mini && !this.mini) {
      this.spawn(3);
      this.mini = true;
    }
    if (this.t >= C.final && !this.final) {
      this.spawn(4);
      this.final = true;
      this.explain("doors", "ตู้ปิดบานกันไว้ · จับคู่สถานะเพื่อพังบาน");
    }
    if (this.t >= (C.elites.at[this.carriers] ?? Infinity)) {
      this.spawn(C.elites.types[this.carriers++ % C.elites.types.length], true);
      this.explain("elite", "ตัวใหญ่ถือรูนมาแล้ว · กำจัดเพื่อรับรูน");
    }
    if (this.next <= this.t) {
      const pack =
        this.t >= this.wave * C.wave
          ? Math.floor((C.pack + this.dusk * C.packGrowth) * this.night("pack"))
          : 1;
      if (pack > 1) this.wave++;
      for (let i = 0; i < pack && this.mobs.length < C.cap; i++)
        this.spawn(
          Math.floor(
            Math.random() * C.unlockTypes.filter((t) => t <= this.t).length,
          ),
        );
      this.next =
        this.t + Math.max(C.minimumDelay, C.spawnDelay - this.t * C.ramp);
    }
    this.hits = this.hits.filter((h) => this.t - h.time < C.hitDuration);
    for (const h of this.pending.filter((h) => h.at <= this.t)) h.fn();
    this.pending = this.pending.filter((h) => h.at > this.t);
    for (const s of this.skills) if (this.t >= s.next) this.cast(s);
    this.relicStep();
    this.stateStep(dt);
    // Resolve overlap locally, including densely packed waves.
    const cells = new Map<number, Mob[]>(),
      gap = C.crowdGap;
    for (const m of this.mobs) {
      const key = Math.floor(m.x / gap) + Math.floor(m.y / gap) * 1024;
      for (const dx of [-1, 0, 1])
        for (const dy of [-1024, 0, 1024]) {
          const bucket = cells.get(key + dx + dy);
          if (!bucket) continue;
          for (const n of bucket) {
            const d = dist(m, n) || 0.01;
            if (d >= gap) continue;
            const k = ((gap - d) * 0.48) / d,
              x = (m.x - n.x) * k,
              y = (m.y - n.y) * k;
            m.x += x;
            m.y += y;
            n.x -= x;
            n.y -= y;
          }
        }
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(m);
    }
    this.mobs = this.mobs.filter((m) => {
      if (m.hp <= 0) {
        this.kills++;
        this.died(m);
        this.drop({ ...bound(m), id: m.id });
        this.defeated.push({ x: m.x, y: m.y, id: m.id, at: this.t });
        if (m.id >= 3) this.warning = undefined;
        if (m.elite) {
          this.coins += C.coins.elite * this.night("bounty");
          this.award();
        }
        if (m.id >= 3) this.coins += C.coins.boss;
        if (m.id === 3) {
          this.open = true;
          this.mend(C.bossHeal);
          this.award();
        }
        if (m.id === 4) this.won = true;
        return false;
      }
      const d = dist(m, this.p) || 1,
        info = C.enemies[m.id];
      if (d > C.cullDistance && !heavy(m)) return false;
      if (m.elite && d > C.elites.far) {
        const a = Math.random() * Math.PI * 2;
        m.x = this.p.x + Math.cos(a) * C.spawnRadius;
        m.y = this.p.y + Math.sin(a) * C.spawnRadius;
        m.born = this.t;
        return true;
      }
      if (this.has(m.still)) return true;
      if (m.id === 1 && this.dashStep(m, d)) {
        if (
          m.dash &&
          this.t >= m.dash.at &&
          dist(m, this.p) < bulk(m) + C.playerRadius
        )
          this.hurt(1, m, false, "พุ่งตัด", C.dash.damage);
        return true;
      }
      if (m.id === 2) this.poolStep(m, d);
      const k = Math.min(
        1,
        (dt *
          info[2] *
          (m.id < 3 ? Math.min(C.hasteMost, 1 + this.dusk * C.haste) : 1) *
          this.night("speed") *
          (this.has(m.soot) ? C.soot.speed : 1)) /
          d,
      );
      m.x += (this.p.x - m.x) * k;
      m.y += (this.p.y - m.y) * k;
      if (d < bulk(m) + C.playerRadius) this.hurt(m.id, m);
      if (m.id >= 3 && (!this.warning || this.t > this.warning.at + C.pulse))
        this.warning = { ...this.p, at: this.t + C.warning };
      if (
        m.id >= 3 &&
        this.warning &&
        this.t >= this.warning.at &&
        this.t - dt < this.warning.at &&
        dist(this.warning, this.p) < C.blast
      )
        this.hurt(m.id, m, true);
      return true;
    });
    if (this.t >= C.duration && !this.won && !this.cause) {
      this.cause = "หมอกกลืนตะเกียง";
      this.attack = "";
    }
  }
}
