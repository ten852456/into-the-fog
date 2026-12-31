import { put } from "./store.ts";
import { T } from "./words.ts";
// Settings from older versions are kept. Unreadable ones fall back to defaults.
function stored() {
  try {
    return JSON.parse(localStorage.getItem("fogSettings") || "{}");
  } catch {
    return {};
  }
}
// Volumes changed scale with the new sound, so old ones start from its defaults.
const kept = stored();
if (kept.v !== 2) {
  delete kept.music;
  delete kept.effects;
}
export const prefs = {
  music: 52,
  effects: 74,
  // How strongly our own effects are drawn. Danger is never faded.
  ours: 100,
  large: false,
  contrast: false,
  quiet: false,
  numbers: false,
  // Off-screen arrows to bosses, giants and gifts. The small map shows them too.
  arrows: false,
  speed: 100,
  // Short shakes of the phone.
  touch: true,
  // 0 shows every picture. 1 keeps the phone cool: thirty, with fewer effects.
  pace: 0,
  ...kept,
  v: 2,
} as Record<string, number | boolean>;
export function apply() {
  put("fogSettings", JSON.stringify(prefs));
  for (const k of ["large", "contrast", "quiet"])
    document.body.classList.toggle(k, !!prefs[k]);
}
apply();
if (![0, 1].includes(Number(prefs.pace))) prefs.pace = 0;
// iPhone browsers have no such thing. There it stays silent and is not offered.
const shakes =
  "vibrate" in navigator && matchMedia("(pointer: coarse)").matches;
let shook = 0;
export function buzz(ms: number) {
  if (!shakes || !prefs.touch || performance.now() - shook < 300) return;
  shook = performance.now();
  navigator.vibrate(ms);
}
export function settings() {
  const w = T.settings;
  const {
      music,
      effects,
      ours,
      large,
      contrast,
      quiet,
      numbers,
      arrows,
      speed,
      touch,
    } = w,
    titles: Record<string, string> = {
      music,
      effects,
      ours,
      large,
      contrast,
      quiet,
      numbers,
      arrows,
      speed,
      ...(shakes ? { touch } : {}),
    };
  return Object.entries(titles)
    .map(
      ([k, v]) =>
        `<label class="pref">${v}${typeof prefs[k] === "boolean" ? `<input type="checkbox" data-key="${k}" ${prefs[k] ? "checked" : ""}>` : `<input aria-label="${v}" data-key="${k}" type="range" min="${{ speed: 80, ours: 40 }[k] ?? 0}" max="100" step="${{ speed: 10, ours: 30 }[k] ?? 1}" value="${prefs[k]}"><output>${prefs[k]}%</output>`}</label>`,
    )
    .join("");
}
