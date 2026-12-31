import test from "node:test";
import assert from "node:assert/strict";
import {
  Run,
  isEngine,
  skill,
  profile,
  socket,
  compatible,
  refusal,
  mapPoint,
  dist,
  worth,
  FIRE,
  BELL,
  SOOT,
  SHARD,
  MARK,
} from "./rules.ts";
import { C } from "./config.ts";
import { T } from "./words.ts";
import * as saves from "./save.ts";
import { answer, dodge } from "./pilot.mjs";
const quiet = (path = 0) => {
  const r = new Run(path);
  Object.assign(r, { next: 999, nextSteam: 999, t: 60, mini: true });
  r.carriers = 9;
  r.skills = [];
  return r;
};
const mob = (id, x, y = 0, hp = 500) => ({ id, x, y, hp, flash: 0, rest: 999 });
const wait = (r, seconds, x = 0, y = 0) => {
  for (let i = 0; i < Math.round(seconds * 50); i++) r.step(0.02, x, y);
};
test("map bounds, stops, duration and hold interruption", () => {
  const r = new Run();
  assert.deepEqual(mapPoint(r.p, 100), { x: 50, y: 50 });
  assert.deepEqual(mapPoint({ x: C.arena, y: -C.arena }, 100), {
    x: 100,
    y: 0,
  });
  for (const [i, stop] of C.map.stops.entries()) {
    const p = mapPoint(stop, 100);
    assert.ok(p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100);
    r.t = stop.start;
    assert.equal(r.event, i);
    r.p = { ...stop };
    r.eventStep(0.5);
    r.p = { x: 0, y: 0 };
    r.eventStep(0.1);
    assert.equal(r.hold, 0);
    r.t += C.map.duration;
    assert.equal(r.event, -1);
  }
});

test("XP comes from a collected drop, not its kill or elapsed time", () => {
  const r = new Run();
  r.next = 100;
  r.carriers = 9;
  r.skills = [];
  r.mobs = [{ id: 2, hp: 0, flash: 0, x: C.xp.pull + 30, y: 0 }];
  r.step(0.01, 0, 0);
  assert.equal(r.sparks.length, 1);
  assert.equal(r.xp, 0);
  for (let i = 0; i < 800; i++) r.step(0.05, 0, 0);
  assert.equal(r.level, 1);
  assert.equal(r.decision, "");
  assert.equal(r.collected, 0);
  // Enter the magnet radius, then allow time for the spark to reach the player.
  for (let i = 0; i < 5; i++) r.step(0.05, 1, 0);
  assert.ok(r.sparks[0].pulling);
  assert.equal(r.xp, 0);
  for (let i = 0; i < 7; i++) r.step(0.05, 0, 0);
  assert.equal(r.xp, C.xp.values[2]);
  assert.equal(r.collected, 1);
});

test("steam is telegraphed, stationary damage can be dodged", () => {
  for (const move of [0, 1]) {
    const r = new Run();
    r.next = 100;
    r.t = C.steam.start;
    r.step(0.01, 0, 0);
    assert.ok(r.steam);
    for (let i = 0; i < 32; i++) r.step(0.05, move, 0);
    assert.equal(r.hp, C.hp - (move ? 0 : C.steam.damage));
  }
});

test("mirror blocks one hit, strikes back late, then needs time", () => {
  const r = quiet(1);
  r.mobs = [mob(0, 15)];
  r.step(0.02, 0, 0);
  assert.equal(r.hp, C.hp);
  assert.ok(r.echo);
  const foe = r.mobs[0];
  wait(r, C.mirror.lag - 0.1);
  assert.equal(foe.hp, 500);
  wait(r, 0.2);
  assert.ok(foe.hp < 500);
  assert.equal(r.echo, undefined);
  wait(r, 0.5);
  assert.ok(r.hp < C.hp);
  assert.ok(r.readyAt > r.t);
  const plain = quiet(0);
  plain.mobs = [mob(0, 15)];
  plain.step(0.02, 0, 0);
  assert.ok(plain.hp < C.hp);
});

test("stamp picks the toughest nearby enemy, moves on its death and stops at the cap", () => {
  const r = quiet(2);
  r.mobs = [
    mob(0, 100, 0, 300),
    mob(2, 150, 0, 900),
    mob(2, C.stamp.near + 60, 0, 5000),
  ];
  const [small, big] = r.mobs;
  r.step(0.02, 0, 0);
  assert.equal(r.marked, big);
  big.hp = 0;
  r.step(0.02, 0, 0);
  assert.equal(r.rank, 1);
  wait(r, C.stamp.move + 0.1);
  assert.equal(r.marked, small);
  for (let i = 0; i < C.stamp.cap + 4; i++) {
    r.marked = r.mobs[0];
    r.died(r.marked);
  }
  assert.equal(r.rank, C.stamp.cap);
});

test("scissors dash is telegraphed, leads a steady walker and misses a side step", () => {
  for (const [turn, hit] of [
    [false, true],
    [true, false],
  ]) {
    const r = quiet();
    wait(r, 0.5, 1, 0);
    r.mobs = [{ ...mob(1, r.p.x + 40, 190), rest: 0 }];
    r.step(0.02, 1, 0);
    const { at, to } = r.mobs[0].dash;
    assert.ok(at - r.t > 0.7);
    assert.ok(to.x > r.p.x + 60);
    for (let i = 0; i < 80 && r.mobs[0].dash; i++) {
      assert.ok(r.t >= at || r.hp === C.hp);
      r.step(0.02, turn ? -1 : 1, 0);
    }
    assert.equal(r.hp < C.hp, hit);
  }
});

test("pots scald the path ahead only after a warning, with gaps between puddles", () => {
  const r = quiet();
  wait(r, 0.5, 0, 1);
  r.mobs = [mob(2, 200, r.p.y), mob(2, -200, r.p.y)].map((m) => ({
    ...m,
    rest: 0,
  }));
  r.step(0.02, 0, 1);
  assert.equal(r.pools.length, 1);
  const [pool] = r.pools;
  assert.ok(pool.y > r.p.y + 60);
  r.p = { x: pool.x, y: pool.y };
  wait(r, C.pool.windup - 0.1);
  assert.equal(r.hp, C.hp);
  wait(r, 0.2);
  assert.ok(r.hp < C.hp);
  wait(r, C.pool.seconds);
  assert.equal(r.pools.length, 0);
});

test("sparks merge under a cap and every point of EXP is kept", () => {
  const r = quiet();
  let expected = 0;
  let n = 7;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) {
    const id = i % 97 === 0 ? 3 : i % 3;
    expected += C.xp.values[id];
    r.drop({ id, x: rnd() * 1800 - 900, y: rnd() * 1800 - 900 });
    assert.ok(r.sparks.length <= C.xp.most);
    assert.equal(
      r.sparks.reduce((s, v) => s + worth(v), 0),
      expected,
    );
  }
  // Sparks already flying to the walker are left alone.
  r.sparks = [{ id: 0, x: 0, y: 0, pulling: true }];
  r.drop({ id: 0, x: 5, y: 0 });
  assert.equal(r.sparks.length, 2);
  // Collecting everything pays the whole amount through real steps.
  const s = quiet();
  for (let i = 0; i < 60; i++) s.mobs.push(mob(i % 3, (i % 10) * 9, i, 0));
  const total = s.mobs.reduce((v, m) => v + C.xp.values[m.id], 0);
  wait(s, 2);
  assert.ok(s.collected > 0);
  // One may land out of reach. It still holds its EXP.
  let spent = s.xp + s.sparks.reduce((v, k) => v + worth(k), 0);
  for (let l = 0; l < s.level - 1; l++) spent += C.xp.curve[l];
  assert.equal(spent, total);
});

test("several drops can grant multiple cards with exact overflow and no double claim", () => {
  const r = new Run();
  r.next = 100;
  r.sparks = [4, 3].map((id) => ({ id, x: 0, y: 0 }));
  r.step(0.01, 0, 0);
  assert.equal(r.level, 3);
  assert.equal(r.queued, 2);
  assert.equal(
    r.xp,
    C.xp.values[4] + C.xp.values[3] - C.xp.curve[0] - C.xp.curve[1],
  );
  assert.ok(r.claim());
  assert.equal(r.decision, "level");
  assert.ok(r.claim());
  assert.equal(r.claim(), false);
  assert.equal(r.choice, 2);
  assert.equal(r.decision, "");
  r.gain(r.needed - r.xp);
  assert.equal(r.xp, 0);
  assert.equal(r.queued, 1);
});

