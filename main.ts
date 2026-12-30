import { icon, tool, portrait, chart, pointers, demo } from "./instrument.ts";
import { prefs, apply, settings } from "./settings.ts";
import { reward, type Skill } from "./rules.ts";
let music: GainNode | undefined;
import { asset, cards, load } from "./atlas.ts";
import Phaser from "phaser";
import "./style.css";
import { Run, pairing, compatible, socket, profile } from "./rules.ts";
import { C } from "./config.ts";
import { field, title, warm } from "./art.ts";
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
function show(m: string, html = "", actions: (() => void)[] = []) {
  mode = m;
  gauge.hidden = ["title", "credits", "end"].includes(m);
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
  switch (r.decision) {
    case "trade":
      trade(false);
      break;
    case "secondary":
      trade(true);
      break;
    case "free":
      choose(true);
      break;
    case "level":
      choose();
      break;
  }
}
function play() {
  if (r.decision) {
    offer();
    return;
  }
  show("play");
  status();
}
function start(replay = false) {
  tutorial = replay || !localStorage.guided;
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
  r = new Run();
  lastSeen = 0;
  lastReward = 0;
  play();
}
function credits() {
  show(
    "credits",
    "<article><h2>เครดิต</h2><p>เกมนี้ทำขึ้นเพื่อเล่นกันเอง ไม่แสวงหารายได้ ไม่มีการขายหรือโฆษณา ตัวละคร โลก ภาพ และระบบเป็นงานต้นฉบับ ได้แรงบันดาลใจด้านบรรยากาศจากนิยายแนวลึกลับยุคตะเกียงแก๊ส เช่น Lord of the Mysteries และไม่มีความเกี่ยวข้องกับผู้สร้างหรือเจ้าของสิทธิ์</p><p><small>ฉากบนการ์ดอาชีพสามใบสร้างด้วย AI สร้างภาพ กรอบการ์ด ภาพอื่น และเสียงทั้งหมดสร้างด้วยโค้ด</small></p><button>กลับหน้าหลัก</button></article>",
    [home],
  );
}
function home() {
  show(
    "title",
    `<header><small>✦　 ${C.title.en.toUpperCase().split("").join(" ").replaceAll("   ", "　")}　 ✦</small><h1>${C.title.th}</h1><p>เสียงกระซิบในหมอก เรียกของที่ถูกลืมให้ตื่น</p></header>
<footer><button>เริ่มเดินทาง　›</button><p>ลากเพื่อเดิน หรือใช้ WASD / ลูกศร · โจมตีอัตโนมัติ</p><small>สถิติสูงสุด　${localStorage.best || 0} ตัว　 •　 ${time(C.duration)} นาที</small></footer><button id="replay">สอนเล่น</button><button id="credits">เครดิต</button>`,
    [start, () => start(true), credits],
  );
}
function build() {
  return `<div class="build">หลัก · ${C.paths[r.path] || "ยังไม่เลือก"}　รอง · ${C.paths[r.secondary] || "ยังไม่เลือก"}<br><small>โบนัส · ${C.bonuses[r.bonus] || "เลือกอาชีพรองหลังชนะนาฬิกา"}</small></div>`;
}
function trade(secondary: boolean) {
  const options = C.paths.map((_, i) => i).filter((i) => i !== r.path);
  const deck = options
    .map((i) => {
      const [name, desc] = C.skills[3 + i * 3],
        thing = C.relics[i];
      return `<button class="card trade" style="--c:${["#eca557", "#88b6ab", "#ff7952"][i]}"><img src="${asset(cards[i] + ".png")}" width="260" height="390" alt=""><div><strong>${C.paths[i]}</strong><div class="tag">${C.deck[i]}</div><div>${icon(3 + i * 3)} ${name}</div><small>${desc}</small><div class="effect">${secondary ? `โบนัสคู่ · ${C.bonuses[pairing(r.path, i)]}` : `${tool(i)} ${thing.name}<br><span>${thing.line}</span>`}</div></div></button>`;
    })
    .join("");
  whisper();
  tone(940);
  show(
    "choose",
    `<article class="deck"><small>${secondary ? "นาฬิกาหยุดเดิน · เปิดช่องที่ " + C.slots : time(r.t) + "　·　ฟื้นชีวิต +" + C.heal}</small><h2>เลือกอาชีพ${secondary ? "รอง" : "หลัก"}</h2><p>${secondary ? "ได้สกิลและโบนัสคู่ · " + C.relics[r.path].name + "ยังทำงานตามเดิม" : "ตะเกียงจะกลายเป็นของประจำอาชีพหลัก"}</p><div class="row ${secondary ? "pair" : ""}">${deck}</div></article>`,
    options.map((i) => () => {
      if (secondary) r.chooseSecondary(i);
      else {
        r.path = i;
        r.learn(3 + i * 3);
        r.hp = Math.min(C.hp, r.hp + C.heal);
      }
      play();
    }),
  );
}
function explain(s: Skill) {
  const [name, action, change] = C.skills[s.id];
  return `<section>${icon(s.id)} <strong>${name} · ระดับ ${s.l}</strong><div>${action} ทุก ${r.interval(s).toFixed(1)} วิ</div><small>ระดับ 3 · ${change}</small>
 ${s.r.map((i) => "<div>" + icon(12 + i, 24) + " " + C.runes[i] + " · " + C.effects[i] + "</div>").join("")}
 ${!C.skills[s.id][5] ? "<div>แยกยิงและชิ่งไม่ได้ เพราะโจมตีรอบตัว</div>" : ""}</section>`;
}
// Current state of the main trade's object, in words short enough for the HUD.
function relicState(): [string, number, boolean] {
  if (r.path === 0)
    return r.fullAt
      ? ["เต็ม!", 1, true]
      : [r.charge + "/" + C.furnace.need, r.charge / C.furnace.need, false];
  if (r.path === 1)
    return r.echo?.strong
      ? ["เงาแรงมา", 1, true]
      : r.t >= r.readyAt
        ? ["พร้อมกัน", 1, true]
        : [
            Math.ceil(r.readyAt - r.t) + " วิ",
            1 - (r.readyAt - r.t) / C.mirror.every,
            false,
          ];
  return [
    r.rank >= C.stamp.cap ? "แรงสุด" : "แรง +" + r.rank,
    r.rank / C.stamp.cap,
    !!r.marked,
  ];
}
function relicText() {
  if (r.path < 0)
    return `<section>${icon(0)} <strong>ตะเกียง</strong><div>ครบ ${time(C.trade)} จะกลายเป็นของประจำอาชีพหลัก ทำงานเอง</div></section>`;
  const { name, line } = C.relics[r.path];
  return `<section>${tool(r.path)} <strong>${name} · ${relicState()[0]}</strong><div>${line}</div></section>`;
}
function relicView() {
  const f = C.furnace,
    m = C.mirror,
    s = C.stamp;
  show(
    "info",
    `<article>${portrait(r.path)}${relicText()}<p>${
      [
        `เก็บเขม่าจากศัตรูที่ตายใกล้ตัว ${f.need} ตัว<br>เต็มแล้วระเบิดและชะลอ ${f.slow} วิ`,
        `เงาช้ากว่าคุณ ${m.lag} วิ ฟาดเป็นวงกว้างทุก ${m.swing} วิ<br>แรงขึ้น ${Math.round(m.level * 100)}% ต่อเลเวล<br>กันได้ 1 ครั้งทุก ${m.every} วิ แล้วเงาฟาดแรง ${m.block} เท่า`,
        `ตีทุก ${s.every} วิ · แรงขึ้น ${Math.round(s.grow * 100)}% ทุกครั้งที่ย้าย<br>สูงสุด ${s.cap} ขั้น`,
      ][r.path]
    }</p><p>ทำงานเอง ไม่ต้องกด · ใช้ได้เฉพาะของอาชีพหลัก</p><button>เล่นต่อ</button></article>`,
    [play],
  );
}
function pause() {
  if (mode === "pause") return play();
  if (mode !== "play") return;
  show(
    "pause",
    `<article><h2>พักเกม · ${time(r.t)}</h2>${build()}
 ${C.stats.map((n, i) => n + " +" + r.stats[i]).join("　")}
 <div class="scroll">${relicText()}<small>แตะสกิลเพื่อดูผลและรูน</small>${r.skills.map((s) => `<details><summary>${icon(s.id)} ${C.skills[s.id][0]} · ระดับ ${s.l} · รูน ${s.r.length}/2</summary>${explain(s)}</details>`).join("")}
 <p>สกิลโจมตีเองเมื่อแถบหมด · ◇ คือช่องรูน<br>รูนเปลี่ยนวิธีโจมตี · อาชีพคู่ให้โบนัส</p>
 <p>เดินใกล้ประกายเพื่อเก็บ EXP · ดวงใหญ่ให้มากกว่า<br>EXP เต็มได้เลเวลและการ์ด 1 ใบ</p>
 <p>เส้นแดงมีลูกศร · กรรไกรจะพุ่ง ก้าวออกด้านข้าง<br>วงแดง · จะระเบิดหรือมีน้ำเดือด ออกก่อนเต็มวง</p></div>
 <button>เล่นต่อ</button> <button class="sub">ตั้งค่า</button> <button class="sub">แผนที่</button></article>`,
    [play, () => options(pauseBack), mapView],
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
 <div>▲ คุณ　♛ บอส　▧ ฝูงศัตรู</div><div>◇ กิจกรรม · เส้นรอบนอกคือเขตเมือง</div>
 ${C.map.stops.map((s, i) => "<div>" + ["1", "2", "3"][i] + " " + s.name + " · " + reward(i) + "</div>").join("")}
 <p>${e ? e.name + " · เหลือ " + Math.ceil(e.start + C.map.duration - r.t) + " วิ" : "กิจกรรมเป็นทางเลือก"}<br>ยืนในเขต ${C.map.hold} วิ เพื่อรับรางวัล</p><button>เล่นต่อ</button></article>`,
    [play],
  );
}
function skillView(s: Skill) {
  show(
    "info",
    `<article>${explain(s)}<p>แถบหมดแล้วโจมตีเอง · ◇ คือช่องรูน<br>พลังโจมตี ${Math.round(profile(s).damage * (1 + r.stats[0] * C.powerStep))} · รูน ${s.r.length}/${C.sockets}</p><button>เล่นต่อ</button></article>`,
    [play],
  );
}
function end() {
  const win = r.won && !r.cause;
  const rows = r.skills.map(
    (s) => [C.skills[s.id][0], s.damage] as [string, number],
  );
  if (r.path >= 0) rows.push([C.relics[r.path].name, r.relicDamage]);
  const total = rows.reduce((n, v) => n + v[1], 0) || 1;
  localStorage.best = Math.max(Number(localStorage.best || 0), r.kills);
  show(
    "end",
    `<article><small>${time(r.t)}　·　เลเวล ${r.level} · กำจัด ${r.kills} ตัว</small><h2>${win ? "เมืองพ้นหมอก" : "แสงดับลง"}</h2>
 ${build()}${win ? "รอดถึงรุ่งเช้า" : "สาเหตุ · " + r.cause + " " + r.attack + "<br>" + (({ ชน: "เดินหนีเมื่อศัตรูเข้าใกล้", พุ่งตัด: "เห็นเส้นแดงแล้วก้าวออกด้านข้าง", น้ำเดือด: "เปลี่ยนทิศเมื่อเห็นวงแดงดักหน้า" } as Record<string, string>)[r.attack] ?? (r.attack ? "ออกจากวงแดงก่อนระเบิด" : "กำจัดบอสให้ทันเวลา"))}
 <div class="damage">ความเสียหายแยกตามสกิล</div> ${rows.map(([name, n]) => "<section>" + name + "<b>" + Math.round(n) + " · " + Math.round((100 * n) / total) + "%</b></section>").join("")}
 <p>ครั้งหน้า · ${r.advice()}</p>
 <button>เริ่มใหม่</button></article>`,
    [start],
  );
}
function choose(free = false) {
  const cards: string[] = [],
    actions: (() => void)[] = [],
    previews: [Skill, number][] = [];
  function add(
    type: string,
    id: number,
    name: string,
    desc: string,
    change: string,
    act: () => void,
    fit = "",
    extra = "",
  ) {
    cards.push(
      `<button class="card pick"><span class="kind">${icon(id)} ${type}</span><strong>${name}</strong><div>${desc}</div><small>${change}</small>${extra}${fit ? '<div class="fits">เข้ากับที่มี · ' + fit + "</div>" : ""}</button>`,
    );
    actions.push(() => {
      act();
      if (!free) r.claim();
      else r.free = false;
      tutorial = false;
      updateGauge();
      play();
    });
  }
  const shuffle = <T>(a: T[]) => a.sort(() => Math.random() - 0.5);
  if (!free) {
    const ids = [
      ...(r.path >= 0 ? [4 + r.path * 3, 5 + r.path * 3] : []),
      1,
      2,
    ].filter((i) => !r.skills.some((s) => s.id === i));
    if (ids.length && r.skills.length < r.limit - Number(r.path < 0)) {
      const id = ids[r.path >= 0 && ids.length > 1 ? r.choice % 2 : 0];
      const [name, desc, change] = C.skills[id];
      add(
        "สกิลใหม่",
        id,
        name,
        desc,
        "ระดับ 3 · " + change,
        () => r.learn(id),
        id >= 3 ? "สกิลอาชีพหลัก" : "",
      );
    }
    const up = shuffle(r.skills.filter((s) => s.l < C.maxLevel))[0];
    if (up) {
      const [name, desc, change] = C.skills[up.id];
      const power = (s: Skill) =>
        Math.round(profile(s).damage * (1 + C.powerStep * r.stats[0]));
      add(
        "อัปเกรด",
        up.id,
        name + " ระดับ " + (up.l + 1),
        desc + " · แรง " + power(up) + " → " + power({ ...up, l: up.l + 1 }),
        "ระดับ 3 · " + change,
        () => up.l++,
      );
    }
  }
  const pairs = shuffle(
    r.skills.flatMap((s) =>
      C.runes.map((_, i) => ({ s, i })).filter(({ i }) => compatible(s, i)),
    ),
  );
  for (const { s, i } of pairs) {
    if (
      cards.length === 3 ||
      (!free && (previews.length || (cards.length === 2 && r.choice % 2 === 0)))
    )
      break;
    previews.push([s, i]);
    add(
      "รูน",
      12 + i,
      C.runes[i] + " ให้ " + C.skills[s.id][0],
      C.effects[i],
      '<span class="compare"><span>ก่อนใส่</span><span>หลังใส่</span></span>',
      () => socket(s, i),
      [
        "ช่วยยิงหลายตัว",
        "เพิ่มเป้าถัดไป",
        "โดนศัตรูได้มากขึ้น",
        "เผาศัตรูที่เดินตาม",
        "โจมตีซ้ำอัตโนมัติ",
        "รวมฝูงไว้จุดเดียว",
      ][i],
      '<canvas class="demo" width="640" height="144"></canvas>',
    );
  }
  if (!free)
    for (const i of shuffle([0, 1, 2]).sort(
      (a, b) => r.stats[a] - r.stats[b],
    )) {
      if (cards.length >= 3) break;
      const factor = [C.powerStep, C.speedStep, C.armorStep][i];
      const pct = (n: number) =>
        Math.round(100 * (i === 2 ? 1 - 1 / (1 + n * factor) : n * factor)) +
        "%";
      add(
        "ค่าพลัง",
        18 + i,
        C.stats[i],
        ["โจมตีแรงขึ้นทุกสกิล", "เดินเร็วขึ้นเพื่อหลบศัตรู", "ลดความเสียหายที่ได้รับ"][i],
        ["พลังโจมตี", "ความเร็ว", "ป้องกัน"][i] +
          " " +
          pct(r.stats[i]) +
          " → " +
          pct(r.stats[i] + 1),
        () => r.stats[i]++,
      );
    }
  if (!cards.length) {
    r.free = false;
    r.message = "ช่องรูนเต็มแล้ว";
    return;
  }
  const tip = free
    ? "เลือกรูนฟรี 1 ชิ้น"
    : tutorial
      ? "เลเวลเพิ่มแล้ว · เลือกการ์ด 1 ใบ"
      : previews.length && !localStorage.runeTip
        ? "รูนเปลี่ยนวิธีโจมตีของสกิลที่ระบุ"
        : "เลือก 1 ใบ · ฟื้นชีวิต " + C.heal;
  if (previews.length) localStorage.runeTip = "1";
  whisper();
  tone(940);
  show(
    "choose",
    `<article class="picks"><h2>${free ? "รางวัลไปรษณีย์" : r.queued > 1 ? "รับการ์ด " + r.queued + " ใบ · เลือกทีละใบ" : "เลเวล " + r.level}</h2><div>${tip}</div>${cards.join("")}</article>`,
    actions,
  );
  main
    .querySelectorAll<HTMLCanvasElement>(".demo")
    .forEach((canvas, i) => demo(canvas, ...previews[i]));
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
  const label = "EXP " + r.xp + "/" + r.needed;
  if (
    gauge.querySelector("output")!.textContent === label &&
    !full &&
    !gauge.dataset.reset
  )
    return;
  gauge.dataset.reset = full ? "1" : "";
  gauge.querySelector("output")!.textContent = full ? "เลเวลเพิ่ม!" : label;
  track.setAttribute("aria-valuemax", String(r.needed));
  track.setAttribute("aria-valuenow", String(full ? r.needed : r.xp));
  fill.style.transform = "scaleX(" + fraction + ")";
}
hud.innerHTML =
  '<button id="pause">พัก</button><aside></aside><div id="goal"></div><button id="mini" aria-label="เปิดแผนที่"></button><button id="relic" hidden></button><div id="alerts"></div><div id="point"></div><div id="tags"></div><div id="guide"></div><nav></nav>';
const el = (id: string) => document.getElementById(id)!;
el("pause").onclick = pause;
el("mini").onclick = mapView;
el("relic").onclick = relicView;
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
  const [goal, deadline] =
    r.path < 0
      ? (["เลือกอาชีพ", C.trade] as const)
      : !r.mini
        ? (["พบนาฬิกากินคืน", C.mini] as const)
        : !r.final
          ? (["พบตู้กลืนเมือง", C.final] as const)
          : (["อยู่รอดถึง 5:00", C.duration] as const);
  const line = `${icon(21, 22)} ชีวิต ${Math.ceil(r.hp)}/${C.hp}　${icon(22, 22)} ${time(r.t)}<meter min="0" max="${C.hp}" value="${Math.ceil(r.hp)}"></meter>`;
  const a = hud.querySelector("aside")!;
  if (a.dataset.last !== line) {
    a.innerHTML = line;
    a.dataset.last = line;
  }
  el("goal").textContent =
    (boss
      ? "กำจัด" + C.enemies[boss.id][0] + " · ชีวิต " + Math.ceil(boss.hp) + "\n"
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
            reward(r.event) +
            "<br>" +
            (r.hold
              ? "ยืนต่อ " + (C.map.hold - r.hold).toFixed(1)
              : "เหลือ " + Math.ceil(stop.start + C.map.duration - r.t)) +
            " วิ</div>"
          : r.until > r.t
            ? "<div>" + icon(23, 24) + r.message + "</div>"
            : "");
  const thing = el("relic");
  thing.hidden = r.path < 0;
  if (r.path >= 0) {
    const [text, share, lit] = relicState(),
      key = r.path + text + share.toFixed(2) + lit;
    if (thing.dataset.key !== key) {
      thing.dataset.key = key;
      thing.className = ["sooty", "glass", "wax"][r.path] + (lit ? " lit" : "");
      thing.setAttribute("aria-label", C.relics[r.path].name + " " + text);
      thing.innerHTML = `<span class="dial" style="--share:${share}">${tool(r.path)}</span><span>${text}</span>`;
    }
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
  const key = JSON.stringify(r.skills.map((s) => [s.id, s.l, s.r]));
  const nav = hud.querySelector("nav")!;
  if (skillKey !== key) {
    skillKey = key;
    nav.innerHTML = r.skills
      .map(
        (s) =>
          `<button aria-label="ดูสกิล ${C.skills[s.id][0]}">${icon(s.id, 48)}<span class="sockets">${Array.from({ length: 2 }, (_, i) => (s.r[i] != null ? icon(12 + s.r[i]) : "◇")).join("")}</span><span class="cool"></span></button>`,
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
  el("tags").innerHTML = r.labels
    .map(
      (m, i) =>
        `<span style="left:${Math.max(145, Math.min(innerWidth - 145, innerWidth / 2 + (m.x - r.p.x)))}px;top:${Math.max(230, Math.min(innerHeight - 240, innerHeight / 2 + (r.labels[0].y - r.p.y) - 55)) + i * 39}px">${m.text}</span>`,
    )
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
  lastReward = 0;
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
  if (r.bursts.some((b) => b.at === r.t && b.kind < 2)) tone(210);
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
