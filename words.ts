import { en, type Words } from "./text/en.ts";
import { th } from "./text/th.ts";
// The one place that knows which language is on. Everything reads T when it
// draws, so a switch shows at once.
export const languages = { en, th };
export type Language = keyof typeof languages;
export let T: Words = en;
export function speak(code: Language) {
  T = languages[code] ?? en;
}
// Names for damage that did not come from a skill: "k3" is a trait, "m0" the
// mark of a slot, "c5" a memory.
export function nameOf(key: string) {
  const n = Number(key.slice(1));
  return key === "street"
    ? T.theStreet
    : ({ k: T.traits, m: T.marks, c: T.memories }[key[0]]?.[n]?.name ?? key);
}
// A skill or a bound engine, which are numbered on after the twelve skills.
export const skillText = (id: number) => T.skills[id] ?? T.engines[id - 100];
