import { C } from "./config.ts";
import { T } from "./words.ts";
// Things worn between runs: found gear, the forge, option lines, memory cards
// and trade levels. Pure numbers and rolls, no screen and no storage.
export type Line = { k: number; v: number };
export type Item = {
  id: number;
  slot: number;
  kind: number;
  rarity: number;
  // Stage level it came from. Sets its base strength.
  lv: number;
  plus: number;
  // Failed tries since the last success. Each one raises the next chance.
  fails: number;
  lines: Line[];
  // One of the six pieces made for a trade, or -1.
  own: number;
  // Memory card in its socket, by monster number. -1 is empty.
  card: number;
  // Coins and scrap put into it so far, for the refund.
  spent: [number, number];
};
// Each rarity has its own shape and word, so colour is never the only sign.
export const rarities = [
  { shape: "●", color: "#b9c3c6" },
  { shape: "▲", color: "#8fe0b4" },
  { shape: "◆", color: "#8fc4ff" },
  { shape: "★", color: "#ffcf6b" },
];
export const G = {
  // Share added by a fresh piece: (base + step * level) * rarity * (1 + plus * forge).
  base: 0.05,
  step: 0.009,
  rarity: [1, 1.22, 1.46, 1.72],
  forge: 0.09,
  // Levels past this one stop making pieces stronger.
  top: 45,
  lines: [1, 1, 2, 3],
  // Chances out of 100 for each rarity, then what one stage level shifts upward.
  odds: [58, 29, 11, 2],
  shift: [-2, 0.4, 1.1, 0.5],
  // Coins, scrap and chance for each of the seven steps, and what a miss adds.
  coins: [12, 20, 34, 56, 90, 140, 210],
  scrap: [2, 4, 6, 10, 15, 22, 32],
  chance: [100, 100, 100, 75, 60, 50, 40],
  pity: 20,
  refund: 0.8,
  // Scrap from an untouched piece by rarity, and from a repeated memory card.
  salvage: [2, 4, 7, 12],
  repeat: [6, 15],
  reroll: [20, 3] as [number, number],
  // Keeping the kind and rolling only its size costs more.
  lock: [55, 8] as [number, number],
  // Memory cards of each district and the coins for finding them all.
  sets: [
    { cards: [0, 1, 2, 5, 3], coins: 250 },
    { cards: [6, 4], coins: 200 },
    { cards: [7, 8], coins: 300 },
  ],
  bag: 24,
  // Building one piece for a chosen slot out of scrap, at least this rare.
  build: { coins: 60, coinStep: 6, scrap: 36, scrapStep: 7, least: 2 },
  // Pieces from deeper fog hold more scrap.
  deep: 0.08,
  trade: { most: 10, step: 0.012, need: 60, more: 45 },
};
// Every line changes what happens in play. Some ask for something back.
export type Kind = { values: number[]; slots: number[] };
export const kinds: Kind[] = [
  { values: [2, 3, 5], slots: [0, 2] },
  { values: [2, 3, 4], slots: [0, 2] },
  { values: [1, 2, 3], slots: [0, 2] },
  { values: [24, 19, 14], slots: [1, 2] },
  { values: [30, 40, 50], slots: [1] },
  { values: [15, 22, 30], slots: [0, 1] },
  { values: [60, 90, 120], slots: [1] },
  { values: [0.2, 0.3, 0.4], slots: [2] },
  { values: [6, 5, 4], slots: [0] },
  { values: [20, 30, 40], slots: [1, 2] },
];
// Pieces made for one trade. They change how one skill or the object works and
// ask for something back. On anyone else they are only a coat or a tool.
export const owns = [
  { trade: 0, slot: 0, skill: 3 },
  { trade: 0, slot: 2, skill: -1 },
  { trade: 1, slot: 0, skill: 6 },
  { trade: 1, slot: 2, skill: -1 },
  { trade: 2, slot: 1, skill: 9 },
  { trade: 2, slot: 2, skill: -1 },
  { trade: 3, slot: 0, skill: 13 },
  { trade: 3, slot: 2, skill: -1 },
  { trade: 4, slot: 1, skill: 15 },
  { trade: 4, slot: 2, skill: -1 },
  { trade: 5, slot: 0, skill: 18 },
  { trade: 5, slot: 2, skill: -1 },
  { trade: 6, slot: 0, skill: 21 },
  { trade: 6, slot: 2, skill: -1 },
  { trade: 7, slot: 1, skill: 24 },
  { trade: 7, slot: 2, skill: -1 },
];
// The skill it changes, or the trade's object.
export const ownOf = (i: number) =>
  owns[i].skill < 0 ? T.relics[owns[i].trade].name : T.skills[owns[i].skill][0];
