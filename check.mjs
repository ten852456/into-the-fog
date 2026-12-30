// node check.mjs            every part: UI and full runs together, then frame rate alone
// node check.mjs ui runs    only the named parts (ui, runs, fps, built)
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createServer as serve } from "node:http";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname } from "node:path";
const wanted = process.argv.slice(2),
  has = (p) => !wanted.length || wanted.includes(p);
const shots = "round7/";
mkdirSync(shots, { recursive: true });
const server = await createServer({
  server: {
    host: "127.0.0.1",
    port: Number(process.env.PORT || 5227),
    hmr: false,
    watch: null,
  },
});
await server.listen();
const dev = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
async function open(width, url = dev, brisk = false) {
  const mobile = width === 390;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 },
    hasTouch: mobile,
    isMobile: mobile,
    // Skips the pause before each card in the long runs.
    reducedMotion: brisk ? "reduce" : "no-preference",
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on(
    "response",
    (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()),
  );
  page.on("requestfailed", (r) => errors.push("failed " + r.url()));
  await page.goto(url);
  await page.waitForSelector("footer button", { timeout: 15000 });
  const click = (s) => (mobile ? page.tap(s) : page.click(s));
  const snap = async (name, wait = 250) => {
    await page.waitForTimeout(wait);
    await page.screenshot({ path: shots + width + "-" + name + ".png" });
  };
  return { page, errors, click, snap, mobile };
}
const steerWell = async () => {
  const { dodge } = await import("/pilot.mjs");
  window.qa.steer = (r) => dodge(r);
};
const fits = () =>
  [...document.querySelectorAll("article,button,.who,.about")]
    .filter(
      (e) =>
        !e.closest(".scroll,#hud") &&
        (e.scrollWidth > e.clientWidth + 1 ||
          e.scrollHeight > e.clientHeight + 1),
    )
    .map((e) => [
      e.className,
      e.textContent.slice(0, 30),
      e.scrollHeight,
      e.clientHeight,
    ]);
