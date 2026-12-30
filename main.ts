import Phaser from "phaser";
import "./style.css";
import { Run, compatible, socket, profile } from "./rules.ts";
import { C } from "./config.ts";
import { field, title } from "./art.ts";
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
      (Math.random() - 0.5) *
      Math.sin(Math.PI * u) ** 2 *
      (0.5 + 0.4 * Math.sin(16 * u)) *
      0.18;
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
  a.gain.value = 0.044;
  a.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.15);
  o.connect(a).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + 0.16);
}
function show(m: string, html = "", actions: (() => void)[] = []) {
  mode = m;
  drag = undefined;
  hud.hidden = m !== "play";
  main.className = m;
  main.innerHTML = html;
  main.querySelectorAll("button").forEach(
    (b, i) =>
      (b.onclick = () => {
        tone(630);
        actions[i]();
      }),
  );
}
function play() {
  show("play");
  status();
}
function start() {
  ac ??= new AudioContext();
  void ac.resume();
  whisper();
  r = new Run();
  play();
}
function credits() {
  show(
    "credits",
    "<article><h2>เครดิต</h2><p>เกมนี้ทำขึ้นเพื่อเล่นกันเอง ไม่แสวงหารายได้ ไม่มีการขายหรือโฆษณา ตัวละคร โลก ภาพ และระบบเป็นงานต้นฉบับ ได้แรงบันดาลใจด้านบรรยากาศจากนิยายแนวลึกลับยุคตะเกียงแก๊ส เช่น Lord of the Mysteries และไม่มีความเกี่ยวข้องกับผู้สร้างหรือเจ้าของสิทธิ์</p><p><small>ภาพและเสียงสร้างด้วยโค้ดทั้งหมด ไม่มีการใช้สื่อ CC0</small></p><button>กลับหน้าหลัก</button></article>",
    [home],
  );
}
function home() {
  show(
    "title",
    `<header><small>✦　 ${C.title.en.toUpperCase().split("").join(" ").replaceAll("   ", "　")}　 ✦</small><h1>${C.title.th}</h1><p>เสียงกระซิบในหมอก เรียกของที่ถูกลืมให้ตื่น</p></header>
<footer><button>เริ่มเดินทาง　›</button><p>ลากเพื่อเดิน หรือใช้ WASD / ลูกศร · โจมตีอัตโนมัติ</p><small>สถิติสูงสุด　${localStorage.best || 0} ตัว　 •　 ${time(C.duration)} นาที</small></footer><button id="credits">เครดิต</button>`,
    [start, credits],
  );
}
function pause() {
  if (mode === "pause") return play();
  if (mode !== "play") return;
  show(
    "pause",
    `<article><small>หยุดชั่วคราว　·　${time(r.t)}</small><h2>${C.paths[r.path] || "ผู้ถือตะเกียง"}　${r.skills.length}/${r.limit}</h2>
 ${C.stats.map((s, i) => s + " +" + r.stats[i]).join("　")}
 ${r.skills.map((s) => "<section>" + C.skills[s.id][0] + " " + s.l + "　" + Array.from({ length: C.sockets }, (_, i) => C.runes[s.r[i]] || "◇").join(" · ") + (!C.skills[s.id][5] ? "<br><small>ใช้แยกยิงและชิ่งไม่ได้</small>" : "") + "</section>").join("")}
 <button>เล่นต่อ</button></article>`,
    [play],
  );
}
function end() {
  const win = r.won && !r.cause;
  localStorage.best = Math.max(Number(localStorage.best || 0), r.kills);
  show(
    "end",
    `<article><small>${time(r.t)}　·　กำจัด ${r.kills} ตัว</small><h2>${win ? "เมืองพ้นหมอก" : "แสงดับลง"}</h2>
 ${win ? "รอดถึงรุ่งเช้า" : "สาเหตุ · " + r.cause}
 ${r.skills.map((s) => "<section>" + C.skills[s.id][0] + "<b>" + Math.round(s.damage) + " หน่วย</b></section>").join("")}
 <p>ครั้งหน้า · ${win ? "ลองใช้แปรงกวาดรอบตัว" : r.t >= C.duration ? "เพิ่มพลังเพื่อทำลายตู้ให้ทันเวลา" : r.mini ? "เดินออกจากวงแดงก่อนเต็มวง" : "เลือกระฆังลมเพื่อกันฝูงใกล้ตัว"}</p>
 <button>เริ่มใหม่</button></article>`,
    [start],
  );
}
function preview(id: number) {
  return [10, 0, 6, 0, 2, 6, 2, 4, 7, 10, 3, 4][id];
}
function choose() {
  const cards: string[] = [],
    actions: (() => void)[] = [];
  const path = r.choice === C.pathBreak;
  function add(
    name: string,
    desc: string,
    before: string,
    color: string,
    act: () => void,
    fit = false,
    kind = 0,
  ) {
    cards.push(
      `<button class="card" style="--c:${color}"><i class="k${kind}"></i><strong>${name}</strong>${fit ? "<em>เข้ากับที่มี</em>" : ""}<div>${desc}</div><small>${before}</small></button>`,
    );
    actions.push(() => {
      act();
      r.choice++;
      r.hp = Math.min(C.hp, r.hp + C.heal);
      play();
    });
  }
  const learn = (id: number, p = -1) => {
    const [name, desc, , , , , , color] = C.skills[id];
    add(
      p < 0 ? name : C.paths[p],
      desc,
      "ว่าง → " + name + " 1",
      color,
      () => {
        if (p >= 0) r.path = p;
        r.learn(id);
      },
      p < 0 && id >= 3,
      preview(id),
    );
  };
  if (path) C.paths.forEach((_, i) => learn(3 + i * 3, i));
  else {
    const available = [1, 2];
    if (r.path >= 0) available.unshift(4 + r.path * 3, 5 + r.path * 3);
    const ids = available.filter((id) => !r.skills.some((s) => s.id === id));
    const shuffle = <T>(a: T[]) => a.sort(() => Math.random() - 0.5);
    if (ids.length && r.skills.length < r.limit - Number(r.path < 0))
      learn(ids[r.path >= 0 && ids.length > 1 ? r.choice % 2 : 0]);
    const up = shuffle(r.skills.filter((s) => s.l < C.maxLevel))[0];
    if (up) {
      const [name, desc, change, , , , , color] = C.skills[up.id];
      add(
        name,
        up.l === C.maxLevel - 1 ? change : desc,
        "ระดับ " +
          up.l +
          " → " +
          (up.l + 1) +
          "　แรง " +
          Math.round(profile(up).damage) +
          " → " +
          Math.round(profile({ ...up, l: up.l + 1 }).damage),
        color,
        () => up.l++,
        true,
        preview(up.id),
      );
    }
    const pairs = shuffle(
      r.skills.flatMap((s) =>
        C.runes.map((_, i) => ({ s, i })).filter(({ i }) => compatible(s, i)),
      ),
    );
    if (
      pairs.length &&
      (!cards.length || cards.length < 2 || r.choice % 2 === 1)
    ) {
      const { s, i } = pairs[0];
      add(
        "รูน" + C.runes[i],
        C.effects[i],
        C.skills[s.id][0] + "　◇ → " + C.runes[i],
        "#8aefdd",
        () => socket(s, i),
        true,
        i + 3,
      );
    }
    for (const i of shuffle([0, 1, 2]).sort(
      (a, b) => r.stats[a] - r.stats[b],
    )) {
      if (cards.length === 3) break;
      add(
        C.stats[i],
        ["โจมตีแรงขึ้น", "เดินเร็วขึ้น", "รับความเสียหายน้อยลง"][i],
        r.stats[i] + " → " + (r.stats[i] + 1),
        "#ffbd72",
        () => r.stats[i]++,
        false,
        i + 9,
      );
    }
  }
  tone(940);
  whisper();
  show(
    "choose",
    `<article><small>✦　${time(r.t)}　·　ฟื้นชีวิต +${C.heal}　✦</small><h2>${path ? "เลือกเส้นทาง" : "เพิ่มระดับ"}</h2>${cards.join("")}</article>`,
    actions,
  );
}
hud.innerHTML =
  '<aside></aside><button aria-label="หยุดชั่วคราว">Ⅱ</button><label></label>';
