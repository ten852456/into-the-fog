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
type Skill = ReturnType<typeof skill>;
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
};
type Hit = Point & {
  skill: number;
  from: Point;
  radius: number;
  color: string;
  time: number;
  line: boolean;
};
export class Run {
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
      this.skills.length < this.limit &&
      !this.skills.some((s) => s.id === id)
    )
      this.skills.push(skill(id));
  }
  spawn(id: number) {
    const a = Math.random() * Math.PI * 2,
      r = id >= 3 ? C.bossSpawn : C.spawnRadius;
    this.mobs.push({
      id,
      x: this.p.x + Math.cos(a) * r,
      y: this.p.y + Math.sin(a) * r,
      hp: C.enemies[id][1] * (id >= 3 ? 1 : 1 + this.t * C.growth),
      flash: 0,
    });
  }
  hurt(id: number) {
    if (this.immune > this.t) return;
    this.immune = this.t + C.iframes;
    this.hp -= C.enemies[id][3] / (1 + C.armorStep * this.stats[2]);
    if (this.hp <= 0) this.cause = C.enemies[id][0];
  }
  cast(s: Skill, echo = false) {
    const f = profile(s),
      p = { ...this.p };
    const targets = this.mobs
      .filter((m) => m.hp > 0 && dist(m, p) <= f.range)
      .sort((a, b) => dist(a, p) - dist(b, p));
    if ([2, 11].includes(s.id)) targets.reverse();
    if (f.range && !targets.length) return;
    if (!echo) {
      s.next = this.t + f.delay;
      for (let i = 1; i <= f.repeat; i++)
        this.pending.push({
          at: this.t + i * C.echoDelay,
          fn: () => this.cast(s, true),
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
        s.damage += Math.min(m.hp, d);
        m.hp -= d;
        if (s.id === 4) m.slow = this.t + C.sootSeconds;
        if (s.id === 10) m.mark = this.t + C.markSeconds;
        m.flash = this.t + C.flash;
        if (f.pull && !fire) {
          const k = 1 - (1 - C.pull) ** f.pull;
          m.x += (q.x + (p.x - q.x) * C.pullOffset - m.x) * k;
          m.y += (q.y + (p.y - q.y) * C.pullOffset - m.y) * k;
        }
      }
      if (!fire)
        for (let i = 1; i <= f.fire * C.burnTicks; i++)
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
    const clamp = (a: number) => Math.max(-C.arena, Math.min(C.arena, a));
    this.p.x = clamp(this.p.x + x * v);
    this.p.y = clamp(this.p.y + y * v);
    if (this.t >= C.mini && !this.mini) {
      this.spawn(3);
      this.mini = true;
    }
    if (this.t >= C.final && !this.final) {
      this.spawn(4);
      this.final = true;
    }
    if (this.next <= this.t) {
      const pack = this.t >= this.wave * C.wave ? C.pack : 1;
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
    this.mobs = this.mobs.filter((m) => {
      if (m.hp <= 0) {
        this.kills++;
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
      const k = Math.min(
        1,
        (dt * info[2] * ((m.slow ?? 0) > this.t ? C.sootSpeed : 1)) / d,
      );
      m.x += (this.p.x - m.x) * k;
      m.y += (this.p.y - m.y) * k;
      if (d < info[4] + C.playerRadius) this.hurt(m.id);
      if (m.id >= 3 && (!this.warning || this.t > this.warning.at + C.pulse))
        this.warning = { ...this.p, at: this.t + C.warning };
      if (
        m.id >= 3 &&
        this.warning &&
        this.t >= this.warning.at &&
        this.t - dt < this.warning.at &&
        dist(this.warning, this.p) < C.blast
      )
        this.hurt(m.id);
      return true;
    });
    if (this.t >= C.duration && !this.won && !this.cause)
      this.cause = "หมอกกลืนตะเกียง";
  }
}
