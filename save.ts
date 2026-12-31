import { put } from "./store.ts";
import { C } from "./config.ts";
import { T, languages, speak, type Language } from "./words.ts";
import * as gear from "./gear.ts";
import { skillsOf, trades } from "./trades.ts";
import { validFind } from "./rules.ts";
import {
  company,
  keyOf,
  levelOf,
  rankOf,
  ranks,
  stage,
  taskOf,
  town,
  validKey,
  type Stage,
  type Task,
} from "./stages.ts";
// Everything kept between runs.
export type Best = { runs: number; wins: number; time: number; kills: number };
// Tries, wins, longest time, and most health left after a win (percent).
export type Result = {
  tries: number;
  wins: number;
  time: number;
  left: number;
};
export const version = 3;
const blank = {
  v: version,
  coins: 0,
  // Unlocked starting skills and night events, by their number in config.
  starts: [] as number[],
  nights: [] as number[],
  // "0" is a trade, "0.1" is that trade with its second branch. Free mode only.
  records: {} as Record<string, Best>,
  best: 0,
  last: 0,
  // Tonight's event, decided before the run and kept if the page reloads.
  tonight: -1,
  // Since version 2: story stages and lasting growth.
  scrap: 0,
  items: [] as gear.Item[],
  // Item id in each slot. 0 is empty.
  worn: [0, 0, 0],
  next: 1,
  // Pieces that went to the bag by themselves and were not looked at yet.
  unseen: [] as number[],
  stages: {} as Record<string, Result>,
  memories: [] as number[],
  pity: [] as number[],
  // Stage tasks already done, like "1-2:lamp".
  tasks: [] as string[],
  // Districts whose full set of cards was already paid for.
  sets: [] as number[],
  // What the player has met: see catalog() in found.ts.
  known: [] as string[],
  // Starting skill last used by each trade.
  begin: trades.map((t) => t.skills[0]),
  trade: trades.map(() => 0),
  // A paid reroll that still waits for a choice.
  offer: null as null | { id: number; at: number; line: gear.Line },
  // Played before stages existed: nothing is locked in their runs.
  veteran: false,
  // English unless the player chose otherwise.
  lang: "en" as Language,
  // A trade was chosen by hand at least once.
  picked: false,
  // Stage in progress. Settled as a loss if the page closes.
  live: null as null | { key: string; coins: number; t: number },
};
export type Save = typeof blank;
const number = (v: unknown, least = 0) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(least, v) : least;
const list = (v: unknown) =>
  Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : [];
const whole = (v: unknown, least: number, most: number) =>
  Math.min(most, Math.floor(number(v, least)));
