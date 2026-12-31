// Pictures for states and numbers, by name. The sheet comes from the icon set
// of its own; a name it does not have yet is drawn as a line icon instead.
import list from "./icon-lab/icons.json";
import url from "./icon-lab/icons.png?no-inline";
import { ic } from "./lines.ts";
import { put } from "./store.ts";
type Cell = { x: number; y: number; size: number };
const cells = list as unknown as Record<string, Cell>;
const sheet = new Image();
sheet.src = url;
// Line icons that stand in until the set has its own.
const spare: Record<string, string> = {
  "state.burning": "flame",
  "state.soot": "steam",
  "state.marked": "near",
  "state.cracked": "crack",
  "state.shielded": "shield",
  "state.slowed": "steam",
  "state.pushed": "arrow",
  "state.stunned": "star",
  "danger.circle": "warn",
  "danger.dash": "warn",
  "danger.scald": "warn",
  "danger.grate": "steam",
  "danger.fall": "warn",
  "danger.boss": "giant",
  "number.health": "heart",
  "number.damage": "blade",
  "number.speed": "boot",
  "number.range": "far",
  "number.area": "near",
  "number.cooldown": "clock",
  "number.defence": "shield",
  "number.sparks": "spark",
  "number.power": "power",
  "number.time": "clock",
  "number.goal": "flag",
  "number.dropChance": "gift",
  "reaction.sootBlast": "flame",
  "reaction.secondCut": "blade",
  "reaction.shatter": "crack",
  "reaction.sootCloud": "steam",
  "reaction.hotGlass": "flame",
  "reaction.brokenWax": "near",
  "night.closeFog": "near",
  "night.scissors": "blade",
  "night.leakingPipes": "steam",
  "night.market": "heart",
  "night.oil": "bolt",
  "night.crackedMoon": "crack",
  "night.crowded": "crowd",
  "night.boots": "boot",
  "task.whole": "heart",
  "task.big": "giant",
  "task.meet": "spark",
  "task.lamp": "flame",
  "task.vent": "steam",
  "task.crush": "crowd",
  "task.boil": "warn",
  "task.swift": "clock",
  "trait.soot": "steam",
  "trait.shards": "crack",
  "trait.mark": "near",
  "trait.sparkFire": "flame",
  "trait.still": "shield",
  "trait.hot": "heart",
  "trait.jolt": "steam",
  "trait.next": "bolt",
  "trait.twice": "again",
  "trait.load": "star",
  "trade.close": "near",
  "trade.defence": "shield",
  "trade.long": "far",
  "trade.wave": "near",
  "trade.lamp": "flame",
  "trade.above": "down",
  "law.lamp": "flame",
  "law.steam": "steam",
  "law.tram": "warn",
  "law.below": "down",
  "rank.twins": "giant",
  "rank.doubleStrike": "bolt",
  "rank.visitor": "crowd",
  "rank.visitingBoss": "crown",
  "slot.tool": "blade",
  "slot.coat": "heart",
  "slot.charm": "star",
  "gear.empty": "plus",
  "action.back": "back",
  "action.info": "info",
  "action.lock": "lock",
  "action.map": "map",
  "action.pause": "pause",
  "action.reroll": "dice",
  "action.settings": "cog",
  "action.forge": "up",
  "action.scrap": "down",
};
// Every drawn size of one picture: the plain key, and the same key with a size
// behind it ("task.big@16"), so a finer set only has to bring its own cells.
const sizes: Record<string, Cell[]> = {};
for (const [key, c] of Object.entries(cells))
  (sizes[key.split("@")[0]] ??= []).push(c);
// The largest drawing that fits the slot, at its own size. Only a full 32 px
// master may be doubled for a big slot. What the set lacks gets a line icon.
export function sign(key: string, size = 32) {
  const c = (sizes[key] ?? [])
      .filter((v) => v.size <= size && v.size * 2 > size)
      .sort((x, y) => y.size - x.size)[0],
    master = cells[key];
  if (size >= 64 && master?.size === 32)
    return `<i aria-hidden="true" class="ico" style="width:64px;height:64px;margin:${(size - 64) / 2}px;background:url(${url}) ${-master.x * 2}px ${-master.y * 2}px/${sheet.width * 2}px"></i>`;
  if (!c) return ic(spare[key] ?? "spark", size);
  return `<i aria-hidden="true" class="ico" style="width:${c.size}px;height:${c.size}px;margin:${(size - c.size) / 2}px;background:url(${url}) ${-c.x}px ${-c.y}px"></i>`;
}
// The small gauge of a state above an enemy, emptying as the state runs out.
export function gauge(
  g: CanvasRenderingContext2D,
  state: string,
  share: number,
  x: number,
  y: number,
) {
  const c =
    cells[`tiny.${state}.${Math.max(0, Math.min(4, Math.ceil(share * 4)))}`];
  if (!c || !sheet.naturalWidth) return;
  const w = c.size;
  g.drawImage(
    sheet,
    c.x,
    c.y,
    c.size,
    c.size,
    Math.round(x - w / 2),
    Math.round(y - w / 2),
    w,
    w,
  );
}
// On a phone the marks near the walker are a step larger: the 16 px drawing in a
// ring that runs out.
export function dial(
  g: CanvasRenderingContext2D,
  state: string,
  share: number,
  x: number,
  y: number,
) {
  const c = cells[`state.${state}@16`];
  if (!c || !sheet.naturalWidth) return;
  const a = Math.round(x),
    b = Math.round(y);
  g.beginPath();
  g.arc(a, b, 10, 0, 7);
  g.fillStyle = "#0b111c";
  g.fill();
  g.drawImage(sheet, c.x, c.y, 16, 16, a - 8, b - 8, 16, 16);
  g.beginPath();
  g.arc(a, b, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
  g.strokeStyle = "#fff1ba";
  g.lineWidth = 2;
  g.stroke();
}
// A word stays beside its icon for the first few meetings only. Counted once
// for each time it comes on screen, not for each redraw.
const seen: Record<string, number> = (() => {
    try {
      return JSON.parse(localStorage.fogSeen || "{}");
    } catch {
      return {};
    }
  })(),
  live: Record<string, { at: number; on: boolean }> = {};
export function fresh(key: string, most = 3) {
  const now = Date.now(),
    v = live[key];
  if (v && now - v.at < 6000) {
    v.at = now;
    return v.on;
  }
  const on = (seen[key] ?? 0) < most;
  live[key] = { at: now, on };
  if (on) {
    seen[key] = (seen[key] ?? 0) + 1;
    put("fogSeen", JSON.stringify(seen));
  }
  return on;
}
