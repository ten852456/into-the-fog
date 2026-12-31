import { C, setMinutes } from "./config.ts";
import { T } from "./words.ts";
// Story stages, the endless fog after them, and what each one teaches.
export const LAMPS = 0,
  VENTS = 1,
  TRAMS = 2;
export type Idea =
  | "sheet"
  | "paper"
  | "walk"
  | "gear"
  | "scissors"
  | "lamps"
  | "pot"
  | "smith"
  | "umbrella"
  | "memory"
  | "clock"
  | "wake"
  | "iron"
  | "vents"
  | "rune"
  | "branch"
  | "bind"
  | "reroll"
  | "cabinet"
  | "suitcase"
  | "trams"
  | "driver"
  | "street"
  | "glow";
export type Look = 0 | 1 | 2;
// Names are in the text, in the same order.
export const districts = [
  { rule: LAMPS, boss: 3 },
  { rule: VENTS, boss: 4 },
  { rule: TRAMS, boss: 8 },
] as const;
// Ranks of fog for replaying a stage. Each keeps the rules of those before it
// and adds one. Add a row to add a rank.
export const ranks = [
  { health: 1, bite: 1, coins: 1, luck: 1, lv: 0, power: 1 },
  {
    health: 1.12,
    bite: 1.02,
    coins: 1.4,
    luck: 1.4,
    lv: 3,
    power: 1.12,
  },
  {
    health: 1.52,
    bite: 1.1,
    coins: 1.8,
    luck: 1.9,
    lv: 6,
    power: 1.26,
  },
  {
    health: 1.77,
    bite: 1.14,
    coins: 2.3,
    luck: 2.5,
    lv: 9,
    power: 1.42,
  },
  {
    health: 2.06,
    bite: 1.2,
    coins: 2.8,
    luck: 3.2,
    lv: 12,
    power: 1.6,
  },
];
export type Stage = {
  // "1-3" in town, "1-3r2" at rank 2, "e7" in the endless fog.
  key: string;
  // Difficulty step. 0-14 in town, then one more for each floor.
  level: number;
  look: Look;
  rules: number[];
  minutes: number;
  // Enemy number and the share of the stage after which it appears.
  foes: [number, number, number?][];
  // Who walks in each shift, the first of them most. Undefined: they only add up.
  shifts?: number[][];
  boss: number;
  ideas: Idea[];
  // Enemy health, harm done to you, and crowd size against the free mode.
  health: number;
  bite: number;
  crowd: number;
  bossHealth: number;
  // Lasting power this stage expects.
  power: number;
  rank: number;
  // Luck and level of what drops here.
  luck: number;
  lv: number;
  // Boss of another district that walks in halfway, or -1.
  guest: number;
  guestHealth: number;
  floor: number;
};
const plan: {
  ideas: Idea[];
  foes: [number, number, number?][];
  shifts?: number[][];
}[] = [
  // The street changes shift after every horde: some go, others come.
  // Kind, share of the stage it arrives at, and how common it is.
  {
    ideas: ["walk", "scissors"],
    foes: [
      [0, 0],
      [1, 0.25, 0.12],
    ],
  },
  {
    ideas: ["gear", "lamps"],
    foes: [
      [0, 0],
      [1, 0.12],
    ],
  },
  {
    ideas: ["pot", "smith"],
    foes: [
      [0, 0],
      [1, 0.08],
      [2, 0.18],
    ],
    shifts: [
      [0, 1],
      [2, 0],
      [1, 2],
    ],
  },
  {
    ideas: ["umbrella", "memory"],
    foes: [
      [0, 0],
      [5, 0.1],
      [1, 0.25],
    ],
    shifts: [
      [0, 1],
      [5, 0],
      [1, 5],
    ],
  },
  {
    ideas: ["clock", "wake"],
    foes: [
      [0, 0],
      [1, 0.08],
      [2, 0.2],
      [5, 0.35],
    ],
    shifts: [
      [0, 1],
      [2, 0],
      [5, 1],
      [0, 2],
    ],
  },
  {
    ideas: ["iron", "vents"],
    foes: [
      [0, 0],
      [6, 0.08],
      [2, 0.3],
    ],
    shifts: [[0], [6, 0], [2, 6]],
  },
  {
    ideas: ["rune", "branch"],
    foes: [
      [6, 0],
      [1, 0.1],
      [5, 0.25],
    ],
    shifts: [[6], [5, 1], [6, 1]],
  },
  {
    ideas: ["bind", "reroll"],
    foes: [
      [0, 0],
      [6, 0.05],
      [2, 0.12],
      [1, 0.3],
    ],
    shifts: [
      [0, 6],
      [2, 1],
      [6, 1],
    ],
  },
  {
    ideas: ["street", "sheet"],
    foes: [
      [6, 0],
      [5, 0.08],
      [2, 0.2],
      [1, 0.3],
      [9, 0.4],
    ],
    shifts: [
      [6, 2],
      [9, 5],
      [6, 9],
    ],
  },
  {
    ideas: ["cabinet"],
    foes: [
      [0, 0],
      [6, 0.05],
      [1, 0.15],
      [5, 0.3],
      [2, 0.4],
      [9, 0.4],
    ],
    shifts: [
      [0, 6],
      [9, 2],
      [1, 5],
      [6, 9],
    ],
  },
  {
    ideas: ["suitcase", "trams"],
    foes: [
      [0, 0],
      [7, 0.08],
      [1, 0.25],
    ],
    shifts: [[0], [7, 0], [1, 7]],
  },
  {
    ideas: ["glow", "paper"],
    foes: [
      [7, 0],
      [5, 0.1],
      [2, 0.25],
      [10, 0.4],
    ],
    shifts: [
      [7, 5],
      [10, 2],
      [7, 10],
    ],
  },
  {
    ideas: [],
    foes: [
      [1, 0],
      [7, 0.05],
      [6, 0.15],
      [0, 0.3],
      [10, 0.4],
    ],
    shifts: [
      [1, 6],
      [7, 0],
      [10, 1],
    ],
  },
  {
    ideas: [],
    foes: [
      [7, 0],
      [6, 0.08],
      [5, 0.2],
      [2, 0.3],
      [1, 0.4],
      [10, 0.4],
    ],
    shifts: [
      [7, 5],
      [10, 6],
      [2, 7],
    ],
  },
  {
    ideas: ["driver"],
    foes: [
      [0, 0],
      [7, 0.05],
      [1, 0.12],
      [5, 0.25],
      [6, 0.4],
      [10, 0.4],
    ],
    shifts: [
      [0, 7],
      [5, 10],
      [6, 1],
      [7, 10],
    ],
  },
];
// One number for each stage, tuned with `node career.mjs`.
export const scale = {
  health: [
    0.56, 0.56, 0.56, 0.7, 1.24, 1.34, 1.51, 1.51, 1.51, 1.95, 1.95, 1.95, 1.95,
    1.95, 2.33,
  ],
  bite: [
    0.68, 0.7, 0.56, 0.72, 1.05, 0.86, 0.46, 0.56, 0.62, 1.35, 0.47, 0.54, 0.95,
    0.57, 1.18,
  ],
  crowd: [0.8, 0.9, 0.95, 1, 1, 1, 1, 1, 1, 1, 0.92, 0.94, 1, 1, 1],
  boss: [88, 47, 24],
  power: [
    100, 112, 120, 134, 148, 158, 166, 171, 176, 182, 189, 196, 204, 212, 219,
  ],
  // Every endless floor multiplies health and harm by these.
  // Bosses down there share one health, whichever of the three walks in.
  floor: { health: 1.045, bite: 1.02, boss: 1.05, power: 1.022, bossHp: 20000 },
};
export const town = plan.length;
export const keyOf = (level: number) =>
  Math.floor(level / 5) + 1 + "-" + ((level % 5) + 1);
