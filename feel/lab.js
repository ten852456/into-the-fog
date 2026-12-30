import { cfg as C } from "./config.js";
import { audio } from "./sound.js";
import { impact } from "./impact.js";
import { painter } from "./draw.js";
const $ = (id) => document.getElementById(id),
  canvas = document.querySelector("canvas"),
  g = canvas.getContext("2d"),
  D = painter(g),
  bus = audio(),
  fx = impact(bus);
const values = {},
  keys = new Set();
function select(name, list, parent = "choices") {
  const label = document.createElement("label"),
    el = document.createElement("select");
  label.textContent = name;
  el.id = name;
  label.append(el);
  $(parent).append(label);
  for (let v of list) el.add(new Option(v, v));
  el.onchange = () => {
    values[name] = el.value;
    if (name === "Opacity") C.opacity = +el.value / 100;
    bus.update(values.Music);
    reset();
  };
  values[name] = list[0];
}
select("Trade", Object.keys(C.trades));
select("Enemy", ["china", "iron", "wood", "brass", "mixed"]);
select("Crowd", [96, 24, 6, 1]);
select("Hit", ["normal", "heavy", "critical", "reaction", "boss", "kill"]);
select("Skill", ["five", "off", ...Object.keys(C.skills)]);
select("Threat", ["dash", "shot", "pool", "off"]);
select("Music", ["town", "menu", "danger", "boss"]);
select("Opacity", [100, 70, 40]);
select("Cue", Object.keys(C.sounds), "listen");
select("Rarity", ["common", "rare", "epic", "legendary"], "listen");
let audition = document.createElement("button");
audition.textContent = "Play cue";
$("listen").append(audition);
let streak = 0;
audition.onclick = () =>
  bus.play(
    values.Cue,
    values.Cue === "spark"
      ? streak++ % 13
      : values.Cue === "gear"
        ? $("Rarity").selectedIndex * 4
        : 0,
  );
for (let [key, title] of Object.entries({
  before: "Before",
  marked: "Marked",
  mute: "Mute",
  reduceShake: "Less shake",
  reduceFlash: "Less flash",
})) {
  let l = document.createElement("label");
  l.innerHTML = '<input type="checkbox"> ' + title;
  $("checks").append(l);
  l.firstChild.onchange = (e) => {
    C[key] = e.target.checked;
    bus.update();
  };
}
for (let [key, max] of Object.entries({
  pause: 60,
  shake: 5,
  push: 48,
  music: 1,
  effects: 1,
})) {
  let l = document.createElement("label");
  l.innerHTML =
    key +
    "<output>" +
    C[key] +
    '</output><input type="range" min="0" max="' +
    max +
    '" step="' +
    (max === 1 ? 0.01 : 1) +
    '" value="' +
    C[key] +
    '">';
  $("sliders").append(l);
  l.lastChild.oninput = (e) => {
    C[key] = +e.target.value;
    l.firstChild.nextSibling.value = C[key];
    bus.update();
  };
}
document.addEventListener("pointerdown", () => bus.unlock(), true);
document.addEventListener("keydown", (e) => {
  keys.add(e.key);
  if (e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    bus.unlock();
    strike();
  }
});
document.addEventListener("keyup", (e) => keys.delete(e.key));
window.onblur = () => {
  keys.clear();
  target = null;
};
let w,
  h,
  x,
  y,
  target,
  now = 0,
  action,
  stop = 0,
  next = 0,
  quake = 0,
  freeze = 0,
  mode = "single",
  enemies = [],
  bits = [],
  marks = [],
  steps = [],
  wx = 0,
  wy = 0,
  warn = -5000,
  kind = "dash",
  quiz = [],
  score = 0,
  question = 0,
  clip = 0;
const { sin, cos, PI, min, max } = Math,
  clamp = (n, a, b) => min(b, max(a, n));
