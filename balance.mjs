// node balance.mjs [seeds per branch, default 12] [idle|circle|dodge] [minutes]
// Every trade and branch, each seed with one of tonight's events in turn.
import {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} from "node:worker_threads";
import { Run } from "./rules.ts";
import { C, setMinutes } from "./config.ts";
import { T, skillText } from "./words.ts";
const nameSkill = (id) => skillText(id)[0];
import { skillsOf } from "./trades.ts";
import { circle, dodge, answer } from "./pilot.mjs";
// Try values without editing config: TUNE='{"dash":{"rest":6}}' node balance.mjs
for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || "{}")))
  C[k] = typeof v === "object" && !Array.isArray(v) ? { ...C[k], ...v } : v;
// SKILL='{"3":[56,1.05]}' replaces damage and interval for skill 3.
for (const [i, v] of Object.entries(JSON.parse(process.env.SKILL || "{}")))
  C.skills[i].splice(3, 2, ...v);
const seeds = Number(process.argv[2] || 12),
  minutes = Number(process.argv[4] || 5);
if (minutes !== 5) setMinutes(minutes);
const styles = { idle: () => ({ x: 0, y: 0 }), circle, dodge: (r) => dodge(r) };
const names = [
  "sweep",
  "mirror",
  "carrier",
  "ringer",
  "clock",
  "lamp",
  "weaver",
  "undertaker",
];
const total = (r) =>
  [...r.skills, ...r.scrapped].reduce((s, v) => s + v.damage, 0) +
  r.relicDamage +
  r.reactDamage;
function play(steer, seed, path, branch) {
  let n = (seed * 7919 + path * 131 + branch * 17) % 2147483647;
  Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const start = skillsOf(path)[process.env.STARTS ? seed % 3 : 0],
    r = new Run(path, start, seed % C.nights.length),
    hurt = {},
    power = [];
  let before = 0,
    first = 0;
  while (!r.cause && r.t < C.duration) {
    const hp = r.hp,
      { x, y } = steer(r, ((seed - 1) % 6) + 1);
    r.step(1 / 30, x, y);
    if (r.hp < hp) {
      const k = r.source + " " + r.attack;
      hurt[k] = (hurt[k] || 0) + hp - r.hp;
    }
    if (r.queued) first ||= r.t;
    answer(r, branch);
    // Damage dealt in each stretch of 30 seconds.
    if (r.t >= (power.length + 1) * 30) {
      power.push(Math.round((total(r) - before) / 30));
      before = total(r);
    }
  }
  const all = total(r);
  return {
    key: names[path] + " " + T.trade.sides[branch],
    night: T.nights[r.tonight].name,
    won: r.won && !r.cause,
    t: r.t,
    first,
    level: r.level,
    asked: r.asked ?? {},
    spikes: { ...r.spikes, boss: r.won },
    runed: r.runed,
    coins: r.purse,
    reactions: r.reactions,
    kills: r.kills,
    hurt,
    power,
    shares: [
      ...[...r.skills, ...r.scrapped].map((v) => [
        nameSkill(v.id),
        v.damage / all,
      ]),
      ["object", r.relicDamage / all],
      ["reactions", r.reactDamage / all],
    ],
  };
}
const pct = (rows) =>
  Math.round((100 * rows.filter((r) => r.won).length) / rows.length) + "%";
const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const jobs = Object.keys(styles)
  .filter((style) => !process.argv[3] || process.argv[3] === style)
  .flatMap((style) =>
    Array.from({ length: seeds }, (_, i) => ({ style, seed: i + 1 })),
  );
if (!isMainThread) {
  const rows = [];
  for (const [i, { style, seed }] of jobs.entries()) {
    if (i % workerData.of !== workerData.part) continue;
    for (let a = 0; a < names.length; a++) {
      if (process.env.ONLY && +process.env.ONLY !== a) continue;
      for (let b = 0; b < 2; b++)
        rows.push({ style, ...play(styles[style], seed, a, b) });
    }
  }
  parentPort.postMessage(rows);
} else {
  // Each seed is independent, so spread them over a few threads.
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
  for (const style of new Set(jobs.map((j) => j.style)))
    report(
      style,
      all.filter((r) => r.style === style),
    );
}
function group(rows, by) {
  const out = {};
  for (const r of rows) (out[r[by]] ??= []).push(r);
  return Object.entries(out);
}
// Earliest, average and latest arrival of one jump in power.
function when(rows, key) {
  const t = rows.map((r) => r.spikes[key]).filter((v) => v !== undefined);
  return t.length
    ? `${Math.min(...t).toFixed(0)} / ${mean(t).toFixed(0)} / ${Math.max(...t).toFixed(0)} (${Math.round((100 * t.length) / rows.length)}%)`
    : "-";
}
function report(style, rows) {
  const share = {},
    hurt = {};
  for (const r of rows) {
    for (const [k, v] of r.shares)
      (share[r.key] ??= {})[k] =
        (share[r.key][k] || 0) + v / rows.filter((v) => v.key === r.key).length;
    for (const k in r.hurt) hurt[k] = (hurt[k] || 0) + r.hurt[k] / rows.length;
  }
  const line = (o) =>
    Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k, v]) => k + " " + Math.round(v * 100))
      .join(", ");
  console.log(`\n## ${style} · ${minutes} min · ${rows.length} runs`);
  console.log(
    "win",
    pct(rows),
    "survive",
    mean(rows.map((r) => r.t)).toFixed(0),
  );
  if (style !== "idle") {
    for (const [k, v] of group(rows, "key"))
      console.log(` ${k} ${pct(v)} · ${line(share[k])}`);
    console.log(
      "nights",
      group(rows, "night")
        .map(([k, v]) => k + " " + pct(v))
        .join(", "),
    );
    console.log("early / mean / late (share of runs that got there)");
    for (const k of ["wake", "branch", "bind", "cap"])
      console.log(" ", k, when(rows, k));
    console.log(
      "power per 30 s",
      Array.from({ length: Math.round(C.duration / 30) }, (_, i) =>
        Math.round(
          mean(rows.map((r) => r.power[i]).filter((v) => v !== undefined)),
        ),
      ).join(" "),
    );
    const avg = (k) => mean(rows.map((r) => r[k])).toFixed(1);
    console.log(
      "level",
      avg("level"),
      "first",
      avg("first"),
      "runes",
      avg("runed"),
      "coins",
      avg("coins"),
      "screens",
      ["level", "stoke", "branch", "bind", "risk"]
        .map((k) => k + " " + mean(rows.map((r) => r.asked[k] ?? 0)).toFixed(1))
        .join(" "),
      "reactions",
      avg("reactions"),
      "kills",
      avg("kills"),
      "boss",
      pct(rows.map((r) => ({ won: r.spikes.boss }))),
    );
  }
  console.log(
    "hurt",
    Object.entries(hurt)
      .map(([k, v]) => k + " " + v.toFixed(0))
      .join(", "),
  );
}
