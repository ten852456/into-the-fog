// node career.mjs [careers per player, default 24] [endless floors, default 5]
// Plays whole saves from an empty one: every stage in order, gear worn as it is
// found, coins and scrap spent between stages the way a sensible player would.
// SET='{"health":[...]}' tries other numbers for stages.ts without editing.
import {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} from "node:worker_threads";
import { Run } from "./rules.ts";
import { C } from "./config.ts";
import { T, nameOf } from "./words.ts";
import * as gear from "./gear.ts";
import * as saves from "./save.ts";
import {
  stage,
  tune,
  scale,
  town,
  keyOf,
  ranks,
  star,
  taskOf,
} from "./stages.ts";
import { dodge, answer } from "./pilot.mjs";
import { firstSkill, trades } from "./trades.ts";
Object.assign(scale, JSON.parse(process.env.SET || "{}"));
// TUNE='{"swarm":{"force":[1,1.2,1]}}' does the same for config.ts.
for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || "{}")))
  C[k] = Array.isArray(v) || typeof v !== "object" ? v : { ...C[k], ...v };
const careers = Number(process.argv[2] || 24),
  floors = Number(process.argv[3] || 5),
  most = 12;
// How late each notices a warning, how often they plan, and how often they
// keep walking wrongly. "average" is the driver that wins 77% of the free mode.
const players = {
  weak: {
    reaction: 0.6,
    plan: 0.4,
    slip: 0.35,
    sight: 130,
    room: 30,
    careless: 0.6,
  },
  average: { reaction: 0.35, plan: 0.24, slip: 0.12, careless: 0.15 },
  strong: {
    reaction: 0.2,
    plan: 0.14,
    slip: 0.02,
    sight: 280,
    room: 60,
    careless: 0,
  },
  // Sees a warning at once and walks where nobody is. Stands for a person who
  // has played a few evenings.
  skilled: {
    reaction: 0.12,
    plan: 0.08,
    slip: 0,
    sight: 340,
    room: 74,
    careless: 0,
  },
};
const best = (s, i) => gear.change(saves.kit(s), i);
// Wear what is better, scrap the rest, sharpen the cheapest piece, fill sockets.
function tidy(s, log) {
  for (const i of [...s.items])
    if (!s.worn.includes(i.id) && best(s, i) > 0) saves.wear(s, i.id);
  for (const i of [...s.items])
    if (!s.worn.includes(i.id)) saves.scrap(s, i.id);
  const open = saves.reached(s);
  if (open > 2)
    for (;;) {
      const next = saves
        .wornBy(s)
        .filter((i) => i && i.plus < 7)
        .sort((a, b) => a.plus - b.plus || a.slot - b.slot)[0];
      if (!next) break;
      const [c, b] = gear.price(next);
      if (gear.forge(s, next) === "short") break;
      log.forged += c;
      log.bits += b;
      log.blows++;
      if (next.plus >= 4) log.four ??= log.minutes;
      if (next.plus >= 7) log.seven ??= log.minutes;
    }
  if (open > 7)
    while (s.coins > 260 && s.scrap > 30) {
      // Aim every line at the largest size, keeping its kind.
      const i = saves.wornBy(s).find((i) => i?.lines.some((l) => l.v < 2));
      if (!i) break;
      const at = i.lines.findIndex((l) => l.v < 2),
        before = s.coins,
        l = gear.reroll(s, i, at, true);
      if (!l) break;
      log.rolls++;
      log.rolled += before - s.coins;
      if (l.v > i.lines[at].v) i.lines[at] = l;
    }
  // Whatever is left over becomes new pieces for the weakest slot.
  while (open > 7 && s.coins > 400 && s.scrap > 200) {
    const bare = (slot) => {
        const i = saves.wornBy(s)[slot];
        return i ? gear.share(i, 0) : 0;
      },
      slot = [0, 1, 2].sort((a, b) => bare(a) - bare(b))[0],
      before = s.coins,
      i = gear.build(s, slot, saves.depth(s));
    if (!i) break;
    log.built++;
    log.building += before - s.coins;
    saves.stow(s, i);
    // Bare strength decides here, because the forge can follow.
    const old = saves.wornBy(s)[slot];
    if (gear.share(i, 0) > bare(slot) * 1.03) {
      saves.wear(s, i.id);
      if (old) saves.scrap(s, old.id);
      while (i.plus < 7) {
        const [c] = gear.price(i);
        if (gear.forge(s, i) === "short") break;
        log.forged += c;
      }
    } else saves.scrap(s, i.id);
  }
  for (let k = 0; k < 3; k++) log.sets += saves.claimSet(s, k);
  for (const card of s.memories) {
    const free = saves.wornBy(s).find((i) => i && i.card < 0);
    if (free && !s.items.some((i) => i.card === card))
      saves.insert(s, free.id, card);
  }
}
function once(s, st, path, how, log) {
  tune(st);
  const start = firstSkill(path),
    r = new Run(path, start, -1, st, saves.kit(s, path));
  r.pity = [...s.pity];
  r.reach = saves.reached(s);
  const power = gear.power(saves.kit(s, path));
  let seen = 0,
    at,
    dealt = 0;
  const drive = () => {
    while (!r.cause && !r.done) {
      const { x, y } = dodge(r, how);
      r.step(1 / 30, x, y);
      if (r.engine && at === undefined) [at, dealt] = [r.t, r.total];
      for (; seen < r.found.length; seen++) saves.stow(s, r.found[seen]);
      answer(
        r,
        log.branch,
        (i) => {
          if (!saves.piece(s, i.id) || best(s, i) <= 0) return;
          saves.wear(s, i.id);
          r.wear(saves.kit(s, path));
        },
        how.careless,
      );
    }
  };
  drive();
  r.lootStep(0, true);
  for (; seen < r.found.length; seen++) saves.stow(s, r.found[seen]);
  s.pity = [...r.pity];
  log.minutes += r.t / 60;
  for (const c of r.memos) {
    const bits = saves.remember(s, c);
    if (!bits) log.card ??= log.minutes;
    else log.repeats++;
  }
  const won = r.won && !r.cause,
    left = Math.max(0, (100 * r.hp) / r.full),
    sum = { t: r.t, won, purse: r.purse, power, left },
    pots = [0, 1, 2, 3].map((n) => saves.pot(s, st, sum, n)),
    got = saves.settle(s, st, path, {
      t: r.t,
      won,
      purse: r.purse,
      power,
      left,
    });
  if (got.first) saves.stow(s, gear.make(st.lv, st.luck, st.boss >= 0 ? 2 : 1));
  log.earned += got.coins;
  const tasks = won ? saves.fulfil(s, st, (t) => r.fulfilled(t)) : [];
  // STREET=2: after a clear, walk on for up to two extra streets.
  const streets = [],
    // Health at each choice, to find when going home is the better answer.
    starts = [],
    clear = { t: r.t, kills: r.kills };
  let pot = { coins: 0, scrap: 0 };
  while (won && r.street < Number(process.env.STREET || 0) && r.canGoOn) {
    starts.push(r.hp / r.full);
    r.goOn();
    drive();
    streets.push(!r.cause);
    if (r.cause) {
      pot = { coins: 0, scrap: 0 };
      break;
    }
    pot = pots[r.street];
  }
  if (streets.length) {
    r.lootStep(0, true);
    for (; seen < r.found.length; seen++) saves.stow(s, r.found[seen]);
    s.coins += pot.coins;
    s.scrap += pot.scrap;
    log.minutes += (r.t - clear.t) / 60;
    r.cause = "";
  }
  if (r.found.some((i) => gear.owns[i.own]?.trade === path))
    log.own ??= log.minutes;
  return {
    key: st.key,
    won,
    left,
    power,
    t: clear.t,
    cause: r.cause && r.source + " " + r.attack,
    boss: r.mobs.find((m) => m.id === st.boss)?.hp,
    lasting: r.lasting / r.total,
    kills: r.kills,
    level: r.level,
    asked: r.asked ?? {},
    finds: r.found.length,
    tasks: tasks.length,
    streets,
    starts,
    // The bound engine: which, when, and its share of all damage since.
    engine: r.engine?.k ?? -1,
    bound: at,
    share:
      r.engine && r.total > dealt
        ? r.engine.skill.damage / (r.total - dealt)
        : 0,
    part: r.engine ? r.engine.skill.damage / r.total : 0,
    end: r.hp / r.full,
    // Cinders: which, when, and how long its flaw lasted.
    cinders: r.cinders.map((c) => [c.k, c.at, c.gone ? c.gone - c.at : 0]),
    object: r.relicDamage / r.total,
    pots,
    glow: r.glowEnd > 0,
    closed: r.closing?.step ?? -1,
    mist: r.cause && r.source === -4,
    path,
    level_: st.level,
    rank: st.rank,
    wears: [
      ...r.kit.owns.map((i) => T.owns[i].name),
      ...r.kit.cards.map((i) => T.memories[i].name),
      ...r.kit.lines.flatMap((v, i) => (v ? [T.traits[i].name] : [])),
    ],
    memos: r.memos.length,
    awake: r.wakeGain,
    coins: got.coins,
    scrap: got.scrap,
    extra: Object.entries(r.extra)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, v]) => [nameOf(k), v / r.total]),
  };
}
function career(name, seed) {
  let n = (seed * 7919 + name.length * 977) % 2147483647;
  Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const s = saves.read(null),
    path = seed % trades.length,
    log = {
      name,
      path,
      branch: Math.floor(seed / trades.length) % 2,
      minutes: 0,
      earned: 0,
      forged: 0,
      bits: 0,
      blows: 0,
      rolls: 0,
      rolled: 0,
      built: 0,
      building: 0,
      sets: 0,
      stock: [],
      repeats: 0,
      runs: [],
      tries: {},
    };
  s.last = path;
  // Somebody not met yet is played by one of the first three until they join.
  const who = () => (s.last = saves.met(s, path) ? path : path % 3);
  // TO=6 stops after that many stages, for a close look at the early ones.
  for (
    let level = 0;
    level < Math.min(town + floors, Number(process.env.TO || 1e9));
    level++
  ) {
    const st = stage(level);
    for (let i = 1; ; i++) {
      const run = once(s, st, who(), players[name], log);
      log.runs.push(run);
      tidy(s, log);
      if (run.won || i >= most) {
        log.tries[st.key] = run.won ? i : 99;
        log.stock.push([s.coins, s.scrap]);
        break;
      }
    }
    if (log.tries[st.key] === 99) break;
  }
  // CLIMB=1: then every stage at rank 2, every stage at rank 3 and so on.
  if (process.env.CLIMB && !Object.values(log.tries).includes(99))
    for (let n = 2; n <= ranks.length; n++)
      for (let level = 0; level < town; level++) {
        const st = stage(level, n);
        if (saves.rankOpen(s, level) < n) continue;
        for (let i = 1; ; i++) {
          const run = once(s, st, who(), players[name], log);
          log.runs.push(run);
          tidy(s, log);
          if (run.won || i >= 8) {
            log.tries[st.key] = run.won ? i : 99;
            break;
          }
        }
      }
  // HARD=3: one try at every stage at that rank, once the town is cleared.
  if (process.env.HARD)
    for (let level = 0; level < town; level++) {
      const run = once(
        s,
        stage(level, Number(process.env.HARD)),
        path,
        players[name],
        log,
      );
      log.runs.push(run);
      log.tries[run.key] = run.won ? 1 : 2;
    }
  log.end = {
    lines: saves.wornBy(s).flatMap((i) => i?.lines ?? []),
    coins: s.coins,
    scrap: s.scrap,
    bag: s.items.length,
    cards: s.memories.length,
    plus: saves.wornBy(s).map((i) => i?.plus ?? 0),
    trade: gear.tradeLevel(s.trade[path]).level,
  };
  return log;
}
// HIGH=2: every trade and side with the same gear, that many tries at each stage
// of districts 2 and 3 at fog levels 2 to 5. LOW=2 does the same at fog level 1.
function high(name, path, branch, tries) {
  const runs = [];
  for (const rank of process.env.LOW ? [1] : [2, 3, 4, 5])
    for (let level = 5; level < town; level++)
      for (let t = 0; t < tries; t++) {
        let n = (level * 7919 + rank * 131 + t * 977 + 5) % 2147483647;
        Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
        const s = saves.read(null),
          st = stage(level, rank),
          // As much power as players bring to each fog level.
          lv = st.lv + (rank > 1 ? 8 : 0);
        for (let i = 0; i < town; i++)
          s.stages[keyOf(i)] = { tries: 1, wins: 1, time: 180, left: 50 };
        s.trade = trades.map(() => (rank > 1 ? 1e6 : 900));
        for (let slot = 0; slot < 3; slot++) {
          const i = gear.make(lv, 1, 2, slot);
          Object.assign(i, {
            // REAL=1: what players really wear by then, lines and all.
            rarity: rank > 1 ? 3 : process.env.REAL ? 2 : 1,
            plus: rank > 1 || process.env.REAL ? 7 : 5,
            // Otherwise no line helps one trade more than another.
            lines: process.env.REAL ? i.lines : [],
          });
          saves.stow(s, i);
          saves.wear(s, i.id);
        }
        const log = { branch, minutes: 0, earned: 0, repeats: 0 },
          r = once(s, st, path, players[name], log);
        runs.push([
          path,
          branch,
          rank,
          level,
          Number(r.won),
          r.power,
          r.cause,
          name,
        ]);
      }
  return runs;
}
const jobs =
  process.env.HIGH || process.env.LOW
    ? ["weak", "average", "strong"].flatMap((name) =>
        // ONLY=3 looks at one trade alone, with more tries in the same time.
        trades.flatMap((_, path) =>
          process.env.ONLY && +process.env.ONLY !== path
            ? []
            : [0, 1].map((branch) => [
                name,
                path,
                branch,
                Number(process.env.HIGH || process.env.LOW),
              ]),
        ),
      )
    : (process.env.WHO?.split(",") ?? Object.keys(players)).flatMap((name) =>
        Array.from({ length: careers }, (_, i) => [name, i + 1]),
      );
