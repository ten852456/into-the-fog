// The trade cards: our own frame and art from public/, with number and name set
// in our own lettering by the game. One entry a trade, so any count works.
import { arcana } from "./text/arcana.ts";
import { roman, trades } from "./trades.ts";
import { asset } from "./atlas.ts";
import { T } from "./words.ts";
import { company } from "./stages.ts";
// Capitals of 5 by 7 dots, with small feet like old stamped type. Each number is
// one row, read as five bits.
const type: Record<string, number[]> = {
  A: [4, 10, 10, 17, 31, 17, 27],
  B: [30, 9, 9, 14, 9, 9, 30],
  C: [15, 17, 16, 16, 16, 17, 14],
  D: [30, 9, 9, 9, 9, 9, 30],
  E: [31, 9, 8, 14, 8, 9, 31],
  F: [31, 9, 8, 14, 8, 8, 28],
  G: [15, 17, 16, 23, 17, 17, 15],
  H: [27, 17, 17, 31, 17, 17, 27],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 18, 18, 12],
  K: [27, 18, 20, 24, 20, 18, 27],
  L: [28, 8, 8, 8, 8, 9, 31],
  M: [27, 27, 21, 21, 17, 17, 27],
  N: [27, 25, 25, 21, 19, 19, 27],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 9, 9, 14, 8, 8, 28],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 9, 9, 14, 10, 9, 29],
  S: [15, 17, 16, 14, 1, 17, 30],
  T: [31, 21, 4, 4, 4, 4, 14],
  U: [27, 17, 17, 17, 17, 17, 14],
  V: [27, 17, 17, 10, 10, 4, 4],
  W: [27, 17, 17, 21, 21, 27, 10],
  X: [27, 17, 10, 4, 10, 17, 27],
  Y: [27, 17, 10, 4, 4, 4, 14],
  Z: [31, 17, 2, 4, 8, 17, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
};
// A long name is stamped in two lines, broken nearest the middle.
function split(text: string) {
  if (text.length <= 9) return [text];
  const gaps = [...text].flatMap((c, i) => (c === " " ? [i] : []));
  if (!gaps.length) return [text];
  const longer = (i: number) => Math.max(i, text.length - i - 1),
    at = gaps.sort((a, b) => longer(a) - longer(b))[0];
  return [text.slice(0, at), text.slice(at + 1)];
}
// Sized in dots, so the page decides how large one dot is: see --dot.
function lettering(text: string) {
  const lines = split(text.toUpperCase()),
    wide = Math.max(...lines.map((l) => l.length * 6 - 1)),
    high = lines.length * 9 - 2;
  let d = "";
  lines.forEach((line, y) =>
    [...line].forEach((c, x) =>
      type[c]?.forEach((row, j) => {
        for (let i = 0; i < 5; i++)
          if (row & (16 >> i))
            d += `M${(wide - line.length * 6 + 1) / 2 + x * 6 + i} ${y * 9 + j}h1v1h-1z`;
      }),
    ),
  );
  return `<svg aria-hidden="true" viewBox="0 0 ${wide} ${high}" style="width:calc(var(--dot)*${wide});height:calc(var(--dot)*${high})"><path d="${d}" fill="currentColor"/></svg>`;
}
// What a card needs. The checks fill a deck of 22 with these.
export type Face = { path: number; arcana: number; name: string };
export const released = (): Face[] =>
  trades
    .map((t, path) => ({ path, arcana: t.arcana, name: T.trades[path] }))
    .filter(({ path }) => company.met.includes(path))
    .sort((a, b) => a.arcana - b.arcana);
export const nameOfCard = (f: Face) => arcana[f.arcana];
// Side 1 hangs head down. Its number and name stay readable.
export const tarot = (f: Face, side = 0, plates = true) =>
  `<span class="tarot-face ${side ? "reversed" : ""}"><span class="frame-art" style="--focus:${trades[f.path].focus}%"><img src="${asset(trades[f.path].art + ".png")}" width="260" height="390" alt="" decoding="sync"></span>${plates ? `<span class="number">${lettering(roman(f.arcana))}</span><span class="name">${lettering(nameOfCard(f))}</span>` : ""}</span>`;
export const cardOf = (path: number): Face => ({
  path,
  arcana: trades[path].arcana,
  name: T.trades[path],
});
// More cards than fit side by side lie in a fan that is swiped.
export const fanned = (n: number) => n > 8;
// Four stand two by two, five and six three by two, seven and eight four by two.
export const rows = (n: number) =>
  n < 4 || fanned(n)
    ? ""
    : n === 4
      ? "rows"
      : n < 7
        ? "rows three"
        : "rows three eight";
// Each card leans by how far it lies from the middle.
export function fan(box: HTMLElement) {
  const lean = () => {
    const mid = box.scrollLeft + box.clientWidth / 2;
    for (const c of box.children as HTMLCollectionOf<HTMLElement>) {
      const d = Math.max(
        -2.5,
        Math.min(2.5, (c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth),
      );
      c.style.setProperty("--lean", d.toFixed(3));
      c.style.setProperty("--sink", Math.abs(d).toFixed(3));
      c.style.zIndex = String(9 - Math.round(Math.abs(d) * 3));
    }
  };
  box.addEventListener("scroll", lean, { passive: true });
  // A mouse has no swipe, so its wheel turns the fan.
  box.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) box.scrollLeft += e.deltaY;
    },
    { passive: true },
  );
  lean();
}
