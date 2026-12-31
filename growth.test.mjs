import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import {
  Run,
  dist,
  boss,
  skill,
  WALL,
  RING,
  RIVERS,
  STAMPEDE,
  bulk,
  worth,
} from "./rules.ts";
import { C } from "./config.ts";
import { T, languages, speak, nameOf } from "./words.ts";
import * as gear from "./gear.ts";
import * as saves from "./save.ts";
import {
  stage,
  tune,
  town,
  ranks,
  star,
  taskOf,
  keyOf,
  levelOf,
  validKey,
  knows,
  LAMPS,
  VENTS,
  TRAMS,
} from "./stages.ts";
import { answer, dodge } from "./pilot.mjs";
// The same rolls every time.
function seeded(seed, fn) {
  const random = Math.random;
  let n = seed;
  Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  try {
    return fn();
  } finally {
    Math.random = random;
    tune();
  }
}
const calm = (level = 0, kit = undefined) => {
  const s = stage(level);
  tune(s);
  const r = new Run(0, 3, -1, s, kit);
  Object.assign(r, {
    next: 999,
    nextSteam: 999,
    t: 60,
    mini: true,
    carriers: 9,
  });
  r.nextVent = r.nextTram = 999;
  r.startled = 9;
  // These tests hold the walker still for other reasons.
  r.stood = 1e9;
  r.nextFlank = 1e9;
  r.anchor = { x: 0, y: 0 };
  r.skills = [];
  return r;
};
const mob = (id, x, y = 0, hp = 500) => ({ id, x, y, hp, flash: 0, rest: 999 });
const item = (more = {}) => ({ ...gear.make(4, 1, 0, 0), ...more });
const wait = (r, seconds, x = 0, y = 0) => {
  for (let i = 0; i < Math.round(seconds * 50); i++) r.step(0.02, x, y);
};
test("fifteen stages in three districts, two new ideas at most, bosses fifth", () => {
  const seen = new Set();
  for (let i = 0; i < town; i++) {
    const s = stage(i);
    assert.equal(s.key, keyOf(i));
    assert.equal(levelOf(s.key), i);
    assert.equal(levelOf(stage(i, 4).key), i);
    assert.equal(s.minutes, i % 5 === 4 ? 5 : 3);
    assert.equal(s.boss >= 0, i % 5 === 4);
    assert.ok(s.ideas.length <= 2);
    for (const k of s.ideas) {
      assert.ok(T.ideas[k] && !seen.has(k) && knows(i, k) && !knows(i - 1, k));
      seen.add(k);
    }
    // An enemy is never met before the stage that introduces it.
    const names = {
      1: "scissors",
      2: "pot",
      5: "umbrella",
      6: "iron",
      7: "suitcase",
      9: "sheet",
      10: "paper",
    };
    for (const [id] of s.foes) assert.ok(!names[id] || knows(i, names[id]));
    if (i) assert.ok(s.power > stage(i - 1).power);
    if (i) assert.ok(s.health >= stage(i - 1).health);
  }
  assert.equal(seen.size, Object.keys(T.ideas).length);
  assert.deepEqual(
    [0, 5, 10].map((i) => stage(i).foes.some(([id]) => id > 4)),
    [false, true, true],
  );
});
test("endless floors keep scaling, mix rules and stay finite", () => {
  for (const f of [1, 2, 5, 40, 400]) {
    const s = stage(town + f - 1),
      n = stage(town + f);
    assert.equal(s.key, "e" + f);
    assert.ok(validKey(s.key) && levelOf(s.key) === town + f - 1);
    assert.ok(s.rules.length >= 2 && n.health > s.health && n.power >= s.power);
    assert.ok(Number.isFinite(s.health * s.bossHealth));
    assert.equal(s.boss >= 0, f % 5 === 0);
  }
  for (const bad of ["4-1", "1-6", "e0", "", "x", "1-1h", "1-1r1", "e1r2"])
    assert.ok(!validKey(bad));
});
test("each stage starts from the same clock whatever ran before", () => {
  tune(stage(4));
  assert.deepEqual([C.duration, C.final, C.wake], [300, 210, 75]);
  tune(stage(1));
  assert.deepEqual([C.duration, C.wake, C.steam.start], [180, 45, 50]);
  tune(stage(2));
  assert.ok(C.steam.start < 60);
  tune();
  assert.deepEqual([C.duration, C.final, C.steam.start], [300, 270, 32]);
});
test("lamps slow enemies and heal, vents and trams hurt both sides after a warning", () =>
  seeded(5, () => {
    const l = calm(1);
    assert.deepEqual(l.stage.rules, [LAMPS]);
    l.hp = 50;
    l.p = { x: l.lamps[0].x + 20, y: l.lamps[0].y };
    wait(l, 1);
    assert.ok(l.lamps[0].lit > l.t && l.hp > 50);
    assert.equal(
      l.drag({ ...mob(0, l.lamps[0].x + 40), y: l.lamps[0].y }),
      C.rules.lamps.slow,
    );
    const v = calm(5);
    assert.deepEqual(v.stage.rules, [VENTS]);
    v.vents = [{ x: 0, y: 0, at: v.t + 1 }];
    v.mobs = [{ ...mob(0, 50), still: 999 }];
    wait(v, 0.9);
    assert.equal(v.hp, 120);
    wait(v, 0.2);
    assert.ok(v.hp < 120 && v.mobs[0].hp < 500);
    assert.equal(v.source, -2);
    const t = calm(10);
    assert.deepEqual(t.stage.rules, [TRAMS]);
    t.p = { x: 0, y: C.rules.trams.tracks[1] };
    t.nextTram = 0;
    t.step(0.02, 0, 0);
    t.tram.y = t.p.y;
    t.mobs = [mob(0, 200, t.p.y, 60)];
    wait(t, C.rules.trams.warning - 0.1);
    assert.equal(t.hp, 120);
    wait(t, 2.4);
    assert.ok(t.hp < 120 && t.kills === 1);
    assert.equal(t.tram, undefined);
  }));
test("umbrellas shelter neighbours, irons leave heat, suitcases open once", () =>
  seeded(8, () => {
    const u = calm(3);
    u.mobs = [{ ...mob(5, 150), rest: 0 }, mob(0, 180), mob(0, -200)];
    u.step(0.02, 0, 0);
    u.step(0.02, 0, 0);
    assert.equal(Math.round(u.deal(u.mobs[1], 100, "x")), 100 * C.canopy.guard);
    assert.equal(Math.round(u.deal(u.mobs[2], 100, "x")), 100);
    const i = calm(5);
    i.mobs = [{ ...mob(6, 200), rest: 0 }];
    wait(i, 1);
    assert.ok(i.pools.length && i.pools.every((q) => q.hot));
    const s = calm(10);
    s.mobs = [mob(7, 200, 0, 0)];
    s.step(0.02, 0, 0);
    s.step(0.02, 0, 0);
    assert.equal(s.mobs.length, C.inside.count);
    s.mobs.forEach((m) => (m.hp = 0));
    s.step(0.02, 0, 0);
    assert.equal(s.mobs.length, 0);
  }));
test("a boss stage ends with its boss, another by surviving, both can be lost", () =>
  seeded(5, () => {
    const b = calm(4);
    b.t = 215;
    b.final = true;
    b.mobs = [mob(3, 200, 0, 0), mob(0, 250)];
    b.step(0.02, 0, 0);
    assert.ok(b.won && !b.done && b.loot.length >= 2);
    assert.ok(b.loot.filter((l) => l.item).every((l) => l.item.rarity >= 1));
    wait(b, 2.6);
    assert.ok(b.done && !b.cause);
    const late = calm(4);
    late.t = 299.99;
    late.final = true;
    late.mobs = [mob(3, 300)];
    late.step(0.02, 0, 0);
    assert.ok(late.cause && !late.won);
    const s = calm(0);
    s.t = 179.99;
    s.step(0.02, 0, 0);
    assert.ok(s.done && s.won && !s.cause);
  }));
test("carriers always drop a piece that can be picked up, plain enemies rarely", () =>
  seeded(3, () => {
    const r = calm(0);
    r.mobs = [{ ...mob(0, 300, 0, 0), elite: true }];
    r.step(0.02, 0, 0);
    assert.equal(r.loot.length, 1);
    assert.equal(r.found.length, 0);
    r.p = { x: r.loot[0].x - 40, y: r.loot[0].y };
    wait(r, 0.6);
    assert.equal(r.found.length, 1);
    // Nothing is worn yet, so it is better and asks at once.
    assert.equal(r.decision, "gear");
    let n = 0;
    for (let i = 0; i < 20000; i++) {
      r.loot = [];
      r.spill(mob(0, 0));
      n += r.loot.filter((l) => l.item).length;
    }
    assert.ok(Math.abs(n / 20000 - C.finds.chance) < 0.0015);
    // Loot left lying in the street is not lost when the run ends.
    r.loot = [{ x: 900, y: 900, at: 0, item: item() }];
    r.lootStep(0, true);
    assert.equal(r.loot.length, 0);
    assert.equal(r.found.length, 2);
  }));
test("rarity follows the odds shown and gives the promised number of lines", () =>
  seeded(11, () => {
    for (const [level, luck] of [
      [0, 1],
      [14, 1],
      [14, 1.8],
    ]) {
      const odds = gear.rarityOdds(level, luck),
        got = [0, 0, 0, 0],
        n = 20000;
      assert.ok(Math.abs(odds.reduce((a, b) => a + b) - 1) < 1e-9);
      for (let i = 0; i < n; i++) {
        const v = gear.make(level, luck);
        got[v.rarity]++;
        assert.equal(v.lines.length, gear.G.lines[v.rarity]);
        assert.equal(new Set(v.lines.map((l) => l.k)).size, v.lines.length);
        assert.ok(v.lines.every((l) => gear.kinds[l.k].slots.includes(v.slot)));
      }
      got.forEach((v, i) =>
        assert.ok(Math.abs(v / n - odds[i]) < 0.012, `${level} ${i}`),
      );
    }
    assert.ok(gear.rarityOdds(14)[3] > gear.rarityOdds(0)[3]);
  }));
test("forging never breaks or lowers a piece, and every miss raises the chance", () =>
  seeded(21, () => {
    const wins = Array(7).fill(0),
      tries = Array(7).fill(0);
    for (let k = 0; k < 3000; k++) {
      const p = { coins: 1e6, scrap: 1e6 },
        i = item();
      while (i.plus < 7) {
        const before = { plus: i.plus, fails: i.fails, odds: gear.chance(i) },
          got = gear.forge(p, i);
        if (!before.fails) {
          tries[before.plus]++;
          wins[before.plus] += Number(got === "done");
        }
        if (got === "done")
          assert.deepEqual([i.plus, i.fails], [before.plus + 1, 0]);
        else {
          assert.equal(got, "miss");
          assert.equal(i.plus, before.plus);
          assert.equal(
            gear.chance(i),
            Math.min(100, before.odds + gear.G.pity),
          );
        }
        if (before.odds === 100) assert.equal(got, "done");
        assert.ok(i.fails < 4);
      }
      assert.equal(gear.forge(p, i), "top");
      assert.deepEqual([1e6 - p.coins, 1e6 - p.scrap], i.spent);
    }
    wins.forEach((w, n) =>
      assert.ok(
        Math.abs((100 * w) / tries[n] - gear.G.chance[n]) < 3,
        "step " + n,
      ),
    );
    const poor = { coins: 11, scrap: 99 },
      i = item();
    assert.equal(gear.forge(poor, i), "short");
    assert.deepEqual([poor.coins, i.plus, i.fails], [11, 0, 0]);
  }));
