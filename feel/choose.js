// For the compare page only: what is picked together, and pasted code.
// Each choice, and the sounds it stands for.
export const sets = {
  Sweep: ["Sweep"],
  Mirror: ["Mirror"],
  Carrier: ["Carrier"],
  Bell: ["Bell"],
  Clock: ["Clock"],
  Lamp: ["Lamp"],
  Weaver: ["Weaver"],
  Undertaker: ["Undertaker"],
  iron: ["iron", "grind"],
  horde: ["toll", "tramp"],
};
// Reads what the designer page copies: zzfx(...[1.2,,90,.01]) with or without
// its wrapping. Numbers only, nothing is ever run. Undefined when it is not one.
export function paste(text) {
  const inside = /\[([^\][]*)\]/.exec(text)?.[1] ?? text.trim(),
    list = inside.split(",").map((v) => v.trim());
  if (list.length > 21 || list.length < 2) return;
  const out = list.map((v) => (v === "" ? undefined : Number(v)));
  if (out.some((v) => v !== undefined && !Number.isFinite(v))) return;
  // A slip of the finger must not freeze the page: times stay short.
  const time = [3, 4, 5, 16, 18].reduce(
    (n, i) => n + Math.max(0, out[i] ?? 0),
    0,
  );
  return time <= 6 ? { level: 1, at: [0], parts: [out] } : undefined;
}