function reset() {
  w = canvas.width = canvas.clientWidth;
  h = canvas.height = canvas.clientHeight;
  x = w * 0.42;
  y = h * 0.51;
  enemies = Array.from({ length: +values.Crowd }, (_, i) => {
    let a = i * 2.39996,
      r = Math.sqrt(i / values.Crowd);
    return {
      x: i
        ? clamp(x + cos(a) * (36 + r * (w * 0.42 - 45)), 15, w - 15)
        : x + 70,
      y: i ? clamp(y + sin(a) * (36 + r * (h * 0.47 - 56)), 40, h - 30) : y,
      m:
        values.Enemy === "mixed"
          ? Object.keys(C.materials)[i % 4]
          : values.Enemy,
      time: -5000,
    };
  });
  action = null;
  bits = [];
  marks = [];
  steps = [];
  warn = -5000;
}
new ResizeObserver(reset).observe(canvas);
reset();
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  strike();
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) target = [e.offsetX, e.offsetY];
};
canvas.onlostpointercapture = () => (target = null);
function strike() {
  if (mode === "quiz" || mode === "compare" || (action && now < action.end))
    return;
  let { Trade: trade, Hit: type, Skill: skill } = values;
  let weight = type === "heavy" ? "heavy" : C.skills[skill] || C.trades[trade];
  let { wind, strike, settle } = C.before
    ? { wind: 0, strike: 1, settle: 140 }
    : fx.wind(trade, weight);
  action = {
    trade,
    type,
    weight,
    skill,
    start: now,
    contact: now + wind + strike,
    end: now + wind + strike + settle,
    wind,
    strike,
    settle,
    done: false,
  };
  if (now - warn > C.warningGap && values.Threat !== "off") {
    warn = now;
    wx = x - 48;
    wy = y + 24;
    kind = values.Threat;
    bus.play("warning");
  }
}
function land(a) {
  a.done = true;
  if (!C.before) {
    if (a.skill === "five")
      for (let angle of [-1.1, 1.15, Math.PI, 0])
        marks.push({ x: x + 74 * cos(angle), y: y + 74 * sin(angle), t: now });
    if (a.skill === "bell") bus.play("brass", 0, undefined, 0.64);
    if (a.skill === "seal") bus.play("stamp");
    if (a.skill === "awakened") bus.play("awakening");
    if (a.skill === "ash" || a.skill === "soot") bus.play("grind");
  }
  const targets = enemies
    .slice()
    .sort(
      (u, v) =>
        Math.hypot(u.x - x - 70, u.y - y) - Math.hypot(v.x - x - 70, v.y - y),
    );
  for (let [i, e] of targets
    .slice(0, a.trade === "Sweep" ? 10 : a.trade === "Mirror" ? 5 : 2)
    .entries()) {
    let hit = C.before
      ? { push: 0, shake: 0, flash: 0, pause: 0, force: 0 }
      : fx.land({ ...a, material: e.m, marked: C.marked, now });
    let dir = Math.atan2(e.y - y, e.x - x);
    Object.assign(e, hit, { time: now, dir, type: a.type });
    if (i === 0) {
      quake = hit.shake;
      freeze = hit.pause;
    }
    if (C.before) continue;
    if (i < 3 && (a.weight === "heavy" || a.skill === "five"))
      marks.push({ x: e.x, y: e.y, t: now });
    for (let j = 0; j < Math.ceil(6 * hit.force); j++) {
      let angle =
        dir + (Math.random() - 0.5) * (a.trade === "Mirror" ? 0.68 : 2.9);
      bits.push({
        x: e.x,
        y: e.y,
        t: now,
        angle,
        speed: 24 + Math.random() * 52,
        color:
          j % 2
            ? C.materials[e.m]
            : a.trade === "Sweep"
              ? "#0a131a"
              : a.trade === "Mirror"
                ? C.teal
                : C.gold,
        soot: a.trade === "Sweep" && j % 2 === 0,
      });
    }
  }
  bits = bits.slice(-C.particles);
}
function stopMode() {
  mode = "single";
  stop = 0;
  $("auto").textContent = "Fight · 30 s";
  $("answer").hidden = true;
  reset();
  bus.update(values.Music);
}
$("hit").onclick = () => {
  if (mode !== "single") stopMode();
  strike();
};
$("auto").onclick = () => {
  if (mode === "fight") {
    stopMode();
    return;
  }
  stopMode();
  mode = "fight";
  stop = now + C.fight;
  next = now;
  $("auto").textContent = "Stop";
};
$("compare").onclick = () => {
  if (mode === "compare") {
    stopMode();
    return;
  }
  stopMode();
  mode = "compare";
  clip = now;
};
$("quiz").onclick = () => {
  stopMode();
  mode = "quiz";
  quiz = Array.from({ length: 10 }, (_, i) => i % 2);
  for (let i = 9; i; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [quiz[i], quiz[j]] = [quiz[j], quiz[i]];
  }
  score = question = 0;
  clip = now;
  $("answer").hidden = false;
  $("result").textContent = "Choose after each clip.";
};
Array.from($("answer").children).forEach(
  (btn, i) =>
    (btn.onclick = () => {
      if (now - clip < C.quizTime) return;
      score += Number(i === quiz[question++]);
      clip = now;
      if (question === 10) {
        stopMode();
        $("result").textContent = "Score " + score + " / 10";
      }
    }),
);
function pose(x, y, trade, age, weight) {
  let { wind, strike, settle, force } = C.weights[weight],
    p = clamp(age / wind, 0, 1),
    q = clamp((age - wind) / strike, 0, 1),
    s = clamp((age - wind - strike) / settle, 0, 1);
  let lean = (-5 * p + 14 * q) * (1 - s) * force;
  D.hero(
    x,
    y,
    trade,
    lean,
    (-1.5 * p + 2.35 * q) * (1 - s) * force,
    lean * (1 - s),
  );
}
function frame(dt, real) {
  now += dt;
  stop -= real - dt;
  if (mode === "fight" && now >= stop) stopMode();
  if (mode === "fight" && now >= next) {
    next = now + C.interval;
    strike();
    bus.update(
      stop - now < 8000 ? "boss" : stop - now < 18000 ? "danger" : values.Music,
    );
  }
  let dx = target
      ? target[0] - x
      : Number(keys.has("d")) - Number(keys.has("a")),
    dy = target ? target[1] - y : Number(keys.has("s")) - Number(keys.has("w"));
  let len = Math.hypot(dx, dy);
  if (len && (!target || len > 4)) {
    x = clamp(x + (dx / len) * dt * 0.17, 32, w - 65);
    y = clamp(y + (dy / len) * dt * 0.17, 45, h - 36);
    if (now - (steps.at(-1)?.t ?? -500) > 105)
      steps.push({ x, y: y + 14, t: now });
  }
  const a = action,
    age = a ? now - a.contact : 9999;
  if (a && !a.done && age >= 0) land(a);
  let p = (now - warn) / C.warningTime,
    warning = p < 1.25 && values.Threat !== "off",
    dim = warning && Math.hypot(x - wx - 48, y - wy) < 132 ? C.warningDim : 1;
  let bump = age < 0 ? 0 : quake * clamp(1 - age / 140, 0, 1);
  g.save();
  g.translate(bump * sin(age * 0.15), bump * cos(age * 0.11) * 0.5);
  D.town(
    w,
    h,
    x,
    y,
    now,
    warning || ["danger", "boss"].includes(values.Music),
    age >= 0 ? max(0, 60 - age * 0.22) : 0,
  );
  $("count").textContent =
    mode === "fight" ? Math.ceil((stop - now) / 1000) + " s" : "";
  $("status").textContent =
    mode === "quiz"
      ? "Clip " + (question + 1) + " / 10"
      : mode === "compare"
        ? "Weight study"
        : values.Trade + "  /  " + (C.before ? "Before" : values.Hit);
  if (mode === "compare") {
    for (let [i, t] of ["Carrier", "Mirror", "Sweep"].entries()) {
      let bx = ((i + 0.39) * w) / 3,
        u = (now - clip) % 1300,
        k = C.trades[t],
        v = C.weights[k],
        z = u - v.wind - v.strike;
      pose(bx, y, t, u, k);
      D.enemy(
        bx + 40 + max(0, sin(clamp(z / v.settle, 0, 1) * PI)) * 15 * v.force,
        y,
        "china",
        0.78,
        false,
        0,
        0,
      );
      g.fillStyle = C.gold;
      g.textAlign = "center";
      g.font = "14px system-ui";
      g.fillText(k, bx + 12, y + 54);
    }
    g.restore();
    return;
  }
  if (mode === "quiz") {
    let u = (now - clip) / C.quizTime;
    if (u < 1) {
      D.hero(x, y, values.Trade, 0, 0, 0);
      if (quiz[question])
        D.warning(x, y, u, ["pool", "shot", "dash"][question % 3]);
      else
        D.skill(
          ["ember", "letter", "bell", "shard", "ash"][question % 5],
          x,
          y,
          0,
          u,
          92,
        );
    }
    g.restore();
    return;
  }
  steps = steps.filter((b) => now - b.t < 1300);
  for (let b of steps) D.dot(b.x, b.y, 3, "#0c151a99", 6);
  marks = marks.filter((b) => now - b.t < 1600);
  for (let b of marks) {
    let u = (now - b.t) / 1600;
    g.globalAlpha = ((1 - u) * 0.64 * dim * values.Opacity) / 100;
    D.dot(b.x, b.y, 24, "#0c111955", 13);
    for (let j = 0; j < 5; j++)
      D.poly(
        "#091518",
        b.x,
        b.y,
        b.x + cos(j * 5) * 22,
        b.y + sin(j * 5) * 17,
        b.x + sin(j) * 5,
        b.y + cos(j) * 5,
      );
    if (u < 0.18)
      for (let j = 0; j < 12; j++)
        D.dot(
          b.x + cos(j * 5) * u * 205,
          b.y + sin(j * 5) * u * 205,
          3,
          C.gold,
        );
  }
  g.globalAlpha = 1;
  if (a && !C.before && age >= 0 && age < 280) {
    const u = age / 280;
    g.globalAlpha = ((1 - u) * dim * values.Opacity) / 100;
    if (a.type === "critical")
      for (let j = 0; j < 8; j++) {
        let angle = (PI * j) / 4,
          dx = cos(angle),
          dy = sin(angle),
          r = (j % 2 ? 32 : 58) * (1 + u);
        D.poly(
          C.gold,
          x + 70 + dx * 10 - dy * 4,
          y + dy * 10 + dx * 4,
          x + 70 + dx * r,
          y + dy * r,
          x + 70 + dx * 10 + dy * 4,
          y + dy * 10 - dx * 4,
        );
      }
    if (a.type === "reaction")
      for (let off of [-26, 26])
        D.skill("bell", x + 70, y + off, 0, Math.sqrt(u), 52);
    if (a.trade === "Carrier" && C.marked) D.skill("seal", x, y, 0, 1, 70);
    g.globalAlpha = 1;
  }
  if (a && !C.before && age < 310) {
    let list =
      a.skill === "five"
        ? ["ember", "bell", "ash", "shard", "letter"]
        : a.skill === "off"
          ? []
          : [a.skill];
    g.globalAlpha =
      (dim * (values.Opacity / 100) * clamp(1 - max(0, age) / 310, 0, 1)) /
      Math.sqrt(max(1, list.length * 0.55));
    for (let [i, k] of list.entries())
      D.skill(
        k,
        x,
        y,
        list.length === 1 ? 0 : [0, 0, -1.1, 1.15, PI][i],
        clamp((now - a.start) / (a.wind + a.strike), 0, 1),
        k === "bell" ? 108 : 74,
      );
    if (age >= 0)
      D.skill(
        C.trades[a.trade] === "heavy"
          ? "brush"
          : a.trade === "Mirror"
            ? "shard"
            : "letter",
        x,
        y,
        0,
        min(1, 0.7 + age / 100),
        82,
      );
  }
  bits = bits.filter((b) => now - b.t < 410);
  for (let b of bits) {
    let u = (now - b.t) / 410,
      bx = b.x + cos(b.angle) * b.speed * u,
      by = b.y + sin(b.angle) * b.speed * u - 14 * sin(u * PI);
    g.globalAlpha =
      (((1 - u) * dim * values.Opacity) / 100) * min(1, 90 / bits.length);
    if (b.soot) D.dot(bx, by, 4 + u * 8, b.color);
    else
      D.poly(
        b.color,
        bx,
        by,
        bx - 8 * cos(b.angle),
        by - 8 * sin(b.angle),
        bx + 2,
        by + 3,
      );
  }
  g.globalAlpha = 1;
  for (let [i, e] of enemies.entries()) {
    let u = now - e.time,
      boss = i === 0 && values.Hit === "boss",
      q = clamp(u / (e.m === "iron" ? 550 : 340), 0, 1),
      kick = (e.push || 0) * sin(PI * Math.sqrt(q)),
      k = e.dir || 0;
    if (e.type === "kill" && u > 70 && u < 560 && !C.before) continue;
    D.enemy(
      e.x + cos(k) * kick + (boss ? sin(u * 0.25) * 4 * (1 - q) : 0),
      e.y +
        sin(k) * kick -
        (e.m === "china" ? Math.abs(sin(q * PI * 3)) * kick * 0.35 : 0),
      e.m,
      boss ? 1.85 : w < 600 ? 0.72 : 1,
      u < e.flash,
      (e.force || 0) * 0.14 * max(0, 1 - u / 120),
      kick * 0.009,
    );
  }
  if (a && !C.before) pose(x, y, a.trade, now - a.start, a.weight);
  else D.hero(x, y, values.Trade, 0, 0, 0);
  if (warning) D.warning(wx, wy, p, kind);
  g.restore();
}
let last = performance.now(),
  start = last,
  frames = 0;
function tick(t) {
  let dt = min(65, t - last);
  last = t;
  let held = min(dt, freeze);
  freeze -= held;
  frame(dt - held, dt);
  frames++;
  if (t - start >= 1000) {
    $("fps").textContent = Math.round((frames * 1000) / (t - start)) + " fps";
    frames = 0;
    start = t;
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