test("taking a piece apart gives most of the forging back", () => {
  const i = item({ rarity: 2, plus: 5, spent: [212, 37] });
  assert.deepEqual(gear.refund(i), [169, 7 + 29]);
  const s = saves.read(null);
  s.items = [
    { ...i, id: 1 },
    { ...item(), id: 2 },
  ];
  s.worn = [2, 0, 0];
  assert.equal(saves.scrap(s, 2), false, "worn pieces are safe");
  assert.ok(saves.scrap(s, 1));
  assert.deepEqual([s.coins, s.scrap, s.items.length], [169, 36, 1]);
});
test("a reroll changes one line, keeps the choice open and can lock the kind", () =>
  seeded(31, () => {
    for (let k = 0; k < 2000; k++) {
      const i = gear.make(8, 1, 3),
        old = structuredClone(i.lines),
        p = { coins: 200, scrap: 20 },
        at = k % 3,
        lock = k % 2 === 1,
        l = gear.reroll(p, i, at, lock);
      assert.deepEqual(i.lines, old, "nothing changes before the choice");
      assert.ok(l.k !== old[at].k || l.v !== old[at].v);
      if (lock) assert.equal(l.k, old[at].k);
      assert.ok(gear.kinds[l.k].slots.includes(i.slot));
      assert.ok(!old.some((v, n) => n !== at && v.k === l.k));
      assert.equal(p.coins, 200 - (lock ? gear.G.lock : gear.G.reroll)[0]);
    }
    assert.equal(
      gear.reroll({ coins: 1, scrap: 99 }, gear.make(1), 0),
      undefined,
    );
  }));
test("option lines and marks really change what happens", () =>
  seeded(41, () => {
    const lines = (...a) =>
      gear.kit([item({ slot: 0, lines: a.map(([k, v]) => ({ k, v })) })]);
    const soot = calm(8, lines([0, 2]));
    soot.mobs = [{ ...mob(0, 200, 0, 0), burn: 99 }, mob(0, 250), mob(0, 300)];
    soot.step(0.02, 0, 0);
    assert.ok(soot.mobs.every((m) => m.soot > soot.t));
    const shard = calm(8, lines([1, 0]));
    shard.mobs = [{ ...mob(0, 200, 0, 0), crack: 99 }, mob(0, 250)];
    shard.step(0.02, 0, 0);
    assert.ok(shard.mobs[0].hp < 500 && shard.extra.k1 > 0);
    const mark = calm(8, lines([2, 0]));
    mark.mobs = [{ ...mob(0, 200, 0, 0), mark: 99 }, mob(0, 250)];
    mark.step(0.02, 0, 0);
    assert.ok(mark.mobs[0].mark > mark.t);
    const hot = calm(8, lines([5, 2])),
      plain = calm(8);
    hot.skills = plain.skills = [{ id: 3 }];
    hot.hp = plain.hp = 20;
    assert.ok(
      hot.interval(hot.skills[0]) < plain.interval(plain.skills[0]) * 0.75,
    );
    hot.mend(10);
    plain.mend(10);
    assert.ok(hot.hp < plain.hp);
    const still = calm(8, lines([4, 2])),
      open = calm(8);
    for (const r of [still, open]) {
      wait(r, 1.2);
      r.hurt(0, mob(0, 10));
    }
    assert.ok(
      Math.abs((still.full - still.hp) / (open.full - open.hp) - 0.5) < 0.01,
    );
    // +4 and +7: a shield that takes one hit, and flames that circle.
    const coat = calm(8, gear.kit([, item({ slot: 1, plus: 4, lines: [] })]));
    coat.hurt(0, mob(0, 10));
    assert.equal(coat.hp, coat.full);
    coat.immune = 0;
    coat.hurt(0, mob(0, 10));
    assert.ok(coat.hp < coat.full);
    const charm = (plus) =>
      calm(8, gear.kit([, , item({ slot: 2, plus, lines: [] })])).wisps.length;
    assert.deepEqual([3, 4, 7].map(charm), [0, 1, 3]);
  }));
test("every memory card changes play in its own way", () =>
  seeded(51, () => {
    const holding = (card) => calm(8, gear.kit([item({ card, lines: [] })]));
    const crowd = (r) => {
      r.mobs = Array.from({ length: 10 }, (_, i) => ({
        ...mob(0, Math.cos(i) * 120, Math.sin(i) * 120, 900),
        still: r.t + 60,
      }));
      return r;
    };
    const cup = holding(0);
    cup.hurt(0, mob(0, 10));
    assert.equal(cup.drag(mob(0, 30)), 0.5);
    const cut = crowd(holding(1));
    wait(cut, 4, 0.05, 0);
    assert.ok(cut.extra.c1 > 0);
    const soup = crowd(holding(2));
    wait(soup, 5);
    assert.ok(soup.extra.c2 > 0);
    const clock = holding(3);
    clock.mobs = [mob(0, 150)];
    wait(clock, 8.1);
    assert.ok(clock.stopped > 0);
    const jaws = crowd(holding(4));
    wait(jaws, 7);
    assert.ok(jaws.extra.c4 > 0);
    const brolly = holding(5);
    wait(brolly, 1.3);
    brolly.hurt(0, mob(0, 10));
    assert.equal(brolly.hp, brolly.full);
    const iron = holding(6);
    iron.mobs = [{ ...mob(0, 10, 0, 900), still: 999 }];
    wait(iron, 1.4, 0.2, 0);
    assert.ok(iron.extra.c6 > 0);
    const bag = holding(7);
    bag.deaths = C.worn.bag.each - 1;
    bag.mobs = [mob(0, 200, 0, 0), mob(0, 230)];
    bag.step(0.02, 0, 0);
    assert.ok(bag.extra.c7 > 0);
    const tram = crowd(holding(8));
    wait(tram, 7);
    assert.ok(tram.extra.c8 > 0);
  }));
test("cards follow their odds, the pity counter always pays and repeats become scrap", () =>
  seeded(61, () => {
    const r = calm(8),
      one = (id) => {
        r.loot = [];
        r.spill(mob(id, 0));
        return r.loot.some((l) => l.card === id);
      };
    for (const id of [2, 4]) {
      const { odds, pity } = gear.memories[id];
      r.pity = [];
      let gap = 0,
        most = 0,
        got = 0;
      const n = pity * 60;
      for (let i = 0; i < n; i++) {
        gap++;
        if (one(id)) {
          got++;
          most = Math.max(most, gap);
          gap = 0;
        }
      }
      assert.ok(most <= pity);
      assert.ok(got >= n / pity && got / n >= 1 / odds);
    }
    // Kills are counted before cards are introduced, but none drop yet.
    const early = calm(0);
    early.pity = [5000];
    early.spill(mob(0, 0));
    assert.ok(!early.loot.some((l) => l.card !== undefined));
    assert.equal(early.pity[0], 5001);
    const s = saves.read(null);
    assert.equal(saves.remember(s, 3), 0);
    assert.equal(saves.remember(s, 3), gear.G.repeat[1]);
    assert.deepEqual([s.memories, s.scrap], [[3], gear.G.repeat[1]]);
    assert.equal(saves.claimSet(s, 1), 0);
    saves.remember(s, 6);
    saves.remember(s, 4);
    assert.equal(saves.claimSet(s, 1), gear.G.sets[1].coins);
    assert.equal(saves.claimSet(s, 1), 0);
    assert.deepEqual(
      gear.G.sets.flatMap((v) => v.cards).sort(),
      [0, 1, 2, 3, 4, 5, 6, 7, 8],
    );
  }));