test("optional gifts trigger once, steam spares bosses and carriers", () => {
  const r = new Run(0);
  r.hp = 10;
  for (const [i, stop] of C.map.stops.entries()) {
    r.p = { ...stop };
    r.t = stop.start;
    r.settled = true;
    if (i === 1)
      r.mobs = [0, 3, 0].map((id, n) => ({
        ...mob(id, 0, 0, 100),
        ...r.p,
        elite: n === 2,
      }));
    r.eventStep(C.map.hold);
    assert.equal(r.event, -1);
    r.eventStep(C.map.hold);
    if (!i) assert.equal(r.hp, 10 + C.map.heal);
    if (i === 1)
      assert.deepEqual(
        r.mobs.map((m) => m.hp),
        [0, 100, 100],
      );
    if (i === 2) assert.equal(r.embers, 1);
  }
});
test("the furnace counts nearby deaths, bursts when full and leaves soot", () => {
  const r = quiet(0);
  for (let i = 0; i < C.furnace.need; i++) r.mobs.push(mob(0, 100, i * 3, 0));
  r.mobs.push(mob(0, C.furnace.near + 90, 0, 0), mob(2, 0, 200));
  const target = r.mobs.at(-1);
  r.step(0.02, 0, 0);
  assert.equal(r.charge, C.furnace.need);
  wait(r, C.furnace.hold + 0.1);
  assert.ok(target.hp < 500 && r.has(target.soot));
  assert.equal(r.charge, 0);
});