// The figures stay at their own size and on screen.
const sharp = () => {
  const i = document.querySelector("img.art"),
    b = i.getBoundingClientRect();
  return (
    b.width === i.naturalWidth &&
    b.height === i.naturalHeight &&
    b.top >= 0 &&
    b.bottom <= innerHeight &&
    getComputedStyle(i).imageRendering === "pixelated" &&
    i.src.split("portrait-")[1]
  );
};
// A whole game with one trade and branch, through the real screens.
// Losing goes back to the trade screen and tries again, as a player would.
async function run(width, path, branch) {
  const { page, errors, click, snap } = await open(width, dev, true);
  const name = ["sweep", "mirror", "carrier"][path] + (branch ? "B" : "A");
  let tries = 0,
    won = false;
  const seen = new Set();
  await click("footer button");
  while (!won && tries < 6) {
    if (tries++) await click(".end .main");
    await page.locator(".pickTrade").nth(path).click();
    assert.equal(await page.evaluate(sharp), names[path] + "-calm.png");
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
      if (kind === "branch") await page.locator(".pick").nth(branch).click();
      else if (kind === "risk") await page.locator(".pick").last().click();
      else {
        // Build first: skip stat cards while a skill is on offer.
        const at = await page.locator(".pick").evaluateAll((a) =>
          Math.max(
            0,
            a.findIndex((b) => /สกิลใหม่|อัปเกรด/.test(b.textContent)),
          ),
        );
        await page.locator(".pick").nth(at).click();
      }
    }
    won = await page.evaluate(
      () => window.qa.run.won && !window.qa.run.cause && window.qa.run.t >= 300,
    );
    assert.equal(
      await page.evaluate(sharp),
      names[path] + (won ? "-calm.png" : "-hurt.png"),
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
      awake: !!r.awakened,
      cap: Math.round(r.spikes.cap),
      coins: s.coins,
      records: Object.keys(s.records),
    };
  });
  console.log("run", width, name, { won, tries, ...result, errors });
  assert.ok(won);
  assert.ok(result.awake && result.coins > 0);
  assert.deepEqual(result.records.sort(), [path + "", path + "." + branch]);
  assert.deepEqual(errors, []);
  await page.context().close();
}
const names = ["sweep", "mirror", "carrier"];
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
  await click("#credits");
  await click(".credits button");
  await click("footer button");
  assert.equal(await page.locator(".pickTrade").count(), 3);
  assert.ok(await page.locator(".night .bad").count());
  await snap("trade");
  // Tonight's event is settled before the run and survives a reload.
  const night = await page.textContent(".night strong");
  await page.reload();
  await click("footer button");
  assert.equal(await page.textContent(".night strong"), night);
  // Coins buy another starting skill and new nights.
  await page.locator(".starts button").nth(1).click();
  assert.ok((await page.textContent(".note")).includes("ยังขาด"));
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
  await click("footer button");
  await page.locator(".starts button").nth(1).click();
  await tidy();
  await snap("trade-records");
  await page.locator(".go button").nth(1).click();
  await page.locator(".shop .card").first().click();
  await snap("shop");
  await tidy();
  assert.equal(await page.locator(".shop .card:disabled").count(), 3);
  await page.locator(".shop button").last().click();
  await page.locator(".starts button").nth(1).click();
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
  assert.equal(await set(sharp), "sweep-calm.png");
  await tidy();
  await click(".go button:nth-of-type(2)");
  for (const word of ["ติดไฟ", "เขม่า", "ตรา", "ร้าว", "ระเบิดเขม่า", "ดูดเข้า"])
    assert.ok((await page.textContent(".words")).includes(word));
  await snap("words");
  await page.locator(".words button").last().click();
  await click(".go button:nth-of-type(4)");
  await page.locator('input[data-key="speed"]').press("ArrowLeft");
  await page.locator('input[data-key="large"]').check();
  await click(".settings button");
  await snap("pause-large");
  await tidy();
  await page.reload();
  await page.waitForSelector("footer button");
  assert.equal(await set(() => JSON.parse(localStorage.fogSettings).speed), 90);
  await click("footer button");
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
  await click("footer button");
  await click(".go .main");
  assert.equal(await page.locator("#guide button").count(), 0);
  await page.reload();
  await click("#replay");
  await click(".go .main");
  await click("#guide button");
  await page.waitForTimeout(120);
  assert.equal(await page.locator("#guide button").count(), 0);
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
          awakened: undefined,
          t: 120,
          hp: 100,
          mobs: [],
          sparks: [],
          hits: [],
          pending: [],
          pools: [],
          zones: [],
          ghosts: [],
          labels: [],
          cloud: undefined,
          steam: undefined,
          echo: undefined,
          swingAt: 9999,
          stampAt: 9999,
          moveAt: 9999,
          readyAt: 9999,
          level: 1,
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
          tipUntil: 0,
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
            awake: false,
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
    await page.waitForFunction(new Function("return " + ready), null, {
      timeout: 8000,
      polling: "raf",
    });
    await page.screenshot({ path: shots + width + "-" + name + ".png" });
  };
  const after = (n) => `qa.run.t-120>${n}`;
  await stage(
    "states",
    0,
    "place(0,-90,-90,{burn:999,burnHit:0});place(0,90,-90,{soot:999});place(2,-90,70,{mark:999});place(1,95,70,{crack:999});['ติดไฟ','เขม่า','ตรา','ร้าว'].forEach((n,i)=>r.mobs[i]&&(r.seen.add(n),r.labels.push({x:r.mobs[i].x,y:r.mobs[i].y,text:n,until:999})))",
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
    "awaken",
    2,
    "r.t=230;r.branch=1;r.open=true;r.mini=true;ring(12,130,{});const s=give(9,1,{awake:true});r.awakened=s;r.flare={key:'awaken',at:r.t}",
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
  await click(".info button");
  await click("#mini");
  await snap("map");
  await tidy();
  await click(".map button");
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
    "rune",
    "r.skills=[];[6,7,1,2].forEach(i=>r.learn(i));r.runes=1",
  );
  await screen("level", "r.gain(r.needed)");
  await screen(
    "awaken-offer",
    "r.t=226;r.skills.forEach((s,i)=>{s.l=3;s.r=[[1,0,2,3][i]]})",
  );
  await screen("capped", "r.learn(8);r.skills.at(-1).l=3;r.gain(r.needed)");
  await click("nav button");
  await snap("skill");
  await tidy();
  await click(".info button");
  await set(() => {
    const r = window.qa.run;
    Object.assign(r, { hp: 1, readyAt: 9999, immune: 0, ward: 0 });
    r.skills.forEach((s) => (s.next = 9999));
    r.pending = [];
    r.spawn(0);
    Object.assign(r.mobs.at(-1), r.p);
  });
  await page.waitForSelector(".end");
  assert.equal(await set(sharp), "mirror-hurt.png");
  await snap("death");
  await tidy();
  await click(".end .main");
  await click(".go .main");
  assert.ok(await set(() => window.qa.run.t < 1 && window.qa.run.hp === 120));
  console.log("ui", width, { errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
async function fps(width) {
  const { page, errors, click, snap } = await open(width);
  await click("footer button");
  await click(".go .main");
  // Let a cold Chrome finish compiling its own shaders first.
  await page.waitForTimeout(1500);
  const result = await page.evaluate(async () => {
    const r = window.qa.run;
    window.qa.steer = (r) => ({ x: Math.sin(r.t), y: Math.cos(r.t) });
    // A finished build: every rune, a branch and an awakened skill at once.
    Object.assign(r, {
      t: 240,
      level: 14,
      branch: 0,
      open: true,
      mini: true,
      carriers: 9,
      settled: true,
      nextSteam: 999,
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
    r.skills[0].awake = true;
    r.awakened = r.skills[0];
    let count = 0,
      least = 99,
      worst = 0,
      last = performance.now();
    const start = last;
    while (performance.now() - start < 4000) {
      while (r.mobs.length < 96) {
        r.spawn(r.mobs.length % 3);
        const m = r.mobs.at(-1);
        m.x = r.p.x + (m.x - r.p.x) * 0.55;
        m.y = r.p.y + (m.y - r.p.y) * 0.75;
      }
      r.hp = 120;
      r.xp = 0;
      least = Math.min(least, r.mobs.length);
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      worst = Math.max(worst, now - last);
      last = now;
      count++;
    }
    return {
      fps: +((count * 1000) / (last - start)).toFixed(1),
      least,
      worst: Math.round(worst),
    };
  });
  await snap("crowd", 0);
  console.log("fps", width, result, errors);
  assert.ok(result.fps >= 50 && result.least === 96);
  assert.equal(await page.locator("main.play").count(), 1);
  await page.context().close();
}
// The shipped build, served from a nested folder at normal speed.
async function built() {
  const out = join(tmpdir(), "fog-check-" + process.pid),
    types = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".png": "image/png",
      ".json": "application/json",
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
  try {
    await Promise.all(
      [390, 1440].map(async (width) => {
        const { page, errors, snap } = await open(
          width,
          `http://127.0.0.1:${web.address().port}/games/fog/`,
        );
        assert.equal(await page.evaluate(() => "qa" in window), false);
        await page.locator("footer button").click();
        await page.locator(".pickTrade").nth(2).click();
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
            await page.locator(".end .main").click();
            await page.locator(".go .main").click();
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
  if (has("runs"))
    for (const w of [390, 1440])
      for (const p of [0, 1, 2])
        for (const b of [0, 1]) jobs.push(() => run(w, p, b));
  if (has("built")) jobs.push(built);
  // Half the cores at most, so the machine stays usable.
  const results = [];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (jobs.length) {
        const job = jobs.shift();
        results.push(await job().catch((e) => e));
      }
    }),
  );
  if (has("fps"))
    for (const w of [390, 1440]) results.push(await fps(w).catch((e) => e));
  const bad = results.filter(Boolean);
  bad.forEach((e) => console.error(e.stack || e));
  process.exitCode = bad.length ? 1 : 0;
  console.log(bad.length ? "FAILED " + bad.length : "all parts passed");
} finally {
  await browser.close();
  await server.close();
}
