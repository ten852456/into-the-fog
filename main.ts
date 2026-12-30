import { icon, tool, bust, face, chart, pointers, demo } from "./instrument.ts";
import { prefs, apply, settings } from "./settings.ts";
import { asset, cards as deck, load } from "./atlas.ts";
import Phaser from "phaser";
import "./style.css";
import {
  Run,
  reward,
  profile,
  refusal,
  type Card,
  type Skill,
} from "./rules.ts";
import * as saves from "./save.ts";
import { C, setMinutes } from "./config.ts";
import { field, title, warm } from "./art.ts";
// Add ?minutes=3 to the address to feel a shorter run.
const wish = Number(new URLSearchParams(location.search).get("minutes"));
if (wish >= 2 && wish <= 8 && wish !== C.duration / 60) setMinutes(wish);
let music: GainNode | undefined;
const save = saves.load();
document.title = C.title.th + " • " + C.title.en;
const main = document.querySelector("main")!,
  hud = document.querySelector<HTMLElement>("#hud")!;
let r = new Run(),
  mode = "title",
  keys = new Set<string>(),
  drag: number[] | undefined,
  ac: AudioContext | undefined;
const time = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
// Breath-like bandpass noise, no voice recording.
function whisper() {
  if (!ac) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate),
    samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const u = i / samples.length;
    samples[i] =
      ((Math.random() - 0.5) *
        Math.sin(Math.PI * u) ** 2 *
        (0.5 + 0.4 * Math.sin(16 * u)) *
        0.18 *
        Number(prefs.effects)) /
      100;
  }
  const source = ac.createBufferSource(),
    filter = ac.createBiquadFilter();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 2450;
  filter.frequency.exponentialRampToValueAtTime(540, ac.currentTime + 1.5);
  source.connect(filter).connect(ac.destination);
  source.start();
}
function tone(f: number) {
  if (!ac) return;
  const o = ac.createOscillator(),
    a = ac.createGain();
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(f * 0.42, ac.currentTime + 0.13);
  if (!prefs.effects) return;
  a.gain.value = (0.044 * Number(prefs.effects)) / 100;
  a.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.15);
  o.connect(a).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + 0.16);
}
// Rising notes for a jump in power. Each kind has its own tune.
function fanfare(key: string) {
  const tune = {
    wake: [330, 494, 659],
    branch: [262, 392, 523, 784],
    awaken: [294, 440, 587, 880, 1175],
    cap: [523, 659, 784],
  }[key];
  if (!ac || !tune || !prefs.effects) return;
  tune.forEach((f, i) => {
    const o = ac!.createOscillator(),
      a = ac!.createGain(),
      at = ac!.currentTime + i * 0.085;
    o.type = "triangle";
    o.frequency.value = f;
    a.gain.setValueAtTime(0, at);
    a.gain.linearRampToValueAtTime(
      (0.09 * Number(prefs.effects)) / 100,
      at + 0.02,
    );
    a.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
    o.connect(a).connect(ac!.destination);
    o.start(at);
    o.stop(at + 0.75);
  });
}
function show(m: string, html = "", actions: (() => void)[] = []) {
  mode = m;
  gauge.hidden = ["title", "credits", "end", "trade", "shop"].includes(m);
  drag = undefined;
  hud.hidden = m !== "play";
  main.className = m;
  main.innerHTML = html;
  if (m !== "play")
    main
      .querySelector<HTMLElement>("button,input")
      ?.focus({ preventScroll: true });
  main.querySelectorAll("button").forEach(
    (b, i) =>
      (b.onclick = () => {
        tone(630);
        actions[i]();
      }),
  );
}
function offer() {
  const screens: Record<string, () => void> = {
    branch,
    risk,
    rune,
    awaken,
    level,
  };
  screens[r.decision]?.();
}
function play() {
  if (r.decision) {
    offer();
    return;
  }
  show("play");
  status();
}
function start(path: number, skill: number) {
  tutorial = replay || !localStorage.guided;
  replay = false;
  localStorage.guided = "1";
  step = 0;
  stamp = 0;
  mapAt = -1;
  skillKey = "";
  was = 0;
  gauge.classList.remove("full", "near");
  ac ??= new AudioContext();
  void ac.resume();
  if (!music) {
    music = ac.createGain();
    music.gain.value = Number(prefs.music) * 0.00042;
    music.connect(ac.destination);
    for (const hz of [73.4, 110.4, 147.2]) {
      const osc = ac.createOscillator(),
        mod = ac.createOscillator(),
        amp = ac.createGain(),
        depth = ac.createGain();
      osc.frequency.value = hz;
      mod.frequency.value = hz / 1400;
      depth.gain.value = 0.33;
      amp.gain.value = 0.36;
      mod.connect(depth).connect(amp.gain);
      osc.connect(amp).connect(music);
      mod.start();
      osc.start();
    }
  }
  whisper();
  r = new Run(path, skill, saves.roll(save));
  save.last = path;
  saves.keep(save);
  lastSeen = 0;
  lastFlare = 0;
  lastReward = 0;
  play();
}
function credits() {
  show(
    "credits",
    "<article><h2>เครดิต</h2><p>เกมนี้ทำขึ้นเพื่อเล่นกันเอง ไม่แสวงหารายได้ ไม่มีการขายหรือโฆษณา ตัวละคร โลก ภาพ และระบบเป็นงานต้นฉบับ ได้แรงบันดาลใจด้านบรรยากาศจากนิยายแนวลึกลับยุคตะเกียงแก๊ส เช่น Lord of the Mysteries และไม่มีความเกี่ยวข้องกับผู้สร้างหรือเจ้าของสิทธิ์</p><p><small>ฉากบนการ์ดอาชีพและภาพตัวละครใหญ่สร้างด้วย AI สร้างภาพ กรอบการ์ด ภาพอื่น และเสียงทั้งหมดสร้างด้วยโค้ด</small></p><button>กลับหน้าหลัก</button></article>",
    [home],
  );
}
function home() {
  show(
    "title",
    `<header><small>✦　 ${C.title.en.toUpperCase().split("").join(" ").replaceAll("   ", "　")}　 ✦</small><h1>${C.title.th}</h1><p>เสียงกระซิบในหมอก เรียกของที่ถูกลืมให้ตื่น</p></header>
<footer><button>เริ่มเดินทาง　›</button><p>ลากเพื่อเดิน หรือใช้ WASD / ลูกศร · โจมตีอัตโนมัติ</p><small>สถิติสูงสุด　${save.best} ตัว　 •　 ${save.coins} เหรียญ　 •　 ${time(C.duration)} นาที</small></footer><button id="replay">สอนเล่น</button><button id="credits">เครดิต</button>`,
    [
      () => trade(),
      () => {
        replay = true;
        trade();
      },
      credits,
    ],
  );
}
let replay = false;
const tint = ["#eca557", "#88b6ab", "#ff7952"];
function night(i: number) {
  const n = C.nights[i];
  return n
    ? `<div class="night"><span>เหตุประจำคืน</span> <strong>${n.name}</strong><div class="bad">▼ ${n.bad}</div><div class="good">▲ ${n.good}</div></div>`
    : "";
}
function best(key: string) {
  const b = save.records[key];
  return b
    ? `ชนะ ${b.wins}/${b.runs} · ${time(b.time)} · ${b.kills} ตัว`
    : "ยังไม่เคยลอง";
}
// Everything about a run is decided here, before the clock starts.
function trade(path = save.last, first = saves.firstStart(path), note = "") {
  const tonight = saves.roll(save),
    thing = C.relics[path];
  save.last = path;
  saves.keep(save);
  const action = C.skills[first][1];
  show(
    "trade",
    `<article style="--c:${tint[path]}"><h2>คืนนี้คุณเป็นใคร</h2>${night(tonight)}
 <div class="deck">${C.paths
   .map(
     (p, i) =>
       `<button class="card pickTrade" aria-pressed="${i === path}" style="--c:${tint[i]}"><img src="${asset(deck[i] + ".png")}" width="260" height="390" alt=""><strong>${p}</strong></button>`,
   )
   .join("")}</div>
 <div class="who">${bust(path)}<div class="about"><strong>${C.paths[path]}</strong><div>${C.playstyle[path].replace(" · ", "<br>")}</div>
 <div class="line">${tool(path)} <b>${thing.name}</b><br>${thing.line}</div></div></div>
 <div class="records"><span>สถิติ</span> ${best(String(path))}<br><small>${C.branches[
   path
 ]
   .map((b, i) => {
     const v = save.records[path + "." + i];
     return b.name + (v ? ` ชนะ ${v.wins}/${v.runs}` : " ยังไม่ลอง");
   })
   .join(" · ")}</small></div>
 <div class="starts"><small>สกิลเริ่มต้น · ${action}</small><div>${saves
   .starts(path)
   .map(
     (id) =>
       `<button class="sub" aria-pressed="${id === first}">${icon(id)} ${C.skills[id][0]}${saves.owned(save, id) ? "" : `<span class="price">${C.startCost} เหรียญ</span>`}</button>`,
   )
   .join("")}</div></div>
 <div class="note" role="status">${note}</div>
 <div class="go"><button class="sub">กลับ</button><button class="sub">ร้าน · ${save.coins} เหรียญ</button><button class="main">ออกเดินทาง ›</button></div></article>`,
    [
      ...C.paths.map((_, i) => () => trade(i)),
      ...saves.starts(path).map((id) => () => {
        if (saves.owned(save, id)) return trade(path, id);
        if (saves.buy(save, "starts", id))
          return trade(path, id, "ปลดล็อก " + C.skills[id][0] + " แล้ว");
        trade(path, first, `ยังขาดอีก ${C.startCost - save.coins} เหรียญ`);
      }),
      home,
      shop,
      () => {
        start(path, first);
      },
    ],
  );
  main.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true });
}
// Coins buy new nights here and new starting skills on the trade screen.
function shop() {
  const list = C.nights.flatMap((n, i) => (n.cost ? [i] : []));
  show(
    "shop",
    `<article><h2>ร้านของแปลก</h2><div>คุณมี ${save.coins} เหรียญ</div><p>ซื้อเหตุประจำคืนใหม่ให้สุ่มเจอ<br>ของในร้านเพิ่มความหลากหลาย ไม่เพิ่มพลังถาวร</p>${list
      .map((i) => {
        const n = C.nights[i],
          have = save.nights.includes(i),
          short = n.cost! - save.coins;
        return `<button class="card" ${have || short > 0 ? "disabled" : ""}><strong>${n.name}</strong><em>${have ? "มีแล้ว" : short > 0 ? "ขาดอีก " + short : n.cost + " เหรียญ"}</em><div class="bad">▼ ${n.bad}</div><div class="good">▲ ${n.good}</div></button>`;
      })
      .join("")}<button>กลับ</button></article>`,
    [
      ...list.map((i) => () => {
        saves.buy(save, "nights", i);
        saves.keep(save);
        shop();
      }),
      () => trade(),
    ],
  );
}
function build() {
  const b = C.branches[r.path]?.[r.branch];
  return `<div class="build"><strong>${C.paths[r.path] ?? ""}</strong><div>${b ? "ทาง" + b.name : "เลือกทางหลังชนะนาฬิกา"}</div></div>`;
}
type Option = {
  html: string;
  act: () => void;
  // Shows the skill before and after this rune.
  preview?: [Skill, number];
  color?: string;
};
// One layout for every choice made during a run.
function choose(head: string, tip: string, list: Option[], extra = "") {
  whisper();
  tone(940);
  show(
    "choose",
    `<article class="picks">${extra}<h2>${head}</h2><div>${tip}</div>${list
      .map(
        (o) =>
          `<button class="card pick" ${o.color ? `style="--c:${o.color}"` : ""}>${o.html}${o.preview ? '<canvas class="demo" width="640" height="144"></canvas>' : ""}</button>`,
      )
      .join("")}</article>`,
    list.map((o) => () => {
      o.act();
      tutorial = false;
      updateGauge();
      play();
    }),
  );
  const shown = list.flatMap((o) => (o.preview ? [o.preview] : []));
  main
    .querySelectorAll<HTMLCanvasElement>(".demo")
    .forEach((canvas, i) => demo(canvas, r.path, ...shown[i]));
}
const kind = (id: number, text: string) =>
  `<span class="kind">${icon(id)} ${text}</span>`;
