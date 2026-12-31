import { cfg as C } from "./config.js";
import { sounds as fuller } from "./rich.js";
const tau = 2 * Math.PI;
// Each recipe is mixed to a single voice. No files, no network requests.
function synth(ctx, notes, length) {
  const b = ctx.createBuffer(1, Math.ceil(C.rate * length), C.rate);
  add(b.getChannelData(0), notes);
  return b;
}
export function add(a, notes) {
  for (const [f, d, n, v, start = 0, end = f, bow = false] of notes) {
    let phase = 0,
      low = 0;
    for (let i = 0; i < d * C.rate; i++) {
      const u = i / (d * C.rate),
        j = i + Math.floor(start * C.rate);
      phase += (tau * (f + (end - f) * u)) / C.rate;
      low += (Math.random() * 2 - 1 - low) * Math.min(1, f / 1800);
      const env = bow
        ? Math.sin(Math.PI * u) ** 2
        : Math.min(1, i / 36) * (1 - u) ** 3;
      a[j] += env * v * ((1 - n) * Math.sin(phase) + n * low);
    }
  }
}
function score() {
  const layers = [[], [], [], [], []];
  for (let i = 0; i < 4; i++) {
    const root = [82, 77, 92, 73][i];
    for (const f of [root, root * 2.017])
      layers[0].push([f, 4, 0, 0.17, i * 4, f + 1, true]);
    layers[0].push([110, 4, 1, 0.23, i * 4, 110, true]);
    layers[2].push([root * 3.07, 4, 0.08, 0.14, i * 4, root * 3, true]);
  }
  for (const [t, f, d, v] of C.bells)
    for (const k of [1, 2.71]) layers[1].push([f * k, d, 0, v / k, t]);
  for (let i = 0; i < 32; i++) {
    layers[1].push([i % 2 ? 1760 : 920, 0.06, 0.78, 0.14, i / 2]);
    layers[2].push([124, 0.31, 0.12, 0.25, i / 2, 63]);
    layers[3].push(
      [i % 3 ? 89 : 142, 0.46, 0.22, 0.39, i / 2, 41],
      [508, 0.16, 0.6, 0.18, i / 2 + 0.25],
    );
  }
  // Full Lamp: bright rising bells in place of the dark beat.
  for (let i = 0; i < 64; i++)
    layers[4].push([
      [330, 415, 494, 659, 494, 415, 740, 659][i % 8] * (i % 16 > 7 ? 1.5 : 1),
      0.42,
      0.03,
      i % 4 ? 0.09 : 0.15,
      i / 4,
    ]);
  return layers;
}
// Every effect comes as { rate, length, jobs(into) }: those of rich.js, and the
// simpler ones written down in config.js.
const plain = {},
  recipe = (key) =>
    fuller[key] ??
    (C.sounds[key] &&
      (plain[key] ??= {
        rate: C.rate,
        length: Math.ceil(
          C.rate * Math.max(...C.sounds[key].map(([, d, , , s = 0]) => s + d)),
        ),
        jobs: (into) => [() => add(into, C.sounds[key])],
      }));
