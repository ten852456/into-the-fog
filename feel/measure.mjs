// node feel/measure.mjs           old and new side by side, in numbers
// node feel/measure.mjs --level   the `level` each new sound needs to be as loud
// Nobody hears anything here. It only says how loud, how deep and how alike.
import { writeFileSync } from "node:fs";
import { before } from "./old.js";
import { rich, whole } from "./rich.js";
const BANDS = [60, 120, 200, 320, 500, 800, 1250, 2000, 3150, 5000, 8000];
// What was there before, or our own from config.js.
export function ours(key) {
  const { rate, length, jobs } = before(key),
    a = new Float32Array(length);
  for (const job of jobs(a)) job();
  return { rate, a };
}
export const theirs = (key) => ({
  rate: rich[key].rate ?? 44100,
  a: whole(rich[key]),
});
// One resonator for each band, squared: energy over time, 10 ms a step.
function spectrum({ rate, a }) {
  const step = Math.round(rate / 100),
    out = [];
  for (const f of BANDS) {
    const w = (2 * Math.PI * f) / rate,
      al = Math.sin(w) / 2 / 2.2,
      n = 1 + al,
      row = [];
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0,
      sum = 0;
    for (let i = 0; i < a.length + step * 4; i++) {
      const x = a[i] ?? 0,
        y = (al * x - al * x2 + 2 * Math.cos(w) * y1 - (1 - al) * y2) / n;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      sum += y * y;
      if (i % step === step - 1) {
        row.push(sum / step);
        sum = 0;
      }
    }
    out.push(row);
  }
  return out;
}
// Rough hearing curve, and what a phone's small speaker still gives.
const EAR = [-26, -16, -11, -7, -3, -1, 0, 1, 1, 0, -2],
  PHONE = [-40, -30, -20, -10, -4, 0, 0, 0, 0, 0, -3],
  lin = (d) => 10 ** (d / 10);
export function describe(s, pitch = 1) {
  const e = spectrum({ ...s, rate: s.rate * pitch }),
    steps = e[0].length,
    at = (curve) =>
      Array.from({ length: steps }, (_, i) =>
        e.reduce((n, row, b) => n + row[i] * lin(curve[b]), 0),
      ),
    // The loudest 80 ms, as an ear would weigh them.
    peak = (v) => {
      let best = 1e-12;
      for (let i = 0; i < v.length; i++)
        best = Math.max(best, v.slice(i, i + 8).reduce((x, y) => x + y, 0) / 8);
      return 10 * Math.log10(best);
    },
    total = e.map((row) => row.reduce((x, y) => x + y, 0)),
    all = total.reduce((x, y) => x + y, 0),
    share = (lo, hi) =>
      Math.round(
        (100 *
          total.reduce(
            (n, v, i) => n + (BANDS[i] >= lo && BANDS[i] < hi ? v : 0),
            0,
          )) /
          all,
      ),
    flat = at(EAR.map(() => 0)),
    top = Math.max(...flat);
  return {
    top: Math.max(...s.a.map(Math.abs)),
    ear: peak(at(EAR)),
    phone: peak(at(EAR.map((v, i) => v + PHONE[i]))),
    low: share(0, 250),
    mid: share(250, 1100),
    high: share(1100, 1e9),
    // Until it has fallen by 30 dB.
    lasts: (flat.findLastIndex((v) => v > top / 1000) + 1) / 100,
    centre: Math.round(
      2 ** (total.reduce((n, v, i) => n + v * Math.log2(BANDS[i]), 0) / all),
    ),
    shape: total.map((v) => Math.log10(v / all + 1e-4)),
    e,
  };
}
// 0 the same, 1 nothing in common: where the energy lies, and for how long.
export function apart(a, b) {
  const d = Math.hypot(...a.shape.map((v, i) => v - b.shape[i])) / 6,
    t = Math.abs(Math.log2(a.lasts / b.lasts)) / 4;
  return Math.min(1, Math.hypot(d, t));
}
const n1 = (v) => v.toFixed(1).padStart(6);
if (process.argv[1]?.endsWith("measure.mjs")) {
  if (process.argv.includes("--level"))
    for (const key in rich) {
      // Between a good speaker and a phone, so neither gets a surprise.
      const o = describe(ours(key)),
        n = describe(theirs(key)),
        by = (o.ear - n.ear + o.phone - n.phone) / 2;
      console.log(
        key.padEnd(11),
        (rich[key].level * 10 ** ((by + (rich[key].lift ?? 0)) / 20)).toFixed(
          3,
        ),
      );
    }
  else {
    console.log(
      "            loud  phone   peak | under 250 / to 1100 / above  centre  lasts",
    );
    for (const key in rich)
      for (const [name, s] of [
        ["old", ours(key)],
        ["new", theirs(key)],
      ]) {
        const v = describe(s);
        console.log(
          (name === "old" ? key : "").padEnd(11),
          name,
          n1(v.ear),
          n1(v.phone),
          v.top.toFixed(2).padStart(6),
          "|",
          `${v.low}% / ${v.mid}% / ${v.high}%`.padEnd(22),
          String(v.centre).padStart(5) + " Hz",
          v.lasts.toFixed(2) + " s",
        );
      }
    const danger = ["toll", "tramp", "warning", "hurt", "boss", "arrival"],
      own = Object.keys(rich).filter((k) => !danger.includes(k));
    console.log(
      "\nnearest danger sound to each of our own (0 the same, 1 far)",
    );
    for (const [name, get] of [
      ["old", ours],
      ["new", (k) => (rich[k] ? theirs(k) : ours(k))],
    ])
      console.log(
        name,
        own
          .map((k) => {
            const list = danger
              .map((d) => [apart(describe(get(k)), describe(get(d))), d])
              .sort((a, b) => a[0] - b[0])[0];
            return `${k} ${list[0].toFixed(2)} ${list[1]}`;
          })
          .join(", "),
      );
  }
  if (process.argv.includes("--picture"))
    writeFileSync(
      process.argv.at(-1),
      JSON.stringify(
        Object.keys(rich).map((k) => [
          k,
          describe(ours(k)).e,
          describe(theirs(k)).e,
        ]),
      ),
    );
}
