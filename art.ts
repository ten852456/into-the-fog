import { C } from "./config.ts";
import { Run } from "./rules.ts";
type Pen = CanvasRenderingContext2D;
let g: Pen;
function box(x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}
function orb(x: number, y: number, r: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}
function glow(x: number, y: number, r: number, c: string) {
  const a = g.createRadialGradient(x, y, 0, x, y, r);
  a.addColorStop(0, c);
  a.addColorStop(1, c.slice(0, 7) + "00");
  g.fillStyle = a;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function rand(i: number) {
  return Math.abs(Math.sin(i * 526.52) * 1734) % 1;
}
function lamp(x: number, y: number) {
  box(x - 3, y - 4, 7, 9, "#281927");
  box(x - 2, y - 3, 5, 7, "#ff802b");
  box(x - 1, y - 2, 3, 5, "#fff29c");
  box(x - 4, y - 4, 9, 1, "#a15630");
  box(x, y + 5, 1, 5, "#cc5735");
  glow(x, y, 22, "#ff8b2899");
}
function hero(x: number, y: number, t: number) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  const ink = "#151323";
  box(-6, 0, 4, 5, ink);
  box(2, 0, 4, 5, ink);
  for (let i = 0; i < 10; i++) {
    box(-4 - i / 2, -10 + i, 9 + i, 1, ink);
    box(-3 - i / 2, -10 + i, 7 + i, 1, "#9f372c");
    box(-2, -10 + i, 5, 1, "#492539");
  }
  orb(0, -14, 8, ink);
  orb(0, -15, 7, "#e06432");
  box(-6, -16, 13, 7, "#b43824");
  box(-3, -16, 10, 6, ink);
  box(0, -14, 1, 2, "#ffc778");
  box(5, -14, 1, 2, "#ffc778");
  box(-4, -21, 8, 1, "#ffab4a");
  box(-5, -10, 12, 2, "#ffb541");
  for (let i = 0; i < 13; i++)
    box(-5 - i, -10 + Math.sin(t * 3 + i * 0.3) * 2, 1, 3, "#ee5b29");
  box(6, -7, 7, 2, "#542a23");
  box(12, -12, 1, 7, ink);
  lamp(12, -2 + Math.sin(t * 3));
  g.restore();
}
function house(x: number, y: number, w: number, c: string, i: number) {
  box(x - w / 2, y, w, 70, c);
  for (let j = 0; j < w * 0.55; j++) {
    const a = Math.floor(j * 0.87) + Math.floor(((j * j) / w) * 0.46);
    box(x - a, y - w * 0.55 + j, 2 * a + 1, 2, c);
  }
  for (let j = -1; j <= 1; j++)
    if (rand(i + j) > 0.36) {
      box(x + j * w * 0.29 - 2, y + 4, 4, 7, "#ed9963");
      box(x + j * w * 0.29 - 2, y + 7, 4, 1, c);
      glow(x + j * w * 0.29, y + 7, 10, "#ff753844");
    }
}
// Brass-faced municipal clock and soot chimneys.
function tower(x: number, y: number, t: number) {
  const ink = "#101c29";
  box(x - 12, y - 17, 25, 94, ink);
  for (let i = 0; i < 28; i++) {
    const a = Math.floor(i * 0.55);
    box(x - a, y - 45 + i, 2 * a + 1, 1, ink);
  }
  box(x, y - 53, 1, 14, "#bd905a");
  for (const h of [-17, 15, 20]) box(x - 15, y + h, 31, 2, "#a27b4e");
  orb(x, y, 12, "#bd8547");
  orb(x, y, 10, "#ffdc89");
  for (let i = 0; i < 12; i++)
    box(
      x + Math.cos((i * Math.PI) / 6) * 8,
      y + Math.sin((i * Math.PI) / 6) * 8,
      1,
      1,
      ink,
    );
  box(x, y - 6, 1, 7, ink);
  for (let i = 0; i < 7; i++)
    box(x + i * Math.cos(t * 0.2), y + i * Math.sin(t * 0.2), 1, 1, ink);
  for (let i = -1; i <= 1; i++) box(x + 6 * i - 1, y + 26, 3, 12, "#d58c4c");
  glow(x, y, 26, "#ff993c44");
}
function seal(x: number, y: number) {
  orb(x, y, 8, "#511e28");
  orb(x - 1, y - 1, 7, "#a33937");
  orb(x, y, 5, "#682537");
  box(x - 3, y - 2, 7, 1, "#ffb368");
  box(x - 2, y - 1, 1, 4, "#ffb368");
  box(x + 2, y - 1, 1, 2, "#ffb368");
}
const stones = document.createElement("canvas");
stones.width = stones.height = 128;
function pave() {
  const old = g;
  g = stones.getContext("2d")!;
  box(0, 0, 128, 128, "#17212a");
  for (let i = 0; i < 8; i++)
    for (let j = -1; j < 4; j++) {
      const x = j * 32 + (i % 2) * 16,
        y = i * 16,
        n = rand(i * 8 + j);
      const c = ["#232e35", "#26343b", "#222e38", "#28363d"][Math.floor(n * 4)];
      box(x + 1, y + 2, 30, 12, c);
      box(x + 3, y, 26, 15, c);
      box(x + 5, y, 7 + Math.floor(n * 16), 1, "#39444a");
      box(x + 9, y + 7, 2 + n * 4, 2, "#202b33");
    }
  g = old;
}
let paved = false;
export function title(ctx: Pen, w: number, h: number, t: number) {
  g = ctx;
  const x = Math.floor(w / 2),
    y = Math.floor(h * 0.61);
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#090f20");
  sky.addColorStop(0.58, "#467a83");
  sky.addColorStop(1, "#080e1b");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 1; i < 180; i++)
    box(rand(i) * w, rand(i + 300) * y, 1, 1, "#c4f4ff88");
  glow(x, y - 55, 107, "#89fff960");
  orb(x, y - 52, 32, "#a1d8ce");
  orb(x - 3, y - 54, 29, "#bde5cd");
  for (let i = 1; i < 34; i++)
    box(
      ((rand(i) * w + t * 2) % (w + 80)) - 80,
      y - 95 + rand(i + 4) * 92,
      rand(i + 8) * 80,
      2,
      "#bff8f32a",
    );
  for (let j = 0; j < 3; j++)
    for (let i = -20; i <= 20; i++) {
      const a = i * 32 + j * 12;
      if (Math.abs(a) < 32 + j * 13) continue;
      house(
        x + a,
        y - 22 + 18 * j - rand(i + 54 * j) * 28,
        30 + j * 10,
        ["#315663", "#203947", "#102235"][j],
        i + j,
      );
    }
  for (let i = -6; i <= 6; i++) {
    if (!i) continue;
    const a = x + i * 53,
      b = y - 61 - rand(i + 38) * 33;
    for (let j = 0; j < 10; j++) {
      const age = (t * 7 + j * 4) % 40;
      orb(a + age * 0.66, b - age, 4 + age * 0.28, "#1d293640");
    }
    box(a - 4, b, 9, 94, "#172733");
    box(a - 5, b, 11, 3, "#855e42");
    for (let v = 0; v < 4; v++) box(a - 4, b + 7 + v * 8, 9, 2, "#35404a");
  }
  tower(x - Math.min(w * 0.27, 100), y - 63, t);
  if (w > 300) tower(x + 136, y - 48, t + 6);
  for (let i = 0; i < 60; i++)
    box(rand(i + 5) * w, y - 14 + rand(i) * 26, 60, 2, "#69b9bc15");
  box(0, y + 12, w, h, "#0a1323");
  for (let i = 0; i < 240; i++)
    box(
      rand(i + 10) * w,
      y + 12 + rand(i) * 64,
      rand(i + 6) * 27,
      1,
      "#57938f26",
    );
  for (const s of [-1, 1]) {
    const a = x + s * Math.min(w * 0.41, 151);
    box(a - 3, y - 100, 6, 119, "#0a1422");
    box(a - 12, y - 95, 25, 4, "#0a1422");
    for (let i = 0; i < 4; i++) {
      const b = a + s * (i * 26 - 9),
        l = y - 76 + Math.sin(i) * 18;
      box(b, y - 91, 1, l - y + 91, "#101525");
      lamp(b, l);
    }
    for (let i = 0; i < 9; i++) box(a + s * i * 16, y - 6, 3, 23, "#081320");
  }
  for (let i = 0; i < 7; i++)
    box(
      x - 41 - i * 6,
      y + 4 + i * 3,
      82 + i * 12,
      3,
      i % 2 ? "#292235" : "#42313a",
    );
  glow(x + 9, y, 46, "#ff8f4055");
  hero(x, y, t);
  for (let i = 0; i < 55; i++)
    box(
      rand(i) * w,
      y + 16 - ((rand(i + 6) * 110 + t * 6) % 110),
      1,
      1,
      "#ffc66a",
    );
}
export function field(ctx: Pen, w: number, h: number, r: Run, z: number) {
  g = ctx;
  const t = r.t;
  box(0, 0, w, h, "#122332");
  g.save();
  g.translate(w / 2, h / 2);
  g.scale(z, z);
  g.translate(-r.p.x, -r.p.y);
  const a = C.arena;
  if (!paved) {
    pave();
    paved = true;
  }
  for (
    let i = Math.floor((r.p.x - w / z / 2) / 64);
    i <= (r.p.x + w / z / 2) / 64;
    i++
  )
    for (
      let j = Math.floor((r.p.y - h / z / 2) / 64);
      j <= (r.p.y + h / z / 2) / 64;
      j++
    ) {
      const x = i * 64,
        y = j * 64,
        n = rand(i * 71 + j);
      if (x < -a || x >= a || y < -a || y >= a) {
        box(x, y, 64, 64, "#080f1a");
        if (n > 0.35) house(x + 32, y + 24, 52, "#192938", i);
        continue;
      }
      g.drawImage(
        stones,
        Math.abs(i % 2) * 64,
        Math.abs(j % 2) * 64,
        64,
        64,
        x,
        y,
        64,
        64,
      );
      if (n > 0.93) {
        orb(x + 32, y + 32, 24, "#917447");
        orb(x + 32, y + 32, 22, "#161f28");
        for (let k = -2; k <= 2; k++)
          box(x + 30 + k * 6, y + 17, 3, 30, "#534e43");
        seal(x + 34, y + 34);
      }
      if (n > 0.68)
        for (let k = 0; k < 9; k++)
          box(x + n * 30 + k * 2, y + 18, 2, -rand(k) * 9, "#376055");
      if (n < 0.045) {
        box(x, y, 5, 30, "#091423");
        g.save();
        g.translate(x + 2, y);
        g.scale(2, 2);
        lamp(0, 0);
        g.restore();
      }
    }
  g.translate(r.p.x, r.p.y);
  for (let i = 1; i < 16; i++)
    glow(
      ((rand(i) * 1200 + t * 16) % 1200) - 600,
      rand(i + 7) * 870 - 435,
      186,
      "#80cfd020",
    );
  glow(0, 0, 164, "#ffae4144");
  g.translate(-r.p.x, -r.p.y);
  const q = r.warning;
  if (q && q.at > t) {
    orb(q.x, q.y, C.blast, "#ff485455");
    orb(
      q.x,
      q.y,
      C.blast * Math.max(0, 1 - (q.at - t) / C.warning),
      "#ff706b66",
    );
  }
  for (const m of r.mobs) {
    const info = C.enemies[m.id],
      c = m.flash > t ? "#fff" : info[5],
      d = "#131424";
    g.save();
    g.translate(m.x, m.y + Math.sin(t * 6 + m.x) * 3);
    g.scale(info[4] / 8, info[4] / 8);
    box(-6, 6, 12, 3, "#080f1baa");
    if ((m.mark ?? 0) > t) seal(0, -16);
    if ((m.slow ?? 0) > t) orb(0, 0, 12, "#05061399");
    if (m.id >= 3) {
      g.save();
      g.translate(5, 6);
      g.scale(0.5, 0.5);
      seal(0, 0);
      g.restore();
    }
    box(-3, -11, 7, 1, "#dfab64");
    box(-2, -10, 1, 2, "#dfab64");
    box(2, -10, 1, 1, "#dfab64");
    if (m.id === 0) {
      orb(6, -2, 4, c);
      orb(6, -2, 2, d);
      box(-7, -6, 13, 10, c);
      box(-5, 4, 9, 2, c);
      box(-6, -5, 11, 2, "#594650");
    }
    if (m.id === 1) {
      for (const s of [-1, 1]) {
        orb(s * 4, 4, 4, c);
        orb(s * 4, 4, 2, d);
        for (let i = 0; i < 10; i++)
          box(s * (i - 3) * 0.8 - 1, -i, 3, 2, "#dfe5ff");
      }
    }
    if (m.id === 2) {
      box(-8, -4, 16, 10, c);
      box(-10, -6, 20, 2, "#f8c9ff");
      box(-2, -9, 4, 3, c);
    }
    if (m.id === 3) {
      orb(0, 0, 8, c);
      orb(0, 0, 6, d);
      box(0, -5, 1, 6, c);
      box(0, 0, 4, 1, c);
    }
    if (m.id === 4) {
      box(-7, -10, 14, 18, c);
      box(-6, -9, 12, 16, "#652e4c");
      box(0, -9, 1, 16, c);
      box(-5, 2, 11, 4, d);
      box(-4, 2, 2, 2, c);
      box(2, 2, 2, 2, c);
    }
    for (const s of [-1, 1]) {
      box(s * 3 - 2, -2, 4, 4, d);
      box(s * 3 - 1, -1, 2, 2, "#ff4659");
    }
    g.restore();
  }
  for (const b of r.hits) {
    g.globalAlpha = Math.max(0, 1 - (t - b.time) / C.hitDuration);
    g.strokeStyle = b.color;
    g.lineWidth = b.line ? b.radius : 3;
    g.beginPath();
    g.moveTo(b.from.x, b.from.y);
    g.lineTo(b.x, b.y);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.arc(b.x, b.y, b.radius, 0, 7);
    g.stroke();
    orb(b.x, b.y, b.radius, b.color + "33");
    const phase = (t - b.time) / C.hitDuration;
    const x = b.from.x + (b.x - b.from.x) * phase,
      y = b.from.y + (b.y - b.from.y) * phase;
    if (b.skill >= 9) {
      box(x - 10, y - 6, 20, 13, "#f4dba4");
      orb(x, y, 4, "#a53331");
    }
    if (b.skill === 4) orb(b.x, b.y, b.radius, "#15121c99");
    if (b.skill >= 6 && b.skill <= 8) {
      g.save();
      g.translate(b.x, b.y);
      g.rotate(0.7);
      box(-9, -17, 18, 34, "#90cddb");
      box(-5, -15, 4, 29, "#edffff");
      g.restore();
    }
    g.globalAlpha = 1;
  }
  g.translate(r.p.x, r.p.y);
  g.scale(2, 2);
  hero(0, 0, t);
  g.restore();
}
