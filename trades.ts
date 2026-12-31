// Everything that makes one trade different, except its numbers (config.ts), its
// words (text/) and what its object does (objects.ts). A new trade is one more
// entry here, in the same place as in those three.
export type Trade = {
  // Its card: the number and name of one of the 22 old cards.
  arcana: number;
  // public/<art>.png is the card, public/portrait-<art>-*.png the figure.
  art: string;
  // Where the figure stands in the art, in per cent from the left. Tall cards
  // show the part around it.
  focus: number;
  // Pixel pictures: the object, the tool that swings, and the walker holding it.
  tool: string;
  swing: string;
  hero: string;
  // Its own three skills. The first is there from the start.
  skills: number[];
  // The state that first skill brings, as a key of found.ts.
  proves: string;
  tint: string;
  // How it fights, as one sign.
  reach:
    | "trade.close"
    | "trade.defence"
    | "trade.long"
    | "trade.wave"
    | "trade.lamp"
    | "trade.above";
  // Stage whose first clear brings this trade, counted from 0. Without one it is
  // there from the start.
  after?: number;
  // The fog level that clear has to be at. 1 when it is not said.
  fog?: number;
  // Which way its blows sound and feel. See feel/.
  feel:
    | "Sweep"
    | "Mirror"
    | "Carrier"
    | "Bell"
    | "Clock"
    | "Lamp"
    | "Weaver"
    | "Undertaker";
  // Aura around the walker: clip, bright and soft colour.
  aura: [string, string, string];
};
export const trades: Trade[] = [
  {
    arcana: 16,
    art: "sweep",
    focus: 48,
    tool: "furnace",
    swing: "brush",
    hero: "sweep.empty",
    skills: [3, 4, 5],
    proves: "s1",
    tint: "#f0d59a",
    reach: "trade.close",
    feel: "Sweep",
    aura: ["ember", "#fff1ba", "#e9d9a088"],
  },
  {
    arcana: 18,
    art: "mirror",
    focus: 22,
    tool: "mirror",
    swing: "mirror",
    hero: "mirror.ready",
    skills: [6, 7, 8],
    proves: "s3",
    tint: "#86cfc4",
    reach: "trade.defence",
    feel: "Mirror",
    aura: ["shard", "#c2dfc3", "#88b6ab88"],
  },
  {
    arcana: 0,
    art: "carrier",
    focus: 48,
    tool: "stamp",
    swing: "letter",
    hero: "carrier.idle",
    skills: [9, 10, 11],
    proves: "s2",
    tint: "#cfe3a4",
    reach: "trade.long",
    feel: "Carrier",
    aura: ["seal", "#86eee0", "#3fa79c77"],
  },
  {
    arcana: 20,
    art: "bell",
    focus: 50,
    tool: "handbell",
    swing: "handbell",
    hero: "bell",
    skills: [12, 13, 14],
    proves: "s3",
    tint: "#f2b36b",
    reach: "trade.wave",
    after: 9,
    feel: "Bell",
    aura: ["wave", "#ffe0a3", "#e0a45a77"],
  },
  {
    arcana: 10,
    art: "clock",
    focus: 46,
    tool: "watch",
    swing: "tick",
    // The plain walker stands in until sprites.png has this one.
    hero: "clock",
    skills: [15, 16, 17],
    proves: "s2",
    tint: "#9fc4e8",
    reach: "trade.close",
    after: 4,
    feel: "Clock",
    aura: ["mirror", "#d7ecff", "#6f9cc877"],
  },
  {
    arcana: 9,
    art: "lamp",
    focus: 50,
    tool: "pole",
    swing: "pole",
    // The plain walker stands in until sprites.png has this one.
    hero: "lamp",
    skills: [18, 19, 20],
    proves: "s0",
    tint: "#ffb35c",
    reach: "trade.lamp",
    after: 14,
    feel: "Lamp",
    aura: ["ember", "#ffe0a3", "#ff9a4a66"],
  },
  {
    arcana: 12,
    art: "weaver",
    focus: 46,
    tool: "shuttle",
    swing: "shuttle",
    // The plain walker stands in until sprites.png has this one.
    hero: "weaver",
    skills: [21, 22, 23],
    proves: "s2",
    tint: "#d99aa0",
    reach: "trade.above",
    after: 4,
    fog: 3,
    feel: "Weaver",
    aura: ["seal", "#f3d3d3", "#b5656a77"],
  },
  {
    arcana: 13,
    art: "undertaker",
    focus: 44,
    tool: "coffin",
    swing: "spade",
    // The plain walker stands in until sprites.png has this one.
    hero: "undertaker",
    skills: [24, 25, 26],
    proves: "s1",
    tint: "#a9b4b0",
    reach: "trade.close",
    after: 9,
    fog: 3,
    feel: "Undertaker",
    aura: ["soot", "#dfe6e2", "#7d8f9877"],
  },
];
// Skills every trade can learn.
export const shared = [0, 1, 2];
export const skillsOf = (path: number) => trades[path]?.skills ?? [];
export const firstSkill = (path: number) => skillsOf(path)[0] ?? 0;
export const roman = (n: number) => {
  if (!n) return "0";
  let out = "";
  for (const [v, s] of [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ] as const)
    for (; n >= v; n -= v) out += s;
  return out;
};