function armor(n: number) {
  const pct = Math.abs(Math.round(100 - 100 / (1 + n)));
  return pct
    ? `<div class="${n > 0 ? "good" : "bad"}">${n > 0 ? "▲" : "▼"} รับความเสียหาย${n > 0 ? "น้อยลง" : "มากขึ้น"} ${pct}%</div>`
    : "";
}
function branch() {
  choose(
    "เลือกทางของคุณ",
    "นาฬิกาหยุดเดิน · เปิดช่องสกิลที่ " + C.slots,
    C.branches[r.path].map((b, i) => ({
      color: tint[r.path],
      html: `${kind(3 + r.path * 3 + i, "ทางที่ " + (i + 1))}<strong>${b.name}</strong><div>${b.line}</div><small>${b.gain}</small>${armor(C.branchArmor[r.path][i])}`,
      act: () => void r.choosePath(i),
    })),
    face(r.path),
  );
}
function risk() {
  const x = C.risk;
  choose(x.name, "รับหรือไม่รับก็ได้ · มีครั้งเดียว", [
    {
      color: "#ff7952",
      html: `${kind(21, "รับข้อเสนอ")}<strong>แลกชีวิตกับรูน</strong><div class="bad">▼ เสียชีวิต ${x.pain} ทันที และตัวถือรูนโผล่มา 1 ตัว</div><div class="good">▲ ได้ ${x.coins} เหรียญ และรูนเมื่อกำจัดตัวนั้น</div>`,
      act: () => r.answer(true),
    },
    {
      html: `${kind(22, "เดินต่อ")}<strong>ไม่รับ</strong><div>ไม่มีอะไรเปลี่ยน</div>`,
      act: () => r.answer(false),
    },
  ]);
}
function rune() {
  choose(
    "ได้รูน · เลือก 1 ชิ้น",
    "รูนเปลี่ยนวิธีใช้สกิล · สกิลละ 1 รูน",
    r.runeCards().map(({ s, i }) => ({
      html: `${kind(12 + i, C.runes[i])}<strong>ให้ ${C.skills[s.id][0]}</strong><div>${C.fits[s.id][i]}</div><small>${C.effects[i]}</small><span class="compare"><span>ก่อนใส่</span><span>หลังใส่</span></span>`,
      act: () => void r.engrave(s, i),
      preview: [s, i] as [Skill, number],
    })),
  );
}
function awaken() {
  choose(
    "สกิลพร้อมตื่น",
    "ปลุกได้ 1 สกิลต่อรอบ · ต้องระดับ 3 และมีรูน",
    r.sleepers.map((s) => ({
      color: "#ffe499",
      html: `${kind(s.id, C.skills[s.id][0])}<strong>${C.awakenings[s.id][0]}</strong><div>${C.awakenings[s.id][1]}</div>`,
      act: () => void r.wakeSkill(s),
    })),
  );
}
function level() {
  const done = !r.unfinished;
  choose(
    r.queued > 1
      ? "รับการ์ด " + r.queued + " ใบ · เลือกทีละใบ"
      : "เลเวล " + r.level,
    done
      ? "สกิลครบแล้ว · เลือกของแถม 1 อย่าง"
      : r.waiting
        ? "ระดับสุดท้ายเปิดเวลา " + time(C.awaken)
        : tutorial
          ? "เลเวลเพิ่มแล้ว · เลือกการ์ด 1 ใบ"
          : "เลือก 1 ใบ · ฟื้นชีวิต " + C.heal * r.night("heal"),
    r.cards().map((c) => ({ html: cardFace(c), act: () => void r.take(c) })),
  );
}
function cardFace(c: Card) {
  const card = (
    id: number,
    type: string,
    name: string,
    desc: string,
    more: string,
  ) =>
    `${kind(id, type)}<strong>${name}</strong><div>${desc}</div><small>${more}</small>`;
  if (c.kind === "new" || c.kind === "up") {
    const [name, desc, change] = C.skills[c.id],
      s = r.skills.find((s) => s.id === c.id);
    if (!s) return card(c.id, "สกิลใหม่", name, desc, "ระดับ 3 · " + change);
    const power = (s: Skill) =>
      Math.round(profile(s).damage * (1 + C.powerStep * r.stats[0]));
    return card(
      c.id,
      "อัปเกรด",
      name + " ระดับ " + (s.l + 1),
      desc + " · แรง " + power(s) + " → " + power({ ...s, l: s.l + 1 }),
      "ระดับ 3 · " + change,
    );
  }
  if (c.kind === "stat") {
    const i = c.id,
      factor = [C.powerStep, C.speedStep, C.armorStep][i],
      pct = (n: number) =>
        Math.round(100 * (i === 2 ? 1 - 1 / (1 + n * factor) : n * factor)) +
        "%",
      n = r.stats[i];
    return card(
      18 + i,
      "ค่าพลัง",
      C.stats[i] + " " + (n + 1) + "/" + C.statCap,
      ["โจมตีแรงขึ้นทุกสกิล", "เดินเร็วขึ้นเพื่อหลบศัตรู", "ลดความเสียหายที่ได้รับ"][i],
      ["พลังโจมตี", "ความเร็ว", "ป้องกัน"][i] + " " + pct(n) + " → " + pct(n + 1),
    );
  }
  if (c.kind === "heal")
    return card(
      21,
      "ของแถม",
      "ยาอุ่น",
      "ฟื้นชีวิต " + C.spare.heal * r.night("heal"),
      "ใช้ทันที",
    );
  if (c.kind === "coins")
    return card(
      24,
      "ของแถม",
      "ถุงเหรียญ",
      "ได้ " + C.spare.coins * r.night("coins") + " เหรียญ",
      "เก็บไว้ใช้หลังจบรอบ",
    );
  return card(
    20,
    "ของแถม",
    "โล่ชั่วคราว",
    "ไม่เสียชีวิตเลย " + C.spare.shield + " วิ",
    "เริ่มทันทีที่เล่นต่อ",
  );
}
function explain(s: Skill) {
  const [name, action, change] = C.skills[s.id];
  return `<section>${icon(s.id)} <strong>${s.awake ? C.awakenings[s.id][0] : name} · ระดับ ${s.l}</strong><div>${action} ทุก ${r.interval(s).toFixed(1)} วิ</div><small>ระดับ 3 · ${change}</small>
 ${s.awake ? "<div>ตื่นแล้ว · " + C.awakenings[s.id][1] + "</div>" : ""}
 ${s.r.map((i) => "<div>" + icon(12 + i, 24) + " " + C.runes[i] + " · " + C.fits[s.id][i] + "</div>").join("")}</section>`;
}
// Current state of the main trade's object, in words short enough for the HUD.
function relicState(): [string, number, boolean] {
  if (r.path === 0)
    return r.fullAt
      ? ["เต็ม!", 1, true]
      : [r.charge + "/" + r.furnaceNeed, r.charge / r.furnaceNeed, false];
  if (r.path === 1)
    return r.echo?.strong
      ? ["เงาแรงมา", 1, true]
      : r.t >= r.readyAt
        ? ["พร้อมกัน", 1, true]
        : [
            Math.ceil(r.readyAt - r.t) + " วิ",
            1 - (r.readyAt - r.t) / r.blockEvery,
            false,
          ];
  return [
    r.rank >= r.rankCap ? "แรงสุด" : "แรง +" + r.rank,
    r.rank / r.rankCap,
    !!r.marked,
  ];
}
function relicText() {
  const { name, line, woke } = C.relics[r.path],
    b = C.branches[r.path][r.branch];
  return `<section>${tool(r.path)} <strong>${name} · ${relicState()[0]}</strong><div>${line}</div><small>${r.woken ? "ตื่นแล้ว · " + woke : "ตื่นเวลา " + time(C.wake) + " · " + woke}</small>${b ? `<div>ทาง${b.name} · ${b.line}</div>` : ""}</section>`;
}
function relicView() {
  const m = C.mirror,
    s = C.stamp;
  show(
    "info",
    `<article>${face(r.path)}${relicText()}<p>${
      [
        `เก็บเขม่าจากศัตรูที่ตายใกล้ตัว ${r.furnaceNeed} ตัว<br>เต็มแล้วระเบิดและทำให้เปื้อนเขม่า`,
        `เงาช้ากว่าคุณ ${m.lag} วิ ฟาดเป็นวงกว้างทุก ${m.swing} วิ<br>แรงขึ้น ${Math.round(m.level * 100)}% ต่อเลเวล<br>กันได้ 1 ครั้งทุก ${r.blockEvery} วิ แล้วเงาฟาดแรง ${m.block} เท่า`,
        `ตีทุก ${s.every} วิ · แรงขึ้น ${Math.round(s.grow * 100)}% ทุกครั้งที่ย้าย<br>สูงสุด ${r.rankCap} ขั้น`,
      ][r.path]
    }</p><p>ทำงานเอง ไม่ต้องกด</p><button>เล่นต่อ</button></article>`,
    [play],
  );
}
function pause() {
  if (mode === "pause") return play();
  if (mode !== "play") return;
  show(
    "pause",
    `<article><h2>พักเกม · ${time(r.t)}</h2>
 <div class="who">${bust(r.path)}<div class="about">${build()}<div class="line">${C.nights[r.tonight]?.name ?? ""}<div class="bad">▼ ${C.nights[r.tonight]?.bad ?? "-"}</div><div class="good">▲ ${C.nights[r.tonight]?.good ?? "-"}</div></div>
 <div class="line">${C.stats.map((n, i) => n + " " + r.stats[i] + "/" + C.statCap).join("<br>")}</div></div></div>
 <div class="scroll">${relicText()}<small>แตะสกิลเพื่อดูผลและรูน</small>${r.skills
   .map(
     (s) =>
       `<details><summary>${icon(s.id)} ${C.skills[s.id][0]} · ระดับ ${s.l}${s.r.length ? " · " + C.runes[s.r[0]] : " · ยังไม่มีรูน"}${s.awake ? " · ตื่น" : ""}</summary>${explain(s)}</details>`,
   )
   .join("")}</div>
 <div class="go"><button class="main">เล่นต่อ</button><button class="sub">สมุดคำ</button><button class="sub">แผนที่</button><button class="sub">ตั้งค่า</button></div></article>`,
    [play, glossary, mapView, () => options(pauseBack)],
  );
}
// Every word the game uses for states, meetings and runes.
function glossary() {
  const row = (id: number, name: string, line: string) =>
    `<section>${icon(id)} <strong>${name}</strong><div>${line}</div></section>`;
  show(
    "words",
    `<article><h2>สมุดคำ</h2><div class="scroll">
 <h3>สถานะ 4 แบบ</h3>${C.states.map((s, i) => row([15, 4, 10, 25][i], s.name, s.line)).join("")}
 <h3>เมื่อสถานะมาเจอกัน</h3>${C.reactions.map((s, i) => row([15, 6, 1, 17, 6, 10][i], s.name, s.line)).join("")}
 <p>แต่ละตัวเกิดผลได้ทุก ${C.react.rest} วิ และไม่ต่อกันเป็นลูกโซ่</p>
 <h3>รูน 6 แบบ</h3>${C.runes
   .map((name, i) =>
     row(
       12 + i,
       name,
       `${C.effects[i]}<br><small>ใช้กับ · ${C.skills
         .filter((_, k) => i in C.fits[k])
         .map((s) => s[0])
         .join(" ")}<br>สกิลอื่น · ${C.refuse[i]}</small>`,
     ),
   )
   .join("")}
 <h3>จังหวะของคืน</h3>
 <p>${time(C.wake)} ของประจำอาชีพตื่น<br>${time(C.mini)} นาฬิกากินคืน · เลือกทางและเปิดช่องที่ 5<br>${time(C.awaken)} ปลุกสกิลระดับ 3 ที่มีรูน<br>${time(C.final)} ตู้กลืนเมือง · จับคู่สถานะเพื่อพังบาน</p>
 <h3>อันตรายและของเก็บ</h3>
 <p>เดินใกล้ประกายเพื่อเก็บ EXP · เต็มแล้วได้การ์ด 1 ใบ<br>ตัวใหญ่ถือรูน · กำจัดแล้วเลือกรูน<br>เส้นแดงมีลูกศร · กรรไกรจะพุ่ง ก้าวออกด้านข้าง<br>วงแดง · ออกก่อนเต็มวง</p></div>
 <button>กลับ</button></article>`,
    [pauseBack],
  );
}
function pauseBack() {
  mode = "play";
  pause();
}
function options(back: () => void) {
  show(
    "settings",
    `<article><h2>ตั้งค่า</h2>${settings()}<button>กลับ</button></article>`,
    [back],
  );
  main.querySelectorAll("input").forEach(
    (el) =>
      (el.oninput = () => {
        prefs[el.dataset.key!] =
          el.type === "checkbox" ? el.checked : Number(el.value);
        if (el.nextElementSibling)
          el.nextElementSibling.textContent = el.value + "%";
        apply();
        if (music) music.gain.value = Number(prefs.music) * 0.00042;
      }),
  );
}
function mapView() {
  const e = C.map.stops[r.event];
  show(
    "map",
    `<article><h2>แผนที่ · พักเกม</h2>${chart(r, C.map.large)}
 <div>▲ คุณ　♛ บอส　▧ ฝูงศัตรู</div><div>◇ กิจกรรม　◆ แท่นต่อรอง</div>
 ${C.map.stops.map((s, i) => "<div>" + ["1", "2", "3"][i] + " " + s.name + " · " + reward(i) + "</div>").join("")}<div>◆ ${C.risk.name} · เสี่ยงแลกรูน ${r.settled ? "(ใช้แล้ว)" : r.risky ? "(เปิดอยู่)" : "เปิด " + time(C.risk.start)}</div>
 <p>${e ? e.name + " · เหลือ " + Math.ceil(e.start + C.map.duration - r.t) + " วิ" : "กิจกรรมเป็นทางเลือก"}<br>ยืนในเขต ${C.map.hold} วิ เพื่อรับรางวัล</p><button>เล่นต่อ</button></article>`,
    [play],
  );
}
function skillView(s: Skill) {
  show(
    "info",
    `<article>${explain(s)}<p>แถบหมดแล้วโจมตีเอง · แรง ${Math.round(profile(s).damage * (1 + r.stats[0] * C.powerStep))}</p>${s.r.length ? "" : `<div class="fitsList">${C.runes.map((n, i) => `<div class="${refusal(s, i) ? "no" : "yes"}">${icon(12 + i)} ${n} · ${refusal(s, i) || C.fits[s.id][i]}</div>`).join("")}</div>`}<button>เล่นต่อ</button></article>`,
    [play],
  );
}
function end() {
  const win = r.won && !r.cause,
    rows = r.skills.map(
      (s) => [C.skills[s.id][0], s.damage] as [string, number],
    );
  rows.push([C.relics[r.path].name, r.relicDamage]);
  if (r.reactDamage) rows.push(["สถานะเจอกัน", r.reactDamage]);
  rows.sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((n, v) => n + v[1], 0) || 1,
    purse = r.purse,
    fresh = saves.record(save, {
      path: r.path,
      branch: r.branch,
      t: Math.min(r.t, C.duration),
      kills: r.kills,
      won: win,
      purse,
    }),
    lesson: Record<string, string> = {
      ชน: "เดินหนีเมื่อศัตรูเข้าใกล้",
      พุ่งตัด: "เห็นเส้นแดงแล้วก้าวออกด้านข้าง",
      น้ำเดือด: "เปลี่ยนทิศเมื่อเห็นวงแดงดักหน้า",
      "": "กำจัดบอสให้ทันเวลา",
    };
  saves.keep(save);
  show(
    "end",
    `<article><h2>${win ? "เมืองพ้นหมอก" : "แสงดับลง"}</h2>
 <div class="who">${bust(r.path, win ? "calm" : "hurt")}<div class="about">${build()}
 <div class="line">${time(r.t)} · เลเวล ${r.level}<br>กำจัด ${r.kills} ตัว<br>${C.nights[r.tonight]?.name ?? ""}</div>
 <div class="line purse">+${purse} เหรียญ<br><small>รวม ${save.coins}</small></div>${fresh ? '<div class="good">สถิติใหม่!</div>' : ""}</div></div>
 <div class="cause">${win ? "รอดถึงรุ่งเช้า" : "สาเหตุ · " + r.cause + " " + r.attack + "<br>" + (lesson[r.attack] ?? "ออกจากวงแดงก่อนระเบิด")}</div>
 <div class="damage">ความเสียหายแยกตามสกิล</div><div class="bars">${rows
   .map(
     ([name, n]) =>
       `<div style="--n:${n / rows[0][1]}"><span>${name}</span><b>${Math.round((100 * n) / total)}%</b></div>`,
   )
   .join("")}</div>
 <p>ครั้งหน้า · ${r.advice()}</p>
 <div class="go"><button class="sub">หน้าแรก</button><button class="main">เลือกอาชีพใหม่ ›</button></div></article>`,
    [home, () => trade()],
  );
  main.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true });
}
const gauge = document.createElement("div");
gauge.id = "gauge";
gauge.hidden = true;
gauge.innerHTML =
  '<span></span><div role="progressbar" aria-label="EXP"><div></div></div><output></output>';