export const lineText = (l: Line) =>
  T.traits[l.k].say(String(kinds[l.k].values[l.v]));
export type Memory = {
  // Skills it works with.
  with: number[];
  art: string;
  // Drops once in this many kills on average, and always by `pity`.
  odds: number;
  pity: number;
};
// By monster number in config. Names and lore are in the text.
export const memories: Memory[] = [
  { with: [1], art: "cup", odds: 900, pity: 1000 },
  { with: [1, 6, 7], art: "scissors", odds: 800, pity: 900 },
  { with: [2, 3, 4], art: "pot", odds: 700, pity: 800 },
  { with: [2, 3], art: "clock", odds: 4, pity: 4 },
  { with: [3, 4], art: "cabinet", odds: 4, pity: 4 },
  { with: [1, 6, 8], art: "umbrella", odds: 700, pity: 800 },
  { with: [2, 3, 4], art: "iron", odds: 700, pity: 800 },
  { with: [9, 10, 11], art: "suitcase", odds: 700, pity: 800 },
  { with: [9, 10], art: "tram", odds: 4, pity: 4 },
];
const pick = (n: number) => Math.floor(Math.random() * n);
export function rarityOdds(level: number, luck = 1) {
  const w = G.odds.map((o, i) =>
    Math.max(1, (o + G.shift[i] * Math.min(level, 20)) * (i > 1 ? luck : 1)),
  );
  const all = w.reduce((a, b) => a + b);
  return w.map((v) => v / all);
}
function weighted(w: number[]) {
  let k = Math.random();
  for (const [i, v] of w.entries()) if ((k -= v) < 0) return i;
  return w.length - 1;
}
function line(slot: number, taken: number[]): Line {
  const open = kinds.flatMap((k, i) =>
    k.slots.includes(slot) && !taken.includes(i) ? [i] : [],
  );
  return { k: open[pick(open.length)], v: weighted([0.55, 0.32, 0.13]) };
}
// Share of a stage's drops that carry its favourite line, and that are its own
// piece. Rank adds to the second.
export const starOdds = (rank: number) => ({
  line: 0.3,
  own: 0.02 + 0.013 * rank,
});
export function find(
  level: number,
  luck: number,
  least: number,
  star: { line: number; own: number },
  rank: number,
): Item {
  const odds = starOdds(rank);
  if (Math.random() < odds.own) {
    const i = make(level, luck, Math.max(2, least), owns[star.own].slot);
    i.own = star.own;
    return i;
  }
  if (Math.random() >= odds.line) return make(level, luck, least);
  const at = kinds[star.line].slots,
    i = make(level, luck, least, at[pick(at.length)]);
  if (!i.lines.some((l) => l.k === star.line))
    i.lines[0] = { k: star.line, v: weighted([0.4, 0.38, 0.22]) };
  return i;
}
export function make(level: number, luck = 1, least = 0, slot = pick(3)): Item {
  const rarity = Math.max(least, weighted(rarityOdds(level, luck))),
    lines: Line[] = [];
  while (lines.length < G.lines[rarity])
    lines.push(
      line(
        slot,
        lines.map((l) => l.k),
      ),
    );
  return {
    id: 0,
    slot,
    kind: pick(3),
    rarity,
    lv: level,
    plus: 0,
    fails: 0,
    lines,
    own: -1,
    card: -1,
    spent: [0, 0],
  };
}
// Share this piece adds to its slot's own number.
export const share = (i: Item, plus = i.plus) =>
  (G.base + G.step * Math.min(i.lv, G.top)) *
  G.rarity[i.rarity] *
  (1 + plus * G.forge);
export const plainName = (i: Item) =>
  T.owns[i.own]?.name ?? T.pieces[i.slot][i.kind];
