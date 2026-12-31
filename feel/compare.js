// Old or new, sound by sound, then all of them in a fight. A page of its own: the
// game never loads it. Everything is played by the game's own mixer, so its limit
// on voices, its grouping and its quiet under a warning are all in here as well.
import { sound, swap, tune, after, reset, mood } from "../feel.ts";
import { prefs } from "../settings.ts";
import { Run, skill, boss } from "../rules.ts";
import { stage, tune as set } from "../stages.ts";
import { trades } from "../trades.ts";
import { dodge } from "../pilot.mjs";
import { cfg } from "./config.js";
import { made } from "./rich.js";
import { before } from "./old.js";
import { sets, paste } from "./choose.js";
const words = {
  en: {
    other: "ไทย",
    title: "Old or new",
    names: {
      Sweep: "Chimney Sweep attacks",
      Mirror: "Mirror Maker attacks",
      Carrier: "Letter Carrier attacks",
      Bell: "Bell Ringer attacks",
      Clock: "Clockmaker attacks",
      Lamp: "Lamplighter attacks",
      Weaver: "Weaver attacks",
      Undertaker: "Undertaker attacks",
      iron: "Hit on iron",
      horde: "Horde coming",
    },
    old: "Old",
    fresh: "New",
    mine: "Pasted",
    keep: "Keep",
    fight: "In a busy fight",
    start: "Start",
    stop: "Stop",
    allOld: "All old",
    allNew: "All new",
    picks: "My choice",
    music: "Music",
    code: "ZzFX code",
    use: "Use it",
    clear: "Remove",
    bad: "This is not ZzFX code, or it lasts longer than 6 seconds.",
    result: "My choice",
    copy: "Copy",
    copied: "Copied",
    none: "all old",
    who: "Who fights",
  },
  th: {
    other: "English",
    title: "เสียงเก่าหรือใหม่",
    names: {
      Sweep: "คนกวาดปล่องไฟโจมตี",
      Mirror: "ช่างกระจกโจมตี",
      Carrier: "คนส่งจดหมายโจมตี",
      Bell: "คนสั่นระฆังโจมตี",
      Clock: "ช่างนาฬิกาโจมตี",
      Lamp: "คนจุดโคมโจมตี",
      Weaver: "ช่างทอโจมตี",
      Undertaker: "สัปเหร่อโจมตี",
      iron: "ตีโดนเหล็ก",
      horde: "ฝูงใหญ่กำลังมา",
    },
    old: "เก่า",
    fresh: "ใหม่",
    mine: "ที่วางไว้",
    keep: "เลือก",
    fight: "ตอนสู้กันชุลมุน",
    start: "เริ่ม",
    stop: "หยุด",
    allOld: "เก่าหมด",
    allNew: "ใหม่หมด",
    picks: "ที่เลือกไว้",
    music: "เพลง",
    code: "โค้ด ZzFX",
    use: "ใช้เสียงนี้",
    clear: "เอาออก",
    bad: "นี่ไม่ใช่โค้ด ZzFX หรือเสียงยาวเกิน 6 วินาที",
    result: "ที่เลือกไว้",
    copy: "คัดลอก",
    copied: "คัดลอกแล้ว",
    none: "เก่าหมด",
    who: "ใครสู้",
  },
};
const box = document.querySelector("main"),
  store = (() => {
    try {
      return JSON.parse(localStorage.soundPicks || "{}");
    } catch {
      return {};
    }
  })(),
  state = {
    lang: store.lang === "th" ? "th" : "en",
    // For each set: "old", "fresh" or "mine".
    keep: store.keep ?? {},
    code: store.code ?? {},
    music: store.music ?? true,
    fight: "fresh",
    who: store.who ?? 0,
  };
const names = Object.keys(sets),
  isTrade = (n) => names.indexOf(n) < 8,
  W = () => words[state.lang],
  save = () => {
    const { fight, ...rest } = state;
    localStorage.soundPicks = JSON.stringify(rest);
  };
// What the mixer plays from now on. "fresh" is what the game has. A pasted recipe
// stands for the first sound of its set.
const recipes = {},
  other = (id, make) => (recipes[id] ??= make());
