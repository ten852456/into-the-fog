import { cfg as C } from "./config.js";
export function painter(g) {
  const { PI, sin, cos } = Math,
    T = 2 * PI;
  function dot(x, y, r, c, h = r) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, r, h, 0, 0, T);
    g.fill();
  }
  function poly(c, ...p) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.fill();
  }
  function glow(x, y, r, c) {
    let a = g.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, c);
    a.addColorStop(1, c.slice(0, 7) + "00");
    dot(x, y, r, a);
  }
  function town(w, h, x, y, t, danger, bend) {
    g.fillStyle = danger ? "#302939" : "#20343b";
    g.fillRect(-10, -10, w + 20, h + 20);
    for (let j = 0; j < h / 27; j++)
      for (let i = -1; i < w / 55; i++) {
        const a = i * 55 + (j % 2) * 27,
          b = j * 27;
        g.fillStyle = (i + j) % 3 ? "#020e191f" : "#a7cacc0a";
        g.fillRect(a, b, 53, 25);
      }
    for (let a of [42, w - 42])
      for (let b of [h * 0.21, h * 0.81]) {
        g.fillStyle = "#101e23";
        g.fillRect(a - 3, b - 44, 6, 63);
        dot(a, b + 19, 10, "#101e23", 4);
        glow(a, b - 38, 86 + 5 * sin(t / 95 + a), "#ffe6a04d");
        dot(a, b - 38, 6, "#ecd9a5", 10);
        poly("#121e24", a - 10, b - 46, a, b - 56, a + 10, b - 46);
      }
    const r = 118 + bend + 3 * sin(t / 126);
    let fog = g.createRadialGradient(x, y, 20, x, y, Math.max(w, h) * 0.78);
    fog.addColorStop(0, "#ffeab732");
    fog.addColorStop(0.58, "#718a9612");
    fog.addColorStop(1, "#010813bf");
    g.fillStyle = fog;
    g.fillRect(-8, -8, w + 16, h + 16);
    for (let i = 0; i < 23; i++) {
      let a = ((i * 179 + t * 0.014) % (w + 300)) - 150,
        b = ((i * 117) % h) + sin(i + t / 1800) * 24;
      let d = Math.hypot(a - x, b - y) || 1,
        k = Math.max(1, (r + 60) / d);
      glow(x + (a - x) * k, y + (b - y) * k, 165, "#b7d5e21c");
    }
    for (let i = 0; i < 66; i++)
      dot(
        (i * 113 + t * 0.011) % w,
        h - ((i * 197 + t * 0.022) % h),
        1,
        "#dfdbcb77",
      );
  }
  function enemy(x, y, m, s, flash, squash, angle) {
    g.save();
    g.translate(x, y);
    dot(0, 8, 13 * s, "#05111996", 5 * s);
    g.rotate(angle);
    g.scale(s * (1 + squash), s * (1 - squash));
    let c = flash ? "#fffef4" : C.materials[m];
    if (m === "china") {
      dot(9, -3, 6, c);
      dot(9, -3, 3, "#28343d");
      poly(c, -10, -8, 10, -8, 6, 8, -6, 8);
      dot(0, -8, 10, "#52636a", 3);
    }
    if (m === "iron") {
      dot(0, 0, 13, c, 11);
      dot(0, -9, 13, "#566975", 4);
      dot(0, -13, 4, c, 3);
      dot(-13, -4, 4, c, 2);
      dot(13, -4, 4, c, 2);
    }
    if (m === "wood") {
      poly(c, -9, -11, 7, -12, 11, 7, -8, 9);
      poly("#674e40", -9, -8, 8, -9, 9, -6, -9, -5);
    }
    if (m === "brass") {
      poly(c, -5, -11, 5, -11, 10, 4, 13, 8, -13, 8, -10, 4);
      dot(0, 10, 3, c);
    }
    dot(0, 0, 6, "#162128", 3);
    dot(2, 0, 1.65, "#fff6da");
    g.restore();
  }
  function hero(x, y, trade, lean, swing, coat) {
    g.save();
    g.translate(x, y);
    dot(0, 13, 19, "#06171eaa", 7);
    g.translate(lean, 0);
    g.rotate(lean * 0.023);
    poly("#091720", -11, -7, 9, -6, 12, 14, -17 - coat, 15);
    poly("#497378", -9, -5, 6, -7, 9, 11, -14 - coat, 12);
    dot(0, -13, 10, "#15282f");
    dot(4, -12, 6, C.gold, 4);
    dot(-2, -19, 13, "#0a1a20", 4);
    dot(-2, -23, 8, "#233c41", 6);
    g.save();
    g.rotate(swing);
    g.fillStyle = "#c7ae7a";
    g.fillRect(5, -2, 32, 4);
    if (trade === "Sweep") poly("#dfcfae", 31, -5, 48, -15, 48, 15, 31, 5);
    else if (trade === "Mirror") {
      dot(36, 0, 10, C.gold, 13);
      dot(36, 0, 8, C.teal, 11);
    } else {
      g.fillStyle = C.gold;
      g.fillRect(27, -7, 18, 14);
      poly("#85afa9", 27, -7, 36, 2, 45, -7);
    }
    dot(14, 1, 5, "#eee1bc");
    g.restore();
    g.restore();
  }
  function warning(x, y, p, kind) {
    g.save();
    g.translate(x, y);
    const c = C.danger;
    g.shadowColor = "#020b12";
    g.shadowBlur = 3;
    g.strokeStyle = c;
    g.lineWidth = 4;
    if (kind === "pool") {
      dot(0, 0, 47 * Math.min(p, 1), "#ff58365e");
      g.beginPath();
      g.arc(0, 0, 47, 0, T);
      g.stroke();
      g.lineWidth = 1.4;
      g.strokeStyle = "#fff9ef";
      g.stroke();
      for (let i = 0; i < 12; i++) {
        g.rotate(T / 12);
        poly(c, -4, -47, 4, -47, 0, -37);
      }
    } else {
      let h = kind === "shot" ? 10 : 19;
      g.fillStyle = "#ff58365e";
      g.fillRect(-20, -h, 164 * Math.min(p, 1), h * 2);
      g.strokeRect(-20, -h, 164, 2 * h);
      g.strokeStyle = "#fff9ef";
      g.lineWidth = 1.4;
      g.strokeRect(-20, -h, 164, 2 * h);
      poly("#fff9ef", 132, -6, 141, 0, 132, 6);
      for (let i = 0; i < 140; i += 27)
        for (let k of [-1, 1])
          poly(c, i, h * k, i + 12, h * k, i + 12, (h - 7) * k);
      if (p >= 1) dot(-20 + 164 * Math.min(1, (p - 1) * 4), 0, h, c);
    }
    g.restore();
  }
  function skill(key, x, y, a, p, r) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const d = r * Math.min(1, p * p),
      c = C.teal;
    if (key === "bell" || key === "brush") {
      g.beginPath();
      g.arc(
        0,
        0,
        Math.max(2, d),
        key === "bell" ? 0 : -1.24,
        key === "bell" ? T : 1.24,
      );
      g.lineWidth = 15;
      g.strokeStyle = c;
      g.stroke();
    } else {
      dot(r, 5, 10, "#07181d88", 4);
      g.translate(
        key === "ash" ? r : d,
        key === "ash"
          ? -100 * (1 - Math.min(1, p * p))
          : -18 * sin(PI * Math.min(p, 1)),
      );
      if (key === "ember" || key === "spark" || key === "furnace") {
        poly(c, -31, -8, 0, -6, 8, 0, 0, 7, -24, 5, -10, 0);
        dot(0, 0, 8, C.gold, 5);
      } else if (key === "ash" || key === "soot") {
        for (let j = 0; j < 7; j++) dot(j * 5 - 16, 8 * sin(j), 6, c);
      } else if (key === "seal") {
        dot(0, 0, 12, C.gold);
        dot(0, 0, 7, c);
      } else if (["letter", "return"].includes(key)) {
        g.fillStyle = C.gold;
        g.fillRect(-12, -8, 24, 16);
        poly("#77c4be", -12, -8, 0, 2, 12, -8);
      } else
        for (let j = -1; j <= 1; j++)
          poly(c, -24, j * 16, 10, j * 10, -13, j * 16 + 6);
    }
    g.restore();
  }
  return { dot, poly, glow, town, enemy, hero, warning, skill };
}