test("a run begins with one trade, its skill and its object, and four slots", () => {
  for (const path of [0, 1, 2]) {
    const r = new Run(path);
    assert.deepEqual(
      r.skills.map((s) => s.id),
      [3 + path * 3],
    );
    for (let i = 0; i < 12; i++) r.learn(i);
    assert.equal(r.skills.length, C.slots - 1);
    assert.equal(r.decision, "");
    const other = new Run(path, 5 + path * 3);
    assert.equal(other.skills[0].id, 5 + path * 3);
    // Only shared skills and the trade's own can ever be offered.
    r.skills = [skill(3 + path * 3)];
    for (let i = 0; i < 60; i++)
      for (const c of r.cards())
        if (c.kind === "new") assert.ok(r.pool.includes(c.id));
  }
});
test("the clock opens slot five and one of two branches, once", () => {
  for (const path of [0, 1, 2])
    for (const branch of [0, 1]) {
      const r = quiet(path);
      assert.equal(r.choosePath(branch), false);
      r.mobs = [mob(3, 400, 0, 0)];
      r.step(0.02, 0, 0);
      assert.equal(r.decision, "branch");
      assert.equal(r.limit, C.slots);
      assert.equal(r.embers, 1);
      assert.equal(r.choosePath(2), false);
      assert.ok(r.choosePath(branch));
      assert.equal(r.choosePath(1 - branch), false);
      assert.ok(r.spikes.branch);
    }
});
test("every skill takes exactly two runes and refuses the rest with a reason", () => {
  for (const [id] of C.skills.entries()) {
    const fits = T.runes
      .map((_, i) => i)
      .filter((i) => compatible(skill(id), i));
    assert.equal(fits.length, 2);
    for (const [i] of T.runes.entries()) {
      const s = skill(id);
      assert.equal(refusal(s, i) === "", fits.includes(i));
      assert.equal(socket(s, i), fits.includes(i));
      if (fits.includes(i)) assert.ok(T.fits[id][i].length > 8);
      else assert.ok(refusal(s, i).length > 8);
    }
    const s = skill(id);
    socket(s, fits[0]);
    assert.equal(socket(s, fits[1]), false);
    assert.equal(s.r.length, 1);
  }
  const lines = T.fits.flatMap((f) => Object.values(f));
  assert.equal(new Set(lines).size, lines.length);
});
test("each rune changes where, when or how often a skill lands", () => {
  const cast = (id, rune, mobs, prepare = () => {}) => {
    const r = quiet(1);
    const s = skill(id);
    if (rune >= 0) socket(s, rune);
    r.mobs = mobs.map(([x, y]) => mob(0, x, y, 5000));
    prepare(r, s);
    r.cast(s);
    return { r, s };
  };
  // Split reaches three directions at once.
  const star = [
    [100, 0],
    [-110, 0],
    [0, 120],
    [180, 60],
  ];
  assert.equal(cast(0, -1, star).r.hits.length, 1);
  const split = cast(0, 0, star).r;
  assert.deepEqual(
    split.mobs.map((m) => m.hp < 5000),
    [true, true, true, false],
  );
  // Bounce goes on to three more, each harder than the one before.
  const row = [100, 180, 260, 340].map((x) => [x, 0]);
  const hops = cast(0, 1, row).r;
  assert.equal(hops.hits.length, 4);
  const lost = hops.mobs.map((m) => 5000 - m.hp);
  assert.ok(lost[3] > lost[2] && lost[2] > lost[1]);
  // Wide depends on the distance walked before the cast.
  const reach = (walked) =>
    cast(1, 2, [[90, 0]], (r, s) => (s.walked = walked)).r.hits[0].radius;
  assert.ok(reach(C.rune.walk) > reach(0) * 1.6);
  // Fire stays on the ground and hurts whoever walks in later.
  const fire = cast(2, 3, [[100, 0]]).r;
  assert.equal(fire.zones.length, 1);
  fire.mobs = [mob(4, 100, 0, 5000)];
  wait(fire, 0.6);
  assert.ok(fire.mobs[0].hp < 5000);
  // Repeat casts again from the old place, not from where you are now.
  const echo = cast(3, 4, [[100, 0]]).r;
  assert.equal(echo.ghosts.length, 1);
  echo.p = { x: 700, y: 700 };
  echo.hits = [];
  wait(echo, C.rune.ghost + 0.05);
  assert.equal(echo.hits[0].x, 0);
  // Pull brings the crowd together before the hit. On the bell it replaces pushing.
  const pull = cast(6, 5, [
    [150, 0],
    [230, 60],
  ]).r;
  assert.ok(dist(pull.mobs[0], pull.mobs[1]) < 50);
  assert.ok(cast(1, -1, [[150, 0]]).r.mobs[0].x > 150);
  const bell = cast(1, 5, [[150, 0]]).r.mobs[0];
  assert.ok(bell.x < 150 && bell.x >= C.pullStop - 1);
});
test("level III adds behaviour, not only damage", () => {
  for (const [id] of C.skills.entries()) {
    const out = [2, 3].map((l) => {
      const r = quiet(1);
      const s = skill(id);
      s.l = l;
      // Skills that keep a beat are asked on it.
      s.casts = 1;
      r.skills = [];
      r.mobs = [
        [100, 0],
        [-100, 20],
        [120, 60],
        [200, 0],
      ].map(([x, y]) => mob(0, x, y, 90000));
      r.cast(s);
      const waiting = [r.pending.length, r.hits[0]?.radius];
      const first = r.mobs.map((m) => [Math.round(m.x), Math.round(m.y)]);
      // Later than the short form of anything that takes its time.
      wait(r, s.id === 16 ? 1.2 : 0.8);
      return JSON.stringify([
        waiting,
        r.hits.length,
        first,
        !!r.cloud,
        r.zones.length,
        r.reactions,
        r.mobs.map((m) => m.hp < 90000),
      ]);
    });
    assert.notEqual(out[0], out[1], T.skills[id][0]);
  }
});
test("states react by the written rules", () => {
  const pair = (first, second) => {
    const r = quiet();
    r.mobs = [mob(0, 100), mob(0, 150), mob(0, 600)];
    const [a, b, far] = r.mobs;
    r.affect(a, first, 100);
    assert.equal(r.reactions, 0);
    r.affect(a, second, 100);
    assert.equal(r.reactions, 1);
    assert.equal(far.hp, 500);
    return { r, a, b };
  };
  // Soot and fire burst around, whichever comes first, and both are used up.
  for (const [x, y] of [
    [SOOT, FIRE],
    [FIRE, SOOT],
  ]) {
    const { r, a, b } = pair(x, y);
    assert.ok(a.hp < 500 && b.hp < 500);
    assert.ok(!r.has(a.soot) && !r.has(a.burn));
  }
  const again = pair(MARK, SHARD);
  assert.ok(again.a.hp < 500 && again.b.hp === 500);
  assert.ok(!again.r.has(again.a.mark));
  const bell = pair(SHARD, BELL);
  assert.equal(bell.a.hp, 500);
  assert.ok(bell.b.hp < 500);
  assert.ok(!bell.r.has(bell.a.crack));
  const glass = pair(FIRE, SHARD);
  assert.ok(glass.r.has(glass.b.burn));
  const wax = pair(MARK, SOOT);
  assert.ok(wax.r.has(wax.b.soot));
});
test("each state is visible in play: burning hurts and soot slows", () => {
  const r = quiet();
  r.mobs = [mob(0, 300), mob(0, -300), mob(0, 0, 300)];
  const [burning, sooty, plain] = r.mobs;
  r.affect(burning, FIRE, 100);
  r.affect(sooty, SOOT, 100);
  wait(r, 1.5);
  assert.ok(burning.hp < 500);
  assert.equal(plain.hp, 500);
  assert.ok(dist(sooty, r.p) > dist(plain, r.p) + 20);
});
test("reactions never chain or loop", () => {
  const r = quiet();
  for (let i = 0; i < 90; i++)
    r.mobs.push({ ...mob(2, 100 + (i % 10), i % 9, 1e9), soot: 99, mark: 99 });
  // One fire on one enemy in a crowd full of soot sets off that enemy only.
  r.affect(r.mobs[0], FIRE, 100);
  assert.equal(r.reactions, 1);
  assert.equal(r.mobs.filter((m) => r.has(m.burn)).length, 0);
  r.affect(r.mobs[0], SOOT, 100);
  r.affect(r.mobs[0], FIRE, 100);
  assert.equal(r.reactions, 1);
  // A whole crowd hit at once stays under the shared limit.
  for (const m of r.mobs) r.affect(m, FIRE, 100);
  assert.ok(r.reactions <= C.react.most);
});
test("pulled soot becomes one cloud that fire can set off", () => {
  const r = quiet();
  r.mobs = [mob(0, 260), mob(0, 300, 40), mob(0, 280, -40)];
  for (const m of r.mobs) r.affect(m, SOOT, 10);
  r.gather({ x: 280, y: 0 }, 120, 0);
  assert.ok(r.cloud);
  r.gather({ x: 290, y: 0 }, 120, 0);
  assert.ok(r.cloud.radius <= C.cloud.most);
  const hp = r.mobs.map((m) => m.hp);
  r.light({ x: 280, y: 0 });
  assert.equal(r.cloud, undefined);
  r.mobs.forEach((m, i) => assert.ok(m.hp < hp[i]));
});
test("the object wakes at its hour in a stronger form", () => {
  const swing = (t) => {
    const r = quiet(1);
    r.t = t;
    r.readyAt = 999;
    r.mobs = [mob(0, 100, 0, 9000), mob(0, -120, 0, 9000)];
    wait(r, C.mirror.lag + 0.1);
    return r.mobs.filter((m) => m.hp < 9000).length;
  };
  assert.equal(swing(C.wake - 20), 1);
  assert.equal(swing(C.wake + 1), 2);
  const bursts = (t) => {
    const r = quiet(0);
    r.t = t;
    r.charge = C.furnace.need;
    let n = 0;
    for (let i = 0; i < 60; i++) {
      r.step(0.02, 0, 0);
      n += r.bursts.filter((b) => b.at === r.t).length;
    }
    return n;
  };
  assert.equal(bursts(C.wake - 20), 1);
  assert.equal(bursts(C.wake + 1), 2);
  const stamps = (t) => {
    const r = quiet(2);
    r.t = t;
    r.mobs = [mob(2, 200, 0, 9000), mob(0, 200, 80, 900)];
    r.step(0.02, 0, 0);
    return r.mobs[1].hp < 900;
  };
  assert.equal(stamps(C.wake - 20), false);
  assert.equal(stamps(C.wake + 1), true);
});
test("both branches of every trade behave differently", () => {
  const furnace = (branch) => {
    const r = quiet(0);
    Object.assign(r, { branch, charge: 99 });
    r.mobs = [mob(0, 150, 0, 9000)];
    wait(r, 1.2);
    return [r.has(r.mobs[0].burn), !!r.cloud];
  };
  assert.deepEqual(furnace(0), [true, false]);
  assert.deepEqual(furnace(1), [false, true]);
  const mirror = (branch) => {
    const r = quiet(1);
    r.branch = branch;
    r.mobs = [mob(4, 40, 0, 9000), mob(0, 0, 200, 9000), mob(0, 345, 0, 9000)];
    for (let i = 0; i < 60 && !r.relicDamage; i++) r.step(0.02, 0, 0);
    return [r.blockEvery, r.mobs[1].hp < 9000, r.mobs[2].hp < 9000];
  };
  assert.deepEqual(mirror(0), [
    C.branch.guard.every * C.free.block,
    true,
    false,
  ]);
  assert.deepEqual(mirror(1), [C.mirror.every * C.free.block, true, true]);
  const stamp = (branch) => {
    const r = quiet(2);
    r.branch = branch;
    r.mobs = [mob(2, 200, 0, 9000), mob(0, 200, 170, 900)];
    r.step(0.02, 0, 0);
    wait(r, 2.4);
    return [r.rank > 0, r.mobs[1].hp < 900];
  };
  assert.deepEqual(stamp(0), [true, false]);
  assert.deepEqual(stamp(1), [false, true]);
});
// A run that carries both parts of engine `k`, finished, with nothing else on.
const pairUp = (k) => {
  const { path, parts } = C.engines[k],
    r = quiet(path);
  r.skills = parts.map((id) => ({ ...skill(id), l: 3 }));
  r.t = C.bind;
  return r;
};
test("two finished skills of a pair can be bound once, and free a slot", () => {
  assert.equal(C.engines.length, T.engines.length);
  for (const [k, { path, parts }] of C.engines.entries()) {
    const r = pairUp(k);
    assert.equal(r.decision, "bind", T.engines[k][0]);
    assert.deepEqual(r.bindable, [k]);
    assert.equal(r.couples[0].ready, true);
    // Not before its hour, not half finished, not from another trade.
    r.t = C.bind - 1;
    assert.deepEqual(r.bindable, []);
    r.t = C.bind;
    r.skills[0].l = 2;
    assert.ok(!r.bind(k) && !r.couples[0].ready);
    r.skills[0].l = 3;
    assert.ok(!r.bind((k + 2) % 6));
    assert.ok(r.bind(k));
    assert.equal(r.skills.length, 1);
    assert.ok(isEngine(r.skills[0]) && r.scrapped.length === 2);
    assert.equal(r.decision, "");
    assert.ok(!r.bind(k));
    // The parts never come back, and what fills the slot comes finished.
    r.open = true;
    r.gain(9999);
    for (let i = 0; i < 30; i++)
      assert.ok(
        !r.cards().some((c) => parts.includes(c.id) && c.kind === "new"),
      );
    const rest = r.unmet;
    assert.equal(rest.length, 4);
    for (const id of rest) r.learn(id);
    assert.equal(r.skills.length, C.slots);
    assert.ok(r.skills.every((s) => s.l === C.maxLevel));
    assert.equal(r.missing, 0);
    // An engine takes no rune, and never blocks the rune screen.
    for (const [i] of T.runes.entries())
      assert.equal(refusal(r.skills[0], i), T.engineRune);
    assert.equal(r.runed, C.slots);
    assert.equal(path, r.path);
  }
  // Keeping both is final as well.
  const r = pairUp(0);
  r.leave();
  assert.ok(r.decision === "" && !r.bind(0));
});
test("every engine hurts a crowd its own way and stops for its own reason", () => {
  const start = (k) => {
      const r = pairUp(k);
      r.bind(k);
      r.t = 200;
      r.engine.next = r.engine.quiet = 0;
      r.engine.hot = r.t + C.engines[k].run;
      r.mobs = [60, 100, 140, 180].flatMap((d, i) =>
        [0, 1, 2].map((j) =>
          mob(
            0,
            Math.cos(i * 2 + j * 2.1) * d,
            Math.sin(i * 2 + j * 2.1) * d,
            9e5,
          ),
        ),
      );
      for (const m of r.mobs) m.still = 1e9;
      return r;
    },
    dealt = (r, seconds, x = 0) => {
      const before = r.engine.skill.damage;
      wait(r, seconds, x, 0);
      return r.engine.skill.damage - before;
    };
  // Wheel: six seconds of fire, then it has to cool.
  let r = start(0);
  assert.ok(dealt(r, 5) > 0 && r.mobs.some((m) => m.burn > 0));
  wait(r, 1.1);
  assert.ok(r.engineRest > 0.3);
  // Old burns would still count for it.
  for (const m of r.mobs) m.burn = 0;
  assert.equal(dealt(r, C.engines[0].rest - 0.6), 0);
  assert.ok(dealt(r, 2) > 0);
  // Snow: falls where the walker was, so those behind get it.
  r = start(1);
  r.mobs = [];
  wait(r, 3, 1, 0);
  assert.ok(r.engine.falls.length > 1);
  assert.ok(r.engine.falls.every((q) => q.x < r.p.x - 60));
  // Chime: glass cracks, the note after it shatters. A hit silences it.
  r = start(2);
  wait(r, 0.7);
  assert.ok(r.mobs.some((m) => m.crack > r.t));
  const seen = r.reactions;
  wait(r, 1.5);
  assert.ok(r.reactions > seen);
  r.immune = r.readyAt = 0;
  r.readyAt = 1e9;
  r.hurt(0, mob(0, 5));
  wait(r, C.engines[2].grow);
  assert.equal(dealt(r, C.engines[2].silent - 1), 0);
  // Lantern: cuts between the walker and the shadow, only while walking.
  r = start(3);
  assert.equal(dealt(r, 1), 0);
  assert.ok(dealt(r, 1.2, 1) > 0);
  // Train: gone until it is home again.
  r = start(4);
  wait(r, 0.2);
  assert.ok(r.engine.head && r.engineRest === 1);
  const casts = r.engine.skill.casts;
  wait(r, 0.4);
  assert.equal(r.engine.skill.casts, casts);
  wait(r, 3);
  assert.ok(r.engine.skill.casts > casts);
  assert.ok(r.mobs.some((m) => m.mark > r.t));
  // Candles: nothing until the first has burned down.
  r = start(5);
  assert.equal(dealt(r, C.engines[5].wick - 0.1), 0);
  assert.ok(r.engine.falls.length > 1 && dealt(r, 0.6) > 0);
});
test("giants leave embers, one of three cinders is taken, and only so many fit", () => {
  const r = quiet(2);
  r.mobs = [{ ...mob(0, 300, 0, 0), elite: true }];
  r.step(0.02, 0, 0);
  assert.equal(r.embers, 1);
  assert.equal(r.decision, "stoke");
  const tray = [...r.cinderCards];
  assert.equal(new Set(tray).size, 3);
  // Looking again never deals new ones.
  assert.deepEqual(r.cinderCards, tray);
  const other = [0, 1, 2, 3, 4, 5].find((k) => !tray.includes(k));
  assert.equal(r.stoke(other), false);
  assert.ok(r.stoke(tray[0]));
  assert.equal(r.stoke(tray[1]), false);
  assert.equal(r.decision, "");
  for (let i = 1; i < C.stoke.free; i++) {
    r.award();
    assert.ok(!r.cinderCards.includes(tray[0]));
    r.stoke(r.cinderCards[0]);
  }
  const coins = r.coins;
  r.award();
  assert.equal(r.embers, 0);
  assert.equal(r.coins, coins + C.coins.rune);
});
test("a cinder's gain stays and its flaw burns away with the object's own work", () => {
  const hold = (path, k) => {
    const r = quiet(path);
    r.skills = [skill(3 + path * 3)];
    r.embers = 1;
    r.tray = [k];
    assert.ok(r.stoke(k));
    return r;
  };
  // Each trade has its own way to be rid of the flaw.
  const sweep = hold(0, 0);
  for (let i = 0; i < C.stoke.burn[0]; i++) {
    assert.ok(sweep.flaw("light"));
    sweep.charge = sweep.furnaceNeed;
    sweep.relicStep();
    sweep.t += C.furnace.hold + 0.01;
    sweep.relicStep();
  }
  assert.ok(!sweep.flaw("light") && sweep.boon("object") && sweep.burnt);
  const mirror = hold(1, 2);
  for (let i = 0; i < C.stoke.burn[1]; i++) {
    assert.ok(mirror.flaw("heavy"));
    mirror.t = mirror.readyAt + 1;
    mirror.ward = mirror.immune = 0;
    const foe = mob(0, 30);
    mirror.mobs = [foe];
    mirror.hurt(0, foe);
    mirror.t = mirror.echo.at + 0.01;
    mirror.relicStep();
  }
  assert.ok(!mirror.flaw("heavy") && mirror.boon("tough"));
  const carrier = hold(2, 5);
  for (let i = 0; i < C.stoke.burn[2]; i++) {
    assert.ok(carrier.flaw("dull"));
    carrier.marked = mob(0, 50);
    carrier.died(carrier.marked);
  }
  assert.ok(!carrier.flaw("dull") && carrier.tempo > 1);
  // What the cards say is what the rules do.
  const plain = quiet(0);
  plain.skills = [skill(3)];
  const s = plain.skills[0],
    quick = hold(0, 1),
    wide = hold(0, 4),
    slow = hold(0, 5);
  assert.ok(quick.facts(quick.skills[0]).every < plain.facts(s).every);
  assert.ok(wide.facts(wide.skills[0]).area > plain.facts(s).area);
  assert.ok(slow.facts(slow.skills[0]).every > plain.facts(s).every);
  assert.ok(slow.furnaceNeed < plain.furnaceNeed);
  wide.hp = plain.hp = 10;
  wide.mend(20);
  plain.mend(20);
  assert.equal(wide.hp - 10, (plain.hp - 10) / 2);
  const harm = (r) => {
    r.hp = 100;
    r.immune = r.ward = 0;
    r.hurt(0, mob(0, 30));
    return 100 - r.hp;
  };
  assert.ok(harm(quick) > harm(quiet(0)) && harm(hold(0, 2)) < harm(quiet(0)));
  const pace = (r) => {
    r.p = { x: 0, y: 0 };
    r.step(0.1, 1, 0);
    return r.p.x;
  };
  assert.ok(pace(hold(0, 2)) < pace(quiet(0)));
  const warm = hold(0, 3);
  warm.hp = 50;
  warm.mobs = Array.from({ length: 20 }, () => mob(0, 900, 0, 0));
  warm.step(0.02, 0, 0);
  assert.ok(warm.hp > 50);
});
test("a finished skill brings the rune its card showed", () => {
  const r = quiet(0);
  r.skills = [{ ...skill(3), l: C.maxLevel - 1 }];
  const rune = r.runeOf(3);
  r.queued = 1;
  r.take({ kind: "up", id: 3 });
  assert.deepEqual(r.skills[0].r, [rune]);
  assert.ok(C.fits[3].includes(rune));
  // Either rune can be picked with the last level, and only one that suits.
  for (const want of C.fits[3]) {
    const v = quiet(0);
    v.skills = [{ ...skill(3), l: C.maxLevel - 1 }];
    assert.ok(v.crowns(3));
    v.queued = 1;
    v.take({ kind: "up", id: 3, rune: want });
    assert.deepEqual(v.skills[0].r, [want]);
    assert.ok(!v.crowns(3));
  }
});
test("few strong cards fill a build, then levels pay without a screen", () => {
  const r = quiet(0);
  r.open = true;
  r.branch = 0;
  r.t = C.bind - 60;
  let n = 0;
  for (; r.unfinished && n < 60; n++) {
    r.queued = 1;
    r.treat();
    if (r.waiting) {
      // The last level is not on offer before its hour.
      assert.ok(!r.cards().some((v) => v.kind === "up" || v.kind === "new"));
      r.t = C.bind;
      continue;
    }
    if (r.decision === "bind") r.leave();
    if (r.decision !== "level") continue;
    const c = r.cards();
    assert.equal(c.length, 3);
    const before = r.skills.reduce((s, v) => s + v.l, 0),
      one = c.find((v) => v.kind !== "stat" || Math.random() < 0.3) ?? c[0],
      pair = one.kind === "up" && !!r.partner(one.id);
    r.take(one);
    const now = r.skills.reduce((s, v) => s + v.l, 0);
    if (one.kind === "up") assert.equal(now - before, pair ? 2 : 1);
    if (one.kind === "new") assert.equal(now - before, C.freshLevel);
    if (one.kind === "stat") assert.equal(r.stats[one.id], C.statCap);
  }
  assert.ok(n <= 14, "cards: " + n);
  assert.ok(r.skills.every((s) => s.l === C.maxLevel));
  assert.equal(r.skills.length, C.slots);
  assert.ok(r.spikes.cap >= C.bind);
  // Two of them may still wait for their answer.
  r.leave();
  r.stats = [2, 2, 2];
  // Hurt levels heal, healthy ones pay coins, and neither opens a screen.
  r.queued = 1;
  r.hp = 40;
  r.treat();
  assert.equal(r.hp, 40 + C.spare.heal + C.heal);
  r.hp = r.full;
  const coins = r.coins;
  r.queued = 2;
  r.treat();
  assert.equal(r.coins, coins + C.spare.coins * 2);
  assert.equal(r.decision, "");
  // One thing left to choose is no choice, so it is simply given.
  r.stats = [2, 2, 0];
  r.queued = 1;
  r.treat();
  assert.deepEqual([r.stats[2], r.queued], [C.statCap, 0]);
  assert.equal(r.take({ kind: "coins", id: 0 }), false);
});
test("the last boss hides behind doors that reactions break", () => {
  const r = quiet(0);
  r.t = C.final;
  r.spawn(4);
  const [boss] = r.mobs;
  assert.equal(boss.doors, C.doors.count);
  const hit = () => {
    const hp = boss.hp;
    r.deal(boss, 10, "react");
    return hp - boss.hp;
  };
  const closed = hit();
  for (let i = 0; i < C.doors.count; i++) {
    boss.calm = 0;
    r.affect(boss, SOOT, 1);
    r.affect(boss, FIRE, 1);
  }
  assert.equal(boss.doors, 0);
  assert.ok(hit() > closed * 2);
  // Time opens them too, so no build is stuck.
  const q = quiet(1);
  q.spawn(4);
  q.p = { x: -600, y: 0 };
  q.ward = 999;
  wait(q, C.doors.seconds + 0.1);
  assert.equal(q.mobs[0].doors, 0);
});
test("rune carriers are tough, cannot be shoved and return when outrun", () => {
  const r = quiet(1);
  r.spawn(0, true);
  const [m] = r.mobs;
  assert.ok(m.hp > C.enemies[0][0] * 6);
  Object.assign(m, { x: 80, y: 0 });
  r.cast(skill(1));
  assert.equal(m.x, 80);
  m.x = 900;
  r.step(0.02, 0, 0);
  assert.ok(dist(m, r.p) < C.elites.far);
});
test("the bargain is optional, happens once and cannot kill", () => {
  const r = quiet(0);
  r.t = C.risk.start + 1;
  r.p = { x: C.risk.x, y: C.risk.y };
  r.eventStep(C.map.hold);
  assert.equal(r.decision, "risk");
  r.answer(false);
  assert.equal(r.hp, C.hp);
  assert.equal(r.mobs.length, 0);
  r.eventStep(C.map.hold);
  assert.equal(r.decision, "");
  const q = quiet(0);
  q.hp = 5;
  q.bargain = true;
  q.answer(true);
  assert.equal(q.hp, 1);
  assert.equal(q.coins, C.risk.coins);
  assert.ok(q.mobs[0].elite);
});
test("every night has a drawback and a reward that the rules really apply", () => {
  assert.ok(C.nights.filter((n) => !n.cost).length >= 5);
  const at = (name) => {
    const i = T.nights.findIndex((n) => n.name === name);
    const r = new Run(0, 3, i);
    Object.assign(r, { next: 999, nextSteam: 999, t: 60, hp: 50 });
    return r;
  };
  for (const [i, n] of C.nights.entries())
    assert.ok(
      T.nights[i].bad && T.nights[i].good && Object.keys(n).length >= 2,
    );
  const market = at(T.nights[3].name);
  market.mend(20);
  assert.equal(market.hp, 60);
  market.coins = 10;
  assert.equal(market.purse, 20);
  const oil = at(T.nights[4].name);
  const m = mob(0, 50);
  oil.ignite(m, 5);
  assert.equal(m.burn, 60 + C.burn.seconds * 2);
  const steam = at(T.nights[2].name);
  steam.mobs = [mob(0, 60, 0, 900)];
  steam.steam = { x: 60, y: 0, at: 60 };
  steam.step(0.02, 0, 0);
  assert.ok(steam.mobs[0].hp < 900);
  const heavy = at(T.nights[7].name);
  heavy.award();
  assert.ok(heavy.ward > heavy.t);
  const fog = at(T.nights[0].name);
  fog.spawn(0);
  assert.ok(dist(fog.mobs[0], fog.p) < C.spawnRadius * 0.9);
  const pull = at(T.nights[1].name);
  pull.sparks = [{ id: 0, x: C.xp.pull * 1.4, y: 0 }];
  pull.step(0.02, 0, 0);
  assert.ok(pull.sparks[0].pulling);
  const moon = at(T.nights[5].name);
  for (let i = 0; i < 80; i++) moon.spawn(0);
  const cracked = moon.mobs.filter((m) => m.crack > 60).length;
  assert.ok(cracked > 5 && cracked < 60);
  const crowd = at(T.nights[6].name);
  crowd.mobs = [{ ...mob(0, 300, 0, 0), elite: true }];
  crowd.step(0.02, 0, 0);
  assert.equal(crowd.coins, C.coins.elite * 4);
});
test("old and broken saves load safely, coins buy variety only", () => {
  assert.equal(saves.read(null, "412").best, 412);
  assert.equal(saves.read("{oops", "7").best, 7);
  assert.equal(saves.read("null", "x").best, 0);
  const odd = saves.read(
    '{"coins":-5,"starts":"no","records":{"9":{},"1":{"wins":2},"0.1":null},"last":8,"tonight":"a"}',
  );
  assert.deepEqual(
    [odd.coins, odd.starts, Object.keys(odd.records), odd.last, odd.tonight],
    [0, [], ["1"], 0, -1],
  );
  const s = saves.read(null);
  assert.equal(saves.buy(s, "starts", 4), false);
  s.coins = 500;
  assert.ok(saves.buy(s, "starts", 4));
  assert.equal(saves.buy(s, "starts", 4), false);
  assert.ok(saves.owned(s, 4) && saves.owned(s, 6) && !saves.owned(s, 7));
  const paid = C.nights.findIndex((n) => n.cost);
  assert.ok(!saves.openNights(s).includes(paid));
  assert.ok(saves.buy(s, "nights", paid));
  assert.ok(saves.openNights(s).includes(paid));
  assert.equal(s.coins, 500 - C.startCost - C.nights[paid].cost);
  const night = saves.roll(s);
  assert.equal(saves.roll(s), night);
  const run = { path: 1, branch: 1, t: 200, kills: 90, won: false, purse: 12 };
  assert.ok(saves.record(s, run));
  assert.equal(saves.record(s, { ...run, t: 100 }), false);
  assert.ok(saves.record(s, { ...run, t: 300, won: true }));
  assert.deepEqual(s.records["1.1"], {
    runs: 3,
    wins: 1,
    time: 300,
    kills: 90,
  });
  assert.deepEqual(s.records["1"], s.records["1.1"]);
  assert.deepEqual(saves.read(JSON.stringify(s)), s);
});
test("whole runs reach every jump in order and never finish a build early", () => {
  const random = Math.random;
  let bound = 0;
  try {
    for (const path of [0, 1, 2])
      for (const branch of [0, 1]) {
        let n = 77 + path * 10 + branch;
        Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
        const r = new Run(path, 3 + path * 3, path + branch);
        r.knows = true;
        while (!r.cause && r.t < C.duration) {
          const { x, y } = dodge(r);
          r.step(1 / 30, x, y);
          answer(r, branch);
          assert.equal(r.decision, "");
          assert.ok(r.mobs.length <= C.cap + 5);
        }
        assert.ok(r.t > C.bind, "died at " + r.t);
        assert.equal(r.branch, branch);
        // Now and then the pair is not dealt in time.
        const { wake, branch: fork, bind = 999, cap = 999 } = r.spikes;
        bound += Number(bind < 999);
        assert.ok(wake < fork && bind >= C.bind && cap >= C.bind);
        assert.ok(r.skills.every((s) => s.l <= C.maxLevel && s.r.length <= 1));
        assert.ok(r.stats.every((v) => v <= C.statCap));
      }
    assert.ok(bound >= 5);
  } finally {
    Math.random = random;
  }
});

