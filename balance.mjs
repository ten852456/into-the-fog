// node balance.mjs [seeds per trade order, default 6 = 36 runs per style] [style]
import {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} from "node:worker_threads";
import { Run, compatible, socket } from "./rules.ts";
import { C } from "./config.ts";
import { circle, dodge } from "./pilot.mjs";
// Try values without editing config: TUNE='{"dash":{"rest":6}}' node balance.mjs
for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || "{}")))
  C[k] = typeof v === "object" && !Array.isArray(v) ? { ...C[k], ...v } : v;
// SKILL='{"3":[56,1.05]}' replaces damage and interval for skill 3.
for (const [i, v] of Object.entries(JSON.parse(process.env.SKILL || "{}")))
  C.skills[i].splice(3, 2, ...v);
// HARM='[6,6,9]' replaces the contact damage of cup, scissors and pot.
for (const [i, v] of JSON.parse(process.env.HARM || "[]").entries())
  C.enemies[i][3] = v;
const seeds = Number(process.argv[2] || 6);
const styles = { idle: () => ({ x: 0, y: 0 }), circle, dodge: (r) => dodge(r) };
function play(steer, seed, a, b) {
  let n = seed * 7919;
  Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const r = new Run(),
    cards = [],
    hurt = {};
  while (!r.cause && r.t < C.duration) {
    const hp = r.hp,
      { x, y } = steer(r, ((seed - 1) % 6) + 1);
    r.step(1 / 30, x, y);
    if (r.hp < hp) {
      const k = r.source + " " + r.attack;
      hurt[k] = (hurt[k] || 0) + hp - r.hp;
    }
    if (r.decision === "trade") {
      r.path = a;
      r.learn(3 + a * 3);
      r.hp = Math.min(C.hp, r.hp + C.heal);
    }
    if (r.decision === "secondary") r.chooseSecondary(b);
    r.free = false;
    while (r.queued) {
      cards.push(r.t);
      const i = r.choice;
      r.claim();
      const up = r.skills
        .filter((s) => s.l < C.maxLevel)
        .sort(() => Math.random() - 0.5)[0];
      if (i < 2) r.learn(i + 1);
      else if (i === 5 || i === 9) {
        const s = r.skills[Math.floor(Math.random() * r.skills.length)];
        socket(
          s,
          C.runes.findIndex((_, j) => compatible(s, j)),
        );
      } else if (up) up.l++;
      else r.stats[0]++;
    }
  }
  const skills = r.skills.reduce((s, v) => s + v.damage, 0);
  return {
    order: a + ">" + b,
    won: r.won && !r.cause,
    t: r.t,
    first: cards[0] || 0,
    cards: cards.length,
    hurt,
    relic: r.relicDamage / (skills + r.relicDamage),
    shares: r.skills.map((v) => [
      C.skills[v.id][0],
      v.damage / (skills + r.relicDamage),
    ]),
  };
}
const mean = (a) => +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(2);
const jobs = Object.keys(styles)
  .filter((style) => !process.argv[3] || process.argv[3] === style)
  .flatMap((style) =>
    Array.from({ length: seeds }, (_, i) => ({ style, seed: i + 1 })),
  );
if (!isMainThread) {
  const rows = [];
  for (const [i, { style, seed }] of jobs.entries()) {
    if (i % workerData.of !== workerData.part) continue;
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++)
        if (a !== b) rows.push({ style, ...play(styles[style], seed, a, b) });
  }
  parentPort.postMessage(rows);
} else {
  // Each seed is independent, so spread them over a few threads.
  const of = Math.min(jobs.length, Number(process.env.THREADS || 6));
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
function report(style, rows) {
  const wins = (list) => list.filter((r) => r.won).length,
    orders = {},
    hurt = {};
  for (const r of rows) {
    (orders[r.order] ??= []).push(r);
    for (const k in r.hurt) hurt[k] = (hurt[k] || 0) + r.hurt[k] / rows.length;
  }
  console.log(style, wins(rows) + "/" + rows.length, {
    percent: Math.round((100 * wins(rows)) / rows.length),
    survival: mean(rows.map((r) => r.t)),
    cards: mean(rows.map((r) => r.cards)),
    first: mean(rows.map((r) => r.first)),
    latest: +Math.max(...rows.map((r) => r.first)).toFixed(1),
    orders: Object.fromEntries(
      Object.entries(orders).map(([k, v]) => [
        k,
        `${wins(v)}/${v.length} relic ${Math.round(100 * mean(v.map((r) => r.relic)))}%`,
      ]),
    ),
    top: top(rows),
    hurt: Object.fromEntries(
      Object.entries(hurt).map(([k, v]) => [k, Math.round(v)]),
    ),
  });
}
// Highest average damage share of any one skill in each trade order.
function top(rows) {
  const out = {};
  for (const order of new Set(rows.map((r) => r.order))) {
    const list = rows.filter((r) => r.order === order),
      sums = {};
    for (const r of list)
      for (const [name, v] of r.shares)
        sums[name] = (sums[name] || 0) + v / list.length;
    const [name, v] = Object.entries(sums).sort((a, b) => b[1] - a[1])[0];
    out[order] = name + " " + Math.round(v * 100) + "%";
  }
  return out;
}
