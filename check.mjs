// node check.mjs              every part side by side, then frame rate alone
// node check.mjs ui stages    only the named parts (lean, phone, holds, finds, win, ui, hub, back, stages, ranks, runs, built, fps)
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createServer as serve } from "node:http";
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname } from "node:path";
import { languages } from "./words.ts";
import { read } from "./lean.mjs";
import { made, rich, whole } from "./feel/rich.js";
import { cfg } from "./feel/config.js";
import { trades } from "./trades.ts";
const { en } = languages;
// LOOK="390 en" keeps one phone and one language of the lean part.
const wanted = process.argv.slice(2),
  has = (p) => !wanted.length || wanted.includes(p);
const shots = "round20/";
mkdirSync(shots, { recursive: true });
const port = Number(process.env.PORT || 5227);
const server = await createServer({
  // Parts run side by side, so each keeps its own prepared files.
  cacheDir: join(tmpdir(), "fog-vite-" + port),
  server: {
    host: "127.0.0.1",
    port,
    hmr: false,
    watch: null,
  },
});
await server.listen();
const dev = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
const born = new WeakMap();
// Upright, and the same phone and a smaller one on their side.
const phones = { 390: 844, 844: 390, 667: 375 };
async function open(width, url = dev, brisk = false) {
  const mobile = width in phones;
  const context = await browser.newContext({
    viewport: { width, height: phones[width] ?? 900 },
    hasTouch: mobile,
    isMobile: mobile,
    // Skips the pause before each card in the long runs.
    reducedMotion: brisk ? "reduce" : "no-preference",
  });
  born.set(context, Date.now());
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on(
    "response",
    (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()),
  );
  // A reload cancels whatever was still loading. That is not a fault.
  page.on("requestfailed", (r) => {
    if (r.failure()?.errorText !== "net::ERR_ABORTED")
      errors.push("failed " + r.url());
  });
  await page.goto(url);
  await page.waitForSelector("footer button", { timeout: 15000 });
  page.on("pageerror", (e) => console.log("page error", e.stack));
  const click = (s) => (mobile ? page.tap(s) : page.click(s));
  const snap = async (name, wait = 250) => {
    await page.waitForTimeout(wait);
    await page.screenshot({ path: shots + width + "-" + name + ".png" });
  };
  return { page, errors, click, snap, mobile };
}
// Lifts one card on the character screen.
const lift = (page, path = 0) => page.click(`.tarot[data-path="${path}"]`);
// From a stage's sheet into it. A stage never tried asks who goes first.
async function enter(page) {
  await page.click(".city .main");
  if (!(await page.locator("main.trade").count())) return;
  await lift(page, await page.evaluate(() => window.qa.save.last));
  await page.click(".go .main");
}
// The home button for the free five-minute mode.
const freely = (page) => page.click('[data-to="free"]');
// Puts the page into one language before anything else happens.
async function speaking(page, code) {
  if (code === "en") return;
  await page.click("#lang");
  await page.waitForFunction((c) => document.documentElement.lang === c, code);
}
const steerWell = async () => {
  const { dodge } = await import("/pilot.mjs");
  window.qa.steer = (r) => dodge(r);
};
const fits = () =>
  [
    ...document.querySelectorAll(
      "article,button,.who,.about,.detail,.stage,.side,.kept,.go,.tools",
    ),
  ]
    .filter(
      (e) =>
        // Faces are cropped on purpose.
        !e.closest(".scroll,#hud,.tarot,.fan,.rematch,.who,.node") &&
        (e.scrollWidth > e.clientWidth + 1 ||
          e.scrollHeight > e.clientHeight + 1),
    )
    .map((e) => [
      e.className,
      e.textContent.slice(0, 30),
      e.scrollHeight,
      e.clientHeight,
    ]);