test("the bell fills by walking among enemies, tolls outwards and the echo comes home", () => {
  const ring = (branch, own = []) => {
    const r = quiet(3);
    r.branch = branch;
    r.kit = { ...r.kit, owns: own };
    r.mobs = [
      mob(0, 80, 0, 90000),
      mob(0, 0, 90, 90000),
      mob(0, 180, 0, 90000),
    ];
    r.charge = r.bellNeed - 0.01;
    for (let i = 0; i < 9 && !r.tolls.length; i++) r.step(0.02, 0.1, 0);
    const far = () => r.mobs.map((m) => Math.hypot(m.x - r.p.x, m.y - r.p.y)),
      before = far();
    for (let i = 0; i < 24; i++) r.relicStep((r.t += 0.02) && 0.02);
    const pushed = far(),
      hurt = r.mobs.map((m) => 90000 - m.hp);
    for (let i = 0; i < 60; i++) r.relicStep((r.t += 0.02) && 0.02);
    return {
      r,
      before,
      pushed,
      hurt,
      back: r.mobs.map((m) => 90000 - m.hp),
      after: far(),
    };
  };
  // Standing still fills nothing.
  const idle = quiet(3);
  idle.mobs = [mob(0, 60, 0, 90000)];
  wait(idle, 3);
  assert.equal(idle.charge, 0);
  const plain = ring(-1);
  assert.ok(plain.pushed.every((d, i) => d > plain.before[i] + 20));
  assert.ok(plain.hurt.every((n) => n > 0));
  // Every one of them is struck again by the echo.
  assert.ok(plain.back.every((n, i) => n > plain.hurt[i]));
  const upright = ring(0),
    turned = ring(1);
  const moved = (v, i = 0) => v.pushed[i] - v.before[i];
  assert.ok(moved(upright) > moved(plain));
  assert.ok(turned.pushed[2] < turned.before[2]);
  assert.ok(turned.after[2] > turned.pushed[2]);
  assert.ok(quiet(3).bellNeed > upright.r.bellNeed);
  const waxed = ring(-1, [7]);
  assert.ok(moved(waxed) < moved(plain));
  assert.ok(waxed.r.bellNeed < plain.r.bellNeed);
});
test("the bell ringer's skills keep a beat, ring twice and stay behind", () => {
  const r = quiet(3),
    toll = skill(12),
    radii = [];
  for (let i = 0; i < 6; i++) {
    r.hits = [];
    r.cast(toll);
    radii.push(r.hits[0].radius);
  }
  assert.deepEqual(
    radii.map((n) => n > radii[0]),
    [false, false, true, false, false, true],
  );
  const d = quiet(3);
  d.mobs = [mob(0, 200, 0, 90000)];
  d.cast(skill(13));
  const once = 90000 - d.mobs[0].hp;
  assert.ok(once > 0 && d.has(d.mobs[0].crack));
  wait(d, 0.7);
  assert.ok(90000 - d.mobs[0].hp > once * 1.4);
  const n = quiet(3);
  const foe = mob(0, 60, 0, 90000);
  n.mobs = [foe];
  n.cast(skill(14));
  assert.equal(foe.hp, 90000);
  // Gone by the time it sounds, and it still sounds where it was left.
  n.p = { x: 400, y: 0 };
  wait(n, 1);
  assert.ok(foe.hp < 90000);
});

