// The few pieces every panel is made of: one header, one set of line icons, and
// one info view that always opens and closes in the same corner.
import { bodies } from "./art.ts";
import { T } from "./words.ts";
import { cinderArt, figure, skillArt, thing } from "./instrument.ts";
import { ic, lines } from "./lines.ts";
import { fresh, sign } from "./signs.ts";
export { ic, sign, fresh };
export type Act = () => void;
type Show = (mode: string, html: string, actions: Act[]) => void;
export let show: Show;
export const use = (s: Show) => (show = s);
// Words only a screen reader meets.
export const sr = (text: string) => `<span class="sr">${text}</span>`;
// A picture with a number, and the full meaning for screen readers.
export const chip = (picture: string, value: string | number, label = "") =>
  `<span class="chip" ${label ? `data-hold="text:${label.replace(/"/g, "&quot;")}"` : ""}>${picture}<span>${value}</span>${label ? sr(label) : ""}</span>`;
export const tap = (picture: string, label: string, more = "", look = "") =>
  `<button class="round ${look}" aria-label="${label}" ${more}>${picture}</button>`;
// Skill levels, fog levels and tasks: filled and empty dots.
export const pips = (n: number, most: number, label = "") =>
  `<span class="pips" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${Array.from({ length: most }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
// The word goes once the icon is known. Screen readers always get it.
export const named = (
  key: string,
  picture: string,
  word: string,
  value: string | number = "",
) =>
  `<span class="chip" data-hold="text:${word}">${picture}${value === "" ? "" : `<span>${value}</span>`}${fresh(key) ? `<span>${word}</span>` : sr(word)}</span>`;
// Small button: a picture over one word.
export const tile = (picture: string, word: string, more = "") =>
  `<button ${more.includes("class=") ? "" : 'class="tile"'} ${more}>${picture}<span>${word}</span></button>`;
// Same three places on every panel: back, name, details.
// A dot on the details button says there is something new to read.
export const bar = (title: string, back = true, info = true, dot = false) =>
  `<header class="bar">${back ? tap(sign("action.back"), T.back, "data-back") : "<span></span>"}<h2>${title}</h2>${info ? tap(sign("action.info"), T.info, "data-info", dot ? "dot" : "") : "<span></span>"}</header>`;
export const row = (picture: string, name: string, text: string) =>
  `<section>${picture}<div>${name ? `<strong>${name}</strong>` : ""}<div>${text}</div></div></section>`;
// Everything a panel left out. Closes where it was opened.
export function info(
  title: string,
  body: string,
  back: Act,
  extra: Act[] = [],
) {
  show(
    "info",
    `<article class="panel" role="dialog" aria-label="${title}"><header class="bar"><span></span><h2>${title}</h2>${tap(ic("close"), T.close, "data-back")}</header><div class="scroll">${body}</div></article>`,
    [back, ...extra],
  );
}
// Small pictures the rules name when something is gained.
export function signOf(name: string, size = 24): string {
  if (name === "coin" || name === "scrap" || name === "memory")
    return thing(name);
  if (name.startsWith("skill")) return skillArt(Number(name.slice(5)));
  if (name.startsWith("foe"))
    return figure(bodies[Number(name.slice(3))], 0.75);
  if (name.startsWith("cinder")) return cinderArt(Number(name.slice(6)));
  if (name === "horde") return ic("bell", size);
  if (name.startsWith("street"))
    return ic(["drop", "near", "flame"][Number(name.slice(6))], size);
  if (name.startsWith("stat"))
    return ic(["blade", "bolt", "shield"][Number(name.slice(4))], size);
  return ic(name in lines ? name : "spark", size);
}
// Each trait, by number, and each forge mark, by slot.
export const traitIcon = (k: number, size = 32) =>
  sign(
    "trait." +
      [
        "soot",
        "shards",
        "mark",
        "sparkFire",
        "still",
        "hot",
        "jolt",
        "next",
        "twice",
        "load",
      ][k],
    size,
  );
export const markIcon = (slot: number, size = 24) =>
  size > 24
    ? sign(["slot.tool", "state.shielded", "state.burning"][slot], size)
    : ic(["blade", "shield", "flame"][slot], size);
export const nightSign = (n: number) =>
  sign(
    "night." +
      [
        "closeFog",
        "scissors",
        "leakingPipes",
        "market",
        "oil",
        "crackedMoon",
        "crowded",
        "boots",
      ][n],
  );
// Tonight's change as two pictures with a number: first the cost, then the gain.
export const nightChips = (n: number) => {
  const v: [string, string][] = [
    ["near", "−16%"],
    ["spark", "+10%"],
    ["blade", "+43%"],
    ["spark", "+60%"],
    ["steam", "×2"],
    ["steam", "→ 90"],
    ["heart", "½"],
    ["star", "×2"],
    ["bolt", "+6%"],
    ["flame", "×2"],
    ["giant", "+14%"],
    ["crack", "30%"],
    ["crowd", "+40%"],
    ["star", "×4"],
    ["boot", "−6%"],
    ["shield", T.seconds(6)],
  ];
  const [bad, good] = v.slice(n * 2, n * 2 + 2),
    w = T.nights[n],
    pic = (k: string, tone: string) =>
      k === "star" ? thing("coin") : ic(k, 24, tone);
  return (
    chip(pic(bad[0], "bad"), bad[1], w.bad) +
    chip(pic(good[0], "good"), good[1], w.good)
  );
};
