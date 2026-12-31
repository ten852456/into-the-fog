// node feel/compare-check.mjs   the compare page, on a phone and sideways, then the
// same fight mixed twice and measured with ffmpeg. Nobody listens here.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer as serve } from "node:http";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";
import { sets } from "./choose.js";
import { describe } from "./measure.mjs";
const shots = "round18/";
mkdirSync(shots, { recursive: true });
// The one-file page as a phone would get it, from a plain web server.
const built = spawnSync(process.execPath, ["feel/build-compare.mjs"], {
  encoding: "utf8",
});
assert.equal(built.status, 0, built.stderr);
const html = readFileSync("compare/index.html");
assert.ok(html.includes("Permission is hereby granted"), "licence");
const web = serve((q, a) =>
  a.writeHead(200, { "content-type": "text/html" }).end(html),
);
await new Promise((r) => web.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${web.address().port}/`;
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--autoplay-policy=no-user-gesture-required"],
});
// Every sound that starts, and how many audio contexts there are.
const spy = () => {
  window.heard = [];
  window.contexts = 0;
  const A = window.AudioContext;
  window.AudioContext = class extends A {
    constructor(...a) {
      super(...a);
      window.contexts++;
    }
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) {
    if (!this.loop)
      window.heard.push([
        this.buffer.sampleRate,
        this.buffer.length,
        performance.now(),
      ]);
    return start.apply(this, a);
  };
  window.long = [];
  new PerformanceObserver((l) =>
    l.getEntries().forEach((e) => window.long.push(Math.round(e.duration))),
  ).observe({ entryTypes: ["longtask"] });
};
async function page(width, height, code) {
  const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    }),
    p = await context.newPage(),
    errors = [],
    tag = `${width} ${code}`;
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.addInitScript(spy);
  await p.goto(url);
  if (code === "th") await p.tap('[data-act="lang"]');
  const wide = () =>
    p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.ok(!(await wide()), tag + " wider than the screen");
  await p.screenshot({ path: `${shots}compare-${width}-${code}.png` });
  assert.equal(await p.locator("[data-name]").count(), 10);
  // Before anything is pressed there is no sound and no audio context.
  assert.deepEqual(await p.evaluate(() => [contexts, heard.length]), [0, 0]);
  const cut = (name) => p.locator(`[data-name="${name}"]`),
    hear = async (name, which, ms) => {
      await p.evaluate(() => (window.heard = []));
      await cut(name).locator(`[data-act="hear:${which}"]`).tap();
      await p.waitForFunction(() => window.heard.length, null, {
        timeout: 9000,
      });
      await p.waitForTimeout(ms);
      return p.evaluate(() => window.heard.map((v) => v[0] + ":" + v[1]));
    };
  for (const name of Object.keys(sets)) {
    const ms = name === "horde" ? 5300 : 1100,
      old = await hear(name, "old", ms),
      fresh = await hear(name, "fresh", ms);
    assert.equal(old.length, fresh.length, name);
    assert.ok(!old.some((v) => fresh.includes(v) && name !== "iron"), name);
  }
  assert.equal(await p.evaluate(() => contexts), 1);
  // Somebody else's code: read, played, kept, and refused when it is not one.
  const area = cut("Clock").locator("textarea");
  await cut("Clock").locator("summary").tap();
  await area.fill("fetch('//x')");
  await cut("Clock").locator('[data-act="paste"]').tap();
  assert.ok(await cut("Clock").locator('[role="status"]').isVisible());
  const code1 = "zzfx(...[1.3,,140,.01,.04,.2,1,1.4,-2,,,,,.6]); // Loaded 12";
  await area.fill(code1);
  await p.evaluate(() => (window.heard = []));
  await cut("Clock").locator('[data-act="paste"]').tap();
  await p.waitForFunction(() => window.heard.length);
  assert.equal(await p.evaluate(() => window.heard[0][1]), 11026);
  await cut("Sweep").locator('[data-act="keep:fresh"]').tap();
  await cut("horde").locator('[data-act="keep:fresh"]').tap();
  await p.reload();
  assert.equal(await p.textContent("output"), `Sweep\nClock=${code1}\nhorde`);
  // The fight, changed over while it runs.
  await p.locator("#fight").scrollIntoViewIfNeeded();
  await p.tap('[data-act="fight:old"]');
  await p.tap('[data-act="go"]');
  await p.evaluate(() => (window.heard = []));
  await p.waitForTimeout(5000);
  const before = await p.evaluate(() => window.heard.splice(0));
  await p.tap('[data-act="fight:fresh"]');
  await p.waitForTimeout(6500);
  const after = await p.evaluate(() => window.heard.splice(0));
  await p.screenshot({ path: `${shots}fight-${width}-${code}.png` });
  assert.ok(before.length > 20 && after.length > 20, tag);
  assert.ok(before.every((v) => v[0] === 22050 && v[1] !== 11026));
  assert.ok(after.some((v) => v[0] === 44100));
  await p.tap('[data-act="fight:picks"]');
  assert.equal(await p.evaluate(() => contexts), 1);
  await p.tap('[data-act="go"]');
  await p.evaluate(() => (window.heard = []));
  await p.waitForTimeout(700);
  assert.equal(await p.evaluate(() => window.heard.length), 0);
  assert.ok(!(await wide()));
  console.log(tag, before.length, after.length, { errors });
  assert.deepEqual(errors, []);
  await context.close();
}
// Runs in the page: a list of sounds through sound.js, as fast as it can.
const mixed = async ([log, name, music]) => {
  const { mix } = await import("/feel/sound.js"),
    { cfg } = await import("/feel/config.js"),
    { before, old } = await import("/feel/old.js"),
    c = new OfflineAudioContext(1, 48000 * 29, 48000),
    instead = Object.fromEntries(Object.keys(old).map((k) => [k, before(k)])),
    // Both sliders at the top is the worst that can happen.
    bus = mix(
      c,
      {
        ...cfg,
        effects: music ? 1 : cfg.effects,
        music: music ? 1 : 0,
        instead: name === "old" ? instead : {},
      },
      (fn) => fn(),
    );
  bus.update(music ? "boss" : "menu", 0);
  const said = {};
  for (const [key, step, t, pitch] of log) {
    const ok = bus.play(key, step, t + 0.3, pitch);
    (said[key] ??= [0, 0])[ok ? 0 : 1]++;
  }
  const b = (await c.startRendering()).getChannelData(0);
  let s = "";
  const i16 = new Uint8Array(
    Int16Array.from(b, (v) => Math.max(-1, Math.min(1, v)) * 32767).buffer,
  );
  for (let i = 0; i < i16.length; i += 8192)
    s += String.fromCharCode(...i16.subarray(i, i + 8192));
  return [btoa(s), said, Math.max(...(said.toll ?? [0]))];
};
// One fight, written down once and mixed twice by sound.js itself.
async function mixes() {
  const dev = await createServer({
    cacheDir: join(tmpdir(), "fog-vite-compare"),
    server: { host: "127.0.0.1", port: 5279, hmr: false, watch: null },
  });
  await dev.listen();
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(dev.resolvedUrls.local[0] + "feel/compare.html");
  for (const [path, trade] of [
    [0, "Sweep"],
    [3, "Bell"],
    [7, "Undertaker"],
  ]) {
    const log = await p.evaluate(async (path) => {
      let n = 77;
      const luck = Math.random;
      Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
      const [f, R, S, T, D, K] = await Promise.all(
          ["feel", "rules", "stages", "trades"]
            .map((v) => import(`/${v}.ts`))
            .concat(import("/pilot.mjs"), import("/feel/config.js")),
        ),
        at = S.stage(8);
      S.tune(at);
      const r = new R.Run(path, T.trades[path].skills[0], -1, at),
        log = [],
        play = f.sound.play;
      r.t = 48;
      r.knows = true;
      r.skills = [...T.trades[path].skills, 0, 1].map((id) => ({
        ...R.skill(id),
        l: 2,
      }));
      let t = 0;
      f.sound.play = (key, step = 0, _, pitch = 1) =>
        log.push([key, step, t, pitch]);
      f.reset();
      // feel.ts keeps "at most this often" by its own clock, the run's.
      for (; t < 28; t += 1 / 60) {
        const old = r.hp,
          { x, y } = D.dodge(r);
        r.step(1 / 60, x, y);
        f.after(r);
        const o = r.horde;
        if (o) {
          for (const s of [0, 1.7, 3.4])
            if (r.t >= o.warned + s && r.t - 1 / 60 < o.warned + s)
              log.push(["toll", 0, t, 1]);
          if (r.t >= o.at && r.t - 1 / 60 < o.at) log.push(["tramp", 0, t, 1]);
        }
        if (old > r.hp) log.push(["hurt", 0, t, 1]);
        Object.assign(r, {
          hp: r.full,
          xp: 0,
          queued: 0,
          embers: 0,
          cause: "",
        });
        r.finds.length = r.loot.length = 0;
      }
      f.sound.play = play;
      Math.random = luck;
      return log;
    }, path);
    const render = (list, name, music) =>
      p.evaluate(mixed, [list, name, music]);
    // How far the horde stands above the rest, at the moment it is heard.
    const stands = {};
    for (const name of ["old", "new"]) {
      const horde = (v) => ["toll", "tramp"].includes(v[0]),
        [only, rest] = await Promise.all(
          [horde, (v) => !horde(v)].map(async (f) => {
            const i = Buffer.from(
              (await render(log.filter(f), name, 0))[0],
              "base64",
            );
            return Float32Array.from(
              new Int16Array(i.buffer, i.byteOffset, i.length / 2),
              (v) => v / 32767,
            );
          }),
        );
      for (const [key, , t] of log.filter(horde)) {
        const at = Math.round((t + 0.3) * 48000),
          cut = (a) =>
            describe({ rate: 48000, a: a.slice(at, at + 48000 * 0.9) });
        ((stands[key] ??= {})[name] ??= []).push(
          cut(only).phone - cut(rest).phone,
        );
      }
    }
    const mean = (v) => v.reduce((x, y) => x + y, 0) / v.length;
    for (const [key, v] of Object.entries(stands)) {
      console.log(
        `${trade} ${key} against the fight, on a phone's speaker: old ${mean(v.old).toFixed(1)} dB, new ${mean(v.new).toFixed(1)} dB`,
      );
      assert.ok(mean(v.new) > mean(v.old) - 1, key + " is harder to hear");
    }
    for (const [name, music] of [
      ["old", 0],
      ["new", 0],
      ["new", 1],
    ]) {
      const out = await render(log, name, music);
      const tag = `${trade}-${name}${music ? "-full" : ""}`,
        raw = join(tmpdir(), tag + ".raw"),
        wav = `${shots}fight-${tag}.wav`;
      writeFileSync(raw, Buffer.from(out[0], "base64"));
      const ff = spawnSync(
        "ffmpeg",
        `-y -f s16le -ar 48000 -ac 1 -i ${raw} -af ebur128=peak=true ${wav}`.split(
          " ",
        ),
        { encoding: "utf8" },
      ).stderr;
      rmSync(raw);
      const last = ff.slice(ff.lastIndexOf("Summary:")),
        get = (k) => Number(new RegExp(k + ":\\s+(-?[\\d.]+)").exec(last)?.[1]);
      const said = Object.entries(out[1])
        .map(([k, [a, b]]) => `${k} ${a}${b ? "(-" + b + ")" : ""}`)
        .join(", ");
      console.log(tag, get("I") + " LUFS", get("Peak") + " dBTP", "|", said);
      assert.ok(get("Peak") < -0.5, "clips");
      if (name === "new")
        for (const k of ["toll", "tramp", "warning"])
          if (out[1][k]) assert.ok(out[1][k][0] > 0, k + " never got through");
    }
  }
  await dev.close();
}
try {
  const only = process.argv[2];
  if (only !== "mix")
    await Promise.all([
      page(390, 844, "en"),
      page(390, 844, "th"),
      page(844, 390, "en"),
    ]);
  if (only !== "page") await mixes();
  console.log("all parts passed");
} finally {
  await browser.close();
  web.close();
}