export function levelOf(key: string) {
  const [, d, n, f] = /^(?:(\d)-(\d)|e(\d+))(?:r\d)?$/.exec(key) ?? [];
  return f ? town + Number(f) - 1 : (Number(d) - 1) * 5 + Number(n) - 1;
}
export const validKey = (key: string) =>
  /^([1-3]-[1-5](r[2-9])?|e[1-9]\d{0,3})$/.test(key);
export const rankOf = (key: string) => Number(/r(\d)$/.exec(key)?.[1] ?? 1);
const mixes = [
  [LAMPS, VENTS],
  [VENTS, TRAMS],
  [LAMPS, TRAMS],
  [LAMPS, VENTS, TRAMS],
];
// Someone from the next district who is not already here.
const stranger = (level: number, foes: [number, number, number?][]) =>
  [6, 7, 5, 2, 1].find(
    (id, i) =>
      !foes.some(([k]) => k === id) && (i > 0 || level < 5 || level > 9),
  ) ?? 0;
// Who walks in which shift. Below the last stage any two after any two, and at fog
// level 4 the stranger joins from the second shift on.
function crews(
  level: number,
  floor: number,
  rank: number,
  foes: [number, number, number?][],
) {
  if (floor) {
    const ids = foes.map(([id]) => id);
    return [0, 1, 2, 3].map((i) => [
      ids[(i * 2) % ids.length],
      ids[(i * 2 + 1) % ids.length],
    ]);
  }
  const { shifts } = plan[level];
  return rank > 3 && shifts
    ? shifts.map((s, i) => (i ? [...s, stranger(level, foes)] : s))
    : shifts;
}
export function stage(level: number, wish = 1): Stage {
  const floor = Math.max(0, level - town + 1),
    last = town - 1,
    at = Math.min(level, last),
    n = floor ? (floor - 1) % 5 : level % 5,
    look = (floor ? (floor - 1) % 3 : Math.floor(level / 5)) as Look,
    f = scale.floor,
    // The endless fog climbs by floors instead.
    rank = floor ? 1 : Math.max(1, Math.min(ranks.length, wish)),
    h = ranks[rank - 1],
    boss =
      n === 4
        ? floor
          ? [3, 4, 8][(floor / 5 - 1) % 3]
          : districts[look].boss
        : -1,
    foes: [number, number, number?][] = floor
      ? [0, 1, 2, 5, 6, 7]
          .filter((id) => (id + floor) % 6 !== 0)
          .map((id, i) => [id, i * 0.05])
      : plan[level].foes;
  return {
    key: floor ? "e" + floor : keyOf(level) + (rank > 1 ? "r" + rank : ""),
    level,
    look,
    rules: floor
      ? mixes[(floor - 1) % 4]
      : level || rank > 2
        ? [districts[look].rule]
        : [],
    minutes: n === 4 ? 5 : 3,
    foes:
      rank > 3
        ? [...foes, [stranger(level, foes), 0.15] as [number, number]]
        : foes,
    shifts: crews(level, floor, rank, foes),
    boss,
    guest: rank > 4 ? [4, 8, 3][look] : -1,
    guestHealth: (24000 / C.enemies[[4, 8, 3][look]][0]) * (0.7 + level * 0.06),
    luck: h.luck,
    lv: level + h.lv,
    rank,
    ideas: floor ? [] : plan[level].ideas,
    health: scale.health[at] * f.health ** floor * h.health,
    bite: scale.bite[at] * f.bite ** floor * h.bite,
    crowd: scale.crowd[at],
    // Bosses grow less than the crowd with rank, because time is short.
    bossHealth:
      h.health ** -0.1 *
      (floor && boss >= 0
        ? (f.bossHp / C.enemies[boss][0]) *
          f.boss ** floor *
          // The tram is seldom still enough to hit.
          (boss === 8 ? 0.62 : 1)
        : scale.boss[look]),
    power: Math.round(scale.power[at] * f.power ** floor * h.power),
    floor,
  };
}
// Which idea arrives where. Someone who already knows the free mode keeps
// everything from the first stage.
const arrives = Object.fromEntries(
  plan.flatMap((p, i) => p.ideas.map((k) => [k, i])),
) as Record<Idea, number>;
export const knows = (level: number, idea: Idea) => level >= arrives[idea];
// Sets the shared clock for this stage. Call before making its Run.
export function tune(s?: Stage, minutes = 5) {
  setMinutes(s?.minutes ?? minutes);
  if (!s) return;
  if (s.boss >= 0) C.final = 210;
  // Giants come between the hordes. The first stage has one learner's giant,
  // and its first red circle well before the middle.
  C.elites.at =
    s.level === 0 ? [96, 154] : s.boss >= 0 ? [44, 106, 184] : [42, 96, 154];
  if (s.level === 0) C.steam.start = 68;
  if (s.level === 1) C.steam.start = 50;
}