document.body.append(gauge);
const track = gauge.querySelector("div")!,
  fill = track.querySelector("div")!;
function updateGauge(full = false) {
  const fraction = full ? 1 : r.xp / r.needed;
  gauge.classList.toggle("near", fraction >= C.xp.near);
  gauge.classList.toggle("full", full);
  gauge.querySelector("span")!.textContent = "เลเวล " + r.level;
  const label = "EXP " + Math.floor(r.xp) + "/" + r.needed;
  if (
    gauge.querySelector("output")!.textContent === label &&
    !full &&
    !gauge.dataset.reset
  )
    return;
  gauge.dataset.reset = full ? "1" : "";
  gauge.querySelector("output")!.textContent = full ? "เลเวลเพิ่ม!" : label;
  track.setAttribute("aria-valuemax", String(r.needed));
  track.setAttribute(
    "aria-valuenow",
    String(full ? r.needed : Math.floor(r.xp)),
  );
  fill.style.transform = "scaleX(" + fraction + ")";
}
hud.innerHTML =
  '<button id="pause">พัก</button><aside></aside><div id="goal"></div><button id="mini" aria-label="เปิดแผนที่"></button><button id="relic" hidden></button><div id="alerts"></div><div id="point"></div><div id="tags"></div><div id="guide"></div><div id="banner"></div><nav></nav>';