test("a card sits in one piece and moves along when a better one is worn", () => {
  const s = saves.read(null);
  for (let i = 0; i < 3; i++) saves.stow(s, item({ slot: 0 }));
  saves.stow(s, item({ slot: 1 }));
  saves.remember(s, 2);
  assert.equal(saves.insert(s, 1, 5), false, "not owned");
  saves.wear(s, 1);
  saves.wear(s, 4);
  assert.ok(saves.insert(s, 1, 2));
  assert.ok(saves.insert(s, 4, 2));
  assert.deepEqual(
    s.items.map((i) => i.card),
    [-1, -1, -1, 2],
  );
  saves.insert(s, 1, 2);
  saves.wear(s, 2);
  assert.deepEqual([saves.piece(s, 1).card, saves.piece(s, 2).card], [-1, 2]);
  assert.deepEqual(saves.kit(s).cards, [2]);
});
test("a full bag scraps the weakest loose piece, never what is worn or worked on", () => {
  const s = saves.read(null);
  for (let i = 0; i < gear.G.bag; i++)
    saves.stow(s, item({ lv: 5, rarity: 1 }));
  saves.wear(s, 1);
  s.items[1].plus = 2;
  saves.stow(s, item({ lv: 0, rarity: 0, lines: [] }));
  assert.equal(s.items.length, gear.G.bag);
  assert.ok(
    saves.piece(s, 1) && saves.piece(s, 2) && !saves.piece(s, gear.G.bag + 1),
  );
  assert.ok(s.scrap > 0);
});
test("stages open in order and pay less only to someone far above them", () => {
  const s = saves.read(null);
  assert.equal(saves.reached(s), 0);
  const run = { t: 180, won: true, purse: 10, power: 100, left: 40 };
  const first = saves.settle(s, stage(0), 0, run);
  assert.ok(first.first && first.record && saves.reached(s) === 1);
  const again = saves.settle(s, stage(0), 0, run);
  assert.ok(!again.first && again.coins < first.coins);
  // The highest rank open always pays in full, lower ones do not.
  const far = saves.reward(s, stage(0, 2), { ...run, power: 400 });
  assert.equal(far.rate, 1);
  const strong = saves.reward(s, stage(0), { ...run, power: 220 });
  assert.equal(strong.rate, 0.4);
  assert.ok(strong.coins < again.coins / 2 + 2);
  assert.equal(saves.reward(s, stage(0), { ...run, power: 125 }).rate, 1);
  // Ranks open one by one, pay clearly more, and each first win counts.
  assert.equal(saves.rankOpen(s, 0), 2);
  assert.equal(saves.rankOpen(s, 1), 1);
  let last = 0;
  for (let n = 1; n <= ranks.length; n++) {
    const st = stage(0, n),
      pay = saves.reward(s, st, { ...run, power: st.power });
    assert.equal(pay.first, n > 1);
    assert.ok(pay.coins > last * (n === 2 ? 1 : 1.15));
    last = pay.coins;
  }
  // A loss still pays in coins, scrap and trade experience.
  const lost = saves.settle(s, stage(1), 0, { ...run, t: 90, won: false });
  assert.ok(lost.coins > 0 && lost.scrap > 0 && lost.xp > 0);
  assert.equal(saves.reached(s), 1);
  for (let i = 0; i < town; i++)
    s.stages[keyOf(i)] = { tries: 1, wins: 1, time: 180, left: 9 };
  assert.equal(saves.reached(s), town);
  s.stages.e1 = { tries: 1, wins: 1, time: 180, left: 9 };
  assert.equal(saves.reached(s), town + 1);
});
test("trade levels are small and capped", () => {
  assert.equal(gear.tradeLevel(0).level, 0);
  assert.equal(gear.tradeLevel(59).level, 0);
  assert.equal(gear.tradeLevel(60).level, 1);
  const top = gear.tradeLevel(1e9);
  assert.deepEqual([top.level, top.need], [gear.G.trade.most, 0]);
  assert.ok(gear.kit([], top.level).damage <= 1.12 + 1e-9);
});
test("goals list only what has begun, nearest first", () => {
  const s = saves.read(null);
  assert.deepEqual(saves.goals(s), []);
  s.veteran = true;
  saves.stow(s, item({ slot: 0, plus: 3 }));
  saves.wear(s, 1);
  Object.assign(s, { coins: 500, scrap: 9 });
  s.pity[2] = 100;
  const g = saves.goals(s);
  assert.equal(g[0].need, gear.G.scrap[3]);
  assert.equal(g[0].now, 9);
  assert.ok(g.every((v) => v.now > 0) && g[0].share >= g[1].share);
});
test("a version 1 save keeps everything and opens every in-run idea", () => {
  const old = {
    v: 1,
    coins: 130,
    starts: [4, 8],
    nights: [5],
    records: { 0: { runs: 9, wins: 4, time: 300, kills: 1012 } },
    best: 1012,
    last: 2,
    tonight: 5,
  };
  const s = saves.read(JSON.stringify(old));
  for (const k of [
    "coins",
    "starts",
    "nights",
    "records",
    "best",
    "last",
    "tonight",
  ])
    assert.deepEqual(s[k], old[k], k);
  assert.equal(s.v, saves.version);
  assert.deepEqual(
    [s.scrap, s.items, s.worn, s.memories, s.stages],
    [0, [], [0, 0, 0], [], {}],
  );
  assert.ok(s.veteran);
  assert.ok(!saves.read(null).veteran);
  assert.ok(
    saves.read(null, "412").veteran,
    "the very first version stored only this",
  );
  const r = new Run(0, 3, -1, stage(0));
  assert.ok(!r.can("rune"));
  r.veteran = true;
  assert.ok(r.can("rune") && r.can("bind"));
  // Reading it again changes nothing.
  assert.deepEqual(saves.read(JSON.stringify(s)), s);
});
test("a version 2 save turns its thick fog into ranks and loses nothing", () => {
  const old = {
    v: 2,
    coins: 77,
    scrap: 9,
    items: [{ ...item({ slot: 1, plus: 3 }), id: 4 }],
    worn: [0, 4, 0],
    next: 5,
    stages: {
      "1-1": { tries: 2, wins: 1, time: 180, left: 40 },
      "1-1h": { tries: 3, wins: 1, time: 180, left: 20 },
      "1-2": { tries: 1, wins: 1, time: 180, left: 40 },
      "1-2h": { tries: 3, wins: 0, time: 90, left: 0 },
    },
    memories: [2],
    trade: [10, 20, 30],
    live: { key: "1-2h", coins: 3, t: 60 },
  };
  delete old.items[0].own;
  const s = saves.read(JSON.stringify(old));
  assert.deepEqual(
    [s.coins, s.scrap, s.worn, s.memories, s.trade],
    [
      77,
      9,
      [0, 4, 0],
      [2],
      [10, 20, 30, ...Array(T.trades.length - 3).fill(0)],
    ],
  );
  assert.equal(s.items[0].own, -1);
  assert.equal(saves.rankOpen(s, 0), 4);
  assert.equal(saves.rankOpen(s, 1), 2);
  assert.equal(s.stages["1-2r2"].tries, 3);
  assert.equal(s.live.key, "1-2r2");
  assert.ok(!Object.keys(s.stages).some((k) => k.endsWith("h")));
  assert.deepEqual(saves.read(JSON.stringify(s)), s);
});
test("each rank adds its own rule on top of the ones before", () =>
  seeded(17, () => {
    for (let level = 0; level < town; level++)
      for (let n = 2; n <= ranks.length; n++) {
        const a = stage(level, n - 1),
          b = stage(level, n);
        assert.ok(
          b.health > a.health &&
            b.bite > a.bite &&
            b.power > a.power &&
            b.lv > a.lv,
        );
        assert.ok(T.ranks[n - 1]);
      }
    // Two carriers, a faster street, a stranger, and a visiting boss.
    const go = (level, n) => {
      const st = stage(level, n);
      tune(st);
      const r = new Run(0, 3, -1, st);
      r.skills = [];
      return r;
    };
    for (const n of [1, 2]) {
      const r = go(5, n);
      Object.assign(r, { t: C.elites.at[0], next: 999 });
      r.step(0.02, 0, 0);
      assert.equal(r.mobs.filter((m) => m.elite).length, n);
    }
    assert.deepEqual([go(5, 2).pace, go(5, 3).pace], [1, C.rank.street]);
    assert.deepEqual([stage(0, 2).rules, stage(0, 3).rules], [[], [LAMPS]]);
    for (let level = 0; level < town; level++) {
      const a = stage(level, 3).foes.map(([id]) => id),
        b = stage(level, 4).foes.map(([id]) => id);
      assert.equal(new Set(b).size, a.length + 1);
    }
    const r = go(5, 5);
    Object.assign(r, { t: C.mini, next: 999 });
    r.step(0.02, 0, 0);
    const guest = r.mobs.find((m) => m.guest);
    assert.ok(guest && boss(guest.id));
    guest.hp = 0;
    r.step(0.02, 0, 0);
    assert.ok(!r.won && !r.done, "a visitor does not end the stage");
  }));
test("every trade has a good place in every district and odds are as shown", () =>
  seeded(23, () => {
    for (const d of [0, 1, 2]) {
      const here = Array.from({ length: 5 }, (_, n) => star(d * 5 + n));
      assert.deepEqual(
        [...new Set(here.map((v) => v.trade))].sort(),
        [0, 1, 2],
      );
      for (const v of here) {
        assert.equal(gear.owns[v.own].trade, v.trade);
        assert.ok(gear.kinds[v.line]);
      }
    }
    assert.equal(
      new Set(Array.from({ length: 15 }, (_, i) => star(i).own)).size,
      6,
    );
    const known = star(6),
      n = 20000;
    for (const rank of [1, 5]) {
      let own = 0;
      for (let i = 0; i < n; i++) {
        const v = gear.find(8, 1, 0, known, rank);
        own += Number(v.own === known.own);
        if (v.own >= 0) assert.equal(gear.owns[v.own].slot, v.slot);
        assert.equal(v.lines.length, gear.G.lines[v.rarity]);
        assert.equal(new Set(v.lines.map((l) => l.k)).size, v.lines.length);
      }
      assert.ok(Math.abs(own / n - gear.starOdds(rank).own) < 0.006);
    }
  }));
test("trade pieces change their skill for their own trade only", () =>
  seeded(29, () => {
    const wearing = (own, path) => {
      const o = gear.owns[own],
        worn = [];
      worn[o.slot] = item({ slot: o.slot, own, lines: [] });
      tune(stage(8));
      const r = new Run(
        path,
        3 + path * 3,
        -1,
        stage(8),
        gear.kit(worn, 0, path),
      );
      Object.assign(r, {
        next: 999,
        nextSteam: 999,
        t: 20,
        mini: true,
        carriers: 9,
        nextVent: 999,
      });
      return r;
    };
    for (let i = 0; i < gear.owns.length; i++) {
      const { trade } = gear.owns[i];
      assert.ok(wearing(i, trade).own(i));
      assert.ok(!wearing(i, (trade + 1) % 3).own(i));
      assert.equal(
        gear.refund(item({ own: i, rarity: 2 }))[1],
        gear.G.salvage[2] * 2,
      );
    }
    const plain = new Run(0);
    assert.ok(wearing(0, 0).interval(skill(3)) > plain.interval(skill(3)));
    assert.ok(wearing(1, 0).furnaceNeed < C.furnace.need);
    assert.ok(wearing(3, 1).blockEvery < C.mirror.every);
    const reach = (r) => {
      r.mobs = [mob(0, 90, 0, 1e5)];
      r.cast({ ...skill(3) });
      return r.hits.at(-1).radius / C.swarm.reach[r.path];
    };
    assert.ok(reach(wearing(0, 0)) > reach(wearing(0, 1)) * 1.3);
    const shots = (r, id) => {
      r.mobs = [0, 1, 2, 3, 4, 5].map((n) => mob(0, 120, n * 60 - 150, 1e5));
      r.cast({ ...skill(id) });
      return r.hits.length;
    };
    assert.equal(shots(wearing(4, 2), 9), shots(wearing(4, 1), 9) + 1);
    const glass = wearing(2, 1);
    glass.mobs = [mob(0, 100, 0, 1e5)];
    glass.cast({ ...skill(6) });
    assert.ok(glass.pending.length > 0);
  }));
test("memory cards work with the skills they name", () =>
  seeded(37, () => {
    for (const [i, m] of gear.memories.entries())
      assert.ok(m.with.length && T.memories[i].link);
    const holding = (card) => {
      const r = calm(8, gear.kit([item({ card, lines: [] })]));
      return r;
    };
    const bell = holding(0);
    bell.mobs = [mob(0, 60)];
    bell.cast({ ...skill(1) });
    assert.equal(bell.spills.length, 1);
    const clock = holding(3),
      s = { ...skill(3) };
    clock.mobs = [{ ...mob(0, 60), still: 999 }];
    assert.equal(
      Math.round(
        clock.deal(clock.mobs[0], 100, s) /
          clock.kit.damage /
          clock.force /
          C.storyDamage[0],
      ),
      140,
    );
    const brolly = holding(5);
    wait(brolly, 1.3);
    brolly.mobs = [mob(0, 90)];
    brolly.hurt(0, mob(0, 10));
    assert.ok(brolly.mobs[0].crack > brolly.t);
    const bag = holding(7);
    bag.deaths = C.worn.bag.each - 1;
    bag.mobs = [mob(0, 200, 0, 0), mob(0, 230)];
    bag.step(0.02, 0, 0);
    assert.ok(bag.mobs[0].mark > bag.t);
    const soup = holding(2);
    soup.mobs = [{ ...mob(0, 90, 0, 1e4), soot: 999, still: 999 }];
    wait(soup, 4.2);
    assert.ok(soup.reactions > 0);
  }));