if (!isMainThread) {
  parentPort.postMessage(
    jobs
      .filter((_, i) => i % workerData.of === workerData.part)
      .map((j) =>
        process.env.HIGH || process.env.LOW ? high(...j) : career(...j),
      ),
  );
} else {
  const of = Math.min(jobs.length, Number(process.env.THREADS || 9));
  const all = (
    await Promise.all(
      Array.from(
        { length: of },
        (_, part) =>
          new Promise((done, fail) =>
            new Worker(new URL(import.meta.url), {
              argv: process.argv.slice(2),
              workerData: { part, of },
            })
              .on("message", done)
              .on("error", fail),
          ),
      ),
    )
  ).flat();
  if (process.env.HIGH || process.env.LOW) {
    const won = (v) =>
      v.length
        ? Math.round((100 * v.reduce((n, r) => n + r[4], 0)) / v.length) + "%"
        : "-";
    console.log(
      "| trade | all | fog 1 | 2 | 3 | 4 | 5 | district 2 | district 3 | power |",
    );
    console.log("|---|---|---|---|---|---|---|---|---|");
    trades.forEach((_, p) =>
      [undefined, 0, 1].forEach((b) => {
        const v = all.flat().filter((r) => r[0] === p && (b ?? r[1]) === r[1]);
        console.log(
          `| ${T.trades[p]} ${b === undefined ? "" : T.trade.sides[b]} | ${won(v)} | ${[1, 2, 3, 4, 5].map((k) => won(v.filter((r) => r[2] === k))).join(" | ")} | ${won(v.filter((r) => r[3] < 10))} | ${won(v.filter((r) => r[3] > 9))} | ${Math.round(v.reduce((n, r) => n + r[5], 0) / v.length)} |`,
        );
      }),
    );
    for (const who of ["weak", "average", "strong"])
      console.log(
        `| ${who} | ${Array.from({ length: 10 }, (_, i) => `${stage(i + 5).key} ${won(all.flat().filter((r) => r[7] === who && r[3] === i + 5))}`).join(" | ")} | all ${won(all.flat().filter((r) => r[7] === who))} of ${all.flat().filter((r) => r[7] === who).length} |`,
      );
    process.exit();
  }
  process.env.TUNER
    ? console.log(
        JSON.stringify(
          all.flatMap((l) =>
            l.runs.map((r) => [
              l.name,
              r.level_,
              r.rank,
              Number(r.won),
              r.left,
              r.kills,
              r.path,
              r.cause,
            ]),
          ),
        ),
      )
    : report(all);
}
function report(all) {
  const mean = (a) =>
      a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN,
    pct = (v) => (Number.isNaN(v) ? "-" : Math.round(v * 100) + "%"),
    f = (v, d = 1) => (v === undefined || Number.isNaN(v) ? "-" : v.toFixed(d)),
    names = Object.keys(players);
  const keys = Array.from({ length: town + floors }, (_, i) => stage(i).key);
  console.log(
    "| stage | " +
      names.map((n) => n + " win/tries/worst").join(" | ") +
      " | power need | power weak/avg/strong | lasting | kills | level | gear | min | cards | all screens |",
  );
  console.log("|---|" + "---|".repeat(names.length + 9));
  for (const [i, key] of keys.entries()) {
    const cells = names.map((n) => {
      const c = all.filter((l) => l.name === n && key in l.tries),
        runs = c.flatMap((l) => l.runs.filter((r) => r.key === key)),
        t = c.map((l) => l.tries[key]);
      return runs.length
        ? `${pct(mean(runs.map((r) => Number(r.won))))} / ${f(mean(t.map((v) => Math.min(v, most))))} / ${Math.max(...t)}`
        : "-";
    });
    const runs = all.flatMap((l) => l.runs.filter((r) => r.key === key)),
      by = (n) =>
        f(
          mean(
            all
              .filter((l) => l.name === n)
              .flatMap((l) =>
                l.runs
                  .filter((r) => r.key === key)
                  .slice(0, 1)
                  .map((r) => r.power),
              ),
          ),
          0,
        );
    console.log(
      `| ${key} | ${cells.join(" | ")} | ${stage(i).power} | ${names.map(by).join("/")} | ${pct(mean(runs.map((r) => r.lasting)))} | ${f(mean(runs.map((r) => r.kills)), 0)} | ${f(mean(runs.map((r) => r.level)), 0)} | ${f(mean(runs.map((r) => r.finds)))} | ${f(mean(runs.map((r) => r.t / 60)))} | ${f(mean(runs.map((r) => r.asked.level ?? 0)))} | ${f(mean(runs.map((r) => Object.values(r.asked).reduce((a, b) => a + b, 0))))} |`,
    );
  }
  console.log(
    "\n| player | minutes to clear 3-5 | first +4 | first +7 | first card | coins in | forged | rolls | coins left | scrap left | cards | repeats | plus | trade | bag | stuck |",
  );
  console.log("|---|" + "---|".repeat(15));
  for (const n of names) {
    const c = all.filter((l) => l.name === n),
      to = (k) =>
        f(mean(c.map((l) => l[k]).filter((v) => v !== undefined)), 0) +
        ` (${pct(mean(c.map((l) => Number(l[k] !== undefined))))})`,
      e = (k) => f(mean(c.map((l) => l.end[k])), 0);
    const until = (l) => {
      const at = l.runs.findIndex((r) => r.key === "3-5" && r.won);
      return at < 0
        ? undefined
        : l.runs.slice(0, at + 1).reduce((m, r) => m + r.t / 60, 0);
    };
    console.log(
      `| ${n} | ${f(mean(c.map(until).filter(Boolean)), 0)} | ${to("four")} | ${to("seven")} | ${to("card")} | ${f(mean(c.map((l) => l.earned)), 0)} | ${f(mean(c.map((l) => l.forged)), 0)} | ${f(mean(c.map((l) => l.rolls)))} | ${e("coins")} | ${e("scrap")} | ${e("cards")} | ${f(mean(c.map((l) => l.repeats)))} | ${f(mean(c.flatMap((l) => l.end.plus)))} | ${e("trade")} | ${e("bag")} | ${c.filter((l) => Object.values(l.tries).includes(99)).length}/${c.length} |`,
    );
  }
  if (process.env.STREET) {
    console.log(
      "\n| walking on | " +
        names.join(" | ") +
        " | all |\n|---|" +
        "---|".repeat(names.length + 1),
    );
    for (const k of [0, 1, 2]) {
      const rate = (rows) => {
        const v = rows
          .filter((r) => r.streets.length > k)
          .map((r) => Number(r.streets[k]));
        return v.length ? `${pct(mean(v))} (${v.length})` : "-";
      };
      console.log(
        `| street ${k + 1} | ${names.map((n) => rate(all.filter((l) => l.name === n).flatMap((l) => l.runs))).join(" | ")} | ${rate(all.flatMap((l) => l.runs))} |`,
      );
    }
    for (const n of [...names, "all"]) {
      const runs = all
          .filter((l) => n === "all" || l.name === n)
          .flatMap((l) => l.runs)
          .filter((r) => r.streets.length),
        p = [0, 1, 2].map((k) =>
          mean(
            runs
              .filter((r) => r.streets.length > k)
              .map((r) => Number(r.streets[k])),
          ),
        ),
        // Against playing the same stage once more, not against a first clear.
        pay = mean(runs.map((r) => r.pots[1].coins)) / C.more.pots[0] + 40,
        long = mean(runs.map((r) => r.t / 60)),
        v = [0];
      let live = 1,
        spent = long;
      const line = [`home ${f(pay / long)}`];
      for (const k of [0, 1, 2]) {
        spent += live * 0.72;
        live *= p[k];
        v.push(live * mean(runs.map((r) => r.pots[k + 1].coins)));
        line.push(`up to ${k + 1}: ${f((pay + v[k + 1]) / spent)}`);
      }
      console.log("coins a minute,", n, line.join(", "));
    }
  }
  {
    const held = all.flatMap((l) => l.runs).filter((r) => r.level_ > 5);
    console.log(
      `\nruns from 2-2 on by cinders held: ${[0, 1, 2]
        .map((n) => {
          const v = held.filter((r) => r.cinders.length === n);
          return `${n}: ${v.length}, won ${pct(mean(v.map((r) => Number(r.won))))}`;
        })
        .join("; ")}`,
    );
    console.log(
      "| cinder | taken | won | flaw gone in | after (s) | object's share | by trade |\n|---|---|---|---|---|---|---|",
    );
    T.cinders.forEach(({ name }, k) => {
      // Two in hand, so that dying early does not count against the first.
      const v = held.filter(
          (r) => r.cinders.length === 2 && r.cinders.some((c) => c[0] === k),
        ),
        c = v.flatMap((r) => r.cinders.filter((c) => c[0] === k)),
        gone = c.filter((c) => c[2]);
      console.log(
        `| ${name} | ${v.length} | ${pct(mean(v.map((r) => Number(r.won))))} | ${pct(gone.length / c.length)} | ${f(mean(gone.map((c) => c[2])), 0)} | ${pct(mean(v.map((r) => r.object)))} | ${[0, 1, 2].map((p) => pct(mean(v.filter((r) => r.path === p).map((r) => Number(r.won))))).join("/")} |`,
      );
    });
    console.log(
      "flaw lasts by trade (s): " +
        [0, 1, 2]
          .map((p) => {
            const c = held
              .filter((r) => r.path === p)
              .flatMap((r) => r.cinders);
            return `${T.trades[p]} ${f(mean(c.filter((c) => c[2]).map((c) => c[2])), 0)}, gone in ${pct(c.filter((c) => c[2]).length / c.length)}`;
          })
          .join("; "),
    );
  }
  console.log(
    "\n| engine | runs | bound at (s) | share since | most | share of the run | wins |\n|---|---|---|---|---|---|---|",
  );
  for (const [k, e] of T.engines.entries()) {
    const v = all.flatMap((l) =>
        l.runs.filter((r) => r.engine === k && r.t - r.bound > 15),
      ),
      s = v.map((r) => r.share).sort((a, b) => a - b);
    console.log(
      `| ${e[0]} | ${v.length} | ${f(mean(v.map((r) => r.bound)), 0)} | ${pct(mean(s))} | ${pct(s[Math.floor(s.length * 0.95)] ?? NaN)} (95th) | ${pct(mean(v.map((r) => r.part)))} | ${pct(mean(v.map((r) => Number(r.won))))} |`,
    );
  }
  const later = all.flatMap((l) => l.runs.filter((r) => r.level_ >= 7));
  console.log(
    "bound in",
    pct(mean(later.map((r) => Number(r.engine >= 0)))),
    "of runs from 2-3 on",
  );
  const asks = [
    ...new Set(all.flatMap((l) => l.runs.flatMap((r) => Object.keys(r.asked)))),
  ];
  console.log(
    "screens a stage:",
    [
      ["1-1 to 2-1", 0, 5],
      ["2-2 and later", 6, 99],
    ]
      .map(([k, a, b]) => {
        const v = all.flatMap((l) =>
          l.runs.filter(
            (r) => r.level_ >= a && r.level_ <= b && r.won && !r.streets.length,
          ),
        );
        return (
          k +
          " " +
          asks
            .map((q) => q + " " + f(mean(v.map((r) => r.asked[q] ?? 0)), 2))
            .join(" ") +
          " all " +
          f(
            mean(
              v.map((r) => Object.values(r.asked).reduce((x, y) => x + y, 0)),
            ),
            2,
          )
        );
      })
      .join("; "),
  );
  if (process.env.STREET) stops(all, names, mean, pct, f);
  const lit = all.flatMap((l) =>
    l.runs.filter((r) => r.level_ >= 11 && !r.key.startsWith("e")),
  );
  console.log(
    "full lamp picked up in",
    pct(mean(lit.map((r) => Number(r.glow)))),
    "of stages from 3-2; won with it",
    pct(mean(lit.filter((r) => r.glow).map((r) => Number(r.won)))),
    "without",
    pct(mean(lit.filter((r) => !r.glow).map((r) => Number(r.won)))),
  );
  console.log(
    "health left after a win",
    ["1-3", "1-4", "2-1", "2-2"]
      .map(
        (k) =>
          k +
          " " +
          names
            .map(
              (n) =>
                f(
                  mean(
                    all
                      .filter((l) => l.name === n)
                      .flatMap((l) =>
                        l.runs
                          .filter((r) => r.key === k && r.won)
                          .map((r) => r.left),
                      ),
                  ),
                  0,
                ) + "%",
            )
            .join("/"),
      )
      .join(", "),
  );
  const typical = all.flatMap((l) =>
    l.runs.filter((r) => !r.won && r.rank === 1),
  );
  console.log(
    `a typical loss: ${f(mean(typical.map((r) => r.coins)), 0)} coins, ${f(mean(typical.map((r) => r.scrap)))} scrap, ${f(mean(typical.map((r) => r.finds)))} pieces after ${f(mean(typical.map((r) => r.t / 60)))} min`,
  );
  console.log(
    "tasks done in the story",
    Array.from({ length: town }, (_, i) => {
      const c = all.map((l) =>
        l.runs
          .filter((r) => r.key === keyOf(i))
          .reduce((n, r) => n + r.tasks, 0),
      );
      return keyOf(i) + " " + f(mean(c)) + "/" + taskOf(i).length;
    }).join(", "),
  );
  if (process.env.CLIMB) {
    console.log(
      "\n| rank | " +
        names
          .map((n) => n + " win / tries / over 4 / unbeaten in 8")
          .join(" | ") +
        " | coins per win | loss | need | power |",
    );
    console.log("|---|" + "---|".repeat(names.length + 4));
    for (let n = 1; n <= ranks.length; n++) {
      const runs = all.flatMap((l) =>
        l.runs.filter((r) => r.rank === n && !r.key.startsWith("e")),
      );
      console.log(
        `| ${n} | ${names
          .map((name) => {
            const c = all.filter((l) => l.name === name),
              own = c.flatMap((l) => l.runs.filter((r) => r.rank === n)),
              t = c.flatMap((l) =>
                Array.from(
                  { length: town },
                  (_, i) => l.tries[stage(i, n).key],
                ).filter(Boolean),
              );
            return own.length
              ? `${pct(mean(own.map((r) => Number(r.won))))} / ${f(mean(t.map((v) => Math.min(v, 8))))} / ${pct(mean(t.map((v) => Number(v > 4))))} / ${pct(mean(t.map((v) => Number(v === 99))))}`
              : "-";
          })
          .join(
            " | ",
          )} | ${f(mean(runs.filter((r) => r.won).map((r) => r.coins)), 0)} | ${f(mean(runs.filter((r) => !r.won).map((r) => r.coins)), 0)} | ${stage(7, n).power} | ${f(mean(runs.map((r) => r.power)), 0)} |`,
      );
    }
    for (const n of names)
      console.log(
        n,
        "minutes to the first own piece",
        f(
          mean(
            all
              .filter((l) => l.name === n)
              .map((l) => l.own)
              .filter(Boolean),
          ),
          0,
        ),
        "after the climb",
        f(mean(all.filter((l) => l.name === n).map((l) => l.minutes)), 0),
        "minutes in all, coins and scrap left",
        f(mean(all.filter((l) => l.name === n).map((l) => l.end.coins)), 0),
        f(mean(all.filter((l) => l.name === n).map((l) => l.end.scrap)), 0),
      );
    for (const n of [1, 3, 5]) {
      const drops = mean(
          all
            .flatMap((l) => l.runs.filter((r) => r.rank === n))
            .map((r) => r.finds),
        ),
        minutes = mean(
          all
            .flatMap((l) => l.runs.filter((r) => r.rank === n))
            .map((r) => r.t / 60),
        ),
        p = gear.starOdds(n),
        runs = (q) => 1 / (1 - (1 - q) ** drops);
      console.log(
        `rank ${n}: ${f(drops)} pieces a run; a wanted own piece every ${f(runs(p.own))} runs (${f(runs(p.own) * minutes, 0)} min), the favourite line every ${f(runs(p.line))}`,
      );
    }
    console.log(
      "\nwins by trade and stage, ranks 2-5 (own favourite stages marked *)",
    );
    for (const p of [0, 1, 2])
      console.log(
        T.trades[p],
        Array.from({ length: town }, (_, i) => {
          const r = all.flatMap((l) =>
            l.runs.filter((r) => r.path === p && r.level_ === i && r.rank > 1),
          );
          return (
            keyOf(i) +
            (star(i).trade === p ? "*" : "") +
            " " +
            pct(mean(r.map((r) => Number(r.won))))
          );
        }).join(", "),
      );
    // Does anything worn win far more than the rest at the same ranks?
    const hard = all.flatMap((l) => l.runs.filter((r) => r.rank > 2)),
      base = mean(hard.map((r) => Number(r.won))),
      by = {};
    for (const r of hard)
      for (const w of new Set(r.wears)) (by[w] ??= []).push(Number(r.won));
    console.log(
      "worn at ranks 3-5, win rate against",
      pct(base),
      Object.entries(by)
        .filter(([, v]) => v.length > 40)
        .sort((a, b) => mean(b[1]) - mean(a[1]))
        .map(([k, v]) => `${k} ${pct(mean(v))} (${v.length})`)
        .join(", "),
    );
  }
  if (process.env.HARD)
    for (const n of names)
      console.log(
        "rank " + process.env.HARD,
        n,
        Array.from(
          { length: town },
          (_, i) => stage(i, Number(process.env.HARD)).key,
        )
          .map((k) => {
            const runs = all
              .filter((l) => l.name === n)
              .flatMap((l) => l.runs.filter((r) => r.key === k));
            return (
              k +
              " " +
              pct(mean(runs.map((r) => Number(r.won)))) +
              " +" +
              f(mean(runs.map((r) => r.coins)), 0)
            );
          })
          .join(", "),
      );
  // What sits unused after each fifth stage.
  for (const n of names) {
    const c = all.filter((l) => l.name === n);
    console.log(
      "stock",
      n,
      keys
        .map((k, i) => [k, c.map((l) => l.stock[i]).filter(Boolean)])
        .filter(([, v], i) => (i + 1) % 5 === 0 && v.length)
        .map(
          ([k, v]) =>
            `${k} ${f(mean(v.map((x) => x[0])), 0)}/${f(mean(v.map((x) => x[1])), 0)} (${v.length})`,
        )
        .join(", "),
      "rolled",
      f(mean(c.map((l) => l.rolled)), 0),
      "built",
      f(mean(c.map((l) => l.built))),
      f(mean(c.map((l) => l.building)), 0),
      "sets",
      f(mean(c.map((l) => l.sets)), 0),
    );
  }
  // Trades and branches should stay close to each other.
  for (const n of names)
    console.log(
      n,
      [0, 1, 2]
        .flatMap((p) => [0, 1].map((b) => [p, b]))
        .map(([p, b]) => {
          const runs = all
            .filter((l) => l.name === n && l.path === p && l.branch === b)
            .flatMap((l) => l.runs);
          return (
            T.trades[p] +
            (b ? " B " : " A ") +
            pct(mean(runs.map((r) => Number(r.won)))) +
            " (" +
            runs.length +
            ")"
          );
        })
        .join(", "),
    );
  for (const l of all)
    for (const [k, v] of Object.entries(l.tries))
      if (v > 6)
        console.log(
          "wall",
          l.name,
          l.path,
          l.branch,
          k,
          v,
          l.runs
            .filter((r) => r.key === k)
            .slice(-3)
            .map((r) => [r.t.toFixed(0), r.power, r.cause].join(" "))
            .join(" | "),
          JSON.stringify(l.end.lines),
        );
  const causes = {};
  for (const r of all.flatMap((l) => l.runs))
    if (r.cause)
      causes[r.key + " " + r.cause] = (causes[r.key + " " + r.cause] || 0) + 1;
  console.log(
    "\ncauses",
    Object.entries(causes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([k, v]) => k + " " + v)
      .join(", "),
  );
  const extra = {};
  for (const r of all.flatMap((l) =>
    l.runs.filter((r) => r.key.startsWith("3") || r.key.startsWith("e")),
  ))
    for (const [k, v] of r.extra) (extra[k] ??= []).push(v);
  console.log(
    "worn effects in top three",
    Object.entries(extra)
      .map(([k, v]) => k + " " + pct(mean(v)) + " x" + v.length)
      .join(", "),
  );
}

