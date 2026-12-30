// Settings from older versions are kept. Unreadable ones fall back to defaults.
function stored() {
  try {
    return JSON.parse(localStorage.getItem("fogSettings") || "{}");
  } catch {
    return {};
  }
}
export const prefs = {
  music: 16,
  effects: 50,
  large: false,
  contrast: false,
  quiet: false,
  numbers: false,
  speed: 100,
  ...stored(),
} as Record<string, number | boolean>;
export function apply() {
  localStorage.fogSettings = JSON.stringify(prefs);
  for (const k of ["large", "contrast", "quiet"])
    document.body.classList.toggle(k, !!prefs[k]);
}
apply();
export function settings() {
  const titles: Record<string, string> = {
    music: "เพลง",
    effects: "เสียงเอฟเฟกต์",
    large: "ตัวอักษรใหญ่",
    contrast: "เพิ่มความคมชัด",
    quiet: "ลดแสงวาบและการสั่น",
    numbers: "แสดงความเสียหาย",
    speed: "ความเร็วเกม",
  };
  return Object.entries(titles)
    .map(
      ([k, v]) =>
        `<label class="pref">${v}${typeof prefs[k] === "boolean" ? `<input type="checkbox" data-key="${k}" ${prefs[k] ? "checked" : ""}>` : `<input aria-label="${v}" data-key="${k}" type="range" min="${k === "speed" ? 80 : 0}" max="100" step="${k === "speed" ? 10 : 1}" value="${prefs[k]}"><output>${prefs[k]}%</output>`}</label>`,
    )
    .join("");
}
