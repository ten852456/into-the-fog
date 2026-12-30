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
import { Run, skill, profile, socket, compatible, dist } from "./rules.ts";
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
    r.learn(10);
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