function item(v: Partial<gear.Item> | null): gear.Item[] {
  if (!v || typeof v !== "object" || !(whole(v.id, 0, 1e9) > 0)) return [];
  const slot = whole(v.slot, 0, 2),
    lines: gear.Line[] = [];
  for (const l of Array.isArray(v.lines) ? v.lines.slice(0, 3) : [])
    if (gear.kinds[l?.k]?.slots.includes(slot))
      lines.push({ k: l.k, v: whole(l.v, 0, 2) });
  return [
    {
      id: whole(v.id, 0, 1e9),
      slot,
      kind: whole(v.kind, 0, 2),
      rarity: whole(v.rarity, 0, 3),
      lv: whole(v.lv, 0, 9999),
      plus: whole(v.plus, 0, 7),
      fails: whole(v.fails, 0, 9),
      lines,
      own: gear.owns[v.own ?? -1]?.slot === slot ? v.own! : -1,
      card: gear.memories[v.card ?? -1] ? v.card! : -1,
      spent: [whole(v.spent?.[0], 0, 1e6), whole(v.spent?.[1], 0, 1e6)],
    },
  ];
}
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
    if (/^\d+(\.[01])?$/.test(k) && trades[parseInt(k)] && v)
      records[k] = {
        runs: number(v.runs),
        wins: number(v.wins),
        time: number(v.time),
        kills: number(v.kills),
      };
  // Version 1 had none of the fields below, so they start empty.
  const items = Array.isArray(old.items) ? old.items.flatMap(item) : [],
    owned = [...new Set(list(old.memories))].filter((k) => gear.memories[k]),
    stages: Record<string, Result> = {},
    worn = [0, 1, 2].map(
      (slot) =>
        items.find((i) => i.slot === slot && i.id === old.worn?.[slot])?.id ??
        0,
    );
  // Version 2 had one hard fog, "1-3h". It was as strong as rank 3 is now, so
  // a win there counts for ranks 2 and 3.
  const results = Object.entries(old.stages ?? {}).flatMap(
    ([k, v]): [string, Result][] =>
      !/^\d-\dh$/.test(k)
        ? [[k, v]]
        : v?.wins
          ? [
              [k.slice(0, 3) + "r2", v],
              [k.slice(0, 3) + "r3", v],
            ]
          : [[k.slice(0, 3) + "r2", v]],
  );
  for (const [k, v] of results)
    if (validKey(k) && v)
      stages[k] = {
        tries: number(v.tries),
        wins: number(v.wins),
        time: number(v.time),
        left: whole(v.left, 0, 100),
      };
  // A card sits in one place only, and only if it is owned.
  const placed = new Set<number>();
  for (const i of items) {
    if (!owned.includes(i.card) || placed.has(i.card)) i.card = -1;
    else placed.add(i.card);
  }
  const target = items.find((i) => i.id === old.offer?.id),
    line = old.offer?.line,
    veteran =
      old.v === undefined || number(old.v) < 2
        ? Object.keys(records).length > 0 || number(Number(best)) > 0
        : !!old.veteran;
  return {
    scrap: Math.floor(number(old.scrap)),
    items,
    worn,
    unseen: [...new Set(list(old.unseen))].filter(
      (id) => items.some((i) => i.id === id) && !worn.includes(id),
    ),
    next: Math.max(number(old.next, 1), ...items.map((i) => i.id + 1)),
    stages,
    memories: owned,
    pity: gear.memories.map((_, i) => Math.floor(number(old.pity?.[i]))),
    tasks: Array.isArray(old.tasks)
      ? [...new Set(old.tasks)].filter(
          (k) =>
            typeof k === "string" &&
            taskOf(levelOf(k.split(":")[0])).includes(k.split(":")[1] as Task),
        )
      : [],
    sets: list(old.sets),
    // An older save proves only what a trade cannot be played without: the state
    // its first skill brings.
    known: Array.isArray(old.known)
      ? [...new Set(old.known.filter(validFind))]
      : trades.flatMap((t, i) =>
          number(old.trade?.[i]) > 0 || number(old.records?.[i]?.runs) > 0
            ? [t.proves]
            : [],
        ),
    begin: trades.map((t, i) => {
      const n = old.begin?.[i] ?? -1;
      return t.skills.slice(1).includes(n) && list(old.starts).includes(n)
        ? n
        : t.skills[0];
    }),
    trade: trades.map((_, i) => Math.floor(number(old.trade?.[i]))),
    offer:
      target?.lines[old.offer!.at] &&
      gear.kinds[line?.k ?? -1]?.slots.includes(target.slot)
        ? {
            id: target.id,
            at: old.offer!.at,
            line: { k: line!.k, v: whole(line!.v, 0, 2) },
          }
        : null,
    veteran,
    picked: !!old.picked,
    lang: old.lang && old.lang in languages ? old.lang : "en",
    live:
      old.live && validKey(String(old.live.key).replace(/h$/, "r2"))
        ? {
            key: old.live.key.replace(/h$/, "r2"),
            coins: number(old.live.coins),
            t: number(old.live.t),
          }
        : null,
    v: version,
    coins: Math.floor(number(old.coins)),
    starts: list(old.starts),
    nights: list(old.nights),
    records,
    best: Math.max(number(old.best), number(Number(best))),
    // Never somebody this save has not met.
    last:
      trades[old.last ?? 0] &&
      (trades[old.last ?? 0].after === undefined ||
        (stages[stageOf(old.last ?? 0)]?.wins ?? 0) > 0)
        ? (old.last ?? 0)
        : 0,
    tonight: number(old.tonight, -1),
  };
}
const key = "fogSave";
export function load() {
  const raw = localStorage.getItem(key);
  if (raw)
    try {
      const v = JSON.parse(raw)?.v;
      // The last save of another version stays untouched beside the new one.
      if (v !== version) put(key + "V" + (v ?? 0), raw);
    } catch {
      put(key + "Broken", raw);
    }
  const s = read(raw, localStorage.getItem("best"));
  muster(s);
  return s;
}
export function talk(s: Save, lang: Language) {
  s.lang = lang;
  speak(lang);
  keep(s);
}
// The clear that brings a later trade, as a key of `stages`.
export const stageOf = (path: number) => {
  const { after = 0, fog = 1 } = trades[path];
  return keyOf(after) + (fog > 1 ? "r" + fog : "");
};
// Trades this player has met. A later one joins once its stage was cleared.
export const met = (s: Save, path: number) => {
  return trades[path].after === undefined || cleared(s, stageOf(path));
};
export const muster = (s: Save) =>
  (company.met = trades.flatMap((_, i) => (met(s, i) ? [i] : [])));
