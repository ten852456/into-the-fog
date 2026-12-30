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
Object.assign(scale, JSON.parse(process.env.SET || "{}"));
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
  const start = 3 + path * 3,
    r = new Run(path, start, -1, st, saves.kit(s, path));
  r.pity = [...s.pity];
  const power = gear.power(saves.kit(s, path));
  let seen = 0;
  while (!r.cause && !r.done) {
    const { x, y } = dodge(r, how);
    r.step(1 / 30, x, y);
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
  if (r.found.some((i) => gear.owns[i.own]?.trade === path))
    log.own ??= log.minutes;
  return {
    key: st.key,
    won,
    left,
    power,
    t: r.t,
    cause: r.cause && r.source + " " + r.attack,
    boss: r.mobs.find((m) => m.id === st.boss)?.hp,
    lasting: r.lasting / r.total,
    kills: r.kills,
    level: r.level,
    asked: r.asked ?? {},
    finds: r.found.length,
    tasks: tasks.length,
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
    path = seed % 3,
    log = {
      name,
      path,
      branch: seed % 2,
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
  for (let level = 0; level < town + floors; level++) {
    const st = stage(level);
    for (let i = 1; ; i++) {
      const run = once(s, st, path, players[name], log);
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
          const run = once(s, st, path, players[name], log);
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
const jobs = Object.keys(players).flatMap((name) =>
  Array.from({ length: careers }, (_, i) => [name, i + 1]),
);
if (!isMainThread) {
  parentPort.postMessage(
    jobs
      .filter((_, i) => i % workerData.of === workerData.part)
      .map((j) => career(...j)),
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
  report(all);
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
