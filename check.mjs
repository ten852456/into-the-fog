import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
mkdirSync("shots", { recursive: true });
const server = await createServer({ server: { host: "127.0.0.1" } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1440]) {
    const mobile = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 900 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.addInitScript(() => {
      let seed = 123;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    await page.goto(server.resolvedUrls.local[0]);
    const snap = (name) =>
      page.screenshot({ path: "shots/" + width + "-" + name + ".png" });
    await page.waitForSelector("footer button", { timeout: 10000 });
    await snap("home");
    const click = async (s) => (mobile ? page.tap(s) : page.click(s));
    await click("#credits");
    await snap("credits");
    await click(".credits button");
    await click("footer button");
    const cdp = await page.context().newCDPSession(page);
    if (mobile) {
      for (const [type, y] of [
        ["touchStart", 600],
        ["touchMove", 550],
      ])
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: [{ x: 200, y }],
        });
    } else await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(510);
    if (mobile)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    else await page.keyboard.up("ArrowUp");
    console.log(width, "moved", await page.evaluate(() => qa.run.p.y));
    await click("#hud button");
    await snap("pause");
    await click("article button");
    await page.evaluate(() => (qa.speed = 48));
    for (let i = 0; i < 20; i++) {
      await page.waitForSelector("article", { timeout: 12000 });
      console.log(
        await page.evaluate(() => [
          qa.run.t.toFixed(1),
          Math.round(qa.run.hp),
          qa.run.open,
          qa.run.cause,
          qa.run.won,
        ]),
      );
      if (await page.locator(".end").count()) break;
      assert.equal(await page.locator(".card").count(), 3);
      assert.ok(
        await page.evaluate(() =>
          [...document.querySelectorAll("article,button.card")].every(
            (el) =>
              el.scrollWidth <= el.clientWidth &&
              el.scrollHeight <= el.clientHeight &&
              el.clientHeight >= 44,
          ),
        ),
      );
      if (i === 0 || i === 3) await snap("choice" + i);
      if (i === 6) {
        await page.locator(".card").first().click();
        await page.evaluate(() => (qa.speed = 1));
        await snap("play");
        await page.evaluate(() => (qa.speed = 48));
        continue;
      }
      await page
        .locator(".card")
        .nth(i === 3 ? (mobile ? 1 : 2) : 0)
        .click();
    }
    await snap("end");
    assert.ok(
      await page.evaluate(
        () => qa.run.open && qa.run.won && !qa.run.cause && qa.run.t >= 300,
      ),
    );
    await click(".end button");
    const fps = await page.evaluate(async () => {
      qa.speed = 1;
      const r = qa.run;
      for (let i = r.mobs.length; i < 96; i++) {
        r.spawn(i % 3);
        const m = r.mobs.at(-1);
        m.x *= 0.64;
        m.y *= 0.64;
      }
      let count = 0,
        min = 100;
      const start = performance.now();
      while (performance.now() - start < 2200) {
        await new Promise(requestAnimationFrame);
        count++;
        while (r.mobs.length < 96) r.spawn(1);
        min = Math.min(min, r.mobs.length);
      }
      return [(count * 1000) / (performance.now() - start), min];
    });
    await snap("crowd");
    console.log({ width, fps, errors });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