export const keep = (s: Save) => {
  muster(s);
  put(key, JSON.stringify(s));
};
export const starts = skillsOf;
export const owned = (s: Save, start: number) =>
  trades.some((t) => t.skills[0] === start) || s.starts.includes(start);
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

// Export and import as one line of text.
const mark = "FOG:";
export function pack(s: Save) {
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  return mark + btoa(String.fromCharCode(...bytes));
}
export function unpack(text: string): Save | undefined {
  try {
    const t = text.trim();
    if (!t.startsWith(mark)) return;
    const raw = new TextDecoder().decode(
      Uint8Array.from(atob(t.slice(mark.length)), (c) => c.charCodeAt(0)),
    );
    if (typeof JSON.parse(raw)?.coins === "number") return read(raw);
  } catch {
    // Not a save.
  }
}
// Stages open one after another. The endless fog opens after the last.
export const cleared = (s: Save, key: string) => (s.stages[key]?.wins ?? 0) > 0;
export function reached(s: Save) {
  let n = 0;
  while (n < town && cleared(s, keyOf(n))) n++;
  if (n === town) while (cleared(s, "e" + (n - town + 1))) n++;
  return n;
}
export const piece = (s: Save, id: number) => s.items.find((i) => i.id === id);
export const wornBy = (s: Save): gear.Worn => s.worn.map((id) => piece(s, id));
export const kit = (s: Save, path = s.last) =>
  gear.kit(wornBy(s), gear.tradeLevel(s.trade[path]).level, path);
// Puts a found piece in the bag. When it is full the weakest loose piece,
// never one that is worn, holds a card or was worked on, becomes scrap.
export function stow(s: Save, i: gear.Item) {
  i.id = s.next++;
  s.items.push(i);
  if (s.items.length <= gear.G.bag) return;
  const k = kit(s),
    loose = s.items
      .filter((v) => !s.worn.includes(v.id) && v.card < 0 && !v.plus)
      .sort((a, b) => gear.change(k, a) - gear.change(k, b))[0];
  if (loose) scrap(s, loose.id);
}
// Looked at, worn or gone: no longer new.
export const see = (s: Save, id: number) =>
  void (s.unseen = s.unseen.filter((v) => v !== id));