test("stage tasks pay once, at any rank, only on what the run really did", () => {
  const s = saves.read(null);
  for (let i = 0; i < town; i++) {
    assert.equal(taskOf(i).length, 2);
    for (const t of taskOf(i)) {
      assert.ok(T.tasks[t]);
      const { rules } = stage(i);
      if (t === "lamp") assert.ok(rules.includes(LAMPS));
      if (t === "vent") assert.ok(rules.includes(VENTS));
      if (t === "crush") assert.ok(rules.includes(TRAMS));
      if (t === "swift") assert.ok(stage(i).boss >= 0);
      if (t === "boil") assert.ok(stage(i).foes.some(([id]) => id === 2));
    }
  }
  const got = saves.fulfil(s, stage(4, 3), () => true);
  assert.equal(got.length, 2);
  assert.equal(s.nights.length, 1);
  assert.ok(s.coins > 0);
  assert.equal(saves.fulfil(s, stage(4, 1), () => true).length, 0);
  assert.deepEqual(saves.read(JSON.stringify(s)), s);
  const r = calm(5);
  assert.ok(r.fulfilled("vent") && !r.fulfilled("lamp") && !r.fulfilled("big"));
  r.vents = [{ x: 0, y: 0, at: r.t }];
  r.step(0.02, 0, 0);
  assert.ok(!r.fulfilled("vent"));
});
test("saves written by every published version load with nothing lost", () => {
  const old = JSON.parse(readFileSync("old-saves.json", "utf8"));
  assert.equal(Object.keys(old).length, 4);
  for (const [name, v] of Object.entries(old)) {
    const s = saves.read(v.fogSave ?? null, v.best ?? null),
      raw = JSON.parse(v.fogSave ?? "{}");
    assert.ok(s.best >= Number(v.best), name);
    assert.ok(s.veteran, name);
    for (const k of [
      "coins",
      "scrap",
      "starts",
      "nights",
      "records",
      "memories",
      "worn",
    ])
      if (raw[k] !== undefined) assert.deepEqual(s[k], raw[k], name + " " + k);
    // Later trades only add places at the end.
    if (raw.trade)
      assert.deepEqual(s.trade.slice(0, raw.trade.length), raw.trade, name);
    assert.equal(s.items.length, raw.items?.length ?? 0);
    for (const [i, item] of (raw.items ?? []).entries())
      for (const k in item)
        assert.deepEqual(s.items[i][k], item[k], name + " item " + k);
    if (raw.v === 2) {
      assert.equal(saves.reached(s), 7);
      assert.equal(saves.rankOpen(s, 0), 4);
    }
    assert.deepEqual(saves.read(JSON.stringify(s)), s, name);
  }
});
test("damaged version 2 saves are repaired, not trusted", () => {
  const s = saves.read(
    JSON.stringify({
      v: 2,
      coins: 1e9,
      scrap: -4,
      items: [
        null,
        "x",
        {
          id: 3,
          slot: 9,
          plus: 99,
          rarity: -1,
          lines: [
            { k: 99, v: 1 },
            { k: 0, v: 9 },
          ],
          card: 2,
        },
        { id: 4, slot: 2, card: 2, lines: "no", spent: "no" },
      ],
      worn: [77, 0, 3],
      memories: [2, 2, 40, "a"],
      stages: { "9-9": { wins: 1 }, "1-1": { wins: "1", tries: 3 }, e3: null },
      pity: "none",
      offer: { id: 4, at: 0, line: { k: 1, v: 1 } },
      live: { key: "zzz" },
      begin: [99, "a"],
    }),
  );
  assert.equal(s.scrap, 0);
  assert.deepEqual(
    s.items.map((i) => [i.id, i.slot, i.plus, i.rarity]),
    [
      [3, 2, 7, 0],
      [4, 2, 0, 0],
    ],
  );
  assert.deepEqual(s.items[0].lines, [{ k: 0, v: 2 }]);
  assert.deepEqual(
    s.items.map((i) => i.card),
    [2, -1],
  );
  assert.deepEqual(
    [s.worn, s.memories, Object.keys(s.stages)],
    [[0, 0, 3], [2], ["1-1"]],
  );
  assert.deepEqual(
    [s.offer, s.live, s.begin],
    [null, null, T.trades.map((_, i) => 3 + i * 3)],
  );
  assert.equal(s.next, 5);
  assert.equal(s.pity.length, 9);
  assert.deepEqual(saves.read(JSON.stringify(s)), s);
});
test("export and import carry a whole save, bad text changes nothing", () =>
  seeded(71, () => {
    const s = saves.read(null);
    for (let i = 0; i < 9; i++) saves.stow(s, gear.make(i, 1, i % 4));
    saves.wear(s, 1);
    saves.remember(s, 0);
    saves.insert(s, 1, 0);
    saves.settle(s, stage(0), 1, {
      t: 180,
      won: true,
      purse: 3,
      power: 100,
      left: 50,
    });
    const text = saves.pack(s);
    assert.match(text, /^FOG:[A-Za-z0-9+/=]+$/);
    assert.deepEqual(saves.unpack("  " + text + "\n"), s);
    for (const bad of [
      "",
      "FOG:",
      "FOG:!!!",
      text.slice(4),
      "FOG:" + btoa("{}"),
      "FOG:" + btoa("[1]"),
      text.slice(0, 50),
    ])
      assert.equal(saves.unpack(bad), undefined);
  }));
test("closing the page mid-stage pays for the time survived, once", () => {
  const s = saves.read(null);
  s.live = { key: "1-2", coins: 4, t: 90 };
  const got = saves.recover(s, stage);
  assert.ok(got.coins > 0 && s.coins === got.coins && s.live === null);
  assert.equal(s.stages["1-2"].tries, 1);
  assert.equal(saves.recover(s, stage), undefined);
});
test("lasting damage is counted apart from the run's own build", () => {
  const r = calm(
    8,
    gear.kit([item({ slot: 0, rarity: 3, lv: 14, plus: 7, lines: [] })]),
  );
  r.mobs = [mob(0, 200, 0, 1e6)];
  r.skills = [{ id: 3, damage: 0 }];
  r.deal(r.mobs[0], 100, r.skills[0]);
  assert.ok(Math.abs(r.lasting / r.total - (1 - 1 / r.kit.damage)) < 1e-9);
});
test("the object is clearly stronger the moment it wakes", () =>
  seeded(81, () => {
    for (const path of [0, 1, 2]) {
      const sum = [0, 0];
      for (let run = 0; run < 8; run++) {
        tune(stage(6));
        const r = new Run(path, 3 + path * 3, -1, stage(6)),
          at = [];
        while (r.t < C.wake + 10 && !r.cause) {
          const { x, y } = dodge(r);
          r.step(1 / 30, x, y);
          answer(r, 0);
          const marks = [C.wake - 13, C.wake - 3, C.wake - 0.05, C.wake + 9.9];
          if (r.t >= marks[at.length]) at.push(r.relicDamage);
        }
        if (at.length < 4) continue;
        sum[0] += at[1] - at[0];
        sum[1] += at[3] - at[2];
      }
      assert.ok(sum[1] > sum[0] * 2, path + ": " + sum);
    }
  }));
test("whole stages of every kind finish, with gear worn on the way", () =>
  seeded(91, () => {
    for (const level of [0, 1, 3, 4, 5, 8, 9, 10, 13, 14, 15, 18, 19]) {
      const st = stage(level),
        s = saves.read(null);
      s.veteran = true;
      for (let slot = 0; slot < 3; slot++) {
        saves.stow(s, {
          ...gear.make(level, 1, 3, slot),
          plus: level > 4 ? 7 : 0,
        });
        saves.wear(s, slot + 1);
      }
      tune(st);
      const r = new Run(level % 3, 3 + (level % 3) * 3, -1, st, saves.kit(s));
      r.veteran = true;
      while (!r.cause && !r.done) {
        const { x, y } = dodge(r);
        r.step(1 / 30, x, y);
        answer(r, level % 2, (i) => {
          saves.stow(s, i);
          saves.wear(s, i.id);
          r.wear(saves.kit(s));
        });
        assert.equal(r.decision, "");
        assert.ok(Number.isFinite(r.hp) && r.hp <= r.full + 1e-6);
        assert.ok(r.mobs.length <= C.swarm.cap + 5 && r.pools.length < 40);
        assert.ok(
          r.mobs.every((m) => Number.isFinite(m.x) && Number.isFinite(m.hp)),
        );
      }
      assert.ok(r.t > 45, st.key + " " + r.t);
      assert.ok(r.found.length > 0);
      if (st.boss >= 0 && r.won) assert.ok(!r.mobs.some((m) => boss(m.id)));
      assert.ok(dist(r.p, { x: 0, y: 0 }) < C.arena * 1.5);
    }
  }));

// Lines that name a slot or a trade get a word, the others numbers.
const args = (at) =>
  /found|compare|buildAsk|\.all$|\.put$|goals\.forge/.test(at)
    ? ["Tool", 4]
    : [3, 4, 5, 6, 7];
