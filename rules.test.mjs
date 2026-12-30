import test from "node:test";
test("trade effects slow pursuit, reflect shots and redirect returning mail", () => {
  const setup = () => {
    const r = new Run();
    r.next = 100;
    r.skills = [];
    r.mobs = [90, 180, 300].map((x) => ({ x, y: 0, hp: 500, id: 0, flash: 0 }));
    return r;
  };
  const soot = setup();
  soot.cast(skill(4));
  soot.step(0.5, 0, 0);
  assert.ok(soot.mobs[0].x > 90 - 44 * 0.5);
  const mirror = setup();
  mirror.cast(skill(7));
  assert.equal(mirror.hits[1].from.x, 90);
  const echo = setup();
  echo.cast(skill(8));
  echo.step(C.echoDelay, 0, 0);
  assert.equal(echo.hits.length, 2);
  const mail = setup();
  mail.cast(skill(10));
  mail.cast(skill(11));
  const hp = mail.mobs[0].hp;
  mail.step(C.returnDelay, 0, 0);
  assert.ok(mail.mobs[0].hp < hp);
  assert.equal(mail.hits.at(-1).from.x, 300);
});
import assert from "node:assert/strict";
import {
  Run,
  skill,
  profile,
  socket,
  compatible,
  dist,
  worth,
} from "./rules.ts";
import { C } from "./config.ts";
test("cap follows owner setting and only a defeated clock unlocks the last slot", () => {
  for (const cap of [5, 6]) {
    C.slots = cap;
    const r = new Run();
    for (let i = 0; i < 10; i++) r.learn(i);
    assert.equal(r.skills.length, cap - 1);
    r.spawn(3);
    r.step(0.01, 0, 0);
    assert.equal(r.limit, cap - 1);
    r.mobs[0].hp = 0;
    r.step(0.01, 0, 0);
    r.path = 0;
    r.learn(10);
    assert.equal(r.skills.length, cap - 1);
    assert.ok(r.chooseSecondary(2));
    r.learn(11);
    assert.equal(r.skills.length, cap);
  }
  C.slots = 5;
});
test("all combinations, incompatibilities, duplicates and socket limits", () => {
  for (const [id] of C.skills.entries()) {
    const s = skill(id);
    for (const [i] of C.runes.entries()) {
      const a = skill(id);
      socket(a, i);
      assert.equal(a.r.length, [1, 3].includes(id) && i < 2 ? 0 : 1);
      if (a.r.length) assert.notDeepEqual(profile(a), profile(s));
    }
    socket(s, 2);
    socket(s, 2);
    socket(s, 3);
    socket(s, 4);
    assert.deepEqual(s.r, [2, 3]);
    assert.equal(compatible(s, 5), false);
  }
});
function scene(i) {
  const r = new Run();
  r.next = 100;
  const s = r.skills[0];
  if (i >= 0) socket(s, i);
  r.mobs = [100, 146, 203].map((x) => ({ x, y: 0, hp: 200, id: 0, flash: 0 }));
  r.cast(s);
  return r;
}
test("split, bounce, area, burn, echo and pull in combat", () => {
  const base = scene(-1);
  for (const i of [0, 1]) {
    const r = scene(i);
    assert.equal(r.hits.length, 2);
    assert.equal(r.hits[1].from.x, i ? 100 : 0);
    assert.ok(r.skills[0].damage < 2 * base.skills[0].damage);
  }
  assert.ok(scene(2).mobs[1].hp < 200);
  for (const i of [3, 4]) {
    const r = scene(i),
      d = r.skills[0].damage;
    r.step(0.45, 0, 0);
    assert.ok(r.skills[0].damage > d);
  }
  assert.ok(
    dist(scene(5).mobs[0], scene(5).mobs[1]) < 46 || scene(5).mobs[0].x < 100,
  );
});
test("every mastery changes behavior beyond raw damage", () => {
  for (const [id] of C.skills.entries()) {
    const s = skill(id);
    s.l = 2;
    const a = profile(s);
    s.l = 3;
    const b = profile(s);
    assert.notDeepEqual({ ...a, damage: 0 }, { ...b, damage: 0 });
  }
});
for (const main of [0, 1, 2])
  for (const secondary of [0, 1, 2]) {
    if (main === secondary) continue;
    test("bonus and slot for " + main + " then " + secondary, () => {
      const r = new Run();
      r.next = 50;
      r.path = main;
      for (const id of [1, 2, 3 + 3 * main]) r.learn(id);
      assert.equal(r.chooseSecondary(secondary), false);
      r.open = true;
      assert.equal(r.chooseSecondary(main), false);
      assert.ok(r.chooseSecondary(secondary));
      assert.equal(r.skills.length, 5);
      assert.equal(r.skills[4].id, 3 + secondary * 3);
      assert.equal(r.chooseSecondary(3 - main - secondary), false);
      r.mobs = [100, 176].map((x) => ({ x, y: 0, hp: 500, id: 0, flash: 0 }));
      for (const s of r.skills) s.next = 50;
      const ids = [main, secondary].sort().join("");
      const source = r.skills.find((s) => s.id === (ids === "01" ? 6 : 9));
      r.cast(source);
      const dmg = source.damage;
      if (ids === "02") {
        assert.ok(r.mobs[0].mark > 0);
        assert.ok(r.mobs[1].slow > 0);
      } else {
        assert.equal(r.pending.length, ids === "01" ? C.burnTicks : 1);
        r.step(ids === "01" ? C.burnInterval : C.echoDelay, 0, 0);
        assert.ok(source.damage > dmg);
      }
      assert.ok(r.advice().includes(C.skills[source.id][0]));
    });
  }