export const title = (i: Item) => plainName(i) + (i.plus ? " +" + i.plus : "");
export const mark = (i?: Item) => (!i || i.plus < 4 ? 0 : i.plus < 7 ? 1 : 2);
export type Worn = (Item | undefined)[];
// Everything lasting that a run needs to know.
export type Kit = {
  damage: number;
  object: number;
  hp: number;
  // Value of each option line, 0 when nobody wears it.
  lines: number[];
  // 0, 1 at +4, 2 at +7 for each slot.
  marks: number[];
  cards: number[];
  // Trade pieces that work for this trade.
  owns: number[];
  worn: Worn;
  level: number;
  path: number;
};
export function kit(worn: Worn = [], level = 0, path = -1): Kit {
  const grow = 1 + G.trade.step * level,
    lines = kinds.map(() => 0),
    of = (slot: number) => (worn[slot] ? share(worn[slot]!) : 0);
  for (const i of worn)
    for (const l of i?.lines ?? []) {
      const v = kinds[l.k].values[l.v];
      // Two of the same line: the better one counts.
      lines[l.k] = !lines[l.k]
        ? v
        : [3, 8].includes(l.k)
          ? Math.min(lines[l.k], v)
          : Math.max(lines[l.k], v);
    }
  return {
    damage: grow + of(0),
    hp: grow + of(1),
    object: grow + of(2),
    lines,
    marks: [0, 1, 2].map((s) => mark(worn[s])),
    cards: worn.flatMap((i) => (i && i.card >= 0 ? [i.card] : [])),
    owns: worn.flatMap((i) =>
      i && owns[i.own]?.trade === path ? [i.own] : [],
    ),
    worn,
    level,
    path,
  };
}
export const bare = kit();
// One number to compare by. 100 is a walker with nothing.
export function power(k: Kit) {
  const lines = k.worn.reduce(
    (n, i) => n + (i?.lines.reduce((m, l) => m + 2 + l.v, 0) ?? 0),
    0,
  );
  return Math.round(
    100 *
      (1 + (k.damage - 1) * 0.75 + (k.object - 1) * 0.35) *
      (1 + (k.hp - 1) * 0.6) +
      lines +
      k.marks.reduce((a, b) => a + b * 3, 0) +
      k.cards.length * 4 +
      k.owns.length * 6,
  );
}
// The kit with this piece on instead of the one in its slot.
export function swapped(k: Kit, item: Item) {
  const worn = [...k.worn],
    old = worn[item.slot];
  // The card moves along, so it never decides the comparison.
  worn[item.slot] = {
    ...item,
    card: item.card >= 0 ? item.card : (old?.card ?? -1),
  };
  return kit(worn, k.level, k.path);
}
// Power after putting this piece on, minus power now.
export const change = (k: Kit, item: Item) =>
  power(swapped(k, item)) - power(k);
// What the player reads: skill damage and object damage in per cent of a walker
// with nothing, health in points.
const units = [100, C.hp, 100];
export const adds = (i?: Item, plus = i?.plus) =>
  i ? Math.round(share(i, plus) * units[i.slot]) : 0;
export const total = (k: Kit, slot: number) =>
  Math.round([k.damage, k.hp, k.object][slot] * units[slot]);
// One thing besides the main number that a piece brings, before and after a
// swap. 0 is "not there". `up` tells whether the walker gains or loses by it.
export type Fact = {
  what: "line" | "own" | "mark" | "card";
  k: number;
  now: number;
  next: number;
  up: number;
};
// Lines where a smaller number is the better one.
export const every = (k: number) => k === 3 || k === 8;
// Everything either piece touches, taken from the two whole kits: a trait that
// another worn piece gives as well is not lost.
export function compare(k: Kit, item: Item): Fact[] {
  const after = swapped(k, item),
    pair = [k.worn[item.slot], after.worn[item.slot]!],
    of = (list: number[], n: number) => Number(list.includes(n)),
    out: Fact[] = [],
    add = (what: Fact["what"], n: number, now: number, next: number) => {
      if (out.some((f) => f.what === what && f.k === n)) return;
      const more = Math.sign(next - now),
        less = what === "line" && every(n) && now && next;
      out.push({ what, k: n, now, next, up: less && more ? -more : more });
    };
  for (const i of pair) {
    if (!i) continue;
    if (i.own >= 0) add("own", i.own, of(k.owns, i.own), of(after.owns, i.own));
    for (const l of i.lines) add("line", l.k, k.lines[l.k], after.lines[l.k]);
    if (mark(i)) add("mark", i.slot, k.marks[i.slot], after.marks[i.slot]);
    if (i.card >= 0)
      add("card", i.card, of(k.cards, i.card), of(after.cards, i.card));
  }
  // Lost, gained, another size, then what stays.
  const order = (f: Fact) => (!f.up ? 3 : !f.next ? 0 : !f.now ? 1 : 2);
  return out.sort((a, b) => order(a) - order(b));
}
// A trait nobody worn gives yet.
export const brings = (k: Kit, item: Item) =>
  compare(k, item).some((f) => f.what !== "card" && !f.now && f.next);