// Walks both tables side by side.
function lines(a, b, at, seen) {
  assert.equal(typeof a, typeof b, at);
  if (a && typeof a === "object") {
    assert.deepEqual(Object.keys(a), Object.keys(b), at);
    for (const k in a) lines(a[k], b[k], at + "." + k, seen);
    return;
  }
  const say = (v) => (typeof v === "function" ? v(...args(at)) : v);
  seen.push([at, String(say(a)), String(say(b))]);
}
test("both languages have every line, and each says something", () => {
  const seen = [];
  lines(languages.en, languages.th, "text", seen);
  assert.ok(seen.length > 550);
  for (const [at, en, th] of seen) {
    // The first rank has no rule of its own.
    if (at === "text.ranks.0") continue;
    assert.ok(en.trim() && th.trim(), at);
    assert.ok(!/undefined|NaN|\[object/.test(en + th), at);
    if (!/^text\.(other|languages)/.test(at))
      assert.ok(!/[\u0e00-\u0e7f]/.test(en), at);
    // Thai lines keep no English beyond these names and the title.
    if (!/^text\.(code|other|languages|credits)/.test(at))
      assert.ok(
        !/[A-Za-z]{2,}/.test(
          th.replace(/<br>|Tool|iPhone|Android|Cinder &(amp;)? Cog/g, ""),
        ),
        at + " " + th,
      );
  }
  // Names must tell things apart in both.
  for (const t of Object.values(languages)) {
    const names = [
      ...t.enemies,
      ...t.skills.map((v) => v[0]),
      ...t.engines.map((v) => v[0]),
      ...t.traits.map((v) => v.name),
      ...t.owns.map((v) => v.name),
      ...t.marks.map((v) => v.name),
      ...t.memories.map((v) => v.name),
      ...t.pieces.flat(),
      ...t.runes,
      ...t.relics.map((v) => v.name),
    ];
    assert.equal(new Set(names).size, names.length);
  }
  for (const k of ["k3", "m0", "c5", "street"]) assert.notEqual(nameOf(k), k);
});
test("no words for the player are left in the code", () => {
  const files = readdirSync(".").filter(
    (f) => /\.ts$/.test(f) && f !== "vite.config.ts",
  );
  assert.ok(files.length > 12);
  for (const f of files) {
    // Comments and errors for developers may say what they like.
    const code = readFileSync(f, "utf8")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/new Error\([^)]*\)/g, "");
    assert.ok(!/[\u0e00-\u0e7f]/.test(code), f + " has Thai");
    const loose = [
      ...code.matchAll(/>\s*([A-Za-z]{3,}[^<>${}`=;()\[\].]*)<\//g),
      ...code.matchAll(
        /(?:aria-label|title|alt|placeholder)="([A-Za-z][^"$]*)"/g,
      ),
      ...code.matchAll(/["'`]([A-Z][a-z]+ [a-z][^"'`$]*)["'`]/g),
    ].map((m) => m[1]);
    assert.deepEqual(loose, [], f);
  }
});
test("English is the default, the choice is kept and reaches every module", () => {
  const s = saves.read(null);
  assert.equal(s.lang, "en");
  assert.equal(saves.read(JSON.stringify({ v: 1, coins: 3 })).lang, "en");
  assert.equal(saves.read(JSON.stringify({ ...s, lang: "th" })).lang, "th");
  assert.equal(saves.read(JSON.stringify({ ...s, lang: "xx" })).lang, "en");
  try {
    const i = item({ slot: 0, kind: 1, plus: 2 });
    assert.equal(gear.title(i), "Pipe Hammer +2");
    speak("th");
    assert.equal(gear.title(i), languages.th.pieces[0][1] + " +2");
  } finally {
    speak("en");
  }
});

const deep = (level, rank = 1) => {
  const st = stage(level, rank);
  tune(st);
  const r = new Run(0, 3, -1, st);
  Object.assign(r, {
    next: 9999,
    nextSteam: 9999,
    mini: true,
    carriers: 9,
    final: true,
  });
  r.nextVent = r.nextTram = r.oilAt = 9999;
  r.startled = 9;
  r.skills = [];
  return r;
};
test("One More Street can be walked three times and only ever risks its bonus", () => {
  // Not before it is taught, except for those who know more already.
  const early = deep(3);
  Object.assign(early, { t: C.duration, won: true });
  assert.ok(!early.canGoOn);
  early.reach = 8;
  assert.ok(early.canGoOn);
  const r = deep(8);
  assert.ok(!r.canGoOn && !r.goOn());
  r.t = C.duration - 0.01;
  r.step(0.02, 0, 0);
  assert.ok(r.won && r.done);
  for (let n = 1; n <= C.more.most; n++) {
    assert.ok(r.goOn());
    assert.ok(!r.done);
    r.pending = [];
    r.t = r.streetEnd - 0.01;
    r.step(0.02, 0, 0);
    assert.ok(r.done && !r.cause);
  }
  assert.ok(!r.canGoOn && !r.goOn());
  // Enemies are tougher there, and the walker can fall again.
  const a = deep(8),
    plain = a.spawn(0).hp;
  a.won = true;
  a.goOn();
  assert.ok(a.spawn(0).hp >= plain);
  a.hp = 1;
  a.hurt(0, mob(0, 5));
  assert.equal(a.cause, "hit");
  assert.ok(!a.canGoOn);
  // The stage pay never depends on it, and the bonus grows each time.
  const s = saves.read(null),
    sum = { t: 180, won: true, purse: 10, power: 100, left: 50 },
    pots = [0, 1, 2, 3].map((n) => saves.pot(s, stage(8), sum, n));
  assert.deepEqual(pots[0], { coins: 0, scrap: 0 });
  for (const n of [1, 2, 3]) assert.ok(pots[n].coins > pots[n - 1].coins * 1.3);
  const first = saves.settle(s, stage(8), 0, sum),
    after = saves.pot(s, stage(8), sum, 1);
  assert.equal(s.live, null);
  assert.ok(
    first.first && Math.abs(after.coins - pots[1].coins) <= 1,
    "a first clear is not doubled twice",
  );
});
test("Rain slows whoever wades and blows light things sideways", () => {
  const r = deep(8);
  Object.assign(r, { won: true, nextSteam: 9999 });
  assert.equal(r.wind, 0);
  r.goOn();
  r.pending = [];
  assert.equal(r.puddles.length, C.more.rain.puddles);
  r.p = { x: 0, y: 0 };
  r.puddles = [{ x: 200, y: 0, r: 80 }];
  r.mobs = [
    { ...mob(0, 200), y: 0, born: 0 },
    { ...mob(0, -200), y: 0, born: 0 },
  ];
  wait(r, 0.5);
  const [wet, dry] = r.mobs.map((m) => 200 - Math.abs(m.x));
  assert.ok(wet > 0 && wet < dry * 0.6, wet + " " + dry);
  // Both ways in turn, umbrellas furthest, bosses not at all.
  const seen = [];
  for (const at of [6.2, 13.2]) {
    r.t = r.streetEnd - C.more.seconds + at;
    r.puddles = [];
    r.p = { x: 0, y: 0 };
    r.mobs = [0, 5, 3].map((id, i) => ({
      ...mob(id, 0),
      y: 300 + i * 90,
      still: 1e9,
      born: 0,
    }));
    wait(r, 0.3);
    const [cup, brolly, big] = r.mobs.map((m) => m.x);
    assert.ok(Math.abs(brolly) > Math.abs(cup) * 1.5 && Math.abs(big) < 6);
    seen.push(Math.sign(cup));
    assert.equal(Math.sign(r.p.x), Math.sign(cup));
  }
  assert.deepEqual(seen.sort(), [-1, 1]);
});
test("Full Lamp comes at most once, turns the crowd and slows bosses", () =>
  seeded(43, () => {
    let seen = 0;
    for (let i = 0; i < 400; i++) {
      const r = deep(11);
      r.oilAt = -1;
      r.t = 1;
      r.glowStep();
      seen += Number(Number.isFinite(r.oilAt));
      if (Number.isFinite(r.oilAt))
        assert.ok(r.oilAt > C.duration * 0.3 && r.oilAt < C.duration * 0.8);
    }
    assert.ok(Math.abs(seen / 400 - C.glow.chance) < 0.08);
    const shy = deep(3);
    shy.oilAt = -1;
    shy.glowStep();
    assert.equal(shy.oilAt, Infinity);
    const r = deep(11);
    r.t = 90;
    r.oilAt = 90;
    r.step(0.02, 0, 0);
    assert.ok(r.oil && dist(r.oil, r.p) <= C.glow.away + 1);
    r.mobs = [
      { ...mob(0, 150), born: 0 },
      { ...mob(3, -300), born: 0 },
    ];
    const speed = () => {
      const [a, b] = r.mobs.map((m) => dist(m, r.p));
      r.warning = { x: 9e3, y: 9e3, at: 9e3 };
      wait(r, 1);
      return [dist(r.mobs[0], r.p) - a, dist(r.mobs[1], r.p) - b];
    };
    const [near, bossNear] = speed();
    r.p = { x: r.oil.x, y: r.oil.y };
    r.step(0.02, 0, 0);
    assert.ok(r.glowing && !r.oil && r.oilAt === Infinity);
    r.p = { x: 0, y: 0 };
    r.mobs = [
      { ...mob(0, 150), born: 0 },
      { ...mob(3, -300), born: 0 },
    ];
    const [away, bossAway] = speed();
    assert.ok(near < 0 && away > 0);
    assert.ok(bossAway < 0 && bossAway > bossNear * 0.6);
    const hp = r.hp;
    r.hurt(0, mob(0, 5));
    assert.equal(r.hp, hp);
    wait(r, C.glow.seconds);
    assert.ok(!r.glowing);
  }));
test("the fog closes only on high ranks, warns first and always leaves room", () =>
  seeded(47, () => {
    for (const [rank, on] of [
      [2, false],
      [3, true],
      [5, true],
    ]) {
      const r = deep(8, rank);
      r.t = C.duration * C.closing.at[0];
      r.closeStep();
      assert.equal(!!r.closing, on);
    }
    for (let run = 0; run < 60; run++) {
      const r = deep(5 + (run % 10), 3);
      r.p = {
        x: (Math.random() * 2 - 1) * C.arena,
        y: (Math.random() * 2 - 1) * C.arena,
      };
      let last = Infinity;
      for (const [i, at] of C.closing.at.entries()) {
        r.t = C.duration * at;
        const before = r.safe;
        r.closeStep();
        const { from, to, at: moves } = r.closing;
        assert.equal(r.closing.step, i);
        assert.ok(moves - r.t >= 5, "seen well before it moves");
        // The next ring lies whole inside the last, and inside the arena.
        if (before) assert.ok(dist(to, from) + to.r <= from.r + 1);
        assert.ok(to.r < last && Math.abs(to.x) + to.r <= C.arena + 1);
        last = to.r;
        // Walking straight in from anywhere takes less than notice and walk.
        const far = before
          ? dist(from, to) + from.r - to.r
          : dist(r.p, to) - to.r;
        assert.ok(
          far < C.speed * 0.9 * (C.closing.notice + C.closing.walk),
          "far " + far,
        );
        r.t = moves + C.closing.walk + 0.1;
      }
      // Four grates, a tram and a boss blast at once still leave open ground.
      const z = r.safe,
        rings = [0, 1, 2, 3].map(() => {
          const a = Math.random() * 7,
            d = Math.random() * z.r;
          return {
            x: z.x + Math.cos(a) * d,
            y: z.y + Math.sin(a) * d,
            r: C.rules.vents.radius,
          };
        });
      rings.push({ x: z.x, y: z.y, r: C.blast });
      let open = 0,
        all = 0;
      for (let x = -z.r; x <= z.r; x += 20)
        for (let y = -z.r; y <= z.r; y += 20) {
          if (Math.hypot(x, y) > z.r) continue;
          all++;
          const q = { x: z.x + x, y: z.y + y };
          open += Number(
            Math.abs(y - 60) > C.rules.trams.wide + 12 &&
              rings.every((v) => dist(v, q) > v.r + 12),
          );
        }
      assert.ok(open / all > 0.45, "open " + open / all);
    }
    const r = deep(8, 3);
    r.t = 170;
    r.closing = {
      step: 2,
      from: { x: 0, y: 0, r: 390 },
      to: { x: 0, y: 0, r: 390 },
      at: 100,
    };
    r.p = { x: 380, y: 0 };
    r.step(0.02, 0, 0);
    assert.equal(r.hp, r.full);
    r.p = { x: 420, y: 0 };
    r.step(0.02, 0, 0);
    assert.ok(r.hp < r.full);
    assert.deepEqual([r.source, r.attack], [-4, "mist"]);
  }));

// ---- The many, and The Street Wakes
test("most of a crowd is small, worth little, and never tricky", () =>
  seeded(61, () => {
    const r = calm(8);
    r.t = 60;
    let small = 0;
    for (let i = 0; i < 400; i++) {
      r.troop();
      small += r.mobs.filter((m) => m.small).length / r.mobs.length;
      r.mobs = [];
    }
    assert.ok(Math.abs(small / 400 - C.swarm.small) < 0.06);
    const a = r.spawn(0),
      b = r.spawn(0);
    r.shrink(b, true);
    assert.ok(b.small && bulk(b) < bulk(a));
    // Coins and sparks weigh them, so a bigger crowd is not a richer one.
    r.mobs = [a, b];
    a.hp = b.hp = 0;
    a.x = b.x = 700;
    a.y = 700;
    b.y = -700;
    r.step(0.01, 0, 0);
    assert.equal(r.kills, 2);
    assert.ok(Math.abs(r.count - 1 - C.swarm.worth) < 1e-9);
    const [x, y] = [...r.sparks].sort((p, q) => worth(q) - worth(p));
    assert.ok(worth(y) < worth(x) * 0.2);
    // A small scissors walks, it never dashes.
    r.t = 90;
    r.mobs = [r.spawn(1)];
    r.shrink(r.mobs[0], true);
    r.mobs[0].x = r.p.x + 160;
    r.mobs[0].y = r.p.y;
    r.mobs[0].rest = 0;
    wait(r, 1);
    assert.ok(!r.mobs[0].dash);
  }));
test("bodies that press in hurt more, but never kill at once", () => {
  const press = (n) => {
    const r = calm(8);
    // Late enough for the whole harm, soft enough to stay under the limit.
    r.t = r.stood = C.swarm.gentle[1];
    r.stage.bite = 0.3;
    r.mobs = Array.from({ length: n }, (_, i) => ({
      ...mob(0, 8, i),
      small: true,
    }));
    const hp = r.hp;
    r.hurt(0, r.mobs[0]);
    return [hp - r.hp, r];
  };
  const [one] = press(1),
    [four] = press(4),
    [many, r] = press(60);
  assert.ok(four > one * 1.25 && many > four);
  assert.ok(many <= r.full * C.swarm.bumpMost + 1e-9);
  // The very first touches are gentle.
  const soon = press(1)[1];
  Object.assign(soon, { t: 2, hp: soon.full, immune: 0 });
  soon.hurt(0, soon.mobs[0]);
  assert.ok(soon.full - soon.hp < one * 0.6);
  // With some health left a single crush leaves the last bit.
  r.hp = r.full * 0.3;
  r.immune = 0;
  r.hurt(0, r.mobs[0]);
  assert.ok(r.hp >= 1 && !r.cause);
  // And throws the small ones back.
  assert.ok(r.mobs.every((m) => dist(m, r.p) > 40));
});
test("the street gathers round whoever stays, and pays nothing for it", () =>
  seeded(67, () => {
    const r = calm(8);
    r.t = 70;
    wait(r, 30);
    assert.ok(r.loiter > 0.9);
    const stay = r.spawn(0);
    r.shrink(stay, true);
    const walk = calm(8);
    walk.t = 70;
    wait(walk, 5, 1, 0);
    wait(walk, 5, 0, 1);
    assert.ok(walk.loiter < 0.3);
    const free = walk.spawn(0);
    walk.shrink(free, true);
    assert.ok(stay.hp > free.hp * 2 && stay.poor > free.poor + 0.5);
  }));
test("hordes come twice, three times before a boss, with a warning and a breath", () =>
  seeded(71, () => {
    for (const [level, n] of [
      [0, 2],
      [8, 2],
      [4, 3],
    ]) {
      const st = stage(level);
      tune(st);
      const r = new Run(0, 3, -1, st);
      r.skills = [];
      r.readyAt = r.nextSteam = r.nextFlank = 9e9;
      const heard = [],
        came = [];
      let last;
      while (r.t < C.duration - 40) {
        r.immune = 1e9;
        r.step(1 / 20, Math.sin(r.t / 3), Math.cos(r.t / 5));
        r.queued = 0;
        r.finds = [];
        // The crowd is thinned out, never the horde itself.
        if (r.mobs.length > 150) {
          const all = r.mobs.filter((m) => m.march);
          r.mobs = [...all, ...r.mobs.filter((m) => !m.march).slice(60)];
        }
        if (r.horde && r.horde !== last) {
          heard.push(r.t);
          came.push(r.horde.kind);
          assert.ok(Math.abs(r.horde.at - r.t - C.horde.warning) < 0.2);
          assert.ok(!r.mobs.some((m) => m.march));
          last = r.horde;
        }
        if (r.horde && r.t > r.horde.at + 1.2)
          assert.ok(
            r.mobs.some((m) => m.march) || r.t > r.horde.at + 4,
            JSON.stringify([level, r.t, r.horde, r.mobs.length]),
          );
        if (!r.horde && r.t < r.breathing) assert.equal(r.tide, 0);
      }
      assert.equal(heard.length, n);
      for (const [i, k] of came.entries()) {
        assert.ok(i === 0 || k !== came[i - 1]);
        if (!level) assert.ok(k === WALL || k === RING);
      }
      if (!level) assert.ok(Math.abs(heard[0] + C.horde.warning - 60) < 0.2);
    }
  }));
test("every horde has a way through for every trade at plain gear", () => {
  // The same horde is walked by several people. One who lives is enough: the
  // route is there, and nothing in the game points at it.
  for (const level of [0, 3, 8, 12])
    for (const path of [0, 1, 2])
      for (const kind of level
        ? [WALL, RING, RIVERS, STAMPEDE]
        : [WALL, RING]) {
        let lived = 0;
        for (let i = 0; i < 14 && !lived; i++)
          seeded(500 + level * 40 + path * 7 + kind, () => {
            const st = stage(level);
            tune(st);
            const worn = level
                ? [0, 1, 2].map((slot) => ({
                    ...gear.make(level, 1, 1, slot),
                    plus: level > 5 ? 4 : 1,
                  }))
                : [],
              r = new Run(path, 3 + path * 3, -1, st, gear.kit(worn, 0, path));
            Object.assign(r, {
              t: 118,
              mini: true,
              open: true,
              carriers: 9,
              hordes: 9,
              startled: 9,
            });
            r.spikes = { wake: 1 };
            r.skills[0].l = 3;
            r.stats = [2, 2, 2];
            for (const id of r.pool.slice(0, level ? 4 : 2)) r.learn(id);
            if (r.can("branch")) r.branch = i % 2;
            r.wakeStreet(kind);
            const end = r.horde.until + 3;
            // Each tries with other habits.
            const how = {
              reaction: 0.1 + (i % 4) * 0.05,
              plan: 0.07 + (i % 3) * 0.05,
              slip: 0,
              sight: 300,
              room: 34 + (i % 5) * 14,
            };
            while (r.t < end && !r.cause && !r.done) {
              const { x, y } = dodge(r, how);
              r.step(1 / 30, x, y);
              r.queued = 0;
              r.finds = [];
            }
            lived += Number(!r.cause);
          });
        assert.ok(lived, [stage(level).key, T.trades[path], kind].join(" "));
      }
});

test("the numbers on a card are the ones the fight uses", () =>
  seeded(83, () => {
    for (const path of [0, 1, 2])
      for (const level of [-1, 0, 9])
        for (const id of [0, 1, 2, 3 + path * 3, 4 + path * 3, 5 + path * 3])
          for (const l of [1, 2, 3])
            for (const x of [-1, ...C.fits[id]]) {
              const st = level < 0 ? undefined : stage(level);
              tune(st);
              const kit = gear.kit(
                  [item({ slot: 0, plus: 3, lines: [] })],
                  2,
                  path,
                ),
                r = new Run(path, id, -1, st, st ? kit : undefined);
              Object.assign(r, {
                t: 20,
                next: 9e9,
                nextSteam: 9e9,
                readyAt: 9e9,
              });
              r.stats[0] = l - 1;
              const s = { ...skill(id), l, r: x < 0 ? [] : [x] },
                said = r.facts(s);
              r.skills = [s];
              // Every blow on one plain target is what the card says.
              const blows = [],
                deal = r.deal.bind(r);
              r.deal = (m, n, by) => {
                const before = m.hp;
                deal(m, n, by);
                if (by === s) blows.push(before - m.hp);
              };
              r.mobs = [mob(0, C.skills[id][2] ? 60 : 40, 0, 1e7)];
              r.cast(s);
              assert.ok(
                Math.abs(blows[0] - said.damage) <= 0.6,
                [T.skills[id][0], l, x, level, blows[0], said.damage].join(" "),
              );
              assert.ok(Math.abs(s.next - r.t - said.every) < 0.006);
              if (x !== 2)
                assert.ok(Math.abs(r.hits[0].radius / 10 - said.area) < 0.06);
              // A crowd all round: it aims at as many as the card says.
              if (said.targets) {
                r.hits = [];
                r.mobs = Array.from({ length: 60 }, (_, i) =>
                  mob(
                    0,
                    Math.cos(i * 2.4) * (30 + i * 3),
                    Math.sin(i * 2.4) * (30 + i * 3),
                    1e7,
                  ),
                );
                r.cast(s);
                assert.equal(
                  r.hits.length,
                  said.targets,
                  [T.skills[id][0], l, x].join(" "),
                );
              }
            }
  }));

test("an old save knows only what it proves, and finds survive a round trip", () => {
  const plain = saves.read(null);
  assert.deepEqual(plain.known, []);
  // One trade played at all: the state its first skill cannot do without.
  assert.deepEqual(
    saves.read(JSON.stringify({ v: 3, trade: [0, 40, 0] })).known,
    ["s3"],
  );
  assert.deepEqual(
    saves.read(
      JSON.stringify({ v: 2, records: { 0: { runs: 2 }, 2: { runs: 1 } } }),
    ).known,
    ["s1", "s2"],
  );
  const s = saves.read(
    JSON.stringify({ known: ["r2", "r2", "p5-3", "p5-1", "r9", "x", 4, "a8"] }),
  );
  assert.deepEqual(s.known, ["r2", "p5-3", "a8"]);
  assert.deepEqual(saves.read(JSON.stringify(s)), s);
});
test("a discovery is made once, by the thing itself", () => {
  const r = calm(8);
  r.mobs = [mob(0, 60, 0, 1e5), mob(0, 90, 0, 1e5)];
  r.ignite(r.mobs[0], 1);
  r.ignite(r.mobs[1], 1);
  assert.deepEqual(
    r.news.map((n) => n.key),
    ["s0"],
  );
  r.skills = [{ ...skill(3), r: [3] }];
  r.cast(r.skills[0]);
  assert.ok(r.known.has("n3") && r.known.has("p3-3") && !r.known.has("p3-4"));
  r.cast(r.skills[0]);
  const keys = r.news.map((n) => n.key);
  assert.equal(new Set(keys).size, keys.length);
});

test("standing still loses fast with every trade, a walker hardly notices", () => {
  for (const level of [0, 1, 2, 3, 4])
    for (const path of T.trades.keys()) {
      const died = [],
        early = [],
        walked = [];
      for (let i = 0; i < 4; i++)
        seeded(900 + level * 31 + path * 7 + i * 101, () => {
          const make = () => {
            const st = stage(level);
            tune(st);
            const worn = [0, 1, 2]
              .filter((k) => k < level)
              .map((slot) => ({
                ...gear.make(level, 1, 0, slot),
                plus: level > 2 ? 2 : 0,
              }));
            return new Run(path, 3 + path * 3, -1, st, gear.kit(worn, 0, path));
          };
          const r = make();
          let calm = 0;
          while (!r.cause && r.t < 90) {
            r.step(1 / 30, 0, 0);
            answer(r, 0);
            if (r.t < 11) calm = r.hp / r.full;
          }
          early.push(calm);
          died.push(r.t);
          const w = make();
          while (!w.cause && w.t < 60) {
            const { x, y } = dodge(w);
            w.step(1 / 30, x, y);
            answer(w, 0);
          }
          walked.push(w.hp / w.full);
        });
      const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length,
        tag =
          stage(level).key + " " + T.trades[path] + " " + died.map(Math.round);
      assert.ok(Math.max(...died) < 55, tag);
      // The first seconds are free, the rest is not.
      assert.ok(mean(early) > 0.72, tag + " calm " + mean(early));
      assert.ok(mean(died) > 15, tag);
      assert.ok(mean(walked) > 0.8, tag + " walked " + mean(walked));
    }
});
test("a trade is one complete entry in each place and every card has a name", async () => {
  const { trades, roman, skillsOf } = await import("./trades.ts"),
    { objects } = await import("./objects.ts"),
    { arcana } = await import("./text/arcana.ts"),
    { en } = await import("./text/en.ts"),
    { th } = await import("./text/th.ts");
  assert.equal(arcana.length, 22);
  assert.deepEqual([0, 4, 9, 16, 18, 21].map(roman), [
    "0",
    "IV",
    "IX",
    "XVI",
    "XVIII",
    "XXI",
  ]);
  assert.equal(new Set(trades.map((t) => t.arcana)).size, trades.length);
  assert.equal(objects.length, trades.length);
  // No skill belongs to two trades.
  const all = trades.flatMap((_, i) => skillsOf(i));
  assert.equal(new Set(all).size, all.length);
  for (const w of [en, th]) {
    for (const list of [w.trades, w.branches, w.relics, w.playstyle, w.range])
      assert.equal(list.length, trades.length);
    assert.equal(w.trade.sides.length, 2);
  }
  const files = readdirSync("public");
  for (const t of trades)
    for (const f of [t.art + ".png", `portrait-${t.art}-calm-face.png`])
      assert.ok(files.includes(f), f);
  // Saves made before a trade existed gain a place for it and lose nothing.
  const s = saves.read(JSON.stringify({ v: 3, trade: [40], last: 9 }));
  assert.equal(s.trade.length, trades.length);
  assert.deepEqual([s.trade[0], s.last], [40, 0]);
});

test("the bell ringer joins with the second district and is never promised", async () => {
  const { company, star } = await import("./stages.ts"),
    s = saves.read(null);
  saves.muster(s);
  assert.deepEqual(company.met, [0, 1, 2]);
  for (let i = 0; i < 15; i++) assert.ok(star(i).trade < 3);
  // Somebody never met cannot be the last one played.
  assert.equal(saves.read(JSON.stringify({ ...s, last: 3 })).last, 0);
  const st = stage(9);
  saves.settle(s, st, 1, {
    t: 260,
    won: true,
    purse: 1,
    power: 100,
    left: 40,
  });
  saves.muster(s);
  assert.ok(company.met.includes(3));
  assert.equal(star(8).trade, 3);
  assert.ok([6, 7].includes(star(8).own));
  assert.equal(saves.read(JSON.stringify({ ...s, last: 3 })).last, 3);
  company.met = [0, 1, 2];
});

test("packs run down a red lane that was shown first, for everybody alike", () =>
  seeded(23, () => {
    const c = C.flank,
      hunt = (level, part, stung = 0) => {
        const r = calm(level);
        r.mobs = [];
        Object.assign(r, {
          t: c.start + (C.duration - c.start) * part,
          nextFlank: 0,
          stung,
        });
        r.p = { x: 0, y: 0 };
        r.velocity = { x: 100, y: 0 };
        r.flankStep();
        return r;
      };
    assert.equal(hunt(4, 0.5).runs.length, 0);
    const first = hunt(7, 0.1);
    assert.equal(first.runs.length, 1);
    // Nobody is there before the warning is over, and the lane lies on the way.
    assert.equal(first.mobs.length, 0);
    const [lane] = first.runs;
    assert.ok(lane.at - first.t >= c.warning - 1e-9);
    assert.ok(
      Math.abs(lane.from.y) < 1 && lane.from.x > 200 && lane.to.x < -200,
    );
    // Time enough to notice it and step out before anybody arrives.
    const arrives = c.warning + (c.from - 20) / c.speed;
    assert.ok(arrives - 0.35 > (lane.wide / 2 + 12) / C.speed);
    // Two lanes later leave the other side free, then one comes across.
    const two = hunt(7, c.beside + 0.02);
    assert.equal(two.runs.length, 2);
    const ys = two.runs.map((v) => v.from.y).sort((a, b) => a - b);
    assert.ok(ys[1] - ys[0] > lane.wide && ys.some((y) => Math.abs(y) < 1));
    const late = hunt(7, c.across + 0.02);
    assert.equal(late.pending.length, 3);
    // A hit changes nothing about when they come.
    assert.equal(hunt(7, 0.1, 1e9).nextFlank, first.nextFlank);
    // They keep to their lane.
    first.t = lane.at;
    first.pending.forEach((h) => h.fn());
    const pack = first.mobs.filter((m) => m.runs);
    assert.ok(pack.length >= c.size[0]);
    for (const m of pack)
      assert.ok(
        Math.abs(m.y) + bulk(m) + C.playerRadius <= lane.wide / 2 + 14 &&
          m.march.vy ** 2 < 1e-9,
      );
  }));
test("nobody in the crowd outruns a walker, however late it is", () => {
  const r = calm(9);
  for (const t of [30, 120, 200, C.duration])
    for (const id of [0, 1, 2, 5, 6, 7, 9]) {
      r.t = t;
      const m = { ...mob(id, 90), pace: 1.8 };
      r.shrink(m, true);
      assert.ok(r.stride(m) <= Math.max(C.swarm.top, C.swarm.fastest) + 1e-9);
      assert.ok(r.stride(m) < C.speed * 0.85, id + " at " + t);
    }
});
test("small ones in sight throw at where the walker is going", () =>
  seeded(29, () => {
    const r = calm(7),
      foes = [60, 170, 180, 190, 400].map((x) => ({
        ...mob(0, x),
        small: true,
      }));
    r.t = C.duration * 0.9;
    r.mobs = foes;
    r.velocity = { x: 0, y: 140 };
    r.pools = [];
    r.volleyStep();
    assert.equal(r.pools.length, C.volley.most);
    // Only from a middle distance, and always with the usual warning.
    for (const q of r.pools) {
      assert.ok(q.from.x > C.volley.near && q.from.x < C.volley.far);
      assert.ok(q.at - r.t >= C.camp.throw.windup - 1e-9);
    }
    assert.ok(r.pools[0].y > 60);
    const n = r.pools.length;
    r.volleyStep();
    assert.equal(r.pools.length, n);
  }));
test("who stays untouched wins back more waiting, one hit ends it", () => {
  const r = calm(8),
    { most, clean } = C.brisk;
  r.t = 60;
  r.stung = 60;
  assert.equal(r.briskMost, most);
  r.t += clean.seconds / 2;
  assert.ok(Math.abs(r.briskMost - most - clean.more / 2) < 1e-9);
  r.t += 99;
  assert.ok(Math.abs(r.briskMost - most - clean.more) < 1e-9);
  r.wornGuard = () => false;
  r.hurt(0, mob(0, 5));
  assert.equal(r.clean, 0);
});
test("the street changes shift after a horde: some leave, others come", () =>
  seeded(31, () => {
    for (let level = 2; level < town; level++) {
      const st = stage(level);
      assert.equal(st.shifts.length, st.boss >= 0 ? 4 : 3, st.key);
      for (const [n, crew] of st.shifts.entries()) {
        assert.ok(crew.length > 0 && crew.length < 4);
        for (const id of crew) assert.ok(st.foes.some(([k]) => k === id));
        // Never the same leading kind twice in a row.
        if (n) assert.notEqual(crew[0], st.shifts[n - 1][0], st.key);
        assert.ok(T.shifts[crew[0]]);
      }
    }
    const r = calm(6),
      [old, now] = r.stage.shifts;
    assert.deepEqual(r.crew, old);
    for (let i = 0; i < 40; i++) assert.ok(old.includes(r.newcomer()));
    const goes = old.find((id) => !now.includes(id));
    r.mobs = [
      { ...mob(goes, 200), small: true, side: 0, eager: 0 },
      { ...mob(now[0], 0, 210), small: true, side: 0, eager: 0 },
      { ...mob(goes, -220), elite: true },
    ];
    r.changeShift();
    assert.deepEqual(
      r.mobs.map((m) => !!m.leaving),
      [true, false, false],
    );
    for (let i = 0; i < 60; i++) assert.ok(now.includes(r.newcomer()));
    const [off] = r.mobs,
      far = dist(off, r.p);
    r.skills = [];
    wait(r, 1);
    assert.ok(dist(off, r.p) > far + 60);
    wait(r, 5);
    assert.ok(!r.mobs.includes(off));
  }));
test("small ones of each kind have a way of walking of their own", () =>
  seeded(37, () => {
    const path = (id) => {
      const r = calm(12);
      r.skills = [];
      r.readyAt = r.immune = 1e9;
      const m = {
        ...mob(id, 300),
        small: true,
        side: 0.5,
        eager: 0.2,
        pace: 1,
      };
      r.mobs = [m];
      const steps = [];
      for (let i = 0; i < 40; i++) {
        const { x, y } = m;
        wait(r, 0.1);
        steps.push([m.x - x, m.y - y]);
      }
      const pace = steps.map(([x, y]) => Math.hypot(x, y)),
        turn = steps.map(([x, y]) => Math.atan2(y, -x));
      return {
        // How unevenly it walks, and how far off the straight way.
        beat: Math.max(...pace) / Math.max(0.1, Math.min(...pace)),
        off: Math.max(...turn.map(Math.abs)),
      };
    };
    assert.ok(path(0).beat < 1.6);
    assert.ok(path(1).beat > 2.5 && path(7).beat > 4);
    assert.ok(path(5).off > 0.4 && path(9).off > 0.4);
  }));
test("a leader marks the ground its own way, in time to leave it", () =>
  seeded(29, () => {
    const seen = new Set();
    for (const id of [0, 2, 5, 6, 7, 9, 10]) {
      const r = calm(10);
      r.t = 90;
      r.nextFlank = 1e9;
      const m = { ...mob(id, 210), elite: true, lead: true, rest: 0 };
      r.mobs = [m];
      r.leadStep(m, 210);
      assert.ok(r.pools.length > 0, T.enemies[id]);
      const { windup, radius } = C.camp.throw;
      for (const q of r.pools) assert.ok(q.at - r.t >= windup - 1e-9);
      seen.add(
        r.pools
          .map((q) => [Math.round(q.x), Math.round(q.y)].join())
          .join(" ") +
          // What else it brings.
          r.pending.length +
          r.mobs.length +
          r.runs.length,
      );
      // A step to some side is free of every mark.
      const free = Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12,
          far = C.speed * (windup - 0.35);
        return [0, 0.35, 0.7, 1].some((k) => {
          const p = { x: Math.cos(a) * far * k, y: Math.sin(a) * far * k };
          return r.pools.every((q) => dist(q, p) > radius + 12);
        });
      });
      assert.ok(free.some(Boolean), T.enemies[id]);
      // Then it waits.
      const n = r.pools.length;
      r.leadStep(m, 210);
      assert.equal(r.pools.length, n);
    }
    assert.equal(seen.size, 7);
    // They come in the quiet between hordes.
    const st = stage(7);
    tune(st);
    for (const at of C.elites.at)
      for (const h of C.horde.at)
        assert.ok(at < h - 5 || at > h + C.horde.seconds + C.horde.breath - 1);
  }));
test("a wet sheet slows and hardly hurts", () => {
  const r = calm(8);
  r.skills = [];
  r.mobs = [{ ...mob(9, 5), small: true, side: 0, eager: 0 }];
  const hp = r.hp;
  wait(r, 0.1);
  assert.ok(r.has(r.wet) && hp - r.hp < 8);
  r.mobs = [];
  const pace = () => {
    const x = r.p.x;
    r.step(0.1, 1, 0);
    return r.p.x - x;
  };
  const slow = pace();
  r.wet = 0;
  assert.ok(slow < pace() * 0.85);
});
test("some join only once their stage was cleared in thicker fog", async () => {
  const { company } = await import("./stages.ts"),
    { trades } = await import("./trades.ts"),
    s = saves.read(null);
  for (const [path, t] of trades.entries()) {
    if (!t.fog) continue;
    const win = (fog) =>
      (s.stages[stage(t.after, fog).key] = {
        tries: 1,
        wins: 1,
        time: 200,
        left: 50,
      });
    win(1);
    win(2);
    saves.muster(s);
    assert.ok(!company.met.includes(path));
    win(t.fog);
    saves.muster(s);
    assert.ok(company.met.includes(path));
    // A save that already did it has them at once, and may have them last.
    const again = saves.read(JSON.stringify({ ...s, last: path }));
    assert.equal(again.last, path);
    assert.ok(saves.met(again, path));
    delete s.stages[stage(t.after, t.fog).key];
    assert.equal(saves.read(JSON.stringify({ ...s, last: path })).last, 0);
  }
  company.met = [0, 1, 2];
});
test("the gear screens show the numbers the fight uses", () =>
  seeded(77, () => {
    let traits = 0,
      foreign = 0;
    for (let n = 0; n < 400; n++) {
      // A walker with random pieces, some slots empty, some made for a trade.
      const s = saves.read(null),
        random = (slot) => {
          const own = gear.owns.findIndex(
            (o, i) => o.slot === slot && i % 5 === n % 5,
          );
          return {
            ...gear.make(n % 40, 1, n % 4, slot),
            plus: n % 8,
            own: n % 3 ? -1 : own,
            card: n % 7 ? -1 : n % 9,
          };
        };
      s.last = n % 8;
      s.trade[s.last] = (n * 13) % 900;
      for (const slot of [0, 1, 2])
        if ((n + slot) % 4) {
          const i = random(slot);
          saves.stow(s, i);
          saves.wear(s, i.id);
        }
      const slot = n % 3,
        fresh = { ...random(slot), plus: (n * 3) % 8 },
        r = calm(8, saves.kit(s));
      saves.stow(s, fresh);
      const k = saves.kit(s),
        after = gear.swapped(k, fresh),
        facts = gear.compare(k, fresh),
        shown = [0, 1, 2].map((x) => [gear.total(k, x), gear.total(after, x)]),
        // What one plain blow, one blow of the object and full health really are.
        real = () => {
          const hit = (by) => {
            const m = mob(0, 40, 0, 1e9);
            r.mobs = [m];
            r.deal(m, 1000, by);
            return 1e9 - m.hp;
          };
          return [hit({ id: 0, damage: 0 }) / 10, r.full, hit("react") / 10];
        },
        force = r.might / r.kit.damage;
      // Take the trade's own strength out: it is the same with any piece on.
      const fair = (v) => [v[0] / force, v[1], v[2] / force],
        same = (v, x, i) =>
          assert.ok(
            Math.abs(v[x] - shown[x][i]) <= 0.5 + 1e-6,
            `${v} ${shown}`,
          );
      const before = fair(real());
      for (const x of [0, 1, 2]) same(before, x, 0);
      // Put it on the way the button does, in the middle of a run.
      const was = r.kit;
      saves.wear(s, fresh.id);
      r.wear(saves.kit(s));
      const now = fair(real());
      for (const x of [0, 1, 2]) same(now, x, 1);
      assert.deepEqual(r.kit.lines, after.lines);
      // Every line that moved has its row, with the values of both kits.
      for (const i of gear.kinds.keys()) {
        const f = facts.find((v) => v.what === "line" && v.k === i);
        if (was.lines[i] !== r.kit.lines[i]) assert.ok(f);
        if (!f) continue;
        traits++;
        assert.deepEqual([f.now, f.next], [was.lines[i], r.kit.lines[i]]);
        const better = gear.every(i) && f.now && f.next ? -1 : 1;
        assert.equal(f.up, better * Math.sign(f.next - f.now) || 0);
      }
      for (const [what, list] of [
        ["own", "owns"],
        ["card", "cards"],
      ])
        for (const i of new Set([...was[list], ...r.kit[list]])) {
          const f = facts.find((v) => v.what === what && v.k === i);
          if (was[list].includes(i) !== r.kit[list].includes(i)) assert.ok(f);
          if (f) assert.equal(!!f.next, r.kit[list].includes(i));
        }
      if (was.marks[slot] !== r.kit.marks[slot])
        assert.deepEqual(
          facts
            .filter((v) => v.what === "mark")
            .map((v) => [v.k, v.now, v.next]),
          [[slot, was.marks[slot], r.kit.marks[slot]]],
        );
      // Made for somebody else: it says so and works nowhere.
      if (fresh.own >= 0 && gear.owns[fresh.own].trade !== s.last) {
        foreign++;
        const f = facts.find((v) => v.what === "own" && v.k === fresh.own);
        assert.deepEqual([f.next, f.up <= 0], [0, true]);
        assert.ok(!r.own(fresh.own));
      }
    }
    assert.ok(traits > 200 && foreign > 20);
  }));
test("only a piece with nothing better goes to scrap", () => {
  const old = item({
      rarity: 2,
      plus: 1,
      lines: [
        { k: 0, v: 1 },
        { k: 8, v: 0 },
      ],
    }),
    low = (more = {}) => item({ rarity: 1, lines: [{ k: 0, v: 1 }], ...more });
  assert.ok(gear.spare(old, low()));
  assert.ok(!gear.spare(undefined, low()));
  assert.ok(!gear.spare(old, old));
  for (const more of [
    { rarity: 3 },
    { lines: [{ k: 0, v: 2 }] },
    { lines: [{ k: 1, v: 0 }] },
    { own: 2 },
    { plus: 4, lv: 0, rarity: 0 },
  ])
    assert.ok(!gear.spare(old, low(more)), JSON.stringify(more));
});
test("of two worn pieces with one trait the screen names the one that counts", () => {
  const two = (a, b, k = 0) =>
    gear.kit([
      item({ slot: 0, lines: [{ k, v: a }] }),
      undefined,
      item({ slot: 2, lines: [{ k, v: b }] }),
    ]);
  assert.deepEqual(
    [two(1, 2), two(2, 1), two(1, 1)].map((k) => gear.giver(k, 0)),
    [2, 0, 0],
  );
  // Fewer casts between free ones is more, on whichever piece it is.
  const k = gear.kit([
    undefined,
    item({ slot: 1, lines: [{ k: 3, v: 2 }] }),
    item({ slot: 2, lines: [{ k: 3, v: 0 }] }),
  ]);
  assert.deepEqual([gear.giver(k, 3), k.lines[3]], [1, 14]);
  assert.equal(gear.giver(k, 5), -1);
});
test("a forge row promises what the strike gives", () =>
  seeded(5, () => {
    for (let n = 0; n < 60; n++) {
      const slot = n % 3,
        s = saves.read(null),
        i = { ...gear.make(n, 1, n % 4, slot), plus: n % 7, fails: 9 };
      s.coins = s.scrap = 1e4;
      saves.stow(s, i);
      saves.wear(s, i.id);
      const next = gear.forged(saves.kit(s), slot);
      while (gear.forge(s, i) === "miss");
      assert.deepEqual({ ...saves.kit(s), worn: 0 }, { ...next, worn: 0 });
      assert.equal(
        new Run(0, 3, -1, stage(3), saves.kit(s)).full,
        C.hp * next.hp,
      );
    }
  }));
test("a tempting piece stays new until it is opened, worn or gone", () => {
  const s = saves.read(null);
  for (const more of [{}, { slot: 1 }, { slot: 2 }, {}])
    saves.stow(s, item({ slot: 0, ...more }));
  saves.wear(s, 1);
  s.unseen = [2, 3, 4];
  assert.deepEqual(saves.read(JSON.stringify(s)).unseen, [2, 3, 4]);
  saves.see(s, 2);
  saves.wear(s, 3);
  saves.scrap(s, 4);
  assert.deepEqual(s.unseen, []);
  s.unseen = [1, 99, 2, 2];
  assert.deepEqual(saves.read(JSON.stringify(s)).unseen, [2]);
  assert.deepEqual(saves.read("{}").unseen, []);
  // More of the main number, or a new trait: either is enough.
  const old = item({ rarity: 2, lines: [{ k: 0, v: 1 }] }),
    k = gear.kit([old]);
  assert.ok(gear.tempts(k, item({ rarity: 3, lines: [] })));
  assert.ok(gear.tempts(k, item({ rarity: 0, lines: [{ k: 1, v: 0 }] })));
  assert.ok(!gear.tempts(k, item({ rarity: 0, lines: [{ k: 0, v: 1 }] })));
});