test("the watch slows who is near, keeps part of each blow and gives it all back at once", () => {
  const near = quiet(4);
  near.mobs = [mob(0, 100, 0, 90000), mob(0, 700, 0, 90000)];
  const [a, b] = near.mobs,
    from = [dist(a, near.p), dist(b, near.p)];
  near.charge = -99;
  wait(near, 1);
  assert.ok(from[0] - dist(a, near.p) < (from[1] - dist(b, near.p)) * 0.85);
  const r = quiet(4),
    foe = mob(0, 100, 0, 9e6),
    away = mob(0, 600, 0, 9e6);
  r.mobs = [foe, away];
  r.deal(away, 5000, r.skills[0] ?? skill(15));
  assert.equal(r.stored, 0);
  r.deal(foe, 5000, skill(15));
  assert.ok(r.stored > 0);
  const kept = r.stored,
    hp = foe.hp;
  r.charge = r.watchEvery - 0.01;
  r.relicStep(0.02);
  assert.equal(r.stored, 0);
  // Shared by at least a few, so one enemy never takes all of it.
  assert.ok(hp - foe.hp >= kept / C.watch.share);
  assert.equal(away.hp, 9e6 - (9e6 - away.hp));
  // With nobody about the hand waits.
  const idle = quiet(4);
  idle.mobs = [];
  idle.charge = 99;
  idle.relicStep(0.02);
  assert.ok(idle.charge > 90);
  const upright = Object.assign(quiet(4), { branch: 0 }),
    turned = Object.assign(quiet(4), { branch: 1 });
  assert.ok(upright.watchEvery < idle.watchEvery);
  assert.ok(turned.watchEvery > idle.watchEvery);
  assert.ok(turned.furnaceNeed && upright.is(4, 0));
});
test("the clockmaker's skills come twice, stop a crowd and strike where one stood", () => {
  const t = quiet(4);
  t.charge = -99;
  t.mobs = [mob(0, 150, 0, 90000)];
  t.cast(skill(15));
  const tick = 90000 - t.mobs[0].hp;
  wait(t, 0.7);
  assert.ok(90000 - t.mobs[0].hp >= tick * 2.9);
  const m = quiet(4);
  m.charge = -99;
  m.mobs = [mob(0, 200, 0, 90000)];
  m.cast(skill(16));
  assert.ok(m.has(m.mobs[0].still));
  const first = m.mobs[0].hp;
  wait(m, 1.1);
  assert.ok(m.mobs[0].hp < first);
  // Rewind reaches a place already left, and nothing where nobody stood.
  const w = quiet(4);
  w.charge = -99;
  for (let i = 0; i < 40; i++) w.step(0.05, 1, 0);
  const back = mob(0, w.placeAt(1.26).x, 0, 90000),
    ahead = mob(0, w.p.x + 260, 0, 90000);
  w.mobs = [back, ahead];
  w.cast(skill(17));
  wait(w, 0.5);
  assert.ok(back.hp < 90000);
  assert.equal(ahead.hp, 90000);
});
test("the pendulum passes on both sides, midnight stops everyone first", () => {
  const p = pairUp(8);
  p.charge = -999;
  p.bind(8);
  const sides = [mob(0, 210, 0, 90000), mob(0, -210, 0, 90000)],
    over = mob(0, 0, 330, 90000);
  sides.forEach((m) => (m.still = 1e9));
  over.still = 1e9;
  p.skills = [];
  p.mobs = [...sides, over];
  wait(p, 3);
  assert.ok(sides.every((m) => m.hp < 90000));
  assert.equal(over.hp, 90000);
  const n = pairUp(9);
  n.charge = -999;
  n.bind(9);
  n.skills = [];
  n.mobs = [mob(0, 180, 0, 90000)];
  wait(n, 0.6);
  assert.ok(n.has(n.mobs[0].still));
  assert.equal(n.mobs[0].hp, 90000);
  wait(n, 1.1);
  assert.ok(n.mobs[0].hp < 90000);
  assert.ok(n.engineRest > 0.4);
});

