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
  ...kept,
  v: 2,
} as Record<string, number | boolean>;
export function apply() {
  put("fogSettings", JSON.stringify(prefs));
  for (const k of ["large", "contrast", "quiet"])
    document.body.classList.toggle(k, !!prefs[k]);
}
apply();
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
    };
  return Object.entries(titles)
    .map(
      ([k, v]) =>
        `<label class="pref">${v}${typeof prefs[k] === "boolean" ? `<input type="checkbox" data-key="${k}" ${prefs[k] ? "checked" : ""}>` : `<input aria-label="${v}" data-key="${k}" type="range" min="${{ speed: 80, ours: 40 }[k] ?? 0}" max="100" step="${{ speed: 10, ours: 30 }[k] ?? 1}" value="${prefs[k]}"><output>${prefs[k]}%</output>`}</label>`,
    )
    .join("");
}
