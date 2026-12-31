// Everything of ours that can be met: states, their meetings, runes at work and
// what enemies do. Named only once it has happened.
import { C } from "./config.ts";
import { T } from "./words.ts";
import { engineArt, runeIcon } from "./instrument.ts";
import { sign } from "./signs.ts";
import { company } from "./stages.ts";
export type Entry = { key: string; art: string; name: string; line: string };
const states = ["burning", "soot", "marked", "cracked"],
  meetings = [
    "sootBlast",
    "secondCut",
    "shatter",
    "sootCloud",
    "hotGlass",
    "brokenWax",
  ],
  attacks = [
    "danger.dash",
    "danger.scald",
    "state.burning",
    "state.shielded",
    "danger.grate",
    "law.tram",
    "law.below",
    "danger.boss",
    "danger.circle",
    "danger.fall",
    "danger.circle",
    "state.slowed",
  ];
export const catalog = (): Entry[] => [
  ...T.states.map((v, i) => ({
    key: "s" + i,
    art: sign("state." + states[i]),
    name: v.name,
    line: v.line,
  })),
  ...T.reactions.map((v, i) => ({
    key: "r" + i,
    art: sign("reaction." + meetings[i]),
    name: v.name,
    line: `${v.line}. ${T.words.rest(C.react.rest)}`,
  })),
  ...T.runes.map((name, i) => ({
    key: "n" + i,
    art: runeIcon(i),
    name,
    line: T.runeLines[i],
  })),
  ...T.attackNames.map((v, i) => ({
    key: "a" + i,
    art: sign(attacks[i]),
    name: v[0],
    line: v[1],
  })),
  // Only of trades already met, so nobody is promised.
  ...T.engines.flatMap(([name, does, fault], i) =>
    company.met.includes(C.engines[i].path)
      ? [
          {
            key: "e" + i,
            art: engineArt(i),
            name,
            line: `${does}. ${fault}`,
          },
        ]
      : [],
  ),
];
// A rune on one skill is remembered too, but has no page of its own.
export const nameOfFind = (key: string) => catalog().find((v) => v.key === key);
// Which state each meeting needs. Fire, bell, soot, glass, mark, in that order.
const needs = [
  [0, 2],
  [4, 3],
  [3, 1],
  [2, 2],
  [0, 3],
  [4, 2],
];
// What has already happened with this skill, as plain facts.
export function metWith(id: number, known: Set<string>): string[] {
  const touch = C.touch[id];
  return [
    ...C.fits[id]
      .filter((x) => known.has(`p${id}-${x}`))
      .map((x) => `${T.runes[x]}: ${T.fits[id][x]}`),
    ...needs.flatMap((pair, i) =>
      pair.includes(touch) && known.has("r" + i)
        ? [`${T.reactions[i].name}: ${T.reactions[i].line}`]
        : [],
    ),
  ];
}