import { mapPoint } from "./rules.ts";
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
test("optional rewards trigger once, steam spares bosses", () => {
  const r = new Run();
  r.hp = 10;
  for (const [i, stop] of C.map.stops.entries()) {
    r.p = { ...stop };
    r.t = stop.start;
    if (i === 1)
      r.mobs = [0, 3].map((id) => ({ ...stop, id, hp: 100, flash: 0 }));
    r.eventStep(C.map.hold);
    assert.equal(r.event, -1);
    r.eventStep(C.map.hold);
    if (!i) assert.equal(r.hp, 10 + C.map.heal);
    if (i === 1)
      assert.deepEqual(
        r.mobs.map((m) => m.hp),
        [0, 100],
      );
    if (i === 2) assert.ok(r.free);
  }
});
test("XP comes from a collected drop, not its kill or elapsed time", () => {
  const r = new Run();
  r.next = 100;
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
test("several drops can grant multiple cards with exact overflow and no double claim", () => {
  const r = new Run();
  r.next = 100;
  r.sparks = [3, 4, 2].map((id) => ({ id, x: 0, y: 0 }));
  r.step(0.01, 0, 0);
  assert.equal(r.level, 3);
  assert.equal(r.queued, 2);
  assert.equal(
    r.xp,
    C.xp.values[3] +
      C.xp.values[4] +
      C.xp.values[2] -
      C.xp.curve[0] -
      C.xp.curve[1],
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
test("timed trades take priority without consuming queued level cards", () => {
  const r = new Run();
  r.gain(900);
  const q = r.queued;
  r.t = C.trade;
  assert.equal(r.decision, "trade");
  r.path = 0;
  r.learn(3);
  r.learn(1);
  r.learn(2);
  r.open = true;
  assert.equal(r.decision, "secondary");
  assert.ok(r.chooseSecondary(2));
  assert.equal(r.queued, q);
  assert.equal(r.decision, "level");
  while (r.claim()) {
    r.learn(4);
    socket(r.skills[0], r.choice % 6);
  }
  assert.equal(r.skills.length, C.slots);
  assert.equal(r.skills[0].r.length, C.sockets);
});
test("bell repels regular enemies but leaves bosses in place", () => {
  const r = new Run();
  r.mobs = [0, 3].map((id) => ({ x: 60, y: 0, hp: 100, flash: 0, id }));
  r.cast(skill(1));
  assert.equal(r.mobs[0].x, 60 + C.bellPush);
  assert.equal(r.mobs[1].x, 60);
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
const quiet = (path = -1) => {
  const r = new Run();
  Object.assign(r, { next: 999, nextSteam: 999, path, t: 120, mini: true });
  r.skills = [];
  return r;
};
const mob = (id, x, y = 0, hp = 500) => ({ id, x, y, hp, flash: 0, rest: 999 });
const wait = (r, seconds, x = 0, y = 0) => {
  for (let i = 0; i < Math.round(seconds * 50); i++) r.step(0.02, x, y);
};
test("furnace counts nearby deaths, bursts when full and slows, only for its own trade", () => {
  for (const path of [-1, 0, 1, 2]) {
    const r = quiet(path);
    for (let i = 0; i < C.furnace.need; i++) r.mobs.push(mob(0, 100, i * 3, 0));
    r.mobs.push(mob(0, C.furnace.near + 90, 0, 0), mob(2, 0, 200));
    const target = r.mobs.at(-1);
    r.step(0.02, 0, 0);
    assert.equal(r.charge, path === 0 ? C.furnace.need : 0);
    if (path === 2) continue;
    wait(r, C.furnace.hold + 0.1);
    assert.equal(target.hp < 500, path === 0);
    assert.equal((target.slow ?? 0) > r.t, path === 0);
    assert.equal(r.charge, 0);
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
test("the brush gathers enemies in front of the walker and never drags a boss", () => {
  const r = quiet();
  const s = skill(3);
  s.l = 3;
  r.mobs = [mob(0, 200), mob(4, 0, 200)];
  r.cast(s);
  assert.ok(r.mobs[0].x < 200 && r.mobs[0].x >= C.pullStop - 1);
  assert.equal(r.mobs[1].y, 200);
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
test("the late reflection hits several enemies in a wide arc, harder by level and after a block", () => {
  const swing = (level, block) => {
    const r = quiet(1);
    r.level = level;
    if (!block) r.readyAt = 999;
    r.mobs = [
      mob(0, block ? 15 : 90),
      mob(0, 120, 70),
      mob(0, 120, -70),
      mob(0, -120),
    ];
    r.mobs.forEach((m) => (m.hp = 9000));
    const { mobs } = r;
    r.step(0.02, 0, 0);
    assert.equal(r.echo.strong, block);
    wait(r, C.mirror.lag - 0.1);
    assert.equal(r.relicDamage, 0);
    wait(r, 0.12);
    assert.equal(mobs.filter((m) => m.hp < 9000).length, 3);
    assert.equal(mobs[3].hp, 9000);
    assert.equal(r.callout.value, Math.round(r.relicDamage));
    return r.relicDamage;
  };
  const plain = swing(1, false);
  assert.ok(swing(10, false) > plain * 1.3);
  assert.ok(swing(1, true) > plain * 2);
});