hud.querySelector("button")!.onclick = pause;
function status() {
  const boss = r.mobs.find((m) => m.id >= 3);
  const msg = boss
    ? C.enemies[boss.id][0] + " · " + Math.ceil(boss.hp)
    : r.open
      ? "ปลดล็อกช่องที่ " + C.slots + " แล้ว"
      : r.path < 0
        ? "เลือกเส้นทางที่ " + time(C.choices[C.pathBreak])
        : C.paths[r.path];
  const line = `<b>${time(r.t)}</b> ♥ ${Math.ceil(r.hp)}　 ✦ ${r.kills}<meter min="0" max="${C.hp}" value="${Math.ceil(r.hp)}"></meter>`;
  const a = hud.querySelector("aside")!,
    l = hud.querySelector("label")!;
  if (a.dataset.last !== line) {
    a.innerHTML = line;
    a.dataset.last = line;
  }
  const note = msg + "　·　" + r.skills.length + "/" + r.limit;
  if (l.textContent !== note) l.textContent = note;
}
onkeydown = (e) => {
  keys.add(e.code);
  if (e.code === "Escape" && !e.repeat) pause();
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
function tick(dt: number) {
  const hits = r.hits.length,
    old = r.hp;
  r.step(
    dt,
    drag?.[2] ?? key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
    drag?.[3] ?? key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp"),
  );
  if (old > r.hp) tone(120);
  else if (r.hits.length > hits) tone(365);
  if (r.cause || r.t >= C.duration) end();
  else if (r.t >= C.choices[r.choice]) choose();
}
class Night extends Phaser.Scene {
  create() {
    const texture = this.textures.createCanvas("town", 1, 1)!,
      img = this.add.image(0, 0, "town").setOrigin(0);
    const resize = () => {
      texture.setSize(Math.ceil(innerWidth / 2), Math.ceil(innerHeight / 2));
      img.setDisplaySize(innerWidth, innerHeight);
    };
    resize();
    this.scale.on("resize", resize);
    home();
    this.events.on("update", (time: number, ms: number) => {
      const g = texture.context,
        w = g.canvas.width,
        h = g.canvas.height;
      if (mode === "title") title(g, w, h, time / 1000);
      else if (mode === "play") {
        for (let i = 0; i < speed && mode === "play"; i++)
          tick(Math.min(ms / 1000, 0.05));
        if (mode === "play") status();
        field(g, w, h, r, Math.min(0.66, w / 500));
        if (drag) {
          g.strokeStyle = "#ffe29d";
          g.lineWidth = 2;
          g.beginPath();
          g.arc(drag[0] / 2, drag[1] / 2, 21, 0, 7);
          g.stroke();
        }
      } else return;
      texture.refresh();
    });
  }
}
let speed = 1;
if (import.meta.env.DEV)
  Object.assign(window, {
    qa: {
      get run() {
        return r;
      },
      set speed(n: number) {
        speed = n;
      },
    },
  });
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "world",
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE },
  scene: Night,
  audio: { noAudio: true },
});