const el = (id: string) => document.getElementById(id)!;
el("pause").onclick = pause;
el("mini").onclick = mapView;
el("relic").onclick = relicView;
// What just became stronger, in two short lines.
function flareText(key: string) {
  const b = C.branches[r.path][r.branch],
    s = r.awakened,
    [name, line] = {
      wake: [C.relics[r.path].name + "ตื่นแล้ว", C.relics[r.path].woke],
      branch: ["ทาง" + b?.name, b?.line],
      awaken: s ? C.awakenings[s.id] : ["", ""],
      cap: ["สกิลครบทุกช่อง", "เลเวลต่อไปได้ชีวิต เหรียญ หรือโล่"],
    }[key]!;
  return `<strong>${name}</strong><div>${line}</div>`;
}
let mapAt = -1,
  skillKey = "",
  was = 0,
  tutorial = false,
  step = 0,
  stamp = 0;
function status() {
  updateGauge();
  const boss = r.mobs.find((m) => m.id >= 3);
  const stop = C.map.stops[r.event];
  const [goal, deadline] = !r.woken
    ? ([C.relics[r.path].name + "ตื่น", C.wake] as const)
    : !r.mini
      ? (["พบนาฬิกากินคืน", C.mini] as const)
      : !r.final
        ? r.t < C.awaken
          ? (["ปลุกสกิล", C.awaken] as const)
          : (["พบตู้กลืนเมือง", C.final] as const)
        : (["อยู่รอดถึง " + time(C.duration), C.duration] as const);
  const line = `${icon(21, 22)} ชีวิต ${Math.ceil(r.hp)}/${C.hp}　${icon(22, 22)} ${time(r.t)}<meter min="0" max="${C.hp}" value="${Math.ceil(r.hp)}"></meter>`;
  const a = hud.querySelector("aside")!;
  if (a.dataset.last !== line) {
    a.innerHTML = line;
    a.dataset.last = line;
  }
  el("goal").textContent =
    (boss
      ? C.enemies[boss.id][0] +
        " · ชีวิต " +
        Math.ceil(boss.hp) +
        (boss.doors ? " · บาน " + boss.doors : "") +
        "\n"
      : "") +
    goal +
    " อีก " +
    time(Math.ceil(deadline - r.t));
  if (mapAt < 0 || r.t - mapAt > 0.14) {
    el("mini").innerHTML = chart(r, C.map.mini) + "แผนที่";
    el("point").innerHTML = pointers(r);
    mapAt = r.t;
  }
  const shielded = r.echo?.strong,
    hit = r.immune > r.t && !shielded && r.source;
  el("alerts").innerHTML =
    (r.ward > r.t
      ? "<div>โล่ · เหลือ " + Math.ceil(r.ward - r.t) + " วิ</div>"
      : "") +
    (shielded ? "<div>กระจกกันไว้ให้ · เงาจะฟาดกลับแรงขึ้น</div>" : "") +
    (hit
      ? '<div class="red">' +
        "จาก" +
        r.direction +
        " · " +
        r.source +
        " " +
        r.attack +
        "</div>"
      : "") +
    (r.steam
      ? '<div class="red">⚠ ท่อไอน้ำ · ออกจากวงแดง</div>'
      : boss
        ? '<div class="red">⚠ ออกจากวงแดงก่อนระเบิด</div>'
        : stop
          ? "<div>◇ " +
            stop.name +
            " · " +
            (r.hold
              ? "ยืนต่อ " + (C.map.hold - r.hold).toFixed(1)
              : "เหลือ " + Math.ceil(stop.start + C.map.duration - r.t)) +
            " วิ<br>" +
            reward(r.event) +
            "</div>"
          : r.risky
            ? "<div>◆ " +
              C.risk.name +
              " · เสี่ยงแลกรูน<br>" +
              (r.hold
                ? "ยืนต่อ " + (C.map.hold - r.hold).toFixed(1)
                : "เหลือ " + Math.ceil(C.risk.start + C.map.duration - r.t)) +
              " วิ</div>"
            : r.until > r.t
              ? "<div>" + icon(23, 24) + r.message + "</div>"
              : "");
  const thing = el("relic");
  thing.hidden = false;
  {
    const [text, share, lit] = relicState(),
      key = r.path + text + share.toFixed(2) + lit + r.woken;
    if (thing.dataset.key !== key) {
      thing.dataset.key = key;
      thing.className =
        ["sooty", "glass", "wax"][r.path] +
        (lit ? " lit" : "") +
        (r.woken ? " woke" : "");
      thing.setAttribute("aria-label", C.relics[r.path].name + " " + text);
      thing.innerHTML = `<span class="dial" style="--share:${share}">${tool(r.path)}</span><span>${text}</span>`;
    }
  }
  const f = r.flare && r.t - r.flare.at < 2.8 ? r.flare.key : "";
  if (el("banner").dataset.key !== f) {
    el("banner").dataset.key = f;
    el("banner").innerHTML = f ? flareText(f) : "";
  }
  if (tutorial && r.t >= r.tipUntil) {
    if (
      (step === 0 && (r.moving || r.t > 4)) ||
      (step === 1 && r.kills && r.t > stamp + 2) ||
      (step === 2 && r.collected && r.t > stamp + 1.7) ||
      (step === 3 && r.t > stamp + 1.8)
    ) {
      step++;
      stamp = r.t;
    }
    const text = [
      "ลากหรือกดลูกศรเพื่อเดิน",
      "ตะเกียงยิงศัตรูใกล้สุดเอง",
      "เดินใกล้ประกายเพื่อเก็บ EXP",
      "แตะแผนที่เพื่อดูกิจกรรม",
      "EXP เต็มจะได้การ์ด 1 ใบ",
    ][step];
    if (el("guide").dataset.tip !== text) {
      el("guide").dataset.tip = text;
      el("guide").innerHTML = text + " <button>ข้าม</button>";
      el("guide").querySelector("button")!.onclick = () => (tutorial = false);
    }
  } else {
    // First sight of an attack or an object: one line, a few seconds.
    const tip = r.t < r.tipUntil ? r.tip : "";
    if (el("guide").dataset.tip !== tip) {
      el("guide").dataset.tip = tip;
      el("guide").textContent = tip;
    }
  }
  const key = JSON.stringify(r.skills.map((s) => [s.id, s.l, s.r, s.awake]));
  const nav = hud.querySelector("nav")!;
  if (skillKey !== key) {
    skillKey = key;
    nav.innerHTML = r.skills
      .map(
        (s) =>
          `<button class="${s.awake ? "awake" : ""}" aria-label="ดูสกิล ${C.skills[s.id][0]}">${icon(s.id, 48)}<span class="sockets">${Array.from({ length: C.sockets }, (_, i) => (s.r[i] != null ? icon(12 + s.r[i]) : "◇")).join("")}</span><span class="cool"></span></button>`,
      )
      .join("");
    nav
      .querySelectorAll("button")
      .forEach((b, i) => (b.onclick = () => skillView(r.skills[i])));
  }
  nav
    .querySelectorAll<HTMLElement>(".cool")
    .forEach(
      (v, i) =>
        (v.style.width =
          100 *
            Math.max(0, (r.skills[i].next - r.t) / r.interval(r.skills[i])) +
          "%"),
    );
  const tags = r.labels.filter((m) => m.until - C.firstUse <= r.t),
    spot = (m: { x: number; y: number }) => [
      Math.max(70, Math.min(innerWidth - 70, innerWidth / 2 + m.x - r.p.x)),
      Math.max(
        290,
        Math.min(innerHeight - 240, innerHeight / 2 + m.y - r.p.y - 44),
      ),
    ];
  el("tags").innerHTML = tags
    .map((m, i) => {
      let [x, y] = spot(m);
      if (i) {
        const [a, b] = spot(tags[0]);
        if (Math.abs(x - a) < 130 && Math.abs(y - b) < 38) y = b + 38;
      }
      return `<span style="left:${x}px;top:${y}px">${m.text}</span>`;
    })
    .join("");
  if (was !== r.collected) {
    was = r.collected;
    tone(830);
  }
}
onkeydown = (e) => {
  keys.add(e.code);
  if (e.code === "Escape" && !e.repeat) {
    if (["info", "map"].includes(mode)) play();
    else if (mode === "words") pauseBack();
    else if (["trade", "shop"].includes(mode))
      mode === "shop" ? trade() : home();
    else if (mode === "settings") pauseBack();
    else pause();
  }
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  if (mode === "play") pause();
};
onpointerdown = (e) => {
  if (mode === "play" && e.target instanceof HTMLCanvasElement)
    drag = [e.clientX, e.clientY, 0, 0];
};
onpointermove = (e) => {
  if (drag) {
    drag[2] = (e.clientX - drag[0]) / C.joystick;
    drag[3] = (e.clientY - drag[1]) / C.joystick;
  }
};
onpointerup = onpointercancel = () => (drag = undefined);
const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
let lastSeen = 0,
  lastReward = 0,
  lastFlare = 0;