let using = "";
function use(choice) {
  const instead = {};
  for (const n of names) {
    const v = choice(n),
      code = state.code[n],
      p = v === "mine" && code && paste(code);
    if (p) instead[sets[n][0]] = other("mine " + code, () => made(p));
    if (v === "old")
      for (const k of sets[n]) instead[k] = other("old " + k, () => before(k));
  }
  const key = JSON.stringify(names.map((n) => [choice(n), state.code[n]]));
  if (key === using) return;
  using = key;
  swap(instead);
}
const alone = (name, which) => use((n) => (n === name ? which : "old"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// The way the game plays each of them.
let playing = 0;
async function hear(name, which) {
  stop();
  const turn = ++playing;
  sound.unlock();
  sound.update("menu");
  tune();
  alone(name, which);
  // Making one takes a moment the first time.
  await wait(sound.idle() ? 30 : 0);
  for (let i = 0; i < 60 && !sound.idle(); i++) await wait(25);
  const go = async (list) => {
    for (const [at, ...what] of list) {
      await wait(at);
      if (turn !== playing) return;
      for (const v of what) sound.play(...v);
    }
  };
  if (isTrade(name)) {
    // Light, middling and heavy, as different skills make it.
    const { light, medium, heavy } = cfg.weights,
      at = (w) => [name, 0, undefined, w.pitch];
    return go([
      [0, at(medium)],
      [520, at(medium)],
      [520, at(light)],
      [420, at(heavy)],
    ]);
  }
  if (name === "iron")
    return go([
      [0, ["iron"], ["grind"]],
      [480, ["iron"], ["grind"]],
      [260, ["iron"], ["grind"], ["thud"]],
    ]);
  return go([
    [0, ["toll"]],
    [1700, ["toll"]],
    [1700, ["toll"]],
    [1500, ["tramp"]],
  ]);
}
// ---- The fight: our real rules, from just before a horde
let run,
  frame = 0,
  last = 0;
function begin() {
  playing++;
  const at = stage(8);
  set(at);
  const path = state.who;
  run = new Run(path, trades[path].skills[0], -1, at);
  run.t = 48;
  run.knows = true;
  run.skills = [...trades[path].skills, 0, 1].map((id) => ({
    ...skill(id),
    l: 2,
  }));
  reset();
  sound.unlock();
  tune();
  last = performance.now();
  frame = requestAnimationFrame(fight);
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (run) {
    run = undefined;
    sound.update("menu");
    draw();
  }
  label();
}
function fight(now) {
  frame = requestAnimationFrame(fight);
  const dt = Math.min(0.05, (now - last) / 1000),
    r = run,
    old = r.hp;
  last = now;
  const { x, y } = dodge(r);
  r.step(dt, x, y);
  after(r);
  sound.update(state.music ? mood(r) : "menu");
  // Said by the game itself, not by feel.ts: the horde and being hurt.
  const o = r.horde;
  if (o) {
    for (const s of [0, 1.7, 3.4])
      if (r.t >= o.warned + s && r.t - dt < o.warned + s) sound.play("toll");
    if (r.t >= o.at && r.t - dt < o.at) sound.play("tramp");
  }
  if (old > r.hp) sound.play("hurt");
  // Nobody falls and no card opens here. After the horde it starts again.
  Object.assign(r, { hp: r.full, xp: 0, queued: 0, embers: 0, cause: "" });
  r.finds.length = r.loot.length = 0;
  draw();
  if (r.t > 76) begin();
}
function draw() {
  const c = box.querySelector("canvas");
  if (!c) return;
  const g = c.getContext("2d"),
    w = (c.width = c.clientWidth * 2),
    h = (c.height = 420);
  if (!run) return;
  g.translate(w / 2 - run.p.x, h / 2 - run.p.y);
  for (const p of run.pools) {
    g.fillStyle = "#ff583655";
    g.beginPath();
    g.arc(p.x, p.y, 60, 0, 7);
    g.fill();
  }
  for (const m of run.mobs) {
    g.fillStyle = m.flash > run.t ? "#fff" : m.lead ? "#ff7952" : "#8fa3b0";
    const s = m.small ? 7 : boss(m.id) ? 26 : 13;
    g.fillRect(m.x - s, m.y - s, s * 2, s * 2);
  }
  g.fillStyle = "#ffce78";
  g.beginPath();
  g.arc(run.p.x, run.p.y, 13, 0, 7);
  g.fill();
}
// ---- The page
const button = (text, act, on, more = "") =>
  `<button data-act="${act}" ${on === undefined ? "" : `aria-pressed="${on}"`} ${more}>${text}</button>`;
const kept = (n) => {
  const v = state.keep[n] ?? "old";
  return v === "mine" && !state.code[n] ? "old" : v;
};
const result = () =>
  names
    .filter((n) => kept(n) !== "old")
    .map((n) => (kept(n) === "mine" ? `${n}=${state.code[n]}` : n))
    .join("\n");
function label() {
  const go = box.querySelector('[data-act="go"]');
  if (go) go.textContent = frame ? W().stop : W().start;
}
function build() {
  const w = W(),
    choices = (n) => ["old", "fresh", ...(state.code[n] ? ["mine"] : [])];
  document.documentElement.lang = state.lang;
  document.title = w.title;
  box.innerHTML = `<header><h1>${w.title}</h1>${button(w.other, "lang")}</header>
${names
  .map(
    (n) => `<section data-name="${n}"><h2>${w.names[n]}</h2>
<div class="row">${choices(n)
      .map((v) => button("▶ " + w[v], "hear:" + v))
      .join("")}</div>
<div class="row keep"><span>${w.keep}</span>${choices(n)
      .map((v) => button(w[v], "keep:" + v, kept(n) === v))
      .join("")}</div>
<details ${state.code[n] ? "open" : ""}><summary>${w.code}</summary><textarea spellcheck="false" autocapitalize="off" aria-label="${w.code}" placeholder="zzfx(...[1.2,,90,.01,.05,.2,4]);">${state.code[n] ?? ""}</textarea><p role="status" hidden>${w.bad}</p><div class="row">${button(w.use, "paste")}${state.code[n] ? button(w.clear, "clear") : ""}</div></details></section>`,
  )
  .join("")}
<section id="fight"><h2>${w.fight}</h2><canvas aria-hidden="true"></canvas>
<div class="row">${button(w.start, "go")}<label><input type="checkbox" ${state.music ? "checked" : ""}>${w.music}</label></div>
<div class="row">${[
    ["old", w.allOld],
    ["fresh", w.allNew],
    ["picks", w.picks],
  ]
    .map(([v, t]) => button(t, "fight:" + v, state.fight === v))
    .join("")}</div>
<p>${w.who}</p><div class="row" style="flex-wrap:wrap">${trades
    .map((t, i) =>
      button(
        w.names[t.feel].replace(/ attacks|โจมตี/, ""),
        "who:" + i,
        state.who === i,
        'style="flex:1 1 40%;min-height:44px"',
      ),
    )
    .join("")}</div></section>
<section><h2>${w.result}</h2><div class="row"><output style="white-space:pre-wrap">${result().replace(/</g, "&lt;") || w.none}</output>${button(w.copy, "copy", undefined, 'style="flex:none"')}</div></section>`;
  label();
  draw();
}
const inFight = () =>
  use((n) => (state.fight === "picks" ? kept(n) : state.fight));
box.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const [act, v] = b.dataset.act.split(":"),
    name = b.closest("section")?.dataset.name;
  if (act === "hear") {
    b.classList.add("hit");
    setTimeout(() => b.classList.remove("hit"), 200);
    return void hear(name, v);
  }
  if (act === "go") {
    if (frame) stop();
    else {
      inFight();
      begin();
    }
    return label();
  }
  if (act === "copy") {
    const text = result() || "old";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Without https the old way still works.
      const t = document.createElement("textarea");
      t.value = text;
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    b.textContent = W().copied;
    return;
  }
  const y = scrollY;
  if (act === "lang") state.lang = state.lang === "en" ? "th" : "en";
  if (act === "keep") state.keep[name] = v;
  if (act === "fight") state.fight = v;
  if (act === "who") state.who = Number(v);
  if (act === "clear") delete state.code[name];
  if (act === "paste") {
    const area = b.closest("details").querySelector("textarea");
    if (!paste(area.value)) {
      b.closest("details").querySelector("p").hidden = false;
      return;
    }
    state.code[name] = area.value.trim();
    state.keep[name] = "mine";
  }
  save();
  build();
  scrollTo(0, y);
  if (act === "paste") hear(name, "mine");
  else if (frame) {
    inFight();
    if (act === "who") {
      cancelAnimationFrame(frame);
      begin();
    }
  }
});
box.addEventListener("change", (e) => {
  if (e.target.type !== "checkbox") return;
  state.music = e.target.checked;
  save();
});
document.addEventListener("visibilitychange", () => document.hidden && stop());
// The volumes of a new player, whatever the game on this device is set to.
Object.assign(prefs, { music: 52, effects: 74 });
build();