// What each stage is known for: one trade's favourite option line and one of
// its two own pieces. Every trade has a place in every district.
export type Star = { trade: number; line: number; own: number };
const lines = [
  [0, 5, 4],
  [1, 3, 6],
  [2, 7, 9],
  [8, 9, 7],
  [6, 3, 8],
  [0, 4, 9],
  [8, 2, 6],
  [5, 1, 7],
];
// Trades the player has met. Stages are only known for those.
export const company = { met: [0, 1, 2] };
export function star(level: number): Star {
  const d = Math.floor(level / 5) % 3,
    n = level % 5,
    // The fourth stage of a district belongs to those who joined later.
    later = company.met.filter((i) => i > 2),
    trade =
      n < 3
        ? n
        : n === 3 && later.length
          ? later[d % later.length]
          : n === 4 && later.length > 3
            ? later[(d + 3) % later.length]
            : (d + n) % 3;
  return {
    trade,
    line: lines[trade][d],
    own: trade * 2 + ((d + (n > 2 ? 1 : 0)) % 2),
  };
}
// Two small tasks for each stage, once each, at any rank, counted on a win.
export type Task =
  "whole" | "big" | "meet" | "lamp" | "vent" | "crush" | "boil" | "swift";
export const taskOf = (level: number): Task[] =>
  (
    [
      ["whole", "big"],
      ["lamp", "whole"],
      ["boil", "big"],
      ["lamp", "meet"],
      ["swift", "whole"],
      ["vent", "big"],
      ["meet", "whole"],
      ["boil", "vent"],
      ["big", "vent"],
      ["swift", "vent"],
      ["crush", "whole"],
      ["boil", "crush"],
      ["meet", "crush"],
      ["whole", "crush"],
      ["swift", "crush"],
    ] as Task[][]
  )[level] ?? [];
// What a stage is called, in the language that is on.
export const nameOf = (s: Stage) =>
  s.floor
    ? T.deepFloor(s.floor)
    : T.stage(T.districts[s.look].name, (s.level % 5) + 1);