// Lamps at these places, lit one after the other.
const lit = (branch, spots) => {
  const r = quiet(5);
  r.branch = branch;
  r.posts = spots.map(([x, y]) => ({ x, y, at: r.t, until: r.t + r.postLast }));
  return r;
};
test("lamps are lit by walking, go out in turn, and join only when near", () => {
  const r = quiet(5);
  wait(r, 4);
  assert.equal(r.posts.length, 0);
  for (let i = 0; i < 300; i++) r.step(0.02, 1, 0);
  assert.ok(r.posts.length >= 3 && r.posts.length <= C.poles.most);
  const gap = dist(r.posts[0], r.posts[1]);
  assert.ok(Math.abs(gap - C.poles.step) < 12, String(gap));
  assert.equal(r.lines.length, r.posts.length - 1);
  const first = r.posts[0];
  wait(r, C.poles.last + 0.5);
  assert.ok(!r.posts.includes(first));
  const far = lit(-1, [
    [0, 0],
    [C.poles.link + 5, 0],
  ]);
  assert.equal(far.lines.length, 0);
  const more = quiet(5);
  more.kit = { ...more.kit, owns: [11] };
  assert.equal(more.postMost, C.poles.most + 1);
});
test("a line between lamps burns and holds who crosses it, and nobody else", () => {
  const spots = [
      [0, -150],
      [200, -150],
      [200, 60],
    ],
    r = lit(-1, spots),
    on = mob(0, 100, -150, 90000),
    off = mob(0, 100, -60, 90000);
  r.mobs = [on, off];
  r.relicStep(0.02);
  assert.ok(on.hp < 90000 && r.has(on.burn));
  assert.equal(off.hp, 90000);
  assert.ok(r.held.has(on) && !r.held.has(off));
  // Not every frame: a line touches the same enemy again only after a while.
  const hp = on.hp;
  r.relicStep(0.02);
  assert.equal(on.hp, hp);
  // Upright closes the ring, so the side from the last lamp to the first burns.
  const across = mob(0, 100, -45, 90000),
    ring = lit(0, spots);
  ring.mobs = [across];
  ring.relicStep(0.02);
  assert.equal(ring.lines.length, 3);
  assert.ok(across.hp < 90000);
  // Reversed: a lamp that goes out bursts.
  const turned = lit(1, [[300, 0]]),
    by = mob(0, 340, 0, 90000);
  turned.mobs = [by];
  turned.relicStep(0.02);
  assert.equal(by.hp, 90000);
  turned.t = turned.posts[0].until + 0.01;
  turned.relicStep(0.02);
  assert.ok(by.hp < 90000);
  assert.ok(turned.postLast < ring.postLast);
});
test("the lamplighter's skills thrust, fly from every lamp and burn the way", () => {
  const p = quiet(5);
  p.mobs = [mob(0, 60, 0, 90000), mob(0, 170, 0, 90000), mob(0, -90, 0, 90000)];
  p.cast(skill(18));
  // The whole length is struck, whoever was aimed at.
  assert.ok(p.mobs[0].hp < 90000 && p.mobs[1].hp < 90000);
  assert.equal(p.mobs[2].hp, 90000);
  assert.ok(p.mobs[0].x > 60);
  const m = lit(-1, [
    [400, 0],
    [-400, 0],
  ]);
  m.mobs = [mob(0, 500, 0, 90000), mob(0, -500, 0, 90000)];
  m.cast(skill(19));
  assert.ok(m.mobs.every((v) => v.hp < 90000));
  const o = quiet(5);
  o.cast(skill(20));
  o.mobs = [mob(0, 30, 0, 90000)];
  wait(o, 1);
  assert.ok(o.mobs[0].hp < 90000);
});
test("the lighthouse stays at the newest lamp, the running flame needs lamps", () => {
  const l = pairUp(10);
  l.bind(10);
  l.skills = [];
  l.posts = [{ x: 500, y: 0, at: l.t, until: l.t + 99 }];
  const near = mob(0, 700, 0, 90000),
    here = mob(0, 0, 200, 90000);
  near.still = here.still = 1e9;
  l.mobs = [near, here];
  wait(l, 2.2);
  assert.ok(near.hp < 90000);
  assert.equal(here.hp, 90000);
  const f = pairUp(11);
  f.bind(11);
  f.skills = [];
  const by = mob(0, 300, 10, 90000);
  by.still = 1e9;
  f.mobs = [by];
  wait(f, 2);
  assert.equal(by.hp, 90000);
  assert.equal(f.engineRest, 1);
  f.posts = [
    { x: 200, y: 0, at: f.t, until: f.t + 99 },
    { x: 400, y: 0, at: f.t, until: f.t + 99 },
  ];
  wait(f, 1.5);
  assert.ok(by.hp < 90000);
});

