// node still.mjs [trade]   Nobody may survive a stage by standing still. Prints
// the second each trade falls, for each of its first skills, with plain gear.
import { Run } from "./rules.ts";
import { stage, tune } from "./stages.ts";
import { trades } from "./trades.ts";
import { T } from "./words.ts";
import { answer } from "./pilot.mjs";
import * as gear from "./gear.ts";
let worst = 0;
for (const [path, t] of trades.entries()) {
  if (process.argv[2] && +process.argv[2] !== path) continue;
  const out = [];
  for (const level of [0, 4, 7, 12])
    for (const skill of t.skills) {
      let n = level * 97 + skill * 13 + 5;
      Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
      const st = stage(level);
      tune(st);
      const items = [0, 1, 2].map((slot) => ({
          ...gear.make(st.lv, 1, 1, slot),
          plus: Math.min(7, level),
          lines: [],
        })),
        r = new Run(path, skill, -1, st, gear.kit(level ? items : [], 0, path));
      while (!r.cause && r.t < 100) {
        r.step(1 / 30, 0, 0);
        answer(r, 0);
      }
      out.push(r.cause ? Math.round(r.t) : 999);
      worst = Math.max(worst, out.at(-1));
    }
  console.log(T.trades[path].padEnd(16), out.join(" "));
}
console.log("latest", worst);