// Better than the worn one in something a player may want, whatever the overall
// power says: a higher main number, or a trait nobody worn gives yet.
export const tempts = (k: Kit, item: Item) =>
  adds(item) > adds(k.worn[item.slot]) || brings(k, item);
// The kit after one more forge level on the piece in this slot.
export const forged = (k: Kit, slot: number) =>
  swapped(k, { ...k.worn[slot]!, plus: k.worn[slot]!.plus + 1 });
// The slot whose piece gives a line. Of two with the same line only the better
// one counts, and of two equal ones the first.
export const giver = (k: Kit, line: number) =>
  k.worn.findIndex((i) =>
    i?.lines.some(
      (l) => l.k === line && kinds[l.k].values[l.v] === k.lines[line],
    ),
  );
// Nothing about this piece is better than the one worn in its slot: not its main
// number, no trait, no size of one, no forge mark, nothing made for any trade.
export const spare = (old: Item | undefined, i: Item) =>
  !!old &&
  old !== i &&
  share(i) <= share(old) &&
  mark(i) <= mark(old) &&
  (i.own < 0 || i.own === old.own) &&
  i.lines.every((l) => old.lines.some((o) => o.k === l.k && o.v >= l.v));
export const chance = (i: Item) =>
  i.plus >= 7 ? 0 : Math.min(100, G.chance[i.plus] + i.fails * G.pity);
export const price = (i: Item): [number, number] =>
  i.plus >= 7 ? [0, 0] : [G.coins[i.plus], G.scrap[i.plus]];
export type Purse = { coins: number; scrap: number };
const pay = (p: Purse, [coins, scrap]: [number, number]) => {
  if (p.coins < coins || p.scrap < scrap) return false;
  p.coins -= coins;
  p.scrap -= scrap;
  return true;
};
// One blow at the anvil. Nothing is ever lost but the coins and scrap.
export function forge(p: Purse, i: Item): "short" | "miss" | "done" | "top" {
  if (i.plus >= 7) return "top";
  const cost = price(i),
    odds = chance(i);
  if (!pay(p, cost)) return "short";
  i.spent = [i.spent[0] + cost[0], i.spent[1] + cost[1]];
  if (Math.random() * 100 >= odds) {
    i.fails++;
    return "miss";
  }
  i.plus++;
  i.fails = 0;
  return "done";
}
export const buildPrice = (level: number): [number, number] => [
  G.build.coins + G.build.coinStep * Math.min(level, G.top),
  Math.round(G.build.scrap + G.build.scrapStep * Math.min(level, G.top)),
];
export function build(p: Purse, slot: number, level: number) {
  if (!pay(p, buildPrice(level))) return;
  return make(level, 1, G.build.least, slot);
}
// Coins and scrap handed back when a piece is taken apart.
export const refund = (i: Item): [number, number] => [
  Math.floor(i.spent[0] * G.refund),
  Math.round(
    G.salvage[i.rarity] *
      (i.own >= 0 ? 2 : 1) *
      (1 + Math.max(0, i.lv - 4) * G.deep),
  ) + Math.floor(i.spent[1] * G.refund),
];
// A new line for one place. The player then keeps either. Locked, the kind
// stays and only the size is rolled again.
export function reroll(
  p: Purse,
  i: Item,
  at: number,
  lock = false,
): Line | undefined {
  if (!i.lines[at] || !pay(p, lock ? G.lock : G.reroll)) return;
  const now = i.lines[at],
    others = i.lines.filter((_, n) => n !== at).map((l) => l.k);
  for (;;) {
    const l = line(i.slot, others);
    if (lock) l.k = now.k;
    if (l.k !== now.k || l.v !== now.v) return l;
  }
}
// Trade experience to a level from 0 to the cap.
export function tradeLevel(xp: number) {
  let n = 0;
  while (n < G.trade.most && xp >= G.trade.need + n * G.trade.more)
    xp -= G.trade.need + n++ * G.trade.more;
  return {
    level: n,
    xp,
    need: n < G.trade.most ? G.trade.need + n * G.trade.more : 0,
  };
}