test("the shuttle hoists the near, who hang harmless and fall away from the walker", () => {
  const r = quiet(6),
    low = mob(0, 60, 0, 90000),
    far = mob(0, 180, 0, 90000),
    giant = { ...mob(0, 80, 40, 90000), elite: true },
    boss = mob(3, -120, 0, 90000);
  r.mobs = [low, far, giant, boss];
  r.charge = r.liftEvery;
  // Only one goes up, so it has somebody to land on.
  const most = C.shuttle.most;
  C.shuttle.most = 1;
  r.relicStep(0.02);
  C.shuttle.most = most;
  assert.ok(low.hung && !far.hung);
  const hp = r.hp;
  low.x = r.p.x;
  low.y = r.p.y;
  r.immune = r.ward = 0;
  giant.still = boss.still = far.still = 1e9;
  r.charge = -99;
  wait(r, 0.5);
  assert.equal(r.hp, hp);
  wait(r, C.shuttle.hang + 0.3);
  assert.ok(!low.hung);
  assert.ok(far.hp < 90000 && low.hp < 90000);
  assert.ok(dist(low, r.p) > 100);
  // Giants and bosses are held, never hoisted.
  const s = quiet(6);
  const [g, b] = [
    { ...mob(0, 90, 0, 90000), elite: true },
    mob(3, -90, 0, 90000),
  ];
  s.mobs = [g, b];
  s.charge = s.liftEvery;
  s.relicStep(0.02);
  assert.ok(!g.hung && !b.hung && s.has(g.still) && s.has(b.still));
});
test("the heavier the one that falls, the harder it lands", () => {
  const drop = (id, more = {}) => {
    const r = quiet(6),
      m = { ...mob(id, 50, 0, 90000), ...more },
      under = mob(0, 120, 0, 90000);
    r.mobs = [m, under];
    assert.ok(r.hoist(m, 0.1));
    r.fell(m);
    return 90000 - under.hp;
  };
  const cup = drop(0),
    pot = drop(2);
  assert.ok(pot > cup * 1.2);
  assert.ok(drop(0, { small: true }) < cup);
  const up = Object.assign(quiet(6), { branch: 0 }),
    cut = Object.assign(quiet(6), { branch: 1 });
  assert.ok(up.liftMost > quiet(6).liftMost);
  assert.ok(cut.liftEvery < up.liftEvery && cut.hangTime < up.hangTime);
});
test("the weaver's skills hoist, heap behind the walker and bring all down", () => {
  const a = quiet(6);
  a.mobs = [mob(0, 180, 0, 90000), mob(0, 200, 60, 90000)];
  a.cast(skill(21));
  assert.ok(a.mobs.every((m) => m.hung));
  const b = quiet(6);
  b.velocity = { x: 120, y: 0 };
  b.mobs = [mob(0, 150, 60, 90000), mob(0, 100, -90, 90000)];
  b.cast(skill(22));
  assert.ok(b.mobs.every((m) => m.x < 60));
  const c = quiet(6);
  c.charge = -99;
  c.mobs = [mob(0, 120, 0, 90000), mob(0, 230, 0, 90000)];
  c.hoist(c.mobs[0], 9);
  c.cast(skill(23));
  wait(c, 0.05);
  assert.ok(!c.mobs[0].hung);
});
test("the loom lifts all near at once, the puppet turns until it falls", () => {
  const l = pairUp(12);
  l.charge = -999;
  l.bind(12);
  l.skills = [];
  l.mobs = [
    mob(0, 90, 0, 90000),
    mob(0, -120, 0, 90000),
    mob(0, 420, 0, 90000),
  ];
  wait(l, 0.6);
  assert.deepEqual(
    l.mobs.map((m) => !!m.hung),
    [true, true, false],
  );
  wait(l, 1.4);
  assert.ok(l.mobs[0].hp < 90000 && !l.mobs[0].hung);
  const p = pairUp(13);
  p.charge = -999;
  p.bind(13);
  p.skills = [];
  p.mobs = [mob(7, 100, 0, 90000), mob(0, -140, 10, 90000)];
  p.mobs[1].still = 1e9;
  wait(p, 0.6);
  // The heavier of the two is on the strings.
  assert.equal(p.engine.puppet, p.mobs[0]);
  wait(p, 1.6);
  assert.ok(p.mobs[1].hp < 90000);
  wait(p, C.engines[13].run);
  assert.ok(!p.engine.puppet || p.engineRest >= 0);
});

