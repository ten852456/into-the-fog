// node gap.mjs [tries at each stage, trade and side, default 1]
// Where players of different skill lose their health, what ends their runs, and
// how much of it anybody could have avoided. All wear the same gear.
// WHO=weak,strong,circle,lost  GEAR=0.8 for weaker gear  TUNE and SET as in career.mjs
import {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} from "node:worker_threads";
import { Run, dist, bulk, boss } from "./rules.ts";
import { C } from "./config.ts";
import * as gear from "./gear.ts";
import * as saves from "./save.ts";
import { stage, tune, scale, town, keyOf } from "./stages.ts";
import { dodge, answer, circle, players } from "./pilot.mjs";
import { firstSkill, trades } from "./trades.ts";
Object.assign(scale, JSON.parse(process.env.SET || "{}"));
for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || "{}")))
  C[k] = Array.isArray(v) || typeof v !== "object" ? v : { ...C[k], ...v };
const tries = Number(process.argv[2] || 1),
  who = (process.env.WHO || "weak,average,strong,skilled,circle,lost").split(
    ",",
  ),
  only = process.env.STAGES?.split(",").map(Number);
// Two who play no game at all: round in circles, and any way for a second.
const blind = {
  circle: (r) => circle(r, 1),
  lost: (r) => {
    r.way ??= { at: 0 };
    if (r.t >= r.way.at) {
      const a = Math.random() * 6.283;
      r.way = { at: r.t + 0.6 + Math.random(), x: Math.cos(a), y: Math.sin(a) };
    }
    return r.way;
  },
};
const BACK = 0.7;
function play(name, level, path, branch, t) {
  let n = (level * 7919 + t * 977 + path * 37 + branch * 11 + 5) % 2147483647;
  Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const s = saves.read(null),
    st = stage(level, Number(process.env.RANK || 1)),
    how = players[name] ?? { careless: 1 };
  for (let i = 0; i < town; i++)
    s.stages[keyOf(i)] = { tries: 1, wins: 1, time: 180, left: 50 };
  s.trade = trades.map(() => 900);
  for (let slot = 0; slot < 3; slot++) {
    const i = gear.make(st.lv, 1, 2, slot);
    Object.assign(i, { rarity: 2, plus: 7 });
    saves.stow(s, i);
    saves.wear(s, i.id);
  }
  tune(st);
  const kit = saves.kit(s, path),
    more = Number(process.env.GEAR || 1);
  if (more !== 1) {
    kit.damage *= more;
    kit.object *= more;
  }
  const r = new Run(path, firstSkill(path), -1, st, kit),
    out = {
      name,
      level,
      path,
      loss: {},
      hits: {},
      half: [0, 0, 0],
      free: [0, 0, 0],
      heal: 0,
      foes: 0,
      steps: 0,
    },
    past = [],
    hurt = r.hurt.bind(r);
  r.reach = town;
  r.hurt = (id, m, blast, attack, damage) => {
    const hp = r.hp;
    if (damage === undefined) hurt(id, m, blast, attack);
    else hurt(id, m, blast, attack, damage);
    const lost = (hp - r.hp) / r.full;
    if (lost <= 0) return;
    const kind =
      r.attack === "bump" || r.attack === "crush"
        ? m?.march
          ? r.horde
            ? "horde"
            : "pack"
          : boss(id)
            ? "boss touch"
            : m?.lead
              ? "leader touch"
              : r.attack
        : r.attack;
    out.loss[kind] = (out.loss[kind] ?? 0) + lost;
    out.hits[kind] = (out.hits[kind] ?? 0) + 1;
    out.half[Math.min(2, Math.floor((3 * r.t) / C.duration))] += lost;
    out.last = kind;
    // Which ways out were open a moment ago, with every enemy going where it
    // really went? None, few or many.
    if (
      kind === "bump" ||
      kind === "crush" ||
      kind === "pack" ||
      kind === "horde"
    ) {
      const from = past[0];
      if (!from) return;
      const v = C.speed * (1 + C.speedStep * r.stats[1]);
      let open = 0;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        let ok = true;
        for (const f of past) {
          const u = f.t - from.t,
            x = from.x + Math.cos(a) * v * u,
            y = from.y + Math.sin(a) * v * u;
          for (let k = 0; k < f.m.length; k += 3)
            if (Math.hypot(f.m[k] - x, f.m[k + 1] - y) < f.m[k + 2]) {
              ok = false;
              break;
            }
          if (!ok) break;
        }
        if (ok) open++;
      }
      out.free[open === 0 ? 0 : open < 4 ? 1 : 2] += lost;
    }
  };
  while (!r.cause && !r.done) {
    const { x, y } = blind[name] ? blind[name](r) : dodge(r, how),
      hp = r.hp,
      m = [];
    for (const v of r.mobs)
      if (dist(v, r.p) < 330) m.push(v.x, v.y, bulk(v) + C.playerRadius);
    past.push({ t: r.t, x: r.p.x, y: r.p.y, m });
    while (past.length && r.t - past[0].t > BACK) past.shift();
    let lost = 0;
    for (const v of Object.values(out.loss)) lost += v;
    r.step(1 / 30, x, y);
    let now = 0;
    for (const v of Object.values(out.loss)) now += v;
    out.heal += Math.max(0, (r.hp - hp) / r.full + now - lost);
    out.foes += m.length / 3;
    out.steps++;
    answer(r, branch, () => {}, how.careless);
  }
  Object.assign(out, {
    won: r.won && !r.cause,
    t: r.t / C.duration,
    left: Math.max(0, r.hp / r.full),
    kills: r.kills,
    end: r.cause ? (out.last ?? r.cause) : "",
    foes: out.foes / out.steps,
  });
  return out;
}
if (!isMainThread) {
  parentPort.postMessage(workerData.jobs.map((j) => play(...j)));
} else {
  const jobs = [];
  for (const name of who)
    for (let level = 5; level < town; level++)
      if (!only || only.includes(level))
        for (let path = 0; path < trades.length; path++)
          for (const branch of [0, 1])
            for (let t = 0; t < tries; t++)
              jobs.push([name, level, path, branch, t]);
  const of = Math.min(jobs.length, Number(process.env.THREADS || 11)),
    all = (
      await Promise.all(
        Array.from(
          { length: of },
          (_, part) =>
            new Promise((done, fail) =>
              new Worker(new URL(import.meta.url), {
                argv: process.argv.slice(2),
                workerData: { jobs: jobs.filter((_, i) => i % of === part) },
              })
                .on("message", done)
                .on("error", fail),
            ),
        ),
      )
    ).flat(),
    mean = (v, f) => v.reduce((n, x) => n + f(x), 0) / (v.length || 1),
    pc = (v) => Math.round(v * 100) + "%",
    kinds = [...new Set(all.flatMap((v) => Object.keys(v.loss)))].sort(
      (a, b) =>
        mean(all, (v) => v.loss[b] ?? 0) - mean(all, (v) => v.loss[a] ?? 0),
    );
  console.log("health lost in one run, in % of a full bar");
  for (const name of who) {
    const v = all.filter((x) => x.name === name),
      sum = (x) => Object.values(x.loss).reduce((a, b) => a + b, 0),
      f = [0, 1, 2].map((i) => mean(v, (x) => x.free[i])),
      ends = {};
    for (const x of v) if (x.end) ends[x.end] = (ends[x.end] ?? 0) + 1;
    console.log(
      `\n${name}: won ${pc(mean(v, (x) => Number(x.won)))} of ${v.length}, lost ${pc(mean(v, sum))}, healed ${pc(mean(v, (x) => x.heal))}, left after a win ${pc(
        mean(
          v.filter((x) => x.won),
          (x) => x.left,
        ),
      )}`,
    );
    console.log(
      "  by " +
        kinds
          .map((k) => [
            k,
            mean(v, (x) => x.loss[k] ?? 0),
            mean(v, (x) => x.hits[k] ?? 0),
          ])
          .filter((x) => x[1] > 0.004)
          .map((x) => `${x[0]} ${pc(x[1])} (${x[2].toFixed(1)} hits)`)
          .join(", "),
    );
    console.log(
      `  in thirds of the stage ${[0, 1, 2].map((i) => pc(mean(v, (x) => x.half[i]))).join(" / ")}; ways out 0.7 s before: none ${pc(f[0] / (f[0] + f[1] + f[2]))}, up to 3 of 16 ${pc(f[1] / (f[0] + f[1] + f[2]))}, more ${pc(f[2] / (f[0] + f[1] + f[2]))}`,
    );
    console.log(
      `  enemies near ${mean(v, (x) => x.foes).toFixed(0)}, kills ${mean(v, (x) => x.kills).toFixed(0)}; ended by ${Object.entries(
        ends,
      )
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `${k} ${n}`)
        .join(", ")}`,
    );
    if (process.env.PER)
      console.log(
        "  " +
          (process.env.PER === "trade"
            ? trades.map(
                (t, p) =>
                  `${t.art} ${pc(
                    mean(
                      v.filter((x) => x.path === p),
                      (x) => Number(x.won),
                    ),
                  )}`,
              )
            : [...new Set(v.map((x) => x.level))].map(
                (l) =>
                  `${stage(l).key} ${pc(
                    mean(
                      v.filter((x) => x.level === l),
                      (x) => Number(x.won),
                    ),
                  )}`,
              )
          ).join(", "),
      );
  }
}