export const keys = [...Object.keys(C.sounds), ...Object.keys(fuller)];
// `settings.instead` may hold others for some keys. Only the compare page uses it.
export function mix(ctx, settings = C, later = (fn) => fn()) {
  const node = (to) => {
    const g = ctx.createGain();
    g.connect(to);
    return g;
  };
  const out = ctx.createWaveShaper();
  out.curve = Float32Array.from(
    { length: 4097 },
    (_, i) => C.limit * Math.tanh((i - 2048) / 1400),
  );
  out.connect(ctx.destination);
  const master = node(out),
    music = node(master),
    fx = node(master),
    quiet = node(fx);
  // Rendering takes a while on a phone, so the game passes a `later` that puts
  // each piece in its own moment. Every layer joins at the same place in the bar.
  const layers = score().map((notes) => {
    const g = node(music);
    g.gain.value = 0;
    // A few notes at a time, so no single moment is long enough to notice.
    const b = synth(ctx, [], C.loop),
      part = 3;
    for (let i = 0; i < notes.length; i += part)
      later(() => add(b.getChannelData(0), notes.slice(i, i + part)));
    later(() => {
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.connect(g);
      const t = ctx.currentTime;
      src.start(t, t % C.loop);
    });
    return g;
  });
  const bank = new Map();
  function sketch(key) {
    const from = settings.instead?.[key] ?? recipe(key);
    if (!from || bank.has(from)) return bank.get(from);
    const buffer = ctx.createBuffer(1, from.length, from.rate),
      one = { buffer, jobs: from.jobs(buffer.getChannelData(0)) };
    bank.set(from, one);
    return one;
  }
  // One piece at a time when idle. A sound needed before that is finished at once.
  // Short ones come first: whoever is put in front last is first in line.
  const long = (key) => (settings.instead?.[key] ?? recipe(key)).length;
  const prepare = () => {
    for (const key of [...keys].sort((a, b) => long(b) - long(a)))
      later(() => {
        const one = sketch(key),
          next = () => one.jobs.shift()?.();
        next();
        for (let i = one.jobs.length; i > 0; i--) later(next, true);
      }, true);
  };
  const make = (key) => {
    const one = sketch(key);
    while (one.jobs.length) one.jobs.shift()();
    return one.buffer;
  };
  prepare();
  const last = new Map();
  let ends = [];
  function update(mode = "town", t = ctx.currentTime) {
    for (const [g, value] of [
      [master, settings.mute ? 0 : C.master],
      [music, settings.music],
      [fx, settings.effects],
      ...layers.map((g, i) => [
        g,
        (
          mode === "glow"
            ? i < 2 || i === 4
            : i <= ["menu", "town", "danger", "boss"].indexOf(mode)
        )
          ? 1
          : 0,
      ]),
    ])
      g.gain.setTargetAtTime(value, t, 0.035);
  }
  master.gain.value = 0;
  update();
  function play(key, step = 0, t = ctx.currentTime, pitch = 1) {
    const loud = [
      "warning",
      "hurt",
      "arrival",
      "defeat",
      "kill",
      "thud",
      "boss",
      "stamp",
      "toll",
      "tramp",
    ].includes(key);
    ends = ends.filter((e) => e > t);
    if (
      !keys.includes(key) ||
      ends.length >= C.voices - (loud ? 0 : 3) ||
      t - (last.get(key) ?? -1) < C.group
    )
      return false;
    last.set(key, t);
    const src = ctx.createBufferSource();
    src.buffer = make(key);
    src.playbackRate.value =
      pitch * (0.97 + Math.random() * 0.06) * 2 ** (Math.min(step, 12) / 12);
    ends.push(t + src.buffer.duration / src.playbackRate.value);
    if (loud) {
      quiet.gain.cancelScheduledValues(t);
      quiet.gain.setTargetAtTime(0.42, t, 0.006);
      quiet.gain.setTargetAtTime(1, t + 0.095, 0.065);
    }
    src.connect(loud ? fx : quiet);
    src.start(t);
    return true;
  }
  return { play, update, prepare };
}
export function audio(settings = C) {
  let ctx,
    bus,
    mode = "town";
  // Short sounds first, then the music, one per idle moment.
  const jobs = [];
  let busy = false;
  const work = () => {
      jobs.shift()?.();
      if (jobs.length) setTimeout(work, 12);
      else busy = false;
    },
    start = () => {
      if (busy || !jobs.length) return;
      busy = true;
      setTimeout(work, 60);
    },
    line = (fn, first) => (first ? jobs.unshift(fn) : jobs.push(fn));
  document.addEventListener("visibilitychange", () => {
    if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
  });
  return {
    unlock() {
      if (!ctx) {
        ctx = new AudioContext();
        bus = mix(ctx, settings, line);
        start();
        bus.update(mode);
      }
      if (!document.hidden) ctx.resume();
    },
    play(...args) {
      return bus?.play(...args);
    },
    // Nothing left to make.
    idle: () => !!bus && !jobs.length,
    // After `settings.instead` changed: whatever is new gets built when idle.
    renew() {
      bus?.prepare();
      start();
    },
    update(m = mode) {
      mode = m;
      bus?.update(mode);
    },
  };
}