export function scrap(s: Save, id: number) {
  const i = piece(s, id);
  if (!i || s.worn.includes(id)) return false;
  const [coins, bits] = gear.refund(i);
  s.coins += coins;
  s.scrap += bits;
  s.items = s.items.filter((v) => v !== i);
  see(s, id);
  if (s.offer?.id === id) s.offer = null;
  return true;
}
// The memory card stays in the slot and moves to the new piece.
export function wear(s: Save, id: number) {
  const i = piece(s, id);
  if (!i) return false;
  const old = piece(s, s.worn[i.slot]);
  if (old && old !== i && i.card < 0) {
    i.card = old.card;
    old.card = -1;
  }
  s.worn[i.slot] = id;
  see(s, id);
  return true;
}
export function insert(s: Save, id: number, card: number) {
  const i = piece(s, id);
  if (!i || (card >= 0 && !s.memories.includes(card))) return false;
  for (const v of s.items) if (v.card === card) v.card = -1;
  i.card = card;
  return true;
}
// A new card is kept, a repeated one turns into scrap. Returns the scrap.
export function remember(s: Save, card: number) {
  if (!s.memories.includes(card)) {
    s.memories.push(card);
    return 0;
  }
  const bits = gear.G.repeat[Number(card === 3 || card === 4 || card === 8)];
  s.scrap += bits;
  return bits;
}
export const setDone = (s: Save, i: number) =>
  gear.G.sets[i].cards.every((k) => s.memories.includes(k));
export function claimSet(s: Save, i: number) {
  if (s.sets.includes(i) || !setDone(s, i)) return 0;
  s.sets.push(i);
  s.coins += gear.G.sets[i].coins;
  return gear.G.sets[i].coins;
}
export const pay = {
  coins: 26,
  coinStep: 4,
  first: 1,
  scrap: 4,
  scrapStep: 0.4,
  loss: 0.55,
  xp: 22,
  xpStep: 1.5,
};
// Highest rank open on a stage: one above the last one cleared.
export function rankOpen(s: Save, level: number) {
  let n = 1;
  while (n < ranks.length && cleared(s, stage(level, n).key)) n++;
  return n;
}
// Level of the best pieces this save has earned, for building new ones.
export const depth = (s: Save) =>
  Object.keys(s.stages).reduce(
    (n, k) =>
      cleared(s, k) ? Math.max(n, stage(levelOf(k), rankOf(k)).lv) : n,
    0,
  );
// Full pay up to a quarter above the stage's own power, then less and less.
// The highest rank open always pays in full.
export const worthwhile = (s: Save, st: Stage, power: number) =>
  !st.floor && st.rank === rankOpen(s, st.level)
    ? 1
    : Math.max(0.4, Math.min(1, 1 - (power / st.power - 1.25) * 1.2));