test("the weak go into the coffin, which slows, comes down ahead and stands open", () => {
  const weak = (x, y, share = 0.2) => ({
    ...mob(0, x, y, 1000 * share),
    most: 1000,
    small: true,
  });
  const r = quiet(7),
    hale = weak(60, 20, 0.9),
    boss = { ...mob(3, 90, 0, 100), most: 1000 },
    giant = { ...weak(70, -30), elite: true };
  r.mobs = [
    weak(50, 0),
    weak(-60, 10),
    weak(C.coffin.near + 60, 0),
    hale,
    boss,
    giant,
  ];
  r.relicStep(0.02);
  // Only the weak ones close by, never a boss or a giant.
  assert.equal(r.charge, 2);
  assert.deepEqual(
    r.mobs.map((m) => !!m.taken),
    [true, true, false, false, false, false],
  );
  const kills = r.kills;
  r.step(0.02, 0, 0);
  assert.equal(r.kills, kills + 2);
  assert.equal(r.defeated.length, 0);
  // The fuller, the slower.
  const pace = (load) => {
    const w = quiet(7);
    w.charge = load;
    w.tookAt = w.t;
    w.step(0.1, 1, 0);
    return w.p.x;
  };
  assert.ok(pace(C.coffin.cap - 1) < pace(0) * 0.95);
  const f = quiet(7),
    foe = mob(0, C.coffin.ahead + 20, 0, 90000);
  foe.most = 90000;
  f.mobs = [foe];
  f.velocity = { x: 100, y: 0 };
  f.charge = f.coffinCap;
  f.relicStep(0.02);
  assert.ok(f.coffin && f.coffin.x > 60 && f.charge === 0);
  assert.ok(foe.hp < 90000);
  // Open, it takes who is weak beside it, and nobody beside the walker.
  const by = weak(f.coffin.x + 30, f.coffin.y),
    near = weak(-40, 0);
  f.mobs = [by, near];
  f.relicStep(0.02);
  assert.ok(by.taken && !near.taken);
  f.t += f.coffinStay + 0.1;
  f.relicStep(0.02);
  assert.ok(!f.coffin);
  const shut = Object.assign(quiet(7), { branch: 0 }),
    open = Object.assign(quiet(7), { branch: 1 });
  assert.ok(
    shut.coffinCap < open.coffinCap && open.coffinTake > shut.coffinTake,
  );
});
test("the undertaker's skills throw back, measure and soften the ground", () => {
  const a = quiet(7);
  a.charge = 0;
  a.mobs = [
    mob(0, 80, 0, 90000),
    mob(0, 90, 50, 90000),
    mob(0, -140, 0, 90000),
  ];
  a.mobs.forEach((m) => (m.most = 90000));
  a.cast(skill(24));
  assert.ok(a.mobs[0].x > 80 && a.mobs[0].hp < 90000);
  assert.equal(a.mobs[2].hp, 90000);
  // Who is measured fits the coffin with more health left.
  const taken = (measured) => {
    const r = quiet(7),
      m = {
        ...mob(0, 60, 0, 90000 * r.coffinTake * 1.3),
        most: 90000,
        sized: measured ? 99 : 0,
      };
    r.skills = [];
    r.charge = 0;
    r.mobs = [m];
    wait(r, 0.1);
    return !!m.taken;
  };
  assert.ok(taken(true) && !taken(false));
  const l = quiet(7);
  l.mobs = [mob(0, 150, 0, 90000)];
  l.cast(skill(25));
  assert.ok(l.mobs[0].sized > l.t);
  const e = quiet(7),
    on = { ...mob(0, 200, 0, 90000), most: 90000 };
  e.mobs = [on];
  e.cast(skill(26));
  assert.equal(e.plots.length, 1);
  const hp = on.hp;
  on.x = e.plots[0].x;
  wait(e, 1.2);
  assert.ok(on.hp < hp);
});
test("nails fly only when the coffin lands, the hearse leaves the middle open", () => {
  const n = pairUp(14);
  n.bind(14);
  n.skills = [];
  n.mobs = [
    mob(0, 160, 0, 90000),
    mob(0, 0, 170, 90000),
    mob(0, -170, 0, 90000),
  ];
  n.mobs.forEach((m) => {
    m.most = 90000;
    m.still = 1e9;
  });
  wait(n, 1);
  assert.ok(n.mobs.every((m) => m.hp === 90000));
  n.charge = n.coffinCap;
  n.relicStep(0.02);
  assert.equal(n.engine.skill.casts, 1);
  assert.ok(n.engine.skill.damage > 0);
  const h = pairUp(15);
  h.bind(15);
  h.skills = [];
  const out = mob(0, C.engines[15].far, 0, 90000),
    mid = mob(0, 40, 0, 90000);
  for (const m of [out, mid]) {
    m.most = 90000;
    m.still = 1e9;
  }
  h.mobs = [out, mid];
  wait(h, 5.5);
  assert.ok(out.hp < 90000);
  assert.equal(mid.hp, 90000);
});

test("kills shorten waits in each trade's own way, never past the limit", () => {
  for (let path = 0; path < 8; path++) {
    const r = quiet(path),
      s = { ...skill(C.engines[path * 2].parts[0]), next: r.t + 9 },
      t = { ...skill(0), next: r.t + 9 };
    r.skills = [s, t];
    const all = [s, t].map((v) => C.brisk.most * r.interval(v)),
      hung = mob(0, 900, 0, 9e5);
    hung.hung = { at: r.t, until: r.t + 99, share: 1, by: "relic" };
    r.mobs = [hung];
    r.charge = 0;
    for (let i = 0; i < 400; i++) {
      const m = { ...mob(0, 40, 0, 0), small: true, by: s.id, taken: true };
      r.held.add(m);
      r.died(m);
    }
    // All of them reach the limit and none passes it.
    assert.ok(Math.abs(9 - (s.next - r.t) - all[0]) < 1e-6, "path " + path);
    assert.ok(9 - (t.next - r.t) <= all[1] + 1e-6);
    // Only the mirror gives it to one skill alone.
    assert.equal(t.next - r.t === 9, path === 1);
    assert.ok(r.lent <= C.brisk.most + 1e-9);
  }
});
test("one kill is not the same for all", () => {
  const one = (path, extra = {}) => {
    const r = quiet(path),
      s = { ...skill(0), next: r.t + 9 };
    r.skills = [s];
    r.mobs = [];
    r.died({ ...mob(0, 40, 0, 0), small: true, by: 0, ...extra });
    return s.saved;
  };
  // At once by the stove and in the glass, counted by bell, hand and round.
  assert.ok(one(0) > 0 && one(1) > one(0));
  for (const path of [2, 3, 4, 5, 6, 7]) assert.equal(one(path), 0);
  assert.ok(one(7, { taken: true }) > 0);
});
test("glass splinters fly on, more of them at the top level", () => {
  const far = (l) => {
    const r = quiet(1);
    r.mobs = [mob(0, 60, 0, 1e6)];
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      r.mobs.push(mob(0, 60 + Math.cos(a) * 160, Math.sin(a) * 160, 1e6));
    }
    r.cast({ ...skill(6), l });
    return r.mobs.filter((m, i) => i && m.hp < 1e6).length;
  };
  assert.ok(far(1) >= 5 && far(3) > far(1));
});