function tick(dt: number) {
  dt *= Number(prefs.speed) / 100;
  const hits = r.hits.length,
    old = r.hp,
    pilot = steer?.(r);
  r.step(
    dt,
    pilot
      ? pilot.x
      : (drag?.[2] ?? key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft")),
    pilot
      ? pilot.y
      : (drag?.[3] ?? key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp")),
  );
  if (r.seen.size > lastSeen) {
    tone(560);
    lastSeen = r.seen.size;
  }
  if (r.until > r.t && r.until !== lastReward) {
    tone(1060);
    lastReward = r.until;
  }
  if (r.flare && r.flare.at !== lastFlare) {
    lastFlare = r.flare.at;
    fanfare(r.flare.key);
  }
  if (r.bursts.some((b) => b.at === r.t && b.kind < 2)) tone(210);
  else if (r.bursts.some((b) => b.at === r.t && b.kind > 2)) tone(480);
  if (old > r.hp) tone(120);
  else if (r.hits.length > hits) tone(365);
  if (r.cause) {
    r.fallAt = r.t;
    mode = "fall";
    setTimeout(end, prefs.quiet ? 0 : 480);
  } else if (r.t >= C.duration) end();
  else if (r.queued) {
    mode = "level";
    drag = undefined;
    hud.style.pointerEvents = "none";
    hud.inert = true;
    updateGauge(true);
    tone(1250);
    setTimeout(
      () => {
        if (mode !== "level") return;
        hud.inert = false;
        updateGauge();
        offer();
      },
      prefs.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 390,
    );
  } else offer();
}
class Night extends Phaser.Scene {
  create() {
    const texture = this.textures.createCanvas("town", 1, 1)!,
      img = this.add.image(0, 0, "town").setOrigin(0);
    const resize = () => {
      texture.setSize(innerWidth, innerHeight);
      img.setDisplaySize(innerWidth, innerHeight);
    };
    resize();
    this.scale.on("resize", resize);
    home();
    document.body.dataset.ready = "1";
    this.events.on("update", (time: number, ms: number) => {
      const g = texture.context,
        w = g.canvas.width,
        h = g.canvas.height;
      if (mode === "title") title(g, w, h, time / 1000);
      else if (mode === "play") {
        for (let i = 0; i < speed && mode === "play"; i++)
          tick(Math.min(ms / 1000, 0.05));
        if (mode === "play") status();
        field(g, w, h, r);
        if (drag) {
          g.strokeStyle = "#ffce78";
          g.lineWidth = 3;
          g.beginPath();
          g.arc(drag[0], drag[1], 42, 0, 7);
          g.stroke();
        }
      } else if (mode === "fall") {
        r.fallAt -= ms / 1000;
        field(g, w, h, r);
      } else return;
      texture.refresh();
    });
  }
}
let speed = 1,
  steer: ((r: Run) => { x: number; y: number }) | undefined;
if (import.meta.env.DEV)
  Object.assign(window, {
    qa: {
      set steer(f: typeof steer) {
        steer = f;
      },
      get run() {
        return r;
      },
      set speed(n: number) {
        speed = n;
      },
    },
  });
main.innerHTML = '<p class="wait">กำลังจุดตะเกียง…</p>';
load()
  .then(warm)
  .then(
    () =>
      new Phaser.Game({
        type: Phaser.CANVAS,
        parent: "world",
        pixelArt: true,
        scale: { mode: Phaser.Scale.RESIZE },
        scene: Night,
        audio: { noAudio: true },
      }),
    () => {
      main.innerHTML =
        "<article><p>โหลดภาพไม่สำเร็จ</p><button>ลองใหม่</button></article>";
      main.querySelector("button")!.onclick = () => location.reload();
    },
  );