export type Reward = {
  coins: number;
  scrap: number;
  xp: number;
  rate: number;
  first: boolean;
  record: boolean;
};
// What a stage pays. A loss pays for the part that was survived.
export function reward(
  s: Save,
  stage: Stage,
  r: { t: number; won: boolean; purse: number; power: number },
): Reward {
  const first = r.won && !cleared(s, stage.key),
    rate = worthwhile(s, stage, r.power),
    part = r.won ? 1 : Math.min(1, r.t / (stage.minutes * 60)) * pay.loss,
    long = stage.minutes / 3,
    k = rate * part * long * ranks[stage.rank - 1].coins,
    n = Math.min(stage.level, 40);
  return {
    coins: Math.round(
      (pay.coins + pay.coinStep * n) * k * (first ? 1 + pay.first : 1) +
        r.purse * rate,
    ),
    scrap: Math.round((pay.scrap + pay.scrapStep * n) * k),
    xp: Math.round((pay.xp + pay.xpStep * n) * part * rate * long),
    rate,
    first,
    record: false,
  };
}
// The whole bonus after each extra street, from what a repeat clear pays.
export function pot(
  s: Save,
  st: Stage,
  r: { t: number; won: boolean; purse: number; power: number },
  streets: number,
) {
  const base = reward(s, st, { ...r, purse: 0, won: true }),
    k = streets ? C.more.pots[streets - 1] : 0,
    once = base.first ? 1 + pay.first : 1;
  return {
    coins: Math.round((base.coins / once) * k),
    scrap: Math.round(base.scrap * k),
  };
}
// Adds a finished stage to the save.
export function settle(
  s: Save,
  stage: Stage,
  path: number,
  r: { t: number; won: boolean; purse: number; power: number; left: number },
) {
  const got = reward(s, stage, r),
    b = (s.stages[stage.key] ??= { tries: 0, wins: 0, time: 0, left: 0 });
  got.record = r.won
    ? !b.wins || r.left > b.left
    : b.tries > 0 && !b.wins && r.t > b.time;
  b.tries++;
  b.wins += Number(r.won);
  b.time = Math.max(b.time, Math.floor(r.t));
  if (r.won) b.left = Math.max(b.left, Math.round(r.left));
  s.coins += got.coins;
  s.scrap += got.scrap;
  s.trade[path] += got.xp;
  s.live = null;
  return got;
}
// The page closed in the middle of a stage: found pieces are already in the
// bag, so only the pay for the time survived is left to add.
export function recover(
  s: Save,
  stageOf: (level: number, rank: number) => Stage,
) {
  const l = s.live;
  if (!l) return;
  const stage = stageOf(levelOf(l.key), rankOf(l.key));
  return settle(s, stage, s.last, {
    t: l.t,
    won: false,
    purse: l.coins,
    power: gear.power(kit(s)),
    left: 0,
  });
}
// Tasks fulfilled by this win and not paid before. Pays coins, and the boss
// stages also open one more night for the free mode.
export function fulfil(s: Save, st: Stage, done: (t: Task) => boolean) {
  const got: { text: string; coins: number; night: number }[] = [];
  if (st.floor) return got;
  for (const [n, t] of taskOf(st.level).entries()) {
    const key = keyOf(st.level) + ":" + t;
    if (s.tasks.includes(key) || !done(t)) continue;
    s.tasks.push(key);
    const coins = 40 + 6 * st.level,
      night =
        st.boss >= 0 && !n
          ? C.nights.findIndex((v, i) => v.cost && !s.nights.includes(i))
          : -1;
    s.coins += coins;
    if (night >= 0) s.nights.push(night);
    got.push({ text: T.tasks[t], coins, night });
  }
  return got;
}
export type Goal = { text: string; now: number; need: number; share: number };
// The goals nearest to done. Nothing at zero is ever listed.
export function goals(s: Save, most = 3): Goal[] {
  const all: Goal[] = [],
    add = (text: string, now: number, need: number) =>
      now > 0 && all.push({ text, now, need, share: Math.min(1, now / need) });
  const open = reached(s);
  if (s.veteran || open > 2)
    for (const i of wornBy(s)) {
      if (!i || i.plus >= 7) continue;
      const [coins, bits] = gear.price(i),
        a = s.coins / coins,
        b = s.scrap / bits,
        text = T.goals.forge(T.slots[i.slot], i.plus + 1);
      if (a < b) add(text + (a < 1 ? T.goals.coins : ""), s.coins, coins);
      else add(text + (b < 1 ? T.goals.scrap : ""), s.scrap, bits);
    }
  if (s.veteran || open > 3) {
    const near = gear.memories
      .map((m, k) => ({ m, k, n: s.pity[k] }))
      .filter(({ k }) => !s.memories.includes(k))
      .sort((a, b) => b.n / b.m.pity - a.n / a.m.pity)[0];
    if (near) add(T.goals.memory(T.enemies[near.k]), near.n, near.m.pity);
  }
  const t = gear.tradeLevel(s.trade[s.last]);
  if (t.need) add(T.goals.trade(T.trades[s.last], t.level + 1), t.xp, t.need);
  return all.sort((a, b) => b.share - a.share).slice(0, most);
}