// Where a player who weighs it well would go home. Health at each choice falls
// in one of three groups. The minutes a street takes are priced at what going
// home and starting again would earn. Needs STREET=3, which always walks on.
function stops(all, names, mean, pct, f) {
  const group = (h) => (h < 0.4 ? 0 : h < 0.7 ? 1 : 2),
    most = C.more.most,
    long = C.more.seconds / 60;
  console.log(
    "\n| player | goes home at 0 | after 1 | after 2 | after 3 | falls when playing it well | coins a minute home / well / always all 3 |\n|---|---|---|---|---|---|---|",
  );
  for (const n of names) {
    const runs = all
        .filter((l) => l.name === n)
        .flatMap((l) => l.runs)
        .filter((r) => r.streets.length),
      pots = [0, 1, 2, 3].map((k) => mean(runs.map((r) => r.pots[k].coins))),
      base = pots[1] / C.more.pots[0] + 40,
      minutes = mean(runs.map((r) => r.t / 60)),
      rate = base / minutes,
      // Survival and the health left, by street and by health at the start.
      seen = Array.from({ length: most }, (_, k) =>
        [0, 1, 2].map((g) => {
          const v = runs.filter(
              (r) => r.starts.length > k && group(r.starts[k]) === g,
            ),
            ok = v.filter((r) => r.streets[k]);
          return {
            n: v.length,
            live: v.length ? ok.length / v.length : 0,
            next: [0, 1, 2].map((q) =>
              ok.length
                ? ok.filter((r) => group(r.starts[k + 1] ?? r.end) === q)
                    .length / ok.length
                : 0,
            ),
          };
        }),
      ),
      go = [];
    let ahead = [pots[3], pots[3], pots[3]];
    for (let k = most - 1; k >= 0; k--) {
      const worth = seen[k].map(
        (c) =>
          c.live * c.next.reduce((a, p, q) => a + p * ahead[q], 0) -
          rate * long * (0.5 + c.live / 2),
      );
      go[k] = worth.map((w) => w > pots[k]);
      ahead = worth.map((w) => Math.max(w, pots[k]));
    }
    const ends = [0, 0, 0, 0];
    let fell = 0,
      coins = 0,
      spent = 0,
      all3 = 0,
      all3t = 0;
    for (const r of runs) {
      let k = 0;
      for (; k < most && go[k][group(r.starts[k] ?? 0)]; k++) {
        spent += long;
        if (!r.streets[k]) break;
      }
      ends[k]++;
      if (k < r.streets.length && !r.streets[k] && go[k]?.[group(r.starts[k])])
        fell++;
      else coins += r.pots[k].coins;
      all3 += r.streets.length === 3 && r.streets[2] ? r.pots[3].coins : 0;
      all3t += r.streets.length * long;
    }
    const c = runs.length;
    console.log(
      `| ${n} | ${ends.map((v) => pct(v / c)).join(" | ")} | ${pct(fell / c)} | ${f(rate)} / ${f((base * c + coins) / (minutes * c + spent))} / ${f((base * c + all3) / (minutes * c + all3t))} |`,
    );
    console.log(
      "  survives, by health low/half/high:",
      seen
        .map(
          (v, k) =>
            `street ${k + 1} ${v.map((g) => `${pct(g.live)} (${g.n})`).join(" ")}, walk on when ${["low", "half", "high"].filter((_, g) => go[k][g]).join("+") || "never"}`,
        )
        .join("; "),
    );
  }
}
