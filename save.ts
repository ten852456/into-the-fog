import { C } from "./config.ts";
// Everything kept between runs. Coins only ever buy variety, never strength.
export type Best = { runs: number; wins: number; time: number; kills: number };
const blank = {
  v: 1,
  coins: 0,
  // Unlocked starting skills and night events, by their number in config.
  starts: [] as number[],
  nights: [] as number[],
  // "0" is a trade, "0.1" is that trade with its second branch.
  records: {} as Record<string, Best>,
  best: 0,
  last: 0,
  // Tonight's event, decided before the run and kept if the page reloads.
  tonight: -1,
};
export type Save = typeof blank;
const number = (v: unknown, least = 0) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(least, v) : least;
const list = (v: unknown) =>
  Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : [];
// Accepts anything that may be in storage and always returns a usable save.
// `best` is the only number the first versions of the game stored.
export function read(raw: string | null, best: string | null = null): Save {
  let old: Partial<Save> = {};
  try {
    const v = JSON.parse(raw || "{}");
    if (v && typeof v === "object") old = v;
  } catch {
    // Unreadable. load() keeps a copy.
  }
  const records: Record<string, Best> = {};
  for (const [k, v] of Object.entries(old.records ?? {}))
    if (/^[0-2](\.[01])?$/.test(k) && v)
      records[k] = {
        runs: number(v.runs),
        wins: number(v.wins),
        time: number(v.time),
        kills: number(v.kills),
      };
  return {
    v: 1,
    coins: Math.floor(number(old.coins)),
    starts: list(old.starts),
    nights: list(old.nights),
    records,
    best: Math.max(number(old.best), number(Number(best))),
    last: C.paths[old.last ?? 0] ? (old.last ?? 0) : 0,
    tonight: number(old.tonight, -1),
  };
}
const key = "fogSave";
export function load() {
  const raw = localStorage.getItem(key);
  if (raw)
    try {
      JSON.parse(raw);
    } catch {
      localStorage.setItem(key + "Broken", raw);
    }
  return read(raw, localStorage.getItem("best"));
}
export const keep = (s: Save) => localStorage.setItem(key, JSON.stringify(s));
export const firstStart = (path: number) => 3 + path * 3;
export const starts = (path: number) =>
  [0, 1, 2].map((i) => firstStart(path) + i);
export const owned = (s: Save, start: number) =>
  start % 3 === 0 || s.starts.includes(start);
export const openNights = (s: Save) =>
  C.nights.flatMap((n, i) => (!n.cost || s.nights.includes(i) ? [i] : []));
export function buy(s: Save, kind: "starts" | "nights", id: number) {
  const price = kind === "starts" ? C.startCost : (C.nights[id]?.cost ?? 0);
  if (s.coins < price || s[kind].includes(id)) return false;
  s.coins -= price;
  s[kind].push(id);
  return true;
}
export function roll(s: Save) {
  const open = openNights(s);
  if (!open.includes(s.tonight))
    s.tonight = open[Math.floor(Math.random() * open.length)];
  return s.tonight;
}
// Adds a finished run. Returns true when it beat the trade's best.
export function record(
  s: Save,
  r: {
    path: number;
    branch: number;
    t: number;
    kills: number;
    won: boolean;
    purse: number;
  },
) {
  const better = (k: string) => {
    const b = (s.records[k] ??= { runs: 0, wins: 0, time: 0, kills: 0 });
    const beat = r.t > b.time || (r.won && !b.wins) || r.kills > b.kills;
    b.runs++;
    b.wins += Number(r.won);
    b.time = Math.max(b.time, r.t);
    b.kills = Math.max(b.kills, r.kills);
    return beat;
  };
  s.coins += r.purse;
  s.best = Math.max(s.best, r.kills);
  s.tonight = -1;
  if (r.branch >= 0) better(r.path + "." + r.branch);
  return better(String(r.path));
}