// The figures keep whole pixels and stay on screen.
const sharp = () => {
  const i = document.querySelector("img.art"),
    b = i.getBoundingClientRect();
  return (
    b.width % i.naturalWidth === 0 &&
    b.width / i.naturalWidth === b.height / i.naturalHeight &&
    b.top >= 0 &&
    b.top < innerHeight / 2 &&
    getComputedStyle(i).imageRendering === "pixelated" &&
    i.src.split("portrait-")[1]
  );
};
// A whole game with one trade and branch, through the real screens.
// Losing goes back to the trade screen and tries again, as a player would.
let unbound = 0;
async function run(width, path, branch) {
  const { page, errors, click, snap } = await open(width, dev, true);
  const name = names[path] + (branch ? "B" : "A");
  let tries = 0,
    won = false;
  const seen = new Set();
  // Those who joined later need the town cleared.
  if (path > 2) {
    await dress(page, 15, 0);
    await page.evaluate(async (path) => {
      const v = await import("/save.ts");
      window.qa.save.stages[v.stageOf(path)] = {
        tries: 1,
        wins: 1,
        time: 200,
        left: 50,
      };
      v.keep(window.qa.save);
    }, path);
  }
  await freely(page);
  while (!won && tries < 6) {
    if (tries++) await page.click(".end .change");
    assert.ok(await page.locator(".go .main").isDisabled());
    await lift(page, path);
    assert.deepEqual(await page.evaluate(fits), []);
    await click(".go .main");
    assert.deepEqual(
      await page.evaluate(() => [
        window.qa.run.path,
        window.qa.run.skills.map((s) => s.id),
        window.qa.run.tonight >= 0,
      ]),
      [path, [3 + path * 3], true],
    );
    await page.evaluate(steerWell);
    await page.evaluate(() => (window.qa.speed = 40));
    let shot = tries > 1;
    for (;;) {
      await page.waitForFunction(
        (want) =>
          document.querySelector("article") || (want && window.qa.run.t > 262),
        !shot,
        { timeout: 60000 },
      );
      if (!(await page.locator("article").count())) {
        await page.evaluate(() => (window.qa.speed = 1));
        await page.waitForTimeout(200);
        if (!(await page.locator("article").count())) {
          await snap(name + "-late", 0);
          shot = true;
        }
        await page.evaluate(() => (window.qa.speed = 40));
        continue;
      }
      if (await page.locator(".end").count()) break;
      const kind = await page.evaluate(() => window.qa.run.decision);
      if (!seen.has(kind)) {
        seen.add(kind);
        assert.deepEqual(await page.evaluate(fits), []);
      }
      if (await page.locator(".turning").count())
        await page.evaluate(() => document.querySelector(".turning")?.click());
      else if (kind === "branch")
        await page.click(`[data-key="side${branch}"]`);
      else if (kind === "risk") await page.locator(".pick").last().click();
      else {
        // Build first: skip stat cards while a skill is on offer.
        // One pair of this trade goes first, so that its engine is played too.
        const at = await page.locator(".pick").evaluateAll(
          async (a, [path, branch]) => {
            const { C } = await import("/config.ts"),
              { T } = await import("/words.ts"),
              names = C.engines[path * 2 + branch].parts.map(
                (id) => T.skills[id][0],
              ),
              find = (f) => a.findIndex(f),
              pair = find((b) =>
                names.includes(b.querySelector("strong")?.textContent.trim()),
              ),
              bind = find((b) => /^e/.test(b.dataset.key ?? ""));
            return Math.max(
              0,
              bind >= 0
                ? bind
                : pair >= 0
                  ? pair
                  : find((b) => b.querySelector(".pips")),
            );
          },
          [path, branch],
        );
        await page.locator(".pick").nth(at).click();
      }
    }
    won = await page.evaluate(
      () => window.qa.run.won && !window.qa.run.cause && window.qa.run.t >= 300,
    );
    assert.equal(
      await page.evaluate(sharp),
      names[path] + (won ? "-calm-face.png" : "-hurt-face.png"),
    );
    assert.deepEqual(await page.evaluate(fits), []);
    if (won || tries === 1) await snap(name + (won ? "-win" : "-loss"));
  }
  const result = await page.evaluate(() => {
    const r = window.qa.run,
      s = JSON.parse(localStorage.fogSave);
    return {
      level: r.level,
      runes: r.runed,
      bound: !!r.engine,
      cap: Math.round(r.spikes.cap),
      coins: s.coins,
      records: Object.keys(s.records),
    };
  });
  console.log("run", width, name, { won, tries, ...result, errors });
  assert.ok(won);
  // The pair is not always dealt in time: about one run in twenty-five.
  unbound += Number(!result.bound);
  assert.ok(unbound <= 4 && result.coins > 0);
  assert.deepEqual(result.records.sort(), [path + "", path + "." + branch]);
  assert.deepEqual(errors, []);
  await page.context().close();
}
const names = [
  "sweep",
  "mirror",
  "carrier",
  "bell",
  "clock",
  "lamp",
  "weaver",
  "undertaker",
];
async function ui(width) {
  const { page, errors, click, snap, mobile } = await open(width);
  const set = (f, a) => page.evaluate(f, a);
  const tidy = async () => assert.deepEqual(await set(fits), []);
  // A save from the first versions, and an unreadable one, both load.
  await set(() => {
    localStorage.best = "321";
    localStorage.fogSave = "{broken";
    localStorage.fogSettings = "nope";
  });
  await page.reload();
  await page.waitForSelector("footer button");
  assert.ok((await page.textContent("footer")).includes("321"));
  assert.equal(await set(() => localStorage.fogSaveBroken), "{broken");
  await snap("title");
  await click("#options");
  await click("#credits");
  await click("[data-back]");
  await click("[data-back]");
  await freely(page);
  assert.equal(await page.locator(".tarot").count(), 3);
  assert.ok(await page.locator(".night .bad").count());
  await snap("trade");
  // Tonight's event is settled before the run and survives a reload.
  const night = await page.textContent(".night");
  await page.reload();
  await freely(page);
  assert.equal(await page.textContent(".night"), night);
  await lift(page);
  // Coins buy another starting skill and new nights.
  await click("[data-info]");
  await page.locator(".starts button").nth(1).click();
  assert.ok((await page.textContent(".note")).includes("more coins"));
  await tidy();
  await set(() => {
    const s = JSON.parse(localStorage.fogSave);
    localStorage.fogSave = JSON.stringify({
      ...s,
      coins: 130,
      records: {
        0: { runs: 9, wins: 4, time: 300, kills: 1012 },
        "0.0": { runs: 5, wins: 3, time: 300, kills: 1012 },
        0.1: { runs: 4, wins: 1, time: 300, kills: 951 },
      },
    });
  });
  await page.reload();
  await freely(page);
  await lift(page);
  await click("[data-info]");
  await page.locator(".starts button").nth(1).click();
  await tidy();
  await snap("trade-records");
  await click("[data-back]");
  await click(".go .round");
  await page.locator(".shop .card").first().click();
  await snap("shop");
  await tidy();
  assert.equal(await page.locator(".shop .card:disabled").count(), 3);
  await click("[data-back]");
  await lift(page);
  await click(".go .main");
  assert.deepEqual(await set(() => window.qa.run.skills.map((s) => s.id)), [4]);
  assert.equal(await page.locator("#guide button").count(), 1);
  const walked = () =>
    page.waitForFunction(() => window.qa.run.p.y < -20, null, {
      timeout: 5000,
    });
  if (mobile) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 200, y }] : [],
      });
    await touch("touchStart", 600);
    await touch("touchMove", 550);
    await walked();
    await touch("touchEnd");
  } else {
    await page.keyboard.down("ArrowUp");
    await walked();
    await page.keyboard.up("ArrowUp");
  }
  // Pause stops the clock. Glossary, map and settings come back to it.
  await click("#pause");
  const t = await set(() => window.qa.run.t);
  await page.waitForTimeout(250);
  assert.equal(await set(() => window.qa.run.t), t);
  // Under load the picture may still be on its way.
  await page.waitForFunction(
    () => document.querySelector(".held img")?.complete,
  );
  assert.ok(await set(() => document.querySelector(".held img").naturalWidth));
  await tidy();
  await click(".menu .tile:nth-of-type(1)");
  // Only what has happened has a name. The rest is a dark shape and a count.
  {
    const known = await set(() => window.qa.save.known.length);
    assert.equal(await page.locator(".words .skills button").count(), known);
    assert.equal(await page.locator(".words .dark").count(), 35 - known);
    assert.ok((await page.textContent(".words h2")).endsWith(`${known}/35`));
  }
  await snap("words");
  await click("[data-back]");
  await click(".menu .tile:nth-of-type(3)");
  await page.locator('input[data-key="speed"]').press("ArrowLeft");
  await page.locator('input[data-key="large"]').check();
  await click("[data-back]");
  await snap("pause-large");
  await tidy();
  await page.reload();
  await page.waitForSelector("footer button");
  assert.equal(await set(() => JSON.parse(localStorage.fogSettings).speed), 90);
  await freely(page);
  await snap("trade-large");
  // Large text may scroll on a phone, but nothing is cut off sideways.
  if (mobile)
    assert.ok(
      await set(() => {
        const a = document.querySelector("article");
        return a.scrollWidth <= a.clientWidth + 1;
      }),
    );
  else await tidy();
  await set(() => localStorage.removeItem("fogSettings"));
  await page.reload();
  // Tutorial can be replayed and skipped, and does not come back by itself.
  await freely(page);
  await lift(page);
  await click(".go .main");
  assert.equal(await page.locator("#guide button").count(), 0);
  await page.reload();
  await click("#replay");
  await lift(page);
  await click(".go .main");
  await click("#guide button");
  await page.waitForTimeout(120);
  assert.equal(await page.locator("#guide button").count(), 0);
  // The lesson is the first stage. The scenes below need the free mode's clock.
  assert.equal(await set(() => window.qa.run.stage.key), "1-1");
  await page.reload();
  await freely(page);
  await lift(page);
  await click(".go .main");
  // Staged moments, each caught as it happens.
  const stage = async (name, path, prepare, ready) => {
    await set(
      ([path, code]) => {
        const r = window.qa.run;
        window.qa.steer = () => ({ x: 0, y: 0 });
        window.qa.speed = 1;
        Object.assign(r, {
          path,
          branch: -1,
          open: false,
          engine: undefined,
          apart: true,
          t: 120,
          hp: 100,
          mobs: [],
          sparks: [],
          hits: [],
          pending: [],
          pools: [],
          zones: [],
          ghosts: [],
          news: [],
          cloud: undefined,
          steam: undefined,
          echo: undefined,
          swingAt: 9999,
          stampAt: 9999,
          moveAt: 9999,
          readyAt: 9999,
          level: 1,
          // Whatever the last scene earned must not open a card in this one.
          xp: 0,
          queued: 0,
          charge: 0,
          callout: undefined,
          marked: undefined,
          bursts: [],
          mini: true,
          carriers: 9,
          settled: true,
          next: 999,
          nextSteam: 999,
          warning: undefined,
          flare: undefined,
          immune: 0,
          ward: 0,
          skills: [],
          spikes: { wake: 75 },
        });
        r.seen.clear();
        const place = (id, x, y, more = {}) =>
          r.mobs.push({
            id,
            x: r.p.x + x,
            y: r.p.y + y,
            hp: 900,
            flash: 0,
            rest: 999,
            ...more,
          });
        const give = (id, rune, more = {}) => {
          const s = {
            id,
            l: 3,
            r: rune < 0 ? [] : [rune],
            damage: 0,
            next: 0,
            casts: 0,
            walked: 190,
            ...more,
          };
          r.skills.push(s);
          return s;
        };
        const ring = (n, d, more) => {
          for (let i = 0; i < n; i++)
            place(
              i % 3,
              Math.cos(i * 1.9) * (d + (i % 4) * 14),
              Math.sin(i * 1.9) * (d + (i % 4) * 14),
              more,
            );
        };
        new Function("r", "place", "give", "ring", code)(r, place, give, ring);
      },
      [path, prepare],
    );
    await page
      .waitForFunction(new Function("return " + ready), null, {
        timeout: 8000,
        polling: "raf",
      })
      .catch(async (e) => {
        const now = await set(() => [
          document.querySelector("main").className,
          window.qa.run.decision,
          window.qa.run.t,
          window.qa.run.cause,
        ]);
        throw new Error(name + " never came: " + now, { cause: e });
      });
    await page.screenshot({ path: shots + width + "-" + name + ".png" });
  };
  const after = (n) => `qa.run.t-120>${n}`;
  await stage(
    "states",
    0,
    "place(0,-90,-90,{burn:999,burnHit:0});place(0,90,-90,{soot:999});place(2,-90,70,{mark:999});place(1,95,70,{crack:999});r.known.clear();r.discover('s0',r.mobs[0])",
    after(0.2),
  );
  await stage(
    "soot-fire",
    0,
    "ring(9,110,{soot:999});give(3,3);r.branch=0;r.open=true",
    "qa.run.bursts.length>1&&qa.run.t-qa.run.bursts[0].at>.12",
  );
  await stage(
    "cloud",
    0,
    "ring(9,120,{soot:999});give(4,5);r.branch=1;r.open=true",
    "qa.run.cloud&&qa.run.t>120.25",
  );
  await stage(
    "wake",
    0,
    "r.t=74.9;r.spikes={};ring(6,140,{})",
    "qa.run.flare&&qa.run.t-qa.run.flare.at>.3",
  );
  await stage(
    "mirror-guard",
    1,
    "r.branch=0;r.open=true;r.readyAt=0;place(0,20,0);ring(7,130,{})",
    "qa.run.bursts.length>0&&qa.run.t-qa.run.bursts[0].at>.12",
  );
  await stage(
    "mirror-shards",
    1,
    "r.branch=1;r.open=true;r.swingAt=0;ring(9,150,{})",
    "qa.run.bursts.length>0&&qa.run.t-qa.run.bursts[0].at>.12",
  );
  await stage(
    "carrier-hunt",
    2,
    "r.branch=0;r.open=true;r.rank=9;r.moveAt=r.stampAt=0;place(2,120,-60,{hp:9000});ring(6,150,{})",
    "qa.run.marked&&qa.run.bursts.length>0",
  );
  await stage(
    "carrier-chain",
    2,
    "r.branch=1;r.open=true;r.moveAt=r.stampAt=0;place(2,60,-90,{hp:9000});ring(8,120,{})",
    "qa.run.marked&&qa.run.bursts.length>0&&qa.run.t>120.05",
  );
  // The same rune on different skills, and different runes, must look different.
  for (const [id, rune] of [
    [0, 0],
    [5, 0],
    [9, 1],
    [6, 1],
    [1, 2],
    [8, 2],
    [2, 3],
    [10, 3],
    [3, 4],
    [11, 4],
    [6, 5],
    [4, 5],
  ])
    await stage(
      "rune-" + rune + "-skill-" + id,
      Math.max(0, Math.floor(id / 3) - 1),
      `ring(8,120,{});give(${id},${rune})`,
      rune === 3 ? after(0.45) : after(0.12),
    );
  await stage(
    "engine",
    2,
    "r.t=230;r.branch=1;r.open=true;r.mini=true;ring(12,130,{});give(9,1);give(11,4);r.apart=false;r.bind(4)",
    "qa.run.t>230.2",
  );
  await stage(
    "elite",
    0,
    "place(0,110,-60,{elite:true,hp:300});ring(4,140,{})",
    after(0.2),
  );
  await stage(
    "doors",
    0,
    "r.t=272;r.final=true;r.branch=0;r.open=true;place(4,110,-90,{doors:3,born:271});r.mobs[0].hp=800;ring(5,150,{})",
    "qa.run.t>272.2",
  );
  await stage(
    "dash",
    0,
    "r.t=150;place(1,-150,-110);r.mobs[0].rest=0;place(1,155,60);r.mobs[1].rest=0",
    "qa.run.mobs.some(m=>m.dash) && qa.run.mobs.find(m=>m.dash).dash.at-qa.run.t<.3",
  );
  await stage(
    "risk",
    0,
    "r.t=70;r.settled=false;r.p={x:350,y:-440}",
    "qa.run.hold>.5",
  );
  await page.waitForSelector(".pick");
  await snap("risk-offer");
  await tidy();
  await page.locator(".pick").last().click();
  await click("#relic");
  await snap("relic");
  await tidy();
  await click("[data-back]");
  await click("#mini");
  await snap("map");
  await tidy();
  await click("[data-back]");
  // Every choice screen fits.
  const screen = async (name, code) => {
    await set((code) => {
      const r = window.qa.run;
      r.mobs = [];
      r.next = r.nextSteam = r.swingAt = 9999;
      new Function("r", code)(r);
    }, code);
    await page.waitForSelector(".pick");
    await snap(name, 450);
    await tidy();
    await page.locator(".pick").first().click();
    await page.waitForTimeout(60);
  };
  await screen(
    "branch",
    "r.t=160;r.path=1;r.branch=-1;r.open=true;r.carriers=9;r.settled=true",
  );
  await screen(
    "stoke",
    "r.skills=[];[6,7,1,2].forEach(i=>r.learn(i));r.cinders=[];r.tray=[];r.embers=1",
  );
  await screen("level", "r.gain(r.needed)");
  await screen(
    "bind-offer",
    "r.t=226;r.apart=false;r.skills.forEach((s,i)=>{s.l=3;s.r=i<4?[[1,0,2,3][i]]:[]})",
  );
  // A finished build takes its levels without a screen.
  await set(() => {
    const r = window.qa.run;
    r.learn(8);
    r.skills.forEach((s) => (s.l = 3));
    r.stats = [2, 2, 2];
    r.gain(r.needed);
  });
  await page.waitForTimeout(300);
  assert.equal(await page.locator("main.play").count(), 1);
  await click("nav button");
  await snap("skill");
  await tidy();
  await click("[data-back]");
  await set(() => {
    const r = window.qa.run;
    Object.assign(r, { hp: 1, readyAt: 9999, immune: 0, ward: 0 });
    r.skills.forEach((s) => (s.next = 9999));
    r.pending = [];
    r.spawn(0);
    r.engine = undefined;
    Object.assign(r.mobs.at(-1), r.p, { hp: 9000 });
  });
  await page.waitForSelector(".end");
  assert.equal(await set(sharp), "mirror-hurt-face.png");
  await snap("death");
  await tidy();
  await click(".end .main");
  assert.ok(await set(() => window.qa.run.t < 1 && window.qa.run.hp === 120));
  console.log("ui", width, { errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
// A save with every stage before `level` cleared and strong gear on.
const dress = async (page, level, plus, extra = {}) => {
  // Leave any run first, or its last counts would be written over this save.
  await page.reload();
  await page.waitForSelector("footer button");
  await page.evaluate(
    async ([level, plus, extra]) => {
      const g = await import("/gear.ts"),
        v = await import("/save.ts"),
        st = await import("/stages.ts"),
        s = window.qa.save;
      Object.assign(s, v.read(null), { picked: true, lang: s.lang });
      for (let i = 0; i < level; i++)
        s.stages[st.stage(i).key] = { tries: 2, wins: 1, time: 180, left: 62 };
      for (let slot = 0; slot < 3; slot++) {
        const i = g.make(Math.max(4, level), 1, plus > 4 ? 3 : 1, slot);
        v.stow(s, i);
        v.wear(s, i.id);
        i.plus = plus;
      }
      Object.assign(s, extra);
      v.keep(s);
    },
    [level, plus, extra],
  );
  await page.reload();
  await page.waitForSelector("footer button");
};
// Answers any screen that opens during a run, the way the buttons do it.
const clearCards = (page) =>
  page.evaluate(() => {
    const b =
      document.querySelector(".pick") ??
      document.querySelector("main.versus .go .main");
    b?.click();
    return !!b;
  });
// One stage or endless floor from the town map to its end screen. With plain
// gear it only has to finish cleanly, with strong gear it has to be won.
async function story(width, level, trade, rank = 1) {
  const { page, errors, snap } = await open(width, dev, true);
  // The mirror maker's careers are played in Thai, so both get every stage.
  await speaking(page, trade === 1 ? "th" : "en");
  const strong = rank > 1,
    tag = width + " " + ["sweep", "mirror", "carrier"][trade];
  await dress(page, level, strong ? 7 : Math.min(4, Math.floor(level / 2)), {
    last: trade,
    memories: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  });
  await page.evaluate(
    async ([level, rank, trade]) => {
      // Three different cards for each stage, so all nine get played.
      const s = window.qa.save,
        st = await import("/stages.ts");
      s.items.forEach((i, n) => (i.card = (trade * 3 + level + n * 2) % 9));
      for (let n = 1; n < rank; n++)
        s.stages[st.stage(level, n).key] = {
          tries: 1,
          wins: 1,
          time: 180,
          left: 50,
        };
    },
    [level, rank, trade],
  );
  await page.click("footer .main");
  await page.click("[data-back]");
  await page.evaluate(async (n) => {
    const st = await import("/stages.ts");
    // The map opens on the newest district.
    [...document.querySelectorAll(".tabs button")]
      .at(Math.min(3, Math.floor(n / 5)))
      .click();
    const at = [...document.querySelectorAll(".node")].find(
      (b) => b.getAttribute("aria-label") === st.nameOf(st.stage(n)),
    );
    at.click();
  }, level);
  const key = await page.evaluate(
    async ([n, k]) => (await import("/stages.ts")).stage(n, k).key,
    [level, rank],
  );
  assert.deepEqual(await page.evaluate(fits), []);
  if (!trade && (level % 5 === 0 || rank > 1)) await snap("map-" + key);
  await enter(page);
  await page.evaluate(steerWell);
  await page.evaluate(() => (window.qa.speed = 40));
  const until = Date.now() + 100000;
  let shot = trade !== level % 3 && !strong,
    streets = 0;
  for (;;) {
    assert.ok(Date.now() < until, key + " did not finish");
    const at = await page.evaluate(() => ({
      t: window.qa.run.t,
      key: window.qa.run.stage?.key,
      end: !!document.querySelector("main.end"),
      fork: !!document.querySelector(".fork"),
      bank: !!document.querySelector("main.bank"),
      party: !!document.querySelector("main.party"),
    }));
    assert.equal(at.key, key);
    if (at.end) break;
    if (at.bank) {
      await page.click(".bank .main");
      continue;
    }
    if (at.fork) {
      // Walk on once, then take the bonus home, so both answers are played.
      assert.deepEqual(await page.evaluate(fits), []);
      const n = await page.evaluate(() => window.qa.run.street);
      if (!streets && trade !== 1) await snap("street-" + key, 520);
      await page.waitForTimeout(520);
      const before = await page.evaluate(() =>
        JSON.parse(localStorage.fogSave),
      );
      assert.equal(before.live, null);
      assert.ok(before.stages[key].wins >= 1);
      await page
        .locator(".way")
        .nth(n ? 0 : 1)
        .click();
      streets++;
      continue;
    }
    if (at.party) {
      await page.waitForTimeout(400);
      await page.evaluate(() =>
        document.querySelector("main.party button")?.click(),
      );
    } else if (await clearCards(page)) continue;
    else if (!shot && at.t > (level % 5 === 4 ? (strong ? 152 : 213) : 100)) {
      await page.evaluate(() => (window.qa.speed = 1));
      await page.waitForTimeout(260);
      if (!(await page.locator("article").count())) {
        await snap("stage-" + key, 0);
        shot = true;
      }
      await page.evaluate(() => (window.qa.speed = 40));
    }
    await page.waitForTimeout(20);
  }
  assert.deepEqual(await page.evaluate(fits), []);
  await page.waitForTimeout(500);
  const out = await page.evaluate(() => {
    const s = JSON.parse(localStorage.fogSave),
      r = window.qa.run;
    return {
      won: r.won,
      found: r.found.length,
      tries: s.stages[r.stage.key].tries,
      live: s.live,
      coins: s.coins,
    };
  });
  if (out.won && !trade && (level % 5 === 0 || streets))
    await snap("end-" + key, 0);
  // One tap from here starts again or goes on.
  await page.click(".end .main");
  assert.equal(await page.locator("main.end").count(), 0);
  console.log("stage", tag, key, {
    won: out.won,
    streets,
    found: out.found,
    errors,
  });
  assert.ok(out.live === null && out.tries >= 1 && out.coins > 0);
  assert.deepEqual(errors, []);
  await page.context().close();
}
// Everything between runs: a new player, gear, forge, lines, cards and saves.
async function hub(width, code = "en") {
  const { page, errors, snap: shoot, mobile } = await open(width),
    W = languages[code],
    snap = (n, wait) => shoot(code === "en" ? n : n + "-" + code, wait);
  await speaking(page, code);
  const set = (f, a) => page.evaluate(f, a),
    tidy = async () => assert.deepEqual(await set(fits), []),
    button = (text) => page.locator("main button", { hasText: text }).first(),
    stored = () => set(() => JSON.parse(localStorage.fogSave));
  // First visit: home, one choice of trade, then playing.
  assert.equal(await page.locator("footer .menu button").count(), 1);
  await page.click("footer .main");
  await snap("first-trade");
  await tidy();
  await lift(page);
  await page.click(".go .main");
  assert.equal(await set(() => window.qa.run.stage.key), "1-1");
  assert.equal(await page.locator("#guide button").count(), 1);
  // A piece found in the street asks once, shows both sides and is worn in one tap.
  await set(async () => {
    const g = await import("/gear.ts"),
      r = window.qa.run;
    r.loot.push({ x: r.p.x + 20, y: r.p.y, at: -9, item: g.make(0, 1, 2, 0) });
  });
  await page.waitForSelector("main.versus");
  const t = await set(() => window.qa.run.t);
  await snap("find");
  await tidy();
  assert.equal(await set(() => window.qa.run.t), t);
  assert.ok(await page.locator(".lead .good").count());
  await page.click(".go .main");
  assert.equal((await stored()).worn[0], 1);
  assert.ok(await set(() => window.qa.run.kit.damage > 1));
  // A worse piece never interrupts, and both survive a closed tab.
  await set(async () => {
    const g = await import("/gear.ts"),
      r = window.qa.run;
    r.loot.push({
      x: r.p.x + 20,
      y: r.p.y,
      at: -9,
      item: { ...g.make(0, 1, 0, 0), lines: [], rarity: 0 },
    });
  });
  await page.waitForFunction(() => window.qa.run.found.length === 2);
  assert.equal(await page.locator("main.play").count(), 1);
  // Hiding the tab pauses.
  await set(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  assert.equal(await page.locator("main.pause").count(), 1);
  await tidy();
  await snap("pause-stage");
  await page.reload();
  await page.waitForSelector("footer button");
  assert.ok((await page.textContent("footer")).includes(W.home.rescued(0)));
  assert.deepEqual(
    [
      (await stored()).items.length,
      (await stored()).live,
      (await stored()).stages["1-1"].tries,
    ],
    [2, null, 1],
  );
  // Losing from inside a stage: rewards first, one tap to play again.
  await page.click("footer .main");
  await page.click(".node.next");
  await tidy();
  await snap("map-first");
  await enter(page);
  await set(() => {
    const r = window.qa.run;
    r.t = 70;
    r.hp = 1;
    r.skills.forEach((v) => (v.next = 9999));
    r.spawn(0);
    Object.assign(r.mobs.at(-1), r.p);
  });
  await page.waitForSelector("main.end");
  await page.waitForTimeout(600);
  await snap("loss");
  await tidy();
  const text = await page.textContent("main.end");
  assert.ok(text.includes(W.end.lost) && /\+\d/.test(text));
  await page.click(".end .main");
  assert.ok(
    await set(() => window.qa.run.t < 1 && window.qa.run.stage.key === "1-1"),
  );
  // A player with some history.
  await dress(page, 8, 3, {
    coins: 900,
    scrap: 200,
    memories: [0, 5],
    pity: [300, 120, 640, 2, 0, 90, 0, 0, 0],
  });
  await page.waitForTimeout(400);
  await snap("home");
  await page.click("footer .main");
  // The next stage lies open. Back shows the whole street and its districts.
  await page.click("[data-back]");
  await page.locator(".tabs button").first().click();
  await page.locator(".node").first().click();
  // Cleared once, so rank 2 is open, chosen already and explained.
  assert.equal(await page.locator(".ranks button:enabled").count(), 2);
  const details = async () => {
    await page.click("[data-info]");
    const text = await page.textContent("main");
    await page.click("[data-back]");
    return text;
  };
  const law = await details();
  assert.ok(law.includes(W.ranks[1]) && law.includes(W.map.star));
  await tidy();
  await snap("map-rank");
  await page.locator(".ranks button").first().click();
  assert.ok(!(await details()).includes(W.ranks[1]));
  await page.click("[data-back]");
  await tidy();
  assert.equal(await page.locator(".tabs button:disabled").count(), 2);
  await page.click("[data-back]");
  await page.click('[data-to="gear"]');
  await set(async () => {
    const g = await import("/gear.ts"),
      v = await import("/save.ts");
    for (let i = 0; i < 9; i++)
      v.stow(window.qa.save, g.make(3 + i, 1, i % 4, i % 3));
  });
  await page.locator(".slot").first().click();
  await snap("gear");
  await tidy();
  await page.locator(".loot").first().click();
  await snap("compare");
  await tidy();
  await page.click("[data-back]");
  // Forge to +4: the chance and the price are on screen, then one big moment.
  await button(W.gear.forge).click();
  assert.ok((await page.textContent("main")).includes(W.forge.chance(75)));
  await snap("forge");
  await tidy();
  for (let i = 0; i < 9 && !(await page.locator("main.party").count()); i++) {
    const before = await stored();
    await page.click(".go .main");
    const after = await stored();
    assert.ok(after.coins < before.coins);
    assert.ok(after.items[0].plus >= before.items[0].plus);
  }
  await snap("plus4", 500);
  await page.mouse.click(8, 300);
  await page.waitForSelector("main.smith");
  await set(() => Object.assign(window.qa.save, { coins: 5, scrap: 1 }));
  await page.click("[data-back]");
  await button(W.gear.forge).click();
  assert.ok((await page.textContent("main")).includes(W.forge.lack("")));
  assert.ok(await page.locator(".go .main").isDisabled());
  await snap("forge-short");
  await set(() => Object.assign(window.qa.save, { coins: 900, scrap: 200 }));
  await page.click("[data-back]");
  // A paid reroll waits for its answer even after a reload.
  await button(W.gear.reroll).click();
  await snap("reroll");
  await tidy();
  await page.locator(".card").first().click();
  const offer = (await stored()).offer;
  assert.ok(offer && (await page.locator(".card").count()) === 2);
  await snap("reroll-choice");
  await tidy();
  await page.reload();
  await page.waitForSelector("footer button");
  await page.click('[data-to="gear"]');
  await button(W.gear.reroll).click();
  await page.locator(".card.new").click();
  const line = (await stored()).items.find((i) => i.id === offer.id).lines[
    offer.at
  ];
  assert.deepEqual(line, offer.line);
  await page.locator(".lock").click();
  assert.equal(await page.locator('.lock[aria-pressed="true"]').count(), 1);
  await tidy();
  await page.click("[data-back]");
  await page.click(`.loot[aria-label="${W.gear.build}"]`);
  await page.click(".go .main");
  assert.ok((await page.textContent(".note")).includes(W.gear.got("")));
  await tidy();
  // Memory cards: found first, odds and pity in words, one tap into the socket.
  await button(W.gear.memory).click();
  await snap("memories");
  await tidy();
  await page.locator(".page").first().click();
  assert.ok((await details()).includes(W.memory.beaten(300, 1000)));
  await page.click(".go .main");
  assert.equal((await stored()).items.filter((i) => i.card >= 0).length, 1);
  await page.click("[data-back]");
  await snap("gear-card");
  await page.locator(".loot:has(.plain)").last().click();
  await page.click(".go .main");
  await tidy();
  await page.click("[data-back]");
  await page.click("#options");
  // Text export, a bad import, a good one, then reset with a second tap.
  await page.click("#saves");
  await snap("saves");
  await tidy();
  const packed = await page.inputValue("textarea");
  await page.fill("textarea", "nonsense");
  await button(W.saves.load).click();
  assert.ok((await page.textContent(".note")).includes(W.saves.bad));
  await button(W.saves.reset).click();
  assert.ok((await stored()).items.length > 0);
  await tidy();
  await button(W.saves.resetSure).click();
  assert.deepEqual(
    [(await stored()).items.length, (await stored()).coins],
    [0, 0],
  );
  await page.click("#options");
  await page.click("#saves");
  await page.fill("textarea", packed);
  await button(W.saves.load).click();
  await button(W.saves.sure).click();
  assert.ok((await stored()).items.length > 2);
  await page.click("[data-back]");
  await page.click("[data-back]");
  // Large text may scroll on a phone, never sideways.
  await set(() => (localStorage.fogSettings = JSON.stringify({ large: true })));
  await page.reload();
  await page.waitForSelector("footer button");
  const wide = () =>
    set(() => {
      const a = document.querySelector("article");
      return a.scrollWidth <= a.clientWidth + 1;
    });
  await page.click("footer .main");
  assert.ok(await wide());
  await snap("map-large");
  await page.click("[data-back]");
  await page.click("[data-back]");
  await page.click('[data-to="gear"]');
  assert.ok(await wide());
  await snap("gear-large");
  console.log("hub", width, { mobile, errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
// Every screen in one language: how many words, sizes and colours it shows.
// Reading views hold the sentences, so only their type is checked.
const counts = {};
async function lean(width, code, large = false) {
  const { page, errors, snap: shoot } = await open(width),
    set = (f, a) => page.evaluate(f, a),
    faults = [],
    tag = `${width} ${code}${large ? " large" : ""}`,
    log = (counts[tag] = {});
  page.setDefaultTimeout(9000);
  const look = async (name, reading = false) => {
    await shoot(`${name}-${code}${large ? "-large" : ""}`, 320);
    const v = await set(read);
    log[name] = v.words;
    const say = (ok, what) => ok || faults.push(`${tag} ${name}: ${what}`),
      play = v.mode === "play";
    const lost = await set(() =>
      [...document.querySelectorAll('path[d="undefined"]')].map((p) =>
        p.parentElement.parentElement.outerHTML.slice(0, 200),
      ),
    );
    say(!lost.length, "an icon without a drawing " + lost);
    say(!v.small, v.small + " texts under 16 px");
    say(!v.mute, v.mute + " buttons without a name");
    say(v.mains <= 1, v.mains + " main buttons");
    say(v.sizes.length <= 3, "sizes " + v.sizes);
    say(v.colours.length <= 2, "colours " + v.colours);
    const wide = await set(() => {
      const a = document.querySelector("article");
      return !!a && a.scrollWidth > a.clientWidth + 1;
    });
    say(!wide, "wider than the screen");
    // The way on is on screen without scrolling, whole, on every phone.
    const away = await set(() =>
      [...document.querySelectorAll("main button.main, main [data-back]")]
        .filter((b) => {
          const q = b.getBoundingClientRect();
          return (
            q.left < 0 ||
            q.top < 0 ||
            q.right > innerWidth + 1 ||
            q.bottom > innerHeight + 1
          );
        })
        .map((b) => b.textContent || "back"),
    );
    say(!away.length, "out of sight: " + away);
    // Only details and lists may scroll at the normal text size.
    if (!large) {
      const cut = await set(fits);
      say(!cut.length, "cut off " + JSON.stringify(cut));
    }
    if (reading) return;
    say(v.words - v.danger <= (play ? 12 : 35), v.words + " words");
    for (const n of v.cards) say(n <= 10, "a card of " + n + " words");
    // A trade's name is one name, however many words a dictionary finds.
    for (const [n, text] of v.buttons)
      say(n <= 3 || languages[code].trades.includes(text), "button: " + text);
  };
  const tap = async (s, n = 0) => page.locator(s).nth(n).click(),
    back = () => tap("[data-back]");
  if (large)
    await set(() => (localStorage.fogSettings = '{"large":true,"v":2}'));
  await speaking(page, code);
  await page.reload();
  await page.waitForSelector("footer button");
  // A new player: home, one choice, the first steps.
  await look("title");
  await tap("footer .main");
  await look("first-trade");
  await lift(page);
  await look("first-trade-lifted");
  await tap("[data-info]");
  await look("first-trade-info", true);
  await back();
  await tap(".go .main");
  await set(() => (window.qa.steer = () => ({ x: 0, y: 0 })));
  await look("hud-lesson-1");
  await dress(page, 8, 3, {
    coins: 900,
    scrap: 200,
    memories: [0, 5],
    pity: [300, 120, 640, 2, 0, 90, 0, 0, 0],
    best: 312,
    records: { 1: { runs: 9, wins: 4, time: 300, kills: 1012 } },
  });
  await page.waitForTimeout(400);
  await look("home");
  await tap("footer .main");
  await look("map");
  await tap(".node", 3);
  await look("map-sheet");
  await tap("[data-info]");
  await look("map-info", true);
  await back();
  await back();
  await look("map-street");
  await tap(".tabs button", 0);
  await tap(".node", 0);
  await look("map-rank");
  await tap(".who");
  await look("trade");
  await lift(page, 2);
  await look("trade-lifted");
  await back();
  await back();
  await back();
  await tap('[data-to="gear"]');
  await set(async () => {
    const g = await import("/gear.ts"),
      v = await import("/save.ts"),
      s = window.qa.save;
    for (let i = 0; i < 12; i++) v.stow(s, g.make(3 + i, 1, i % 4, i % 3));
    s.items[0].lines = [
      { k: 0, v: 1 },
      { k: 7, v: 2 },
      { k: 3, v: 0 },
    ];
  });
  await tap(".slot");
  await look("gear");
  await tap("[data-info]");
  await look("gear-info", true);
  await back();
  await tap(".loot");
  await look("compare");
  await back();
  await tap(".loot:has(.plain)");
  await look("build");
  await back();
  await tap(".go .main");
  await look("forge");
  await tap("[data-info]");
  await look("forge-info", true);
  await back();
  await set(() => {
    window.luck = Math.random;
    Math.random = () => 0;
  });
  await tap(".go .main");
  await set(() => (Math.random = window.luck));
  await look("plus4");
  await tap("main button");
  await page.waitForSelector("main.smith");
  await look("forge-done");
  await back();
  await tap(".go .tile", 0);
  await look("reroll");
  await tap(".card");
  await look("reroll-choice");
  await tap(".card");
  await back();
  await tap(".go .tile", 1);
  await look("memories");
  await tap(".page");
  await look("memory-card");
  await back();
  await tap(".page", 1);
  await look("memory-lost");
  await back();
  await back();
  await back();
  await tap("#options");
  await look("settings");
  await tap("#saves");
  await look("saves");
  await back();
  await tap("#credits");
  await look("credits", true);
  await back();
  await back();
  await tap('[data-to="free"]');
  await look("trade-free");
  await lift(page, 1);
  await tap("[data-info]");
  await look("trade-info", true);
  await back();
  await tap(".go .round");
  await look("shop");
  await back();
  // In a run: every choice, the street itself, and what lies behind each sign.
  await lift(page);
  await tap(".go .main");
  await set(() => {
    window.qa.steer = () => ({ x: 0, y: 0 });
    const r = window.qa.run;
    Object.assign(r, {
      t: 80,
      path: 1,
      settled: true,
      carriers: 9,
      flare: undefined,
    });
    r.spikes = { wake: 75 };
    r.next = r.nextSteam = 9999;
  });
  await look("hud");
  const screen = async (name, code, info = false) => {
    await set((code) => {
      const r = window.qa.run;
      r.mobs = [];
      r.next = r.nextSteam = r.swingAt = 9999;
      new Function("r", code)(r);
    }, code);
    await page.waitForSelector(".pick");
    await look(name);
    if (info) {
      await tap("[data-info]");
      await look(name + "-info", true);
      await back();
    }
    await tap(".pick");
    await page.waitForTimeout(60);
  };
  await screen("risk", "r.t=70;r.settled=false;r.p={x:350,y:-440}", true);
  await screen("level", "r.settled=true;r.gain(r.needed)", true);
  await screen("branch", "r.t=160;r.branch=-1;r.open=true", true);
  await screen(
    "stoke",
    "r.skills=[];[6,7,1,2].forEach(i=>r.learn(i));r.cinders=[];r.tray=[];r.embers=1",
    true,
  );
  // Three skills one level short, so all cards come in halves.
  await screen(
    "level-runes",
    "r.skills.forEach(s=>{s.l=2;s.r=[]});r.stats=[2,2,2];r.gain(r.needed)",
    true,
  );
  await set(() => (window.qa.run.stats = [0, 0, 0]));
  await screen("level-up", "r.skills.forEach(s=>s.l=2);r.gain(r.needed)");
  await screen(
    "bind",
    "r.t=226;r.learn(8);r.skills.forEach((s,i)=>{s.l=3;s.r=i<4?[[1,0,2,3][i]]:[]})",
    true,
  );
  await set(() => {
    const r = window.qa.run;
    r.settled = true;
    r.news = [];
    const add = (id, x, y, more) =>
      r.mobs.push({
        id,
        x: r.p.x + x,
        y: r.p.y + y,
        hp: 90000,
        flash: 0,
        rest: 999,
        ...more,
      });
    add(0, -90, -90, { burn: 999, burnHit: 0, soot: r.t + 1.5 });
    add(0, 90, -90, { soot: r.t + 2 });
    add(2, -90, 70, { mark: r.t + 5, crack: r.t + 3 });
    add(1, 95, 70, { crack: r.t + 5 });
    add(3, 0, -150, { hp: 60000, most: 90000 });
  });
  await look("hud-states");
  // Nothing may end the run while its other views are open.
  await set(() => {
    const r = window.qa.run;
    r.mobs = [];
    r.warning = undefined;
    r.hp = r.full;
  });
  await tap("#relic");
  await look("relic-info", true);
  await back();
  await tap("#hud nav button");
  await look("skill-info", true);
  await back();
  await tap("#mini");
  await look("map-run");
  await back();
  await tap("#pause");
  await look("pause");
  await tap(".pause .menu .tile", 0);
  await look("guide");
  if (await page.locator(".words .skills button").count()) {
    await tap(".words .skills button");
    await look("guide-one", true);
    await back();
  }
  await back();
  await tap(".pause .menu .tile", 3);
  await look("leave");
  await back();
  await tap(".go .main");
  await set(() => {
    const r = window.qa.run;
    Object.assign(r, { hp: 1, readyAt: 9999, immune: 0, ward: 0, pending: [] });
    r.skills.forEach((s, i) => ((s.next = 9999), (s.damage = 900 - i * 200)));
    r.spawn(0);
    r.engine = undefined;
    Object.assign(r.mobs.at(-1), r.p, { hp: 9000 });
  });
  await page.waitForSelector(".end");
  await look("death");
  await tap("[data-info]");
  await look("death-info", true);
  await back();
  await tap(".end .tile");
  // A stage won and a piece found on the way.
  await page.waitForSelector("footer .main");
  await tap("footer .main");
  await tap(".node", 2);
  await enter(page);
  await set(async () => {
    const g = await import("/gear.ts"),
      r = window.qa.run;
    window.qa.steer = () => ({ x: 0, y: 0 });
    r.loot.push({
      x: r.p.x + 20,
      y: r.p.y,
      at: -9,
      item: { ...g.make(30, 1, 3, 1), plus: 5 },
    });
  });
  await page.waitForSelector("main.versus");
  await look("find");
  await tap(".go .main");
  await set(async () => {
    const g = await import("/gear.ts"),
      r = window.qa.run;
    r.found.push(g.make(9, 1, 1, 0), g.make(9, 1, 2, 2));
    r.purse = 64;
    r.kills = 214;
    r.hp = r.full;
    r.t = 179.9;
  });
  for (;;) {
    await page
      .waitForSelector(".end,.party,.pick,.versus,.fork,.bank")
      .catch(async () => {
        await page.screenshot({ path: shots + "stuck.png" });
        throw new Error(
          "stuck " +
            (await set(() =>
              JSON.stringify([
                document.querySelector("main").className,
                window.qa.run.t,
                window.qa.run.street,
                window.qa.run.streetEnd,
                window.qa.run.cause,
                window.qa.run.decision,
              ]),
            )),
        );
      });
    if (await page.locator(".end").count()) break;
    if (await page.locator(".fork").count()) {
      // One More Street: every choice, every street and the way home.
      const n = await set(() => window.qa.run.street);
      await page.waitForTimeout(480);
      await look("fork-" + n);
      if (!n) {
        await tap("[data-info]");
        await look("fork-info", true);
        await back();
      }
      await tap(".walk");
      // The test jumped ahead in time, so the crowd it owes is let off.
      await set(() => {
        const r = window.qa.run;
        r.wave = 99;
        r.mobs = [];
        r.pools = [];
        r.vents = [];
        for (let i = 0; i < 16; i++) {
          r.spawn(r.newcomer(), i === 15);
          const m = r.mobs.at(-1);
          m.x = r.p.x + Math.cos(i * 2.4) * (90 + i * 11);
          m.y = r.p.y + Math.sin(i * 2.4) * (90 + i * 15);
          m.rest = r.t + 9;
        }
        r.xp = r.queued = 0;
      });
      await set(
        () =>
          (window.qa.run.hp =
            window.qa.run.full * [0.6, 0.3, 1][window.qa.run.street - 1]),
      );
      await page.waitForTimeout(1500);
      await look("street-" + (n + 1));
      await set(() => {
        const r = window.qa.run;
        r.hp = r.full * [0.6, 0.3, 1][r.street - 1];
        r.t = r.streetEnd - 0.05;
      });
      continue;
    }
    if (await page.locator(".bank").count()) {
      await page.waitForTimeout(700);
      await look("bank-start");
      await page.waitForTimeout(1500);
      await look("bank");
      await tap(".bank .main");
      continue;
    }
    await page.waitForTimeout(420);
    await tap(".pick,button.main");
  }
  await look("win");
  console.log("lean", tag, JSON.stringify(log), { errors });
  assert.deepEqual(errors, []);
  assert.deepEqual(faults, []);
  await page.context().close();
}
// From the winning moment to the next screen, whatever gets in the way. Each
// seed picks a stage, a fog level, a machine speed and up to three disturbances.
const chaos = {
  level: "r.gain(r.needed)",
  find: "r.loot.push({x:r.p.x+20,y:r.p.y,at:-9,item:g.make(40,1,3,1)})",
  glow: "r.glowEnd=r.t+8",
  fog: "r.closing={step:0,from:{x:0,y:0,r:900},to:{x:9e3,y:9e3,r:50},at:r.t-9}",
  crowd: "for(let i=0;i<90;i++)r.spawn(i%3)",
  hurt: "r.hp=1;r.spawn(0);Object.assign(r.mobs.at(-1),r.p)",
  // A card that is gone when its screen would open.
  lost: "r.gain(r.needed);r.lost=setInterval(()=>{if(document.querySelector('#hud').inert){r.queued=0;clearInterval(r.lost)}},1)",
  bad: "const f=r.troop;r.troop=()=>{r.troop=f;throw new Error('staged fault')};r.next=0",
};
async function winning(seed) {
  let n = seed * 7919 + 13;
  const dice = (k) => ((n = (n * 16807) % 2147483647), n % k),
    level = [7, 9, 4, 14, 12, 8][dice(6)],
    rank = [1, 1, 3][dice(3)],
    cpu = [1, 1, 6, 20][dice(4)],
    kinds = Object.keys(chaos),
    // Being hurt after the win must not matter, so it comes after it.
    acts = [...new Set([0, 1, 2].map(() => kinds[dice(kinds.length)]))],
    stop = ["", "", "pause", "hide", "close"][dice(5)],
    full = !dice(6),
    { page } = await open(390),
    set = (f, a) => page.evaluate(f, a),
    tag = [
      seed,
      level,
      "r" + rank,
      "cpu" + cpu,
      acts,
      stop,
      full ? "full storage" : "",
    ].join(" ");
  await set(
    async ([level, rank]) => {
      const st = await import("/stages.ts"),
        v = await import("/save.ts"),
        s = window.qa.save;
      s.picked = true;
      for (let i = 0; i < 15; i++)
        for (let k = 1; k < 4; k++)
          if (i < level || k < rank)
            s.stages[st.stage(i, k).key] = {
              tries: 1,
              wins: 1,
              time: 9,
              left: 50,
            };
      v.keep(s);
    },
    [level, rank],
  );
  await page.reload();
  await page.waitForSelector("footer button");
  await page.click("footer .main");
  await page.click("[data-back]");
  await page
    .locator(".tabs button")
    .nth(Math.floor(level / 5))
    .click();
  await page
    .locator(".node")
    .nth(level % 5)
    .click();
  if (await page.locator(".ranks").count())
    await page
      .locator(".ranks button")
      .nth(rank - 1)
      .click();
  await enter(page);
  if (cpu > 1)
    await (
      await page.context().newCDPSession(page)
    ).send("Emulation.setCPUThrottlingRate", { rate: cpu });
  const before = await set(
    async ([codes, full]) => {
      const g = await import("/gear.ts"),
        r = window.qa.run,
        k = r.stage.key,
        s = window.qa.save;
      window.qa.steer = () => ({ x: 0, y: 0 });
      Object.assign(r, {
        mini: true,
        carriers: 9,
        oilAt: Infinity,
        hp: r.full,
        startled: 9,
      });
      r.spikes = { wake: 1 };
      const was = {
        k,
        tries: s.stages[k]?.tries ?? 0,
        wins: s.stages[k]?.wins ?? 0,
      };
      if (full)
        Storage.prototype.setItem = () => {
          throw new DOMException("full", "QuotaExceededError");
        };
      if (r.stage.boss >= 0) {
        r.t = 150;
        r.final = true;
        r.spawn(r.stage.boss);
        Object.assign(r.mobs.at(-1), {
          hp: 0,
          x: r.p.x + 200,
          y: r.p.y,
          born: r.t - 9,
        });
      } else r.t = 179.99;
      window.at = 0;
      const id = setInterval(() => {
        if (!window.at && r.won) {
          window.at = performance.now();
          for (const c of codes)
            try {
              new Function("r", "g", c)(r, g);
            } catch {}
        }
        const m = document.querySelector("main");
        if (
          window.at &&
          (["end", "party"].includes(m.className) || m.querySelector(".fork"))
        ) {
          window.took = performance.now() - window.at;
          clearInterval(id);
        }
      }, 5);
      return was;
    },
    [acts.map((a) => chaos[a]), full],
  );
  await page.waitForFunction(() => window.at, null, { timeout: 20000 });
  let paused = false;
  if (stop === "close") {
    await page.reload();
    await page.waitForSelector("footer button");
    const s = await set(() => JSON.parse(localStorage.fogSave));
    if (!full) {
      assert.equal(s.stages[before.k].wins, before.wins + 1, tag);
      assert.equal(s.stages[before.k].tries, before.tries + 1, tag);
      assert.equal(s.live, null, tag);
    }
    await page.context().close();
    return console.log("win", tag, "stored");
  }
  if (stop) {
    await set((hide) => {
      if (hide) {
        Object.defineProperty(document, "hidden", {
          value: true,
          configurable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      } else document.querySelector("#pause").click();
    }, stop === "hide");
    if ((paused = !!(await page.locator("main.pause").count()))) {
      await page.waitForTimeout(400);
      // Half of them leave instead of going on. It is a win all the same.
      if (dice(2)) await page.click(".pause .go .main");
      else {
        await page.locator(".pause .menu .tile").nth(3).click();
        await page.click(".ask .go .main");
      }
    }
  }
  await page
    .waitForFunction(() => window.took !== undefined, null, { timeout: 15000 })
    .catch(async () => {
      throw new Error(
        tag +
          " never came: " +
          (await set(() => document.querySelector("main").className)),
      );
    });
  const got = await set((k) => {
    const s = window.qa.save;
    return {
      took: Math.round(window.took),
      wins: s.stages[k].wins,
      tries: s.stages[k].tries,
      coins: s.coins,
    };
  }, before.k);
  assert.equal(got.wins, before.wins + 1, tag);
  assert.equal(got.tries, before.tries + 1, tag);
  if (!paused)
    assert.ok(got.took < (cpu > 6 ? 3200 : 2300), tag + " took " + got.took);
  // One street and home: the bonus is paid once, and the end follows.
  if (await page.locator(".fork").count()) {
    await page.waitForTimeout(480);
    await page.click(".walk");
    await set(() => {
      const r = window.qa.run;
      Object.assign(r, {
        mobs: [],
        finds: [],
        queued: 0,
        xp: 0,
        closing: undefined,
        hp: r.full,
        wave: 99,
      });
      r.t = r.streetEnd - 0.02;
    });
    for (let i = 0; i < 6 && !(await page.locator(".fork").count()); i++) {
      await page.waitForTimeout(500);
      await clearCards(page);
    }
    await page.waitForSelector(".fork", { timeout: 9000 });
    const held = await set(() => window.qa.save.coins);
    await page.waitForTimeout(480);
    await page.click(".way.home");
    await page.waitForSelector("main.bank");
    const pot = await set(() => window.qa.save.coins);
    assert.ok(pot > held, tag);
    await page
      .locator("main.bank .main")
      .dblclick()
      .catch(() => {});
    await page.waitForSelector("main.end,main.party");
    assert.ok((await set(() => window.qa.save.coins)) - pot < 80, tag);
  }
  console.log("win", tag, got.took + "ms");
  await page.context().close();
}
// The icon sheet never arrives: signs stay empty, the game goes on.
async function pictureless() {
  const { page } = await open(390);
  await page.route("**/icon-lab/icons.png*", (r) =>
    r.request().resourceType() === "image" ? r.abort() : r.continue(),
  );
  await page.reload();
  await page.waitForSelector("footer button");
  await freely(page);
  await lift(page);
  await page.click(".go .main");
  await page.evaluate(() => {
    const r = window.qa.run;
    r.spawn(0);
    Object.assign(r.mobs.at(-1), {
      hp: 9e3,
      x: r.p.x + 60,
      y: r.p.y,
      mark: r.t + 99,
    });
  });
  const t = await page.evaluate(() => window.qa.run.t);
  await page.waitForFunction((t) => window.qa.run.t > t + 0.3, t, {
    timeout: 9000,
  });
  await page.context().close();
}
// Holding shows numbers and never picks. Touch, mouse and keyboard.
async function holds(width) {
  const { page, errors, mobile } = await open(width),
    set = (f, a) => page.evaluate(f, a),
    count = (s) => page.locator(s).count();
  await dress(page, 8, 2, { last: 1 });
  await page.click("footer .main");
  await page.click(".node.next");
  await enter(page);
  const offer = async () => {
    await set(() => {
      const r = window.qa.run;
      window.qa.steer = () => ({ x: 0, y: 0 });
      Object.assign(r, {
        next: 1e9,
        hordes: 9,
        stood: 1e9,
        mobs: [],
        hp: r.full,
      });
      r.gain(r.needed);
    });
    await page.waitForSelector(".pick");
  };
  // A tap that lands at once is a finger that was still steering.
  await set(() => {
    const id = setInterval(() => {
      const card = document.querySelector(".pick");
      if (!card) return;
      clearInterval(id);
      card.click();
    }, 5);
  });
  await offer();
  assert.equal(await count(".pick"), 3);
  // Nothing is singled out, and all cards are the same size.
  assert.ok(await set(() => document.activeElement === document.body));
  const sizes = await page
    .locator(".pick")
    .evaluateAll((a) => a.map((e) => e.offsetHeight + "x" + e.offsetWidth));
  assert.equal(new Set(sizes).size, 1, sizes.join());
  await page.waitForTimeout(450);
  const cdp = await page.context().newCDPSession(page),
    touch = (type, x, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      }),
    at = async (s) => {
      const b = await page.locator(s).first().boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 3];
    };
  const [x, y] = await at(".pick");
  if (mobile) {
    await touch("touchStart", x, y);
    await page.waitForTimeout(120);
    assert.ok((await page.isVisible("#ring")) && !(await count(".facts")));
    await page.waitForTimeout(330);
    assert.equal(await count(".pick.open .facts"), 1);
    assert.ok(await count(".place.lit, .hint, .pick.gift, .pick.body"));
    await touch("touchEnd");
    await page.waitForTimeout(120);
    assert.deepEqual([await count(".facts"), await count(".pick")], [0, 3]);
    // Sliding off closes it, and letting go there picks nothing.
    await touch("touchStart", x, y);
    await page.waitForTimeout(420);
    await touch("touchMove", x, y + 60);
    await page.waitForTimeout(60);
    assert.equal(await count(".facts"), 0);
    await touch("touchEnd");
    await page.waitForTimeout(120);
    assert.equal(await count(".pick"), 3);
    // A place on the bar tells its own numbers.
    const [a, b] = await at(".place[data-hold]");
    await touch("touchStart", a, b);
    await page.waitForTimeout(420);
    assert.ok(
      (await page.isVisible("#peek")) && (await count("#peek dl div")) === 5,
    );
    await touch("touchEnd");
    assert.ok(!(await page.isVisible("#peek")));
    // A plain tap still picks.
    await touch("touchStart", x, y);
    await touch("touchEnd");
  } else {
    // A resting mouse opens it, and a click still picks.
    await page.mouse.move(x, y);
    await page.waitForTimeout(420);
    assert.equal(await count(".pick.open .facts"), 1);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(60);
    assert.equal(await count(".facts"), 0);
    // Pressed for long it only shows.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(420);
    await page.mouse.up();
    assert.equal(await count(".pick"), 3);
    await page.mouse.move(5, 5);
    // Keyboard: focus appears with the first key, E opens while it is down.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    assert.ok(
      await set(() => document.activeElement.matches(".pick:focus-visible")),
    );
    await page.keyboard.down("e");
    assert.equal(await count(".facts"), 1);
    await page.keyboard.up("e");
    assert.deepEqual([await count(".facts"), await count(".pick")], [0, 3]);
    await page.keyboard.press("Enter");
  }
  await page.waitForFunction(() => !document.querySelector(".pick"));
  // The same on the bar in pause.
  await page.click("#pause");
  const [a, b] = await at('.pause [data-hold^="skill"]');
  if (mobile) await touch("touchStart", a, b);
  else await page.mouse.move(a, b);
  await page.waitForTimeout(420);
  assert.equal(await count("#peek dl div"), 5);
  if (mobile) await touch("touchEnd");
  assert.equal(await count("main.pause"), 1);
  console.log("holds", width, { errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
// Named once, when it happens. Kept across runs, told in both languages, never
// over a danger mark and never during a choice.
async function finds(width, code) {
  const { page, errors } = await open(width),
    set = (f, a) => page.evaluate(f, a),
    W = languages[code];
  await speaking(page, code);
  await dress(page, 8, 2, { last: 0 });
  const go = async () => {
    await page.click("footer .main");
    await page.click(".node.next");
    await enter(page);
    await set(() => {
      window.qa.steer = () => ({ x: 0, y: 0 });
      Object.assign(window.qa.run, {
        next: 1e9,
        hordes: 9,
        stood: 1e9,
        mobs: [],
        skills: [],
        news: [],
      });
    });
    // The first skill may already have found something before it was put away.
    await page.waitForSelector(".find", { state: "hidden", timeout: 9000 });
  };
  const burn = () =>
    set(() => {
      const r = window.qa.run;
      r.mobs = [];
      const m = r.spawn(0);
      Object.assign(m, { x: r.p.x + 60, y: r.p.y + 90, hp: 9e3 });
      r.ignite(m, 1);
    });
  await go();
  // While a red ring lies on the spot it waits.
  await set(() => {
    const r = window.qa.run;
    r.steam = { x: r.p.x, y: r.p.y, at: r.t + 1.2 };
    r.immune = 1e9;
  });
  await burn();
  await page.waitForTimeout(450);
  assert.equal(await page.locator(".find").count(), 0);
  await page.waitForSelector('.find[data-key="s0"]', { timeout: 6000 });
  assert.equal(await page.textContent(".find"), W.states[0].name);
  assert.ok(
    (await set(() => JSON.parse(localStorage.fogSave).known)).includes("s0"),
  );
  // It never comes up while a choice is open.
  await set(() => {
    const r = window.qa.run;
    r.gain(r.needed);
    r.discover("r4", r.p);
  });
  await page.waitForSelector(".pick");
  await page.waitForTimeout(500);
  assert.ok(!(await page.locator("#hud").isVisible()));
  await page.locator(".pick").first().click();
  await page.waitForSelector('.find[data-key="r4"]', { timeout: 6000 });
  // The second time nothing is said, in this run or in the next. The skill just
  // taken would find more of its own.
  await set(() => Object.assign(window.qa.run, { skills: [], news: [] }));
  await page.waitForSelector(".find", { state: "hidden", timeout: 9000 });
  await burn();
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".find").count(), 0);
  await page.reload();
  await page.waitForSelector("footer button");
  await go();
  await burn();
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".find").count(), 0);
  // Held, a skill lists what has happened with it and nothing it could still do.
  await set(() => {
    const r = window.qa.run;
    r.learn(0);
    r.learn(5);
  });
  await page.click("#pause");
  await page.locator('.pause [data-hold="skill:5"]').hover();
  await page.waitForFunction(() => document.querySelector("#peek dl"));
  const told = await page.textContent("#peek"),
    known = await set(() => window.qa.save.known);
  assert.ok(known.includes("r4"));
  // Fire takes part in two meetings. Each is told only if it has happened.
  for (const k of [0, 4])
    assert.equal(
      told.includes(W.reactions[k].name),
      known.includes("r" + k),
      told,
    );
  console.log("finds", width, code, { errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
// What a phone asks for: turning, notches, three counts, shakes and pictures.
async function phone(width, code) {
  const { page, errors } = await open(width),
    set = (f, a) => page.evaluate(f, a),
    tall = width === 390,
    [w, h] = tall ? [390, 844] : [width, phones[width]],
    turn = async (on) => {
      await page.setViewportSize(
        on ? { width: h, height: w } : { width: w, height: h },
      );
      await page.waitForTimeout(260);
    },
    snap = (name) =>
      page.screenshot({ path: `${shots}turn-${width}-${code}-${name}.png` }),
    // Whole and on screen: the way on, the way back and every sign of the street.
    seen = (name) =>
      set((name) => {
        const all = [
            ...document.querySelectorAll(
              "main button.main, main [data-back], main .tarot",
            ),
            ...(document.querySelector("main.play")
              ? document.querySelectorAll(
                  "#hud > button:not([hidden]), #hud aside > *, #hud nav button, #gauge",
                )
              : []),
          ],
          out = all.filter((e) => {
            const q = e.getBoundingClientRect();
            return (
              q.width &&
              (q.left < -1 ||
                q.top < -1 ||
                q.right > innerWidth + 1 ||
                q.bottom > innerHeight + 1)
            );
          });
        const c = document.querySelector("#world canvas");
        return [
          ...out.map((e) => name + " " + (e.id || e.className)),
          ...(c.clientWidth === innerWidth && c.clientHeight === innerHeight
            ? []
            : [name + " canvas " + c.clientWidth + "x" + c.clientHeight]),
        ];
      }, name),
    // There and back again: the same screen, the same things chosen.
    both = async (name) => {
      const was = await set(() => document.querySelector("main").textContent);
      for (const on of [true, false]) {
        await turn(on);
        assert.deepEqual(await seen(name + on), []);
        assert.equal(
          await set(() => document.querySelector("main").textContent),
          was,
        );
        if (on) await snap(name);
      }
    };
  const listen = () => {
    window.shaken = [];
    navigator.vibrate = (n) => window.shaken.push(n);
  };
  await page.addInitScript(listen);
  await set(listen);
  await speaking(page, code);
  await both("home");
  await dress(page, 15, 5, {});
  await set(async () => {
    const v = await import("/save.ts"),
      st = await import("/stages.ts"),
      s = window.qa.save;
    for (let i = 0; i < 15; i++)
      for (const n of [2, 3])
        s.stages[st.stage(i, n).key] = {
          tries: 1,
          wins: 1,
          time: 200,
          left: 50,
        };
    v.keep(s);
  });
  // A notch on every side there can be one.
  const cdp = await page.context().newCDPSession(page);
  const notch = (insets) =>
    cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
  await page.click("footer .main");
  await page.click(".node:not(:disabled)");
  await both("map");
  const drawn = await set(() => {
    const c = document.querySelector(".street canvas");
    return [c.width - c.clientWidth, c.height - c.clientHeight];
  });
  assert.deepEqual(drawn, [0, 0]);
  await page.click(".who");
  assert.equal(await page.locator(".tarot").count(), 8);
  await both("eight");
  await lift(page, 7);
  await page.waitForTimeout(250);
  await both("eight-lifted");
  assert.equal(await page.locator('.tarot[aria-pressed="true"]').count(), 1);
  await notch({ left: 47, right: 47, top: 0, bottom: 21 });
  await page.waitForTimeout(150);
  const clear = () =>
    set(() =>
      [
        ...document.querySelectorAll(
          "main button, main .tarot-face, main h2, main .chip, main .plate, #hud > button:not([hidden]), #hud aside > *, #hud nav button, #gauge > *",
        ),
      ]
        .filter((e) => {
          const q = e.getBoundingClientRect(),
            low = parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue(
                "--test",
              ) || "21",
            );
          return (
            q.width > 1 &&
            e.closest(".scroll") === null &&
            (q.left < 46 ||
              q.right > innerWidth - 46 ||
              q.bottom > innerHeight - low + 1)
          );
        })
        .map((e) => (e.id || e.className) + " " + e.textContent.slice(0, 12)),
    );
  if (!tall) {
    assert.deepEqual(await clear(), []);
    await snap("notch-trade");
  }
  await page.click(".go .main");
  await set(() => {
    window.qa.steer = undefined;
    const r = window.qa.run;
    r.next = r.nextFlank = r.nextSteam = 9999;
    r.mobs = [];
    r.wornGuard = () => false;
    r.skills = [6, 7, 1, 2].map((id) => ({ ...r.skills[0], id }));
  });
  await page.waitForTimeout(400);
  if (!tall) {
    assert.deepEqual(await clear(), []);
    await snap("notch-street");
  }
  await notch({ left: 0, right: 0, top: 0, bottom: 0 });
  // Turned while walking: the same run, still, then three counts.
  const at = () => set(() => window.qa.run.t),
    count = () => page.textContent("#ready");
  await page.waitForTimeout(200);
  let before = await at();
  assert.ok(before > 0.3, "the street moves");
  assert.equal(await count(), "");
  await page.setViewportSize({ width: h, height: w });
  await page.waitForFunction(
    () => document.querySelector("#ready").textContent,
  );
  before = await at();
  assert.equal(await count(), "3");
  assert.deepEqual(await seen("turned"), []);
  await snap("street");
  await page.waitForFunction(
    () => document.querySelector("#ready").textContent === "1",
  );
  assert.equal(await at(), before);
  await page.waitForFunction(
    () => !document.querySelector("#ready").textContent,
  );
  await page.waitForFunction((t) => window.qa.run.t > t, before);
  await turn(false);
  await page.waitForFunction(
    () => !document.querySelector("#ready").textContent,
  );
  // Paused, and back. A key held during the count is walked on at once.
  await page.click("#pause");
  await both("pause");
  before = await at();
  const from = await set(() => ({ ...window.qa.run.p }));
  await page.click(".go .main");
  await page.waitForFunction(
    () => document.querySelector("#ready").textContent,
  );
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(700);
  assert.deepEqual(await set(() => ({ ...window.qa.run.p })), from);
  assert.equal(await at(), before);
  await snap("count");
  // Paused again in the middle of it: the count starts over afterwards.
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("main.pause").count(), 1);
  await page.click(".go .main");
  assert.equal(await at(), before);
  await page.waitForFunction(
    () => document.querySelector("#ready").textContent === "3",
  );
  await page.waitForFunction((x) => window.qa.run.p.x > x + 4, from.x);
  await page.keyboard.up("ArrowRight");
  // Another tab.
  await set(() => dispatchEvent(new Event("blur")));
  assert.equal(
    await set(() => document.querySelector("main").className),
    "pause",
  );
  await page.click(".go .main");
  assert.ok(
    await page.waitForFunction(
      () => document.querySelector("#ready").textContent,
    ),
  );
  await page.waitForFunction(
    () => !document.querySelector("#ready").textContent,
  );
  // A card taken quickly costs no count. One read for long, with somebody close,
  // does.
  const card = async (wait) => {
    await set(() => {
      const r = window.qa.run;
      r.hp = r.full;
      r.mobs = [];
      r.spawn(0);
      Object.assign(r.mobs[0], {
        x: r.p.x + 90,
        y: r.p.y,
        hp: 9e5,
        still: 1e9,
      });
      r.skills.forEach((s) => (s.next = 1e9));
      r.gain(r.needed);
    });
    await page.waitForSelector(".pick");
    await page.waitForTimeout(wait);
    if (wait < 1000) await both("card");
    else {
      await page.locator(".pick").first().click();
      return count();
    }
    await page.locator(".pick").first().click();
    return count();
  };
  await set(async () => ((await import("/config.ts")).C.ready.read = 2.5));
  assert.equal(await card(400), "");
  await page.waitForTimeout(100);
  assert.equal(
    await set(() => document.querySelector("main").className),
    "play",
  );
  await page.waitForTimeout(200);
  await card(2700);
  await page.waitForFunction(
    () => document.querySelector("#ready").textContent,
  );
  await page.waitForFunction(
    () => !document.querySelector("#ready").textContent,
  );
  // Hurt shakes once, however often it is said. Hitting never does.
  await set(() => {
    window.shaken = [];
    const r = window.qa.run;
    r.immune = r.ward = 0;
    r.readyAt = 1e9;
    r.pending.push({ at: 0, fn: () => r.hurt(0, r.mobs[0]) });
  });
  await page.waitForTimeout(120);
  assert.deepEqual(await set(() => window.shaken), [35]);
  // Held under a finger.
  await page.click("#pause");
  const button = await page
      .locator('.pause [data-hold^="skill:"]')
      .first()
      .boundingBox(),
    touch = (type, on = true) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: on
          ? [{ x: button.x + button.width / 2, y: button.y + 20 }]
          : [],
      });
  await page.waitForTimeout(250);
  await set(() => (window.shaken = []));
  await touch("touchStart");
  await page.waitForTimeout(420);
  assert.ok(await page.locator("#peek").isVisible());
  await touch("touchEnd", false);
  assert.deepEqual(await set(() => window.shaken), [12]);
  // Two pictures: the street keeps its speed, the switch keeps the peace.
  await page.click(".pause .menu .tile >> nth=2");
  await both("settings");
  await page.locator('input[data-key="touch"]').uncheck();
  const speeds = [];
  for (const i of [1, 0]) {
    if (!i) {
      await page.click("#pause");
      await page.click(".pause .menu .tile >> nth=2");
    }
    await page.locator(".pace button").nth(i).click();
    assert.equal(
      await page.locator(".pace button").nth(i).getAttribute("aria-pressed"),
      "true",
    );
    await page.click("[data-back]");
    await page.click(".go .main");
    await page.waitForFunction(
      () => document.querySelector("#ready").textContent,
    );
    await page.waitForFunction(
      () => !document.querySelector("#ready").textContent,
    );
    speeds.push(
      await set(async () => {
        const r = window.qa.run,
          step = r.step.bind(r);
        let steps = 0,
          most = 0;
        r.step = (dt, ...a) => (
          steps++,
          (most = Math.max(most, dt)),
          step(dt, ...a)
        );
        r.mobs = [];
        const [a, b] = [r.t, performance.now()];
        await new Promise((f) => setTimeout(f, 1500));
        const s = (performance.now() - b) / 1000;
        r.step = step;
        return [(r.t - a) / s, steps / s, most];
      }),
    );
  }
  for (const [speed, , most] of speeds) {
    assert.ok(Math.abs(speed - 1) < 0.08, JSON.stringify(speeds));
    assert.ok(most < 0.035);
  }
  await set(() => {
    window.shaken = [];
    const r = window.qa.run;
    r.immune = r.ward = 0;
    r.spawn(0);
    r.pending.push({ at: 0, fn: () => r.hurt(0, r.mobs[0]) });
  });
  await page.waitForTimeout(100);
  assert.deepEqual(await set(() => window.shaken), []);
  // The end of a run, turned.
  await set(() => {
    const r = window.qa.run;
    Object.assign(r, { hp: 1, immune: 0, ward: 0 });
    r.pending.push({ at: 0, fn: () => r.hurt(0, r.mobs[0]) });
  });
  await page.waitForSelector(".end");
  await page.waitForTimeout(600);
  await both("end");
  // How it gets onto the home screen. Nothing comes up by itself.
  await page.reload();
  await page.waitForSelector("footer button");
  assert.equal(
    await set(() => JSON.parse(localStorage.fogSettings).touch),
    false,
  );
  await page.click("#options");
  await page.click("#install");
  await both("install");
  assert.equal(await page.locator(".way-in").count(), 2);
  await set(() => {
    const e = new Event("beforeinstallprompt", { cancelable: true });
    e.prompt = async () => (window.asked = true);
    dispatchEvent(e);
    window.stopped = e.defaultPrevented;
  });
  assert.ok(await set(() => window.stopped && !window.asked));
  await page.click("[data-back]");
  await page.click("#install");
  await page.click(".go .main");
  assert.ok(await set(() => window.asked));
  console.log("phone", width, code, JSON.stringify(speeds), { errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
async function fps(width, pace = 0, foes = 260) {
  const { page, errors, snap } = await open(width);
  // Time spent inside every picture, the game's rules and drawing together.
  await page.addInitScript((pace) => {
    const ask = window.requestAnimationFrame.bind(window);
    window.work = 0;
    window.requestAnimationFrame = (f) =>
      ask((t) => {
        const a = performance.now();
        f(t);
        window.work += performance.now() - a;
      });
    localStorage.fogSettings = JSON.stringify({ pace, v: 2 });
  }, pace);
  // The phone is measured with its processor slowed four times.
  if (width in phones)
    await (
      await page.context().newCDPSession(page)
    ).send("Emulation.setCPUThrottlingRate", { rate: 4 });
  // The heaviest case: three forged pieces with cards, on an endless floor that
  // mixes rules, with a finished build.
  await dress(page, 19, 7, { memories: [2, 4, 6], last: 0 });
  await page.evaluate(() =>
    window.qa.save.items.forEach((i, n) => (i.card = [2, 4, 6][n])),
  );
  await page.click("footer .main");
  await page.click(".node.next");
  await enter(page);
  // Let a cold Chrome finish compiling its own shaders first.
  await page.waitForTimeout(1500);
  const result = await page.evaluate(async (foes) => {
    const r = window.qa.run;
    window.qa.steer = (r) => ({ x: Math.sin(r.t), y: Math.cos(r.t) });
    // A finished build: every rune, a branch and a bound engine at once.
    Object.assign(r, {
      t: 240,
      // Far from the next card.
      level: 900,
      branch: 0,
      open: true,
      mini: true,
      carriers: 9,
      settled: true,
      nextSteam: 999,
      final: true,
      hordes: 9,
      veteran: true,
      startled: 9,
      spikes: { cap: 239 },
    });
    r.skills = [
      [3, 4],
      [4, 5],
      [5, 0],
      [0, 1],
      [2, 3],
    ].map(([id, rune]) => ({
      ...r.skills[0],
      id,
      l: 3,
      r: [rune],
      next: 0,
    }));
    r.t = 240;
    r.bind(1);
    const step = r.step.bind(r);
    let drawn = 0,
      fresh = false;
    r.step = (...a) => ((fresh = true), step(...a));
    let count = 0,
      paused = 0,
      least = 9999,
      worst = 0,
      last = performance.now();
    const start = last;
    window.work = 0;
    while (performance.now() - start < 4000) {
      while (r.mobs.length < foes) {
        r.shrink(r.spawn([0, 1, 2, 5, 6, 7][r.mobs.length % 6]), true);
        const m = r.mobs.at(-1);
        m.hp = m.most = 60;
        m.x = r.p.x + (m.x - r.p.x) * (0.25 + Math.random() * 0.6);
        m.y = r.p.y + (m.y - r.p.y) * (0.25 + Math.random() * 0.95);
      }
      r.hp = 120;
      r.t = Math.min(r.t, 290);
      r.xp = 0;
      // Nothing may open a screen: a paused game would measure too well.
      r.loot = [];
      r.embers = 0;
      if (!document.querySelector("main.play")) paused++;
      least = Math.min(least, r.mobs.length);
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      worst = Math.max(worst, now - last);
      last = now;
      count++;
      drawn += Number(fresh);
      fresh = false;
    }
    return {
      fps: +((drawn * 1000) / (last - start)).toFixed(1),
      least,
      paused,
      hits: r.hits.length,
      worst: Math.round(worst),
      // Milliseconds of work in one picture, and in one second of play.
      each: +(window.work / drawn).toFixed(1),
      second: Math.round((window.work * 1000) / (last - start)),
    };
  }, foes);
  await snap("crowd", 0);
  console.log("fps", width, "picture " + pace, result, errors);
  const [low, high] = pace ? [26, 33] : [50, 999];
  assert.ok(result.fps >= low && result.fps <= high);
  assert.ok(result.least === foes && !result.paused);
  assert.equal(await page.locator("main.play").count(), 1);
  await page.context().close();
}
// A returning player: each published version's own storage, opened for real.
async function returning(width) {
  const old = JSON.parse(readFileSync("old-saves.json", "utf8"));
  for (const [name, store] of Object.entries(old)) {
    const { page, errors, snap } = await open(width);
    await page.evaluate((v) => {
      localStorage.clear();
      Object.assign(localStorage, v);
    }, store);
    await page.reload();
    await page.waitForSelector("footer button");
    const home = await page.textContent("footer");
    assert.ok(home.includes(en.home.go), name);
    await page.click("footer .main");
    await page.click(".node.next");
    assert.deepEqual(await page.evaluate(fits), []);
    await snap("back-" + name.slice(0, 7));
    await enter(page);
    // Someone who played before may have to pick a trade once.
    await page.waitForFunction(() => window.qa.run.t > 0.5);
    assert.ok(await page.evaluate(() => window.qa.run.can("rune")), name);
    console.log("returning", width, name, { errors });
    assert.deepEqual(errors, []);
    await page.context().close();
  }
}
// Who goes: asked before every new stage, never answered beforehand.
async function characters(width, code) {
  const { page, errors, snap: shoot } = await open(width),
    snap = (n) => shoot("who-" + n + "-" + code);
  await speaking(page, code);
  const W = languages[code],
    set = (f, a) => page.evaluate(f, a),
    // Nothing chosen, every card alike, whole and large enough to tap.
    fresh = async (last, count = 3) => {
      await page.waitForSelector("main.trade");
      const v = await set(() => ({
        cards: [...document.querySelectorAll(".tarot")].map((e) => {
          const b = e.getBoundingClientRect(),
            s = getComputedStyle(e);
          return {
            path: +e.dataset.path,
            size: [Math.round(b.width), Math.round(b.height)].join(),
            look: [s.opacity, s.filter, s.translate, s.boxShadow].join(),
            inside:
              b.left >= 0 && b.right <= innerWidth && b.bottom < innerHeight,
            pressed: e.getAttribute("aria-pressed"),
            last: !!e.querySelector(".last"),
            focused: e === document.activeElement,
          };
        }),
        shut: document.querySelector(".go .main").disabled,
      }));
      assert.equal(v.cards.length, count);
      for (const c of v.cards) {
        assert.equal(c.size, v.cards[0].size);
        assert.equal(c.look, v.cards[0].look);
        assert.ok(c.inside && c.pressed === "false" && !c.focused);
        assert.ok(+c.size.split(",")[0] >= 110);
        assert.equal(c.last, c.path === last);
      }
      assert.ok(v.shut);
      assert.deepEqual(await set(fits), []);
    };
  // A new player: title, card, enter.
  await page.click("footer .main");
  await fresh(-1);
  await snap("new");
  await lift(page, 1);
  assert.equal(await page.locator('.tarot[aria-pressed="true"]').count(), 1);
  // The figure really moves.
  const seen = () =>
    set(() => document.querySelector(".stand canvas").toDataURL());
  const one = await seen();
  await page.waitForTimeout(300);
  assert.notEqual(await seen(), one);
  // Changing one's mind costs one tap, and details come back to the same card.
  await lift(page, 2);
  await page.click("[data-info]");
  await page.click("[data-back]");
  assert.equal(
    await page.locator('.tarot[aria-pressed="true"]').getAttribute("data-path"),
    "2",
  );
  await page.click(".go .main");
  assert.equal(await set(() => window.qa.run.path), 2);
  assert.equal(await page.locator("#guide button").count(), 1);
  const lose = async () => {
    await set(() => {
      const r = window.qa.run;
      Object.assign(r, {
        hp: 1,
        immune: 0,
        ward: 0,
        readyAt: 9999,
        pending: [],
      });
      r.skills.forEach((v) => (v.next = 9999));
      r.spawn(0);
      r.swingAt = r.stampAt = r.moveAt = 9999;
      Object.assign(r.mobs.at(-1), r.p, { hp: 9000 });
    });
    await page.waitForSelector("main.end");
    await page.waitForTimeout(600);
  };
  await lose();
  // The same again with one tap, and a change of equal size beside it.
  const box = async (s) => await page.locator(s).boundingBox(),
    [a, b] = [await box(".again"), await box(".change")];
  assert.ok(
    Math.abs(a.width - b.width) < 1 && a.height === b.height && a.y === b.y,
  );
  assert.ok(
    (await page.locator(".again img").getAttribute("src")).includes("carrier"),
  );
  assert.deepEqual(await set(fits), []);
  await snap("loss");
  await page.click(".again");
  assert.deepEqual(await set(() => [window.qa.run.path, window.qa.run.t < 1]), [
    2,
    true,
  ]);
  await lose();
  await page.click(".change");
  await fresh(2);
  await lift(page, 0);
  await page.click(".go .main");
  assert.equal(await set(() => window.qa.run.path), 0);
  await lose();
  // The map: a stage tried before goes with who is shown on its button.
  await page.locator(".end .tile").first().click();
  await page.click(".node.next");
  assert.ok((await page.textContent(".who")).includes(W.trades[0]));
  await snap("map");
  assert.deepEqual(await set(fits), []);
  // Looking at the cards and going back changes nobody.
  await page.click(".who");
  await lift(page, 1);
  await page.click("[data-back]");
  assert.ok((await page.textContent(".who")).includes(W.trades[0]));
  await page.click(".city .main");
  assert.equal(await page.locator("main.trade").count(), 0);
  // Someone with history and a new stage: title, enter, card, enter stage.
  await dress(page, 8, 3, {});
  await set(() => {
    const s = window.qa.save;
    s.items[0].own = 2;
    localStorage.fogSave = JSON.stringify(s);
  });
  await page.reload();
  await page.waitForSelector("footer button");
  await page.click("footer .main");
  await page.click(".city .main");
  await fresh(await set(() => window.qa.save.last), 4);
  // A worn piece of the mirror maker's is a plain fact for the others.
  await lift(page, 0);
  assert.equal(await page.locator(".others").count(), 1);
  await snap("gear");
  assert.deepEqual(await set(fits), []);
  await lift(page, 1);
  assert.equal(await page.locator(".others").count(), 0);
  await page.click(".go .main");
  assert.equal(await set(() => window.qa.run.path), 1);
  // The card turns by itself, in the street and on the pause screen.
  await set(() => {
    const r = window.qa.run;
    r.mobs = [];
    r.next = r.nextSteam = 9999;
    r.open = true;
  });
  for (
    let i = 0;
    i < 9 && !(await page.locator(".pick[data-key]").count());
    i++
  ) {
    const other = page.locator(".pick:not([data-key])");
    if (await other.count()) await other.first().click();
    await page.waitForTimeout(400);
  }
  assert.deepEqual(
    (
      await page
        .locator(".pick[data-key]")
        .evaluateAll((a) => a.map((e) => e.dataset.key))
    ).sort(),
    ["side0", "side1"],
  );
  await snap("sides");
  assert.ok(
    (await page.textContent("article.picks")).includes(W.trade.sides[1]),
  );
  // Taps right after a choice opens are not counted.
  await page.waitForTimeout(400);
  await page.click('[data-key="side1"]');
  await page.waitForSelector(".turning .reversed");
  await snap("turn");
  await page.waitForFunction(
    () => window.qa.run.branch === 1 && !document.querySelector(".turning"),
  );
  await page.waitForTimeout(200);
  await page.click("#pause");
  assert.equal(await page.locator(".held .reversed").count(), 1);
  assert.deepEqual(await set(fits), []);
  await snap("pause");
  // The boss of a district falls for the first time: somebody joins, once.
  const newcomers = await set(async () => {
    const { trades } = await import("/trades.ts");
    return trades
      .map((t, path) => ({ after: t.after ?? -1, fog: t.fog ?? 1, path }))
      .filter((t) => t.after >= 0)
      .sort((a, b) => a.after - b.after || a.fog - b.fog);
  });
  for (const { after, fog, path } of newcomers) {
    // Everything before it is clear, and this stage up to the fog level below.
    await dress(page, after + Number(fog > 1), 5, {});
    const before = await set(
      async ([after, fog]) => {
        const v = await import("/save.ts"),
          st = await import("/stages.ts"),
          s = window.qa.save;
        for (let n = 2; n < fog; n++)
          s.stages[st.stage(after, n).key] = {
            tries: 1,
            wins: 1,
            time: 200,
            left: 50,
          };
        v.keep(s);
        return st.company.met.length;
      },
      [after, fog],
    );
    await page.reload();
    await page.waitForSelector("footer button");
    await page.click("footer .main");
    if (fog > 1) {
      await page.click("[data-back]");
      await page
        .locator(".tabs button")
        .nth(Math.floor(after / 5))
        .click();
      await page
        .locator(".node")
        .nth(after % 5)
        .click();
      await page
        .locator(".ranks button")
        .nth(fog - 1)
        .click();
    }
    await page.click(".city .main");
    await page.waitForSelector("main.trade");
    assert.equal(await page.locator(".tarot").count(), before);
    await lift(page, 0);
    await page.click(".go .main");
    await set(() => {
      const r = window.qa.run;
      window.qa.steer = () => ({ x: 0, y: 0 });
      r.veteran = false;
      r.t = 211;
      r.final = r.mini = true;
      r.open = false;
      r.next = r.nextSteam = 9999;
      r.mobs = [];
      r.spawn(r.stage.boss);
      r.mobs.at(-1).hp = 0;
    });
    let met = 0;
    for (let i = 0; i < 40 && !(await page.locator("main.end").count()); i++) {
      if (await page.locator(".guest .tarot-face").count()) {
        met++;
        assert.ok((await page.textContent("main")).includes(W.trades[path]));
        assert.deepEqual(await set(fits), []);
        if (met === 1) await snap("joins-" + path);
      }
      await page.waitForTimeout(400);
      // Look before clicking on.
      if (!met && (await page.locator(".guest .tarot-face").count())) continue;
      const next = page.locator(
        "main.party button, .way.home, .pick, .versus .tile",
      );
      if (await next.count()) await next.first().click();
    }
    assert.ok(
      met,
      `nobody joined: ${path} ${await set(() => {
        const r = window.qa.run;
        return JSON.stringify([
          r.stage.key,
          r.stage.rank,
          r.won,
          r.cause,
          window.qa.save.stages[r.stage.key],
        ]);
      })}`,
    );
    await page.waitForTimeout(500);
    await page.click(".change");
    await page.waitForSelector(".rows");
    const cards = await page.locator(".tarot-face").evaluateAll((a) =>
      a.map((e) => {
        const b = e.getBoundingClientRect();
        return [
          Math.round(b.width),
          Math.round(b.height),
          b.right <= innerWidth && b.bottom < innerHeight,
        ];
      }),
    );
    assert.equal(cards.length, before + 1);
    for (const v of cards)
      assert.deepEqual(v, [cards[0][0], cards[0][1], true]);
    assert.ok(cards[0][0] >= (cards.length > 6 ? 82 : 104));
    // Names under the cards never cover them.
    assert.ok(
      await set(() =>
        [...document.querySelectorAll(".last")].every((e) => {
          const b = e.getBoundingClientRect(),
            f = e.closest(".tarot").querySelector(".tarot-face");
          return b.top >= f.getBoundingClientRect().bottom;
        }),
      ),
    );
    await snap("cards-" + cards.length);
    assert.deepEqual(await set(fits), []);
    await lift(page, path);
    assert.ok((await set(read)).words <= 35);
    await page.waitForTimeout(300);
    await snap("cards-" + cards.length + "-lifted");
    assert.deepEqual(await set(fits), []);
    await page.click(".go .main");
    assert.deepEqual(
      await set(() => [window.qa.run.path, window.qa.run.skills[0].id]),
      [path, 3 + path * 3],
    );
    // The lesson works for the newcomer as well.
    await page.reload();
    await page.waitForSelector("footer button");
    await page.click("#replay");
    await lift(page, path);
    await page.click(".go .main");
    assert.equal(await page.locator("#guide button").count(), 1);
    assert.equal(await set(() => window.qa.run.path), path);
    // Free Night adds a line above the cards, and still nothing is cut off.
    await page.reload();
    await freely(page);
    assert.deepEqual(await set(fits), []);
    await lift(page, path);
    assert.deepEqual(await set(fits), []);
  }
  // Everybody at once: all in sight, one size, a finger wide.
  await dress(page, 15, 5, {});
  await set(async () => {
    const v = await import("/save.ts"),
      st = await import("/stages.ts"),
      s = window.qa.save;
    for (let i = 0; i < 15; i++)
      for (const n of [2, 3])
        s.stages[st.stage(i, n).key] = {
          tries: 1,
          wins: 1,
          time: 200,
          left: 50,
        };
    v.keep(s);
  });
  for (const large of [false, true])
    for (const mode of ["night", "stage"]) {
      await set(
        (large) => (localStorage.fogSettings = JSON.stringify({ large, v: 2 })),
        large,
      );
      await page.reload();
      await page.waitForSelector("footer button");
      if (mode === "night") await freely(page);
      else {
        await page.click("footer .main");
        await page.click(".city .main");
      }
      const all = await page.locator(".tarot-face").evaluateAll((a) =>
        a.map((e) => {
          const b = e.getBoundingClientRect();
          return [
            Math.round(b.width),
            Math.round(b.height),
            b.left >= 0 && b.right <= innerWidth && b.bottom < innerHeight,
          ];
        }),
      );
      assert.equal(all.length, 8);
      for (const v of all) assert.deepEqual(v, [all[0][0], all[0][1], true]);
      assert.ok(all[0][0] >= 82);
      const tag = "cards-8-" + mode + (large ? "-large" : "");
      await snap(tag);
      if (!large) assert.deepEqual(await set(fits), []);
      await lift(page, 7);
      await page.waitForTimeout(300);
      await snap(tag + "-lifted");
      if (!large) assert.deepEqual(await set(fits), []);
      assert.ok(
        await set(() => {
          const b = document.querySelector(".go .main").getBoundingClientRect();
          return b.bottom <= innerHeight;
        }),
      );
    }
  await set(() => localStorage.removeItem("fogSettings"));
  // A deck of 22: swiped, all reachable, one lifted.
  await page.goto(dev + (dev.includes("?") ? "&" : "?") + "deck=22");
  await page.waitForSelector("footer button");
  await freely(page);
  assert.equal(await page.locator(".fan .tarot").count(), 22);
  for (const i of [0, 9, 21]) {
    const card = page.locator(".tarot").nth(i);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await card.click();
    assert.equal(await card.getAttribute("aria-pressed"), "true");
    // It glides to the middle.
    const off = async () => {
      const b = await card.boundingBox();
      return Math.round(b.x + b.width / 2 - width / 2);
    };
    for (let n = 0; n < 20 && Math.abs(await off()) > 40; n++)
      await page.waitForTimeout(150);
    assert.ok(
      Math.abs(await off()) <= 40,
      `card ${i} is off by ${await off()}`,
    );
  }
  await snap("deck22");
  console.log("characters", width, code, { errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
// The shipped build, served from a nested folder at normal speed.
// The built game with all eight trades: which samples really reach the speakers.
async function shippedSounds(home) {
  // A save made by the game itself, with everybody there and good gear.
  const first = await open(390);
  await dress(first.page, 15, 7, {});
  const save = await first.page.evaluate(async () => {
    const v = await import("/save.ts"),
      st = await import("/stages.ts"),
      s = window.qa.save;
    for (let i = 0; i < 15; i++)
      s.stages[st.stage(i, 3).key] = { tries: 1, wins: 1, time: 200, left: 50 };
    v.keep(s);
    return localStorage.fogSave;
  });
  await first.page.context().close();
  const known = Object.entries(rich).map(([key, s]) => [
      key,
      made(s).rate + ":" + made(s).length,
      whole(s),
    ]),
    // Those nobody touched, by length alone: their noise differs every time.
    plain = Object.values(cfg.sounds).map(
      (notes) =>
        cfg.rate +
        ":" +
        Math.ceil(
          cfg.rate * Math.max(...notes.map(([, d, , , s = 0]) => s + d)),
        ),
    );
  await Promise.all(
    trades.map(async (t, path) => {
      const { page, errors } = await open(390, home),
        asked = [];
      page.on("request", (q) => asked.push(q.url()));
      await page.addInitScript(
        ([save, path]) => {
          localStorage.fogSave ??= JSON.stringify({
            ...JSON.parse(save),
            last: path,
          });
          localStorage.guided = 1;
          window.heard = {};
          const start = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function (...a) {
            const b = this.buffer;
            if (!this.loop)
              window.heard[b.sampleRate + ":" + b.length] ??= Array.from(
                b.getChannelData(0).filter((_, i) => i % 7 === 0),
              );
            return start.apply(this, a);
          };
        },
        [save, path],
      );
      await page.reload();
      await page.waitForSelector("footer button");
      // Stage 2-1: nothing but irons at first, and a horde after a minute.
      await page.click("footer .main");
      await page.click("[data-back]");
      await page.locator(".tabs button").nth(1).click();
      await page.locator(".node").first().click();
      await page.click(".city .go .main");
      if (await page.locator("main.trade").count()) {
        await lift(page, path);
        await page.click(".go .main");
      }
      const wanted = [t.feel, "iron", "grind"].concat(
          path < 3 ? ["toll", "tramp"] : [],
        ),
        id = (key) => known.find((v) => v[0] === key)[1],
        until = Date.now() + 100000,
        keys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
      let heard = {};
      for (let i = 0; Date.now() < until; i++) {
        await page.keyboard.down(keys[i % 4]);
        await page.waitForTimeout(500 + (i % 3) * 220);
        await page.keyboard.up(keys[i % 4]);
        for (const s of [".pick", ".versus .go .main", ".end .again"])
          if (await page.locator(s).count()) {
            await page.waitForTimeout(460);
            await page
              .locator(s)
              .first()
              .click({ timeout: 2000 })
              .catch(() => {});
          }
        const seen = await page.evaluate(() => Object.keys(window.heard));
        if (wanted.every((key) => seen.includes(id(key)))) break;
      }
      heard = await page.evaluate(() => window.heard);
      for (const key of wanted) {
        const [, name, samples] = known.find((v) => v[0] === key),
          got = heard[name];
        assert.ok(got, `${t.art}: ${key} was never played`);
        // Sample for sample the new sound, whole from the first time on.
        const off = Math.max(
          ...got.map((v, i) => Math.abs(v - samples[i * 7])),
        );
        assert.ok(off < 1e-4, `${t.art}: ${key} is off by ${off}`);
      }
      const strange = Object.keys(heard).filter(
        (v) => !plain.includes(v) && !known.some((k) => k[1] === v),
      );
      assert.deepEqual(strange, []);
      assert.ok(asked.length > 5);
      assert.deepEqual(
        asked.filter((v) => !v.startsWith(home) && !/^(data|blob):/.test(v)),
        [],
      );
      assert.deepEqual(errors, []);
      console.log("shipped sounds", t.art, wanted.join(" "));
      await page.context().close();
    }),
  );
}
async function built() {
  const out = join(tmpdir(), "fog-check-" + process.pid),
    types = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".png": "image/png",
      ".json": "application/json",
      ".webmanifest": "application/manifest+json",
    };
  // A separate process, because a running dev server switches Vite to development.
  const env = { ...process.env, NODE_ENV: "production" };
  await promisify(execFile)(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "build",
      "--base=./",
      "--outDir",
      out,
      "--emptyOutDir",
    ],
    { env },
  );
  const web = serve((q, a) => {
    const name = new URL(q.url, "http://x").pathname.replace(
      /^\/games\/fog\//,
      "",
    );
    try {
      assert.ok(q.url.startsWith("/games/fog/"));
      const body = readFileSync(join(out, name || "index.html"));
      a.writeHead(200, {
        "content-type": types[extname(name || ".html")] ?? "text/html",
      }).end(body);
    } catch {
      a.writeHead(404).end();
    }
  });
  await new Promise((r) => web.listen(0, "127.0.0.1", r));
  const home = `http://127.0.0.1:${web.address().port}/games/fog/`;
  try {
    await shippedSounds(home);
    await Promise.all(
      [390, 1440].map(async (width) => {
        const { page, errors, snap } = await open(width, home);
        assert.equal(await page.evaluate(() => "qa" in window), false);
        // The generator ships with its licence. The page for choosing does not.
        const files = readdirSync(out, { recursive: true }).map(String);
        assert.ok(files.includes("zzfx-license.txt"));
        assert.ok(
          !files.some((v) => /compare|choose|old\.js/i.test(v)),
          "" + files,
        );
        const code = files
          .filter((v) => /\.(js|html|css)$/.test(v))
          .map((v) => readFileSync(join(out, v), "utf8"))
          .join("");
        assert.ok(code.includes("48271"), "no sample generator");
        assert.ok(
          !/zzfx\(|Old or new|soundPicks|data-act|Pasted/.test(code),
          "the compare page got in",
        );
        // The home screen page starts from this folder, wherever it lies.
        const cdp = await page.context().newCDPSession(page),
          app = await cdp.send("Page.getAppManifest"),
          card = JSON.parse(app.data),
          here = new URL("/games/fog/", page.url()).href;
        assert.deepEqual(app.errors, []);
        assert.equal(app.url, here + "app.webmanifest");
        for (const k of ["start_url", "scope"])
          assert.equal(new URL(card[k], app.url).href, here);
        for (const v of [...card.icons.map((v) => v.src), "icon-180.png"])
          assert.ok((await page.request.get(new URL(v, app.url).href)).ok(), v);
        assert.deepEqual(
          (await cdp.send("Page.getInstallabilityErrors")).installabilityErrors
            .map((v) => v.errorId)
            .filter((v) => v !== "in-incognito"),
          [],
        );
        await freely(page);
        await lift(page, 2);
        await page.locator(".go .main").click();
        // Walk a wandering square until the object wakes at 1:15.
        const keys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
        const until = Date.now() + 150000;
        let i = 0,
          restarts = 0;
        while (
          Date.now() < until &&
          !(await page.locator("#relic.woke").count())
        ) {
          const key = keys[i++ % 4];
          await page.keyboard.down(key);
          await page.waitForTimeout(650 + (i % 3) * 260);
          await page.keyboard.up(key);
          if (await page.locator(".pick").count())
            await page.locator(".pick").first().click();
          if (await page.locator(".end").count()) {
            restarts++;
            await page.waitForTimeout(500);
            await page.locator(".end .main").click();
          }
        }
        assert.equal(await page.locator("#relic.woke").count(), 1);
        await snap("built", 0);
        console.log("built", width, { restarts, errors });
        assert.deepEqual(errors, []);
        await page.context().close();
      }),
    );
  } finally {
    web.close();
    rmSync(out, { recursive: true, force: true });
  }
}
try {
  const jobs = [];
  if (has("ui"))
    jobs.push(
      () => ui(390),
      () => ui(1440),
    );
  if (has("hub"))
    jobs.push(
      () => hub(390),
      () => hub(1440),
      () => hub(390, "th"),
      () => hub(1440, "th"),
    );
  // `stages 1` plays them with one trade only, so three can run side by side.
  if (has("stages")) {
    const only = Number(wanted.find((v) => /^[0-2]$/.test(v)) ?? -1);
    for (const n of [4, 9, 14, 19, 0, 1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15])
      for (const w of [390, 1440])
        for (const p of [0, 1, 2])
          if (only < 0 || only === p) jobs.push(() => story(w, n, p));
  }
  if (has("ranks"))
    for (const [n, rank] of [
      [14, 5],
      [9, 5],
      [4, 5],
      [0, 3],
      [6, 4],
      [12, 2],
    ])
      for (const w of [390, 1440]) jobs.push(() => story(w, n, n % 3, rank));
  if (has("runs"))
    for (const w of [390, 1440])
      for (const p of names.keys())
        for (const b of [0, 1]) jobs.push(() => run(w, p, b));
  if (has("lean"))
    for (const w of [390, 844, 667, 1440])
      for (const code of ["en", "th"].filter(
        (c) => !process.env.LOOK || process.env.LOOK === w + " " + c,
      ))
        jobs.push(
          () => lean(w, code),
          () => lean(w, code, true),
        );
  if (has("who"))
    jobs.push(
      () => characters(390, "en"),
      () => characters(390, "th"),
      () => characters(1440, "en"),
    );
  if (has("finds"))
    jobs.push(
      () => finds(1440, "en"),
      () => finds(1440, "th"),
      () => finds(390, "en"),
    );
  if (has("holds"))
    jobs.push(
      () => holds(390),
      () => holds(1440),
    );
  if (has("win")) {
    // SEEDS=20-39 plays others. The default is the same every time.
    const [a, b] = (process.env.SEEDS || "1-18").split("-").map(Number);
    jobs.push(pictureless);
    for (let i = a; i <= b; i++) jobs.push(() => winning(i));
  }
  if (has("phone"))
    jobs.push(
      () => phone(390, "en"),
      () => phone(390, "th"),
      () => phone(844, "en"),
      () => phone(667, "th"),
    );
  if (has("back"))
    jobs.push(
      () => returning(390),
      () => returning(1440),
    );
  if (has("built")) jobs.push(built);
  // Half the cores at most, so the machine stays usable.
  const results = [];
  await Promise.all(
    Array.from({ length: Number(process.env.WIDE || 6) }, async () => {
      while (jobs.length) {
        const job = jobs.shift();
        results.push(await job().catch((e) => e));
        // A part that failed leaves its page open. Close those that are idle.
        for (const c of browser.contexts())
          if (Date.now() - (born.get(c) ?? 0) > 115000)
            await c.close().catch(() => {});
      }
    }),
  );
  if (has("fps"))
    for (const [w, pace, foes] of [
      [390, 0],
      [1440, 0],
      ...[0, 1].map((v) => [390, v, 300]),
      ...[0, 1].map((v) => [844, v, 300]),
    ])
      results.push(await fps(w, pace, foes).catch((e) => e));
  const bad = results.filter(Boolean);
  bad.forEach((e) => console.error(e.stack || e));
  process.exitCode = bad.length ? 1 : 0;
  console.log(bad.length ? "FAILED " + bad.length : "all parts passed");
} finally {
  await browser.close();
  await server.close();
}
