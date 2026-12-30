import { C } from "./config.ts";
export type Point = { x: number; y: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const skill = (id: number) => ({
  id,
  l: 1,
  r: [] as number[],
  damage: 0,
  next: 0,
});
export type Skill = ReturnType<typeof skill>;
export function compatible(s: Skill, r: number) {
  return (
    r >= 0 &&
    r < C.runes.length &&
    s.r.length < C.sockets &&
    !s.r.includes(r) &&
    !(r < 2 && !C.skills[s.id][5])
  );
}
export function socket(s: Skill, r: number) {
  if (compatible(s, r)) s.r.push(r);
}
// Innate effects stack with runes, including additional fire ticks and pulls.
export function profile(s: Skill) {
  const [, , , damage, delay, range, radius, color] = C.skills[s.id];
  const traits = C.runes;
  const { innate, mastery } = C;

  const [split, bounce, wide, fire, repeat, pull] = traits.map(
    (_, i) =>
      [...s.r, innate[s.id], s.l === C.maxLevel ? mastery[s.id] : -1].filter(
        (v) => v === i,
      ).length,
  );
  return {
    split,
    bounce,
    fire,
    repeat,
    pull,
    range,
    delay,
    color,
    radius: radius * C.wide ** wide,
    damage:
      damage *
      (1 + (s.l - 1) * C.levelGain) *
      C.split ** Number(s.r.includes(0)) *
      C.bounce ** Number(s.r.includes(1)) *
      C.wideDamage ** Number(s.r.includes(2)) *
      C.repeat ** Number(s.r.includes(4)),
  };
}
type Mob = Point & {
  id: number;
  hp: number;
  flash: number;
  slow?: number;
  mark?: number;
  born?: number;
  rest?: number;
  relic?: boolean;
  dash?: { from: Point; to: Point; at: number; end: number };
};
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
};
export function pairing(a: number, b: number) {
  return a < 0 || b < 0 || a === b ? -1 : a + b - 1;
}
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
  // One activation of the main trade's object.
  // With an angle it only reaches enemies inside the mirror's arc.
  release(
    q: Point,
    from: Point,
    radius: number,
    damage: number,
    slow = 0,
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
    const d = damage * (1 + this.stats[0] * C.powerStep) * this.toughness;
    for (const m of this.mobs) {
      if (m.hp <= 0 || dist(m, q) > radius + C.enemies[m.id][4]) continue;
      if (angle !== undefined) {
        const off = Math.atan2(m.y - q.y, m.x - q.x) - angle;
        if (
          dist(m, q) > C.enemies[m.id][4] * 2 &&
          Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > C.mirror.arc
        )
          continue;
      }
      this.relicDamage += Math.min(m.hp, d);
      total += Math.min(m.hp, d);
      this.numbers.push({ x: m.x, y: m.y, value: Math.round(d), at: this.t });
      m.hp -= d;
      m.relic = m.hp <= 0;
      m.flash = this.t + C.flash;
      if (slow) m.slow = this.t + slow;
    }
    return total;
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
  relicStep() {
    const { furnace, mirror, stamp } = C;
    if (this.path === 0 && this.charge >= furnace.need) {
      this.fullAt ||= this.t;
      if (this.t >= this.fullAt + furnace.hold) {
        this.charge = this.fullAt = 0;
        this.release(
          this.p,
          this.p,
          furnace.radius,
          furnace.damage,
          furnace.slow,
        );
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
            : (this.nearest(e, mirror.radius) ?? e.foe);
      const value = this.release(
        e,
        e,
        mirror.radius,
        mirror.damage *
          (1 + (this.level - 1) * mirror.level) *
          (e.strong ? mirror.block : 1),
        0,
        Math.atan2(aim.y - e.y, aim.x - e.x),
      );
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
        this.stampAt = this.t + stamp.every;
        this.pressed = this.t;
        this.release(
          this.marked,
          this.p,
          stamp.radius,
          stamp.damage * (1 + this.rank * stamp.grow),
        );
      }
    }
  }
  died(m: Mob) {
    if (
      this.path === 0 &&
      !m.relic &&
      dist(m, this.p) <= C.furnace.near &&
      this.charge < C.furnace.need
    )
      this.charge++;
    if (m === this.marked) {
      this.marked = undefined;
      this.rank = Math.min(C.stamp.cap, this.rank + 1);
      this.moveAt = this.t + C.stamp.move;
    }
  }
  // Regular enemies' health multiplier. The objects keep pace with it.
  get toughness() {
    return 1 + this.t * C.growth + this.dusk * C.tough;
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
      m.rest = this.t + c.rest * (0.8 + Math.random() * 0.4);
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
    this.hp = Math.min(C.hp, this.hp + C.heal);
    return true;
  }
  get decision() {
    if (this.path < 0 && this.t >= C.trade) return "trade";
    if (this.open && this.secondary < 0) return "secondary";
    if (this.free) return "free";
    if (this.queued) return "level";
    return "";
  }

  collected = 0;
  numbers: (Point & { value: number; at: number })[] = [];
  claimed = new Set<number>();
  hold = 0;
  free = false;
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
  eventStep(dt: number) {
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
    this.message = reward(i);
    this.until = this.t + 3;
    if (i === 0) this.hp = Math.min(C.hp, this.hp + C.map.heal);
    if (i === 1) {
      for (const m of this.mobs)
        if (m.id < 3 && dist(m, this.p) < C.map.blast) m.hp = 0;
      this.hits.push({
        ...this.p,
        from: { ...this.p },
        radius: C.map.blast,
        time: this.t,
        color: "#9df6ef",
        skill: 1,
        line: false,
      });
    }
    if (i === 2) this.free = true;
  }
  isSecond(id: number) {
    return this.secondary >= 0 && id === 3 + this.secondary * 3;
  }
  interval(s: Skill) {
    return C.skills[s.id][4] * (this.isSecond(s.id) ? C.secondaryRate : 1);
  }

  secondary = -1;
  get bonus() {
    return pairing(this.path, this.secondary);
  }
  chooseSecondary(id: number) {
    if (
      !this.open ||
      this.path < 0 ||
      this.secondary !== -1 ||
      id === this.path ||
      !C.paths[id] ||
      this.skills.some((s) => s.id === 3 + id * 3) ||
      this.skills.length >= C.slots
    )
      return false;
    this.secondary = id;
    this.skills.push(skill(3 + id * 3));
    return true;
  }
  advice() {
    const best = [...this.skills].sort((a, b) => b.damage - a.damage)[0];
    const name = C.skills[best.id][0];
    if (this.cause && this.stats[2] === 0)
      return "เก็บ " + name + " ไว้ แล้วเพิ่มความอึดก่อนเจอบอส";
    if (best.l < C.maxLevel)
      return (
        "เร่ง " + name + " ถึงระดับ " + C.maxLevel + " เพื่อ" + C.skills[best.id][2]
      );
    if (compatible(best, 2)) return "ใส่รูนวงกว้างให้ " + name + " เพื่อรับมือฝูงใหญ่";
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
  skills = [skill(0)];
  path = -1;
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
      this.skills.length <
        this.limit - Number(this.open && this.secondary < 0) &&
      !this.skills.some((s) => s.id === id)
    )
      this.skills.push(skill(id));
  }
  spawn(id: number) {
    const a = Math.random() * Math.PI * 2,
      r =
        id >= 3
          ? C.bossSpawn
          : this.t < C.xp.opening
            ? C.xp.openingRadius
            : C.spawnRadius;
    this.mobs.push({
      id,
      x: this.p.x + Math.cos(a) * r,
      y: this.p.y + Math.sin(a) * r,
      hp: C.enemies[id][1] * (id >= 3 ? 1 : this.toughness),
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
    if (this.immune > this.t || this.cause) return;
    if (this.path === 1 && this.t >= this.readyAt) {
      this.immune = this.t + C.iframes;
      this.readyAt = this.t + C.mirror.every;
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
      (1 + C.armorStep * this.stats[2]);
    if (this.hp <= 0) this.cause = this.source;
  }
  cast(s: Skill, echo = false, scale = 1) {
    const f = profile(s),
      p = { ...this.p };
    if (this.isSecond(s.id) && s.id === 3) f.radius = C.secondarySweep;
    f.damage *= scale;
    const targets = this.mobs
      .filter((m) => m.hp > 0 && dist(m, p) <= f.range)
      .sort((a, b) => dist(a, p) - dist(b, p));
    if ([2, 11].includes(s.id)) targets.reverse();
    if (f.range && !targets.length) return;
    if (!echo) {
      s.next = this.t + this.interval(s);
      for (
        let i = 1;
        i <= f.repeat + Number(this.bonus === 2 && (s.id === 9 || s.id === 11));
        i++
      )
        this.pending.push({
          at: this.t + i * C.echoDelay,
          fn: () => this.cast(s, true, i > f.repeat ? C.bonusEcho : 1),
        });
    }
    const strike = (from: Point, q: Point, fire = false) => {
      const line = !fire && [5, 9].includes(s.id),
        dx = q.x - from.x,
        dy = q.y - from.y;
      this.hits.push({
        ...q,
        skill: s.id,
        from,
        line,
        time: this.t,
        color: fire ? "#ff6633" : f.color,
        radius: f.radius,
      });
      for (const m of this.mobs) {
        const u = line
          ? Math.max(
              0,
              Math.min(
                1,
                ((m.x - from.x) * dx + (m.y - from.y) * dy) /
                  (dx * dx + dy * dy || 1),
              ),
            )
          : 1;
        if (
          dist(m, { x: from.x + u * dx, y: from.y + u * dy }) >
            f.radius + C.enemies[m.id][4] ||
          m.hp <= 0
        )
          continue;
        const d =
          f.damage * (1 + this.stats[0] * C.powerStep) * (fire ? C.burn : 1);
        const names = [C.skills[s.id][0], ...s.r.map((i) => "รูน" + C.runes[i])];
        if (
          (this.bonus === 0 && s.id === 6) ||
          (this.bonus === 1 && [9, 10].includes(s.id)) ||
          (this.bonus === 2 && [9, 11].includes(s.id))
        )
          names.push(C.bonuses[this.bonus]);
        for (const name of names)
          if (!this.seen.has(name)) {
            this.labels.push({
              x: m.x,
              y: m.y,
              text: name,
              until: this.t + C.firstUse,
            });
            this.seen.add(name);
          }
        s.damage += Math.min(m.hp, d);
        this.numbers.push({ x: m.x, y: m.y, value: Math.round(d), at: this.t });
        m.hp -= d;
        if (s.id === 4) m.slow = this.t + C.sootSeconds;
        if (s.id === 10 || (this.bonus === 1 && s.id === 9)) {
          m.mark = this.t + C.markSeconds;
          if (this.bonus === 1) {
            this.hits.push({
              x: m.x,
              y: m.y,
              from: { x: m.x, y: m.y },
              line: false,
              time: this.t,
              color: "#988d87",
              radius: C.sootRadius,
              skill: 4,
            });
            for (const nearby of this.mobs)
              if (dist(nearby, m) <= C.sootRadius)
                nearby.slow = this.t + C.sootSeconds;
          }
        }
        m.flash = this.t + C.flash;
        if (s.id === 1 && m.id < 3 && !fire && m.hp > 0) {
          const k = C.bellPush / (dist(m, p) || 1);
          m.x += (m.x - p.x) * k;
          m.y += (m.y - p.y) * k;
          // Ringing the bell also breaks a dash that is still being aimed.
          if (m.dash && this.t < m.dash.at) {
            m.dash = undefined;
            m.rest = this.t + C.dash.rest / 2;
          }
        }
        if (f.pull && !fire && m.id < 3) {
          // The brush gathers a crowd in front of you, never on top of you.
          const reach = dist(m, p) || 1,
            most = f.range ? 1 : Math.max(0, 1 - C.pullStop / reach),
            k = Math.min(most, 1 - (1 - C.pull) ** f.pull);
          m.x += (q.x + (p.x - q.x) * C.pullOffset - m.x) * k;
          m.y += (q.y + (p.y - q.y) * C.pullOffset - m.y) * k;
        }
      }
      if (!fire)
        for (
          let i = 1;
          i <= (f.fire + Number(this.bonus === 0 && s.id === 6)) * C.burnTicks;
          i++
        )
          this.pending.push({
            at: this.t + i * C.burnInterval,
            fn: () => strike(q, q, true),
          });
    };
    if (!f.range) strike(p, p);
    else
      for (const m of targets.splice(0, 1 + f.split)) {
        let q = { x: m.x, y: m.y };
        strike(p, q);
        if (s.id === 11) {
          const origin = q;
          this.pending.push({
            at: this.t + C.returnDelay,
            fn: () => {
              const marked = this.mobs.find(
                (v) => v.hp > 0 && (v.mark ?? 0) > this.t,
              );
              strike(
                origin,
                marked ? { x: marked.x, y: marked.y } : { ...this.p },
              );
            },
          });
        }
        for (let i = 0; i < f.bounce; i++) {
          const n = targets.findIndex((v) => dist(v, q) <= C.chain);
          if (n < 0) break;
          const [v] = targets.splice(n, 1);
          strike(q, (q = { x: v.x, y: v.y }));
        }
      }
  }
  step(dt: number, x: number, y: number) {
    this.t += dt;
    const v =
      (C.speed * (1 + C.speedStep * this.stats[1]) * dt) /
      Math.max(1, Math.hypot(x, y));
    const old = { ...this.p },
      heading = Math.atan2(this.velocity.y, this.velocity.x),
      walked = this.moving;
    this.p = bound({ x: this.p.x + x * v, y: this.p.y + y * v });
    this.moving = !!(x || y);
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
    this.pools = this.pools.filter((q) => this.t < q.until);
    for (const q of this.pools)
      if (this.t >= q.at && dist(q, this.p) < C.pool.radius)
        this.hurt(2, q, true, "น้ำเดือด", C.pool.damage);
    this.numbers = this.numbers.filter((v) => this.t - v.at < 0.53);
    this.sparks = this.sparks.filter((s) => {
      const d = dist(s, this.p);
      if (!s.pulling && d > C.xp.pull) return true;
      s.pulling = true;
      const k = Math.min(1, (dt * C.xp.velocity) / (d || 1));
      s.x += (this.p.x - s.x) * k;
      s.y += (this.p.y - s.y) * k;
      if (d * (1 - k) > C.xp.grab) return true;
      this.collected++;
      this.gain(worth(s));
      return false;
    });
    if (this.t >= this.nextSteam) {
      this.nextSteam += C.steam.interval;
      if (!this.mobs.some((m) => m.id >= 3))
        this.steam = { ...this.p, at: this.t + C.warning };
    }
    if (this.steam && this.t >= this.steam.at) {
      if (dist(this.steam, this.p) < C.blast) this.hurt(-1, this.steam, true);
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
    }
    if (this.next <= this.t) {
      const pack =
        this.t >= this.wave * C.wave
          ? Math.floor(C.pack + this.dusk * C.packGrowth)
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
        if (m.id === 3) {
          this.open = true;
          this.hp = Math.min(C.hp, this.hp + C.bossHeal);
        }
        if (m.id === 4) this.won = true;
        return false;
      }
      const d = dist(m, this.p) || 1,
        info = C.enemies[m.id];
      if (d > C.cullDistance && m.id < 3) return false;
      if (m.id === 1 && this.dashStep(m, d)) {
        if (
          m.dash &&
          this.t >= m.dash.at &&
          dist(m, this.p) < info[4] + C.playerRadius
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
          ((m.slow ?? 0) > this.t ? C.sootSpeed : 1)) /
          d,
      );
      m.x += (this.p.x - m.x) * k;
      m.y += (this.p.y - m.y) * k;
      if (d < info[4] + C.playerRadius) this.hurt(m.id, m);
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
