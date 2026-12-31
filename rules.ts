import { objects } from "./objects.ts";
import { firstSkill, shared, skillsOf } from "./trades.ts";
import { C, type Night } from "./config.ts";
import { T } from "./words.ts";
import {
  knows,
  star,
  LAMPS,
  VENTS,
  TRAMS,
  type Idea,
  type Stage,
  type Task,
} from "./stages.ts";
import { bare, change, find, memories, type Item, type Kit } from "./gear.ts";
export type Point = { x: number; y: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const skill = (id: number) => ({
  id,
  l: 1,
  r: [] as number[],
  damage: 0,
  next: 0,
  casts: 0,
  // Seconds kills have already taken off this wait.
  saved: 0,
  // Distance walked since the last cast, for the wide rune.
  walked: 0,
});
export type Skill = ReturnType<typeof skill>;
// Bound engines sit in the skill list too, numbered far after the skills.
export const ENGINE = 100;
export const isEngine = (s: { id: number }) => s.id >= ENGINE;
// The engine these two skills belong to, or -1.
export const pairOf = (a: number, b: number) =>
  C.engines.findIndex((e) => e.parts.includes(a) && e.parts.includes(b));
// Fire, bell, soot, shard, mark, none: what a hit brings with it.
export const validFind = (key: unknown) => {
  if (typeof key !== "string") return false;
  const p = /^p(\d+)-(\d)$/.exec(key);
  return p
    ? !!C.fits[Number(p[1])]?.includes(Number(p[2]))
    : /^(s[0-3]|r[0-5]|n[0-5]|a\d\d?|e\d\d?)$/.test(key);
};
export const FIRE = 0,
  BELL = 1,
  SOOT = 2,
  SHARD = 3,
  MARK = 4,
  NONE = 5;
// Empty when the rune fits, otherwise the reason it does not.
export function refusal(s: Skill, r: number) {
  if (!T.runes[r]) return T.noRune;
  if (isEngine(s)) return T.engineRune;
  if (!C.fits[s.id].includes(r)) return T.refuse[r];
  if (s.r.length >= C.sockets) return T.runeFull;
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
  const [damage, delay, range, radius, color] = C.skills[s.id],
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
    extra:
      Number([10, 15, 21].includes(s.id)) +
      Number(top && [0, 5, 7, 11, 13, 15, 18, 21, 25, 26].includes(s.id)),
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
  kind: "new" | "up" | "stat" | "heal" | "coins";
  id: number;
  // The rune picked together with a last level.
  rune?: number;
};
// Shapes of The Street Wakes.
export const WALL = 0,
  RING = 1,
  RIVERS = 2,
  STAMPEDE = 3;
export type Horde = Point & {
  kind: number;
  // Side it comes from, and when it is heard, starts and breaks up.
  angle: number;
  warned: number;
  at: number;
  until: number;
  // Ring: where the gap is and which way it drifts. Wall: where it is thin.
  gap: number;
  turn: number;
  waves: number;
  next: number;
};
export type March = {
  kind: number;
  until: number;
  vx: number;
  vy: number;
  // Ring: place from one edge of the gap to the other, and how far behind.
  place?: number;
  back?: number;
};
// A running engine. Each kind uses only the fields it needs.
export type Engine = {
  k: number;
  parts: number[];
  skill: Skill;
  since: number;
  next: number;
  angle: number;
  // Wheel: when it has to stop, and when it may turn again.
  hot: number;
  quiet: number;
  // Where the walker was, newest last.
  trail: (Point & { at: number })[];
  // Snow patches and candles.
  falls: (Point & { at: number; until: number; next: number })[];
  waves: (Point & { at: number; sharp: boolean; done: Set<Mob> })[];
  // The train's head, and whether it is on its way home.
  // The one on the puppet strings.
  puppet?: Mob;
  head?: Point & { to: Point; home: boolean; gone: number; done: Set<Mob> };
  // When each enemy may be touched again.
  hits: Map<Mob, number>;
};
export type Mob = Point & {
  // Where the picture is pushed to. Never changes where the enemy stands.
  kick?: { x: number; y: number; at: number; hold: number; squash: number };
  id: number;
  hp: number;
  // Health it walked in with.
  most?: number;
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
  // Umbrellas: open until this time. Suitcase contents: no more suitcases.
  shut?: number;
  inner?: boolean;
  // A boss from another district. The stage does not end with it.
  guest?: boolean;
  // One of the many. Weak, plain and quick to fall.
  small?: boolean;
  // A small scissors that dashes like the big ones.
  keen?: boolean;
  // How empty its hands are, from 0 to 1.
  poor?: number;
  // How far it leads the walker, and to which side it swings out.
  eager?: number;
  // Its own walking pace against its kind.
  pace?: number;
  side?: number;
  // Its place in a horde, until the shape breaks up.
  march?: March;
  // Throwing at someone who holds a spot: from how far, and when next.
  post?: { far: number; next: number };
  // A hard one that walks through the blows.
  brute?: boolean;
  // The skill that hit it last, and until when the tape has its measure.
  by?: number;
  sized?: number;
  // Gone into the coffin: nothing of it breaks on the street.
  taken?: boolean;
  // On a thread above the street, and what a fall from it is worth.
  hung?: { at: number; until: number; share: number; by: Skill | string };
  // Runs down a lane.
  runs?: boolean;
  // Leads its shift, and marks the ground.
  lead?: boolean;
  // Where it is heading, and when it looks again.
  way?: number;
  wayAt?: number;
  // Its shift is over.
  leaving?: boolean;
  // Speed of the last step, for the test drivers.
  vx?: number;
  vy?: number;
  dash?: { from: Point; to: Point; at: number; end: number };
};
export const boss = (id: number) => id === 3 || id === 4 || id === 8;
export const bulk = (m: { id: number; elite?: boolean; small?: boolean }) =>
  C.enemies[m.id][3] * (m.elite ? C.elites.size : m.small ? C.swarm.size : 1);
// Bosses and rune carriers are never pushed, pulled or stopped.
const heavy = (m: Mob) => boss(m.id) || !!m.elite;
type Spark = Point & {
  id: number;
  // EXP held. Left out means the plain value for that enemy.
  worth?: number;
  pulling?: boolean;
};
export const worth = (s: Spark) => s.worth ?? C.xp.values[s.id];
// Something found, lying in the street until walked over.
export type Loot = Point & {
  item?: Item;
  card?: number;
  at: number;
  pulling?: boolean;
};
export type Lamp = Point & { lit: number; hold: number; rest: number };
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
  // Cast at the top level: the picture changes shape with it.
  top?: boolean;
};
export type Zone = Point & {
  skill: Skill;
  radius: number;
  at: number;
  next: number;
  until: number;
  damage: number;
};
export const reward = (i: number) => T.gifts[i](C.map.heal);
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
  // Enemy number, or below 0 for the street: pipe, grate, tram. -9 is nothing.
  source = -9;
  attack: keyof typeof T.attacks | "" = "";
  // Eight ways clockwise from the right, then under your feet.
  direction = 8;
  moving = false;
  face: Face = "south";
  // Smoothed walking velocity and turning rate, read by scissors and pots.
  velocity = { x: 0, y: 0 };
  turn = 0;
  // Boiling water, and the small hot patches irons leave (`hot`).
  pools: (Point & {
    from: Point;
    at: number;
    until: number;
    hot?: boolean;
    // Thrown by one of the crowd: smaller, and gone as soon as it has landed.
    thrown?: boolean;
  })[] = [];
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
  // Something met for the first time in this run.
  meet(key: string) {
    this.seen.add(key);
  }
  // The object worked: worn things that answer to it.
  stir() {
    this.meet("relic");
    const quick = this.kit.lines[7];
    if (quick && this.t >= this.hurried) {
      this.hurried = this.t + 2;
      for (const s of this.skills) s.next -= quick;
      if (this.engine) this.engine.next -= quick;
    }
  }
  // The hand bell's waves: out from where it tolled, then back to the walker.
  tolls: (Point & {
    at: number;
    back: boolean;
    radius: number;
    done: Set<Mob>;
  })[] = [];
  get bellNeed() {
    return (
      ((this.is(3, 0) ? C.branch.full.need : C.bell.need) *
        (this.own(7) ? 0.7 : 1)) /
      this.tempo /
      (this.rushing ? 2 : 1)
    );
  }
  // Damage the watch has kept, and how often its hand comes round.
  stored = 0;
  get watchEvery() {
    const { quick, deep } = C.branch;
    return (
      ((this.is(4, 0)
        ? quick.every
        : this.is(4, 1)
          ? deep.every
          : C.watch.every) *
        (this.own(9) ? 1.2 : 1)) /
      this.tempo /
      (this.rushing ? 2 : 1)
    );
  }
  // How much of its health an enemy still has.
  health(m: Mob) {
    return m.hp / (m.most ?? m.hp);
  }
  // The coffin while it stands on the street, and who has just gone into it.
  coffin?: Point & { at: number; until: number; load: number };
  takings: (Point & { id: number; at: number; to?: Point })[] = [];
  tookAt = 0;
  get coffinCap() {
    const { shut, open } = C.branch;
    return Math.round(
      C.coffin.cap *
        (this.is(7, 0) ? shut.cap : this.is(7, 1) ? open.cap : 1) *
        (this.own(15) ? 0.75 : 1) *
        (this.engine?.k === 14 ? 0.7 : 1),
    );
  }
  get coffinTake() {
    return this.is(7, 1) ? C.branch.open.take : C.coffin.take;
  }
  get coffinStay() {
    return this.is(7, 1) ? C.branch.open.stay : C.coffin.stay;
  }
  // Whoever is weak enough goes in, and counts like any other that fell.
  takeIn(m: Mob, to?: Point) {
    this.takings.push({ x: m.x, y: m.y, id: m.id, at: this.t, to });
    this.relicDamage += m.hp;
    this.total += m.hp;
    m.taken = true;
    m.hp = 0;
    this.tookAt = this.t;
    this.charge += m.small ? 1 : C.coffin.big;
  }
  // The shuttle's beat, load and patience.
  get liftEvery() {
    return (
      ((this.is(6, 1) ? C.branch.cut.every : C.shuttle.every) *
        (this.own(13) ? 1.2 : 1)) /
      this.tempo /
      (this.rushing ? 2 : 1)
    );
  }
  get liftMost() {
    return (
      (this.is(6, 0) ? C.branch.more.most : C.shuttle.most) +
      (this.woken ? 3 : 0)
    );
  }
  get hangTime() {
    return this.is(6, 1) ? C.branch.cut.hang : C.shuttle.hang;
  }
  // Up on a thread. Giants, leaders and bosses only stop for a moment.
  hoist(m: Mob, seconds: number, share = 1, by: Skill | string = "relic") {
    if (m.hp <= 0 || m.hung) return false;
    if (heavy(m)) {
      m.still = Math.max(m.still ?? 0, this.t + C.shuttle.hold);
      return false;
    }
    m.hung = { at: this.t, until: this.t + seconds, share, by };
    m.march = m.dash = m.post = undefined;
    m.shut = 0;
    return true;
  }
  // The thread lets go over others, away from the walker.
  fell(m: Mob) {
    const { share, by } = m.hung!,
      c = C.shuttle;
    m.hung = undefined;
    let q: Mob | undefined;
    for (const v of this.mobs)
      if (v !== m && v.hp > 0 && !v.hung && dist(v, m) < c.reach)
        // The one that is farthest from the walker, so the near ground clears.
        if (!q || dist(v, this.p) > dist(q, this.p)) q = v;
    if (q) Object.assign(m, { x: q.x, y: q.y });
    if (this.is(6, 1)) this.gather(m, C.branch.cut.pull, 0);
    const worth =
      c.damage *
      (C.enemies[m.id][3] / 10) *
      (m.small ? 1 : c.big) *
      share *
      (this.is(6, 0) ? C.branch.more.damage : 1) *
      (this.own(13) ? 1.4 : 1);
    this.falls.push({ x: m.x, y: m.y, at: this.t, size: bulk(m) });
    const land = (v: Mob, k: number) => {
      if (by === "relic") this.touchRelic(v, worth * k, BELL);
      else if (typeof by !== "string") {
        this.deal(v, worth * k * this.keep ** 0.5, by);
        this.affect(v, BELL, worth * k, by);
      }
    };
    for (const v of this.around(m, c.radius))
      if (v !== m && !v.hung) {
        land(v, 1);
        if (v.hp > 0) this.shove(v, c.push, this.p);
      }
    land(m, 0.6);
  }
  // Where somebody has just come down, for the picture only.
  falls: (Point & { at: number; size: number })[] = [];
  // Lamps that stand, oldest first, and who is caught in a line between two.
  posts: (Point & { at: number; until: number })[] = [];
  held = new Set<Mob>();
  singed = new Map<Mob, number>();
  get postMost() {
    return C.poles.most + Number(this.own(11));
  }
  get postLast() {
    return this.is(5, 1) ? C.branch.burst.last : C.poles.last;
  }
  // Pairs of lamps that are joined right now.
  get lines(): [Point, Point][] {
    const p = this.posts,
      { closed } = C.branch,
      out: [Point, Point][] = [];
    for (let i = 1; i < p.length; i++)
      if (dist(p[i - 1], p[i]) < C.poles.link) out.push([p[i - 1], p[i]]);
    if (
      this.is(5, 0) &&
      p.length > 2 &&
      dist(p[0], p.at(-1)!) < C.poles.link * closed.link
    )
      out.push([p.at(-1)!, p[0]]);
    return out;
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
    this.stir();
    this.bursts.push({
      x: q.x,
      y: q.y,
      from: { x: from.x, y: from.y },
      // Numbers above 2 are reactions, so later trades count downwards.
      kind: this.path > 2 ? -this.path : this.path,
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
  hurried = 0;
  touchRelic(m: Mob, damage: number, touch: number) {
    const d = this.deal(m, damage * this.keep, "relic");
    m.relic = m.hp <= 0;
    this.affect(m, touch, damage * this.keep);
    return d;
  }
  // Every point of damage in the game passes through here.
  // `by` is a skill, "relic", "react", or the name of something worn or found.
  deal(m: Mob, amount: number, by: Skill | string) {
    const b = C.branch,
      own = by === "relic" || by === "react",
      worn = typeof by === "string" && !own;
    if (!worn) amount *= this.force;
    if (this.stage && this.branch < 0 && !worn)
      amount *= C.storyDamage[this.path] ?? 1;
    let boost = own ? this.kit.object : this.kit.damage;
    if (by === "relic") {
      boost *= 1 + this.kit.lines[9] / 100;
      if (this.woken) amount *= C.woken.power;
      amount *= 1 + this.boon("object");
    }
    let d = amount * (1 + this.stats[0] * C.powerStep) * boost;
    if (this.sheltered(m)) d *= C.canopy.guard;
    // The clock's card: what stands still takes heavy soot blows harder.
    if (
      typeof by !== "string" &&
      (by.id === 2 || by.id === 3) &&
      this.has(m.still) &&
      this.worn(3)
    )
      d *= 1.4;
    if (this.is(0, 0) && dist(m, this.p) < b.ember.near) d *= 1 + b.ember.bonus;
    if (this.is(2, 0) && m === this.marked) d *= 1 + b.hunt.bonus;
    if (m.doors) d *= C.doors.guard;
    const real = Math.max(0, Math.min(m.hp, d));
    if (by === "relic") this.relicDamage += real;
    else if (by === "react") this.reactDamage += real;
    else if (typeof by === "string")
      this.extra[by] = (this.extra[by] ?? 0) + real;
    else {
      by.damage += real;
      m.by = by.id;
    }
    this.total += real;
    // Part of it that only lasting gear and levels brought.
    if (by !== street) this.lasting += worn ? real : real * (1 - 1 / boost);
    this.numbers.push({ x: m.x, y: m.y, value: Math.round(d), at: this.t });
    m.hp -= d;
    objects[this.path]?.dealt?.(this, m, real, by);
    m.flash = this.t + C.flash;
    this.blows.push({ m, by, real });
    return real;
  }
  // How long nothing has touched the walker, from 0 to 1. One hit and it is gone.
  get clean() {
    return this.stage
      ? Math.min(1, (this.t - this.stung) / C.brisk.clean.seconds)
      : 0;
  }
  get briskMost() {
    return C.brisk.most + C.brisk.clean.more * this.clean;
  }
  // Kills bring skills back sooner, up to a firm share of each wait. Engines
  // keep their own time.
  hasten(seconds: number, only: readonly Skill[] = this.skills) {
    for (const s of only) {
      if (isEngine(s)) continue;
      const x = Math.min(
        seconds,
        this.briskMost * this.interval(s) - s.saved,
        s.next - this.t,
      );
      if (x <= 0) continue;
      s.next -= x;
      s.saved += x;
    }
  }
  // How much of that is used up, for the objects that show it as a level.
  get hastened() {
    let n = 0,
      sum = 0;
    for (const s of this.skills)
      if (!isEngine(s) && s.next > this.t) {
        n++;
        sum += s.saved / (this.briskMost * this.interval(s));
      }
    return n ? Math.min(1, sum / n) : 0;
  }
  // Kills counted towards the object's next jump, and when it last jumped.
  counted = 0;
  jumped = -9;
  // Which side the bell hangs to.
  swung = false;
  // Counts a kill. True when `each` are full.
  beat(each: number, m: Mob) {
    this.counted += m.small ? 1 : 3;
    if (this.counted < each) return false;
    this.counted = 0;
    this.jumped = this.t;
    return true;
  }
  // What an object with its own clock has already been given this round.
  lent = 0;
  lend(share: number) {
    const x = Math.min(share, this.briskMost - this.lent);
    this.lent += x;
    return x;
  }
  // This step's blows and swings, for sound and picture only.
  blows: { m: Mob; by: Skill | string; real: number }[] = [];
  swings: { skill: number; angle: number; at: number }[] = [];
  extra: Record<string, number> = {};
  total = 0;
  lasting = 0;
  // Under an open umbrella, its own or a neighbour's.
  sheltered(m: Mob) {
    return this.canopies.some((u) => u.hp > 0 && dist(u, m) <= C.canopy.radius);
  }
  canopies: Mob[] = [];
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
  // Everything the player has met so far, from the save, and what is new.
  // Keys: s state, r reaction, n rune, p skill and rune, a attack.
  known = new Set<string>();
  news: (Point & { key: string; at: number })[] = [];
  discover(key: string, at: Point) {
    if (this.known.has(key)) return;
    this.known.add(key);
    this.news.push({ x: at.x, y: at.y, key, at: this.t });
  }
  // Plain state changes. These never start a reaction.
  ignite(m: Mob, damage: number, by?: Skill) {
    if (!this.has(m.burn)) m.burnAt = this.t + C.burn.every;
    m.burnHit = Math.max(this.has(m.burn) ? (m.burnHit ?? 0) : 0, damage);
    m.burnBy = by;
    m.burn = this.t + C.burn.seconds * this.night("burn");
    this.discover("s0", m);
  }
  smear(m: Mob) {
    m.soot = this.t + C.soot.seconds;
    this.discover("s1", m);
  }
  seal(m: Mob) {
    m.mark = this.t + C.mark.seconds;
    this.discover("s2", m);
  }
  split(m: Mob) {
    m.crack = this.t + C.crack.seconds;
    this.discover("s3", m);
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
    this.discover("r" + kind, m);
    this.bursts.push({
      x: m.x,
      y: m.y,
      from: { x: m.x, y: m.y },
      kind: 3 + kind,
      at: this.t,
      radius,
    });
    if (m.doors && !--m.doors) this.opened(m);
    // A reaction also blows an umbrella shut.
    if (this.has(m.shut)) m.shut = 0;
  }
  opened(m: Mob) {
    m.doors = 0;
    this.meet("open");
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
    this.discover("r3", q);
  }
  // Fire touching the cloud sets all of it off.
  light(q: Point) {
    const c = this.cloud;
    if (!c || dist(c, q) > c.radius) return;
    this.cloud = undefined;
    this.recent++;
    this.reactions++;
    this.discover("r0", c);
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
    return this.path >= 0 && this.t >= C.wake && this.can("wake");
  }
  // Current numbers of the object, after waking and the branch.
  get furnaceNeed() {
    if (this.rushing) return C.furnace.need / 2;
    const k = (this.own(1) ? 0.7 : 1) / this.tempo;
    if (this.path !== 0 || this.branch < 0)
      return Math.ceil(C.furnace.need * k);
    return Math.ceil(C.branch[this.branch ? "sooty" : "ember"].need * k);
  }
  // Wearing the trade's own piece number i.
  own(i: number) {
    return this.kit.owns.includes(i);
  }
  get blockEvery() {
    return (
      ((this.is(1, 0) ? C.branch.guard.every : C.mirror.every) *
        (this.own(3) ? 0.65 : 1) *
        (this.stage ? 1 : C.free.block)) /
      this.tempo
    );
  }
  // How much faster the object works.
  get tempo() {
    return 1 + this.boon("valve");
  }
  get rankCap() {
    return this.is(2, 0) ? C.branch.hunt.cap : C.stamp.cap;
  }
  relicStep(dt = 1 / 60) {
    objects[this.path]?.step(this, dt);
  }
  presses = 0;
  died(m: Mob) {
    this.wornDeath(m);
    objects[this.path]?.died?.(this, m);
  }
  // Regular enemies' health multiplier. The objects keep pace with it.
  get toughness() {
    return (
      (1 +
        this.t * C.growth +
        this.dusk * C.tough * (this.stage ? C.swarm.tough : 1)) *
      this.night("health")
    );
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
  // Whether this stage already taught an idea. The free mode has them all.
  can(idea: Idea) {
    return (
      !this.stage ||
      this.veteran ||
      knows(Math.max(this.stage.level, this.reach), idea)
    );
  }
  // Returns true while a scissors aims or dashes and must not walk normally.
  dashStep(m: Mob, d: number, c: typeof C.dash = C.dash) {
    if (!m.dash) {
      if (
        (this.t < c.start && !this.camped) ||
        this.t < (m.rest ?? 0) ||
        d > c.near ||
        d < c.min ||
        this.mobs.filter((n) => n.dash).length >=
          (this.stage && m.id === 1
            ? Math.min(C.swarm.lanes, this.most(c) + 1)
            : this.most(c)) +
            (this.camped > 6 ? 1 : 0)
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
      this.discover(m.id === 8 ? "a7" : "a0", m);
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
      (this.t < c.start && !this.camped) ||
      this.t < (m.rest ?? 0) ||
      d > c.near ||
      d < c.min ||
      this.t < this.nextPool ||
      this.pools.filter((q) => !q.hot && !q.thrown).length >= this.most(c)
    )
      return;
    const q = this.ahead(c.windup),
      wide = Math.random() * Math.PI * 2,
      off = this.moving ? Math.random() * c.scatter : 0;
    q.x += Math.cos(wide) * off;
    q.y += Math.sin(wide) * off;
    // Leave gaps between puddles so there is always a way out.
    if (this.pools.some((v) => dist(v, q) < c.radius * 1.5)) return;
    const held = this.camped > 0;
    m.rest =
      this.t + (held ? C.camp.pot : c.rest) * (0.8 + Math.random() * 0.4);
    this.nextPool =
      this.t + (held ? C.camp.pot : this.stage ? C.swarm.splash : c.gap);
    this.pools.push({
      ...q,
      from: { x: m.x, y: m.y },
      at: this.t + c.windup,
      until: this.t + c.windup + c.seconds,
    });
    this.discover("a1", q);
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
    this.mend(C.heal * (this.stage ? C.swarm.heal : 1));
    return true;
  }
  mend(amount: number) {
    const less = (this.kit.lines[5] ? 0.7 : 1) * (1 - this.flaw("thin"));
    this.hp = Math.min(this.full, this.hp + amount * this.night("heal") * less);
  }
  // Most health this walker can have.
  get full() {
    return C.hp * this.kit.hp;
  }
  // Number from tonight's event, or 1 when it does not touch this.
  night(k: Exclude<keyof Night, "name" | "bad" | "good" | "cost">, none = 1) {
    return C.nights[this.tonight]?.[k] ?? none;
  }
  get decision() {
    if (this.finds.length) return "gear";
    if (this.open && this.branch < 0 && this.path >= 0 && this.can("branch"))
      return "branch";
    if (this.bargain) return "risk";
    if (this.embers) return "stoke";
    if (this.bindable.length) return "bind";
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
  // Skill levels still missing, and those plus the skills still to be met.
  get missing() {
    return (
      (C.slots - this.skills.length) * (C.maxLevel - C.freshLevel) +
      this.skills.reduce((n, s) => n + C.maxLevel - s.l, 0)
    );
  }
  get unfinished() {
    return C.slots - this.skills.length + this.missing;
  }
  // The other skill an upgrade lifts along: the weakest one below the top.
  partner(id: number) {
    return this.skills
      .filter((s) => s.id !== id && s.l < C.maxLevel)
      .sort((a, b) => a.l - b.l)[0];
  }
  get runed() {
    return this.skills.filter((s) => s.r.length || isEngine(s)).length;
  }
  // Engines whose two skills are both finished. Asked once in a run.
  get bindable() {
    if (this.engine || this.apart || this.t < C.bind || !this.can("bind"))
      return [];
    return C.engines.flatMap((e, k) =>
      e.path === this.path && e.parts.every((id) => this.finished(id))
        ? [k]
        : [],
    );
  }
  finished(id: number) {
    return this.skills.some((s) => s.id === id && s.l === C.maxLevel);
  }
  // Skills that belong together and are both carried. For the scripted players:
  // nothing on screen tells which these are.
  get couples() {
    return C.engines.flatMap(({ path, parts }, k) =>
      path === this.path &&
      parts.every((id) => this.skills.some((s) => s.id === id))
        ? [{ k, parts, ready: parts.every((id) => this.finished(id)) }]
        : [],
    );
  }
  // The very last level waits for the late hour, so no build is done too soon.
  get waiting() {
    return (
      this.skills.length === C.slots &&
      this.missing > 0 &&
      this.missing <= 2 &&
      this.t < C.bind
    );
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
      this.skills.length < this.limit ? this.unmet : [],
    ).map((id): Card => ({ kind: "new", id }));
    const ups = shuffle(
      this.waiting ? [] : this.skills.filter((s) => s.l < C.maxLevel),
    ).map((s): Card => ({ kind: "up", id: s.id }));
    const stats = [0, 1, 2]
      .filter((i) => this.stats[i] < C.statCap)
      .sort((a, b) => this.stats[a] - this.stats[b])
      .map((id): Card => ({ kind: "stat", id }));
    const spare = (["heal", "coins"] as const).map((kind): Card => ({
      kind,
      id: 0,
    }));
    // One new skill at least while a slot is empty, and a stat every other level.
    const first = [...fresh.splice(0, 1), ...ups.splice(0, 1)],
      rest = shuffle([...fresh, ...ups]);
    if (this.choice % 2 && stats.length) rest.unshift(stats.shift()!);
    return [...first, ...rest, ...stats, ...spare].slice(0, 3);
  }
  // Those not carried yet. What went into an engine does not come back.
  get unmet() {
    return this.pool.filter(
      (i) =>
        !this.skills.some((s) => s.id === i) && !this.engine?.parts.includes(i),
    );
  }
  // Skills this run can still meet: three shared ones and three of the trade.
  get pool() {
    return [...shared, ...skillsOf(this.path)];
  }
  take(c: Card) {
    if (!this.claim()) return false;
    if (c.kind === "new") this.learn(c.id);
    if (c.kind === "up") {
      if (c.rune !== undefined && C.fits[c.id].includes(c.rune))
        this.fate[c.id] = c.rune;
      const also = this.partner(c.id);
      for (const s of [this.skills.find((s) => s.id === c.id), also])
        if (s) {
          s.l = Math.min(C.maxLevel, s.l + 1);
          this.crown(s);
        }
    }
    if (c.kind === "stat") this.stats[c.id] = C.statCap;
    if (c.kind === "heal") this.mend(C.spare.heal);
    if (c.kind === "coins") this.coins += C.spare.coins;
    if (!this.unfinished) this.spike("cap");
    return true;
  }
  // Whether the next level of this skill is its last and brings a rune.
  crowns(id: number) {
    const s = this.skills.find((s) => s.id === id);
    return !!s && s.l === C.maxLevel - 1 && !s.r.length && this.can("rune");
  }
  // A finished skill brings its rune by itself. Which one is settled the first
  // time it is asked, so its card can show it.
  fate: Record<number, number> = {};
  runeOf(id: number) {
    const fits = C.fits[id];
    return (this.fate[id] ??= fits[Math.floor(Math.random() * fits.length)]);
  }
  crown(s: Skill) {
    if (s.l === C.maxLevel && !s.r.length && this.can("rune"))
      socket(s, this.runeOf(s.id));
  }
  // Embers wait for a choice. They come from giants, visiting bosses, the post
  // office and the bargain, and only so many fit into one object.
  embers = 0;
  cinders: {
    k: number;
    left: number;
    need: number;
    at: number;
    gone?: number;
  }[] = [];
  award() {
    if (!this.can("rune")) return;
    const ward = this.night("ward", 0);
    if (ward) this.ward = Math.max(this.ward, this.t + ward);
    if (
      this.path >= 0 &&
      this.cinders.length + this.embers <
        (this.stage ? C.stoke.stage : C.stoke.free)
    )
      this.embers++;
    else {
      this.coins += C.coins.rune;
      this.say(T.say.stoked(C.coins.rune), "coin", "+" + C.coins.rune);
    }
  }
  // Three it does not hold yet. The same three until one is taken.
  tray: number[] = [];
  get cinderCards() {
    if (!this.tray.length)
      this.tray = C.cinders
        .map((_, k) => ({ k, n: Math.random() }))
        .filter(({ k }) => !this.cinders.some((c) => c.k === k))
        .sort((a, b) => a.n - b.n)
        .slice(0, 3)
        .map(({ k }) => k);
    return this.tray;
  }
  stoke(k: number) {
    if (!this.embers || !this.cinderCards.includes(k)) return false;
    const need = C.stoke.burn[this.path] ?? 3;
    this.embers--;
    this.tray = [];
    this.cinders.push({ k, left: need, need, at: this.t });
    return true;
  }
  // The object worked once more. Its flaws are that much closer to gone.
  burnt?: Point & { k: number; at: number };
  temper() {
    for (const c of this.cinders) {
      if (!c.left || --c.left) continue;
      c.gone = this.t;
      this.burnt = { ...this.p, k: c.k, at: this.t };
      this.say(T.say.burnt(T.cinders[c.k].flaw), "cinder" + c.k, "✓");
    }
  }
  // What a cinder gives, or 0. A flaw only counts while it is still there.
  boon(key: string): number {
    for (const c of this.cinders) {
      const v = C.cinders[c.k][key];
      if (v) return v;
    }
    return 0;
  }
  flaw(key: string): number {
    for (const c of this.cinders) {
      const v = c.left && C.cinders[c.k][key];
      if (v) return v;
    }
    return 0;
  }
  // `sign` and `amount` are what the screen shows. The sentence is for readers
  // of the screen by ear.
  say(text: string, sign = "", amount = "") {
    this.message = text;
    this.sign = sign;
    this.amount = amount;
    this.until = this.t + 3;
  }
  // Two skills become one engine, and the second slot is free again.
  bind(k: number) {
    if (!this.bindable.includes(k)) return false;
    const { parts } = C.engines[k],
      [a, b] = parts.map((id) => this.skills.find((s) => s.id === id)!),
      made = skill(ENGINE + k);
    made.l = C.maxLevel;
    made.damage = 0;
    this.scrapped = [a, b];
    this.skills = this.skills
      .filter((s) => s !== b)
      .map((s) => (s === a ? made : s));
    this.engine = {
      k,
      parts,
      skill: made,
      since: this.t,
      next: this.t + 0.4,
      angle: 0,
      hot: this.t + (C.engines[k].run ?? 0),
      quiet: 0,
      trail: [],
      falls: [],
      waves: [],
      hits: new Map(),
    };
    // Its name is on the big sign already, so it is no news.
    this.known.add("e" + k);
    this.spike("bind");
    return true;
  }
  // Keeping both skills is an answer too, and it is final.
  leave() {
    this.apart = true;
  }
  choosePath(branch: number) {
    if (!this.open || this.branch >= 0 || !T.branches[this.path]?.[branch])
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
    this.say(T.say.bargain, "giant", "!");
  }
  // Coins to keep once the run is over.
  get purse() {
    if (this.stage) return this.coins + this.count * C.coins.kill;
    return Math.round(
      (this.coins +
        this.kills * C.coins.kill +
        (this.won && !this.cause ? C.coins.win : 0)) *
        this.night("coins"),
    );
  }

  collected = 0;
  // Kills weighed by size, for coins and objects.
  count = 0;
  // How hard the walker is cutting through, from 0 to 1. Fades by itself.
  rush = 0;
  numbers: (Point & { value: number; at: number })[] = [];
  claimed = new Set<number>();
  hold = 0;
  bargain = false;
  coins = 0;
  ward = 0;
  branch = -1;
  engine?: Engine;
  apart = false;
  // The two skills that went into the engine, for the damage list.
  scrapped: Skill[] = [];
  message = "";
  sign = "";
  amount = "";
  until = 0;
  seen = new Set<string>();
  defeated: (Point & { id: number; at: number })[] = [];
  get event() {
    if (this.stage) return -1;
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
      !this.stage &&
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
        if (!boss(m.id) && dist(m, this.p) < C.map.blast && !m.elite) m.hp = 0;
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
  p = { x: 0, y: 0 };
  hp = C.hp;
  t = 0;
  kills = 0;
  stats = [0, 0, 0];
  skills: Skill[];
  path: number;
  tonight: number;
  stage?: Stage;
  kit: Kit;
  // Knows every idea already, from the free mode or an older save.
  veteran = false;
  constructor(
    path = -1,
    start = firstSkill(path),
    night = -1,
    stage?: Stage,
    kit: Kit = bare,
  ) {
    this.path = path;
    this.skills = [skill(start)];
    this.tonight = night;
    this.stage = stage;
    this.kit = kit;
    this.hp = this.full;
    if (stage?.rules.includes(LAMPS))
      this.lamps = C.rules.lamps.spots.map(([x, y]) => ({
        x,
        y,
        lit: 0,
        hold: 0,
        rest: 0,
      }));
  }
  // Put on something found during the run.
  wear(kit: Kit) {
    const before = this.full;
    this.kit = kit;
    this.hp = Math.min(this.full, this.hp + Math.max(0, this.full - before));
  }
  open = false;
  won = false;
  wonAt = 0;
  // One More Street: how many were started after the clear, and when this ends.
  street = 0;
  streetEnd = 0;
  get canGoOn() {
    return (
      !!this.stage &&
      this.won &&
      !this.cause &&
      this.street < C.more.most &&
      this.can("street")
    );
  }
  goOn() {
    if (!this.canGoOn) return false;
    this.street++;
    this.streetEnd = this.t + C.more.seconds;
    // The way there is empty: nothing stands on top of the walker at the start.
    this.mobs = this.mobs.filter((m) => dist(m, this.p) > 240);
    this.warning = this.steam = undefined;
    this.puddles = [];
    if (this.street === 1)
      for (let i = 0; i < C.more.rain.puddles; i++) {
        const a = Math.random() * Math.PI * 2,
          d = 90 + Math.random() * C.more.rain.reach;
        this.puddles.push({
          ...bound({
            x: this.p.x + Math.cos(a) * d,
            y: this.p.y + Math.sin(a) * d,
          }),
          r: 46 + Math.random() * 30,
        });
      }
    for (let i = 0; i < this.alley!.giants; i++)
      this.pending.push({
        at: this.t + 8 + i * 12,
        fn: () => void this.spawn(this.newcomer(), true),
      });
    return true;
  }
  // How dangerous the next street looks, from 1 to 5. Follows how often each
  // was survived with much, half and little health (career.mjs, STREET=3).
  get peril() {
    const h = this.hp / this.full;
    return h < 0.4 ? 5 : ((h < 0.7 ? [3, 3, 4] : [1, 2, 2])[this.street] ?? 5);
  }
  // Wide, flat puddles of the first street. Only enemies mind the water.
  puddles: (Point & { r: number })[] = [];
  wading(m: Point) {
    return this.puddles.some(
      (q) => ((m.x - q.x) / q.r) ** 2 + ((m.y - q.y) / (q.r * 0.55)) ** 2 < 1,
    );
  }
  // The gust now, from -1 to 1. It swells and drops, and turns each time.
  get wind() {
    if (this.street !== 1) return 0;
    const c = C.more.rain,
      t = this.t - (this.streetEnd - C.more.seconds),
      u = (t % c.every) - (c.every - c.blow);
    return u < 0
      ? 0
      : Math.sin((u / c.blow) * Math.PI) *
          (Math.floor(t / c.every) % 2 ? -1 : 1);
  }
  // What makes the street being walked different from the others.
  get alley() {
    return C.more.kinds[this.street - 1];
  }
  // Highest stage this save has reached. Old stages use what was learned later.
  reach = 0;
  // A story stage ends when its boss falls, others when time runs out.
  get done() {
    if (this.street) return this.t >= this.streetEnd;
    if (this.stage && this.stage.boss >= 0)
      return this.won && this.t >= this.wonAt + C.victory;
    return this.t >= C.duration;
  }
  cause: "" | "hit" | "fog" | "left" = "";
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
      // The slot an engine freed is filled in one go: its skill comes finished,
      // with a rune, so binding never asks for more choices than it saves.
      this.skills.push(
        this.engine
          ? {
              ...skill(id),
              l: C.maxLevel,
              r: this.can("rune") ? [this.runeOf(id)] : [],
            }
          : { ...skill(id), l: C.freshLevel },
      );
  }
  // What a level could bring now, leaving out ready-made extras. Two skills
  // left to raise are one choice, because one card lifts both.
  get options(): Card[] {
    const low = this.waiting ? [] : this.skills.filter((s) => s.l < C.maxLevel),
      fresh = this.skills.length < this.limit ? this.unmet : [];
    return [
      ...fresh.map((id): Card => ({ kind: "new", id })),
      ...low
        .slice(low.length <= 2 ? low.length - 1 : 0)
        .map((s): Card => ({ kind: "up", id: s.id })),
      ...this.stats.flatMap((n, id): Card[] =>
        n < C.statCap ? [{ kind: "stat", id }] : [],
      ),
    ];
  }
  // Levels with one thing left, or nothing, are paid without stopping the run.
  treats = 0;
  treat() {
    while (this.queued) {
      const [only, more] = this.options;
      if (more) return;
      const hurt = this.hp < this.full * C.spare.hurt,
        card = only ?? { kind: hurt ? "heal" : "coins", id: 0 };
      this.say(
        card.kind === "heal"
          ? T.say.healed(C.spare.heal)
          : card.kind === "coins"
            ? T.say.paid(C.spare.coins)
            : T.say.maxed(
                card.kind === "stat" ? T.stats[card.id] : T.skills[card.id][0],
              ),
        {
          heal: "heart",
          coins: "coin",
          stat: "stat" + card.id,
          up: "skill" + card.id,
          new: "skill" + card.id,
        }[card.kind],
        {
          heal: "+" + C.spare.heal,
          coins: "+" + C.spare.coins,
          stat: "▲",
          up: "▲",
          new: "▲",
        }[card.kind],
      );
      this.take(card);
      this.treats++;
    }
  }
  carriers = 0;
  // Which enemy walks in next, among those that have appeared so far.
  newcomer() {
    // Strangers from the other districts turn up on the later streets.
    if (this.alley && Math.random() < this.alley.guests) {
      const known = this.stage!.foes.map(([id]) => id),
        away = [0, 1, 2, 5, 6, 7].filter((id) => !known.includes(id));
      if (away.length) return away[Math.floor(Math.random() * away.length)];
    }
    const crew = this.crew;
    if (crew) {
      let at =
        Math.random() *
        crew.reduce(
          (n, id, i) => n + C.swarm.mix[id] * (i ? 1 : C.swarm.first),
          0,
        );
      return (
        crew.find(
          (id, i) => (at -= C.swarm.mix[id] * (i ? 1 : C.swarm.first)) < 0,
        ) ?? crew[0]
      );
    }
    const open = this.stage
      ? this.stage.foes
          .filter(([, from]) => from * C.duration <= this.t)
          .map(([id, , some]) => [id, some ?? C.swarm.mix[id]])
      : C.unlockTypes.flatMap((t, i) => (t <= this.t ? [[i, 1]] : []));
    let at = Math.random() * open.reduce((n, [, w]) => n + w, 0);
    return (open.find(([, w]) => (at -= w) < 0) ?? open[0])[0];
  }
  // A few of the many, close together. Often from where the walker is going.
  troop() {
    const c = C.swarm,
      [least, most] = c.pack,
      calm = this.stage!.level === 0 && this.t < c.lesson,
      n = calm ? 1 : least + Math.floor(Math.random() * (most - least + 1)),
      speed = Math.hypot(this.velocity.x, this.velocity.y),
      a =
        speed > 40 && this.loiter < 0.5 && Math.random() < c.ahead
          ? Math.atan2(this.velocity.y, this.velocity.x) +
            (Math.random() - 0.5) * 1.9
          : Math.random() * Math.PI * 2;
    for (let i = 0; i < n && this.mobs.length < c.cap; i++) {
      const m = this.spawn(this.newcomer(), false, a);
      if (!calm) this.shrink(m);
      if (i) {
        m.x += Math.random() * 90 - 45;
        m.y += Math.random() * 90 - 45;
      }
    }
  }
  // Most of a troop are small. The first scissors of a run is always full size.
  shrink(m: Mob, all = false) {
    if (m.elite || boss(m.id)) return;
    if (!all && Math.random() >= C.swarm.small) return;
    m.small = true;
    m.keen = m.id === 1 && Math.random() < C.swarm.keen;
    // Quick by its own measure, but never as fast as a walker.
    m.pace = Math.min(
      C.swarm.fastest / C.enemies[m.id][1],
      C.swarm.pace[0] + Math.random() ** 1.5 * C.swarm.pace[1],
    );
    // Those drawn by someone who stays put are tougher and carry little.
    m.poor = this.loiter;
    m.hp = m.most = m.hp * C.swarm.health * (1 + this.loiter * C.swarm.grim);
  }
  // The street gathers round whoever stays in one place. A slow average of
  // where the walker has been, and how far it strays from there.
  haunt = { x: 0, y: 0 };
  strays = 200;
  get loiter() {
    const [near, far] = C.swarm.stay;
    return Math.max(0, Math.min(1, (far - this.strays) / (far - near)));
  }
  // Seconds on the same spot, counted from the end of the calm start.
  anchor = { x: 0, y: 0 };
  nextBrute = 0;
  nextStab = 0;
  get camped() {
    const c = C.camp;
    return this.stage && this.t > c.calm
      ? Math.max(0, this.t - Math.max(c.calm - c.from, this.stood) - c.from)
      : 0;
  }
  stood = 0;
  // How far this walker's own blows reach without moving.
  get grasp() {
    return Math.max(
      120,
      ...this.skills.map((s) => {
        if (isEngine(s)) {
          const e = C.engines[s.id - ENGINE];
          return Math.min(230, e.long ?? e.far ?? e.range ?? e.radius ?? 0);
        }
        const f = this.reckon(s);
        return f.range ? Math.min(230, f.range * 0.8) : f.radius;
      }),
    );
  }
  campStep() {
    const c = C.camp;
    if (dist(this.p, this.anchor) > c.spot) {
      this.anchor = { ...this.p };
      this.stood = this.t;
      // They give it up at once and hunt again.
      for (const m of this.mobs) m.post = undefined;
    }
    const held = this.camped;
    if (!held || this.glowing || (this.won && !this.street)) return;
    // Throwers take their places among the small ones already here, or arrive.
    const posts = this.mobs.filter((m) => m.post).length,
      want = Math.min(c.most, 1 + Math.floor(held / c.each));
    for (let i = posts; i < want && this.mobs.length < C.swarm.cap; i++) {
      const far = this.grasp + c.off,
        free = this.mobs.find(
          (m) => m.small && !m.post && !m.march && dist(m, this.p) > far - 30,
        ),
        m = free ?? this.spawn(this.stage!.foes[0][0]);
      if (!free) this.shrink(m, true);
      m.post = {
        far: far + Math.random() * 26,
        next: this.t + 0.5 + Math.random(),
      };
    }
    if (this.t >= this.nextBrute) {
      this.nextBrute = this.t + c.brute.every;
      const m = this.spawn(this.newcomer());
      m.hp = m.most = m.hp * c.brute.health;
      m.brute = true;
    }
    // Scissors that see somebody stand still do not wait for their turn.
    if (
      this.t >= this.nextStab &&
      this.stage!.foes.some(([id]) => id === 1) &&
      held > 2
    ) {
      this.nextStab = this.t + c.dash;
      const m = this.spawn(1),
        k = 235 / (dist(m, this.p) || 1);
      m.x = this.p.x + (m.x - this.p.x) * k;
      m.y = this.p.y + (m.y - this.p.y) * k;
      m.hp = m.most = m.hp * 5;
      m.rest = 0;
    }
  }
  // Stands off, just out of reach, and throws at the spot being held.
  postStep(m: Mob, d: number, dt: number) {
    const o = m.post!,
      c = C.camp.throw,
      k = Math.min(1, (95 * dt) / Math.max(1, Math.abs(d - o.far))),
      to = d + (o.far - d) * k;
    m.x = this.p.x + ((m.x - this.p.x) * to) / d;
    m.y = this.p.y + ((m.y - this.p.y) * to) / d;
    if (this.t < o.next || Math.abs(d - o.far) > 30) return;
    o.next = this.t + c.every * (0.85 + Math.random() * 0.3);
    this.pools.push({
      x: this.p.x + Math.random() * 24 - 12,
      y: this.p.y + Math.random() * 24 - 12,
      from: { x: m.x, y: m.y },
      at: this.t + c.windup,
      until: this.t + c.windup + 0.12,
      thrown: true,
    });
    this.discover("a9", m);
  }
  // How strongly newcomers press in: calm, build, horde, breath, build and so on.
  get tide() {
    const c = C.swarm,
      left = C.duration - this.t;
    if (this.stage!.level === 0 && this.t < c.lesson) return 0.6;
    if (this.horde && this.t >= this.horde.at) return 0.3;
    if (this.t < this.breathing) return 0;
    const since = this.t - Math.max(0, this.breathing),
      build = Math.min(1, since / 45);
    return (
      (0.55 + 0.6 * build) *
      (this.t < 11 ? 0.32 : this.t < 20 ? 0.6 : 1) *
      (this.horde ? 0.6 : 1) *
      (1 + this.loiter * C.swarm.gather) *
      // The last stretch has no breath in it.
      (this.stage!.boss < 0 && !this.street && left < 30 ? C.swarm.end : 1)
    );
  }
  horde?: Horde;
  hordes = 0;
  breathing = 0;
  lastKind = -1;
  // Calls a horde. Without a kind it is never the same twice running.
  wakeStreet(kind = -1) {
    const known =
        this.stage!.level === 0 ? [WALL, RING] : [WALL, RING, RIVERS, STAMPEDE],
      open = known.filter((k) => k !== this.lastKind),
      h = C.horde;
    this.lastKind =
      kind < 0 ? open[Math.floor(Math.random() * open.length)] : kind;
    this.horde = {
      ...this.p,
      kind: this.lastKind,
      angle: Math.random() * Math.PI * 2,
      warned: this.t,
      at: this.t + h.warning,
      until: this.t + h.warning + h.seconds,
      gap: Math.random() * Math.PI * 2,
      turn: Math.random() < 0.5 ? -1 : 1,
      waves: 0,
      next: this.t + h.warning,
    };
  }
  // How many bodies this stage's hordes have.
  get hordeSize() {
    const h = C.horde,
      level = Math.min(14, this.stage!.level);
    return Math.round(
      h.size *
        Math.min(1.25, h.least + h.each * level + 0.1 * (this.hordes - 1)) *
        (this.stage!.rank > 1 ? 1.1 : 1),
    );
  }
  // One body of a horde at a place, with its order to march.
  recruit(
    q: Point,
    march: March | undefined,
    health = C.horde.health,
    id = this.newcomer(),
  ) {
    if (this.mobs.length >= C.swarm.cap) return;
    const m = this.spawn(id, false, 0);
    this.shrink(m, true);
    m.hp = m.most = m.hp * health;
    m.x = q.x;
    m.y = q.y;
    m.march = march;
    return m;
  }
  // Wrapped in a wet sheet until then.
  wet = 0;
  // Last time anything got through to the walker.
  stung = 0;
  nextFlank = 0;
  nextVolley = 0;
  volleyStep() {
    const c = C.volley;
    if (this.stage!.level < c.level || this.t < c.start) return;
    if (this.glowing || (this.won && !this.street)) return;
    if (this.t < this.nextVolley) return;
    const part = (this.t - c.start) / (C.duration - c.start),
      throwers = this.mobs
        .filter((m) => {
          const d = dist(m, this.p);
          return m.small && !m.march && !m.hung && d > c.near && d < c.far;
        })
        .slice(0, part > 0.75 ? c.most : part > 0.4 ? 2 : 1);
    if (!throwers.length) return;
    this.nextVolley =
      this.t +
      c.every[0] +
      (c.every[1] - c.every[0]) * Math.min(1, part / 0.75);
    const q = this.ahead(C.camp.throw.windup * c.ahead);
    throwers.forEach((m, i) => {
      // The first where the walker is going, the others beside it.
      const a = Math.random() * 6.283,
        far = i ? 62 : 0;
      this.mark(q.x + Math.cos(a) * far, q.y + Math.sin(a) * far, m);
    });
    this.discover("a9", throwers[0]);
  }
  // Lanes on the ground, and the packs that run down them.
  runs: { from: Point; to: Point; at: number; end: number; wide: number }[] =
    [];
  flankStep() {
    const c = C.flank;
    this.runs = this.runs.filter((v) => this.t < v.end);
    if (this.stage!.level < c.level || this.t < c.start) return;
    if (this.horde || this.glowing || (this.won && !this.street)) return;
    if (this.t < this.nextFlank) return;
    const part = (this.t - c.start) / (C.duration - c.start),
      k = Math.min(1, part / 0.75);
    this.nextFlank = this.t + c.every[0] + (c.every[1] - c.every[0]) * k;
    const n = Math.round(c.size[0] + (c.size[1] - c.size[0]) * k),
      { x, y } = this.velocity,
      way = Math.hypot(x, y) > 20 ? Math.atan2(y, x) : Math.random() * 6.28,
      wide = this.laneWide,
      at = { x: this.p.x + x * c.lead, y: this.p.y + y * c.lead };
    this.pack(way, n, at);
    if (part > c.beside) {
      const side = (Math.random() < 0.5 ? -1 : 1) * (wide + 8);
      this.pack(way, n, {
        x: at.x - Math.sin(way) * side,
        y: at.y + Math.cos(way) * side,
      });
    }
    if (part > c.across)
      this.pending.push({
        at: this.t + 0.9,
        fn: () => {
          const v = this.velocity;
          this.pack(way + (Math.random() < 0.5 ? 1 : -1) * 1.571, n, {
            x: this.p.x + v.x * c.lead,
            y: this.p.y + v.y * c.lead,
          });
        },
      });
  }
  // Four abreast, and room for the body of the walker on both sides.
  get laneWide() {
    return C.flank.apart * 3 + 2 * (C.playerRadius + 10);
  }
  // Marks a lane through `at`, then runs in from `side`.
  pack(
    side: number,
    n: number,
    at: Point,
    id?: number,
    health = C.flank.health,
  ) {
    const c = C.flank,
      d = { x: Math.cos(side), y: Math.sin(side) },
      from = { x: at.x + d.x * c.from, y: at.y + d.y * c.from },
      to = { x: at.x - d.x * c.from, y: at.y - d.y * c.from },
      start = this.t + c.warning,
      long = (2 * c.from) / c.speed;
    this.runs.push({
      from,
      to,
      at: start,
      end: start + long + ((n / 4) * c.apart) / c.speed,
      wide: this.laneWide,
    });
    this.discover("a12", this.p);
    this.pending.push({
      at: start,
      fn: () => {
        for (let i = 0; i < n; i++) {
          const wide = ((i % 4) - 1.5) * c.apart,
            deep = Math.floor(i / 4) * c.apart,
            m = this.recruit(
              {
                x: from.x + d.x * deep - d.y * wide,
                y: from.y + d.y * deep + d.x * wide,
              },
              {
                kind: STAMPEDE,
                until: start + long,
                vx: -d.x * c.speed,
                vy: -d.y * c.speed,
              },
              health,
              id,
            );
          if (m) m.runs = true;
        }
      },
    });
  }
  // How fast an ordinary step of this one is by now.
  stride(m: Mob) {
    const v = C.enemies[m.id][1] * (m.pace ?? 1);
    if (boss(m.id)) return v;
    const late = v * Math.min(C.hasteMost, 1 + this.dusk * C.haste);
    return this.stage ? Math.max(v, Math.min(C.swarm.top, late)) : late;
  }
  // A mark on the ground, with the usual warning before it strikes.
  mark(x: number, y: number, m: Mob) {
    const { windup } = C.camp.throw;
    this.pools.push({
      x,
      y,
      from: { x: m.x, y: m.y },
      thrown: true,
      at: this.t + windup,
      until: this.t + windup + 0.12,
    });
  }
  // What a leader does while it walks. One habit for each kind.
  leadStep(m: Mob, d: number) {
    const c = C.lead,
      { windup } = C.camp.throw;
    if (m.id === 1) {
      // Scissors cut back and forth instead of catching their breath.
      if (!m.dash && (m.rest ?? 0) > this.t + 0.8) m.rest = this.t + 0.8;
      return;
    }
    if (d > c.near || this.t < (m.rest ?? 0)) return;
    m.rest = this.t + c.aim;
    this.discover("a10", m);
    const q = this.ahead(windup),
      a = Math.atan2(q.y - m.y, q.x - m.x),
      side = { x: -Math.sin(a), y: Math.cos(a) },
      row = (n: number, gap: number, along: boolean) => {
        for (let i = 0; i < n; i++) {
          const k = along ? (i + 1) * gap : (i - (n - 1) / 2) * gap;
          this.mark(
            along ? m.x + Math.cos(a) * k : q.x + side.x * k,
            along ? m.y + Math.sin(a) * k : q.y + side.y * k,
            m,
          );
        }
      };
    // Cups pour three in a row across the way.
    if (m.id === 0) row(3, c.fan, false);
    // A pot boils over all round the walker. The middle stays dry.
    if (m.id === 2)
      for (let i = 0; i < 6; i++)
        this.mark(
          q.x + Math.cos(i * 1.047) * c.ring,
          q.y + Math.sin(i * 1.047) * c.ring,
          m,
        );
    // An umbrella turns: four spokes, a little further every time.
    if (m.id === 5) {
      m.rest = this.t + c.aim * 0.55;
      m.way = (m.way ?? 0) + 0.6;
      for (let i = 0; i < 4; i++)
        for (const far of [70, 145])
          this.mark(
            m.x + Math.cos(m.way + i * 1.571) * far,
            m.y + Math.sin(m.way + i * 1.571) * far,
            m,
          );
    }
    // An iron presses one long line.
    if (m.id === 6) row(7, c.line, true);
    // A suitcase throws more of its kind.
    if (m.id === 7) {
      this.mark(q.x, q.y, m);
      this.pending.push({
        at: this.t + windup,
        fn: () => {
          for (let i = 0; i < c.cases; i++)
            this.recruit(
              {
                x: q.x + Math.cos(i * 1.257) * 34,
                y: q.y + Math.sin(i * 1.257) * 34,
              },
              undefined,
              1,
              7,
            );
        },
      });
    }
    // A sheet falls right across the way, wide.
    if (m.id === 9) row(5, c.fan * 0.92, false);
    // Old news comes as a flock from one side to the other.
    if (m.id === 10) {
      this.mark(q.x, q.y, m);
      this.pack(a + Math.PI / 2, c.flock, q, 10, 1.5);
    }
  }
  // How a small one of this kind walks right now: a turn, and a pace.
  gait(m: Mob, d: number): [number, number] {
    const c = C.gait,
      t = this.t + (m.eager ?? 0) * 7,
      s = Math.sign(m.side ?? 1) || 1,
      beat = (g: {
        every: number;
        stop: number;
        slow: number;
        fast: number;
      }) => (t % g.every < g.stop ? g.slow : g.fast),
      close = d < c.near ? 0.25 : 1;
    if (m.id === 0) return [Math.sin(t * 2.3) * c.sway * close, 1];
    if (m.id === 1) return [0, beat(c.dart)];
    if (m.id === 5) return [s * c.glide.turn * close, c.glide.pace];
    if (m.id === 6 || m.id === 10) {
      const g = m.id === 6 ? c.press : c.fly;
      // Straight on, and only now and then a look where the walker is.
      if (this.t >= (m.wayAt ?? 0)) {
        m.wayAt = this.t + g.turn * (0.8 + Math.random() * 0.4);
        m.way = Math.atan2(this.p.y - m.y, this.p.x - m.x);
      }
      const now = Math.atan2(this.p.y - m.y, this.p.x - m.x);
      return [m.way! - now, g.pace];
    }
    if (m.id === 7) return [0, beat(c.tumble)];
    if (m.id === 9)
      return [Math.sin(t * 1.4) * c.drift.turn * close, c.drift.pace];
    return [0, 1];
  }
  // The street changes shift: whoever is not wanted any more walks off.
  shift = 0;
  shiftAt = -9;
  get crew(): number[] | undefined {
    const all = this.stage?.shifts;
    return all?.[Math.min(this.shift, all.length - 1)];
  }
  changeShift() {
    const all = this.stage?.shifts;
    if (!all || this.shift + 1 >= all.length) return;
    this.shift++;
    this.shiftAt = this.t;
    const crew = this.crew!;
    for (const m of this.mobs)
      if (m.small && !crew.includes(m.id)) {
        m.leaving = true;
        m.march = m.post = m.dash = undefined;
      }
    this.say(T.shifts[crew[0]], "foe" + crew[0]);
  }
  hordeStep(dt: number) {
    const c = C.horde,
      times = this.stage!.boss >= 0 ? c.late : c.at;
    if (
      !this.horde &&
      !this.street &&
      this.hordes < times.length &&
      this.t >= times[this.hordes] - c.warning
    ) {
      this.hordes++;
      this.wakeStreet();
      this.say(T.say.horde, "horde");
    }
    const h = this.horde;
    if (!h) return;
    if (this.t < h.at) {
      // It forms around where the walker is when it starts.
      h.x = this.p.x;
      h.y = this.p.y;
      return;
    }
    if (this.t >= h.until) {
      this.horde = undefined;
      this.breathing = this.t + c.breath;
      this.changeShift();
      // Whoever is left loses the shape, and the sparks come home.
      for (const s of this.sparks) if (dist(s, this.p) < 420) s.pulling = true;
      return;
    }
    const n = this.hordeSize,
      ways = (a: number) => ({ x: Math.cos(a), y: Math.sin(a) }),
      from = (a: number, far: number, wide: number) => {
        const d = ways(a);
        return {
          x: h.x + d.x * far - d.y * wide,
          y: h.y + d.y * far + d.x * wide,
        };
      };
    if (h.kind === WALL && this.t >= h.next && h.waves < 2) {
      // Two walls, the second from another side. One stretch is thin and slow.
      const w = c.wall,
        a = h.angle,
        rows = w.rows,
        step = (w.wide * 2 * rows) / (n * 0.62),
        thin = (Math.random() * 2 - 1) * w.wide * 0.55;
      h.x = this.p.x;
      h.y = this.p.y;
      for (let row = 0; row < rows; row++)
        for (let v = -w.wide; v < w.wide; v += step) {
          const at = v + (row % 2) * step * 0.5 + Math.random() * 14,
            weak = Math.abs(at - thin) < w.thin;
          if (weak && Math.random() > w.left) continue;
          const d = ways(a),
            speed =
              w.speed * (weak ? w.slow : 1) * (0.94 + Math.random() * 0.12);
          this.recruit(from(a, c.from + row * 36, at), {
            kind: WALL,
            until: this.t + 11,
            vx: -d.x * speed,
            vy: -d.y * speed,
          });
        }
      h.waves++;
      h.next = this.t + w.again;
      h.angle += h.turn * (1.7 + Math.random() * 0.9);
    }
    if (h.kind === RING) {
      const w = c.ring;
      h.gap += h.turn * w.turn * dt;
      // The middle creeps after the walker, slower than anyone can walk.
      const d = dist(h, this.p) || 1,
        k = Math.min(1, (26 * dt) / d);
      h.x += (this.p.x - h.x) * k;
      h.y += (this.p.y - h.y) * k;
      if (!h.waves) {
        h.waves = 1;
        for (let i = 0; i < n; i++) {
          const stray = Math.random() < w.stray;
          this.recruit(from(h.gap + Math.PI, w.from, 0), {
            kind: RING,
            until: h.at + w.closing,
            vx: 0,
            vy: 0,
            // Strays stand in the gap, a little further out.
            place: stray ? -Math.random() : (i + 0.5) / n,
            back: stray ? 40 + Math.random() * 90 : (i % 3) * 34,
          });
        }
        for (const m of this.mobs)
          if (m.march?.kind === RING) Object.assign(m, this.ringPlace(m.march));
      }
    }
    if (h.kind === RIVERS && this.t >= h.next && this.t < h.until - 6) {
      const w = c.rivers;
      h.next = this.t + w.every;
      h.waves++;
      const across = Math.max(1, Math.round((n * w.every) / 11 / 2));
      for (const [i, a] of [h.angle, h.angle + 1.57 * h.turn].entries())
        for (let j = 0; j < across; j++) {
          const d = ways(a),
            bend = Math.sin(this.t * 0.5 + i * 2 + h.gap) * w.off,
            speed = w.speed * (0.92 + Math.random() * 0.16);
          this.recruit(from(a, c.from, bend + (Math.random() - 0.5) * w.wide), {
            kind: RIVERS,
            until: this.t + 9.5,
            vx: -d.x * speed,
            vy: -d.y * speed,
          });
        }
    }
    if (h.kind === STAMPEDE && this.t >= h.next && this.t < h.until - 3) {
      // Along the street, now one way, now the other, at where the walker is.
      const w = c.stampede,
        a = (h.waves % 2 ? Math.PI : 0) + (h.waves % 4 > 1 ? Math.PI / 2 : 0),
        d = ways(a);
      h.x = this.p.x;
      h.y = this.p.y;
      for (let i = 0; i < n / 6; i++)
        this.recruit(
          from(a, c.from + 90 + i * 11, (Math.random() - 0.5) * w.wide),
          {
            kind: STAMPEDE,
            until: this.t + 4.4,
            vx: -d.x * w.speed,
            vy: -d.y * w.speed,
          },
        );
      h.waves++;
      h.next = this.t + w.every;
    }
  }
  // Where somebody in the ring belongs right now.
  ringPlace({ place = 0, back = 0 }: March) {
    const h = this.horde!,
      w = C.horde.ring,
      u = Math.max(0, Math.min(1, (this.t - h.at) / w.closing)),
      gap = w.gap + (w.last - w.gap) * u,
      r = w.from + (w.to - w.from) * u + back * (1 - u * 0.5),
      a =
        place < 0
          ? h.gap + (place + 0.5) * gap
          : h.gap + gap / 2 + place * (Math.PI * 2 - gap);
    return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r };
  }
  // Keeps the shape of the horde. True while this one is still marching.
  marchStep(m: Mob, dt: number) {
    const o = m.march!;
    if (this.t >= o.until || (o.kind === RING && !this.horde)) {
      m.march = undefined;
      // Rivers and stampedes run on out of the street.
      return false;
    }
    if (o.kind === RING) {
      const q = this.ringPlace(o),
        d = dist(m, q) || 1,
        k = Math.min(1, (120 * dt) / d);
      m.x += (q.x - m.x) * k;
      m.y += (q.y - m.y) * k;
    } else {
      const k = objects[this.path]?.slow?.(this, m) ?? 1;
      m.x += o.vx * dt * k;
      m.y += o.vy * dt * k;
    }
    return true;
  }
  // Bodies touching the walker right now.
  get crush() {
    let n = 0;
    for (const m of this.mobs)
      if (!m.hung && dist(m, this.p) < bulk(m) + C.playerRadius + 12) n++;
    return n;
  }
  spawn(id: number, elite = false, angle?: number) {
    const a = angle ?? Math.random() * Math.PI * 2,
      r = boss(id)
        ? C.bossSpawn
        : this.t < C.xp.opening
          ? C.xp.openingRadius
          : C.spawnRadius * this.night("near");
    this.mobs.push({
      id,
      x: this.p.x + Math.cos(a) * r,
      y: this.p.y + Math.sin(a) * r,
      hp:
        C.enemies[id][0] *
        (boss(id) ? (this.stage?.bossHealth ?? 1) : this.toughness) *
        (this.stage?.health ?? C.free.health) *
        (1 + (this.alley?.tough ?? 0)) *
        (elite ? C.elites.health : 1),
      elite,
      doors: id === 4 ? C.doors.count : 0,
      crack:
        id < 3 && Math.random() < this.night("cracked", 0) ? this.t + 60 : 0,
      flash: 0,
      born: this.t,
      rest: this.t + 1.2,
      eager: Math.random(),
      pace: 1,
      side: Math.random() * 2 - 1,
    });
    const m = this.mobs.at(-1)!;
    if (elite) this.tally.bigs++;
    m.most = m.hp;
    return m;
  }
  hurt(
    id: number,
    m: Point = this.p,
    blast = false,
    attack: keyof typeof T.attacks = blast ? "blast" : "bump",
    damage: number = id < 0 ? C.steam.damage : C.enemies[id][2],
  ) {
    // Aimed attacks keep a flat cost. Bumping into things gets worse after dusk.
    if (this.glowing && attack === "bump" && !boss(id)) return;
    const telegraphed = id < 0 || attack !== "bump";
    if (
      this.immune > this.t ||
      this.ward > this.t ||
      this.cause ||
      (this.won && this.stage && !this.street)
    )
      return;
    if (this.wornGuard()) return;
    if (objects[this.path]?.block?.(this, m)) return;
    this.stung = this.t;
    this.source = id;
    this.attack =
      this.stage && attack === "bump" && !boss(id) && this.crush >= C.swarm.pile
        ? "crush"
        : attack;
    this.direction = blast
      ? 8
      : (Math.round(
          (Math.atan2(m.y - this.p.y, m.x - this.p.x) * 4) / Math.PI,
        ) +
          8) %
        8;
    this.immune = this.t + C.iframes;
    if (id === -2) this.tally.vent++;
    if (attack === "boil") this.tally.boil++;
    // Contact weighs more the more bodies press in.
    if (this.stage && attack === "bump" && !boss(id)) {
      damage *=
        ((m as Mob).small ? C.swarm.harm : 1) *
        Math.min(
          1,
          C.swarm.gentle[0] +
            ((1 - C.swarm.gentle[0]) * this.t) / C.swarm.gentle[1],
        ) *
        ((m as Mob).brute ? C.camp.brute.harm : 1) *
        ((m as Mob).runs && (m as Mob).march ? C.flank.harm : 1) *
        (1 + this.loiter * C.swarm.spite) *
        Math.min(C.swarm.pressMost, 1 + C.swarm.press * (this.crush - 1));
    }
    if (this.stage && ["dash", "boil", "trail"].includes(attack) && id > 0)
      damage *= C.swarm.aimed;
    const before = this.hp;
    this.hp -=
      (damage *
        (this.stage?.bite ?? 1) *
        (1 + this.camped * C.camp.grow) *
        (id < 0 ? 1 : this.tender) *
        ((1 + this.flaw("sore")) / (1 + this.boon("tough"))) *
        (this.kit.lines[4] && this.still >= 1
          ? 1 - this.kit.lines[4] / 100
          : 1) *
        (telegraphed
          ? 1
          : 1 +
            this.dusk *
              (boss(id) ? C.bossBite : C.bite) *
              (this.stage && !boss(id) ? C.swarm.late : 1))) /
      (1 + C.armorStep * this.stats[2]) /
      (1 +
        (C.branchArmor[this.path]?.[this.branch] ??
          (this.stage && C.storyArmor[this.path]) ??
          0));
    if (this.stage && attack === "bump" && !boss(id)) {
      const c = C.swarm;
      this.hp = Math.max(
        this.hp,
        before - this.full * c.bumpMost * (1 + this.camped * C.camp.grow),
      );
      // One crush never ends a run that still had some health in it.
      if (before > this.full * c.mercy) this.hp = Math.max(1, this.hp);
    }
    // A bump throws the nearest small ones back, so nobody is held in place.
    if (this.stage && attack === "bump")
      for (const n of this.mobs)
        if (n.small && dist(n, this.p) < C.swarm.recoil * 2)
          this.shove(n, C.swarm.recoil);
    this.wornHurt();
    if (this.engine)
      this.engine.quiet = this.t + (C.engines[this.engine.k].silent ?? 0);
    if (this.hp <= 0) this.cause = "hit";
  }
  interval(s: Skill) {
    if (isEngine(s)) return 1;
    const { lines } = this.kit,
      hot = lines[5] && this.hp < this.full / 2 ? 1 - lines[5] / 100 : 1;
    return (
      (C.skills[s.id][1] / (1 + this.boon("quick"))) *
      (1 + this.flaw("dull")) *
      hot *
      (lines[8] ? 1.05 : 1) *
      (s.id === 3 && this.own(0) ? 1.15 : 1) *
      (s.id === 18 && this.own(10) ? 1.15 : 1) *
      (s.id === 24 && this.own(14) ? 1.15 : 1)
    );
  }
  // A skill as it is in this run: its own numbers, then trade, crowd and gear.
  // cast() fights with these, and facts() shows them.
  reckon(s: Skill) {
    const f = profile(s),
      wide = 1 + this.boon("wide");
    f.radius *= wide;
    f.range *= wide;
    // In the stages' dense crowds a wide brush needs no help and a single shot
    // does, so every trade can hold its ground.
    if (this.stage) {
      f.radius *= C.swarm.reach[this.path] ?? 1;
      if (f.range && ![2, 4].includes(s.id))
        f.extra += C.swarm.shots[this.path] ?? 0;
    }
    if (s.id === 3 && this.own(0)) f.radius *= 1.35;
    if (s.id === 13 && this.own(6)) f.radius *= 0.8;
    if (s.id === 15 && this.own(8)) f.damage *= 0.8;
    if (s.id === 21 && this.own(12)) f.damage *= 0.8;
    if (s.id === 18 && this.own(10)) f.range *= 1.3;
    if (s.id === 24 && this.own(14)) {
      f.range *= 1.3;
      f.radius *= 1.3;
    }
    if (s.id === 6 && this.own(2)) {
      f.damage *= 0.8;
      f.repeat++;
    }
    return f;
  }
  // How much of a hit gets through, for this trade in this mode.
  get tender() {
    return this.stage ? 1 : (C.free.bite[this.path] ?? 1);
  }
  // A trade's own strength in the stages, higher with every fog level.
  get force() {
    const { force, rise } = C.swarm;
    if (!this.stage) return C.free.force[this.path] ?? 1;
    if (this.stage.level < 5) return 1;
    return (
      (force[this.path] ?? 1) *
      (1 + (rise[this.path] ?? 0) * (this.stage.rank - 1))
    );
  }
  // What a skill's damage is multiplied by, whoever it hits.
  get might() {
    return (
      this.force *
      (this.stage && this.branch < 0 ? (C.storyDamage[this.path] ?? 1) : 1) *
      (1 + this.stats[0] * C.powerStep) *
      this.kit.damage
    );
  }
  // Numbers for a card. `second` is an estimate: every aim finds somebody.
  facts(s: Skill) {
    const f = this.reckon(s),
      x = C.rune,
      damage = f.damage * this.might * (f.wide ? 0.9 : 1),
      every = this.interval(s),
      // 0 means everybody inside the circle.
      targets = f.range
        ? ((f.split ? 3 : 1) + f.extra) * (1 + f.hops + (f.bounce ? x.hops : 0))
        : 0,
      times =
        1 +
        f.repeat * 0.67 +
        (f.echo ? x.ghostShare : 0) +
        (s.id === 15
          ? 2
          : s.id === 17
            ? 0.6
            : s.id === 13
              ? 0.6
              : s.id === 14 && s.l === C.maxLevel
                ? 0.7
                : 0);
    return {
      damage: Math.round(damage),
      every: Math.round(every * 100) / 100,
      area: Math.round(f.radius) / 10,
      targets,
      second: Math.round((damage * times * Math.max(1, targets)) / every),
    };
  }
  // `from` is where a repeat starts. Repeats never repeat again.
  cast(s: Skill, from?: Point, scale = 1) {
    if (isEngine(s)) return;
    const f = this.reckon(s),
      x = C.rune,
      p = { ...(from ?? this.p) },
      full = f.wide ? Math.min(1, s.walked / x.walk) : 0,
      branch = C.branch;
    if (f.wide) {
      f.radius *= 1 + full * x.wide;
      f.damage *= 0.9 + full * x.heavy;
    }
    f.damage *= scale;
    // Long Toll keeps a beat: every third ring goes far, later every second.
    if (
      s.id === 12 &&
      !from &&
      (s.casts + 1) % (s.l === C.maxLevel ? 2 : 3) === 0
    )
      f.radius *= 1.55;
    const targets = this.mobs
      .filter((m) => m.hp > 0 && dist(m, p) <= f.range + (m.elite ? 20 : 0))
      .sort((a, b) => dist(a, p) - dist(b, p));
    if ([2, 11].includes(s.id)) targets.reverse();
    if (f.range && !targets.length) return;
    if (!from) {
      if (s.r.length) {
        this.discover("n" + s.r[0], this.p);
        this.discover("p" + s.id + "-" + s.r[0], this.p);
      }
      s.next = this.t + this.interval(s);
      s.saved = 0;
      s.casts++;
      this.swings.push({
        skill: s.id,
        angle: targets[0]
          ? Math.atan2(targets[0].y - p.y, targets[0].x - p.x)
          : this.facing,
        at: this.t,
      });
      if (s.id === 1 && this.worn(0)) this.tea();
      const again = this.kit.lines[8];
      if (again && s.casts % again === 0)
        this.pending.push({ at: this.t + 0.4, fn: () => this.cast(s, p, 0.7) });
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
      o: {
        radius?: number;
        share?: number;
        line?: boolean;
        hop?: number;
        // Part of a picture that is drawn already.
        unseen?: boolean;
      } = {},
    ) => {
      const line = o.line ?? [5, 9, 18, 25].includes(s.id),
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
      if (!o.unseen)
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
          top: s.l === C.maxLevel,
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
        if (s.id === 25) m.sized = this.t + C.sized.seconds;
        if (s.id === 2 && s.l === C.maxLevel && !from)
          this.pending.push({
            at: this.t + 0.5,
            fn: () => m.hp > 0 && this.affect(m, FIRE, damage, s),
          });
        if (s.id === 1 && s.l === C.maxLevel && !from) this.split(m);
        if ([1, 12].includes(s.id) && !heavy(m) && m.hp > 0) {
          if (!f.pull) {
            const k = C.bellPush / (dist(m, p) || 1);
            m.x += (m.x - p.x) * k;
            m.y += (m.y - p.y) * k;
          }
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
    if (s.id === 22) {
      // One heap, a little behind, so the way ahead is free.
      const v = this.velocity,
        far = Math.hypot(v.x, v.y),
        a = (far > 20 ? Math.atan2(v.y, v.x) : this.facing) + Math.PI,
        q = { x: p.x + Math.cos(a) * 118, y: p.y + Math.sin(a) * 118 };
      for (const m of this.around(p, f.radius)) {
        if (heavy(m) || m.hung) continue;
        m.x += (q.x - m.x) * 0.62;
        m.y += (q.y - m.y) * 0.62;
        m.march = undefined;
      }
      this.pulls.push({ ...q, from: { ...p }, radius: f.radius, at: this.t });
      strike(q, q, { radius: 0.62 });
      if (s.l === C.maxLevel)
        this.pending.push({
          at: this.t + 0.35,
          fn: () => strike(q, q, { radius: 0.62, share: 0.8 }),
        });
    } else if (s.id === 19) {
      // From every lamp, or from the pole itself while none stands.
      const from = this.posts.length ? this.posts : [p],
        used = new Set<Mob>();
      for (let n = 0; n < (s.l === C.maxLevel ? 2 : 1); n++)
        for (const q of from) {
          const m = this.nearestTo(q, 250, used);
          if (!m) continue;
          used.add(m);
          strike(q, m);
        }
    } else if (s.id === 20) {
      strike(p, p, { share: 0.6 });
      const pour = (q: Point) =>
        this.scorch(q, s, f.damage * 0.55, f.radius, 3.4);
      pour(p);
      if (s.l === C.maxLevel) pour(this.placeAt(0.8));
    } else if (s.id === 17) {
      // The past strikes, newest place first. Standing still, all of it is here.
      const back = s.l === C.maxLevel ? 5 : 3;
      for (let i = 1; i <= back; i++) {
        const q = this.placeAt(i * 0.42);
        this.pending.push({
          at: this.t + i * 0.11,
          fn: () => strike(q, q, { share: i > 1 ? 0.8 : 1 }),
        });
      }
    } else if (s.id === 14) {
      // The note is left here and sounds after the walker has gone on.
      const sound = (share: number) => {
        strike(p, p, { share });
        for (const m of this.around(p, f.radius))
          if (!heavy(m)) m.still = this.t + 0.5;
      };
      this.notes.push({ ...p, at: this.t, until: this.t + 0.85 });
      this.pending.push({ at: this.t + 0.85, fn: () => sound(1) });
      if (s.l === C.maxLevel)
        this.pending.push({ at: this.t + 1.5, fn: () => sound(0.7) });
    } else if (!f.range) strike(p, p);
    else {
      const more =
        Number(this.is(1, 1) && [6, 7].includes(s.id)) +
        Number(this.is(2, 1) && [9, 10].includes(s.id)) +
        Number(s.id === 9 && this.own(4)) +
        Number(s.id === 13 && this.own(6)) +
        Number(s.id === 21 && this.own(12));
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
        if (s.id === 24) {
          // In front, not on one head: the middle of the swing.
          const d = dist(p, m) || 1,
            back = { x: 0, y: 0 };
          q = {
            x: p.x + ((m.x - p.x) / d) * 74,
            y: p.y + ((m.y - p.y) / d) * 74,
          };
          back.x = 2 * p.x - q.x;
          back.y = 2 * p.y - q.y;
          for (const v of this.around(q, f.radius)) this.shove(v, 30, p);
          if (s.l === C.maxLevel) strike(p, back, { share: 0.8 });
        }
        if (s.id === 26)
          this.plots.push({
            ...q,
            radius: f.radius,
            damage: f.damage,
            skill: s,
            at: this.t,
            next: this.t + 0.4,
            until: this.t + 3.2,
          });
        if (s.id === 18 || s.id === 25) {
          // The whole length of the pole, whoever it was aimed at.
          const d = dist(p, m) || 1;
          q = {
            x: p.x + ((m.x - p.x) / d) * f.range,
            y: p.y + ((m.y - p.y) / d) * f.range,
          };
          for (const v of this.around(p, f.range)) {
            const a =
              Math.atan2(v.y - p.y, v.x - p.x) -
              Math.atan2(q.y - p.y, q.x - p.x);
            if (
              s.id === 18 &&
              Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.35
            )
              this.shove(v, 38, p);
          }
        }
        strike(p, q);
        if (s.id === 6) {
          // The pieces fly on from where it broke.
          const { count, top, far, wide, share } = C.shatter,
            n = s.l === C.maxLevel ? top : count,
            turn = angle(q);
          for (let i = 0; i < n; i++) {
            const a = turn + ((i + 0.5) * 2 * Math.PI) / n;
            strike(
              q,
              { x: q.x + Math.cos(a) * far, y: q.y + Math.sin(a) * far },
              { line: true, radius: wide / f.radius, share, unseen: true },
            );
          }
        }
        if (s.id === 21) this.hoist(m, C.shuttle.hang, 1, s);
        if (s.id === 23) {
          // Whoever hangs comes down with it, on the same crowd.
          for (const v of this.mobs)
            if (v.hung) {
              v.hung.until = this.t;
              if (dist(v, q) < 330) Object.assign(v, { x: q.x, y: q.y });
            }
          if (s.l === C.maxLevel)
            this.pending.push({
              at: this.t + 0.5,
              fn: () => strike(q, q, { share: 0.7 }),
            });
        }
        // Tick, and then the tock on the same spot.
        if (s.id === 15) {
          const more = Number(this.own(8));
          for (let i = 1; i <= 1 + more; i++)
            this.pending.push({
              at: this.t + 0.55 * i,
              fn: () => strike(q, q, { share: 2, radius: 1.25 }),
            });
        }
        // Everybody in the circle stands until the minute goes on.
        if (s.id === 16) {
          const hold = s.l === C.maxLevel ? 1.5 : 0.95;
          for (const v of this.around(q, f.radius))
            if (!heavy(v)) v.still = this.t + hold;
          this.pending.push({
            at: this.t + hold,
            fn: () => strike(q, q, { share: 1.4 }),
          });
        }
        // The fallen bell rings once more where it lies.
        if (s.id === 13)
          this.pending.push({
            at: this.t + 0.5,
            fn: () => strike(q, q, { share: 0.6, radius: 1.15 }),
          });
        if (s.id === 11) {
          const origin = q;
          this.pending.push({
            at: this.t + C.returnDelay,
            fn: () => {
              const marked = this.mobs.filter(
                (v) => v.hp > 0 && this.has(v.mark),
              );
              let at = origin;
              const stops = marked.slice(0, 1).map((v) => ({ x: v.x, y: v.y }));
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
          });
        }
      }
    }
    if (!from) s.walked = 0;
  }
  // Soft ground: slows and wears down.
  plots: (Point & {
    radius: number;
    damage: number;
    skill: Skill;
    at: number;
    next: number;
    until: number;
  })[] = [];
  // Drawstrings that have just closed, for the picture only.
  pulls: (Point & { from: Point; radius: number; at: number })[] = [];
  // Where the walker was some seconds ago, a few steps a second.
  steps: (Point & { at: number })[] = [];
  placeAt(ago: number): Point {
    const s = this.steps,
      q = s.find((v) => v.at >= this.t - ago) ?? this.p;
    return { x: q.x, y: q.y };
  }
  // Notes that wait to sound.
  notes: (Point & { at: number; until: number })[] = [];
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
  // One touch of the engine: damage, then whatever the material brings.
  grind(m: Mob, touch: number, share = 1) {
    const e = this.engine!,
      damage =
        C.engines[e.k].damage *
        share *
        // The trade's own piece for one of its parts still helps.
        (e.k % 2 === 0 && this.own(e.k) ? 1.2 : 1) *
        (1 + (C.maxLevel - 1) * C.levelGain) *
        this.keep ** 0.5;
    this.deal(m, damage, e.skill);
    this.affect(m, touch, damage, e.skill);
  }
  // Whether the engine runs right now, and how far it is from running again.
  get engineRest(): number {
    const e = this.engine;
    if (!e) return 0;
    const c = C.engines[e.k];
    if (e.k === 0)
      return this.t < e.hot ? 0 : (e.hot + c.rest! - this.t) / c.rest!;
    if (e.k === 2) return Math.max(0, (e.quiet - this.t) / c.silent!);
    if (e.k === 3) return this.moving ? 0 : 1;
    if (e.k === 4) return e.head ? 1 : 0;
    if (e.k === 8 || e.k === 10 || e.k === 15) return 0;
    if (e.k === 14) return Math.max(0, 1 - this.charge / this.coffinCap);
    if (e.k === 13)
      return e.puppet ? 0 : Math.max(0, (e.next - this.t) / c.rest!);
    if (e.k === 11) return this.posts.length ? 0 : 1;
    if (e.k === 6)
      return e.skill.casts % c.cars!
        ? 0
        : Math.max(0, (e.next - this.t) / c.rest!);
    return Math.max(0, (e.next - this.t) / c.every!);
  }
  // A ring that is only seen: who it hits is settled by the caller.
  chime(q: Point, radius: number, color: string, k: number) {
    this.hits.push({
      x: q.x,
      y: q.y,
      from: { x: q.x, y: q.y },
      radius,
      color,
      time: this.t,
      skill: ENGINE + k,
      line: false,
      rune: -1,
    });
  }
  // Where the hearse is on its round.
  get hearse(): Point {
    const c = this.machine,
      a = this.engine!.angle;
    return {
      x: this.p.x + Math.cos(a) * c.far!,
      y: this.p.y + Math.sin(a) * c.far! * 0.82,
    };
  }
  // Nails from where the coffin came down. Whoever is hit stands pinned.
  nails(q: Point) {
    const c = this.machine;
    this.engine!.skill.casts++;
    this.engine!.falls = [{ ...q, at: this.t, until: this.t + 0.4, next: 0 }];
    for (const m of this.around(q, c.long!)) {
      const a = Math.atan2(m.y - q.y, m.x - q.x),
        gap = (Math.PI * 2) / c.arms!,
        off = Math.abs((((((a % gap) + gap) % gap) + gap / 2) % gap) - gap / 2);
      if (Math.sin(Math.min(off, 1.5)) * dist(m, q) > c.wide! + bulk(m))
        continue;
      this.grind(m, SHARD);
      if (!heavy(m)) m.still = this.t + c.wait!;
    }
  }
  // Where the pendulum's weight is now.
  get bob(): Point {
    const c = this.machine,
      a = Math.sin(this.engine!.angle);
    return { x: this.p.x + a * c.far!, y: this.p.y + 26 - 60 * a * a };
  }
  // The engine's own numbers in this run.
  get machine() {
    const c = C.engines[this.engine!.k],
      w = 1 + this.boon("wide");
    return w === 1
      ? c
      : {
          ...c,
          long: (c.long ?? 0) * w,
          wide: (c.wide ?? 0) * w,
          radius: (c.radius ?? 0) * w,
          far: (c.far ?? 0) * w,
          range: (c.range ?? 0) * w,
          past: (c.past ?? 0) * w,
        };
  }
  engineStep(dt: number) {
    const e = this.engine;
    if (!e) return;
    const c = this.machine,
      { p, t } = this,
      // Each enemy is touched at most once in `again` seconds.
      ready = (m: Mob) => {
        if (m.hp <= 0 || t < (e.hits.get(m) ?? 0)) return false;
        e.hits.set(m, t + c.again!);
        return true;
      };
    if (e.hits.size > 160)
      for (const [m, at] of e.hits) if (at < t) e.hits.delete(m);
    e.trail.push({ ...p, at: t });
    while (e.trail[0].at < t - 1.4) e.trail.shift();
    const before = (seconds: number) =>
      e.trail.find((q) => q.at >= t - seconds) ?? { ...p, at: t };
    if (e.k === 0) {
      if (t >= e.hot + c.rest!) e.hot = t + c.run!;
      if (t >= e.hot) return;
      const turned = c.turn! * dt;
      e.angle += turned;
      for (const m of this.mobs) {
        const d = dist(m, p),
          far = d - bulk(m);
        if (far > c.long!) continue;
        const a = Math.atan2(m.y - p.y, m.x - p.x),
          gap = (2 * Math.PI) / c.arms!,
          // How far behind the nearest arm it stands.
          off = (((e.angle - a) % gap) + gap) % gap,
          reach = turned + (c.wide! + bulk(m)) / Math.max(30, d);
        if ((off < reach || gap - off < reach) && ready(m)) this.grind(m, FIRE);
      }
    }
    if (e.k === 1) {
      if (t >= e.next) {
        e.next = t + c.every!;
        const q = before(c.late!);
        e.falls.push({
          x: q.x,
          y: q.y,
          at: t,
          until: t + c.stay!,
          next: t + 0.2,
        });
      }
      e.falls = e.falls.filter((q) => t < q.until);
      for (const m of this.mobs)
        if (e.falls.some((q) => t > q.next && dist(m, q) < c.radius! + bulk(m)))
          if (ready(m)) this.grind(m, SOOT);
    }
    if (e.k === 2) {
      if (t >= e.next && t >= e.quiet) {
        e.next = t + c.every!;
        // Glass first, then the note that shatters what the glass cracked.
        e.waves.push({
          ...p,
          at: t,
          sharp: !(e.skill.casts++ % 2),
          done: new Set(),
        });
      }
      e.waves = e.waves.filter((w) => t < w.at + c.grow!);
      for (const w of e.waves) {
        const r = c.radius! * Math.min(1, (t - w.at + dt) / c.grow!);
        for (const m of this.mobs)
          if (m.hp > 0 && !w.done.has(m) && dist(m, w) < r + bulk(m)) {
            w.done.add(m);
            this.grind(m, w.sharp ? SHARD : BELL);
          }
      }
    }
    if (e.k === 3 && this.moving) {
      const [a, b] = this.beam!;
      const dx = b.x - a.x,
        dy = b.y - a.y,
        size = dx * dx + dy * dy || 1;
      for (const m of this.mobs) {
        const u = Math.max(
          0,
          Math.min(1, ((m.x - a.x) * dx + (m.y - a.y) * dy) / size),
        );
        if (
          dist(m, { x: a.x + u * dx, y: a.y + u * dy }) < c.wide! + bulk(m) &&
          ready(m)
        )
          this.grind(m, SHARD);
      }
    }
    if (e.k === 4) {
      if (!e.head && t >= e.next) {
        // Out through the thickest part of the crowd.
        const near = this.mobs.filter((m) => m.hp > 0 && dist(m, p) < c.far!);
        let aim: Mob | undefined,
          most = 0;
        for (const m of near.slice(0, 40)) {
          const n = near.filter((v) => dist(v, m) < 90).length;
          if (n > most) [aim, most] = [m, n];
        }
        if (aim) {
          const a = Math.atan2(aim.y - p.y, aim.x - p.x);
          e.head = {
            ...p,
            to: {
              x: p.x + Math.cos(a) * c.far!,
              y: p.y + Math.sin(a) * c.far!,
            },
            home: false,
            gone: t,
            done: new Set(),
          };
          e.skill.casts++;
        }
      }
      const h = e.head;
      if (h) {
        const goal = h.home ? p : h.to,
          d = dist(h, goal),
          k = Math.min(1, (c.speed! * dt) / (d || 1));
        h.x += (goal.x - h.x) * k;
        h.y += (goal.y - h.y) * k;
        e.trail[e.trail.length - 1] = { x: h.x, y: h.y, at: t };
        for (const m of this.mobs)
          if (m.hp > 0 && !h.done.has(m) && dist(m, h) < c.wide! + bulk(m)) {
            h.done.add(m);
            this.grind(m, MARK);
          }
        if (d < 26 && !h.home) {
          h.home = true;
          h.done.clear();
        } else if (d < 26) {
          e.head = undefined;
          e.next = t + c.wait!;
        }
      }
    }
    if (e.k === 15) {
      // Always the same wide round, so the middle stays open.
      e.angle += c.turn! * dt;
      const q = this.hearse;
      for (const m of this.mobs)
        if (dist(m, q) < c.radius! + bulk(m) && ready(m)) {
          this.grind(m, MARK);
          this.shove(m, 30, p);
        }
    }
    if (e.k === 12 && t >= e.next) {
      e.next = t + c.every!;
      e.skill.casts++;
      this.chime(p, c.radius!, c.color, 12);
      let n = 0;
      for (const m of this.around(p, c.radius!).sort(
        (a, b) => dist(a, p) - dist(b, p),
      ))
        if (n < c.most! && this.hoist(m, c.wait!, 0, "loom")) n++;
      this.pending.push({
        at: t + c.wait! + 0.02,
        fn: () => {
          // All at once, on the same ground.
          this.chime(this.p, c.radius! * 0.9, "#ffce78", 12);
          for (const m of this.around(this.p, c.radius!)) this.grind(m, BELL);
        },
      });
    }
    if (e.k === 13) {
      // Held by the strings, the puppet itself does no harm.
      const m = e.puppet;
      if (m && (m.hp <= 0 || !this.mobs.includes(m) || t >= e.hot)) {
        if (m.hung) m.hung.until = t;
        e.puppet = undefined;
        e.next = t + c.rest!;
      } else if (m) {
        e.angle += c.turn! * dt;
        m.x = p.x + Math.cos(e.angle) * c.far!;
        m.y = p.y + Math.sin(e.angle) * c.far!;
        m.hung!.until = e.hot + 0.1;
        for (const v of this.mobs)
          if (
            v !== m &&
            !v.hung &&
            dist(v, m) < c.radius! + bulk(v) &&
            ready(v)
          ) {
            this.grind(v, MARK, 0.7 + bulk(m) / 30);
            this.shove(v, 22, p);
          }
      } else if (t >= e.next) {
        const best = this.around(p, 260)
          .filter((v) => !heavy(v) && !v.hung)
          .sort((a, b) => bulk(b) - bulk(a) || dist(a, p) - dist(b, p))[0];
        if (best && this.hoist(best, c.run!, 1, e.skill)) {
          e.puppet = best;
          e.angle = Math.atan2(best.y - p.y, best.x - p.x);
          e.hot = t + c.run!;
          e.skill.casts++;
        }
      }
    }
    if (e.k === 10) {
      e.angle += c.turn! * dt;
      const o = this.posts.at(-1) ?? p;
      for (const m of this.mobs) {
        const d = dist(m, o);
        if (d > c.long! + bulk(m)) continue;
        // Two beams, so half a turn apart is the same.
        const a = Math.atan2(m.y - o.y, m.x - o.x) - e.angle,
          off = Math.abs(Math.sin(a)) * d;
        if (off < c.wide! + bulk(m) && ready(m)) this.grind(m, FIRE);
      }
    }
    if (e.k === 11) {
      if (!e.head && t >= e.next && this.posts.length) {
        e.angle = 0;
        e.skill.casts++;
        const q = this.posts[0];
        e.head = {
          x: q.x,
          y: q.y,
          to: q,
          home: false,
          gone: t,
          done: new Set(),
        };
      }
      const h = e.head;
      if (h) {
        const goal = this.posts[e.angle] ?? p,
          d = dist(h, goal),
          k = Math.min(1, (c.speed! * dt) / (d || 1));
        h.x += (goal.x - h.x) * k;
        h.y += (goal.y - h.y) * k;
        for (const m of this.mobs)
          if (m.hp > 0 && !h.done.has(m) && dist(m, h) < c.wide! + bulk(m)) {
            h.done.add(m);
            this.grind(m, FIRE);
          }
        if (d < 24) {
          if (goal === p) {
            e.head = undefined;
            e.next = t + c.wait!;
          } else e.angle++;
        }
      }
    }
    if (e.k === 8) {
      // Side to side through the walker, fastest in the middle.
      e.angle += c.turn! * dt;
      const q = this.bob;
      for (const m of this.mobs)
        if (dist(m, q) < c.radius! + bulk(m) && ready(m)) {
          this.grind(m, MARK);
          this.shove(m, 34, p);
        }
    }
    if (e.k === 9 && t >= e.next) {
      e.next = t + c.every!;
      e.skill.casts++;
      const q = { ...p };
      this.chime(q, c.radius!, c.color, 9);
      for (const m of this.around(q, c.radius!))
        if (!heavy(m)) m.still = t + c.wait!;
      this.pending.push({
        at: t + c.wait!,
        fn: () => {
          this.chime(q, c.radius!, "#fff1ba", 9);
          for (const m of this.around(q, c.radius!)) this.grind(m, BELL);
        },
      });
    }
    if (e.k === 6) {
      e.angle += c.turn! * dt;
      if (t >= e.next) {
        // One bell after another. After the last of a round they all rest.
        const n = e.skill.casts++ % c.cars!,
          a = e.angle + (n * 2 * Math.PI) / c.cars!,
          q = { x: p.x + Math.cos(a) * c.far!, y: p.y + Math.sin(a) * c.far! };
        e.next = t + (n === c.cars! - 1 ? c.rest! : c.every!);
        e.hot = n;
        this.chime(q, c.radius!, c.color, 6);
        for (const m of this.around(q, c.radius!)) {
          this.grind(m, e.skill.casts % 2 ? SHARD : BELL);
          this.shove(m, 26, q);
        }
      }
    }
    if (e.k === 7) {
      const last = e.falls.at(-1);
      if (!last || dist(last, p) > c.past!) {
        e.falls.push({ ...p, at: t, until: t + 99, next: 0 });
        if (e.falls.length > c.most!) e.falls.shift();
      }
      if (t >= e.next) {
        e.next = t + c.every!;
        e.skill.casts++;
        for (const q of e.falls) this.chime(q, c.radius!, c.color, 7);
        // Where chimes overlap, one is enough.
        for (const m of this.mobs)
          if (m.hp > 0 && e.falls.some((q) => dist(m, q) < c.radius! + bulk(m)))
            this.grind(m, BELL);
      }
    }
    if (e.k === 5) {
      if (t >= e.next && e.falls.length < c.most!) {
        const near = this.mobs.filter((m) => m.hp > 0 && dist(m, p) < c.range!),
          m = near[Math.floor(Math.random() * near.length)];
        if (m) {
          e.next = t + c.every!;
          e.skill.casts++;
          e.falls.push({ x: m.x, y: m.y, at: t, until: t + c.wick!, next: 0 });
        }
      }
      for (const q of e.falls.filter((q) => t >= q.until)) {
        this.hits.push({
          x: q.x,
          y: q.y,
          from: { x: q.x, y: q.y },
          radius: c.radius!,
          color: c.color,
          time: t,
          skill: ENGINE + 5,
          line: false,
          rune: -1,
        });
        for (const m of this.around(q, c.radius!)) this.grind(m, FIRE);
      }
      e.falls = e.falls.filter((q) => t < q.until);
    }
  }
  // Twin Lantern: from past the walker to past the shadow.
  get beam(): [Point, Point] | undefined {
    const e = this.engine;
    if (!e || e.k !== 3 || !e.trail.length) return;
    const c = this.machine,
      { p } = this,
      s = e.trail.find((q) => q.at >= this.t - c.lag!) ?? p,
      d = dist(p, s) || 1,
      x = (p.x - s.x) / d,
      y = (p.y - s.y) / d;
    return [
      { x: p.x + x * c.past!, y: p.y + y * c.past! },
      { x: s.x - x * c.past!, y: s.y - y * c.past! },
    ];
  }
  step(dt: number, x: number, y: number) {
    this.t += dt;
    this.blows = [];
    this.swings = [];
    const v =
      (C.speed *
        this.night("walk") *
        (1 - this.flaw("heavy")) *
        (this.has(this.wet) ? 1 - C.wet.slow : 1) *
        (this.path === 7
          ? 1 - C.coffin.slow * Math.min(1, this.charge / this.coffinCap)
          : 1) *
        (this.kit.lines[9] ? 0.96 : 1) *
        (this.own(4) ? 0.95 : 1) *
        (1 + C.speedStep * this.stats[1]) *
        (1 + this.rush * C.swarm.haste) *
        dt) /
      Math.max(1, Math.hypot(x, y));
    const old = { ...this.p },
      heading = Math.atan2(this.velocity.y, this.velocity.x),
      walked = this.moving;
    this.p = bound({ x: this.p.x + x * v, y: this.p.y + y * v });
    this.moving = !!(x || y);
    if (this.t - (this.steps.at(-1)?.at ?? -1) > 0.1) {
      this.steps.push({ ...this.p, at: this.t });
      if (this.steps.length > 30) this.steps.shift();
    }
    const gust = this.wind;
    if (gust)
      this.p = bound({
        x: this.p.x + gust * C.more.rain.you * dt,
        y: this.p.y,
      });
    for (const s of this.skills)
      s.walked = Math.min(C.rune.walk, s.walked + dist(old, this.p));
    this.still = this.moving ? 0 : this.still + dt;
    if (this.path >= 0 && this.can("wake")) this.wakeStep();
    if (this.stage) this.streetStep(dt);
    if (this.stage) this.closeStep();
    if (this.stage) this.glowStep();
    this.engineStep(dt);
    this.wornStep(dt);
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
      if (
        this.t >= q.at &&
        dist(q, this.p) <
          (q.hot
            ? C.press.radius
            : q.thrown
              ? C.camp.throw.radius
              : C.pool.radius)
      )
        this.hurt(
          q.hot ? 6 : q.thrown ? 0 : 2,
          q,
          true,
          q.hot ? "trail" : "boil",
          q.hot
            ? C.press.damage
            : q.thrown
              ? // Hard-biting stages keep the same few seconds to walk away.
                C.camp.throw.damage / Math.max(1, this.stage?.bite ?? 1) ** 0.6
              : C.pool.damage,
        );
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
      if (this.kit.lines[3] && this.collected % this.kit.lines[3] === 0)
        this.flame();
      this.gain(worth(s) * this.night("exp"));
      return false;
    });
    if (this.t >= this.nextSteam) {
      this.nextSteam += C.steam.interval * this.night("steam");
      if (!this.mobs.some((m) => boss(m.id)))
        this.steam = { ...this.p, at: this.t + C.warning };
      this.discover("a4", this.p);
    }
    if (this.steam && this.t >= this.steam.at) {
      if (dist(this.steam, this.p) < C.blast) this.hurt(-1, this.steam, true);
      const scald = this.night("scald", 0);
      if (scald)
        for (const m of this.around(this.steam, C.blast))
          this.deal(m, scald * this.keep, "react");
      this.steam = undefined;
    }
    this.treat();
    this.eventStep(dt);
    this.defeated = this.defeated.filter((n) => this.t - n.at < 0.44);
    if (this.t >= C.mini && !this.mini) {
      this.mini = true;
      if (this.stage) {
        // Halfway through a story stage: slot five and the branch.
        this.open = true;
        if (this.stage.guest >= 0) {
          const m = this.spawn(this.stage.guest);
          m.guest = true;
          // As tough as the district's own, cut down to a visit.
          m.hp = m.most =
            C.enemies[m.id][0] * this.stage.guestHealth * C.rank.guest;
        }
      } else this.spawn(3);
    }
    const last = this.stage ? this.stage.boss : 4;
    if (this.t >= C.final && !this.final && last >= 0) {
      this.spawn(last);
      this.final = true;
      if (last === 4) this.meet("doors");
    }
    if (this.t >= (C.elites.at[this.carriers] ?? Infinity)) {
      const n = this.carriers++;
      this.spawn(
        this.stage
          ? (this.crew?.[0] ?? this.stage.foes[n % this.stage.foes.length][0])
          : C.elites.types[n % C.elites.types.length],
        true,
      );
      if (this.stage && this.stage.level >= C.lead.level) {
        const m = this.mobs.at(-1)!;
        m.lead = true;
        m.hp = m.most = m.hp * C.lead.health;
        m.rest = this.t + C.lead.aim;
      }
      if (this.stage && this.stage.rank > 1) {
        const a = this.mobs.at(-1)!,
          b = this.spawn(a.id, true);
        b.x = a.x + C.rank.twin;
        b.y = a.y + 20;
      }
      this.meet("elite");
    }
    if (this.stage) {
      // The first stage shows its scissors alone, before the street wakes.
      if (
        this.stage.level === 0 &&
        this.t >= 40 &&
        !this.seen.has("scissors")
      ) {
        this.seen.add("scissors");
        const m = this.spawn(1),
          k = 225 / (dist(m, this.p) || 1);
        m.x = this.p.x + (m.x - this.p.x) * k;
        m.y = this.p.y + (m.y - this.p.y) * k;
        m.hp = m.most = m.hp * 9;
        m.rest = 0;
      }
      this.campStep();
      this.flankStep();
      this.volleyStep();
      this.hordeStep(dt);
      this.rush = Math.max(0, this.rush - dt / C.swarm.rushFade);
      const slow = Math.min(1, dt / 9);
      this.haunt.x += (this.p.x - this.haunt.x) * slow;
      this.haunt.y += (this.p.y - this.haunt.y) * slow;
      this.strays += (dist(this.p, this.haunt) - this.strays) * slow;
      if (this.next <= this.t) {
        const tide = this.tide;
        if (tide) this.troop();
        this.next =
          this.t +
          (tide
            ? (((C.swarm.pack[0] + C.swarm.pack[1]) / 2) *
                Math.max(C.minimumDelay, C.spawnDelay - this.t * C.ramp)) /
              C.swarm.rate /
              tide /
              this.stage.crowd /
              (this.alley?.crowd ?? 1)
            : 0.5);
      }
    } else if (this.next <= this.t) {
      const pack =
        this.t >= this.wave * C.wave
          ? Math.floor((C.pack + this.dusk * C.packGrowth) * this.night("pack"))
          : 1;
      if (pack > 1) this.wave++;
      for (let i = 0; i < pack && this.mobs.length < C.cap; i++)
        this.spawn(this.newcomer());
      this.next =
        this.t + Math.max(C.minimumDelay, C.spawnDelay - this.t * C.ramp);
    }
    this.hits = this.hits.filter((h) => this.t - h.time < C.hitDuration);
    this.takings = this.takings.filter((q) => this.t - q.at < 0.34);
    this.plots = this.plots.filter((q) => this.t < q.until);
    for (const q of this.plots) {
      if (this.t < q.next) continue;
      q.next = this.t + 0.5;
      for (const m of this.around(q, q.radius)) {
        this.deal(m, q.damage, q.skill);
        this.affect(m, SOOT, q.damage, q.skill);
      }
    }
    this.pulls = this.pulls.filter((q) => this.t - q.at < 0.4);
    this.falls = this.falls.filter((q) => this.t - q.at < 0.3);
    for (const h of this.pending.filter((h) => h.at <= this.t)) h.fn();
    this.pending = this.pending.filter((h) => h.at > this.t);
    for (const s of this.skills) if (this.t >= s.next) this.cast(s);
    this.relicStep(dt);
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
            // The many stand closer together than the full-sized.
            const d = dist(m, n) || 0.01,
              need = m.small ? (n.small ? 27 : 36) : n.small ? 36 : gap;
            if (d >= need) continue;
            const k = ((need - d) * 0.48) / d,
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
    this.canopies = this.mobs.filter((m) => m.id === 5 && this.has(m.shut));
    this.mobs = this.mobs.filter((m) => {
      if (m.hp <= 0) {
        this.kills++;
        this.mend(this.boon("warm") * (m.small ? 1 : 12));
        this.count += m.small ? C.swarm.worth : 1;
        this.rush = Math.min(1, this.rush + (m.small ? 1 : 3) / C.swarm.rush);
        this.died(m);
        this.drop({
          ...bound(m),
          id: m.id,
          ...(m.small
            ? {
                worth:
                  C.xp.values[m.id] *
                  C.swarm.worth *
                  (1 - 0.85 * (m.poor ?? 0)),
              }
            : {}),
        });
        if (!m.taken)
          this.defeated.push({ x: m.x, y: m.y, id: m.id, at: this.t });
        if (boss(m.id)) this.warning = undefined;
        if (m.elite) {
          this.tally.big++;
          this.coins += C.coins.elite * this.night("bounty");
          this.award();
        }
        if (boss(m.id)) this.coins += C.coins.boss;
        // The many leave something as seldom as if they were fewer.
        if (this.stage && (!m.small || Math.random() < C.swarm.worth))
          this.spill(m);
        if (this.stage && boss(m.id)) this.bossTook = this.t - (m.born ?? 0);
        if (this.stage && boss(m.id) && !m.guest) {
          this.won = true;
          this.wonAt = this.t;
          this.pools = [];
          for (const n of this.mobs) if (!boss(n.id)) n.hp = 0;
        }
        if (m.id === 3 && !this.stage) {
          this.open = true;
          this.mend(C.bossHeal);
          this.award();
        }
        if (m.id === 4 && !this.stage) this.won = true;
        return false;
      }
      const d = dist(m, this.p) || 1,
        info = C.enemies[m.id];
      if (m.hung) {
        // Nothing touches the street, nothing hurts.
        if (this.t < m.hung.until) return true;
        this.fell(m);
        return true;
      }
      if (d > C.cullDistance && !heavy(m)) return false;
      if (m.elite && d > C.elites.far) {
        const a = Math.random() * Math.PI * 2;
        m.x = this.p.x + Math.cos(a) * C.spawnRadius;
        m.y = this.p.y + Math.sin(a) * C.spawnRadius;
        m.born = this.t;
        return true;
      }
      m.vx = m.x;
      m.vy = m.y;
      if (gust && !m.elite && !m.dash)
        m.x += gust * C.more.rain.push * C.more.rain.light[m.id] * dt;
      if (this.has(m.still)) return true;
      // Bright light: everyone backs away and forgets their attacks.
      if (this.glowing && !boss(m.id)) {
        m.dash = undefined;
        m.shut = 0;
        if (d < C.glow.reach) {
          const k = (dt * info[1] * C.glow.flee) / d;
          m.x -= (this.p.x - m.x) * k;
          m.y -= (this.p.y - m.y) * k;
        }
        return true;
      }
      // A walker who pushes in moves the small ones to the sides.
      if (m.small && this.moving && d < C.swarm.part) {
        const along =
            (m.x - this.p.x) * this.velocity.x +
            (m.y - this.p.y) * this.velocity.y,
          turn =
            (m.y - this.p.y) * this.velocity.x -
            (m.x - this.p.x) * this.velocity.y;
        if (along > 0) {
          const v = Math.hypot(this.velocity.x, this.velocity.y) || 1,
            by = (Math.sign(turn) || 1) * C.swarm.aside * dt;
          m.x -= (this.velocity.y / v) * by;
          m.y += (this.velocity.x / v) * by;
        }
      }
      if (m.post) {
        this.postStep(m, d, dt);
        m.vx = (m.x - m.vx!) / dt;
        m.vy = (m.y - m.vy!) / dt;
        return true;
      }
      if (m.march && this.marchStep(m, dt)) {
        if (d < bulk(m) + C.playerRadius) this.hurt(m.id, m);
        m.vx = (m.x - m.vx!) / dt;
        m.vy = (m.y - m.vy!) / dt;
        return true;
      }
      if (m.id === 1 && (!m.small || m.keen) && this.dashStep(m, d)) {
        if (
          m.dash &&
          this.t >= m.dash.at &&
          dist(m, this.p) < bulk(m) + C.playerRadius
        )
          this.hurt(1, m, false, "dash", C.dash.damage);
        return true;
      }
      if (m.id === 8 && this.dashStep(m, d, C.rail)) {
        if (
          m.dash &&
          this.t >= m.dash.at &&
          dist(m, this.p) < bulk(m) + C.playerRadius
        )
          this.hurt(8, m, false, "dash", C.rail.damage);
        return true;
      }
      if (m.lead) this.leadStep(m, d);
      if (m.id === 2 && !m.small && !m.lead) this.poolStep(m, d);
      if (m.id === 6 && !m.small) this.pressStep(m, d);
      if (m.id === 5 && !m.small) this.canopyStep(m, d);
      const k = Math.min(
        1,
        (dt *
          this.stride(m) *
          this.night("speed") *
          (1 + this.flaw("haste")) *
          (this.alley?.pace ?? 1) *
          (this.puddles.length && this.wading(m) ? C.more.rain.wade : 1) *
          (this.has(m.soot) ? C.soot.speed : 1) *
          (this.has(m.shut) ? 0.35 : 1) *
          (this.glowing ? C.glow.boss : 1) *
          this.drag(m) *
          (objects[this.path]?.slow?.(this, m) ?? 1)) /
          d,
      );
      // In the stages they head for where the walker will be, each a little to
      // its own side, and close in from there.
      let gx = this.p.x - m.x,
        gy = this.p.y - m.y;
      if (this.stage && !heavy(m) && d > C.swarm.near) {
        const c = C.swarm,
          ahead = Math.min(c.lead, d / 150) * (m.eager ?? 0),
          wide = (m.side ?? 0) * c.fan,
          x = gx + this.velocity.x * ahead,
          y = gy + this.velocity.y * ahead,
          size = Math.hypot(x, y) || 1;
        gx = ((x - y * wide) / size) * d;
        gy = ((y + x * wide) / size) * d;
      }
      if (m.leaving) {
        // Back into the fog, and out of the street.
        if (d > 520) return false;
        const u = Math.min(1, (105 * dt) / d);
        m.x -= (this.p.x - m.x) * u;
        m.y -= (this.p.y - m.y) * u;
        return true;
      }
      if (m.small && this.stage && !this.camped) {
        const [turn, pace] = this.gait(m, d),
          cos = Math.cos(turn) * pace,
          sin = Math.sin(turn) * pace;
        [gx, gy] = [gx * cos - gy * sin, gy * cos + gx * sin];
      }
      m.x += gx * k;
      m.y += gy * k;
      m.vx = (m.x - m.vx!) / dt;
      m.vy = (m.y - m.vy!) / dt;
      if (d < bulk(m) + C.playerRadius) {
        if (m.id === 9) {
          this.wet = this.t + C.wet.seconds;
          this.discover("a11", m);
        }
        this.hurt(m.id, m);
      }
      if (boss(m.id) && (!this.warning || this.t > this.warning.at + C.pulse)) {
        this.warning = { ...this.p, at: this.t + C.warning };
        this.discover("a8", this.p);
      }
      if (
        boss(m.id) &&
        this.warning &&
        this.t >= this.warning.at &&
        this.t - dt < this.warning.at &&
        dist(this.warning, this.p) < C.blast
      )
        this.hurt(m.id, m, true);
      return true;
    });
    if (
      this.stage &&
      this.stage.boss < 0 &&
      this.t >= C.duration &&
      !this.cause
    )
      this.won = true;
    if (this.t >= C.duration && !this.won && !this.cause) {
      this.cause = "fog";
      this.attack = "";
    }
  }

  // Seconds without moving.
  still = 0;
  startled = 0;
  // Fresh out of its sleep the object works twice as fast.
  get rushing() {
    return this.woken && this.t < C.wake + C.woken.rush;
  }
  // Just before the object wakes a crowd rushes in, then one wave answers it.
  wakeStep() {
    const w = C.woken;
    const due = [C.wake - w.before, C.wake + w.again][this.startled];
    if (this.t >= due && this.t < due + 1) {
      this.startled++;
      for (let i = 0; i < w.crowd && this.mobs.length < C.cap; i++) {
        const m = this.spawn(this.newcomer()),
          k = (0.62 + Math.random() * 0.25) * C.spawnRadius,
          d = dist(m, this.p) || 1;
        m.x = this.p.x + ((m.x - this.p.x) * k) / d;
        m.y = this.p.y + ((m.y - this.p.y) * k) / d;
      }
    }
    if (this.t < C.wake || "wake" in this.spikes) return;
    this.spike("wake");
    if (this.t > C.wake + 1) return;
    this.swingAt = this.stampAt = this.t;
    this.bursts.push({
      ...this.p,
      from: { ...this.p },
      kind: this.path > 2 ? -this.path : this.path,
      at: this.t,
      radius: w.reach,
    });
    for (const m of this.around(this.p, w.reach)) {
      this.deal(m, w.blast * this.keep, "relic");
      this.shove(m, 60);
    }
  }
  shove(m: Mob, by: number, from: Point = this.p) {
    if (heavy(m)) return;
    const k = by / (dist(m, from) || 1);
    m.x += (m.x - from.x) * k;
    m.y += (m.y - from.y) * k;
    if (m.dash && this.t < m.dash.at) {
      m.dash = undefined;
      m.rest = this.t + C.dash.rest / 2;
    }
  }
  // Umbrellas stop and open, irons leave a hot trail.
  canopyStep(m: Mob, d: number) {
    const c = C.canopy;
    if (this.has(m.shut) || this.t < (m.rest ?? 0) || d > 380) return;
    m.shut = this.t + c.seconds;
    m.rest = this.t + c.every * (0.85 + Math.random() * 0.3);
    this.discover("a3", m);
  }
  pressStep(m: Mob, d: number) {
    const c = C.press;
    if (this.t < (m.rest ?? 0) || d > c.near) return;
    if (this.pools.filter((q) => q.hot).length >= c.most) return;
    m.rest = this.t + c.every;
    this.pools.push({
      x: m.x,
      y: m.y,
      from: { x: m.x, y: m.y },
      at: this.t + 0.25,
      until: this.t + c.seconds,
      hot: true,
    });
    this.discover("a2", m);
  }
  // The street's own rule in each district.
  lamps: Lamp[] = [];
  vents: (Point & { at: number })[] = [];
  nextVent = C.rules.vents.start;
  tram?: { y: number; way: number; at: number; end: number; hit: Set<Mob> };
  nextTram = C.rules.trams.start;
  // Full Lamp: decided once, then waits in the street until it is picked up.
  oil?: Point & { at: number };
  oilAt = -1;
  glowEnd = 0;
  get glowing() {
    return this.t < this.glowEnd;
  }
  glowStep() {
    const c = C.glow;
    if (this.oilAt < 0) {
      this.oilAt =
        this.can("glow") && Math.random() < c.chance
          ? C.duration * (c.from + Math.random() * (c.until - c.from))
          : Infinity;
    }
    if (this.t >= this.oilAt && !this.oil) {
      this.oilAt = Infinity;
      // Somewhere that can be reached: near, in the arena, inside the ring.
      const ring = this.closing;
      let q: Point = { ...this.p };
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2,
          v = bound({
            x: this.p.x + Math.cos(a) * c.away,
            y: this.p.y + Math.sin(a) * c.away,
          });
        if (ring && dist(v, ring.to) > ring.to.r - 60) continue;
        if (dist(v, this.p) < c.away * 0.6) continue;
        q = v;
        break;
      }
      this.oil = { ...q, at: this.t };
      this.meet("oil");
    }
    if (this.oil && dist(this.oil, this.p) < 34) {
      this.oil = undefined;
      this.glowEnd = this.t + c.seconds;
      this.meet("glow");
    }
  }
  // The fog closes in: where it stands, and the ring it walks to next.
  closing?: {
    step: number;
    from: Point & { r: number };
    to: Point & { r: number };
    at: number;
  };
  // Safe circle right now.
  get safe() {
    const f = this.closing;
    if (!f) return;
    const u = Math.max(0, Math.min(1, (this.t - f.at) / C.closing.walk));
    return {
      x: f.from.x + (f.to.x - f.from.x) * u,
      y: f.from.y + (f.to.y - f.from.y) * u,
      r: f.from.r + (f.to.r - f.from.r) * u,
    };
  }
  closeStep() {
    const c = C.closing,
      step = this.closing ? this.closing.step + 1 : 0;
    if (this.stage!.rank < c.rank) return;
    if (
      step < c.at.length &&
      this.t >= C.duration * c.at[step] &&
      (!this.closing || this.t > this.closing.at + c.walk)
    ) {
      const r = c.radii[step],
        from = this.safe ?? { x: 0, y: 0, r: C.arena * 1.45 },
        // Around the walker, but whole inside the arena and the last ring.
        room = C.arena - Math.min(r, C.arena),
        to = {
          x: Math.max(-room, Math.min(room, this.p.x)),
          y: Math.max(-room, Math.min(room, this.p.y)),
          r,
        };
      if (this.closing) {
        const d = dist(to, from) || 1,
          k = Math.min(1, (from.r - r) / d);
        to.x = from.x + (to.x - from.x) * k;
        to.y = from.y + (to.y - from.y) * k;
      }
      this.closing = { step, from, to, at: this.t + c.notice };
      this.discover("a6", this.p);
    }
    const now = this.safe;
    if (now && dist(this.p, now) > now.r)
      this.hurt(-4, now, false, "mist", c.damage);
  }
  // How much light and spilled tea slow an enemy.
  drag(m: Mob) {
    const c = C.rules.lamps;
    if (this.spills.some((q) => dist(q, m) < q.r + bulk(m))) return 0.5;
    return this.lamps.some((l) => this.t < l.lit && dist(l, m) < c.radius)
      ? c.slow
      : 1;
  }
  get pace() {
    return (this.stage?.rank ?? 1) > 2 ? C.rank.street : 1;
  }
  // Counts for the stage's small tasks.
  tally = { lamp: 0, crush: 0, vent: 0, boil: 0, big: 0, bigs: 0 };
  bossTook = Infinity;
  fulfilled(t: Task) {
    const n = this.tally;
    return {
      whole: this.hp >= this.full / 2,
      big: n.big > 0 && n.big === n.bigs,
      meet: this.reactions >= 60,
      lamp: n.lamp >= 3,
      vent: !n.vent,
      crush: n.crush >= 15,
      boil: !n.boil,
      swift: this.bossTook <= 45,
    }[t];
  }
  streetStep(dt: number) {
    const { rules } = this.stage!,
      c = C.rules;
    if (rules.includes(LAMPS))
      for (const l of this.lamps) {
        if (this.t < l.lit) {
          if (dist(l, this.p) < c.lamps.radius) this.mend(c.lamps.heal * dt);
          continue;
        }
        if (this.t < l.rest || dist(l, this.p) > c.lamps.reach) {
          l.hold = 0;
          continue;
        }
        l.hold += dt;
        if (l.hold < c.lamps.hold) continue;
        l.hold = 0;
        l.lit = this.t + c.lamps.seconds * this.pace;
        this.tally.lamp++;
        l.rest = l.lit + c.lamps.rest;
        this.meet("lamp");
      }
    if (rules.includes(VENTS)) {
      const v = c.vents;
      if (this.t >= this.nextVent) {
        this.nextVent = this.t + v.every * this.pace;
        this.discover("a4", this.p);
        this.vents = grates
          .map((g) => ({ ...g, k: dist(g, this.p) + Math.random() * 160 }))
          .sort((a, b) => a.k - b.k)
          .slice(0, 4)
          .map(({ x, y }) => ({ x, y, at: this.t + v.warning }));
      }
      for (const q of this.vents) {
        if (this.t < q.at) continue;
        for (const m of this.around(q, v.radius)) {
          this.deal(m, v.scald * this.keep * this.stage!.health, street);
          this.shove(m, 30, q);
        }
        if (dist(q, this.p) < v.radius) this.hurt(-2, q, true, "jet", v.damage);
        this.steamed.push({ x: q.x, y: q.y, at: this.t });
      }
      this.vents = this.vents.filter((q) => this.t < q.at);
    }
    if (rules.includes(TRAMS)) {
      const v = c.trams,
        length = C.arena * 2 + 400;
      if (!this.tram && this.t >= this.nextTram) {
        this.nextTram = this.t + v.every * this.pace;
        const y = [...v.tracks].sort(
          (a, b) => Math.abs(a - this.p.y) - Math.abs(b - this.p.y),
        )[Math.random() < 0.75 ? 0 : 1];
        this.discover("a5", this.p);
        this.tram = {
          y,
          way: Math.random() < 0.5 ? 1 : -1,
          at: this.t + v.warning,
          end: this.t + v.warning + length / v.speed,
          hit: new Set(),
        };
      }
      const a = this.tram;
      if (a && this.t >= a.at) {
        const q = this.tramAt(a);
        for (const m of this.mobs)
          if (
            m.hp > 0 &&
            !a.hit.has(m) &&
            Math.abs(m.x - q.x) < 80 &&
            Math.abs(m.y - q.y) < v.wide + bulk(m)
          ) {
            a.hit.add(m);
            this.tally.crush++;
            this.deal(
              m,
              v.crush * this.keep * this.stage!.health * (heavy(m) ? 0.35 : 1),
              street,
            );
          }
        if (
          Math.abs(this.p.x - q.x) < 74 &&
          Math.abs(this.p.y - q.y) < v.wide + C.playerRadius
        )
          this.hurt(-3, q, false, "rails", v.damage);
        if (this.t >= a.end) this.tram = undefined;
      }
    }
  }
  steamed: (Point & { at: number })[] = [];
  tramAt(a: { y: number; way: number; at: number }) {
    return {
      x: a.way * (-C.arena - 200 + (this.t - a.at) * C.rules.trams.speed),
      y: a.y,
    };
  }
  // Loot: found pieces and memory cards.
  loot: Loot[] = [];
  // Better pieces waiting to be compared, and everything picked up so far.
  finds: Item[] = [];
  found: Item[] = [];
  memos: number[] = [];
  // Kills of each monster since its last card.
  pity: number[] = [];
  spill(m: Mob) {
    const { level, lv, luck, rank } = this.stage!,
      known = star(level),
      drop = (more: Partial<Loot>) =>
        this.loot.push({
          ...bound({
            x: m.x + Math.random() * 30 - 15,
            y: m.y + Math.random() * 30 - 15,
          }),
          at: this.t,
          ...more,
        });
    if (m.elite || boss(m.id) || Math.random() < C.finds.chance)
      drop({ item: find(lv, luck, boss(m.id) ? 2 : 0, known, rank) });
    if (boss(m.id)) drop({ item: find(lv, luck, 1, known, rank) });
    // Counted from the first stage, so nothing is wasted before cards arrive.
    const n = (this.pity[m.id] = (this.pity[m.id] ?? 0) + 1),
      card = memories[m.id];
    if (
      card &&
      this.can("memory") &&
      (n >= card.pity || Math.random() < (1 + (rank - 1) * 0.25) / card.odds)
    ) {
      this.pity[m.id] = 0;
      drop({ card: m.id });
    }
  }
  lootStep(dt: number, all = false) {
    this.loot = this.loot.filter((s) => {
      const d = dist(s, this.p);
      if (!all) {
        if (!s.pulling && (d > C.finds.pull || this.t < s.at + 0.35))
          return true;
        s.pulling = true;
        const k = Math.min(1, (dt * C.xp.velocity) / (d || 1));
        s.x += (this.p.x - s.x) * k;
        s.y += (this.p.y - s.y) * k;
        if (d * (1 - k) > C.xp.grab) return true;
      }
      if (s.item) {
        this.found.push(s.item);
        if (!all && change(this.kit, s.item) > 0) this.finds.push(s.item);
      }
      if (s.card !== undefined) {
        this.memos.push(s.card);
        if (!all)
          this.say(T.say.memory(T.memories[s.card].name), "memory", "+1");
      }
      return false;
    });
  }
  // What worn pieces, their marks and memory cards do.
  spills: (Point & { r: number; until: number })[] = [];
  trail: (Point & { at: number })[] = [];
  slashes: (Point & { angle: number; at: number; reach: number })[] = [];
  jaws?: Point & { at: number };
  wraith?: Point & { angle: number; at: number; hit: Set<Mob> };
  guardAt = 0;
  canopyAt = 0;
  clocks: number[] = [];
  straight = 0;
  deaths = 0;
  // Fires at most once in `every` seconds. `slot` is any free number.
  due(slot: number, every: number) {
    if (this.t < (this.clocks[slot] ??= this.t + every * 0.5)) return false;
    this.clocks[slot] = this.t + every;
    return true;
  }
  worn(card: number) {
    return this.kit.cards.includes(card);
  }
  flame() {
    const b = C.worn.flame;
    this.bursts.push({
      ...this.p,
      from: { ...this.p },
      kind: 3,
      at: this.t,
      radius: b.radius,
    });
    for (const m of this.around(this.p, b.radius)) {
      this.deal(m, b.damage * this.keep, "k3");
      this.ignite(m, b.damage * C.burn.share);
    }
  }
  wornDeath(m: Mob) {
    const { lines } = this.kit;
    const near = (n: number, reach: number) =>
      this.around(m, reach, m)
        .sort((a, b) => dist(a, m) - dist(b, m))
        .slice(0, n);
    if (lines[0] && this.has(m.burn))
      for (const n of near(lines[0], 130)) this.smear(n);
    if (lines[1] && this.has(m.crack))
      for (const n of near(lines[1], 190)) {
        this.deal(n, C.worn.shard * this.keep, "k1");
        this.hits.push({
          x: n.x,
          y: n.y,
          from: { x: m.x, y: m.y },
          line: false,
          time: this.t,
          color: C.skills[7][4],
          radius: 14,
          skill: 7,
          rune: -1,
        });
      }
    if (lines[2] && this.has(m.mark))
      for (const n of near(lines[2], 190)) this.seal(n);
    if (
      this.worn(7) &&
      Math.floor(this.deaths / C.worn.bag.each) <
        Math.floor((this.deaths += m.small ? 0.34 : 1) / C.worn.bag.each + 1e-9)
    )
      for (const n of near(3, 280)) {
        this.deal(n, C.worn.bag.damage * this.keep, "c7");
        this.seal(n);
        this.shove(n, 40, m);
        this.slashes.push({
          x: m.x,
          y: m.y,
          angle: Math.atan2(n.y - m.y, n.x - m.x),
          at: this.t,
          reach: -dist(n, m),
        });
      }
    // Next step, because the crowd is being sorted right now.
    if (m.id === 7 && !m.inner && !m.small)
      this.pending.push({
        at: this.t,
        fn: () => {
          for (
            let i = 0;
            i < C.inside.count && this.mobs.length < C.swarm.cap;
            i++
          ) {
            const n = this.spawn(C.inside.types[i]);
            n.hp *= 0.6;
            Object.assign(n, {
              x: m.x + (i ? 24 : -24),
              y: m.y,
              inner: true,
              most: n.hp,
              born: this.t - 0.4,
            });
          }
        },
      });
  }
  // Shields from worn pieces. True when one took the hit.
  wornGuard() {
    const g = this.kit.marks[1],
      take = () => {
        this.immune = this.t + C.iframes;
        this.guarded = this.t;
        this.source = -9;
        this.meet("guard");
        return true;
      };
    if (this.worn(5) && this.still >= 1.2 && this.t >= this.canopyAt) {
      this.canopyAt = this.t + C.worn.canopy;
      for (const m of this.around(this.p, 150)) this.split(m);
      return take();
    }
    if (g && this.t >= this.guardAt) {
      this.guardAt = this.t + C.worn.guard[g - 1];
      return take();
    }
    return false;
  }
  guarded = -9;
  wornHurt() {
    if (this.kit.lines[6]) {
      for (const m of this.around(this.p, 170))
        this.shove(m, this.kit.lines[6]);
      this.steamed.push({ ...this.p, at: this.t });
    }
    if (this.worn(0)) this.tea();
  }
  tea() {
    this.spills = [
      ...this.spills.slice(-2),
      { ...this.p, r: C.worn.tea.radius, until: this.t + C.worn.tea.seconds },
    ];
  }
  slash(angle: number, reach: number, damage: number, by: string) {
    this.slashes.push({ ...this.p, angle, at: this.t, reach });
    for (const m of this.around(this.p, reach)) {
      const off = Math.atan2(m.y - this.p.y, m.x - this.p.x) - angle;
      if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.75)
        this.deal(m, damage * this.keep, by);
    }
  }
  get facing() {
    return { east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 }[
      this.face
    ];
  }
  wornStep(dt: number) {
    if (this.loot.length) this.lootStep(dt);
    if (this.steamed.length)
      this.steamed = this.steamed.filter((q) => this.t - q.at < 0.6);
    const { marks, cards } = this.kit,
      w = C.worn;
    if (!marks[0] && !marks[2] && !cards.length) return;
    this.slashes = this.slashes.filter((s) => this.t - s.at < 0.3);
    if (
      marks[0] &&
      this.nearest(this.p, w.slash.reach) &&
      this.due(0, w.slash.every)
    ) {
      this.slash(this.facing, w.slash.reach, w.slash.damage, "m0");
      if (marks[0] > 1)
        this.slash(this.facing + Math.PI, w.slash.reach, w.slash.damage, "m0");
    }
    if (marks[2] && this.due(1, 0.45))
      for (const q of this.wisps)
        for (const m of this.around(q, 26)) {
          this.deal(m, w.wisp * this.keep, "m2");
          this.ignite(m, w.wisp * C.burn.share);
        }
    if (cards.includes(1)) {
      this.straight =
        this.moving && Math.abs(this.turn) < 0.25 ? this.straight + dt : 0;
      if (this.straight >= 1.5 && this.due(2, w.cut.rest)) {
        this.straight = 0;
        const a = Math.atan2(this.velocity.y, this.velocity.x);
        this.wraith = { ...this.p, angle: a, at: this.t, hit: new Set() };
      }
      const b = this.wraith;
      if (b) {
        const u = (this.t - b.at) * w.cut.speed,
          q = {
            x: b.x + Math.cos(b.angle) * u,
            y: b.y + Math.sin(b.angle) * u,
          };
        for (const m of this.around(q, 30))
          if (!b.hit.has(m)) {
            b.hit.add(m);
            this.deal(m, w.cut.damage * this.keep, "c1");
            this.split(m);
          }
        if (u > w.cut.length) this.wraith = undefined;
      }
    }
    if (cards.includes(2) && this.mobs.length && this.due(3, w.soup.every)) {
      let best: Mob | undefined,
        most = 0;
      for (const m of this.around(this.p, 300)) {
        const n = this.around(m, w.soup.radius).length;
        if (n > most) [best, most] = [m, n];
      }
      if (best) {
        const q = { x: best.x, y: best.y };
        this.pending.push({
          at: this.t + 0.4,
          fn: () => {
            this.steamed.push({ ...q, at: this.t });
            for (const m of this.around(q, w.soup.radius)) {
              this.deal(m, w.soup.damage * this.keep, "c2");
              // Boiling water sets soot off like fire does.
              if (this.has(m.soot)) this.affect(m, FIRE, 0);
            }
          },
        });
      }
    }
    if (cards.includes(3) && this.due(4, 16)) {
      this.stopped = this.t;
      for (const m of this.around(this.p, 210))
        if (!heavy(m)) m.still = this.t + 1.4;
    }
    if (cards.includes(4) && this.nearest(this.p, 200) && this.due(5, 11)) {
      const q = { ...this.p };
      this.jaws = { ...q, at: this.t };
      this.gather(q, 220, 60);
      this.pending.push({
        at: this.t + 0.35,
        fn: () => {
          for (const m of this.around(q, 130))
            this.deal(m, w.jaws * this.keep, "c4");
        },
      });
    }
    if (cards.includes(6)) {
      if (this.moving && this.due(6, 0.35))
        this.trail.push({ ...this.p, at: this.t });
      this.trail = this.trail.filter((q) => this.t - q.at < w.trail.seconds);
      if (this.due(7, 0.6))
        for (const m of this.mobs)
          if (m.hp > 0 && this.trail.some((q) => dist(q, m) < 24 + bulk(m))) {
            this.deal(m, w.trail.damage * this.keep, "c6");
            if (this.has(m.soot)) this.affect(m, FIRE, 0);
          }
    }
    if (cards.includes(8) && this.nearest(this.p, 260) && this.due(8, 13)) {
      this.lastTram = { ...this.p, angle: this.facing, at: this.t };
      for (const m of this.mobs) {
        const x = m.x - this.p.x,
          y = m.y - this.p.y,
          c = Math.cos(this.facing),
          s = Math.sin(this.facing);
        if (
          Math.abs(x * c + y * s) < 420 &&
          Math.abs(y * c - x * s) < 44 + bulk(m)
        )
          this.deal(
            m,
            w.ghostTram * this.keep * (this.has(m.mark) ? 2 : 1),
            "c8",
          );
      }
    }
    this.spills = this.spills.filter((q) => this.t < q.until);
  }
  stopped = -9;
  lastTram?: Point & { angle: number; at: number };
  // Small flames circling the walker from the charm's mark.
  get wisps() {
    const n = [0, 1, 3][this.kit.marks[2]];
    return Array.from({ length: n }, (_, i) => {
      const a = this.t * 2.6 + (i * Math.PI * 2) / n;
      return {
        x: this.p.x + Math.cos(a) * 74,
        y: this.p.y + Math.sin(a) * 60,
      };
    });
  }
}
// Damage from the street itself. Never counted as anyone's build.
export const street = "street";
// Fixed grates in the laundry quarter.
export const grates: Point[] = Array.from({ length: 25 }, (_, i) => ({
  x: ((i % 5) - 2) * 350 + Math.sin(i * 7.3) * 70,
  y: (Math.floor(i / 5) - 2) * 350 + Math.cos(i * 4.1) * 70,
}));
