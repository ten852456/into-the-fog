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
const shots = "round6/";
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
async function open(width, url = dev) {
  const mobile = width === 390;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 },
    hasTouch: mobile,
    isMobile: mobile,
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
  [...document.querySelectorAll("article,button.card,.trade > div")]
    .filter(
      (e) =>
        e.scrollWidth > e.clientWidth + 1 ||
        e.scrollHeight > e.clientHeight + 1,
    )
    .map((e) => [
      e.className,
      e.scrollWidth,
      e.clientWidth,
      e.scrollHeight,
      e.clientHeight,
    ]);
// A whole game with one main trade. Losing presses restart, as a player would.
async function run(width, path) {
  const { page, errors, click, snap } = await open(width);
  let tries = 0,
    won = false,
    first;
  const names = ["sweep", "mirror", "carrier"];
  while (!won && tries < 5) {
    tries++;
    if (tries === 1) await click("footer button");
    else await click(".end button");
    assert.ok(
      await page.evaluate(
        () => window.qa.run.t < 1 && window.qa.run.path === -1,
      ),
    );
    await page.evaluate(steerWell);
    await page.evaluate(() => (window.qa.speed = 26));
    let shot = tries > 1;
    for (;;) {
      await page.waitForFunction(
        (want) =>
          document.querySelector("article") ||
          (want && window.qa.run.path >= 0 && window.qa.run.t > 128),
        !shot,
        { timeout: 60000 },
      );
      if (!(await page.locator("article").count())) {
        await page.evaluate(() => (window.qa.speed = 1));
        await page.waitForTimeout(200);
        if (!(await page.locator("article").count())) {
          await snap(names[path] + "-play", 0);
          shot = true;
        }
        await page.evaluate(() => (window.qa.speed = 26));
        continue;
      }
      if (await page.locator(".end").count()) break;
      const kind = await page.evaluate(() => window.qa.run.decision);
      if (kind === "trade") {
        first ??= await page.evaluate(() => window.qa.run.t);
        await page.locator(".trade").nth(path).click();
      } else await page.locator(".card").first().click();
    }
    won = await page.evaluate(
      () => window.qa.run.won && !window.qa.run.cause && window.qa.run.t >= 300,
    );
  }
  await snap(names[path] + "-end");
  const result = await page.evaluate(() => {
    const r = window.qa.run;
    return {
      level: r.level,
      kills: r.kills,
      relic: Math.round(r.relicDamage),
      slots: r.skills.length,
    };
  });
  console.log("run", width, names[path], {
    won,
    tries,
    trade: +first.toFixed(2),
    ...result,
    errors,
  });
  assert.ok(won);
  assert.deepEqual(errors, []);
  await page.context().close();
}
async function ui(width) {
  const { page, errors, click, snap, mobile } = await open(width);
  const set = (f, a) => page.evaluate(f, a);
  await snap("title");
  await click("#credits");
  await click(".credits button");
  await click("footer button");
  assert.equal(await page.locator("#guide button").count(), 1);
  if (mobile) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 200, y }] : [],
      });
    await touch("touchStart", 600);
    await touch("touchMove", 550);
    await page.waitForTimeout(400);
    await touch("touchEnd");
  } else {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(400);
    await page.keyboard.up("ArrowUp");
  }
  assert.ok(await set(() => window.qa.run.p.y < -20));
  // Pause stops the clock. Settings persist.
  await click("#pause");
  const t = await set(() => window.qa.run.t);
  await page.waitForTimeout(250);
  assert.equal(await set(() => window.qa.run.t), t);
  await snap("pause");
  await click(".pause button:nth-of-type(2)");
  await page.locator('input[data-key="speed"]').press("ArrowLeft");
  await page.locator('input[data-key="large"]').check();
  await snap("settings");
  await click(".settings button");
  await click(".pause article>button:first-of-type");
  await page.reload();
  await page.waitForSelector("footer button");
  assert.equal(await set(() => JSON.parse(localStorage.fogSettings).speed), 90);
  await set(() => localStorage.removeItem("fogSettings"));
  await page.reload();
  // Tutorial can be replayed and skipped, and does not come back by itself.
  await click("footer button");
  assert.equal(await page.locator("#guide button").count(), 0);
  await page.reload();
  await click("#replay");
  await click("#guide button");
  await page.waitForTimeout(120);
  assert.equal(await page.locator("#guide button").count(), 0);
  await snap("street");
  // Each trade screen shows all of every card and its text.
  await set(() => {
    window.qa.steer = () => ({ x: 0, y: 0 });
    window.qa.run.t = 89.9;
    window.qa.run.next = 999;
    window.qa.run.nextSteam = 999;
    window.qa.run.mobs = [];
  });
  await page.waitForSelector(".trade");
  await snap("trade");
  assert.deepEqual(await set(fits), []);
  const art = await page.locator(".trade img").evaluateAll((a) =>
    a.map((i) => {
      const b = i.getBoundingClientRect();
      return [
        i.naturalWidth,
        Math.round(b.width),
        Math.round(b.height),
        b.top >= 0 && b.bottom <= innerHeight,
      ];
    }),
  );
  console.log("cards", width, art);
  assert.ok(
    art.length === 3 &&
      art.every(
        ([n, w, h, seen]) => n === 260 && Math.abs(h / w - 1.5) < 0.02 && seen,
      ),
  );
  await page.locator(".trade").nth(0).click();
  // Staged moments for each object, frozen by a tiny game speed.
  const stage = async (name, path, prepare, ready) => {
    await set(
      ([path, code]) => {
        const r = window.qa.run;
        Object.assign(r, {
          path,
          t: 120,
          hp: 100,
          mobs: [],
          sparks: [],
          hits: [],
          pending: [],
          pools: [],
          echo: undefined,
          swingAt: 9999,
          level: 1,
          readyAt: 0,
          callout: undefined,
          marked: undefined,
          bursts: [],
          mini: true,
          nextSteam: 999,
          warning: undefined,
          tipUntil: 0,
        });
        ["relic", "dash", "pool"].forEach((k) => r.seen.delete(k));
        r.immune = 0;
        r.skills.forEach((s) => (s.next = 999));
        const place = (id, x, y, hp = 400) =>
          r.mobs.push({
            id,
            x: r.p.x + x,
            y: r.p.y + y,
            hp,
            flash: 0,
            rest: 999,
          });
        new Function("r", "place", code)(r, place);
      },
      [path, prepare],
    );
    await page.waitForFunction(new Function("return " + ready), null, {
      timeout: 8000,
      polling: "raf",
    });
    await page.screenshot({ path: shots + width + "-" + name + ".png" });
  };
  await stage(
    "furnace",
    0,
    "r.charge=12;for(let i=0;i<9;i++)place(i%3,Math.cos(i*.7)*(105+i*7),Math.sin(i*.7)*(105+i*7))",
    "qa.run.bursts.length>0 && qa.run.t-qa.run.bursts[0].at>.12",
  );
  await stage(
    "echo",
    1,
    "place(0,28,0);place(1,120,70)",
    "qa.run.echo && qa.run.echo.at-qa.run.t<.45",
  );
  await stage(
    "reflection",
    1,
    "r.level=8;r.readyAt=999;r.swingAt=0;r.echo=undefined;r.callout=undefined;place(0,95,20);place(2,130,-70);place(1,120,95);place(0,170,30)",
    "qa.run.callout && qa.run.t-qa.run.callout.at>.12",
  );
  await stage(
    "stamp",
    2,
    "r.rank=3;place(2,120,-60);place(0,-100,60);place(1,70,110)",
    "qa.run.marked && qa.run.bursts.length>0",
  );
  await stage(
    "dash",
    0,
    "r.t=150;place(1,-150,-110);r.mobs[0].rest=0;place(1,155,60);r.mobs[1].rest=0",
    "qa.run.mobs.some(m=>m.dash) && qa.run.mobs.find(m=>m.dash).dash.at-qa.run.t<.3",
  );
  await stage(
    "pool",
    0,
    "r.t=150;r.nextPool=0;place(2,150,-90);r.mobs[0].rest=0",
    "qa.run.pools.length && qa.run.pools[0].at-qa.run.t<.5",
  );
  await click("#relic");
  await snap("relic");
  await click(".info button");
  await click("#mini");
  await snap("map");
  await click(".map button");
  await set(() => {
    window.qa.run.t = 160;
    window.qa.run.open = true;
    window.qa.run.mobs = [];
  });
  await page.waitForSelector(".trade");
  await snap("secondary");
  assert.deepEqual(await set(fits), []);
  await page.locator(".trade").first().click();
  await set(() => window.qa.run.gain(81));
  await page.waitForSelector(".pick");
  await snap("cards");
  await page.locator(".pick").first().click();
  while (await page.locator(".pick").count())
    await page.locator(".pick").first().click();
  await set(() => (window.qa.run.free = true));
  await page.waitForSelector(".demo");
  await snap("runes", 500);
  assert.deepEqual(await set(fits), []);
  await page.locator(".pick").first().click();
  await set(() => {
    const r = window.qa.run;
    Object.assign(r, { hp: 1, readyAt: 999, immune: 0 });
    r.spawn(4);
    Object.assign(r.mobs.at(-1), r.p);
  });
  await page.waitForSelector(".end");
  await snap("death");
  await click(".end button");
  assert.ok(await set(() => window.qa.run.t < 1 && window.qa.run.hp === 120));
  console.log("ui", width, { errors });
  assert.deepEqual(errors, []);
  await page.context().close();
}
async function fps(width) {
  const { page, errors, click, snap } = await open(width);
  await click("footer button");
  // Let a cold Chrome finish compiling its own shaders first.
  await page.waitForTimeout(1500);
  const result = await page.evaluate(async () => {
    const r = window.qa.run;
    window.qa.steer = (r) => ({ x: Math.sin(r.t), y: Math.cos(r.t) });
    Object.assign(r, {
      t: 173,
      level: 14,
      path: 0,
      mini: true,
      nextSteam: 999,
    });
    [1, 2, 3].forEach((i) => r.learn(i));
    r.open = true;
    r.chooseSecondary(1);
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
        // Walk a wandering square until the trade cards appear at 1:30.
        const keys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
        const until = Date.now() + 150000;
        let i = 0,
          restarts = 0;
        while (Date.now() < until && !(await page.locator(".trade").count())) {
          const key = keys[i++ % 4];
          await page.keyboard.down(key);
          await page.waitForTimeout(650 + (i % 3) * 260);
          await page.keyboard.up(key);
          if (await page.locator(".pick").count())
            await page.locator(".pick").first().click();
          if (await page.locator(".end").count()) {
            restarts++;
            await page.locator(".end button").click();
          }
        }
        assert.equal(await page.locator(".trade").count(), 3);
        await page.locator(".trade").nth(2).click();
        await page.waitForTimeout(1500);
        await snap("built");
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
      for (const p of [0, 1, 2]) jobs.push(() => run(w, p));
  if (has("built")) jobs.push(built);
  // Half the cores at most, so the machine stays usable.
  const results = [];
  await Promise.all(
    Array.from({ length: 5 }, async () => {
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
