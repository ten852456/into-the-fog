// npm run dev -- --port 5279, then node feel/check.mjs
import { chromium } from "playwright";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("http://localhost:5279/feel/");
  await page.selectOption("#Enemy", "mixed");
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.click("#auto");
    await page.waitForTimeout(900);
    console.log(
      width,
      await page.evaluate(async () => {
        let t = performance.now(),
          n = 0;
        while (performance.now() - t < 4000) {
          await new Promise(requestAnimationFrame);
          n++;
        }
        return {
          fps: (n * 1000) / (performance.now() - t),
          overflow: document.body.scrollWidth > innerWidth,
        };
      }),
    );
    await page.click("#auto");
    {
      const page = await browser.newPage({ viewport: { width, height } });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.clock.install();
      await page.goto("http://localhost:5279/feel/");
      await page.reload();
      await page.selectOption("#Enemy", "mixed");
      await page.clock.pauseAt(new Date(Date.now() + 1000));
      await page.evaluate(() => document.querySelector("#hit").click());
      await page.clock.runFor(265);
      await page.evaluate(() => {
        document.querySelector("#fps").textContent = "96 objects";
        document.body.insertAdjacentHTML(
          "beforeend",
          '<svg style="position:absolute;width:0;height:0"><filter id="deutan" color-interpolation-filters="sRGB"><feColorMatrix values=".367 .861 -.228 0 0 .28 .673 .047 0 0 -.012 .043 .969 0 0 0 0 0 1 0"/></filter></svg>',
        );
      });
      for (let [key, filter] of [
        ["color", "none"],
        ["gray", "grayscale(1)"],
        ["deutan", "url(#deutan)"],
      ]) {
        await page.evaluate(
          (f) => (document.querySelector("canvas").style.filter = f),
          filter,
        );
        await page.screenshot({ path: join(tmpdir(), width + key + ".png") });
      }
      if (width === 390) {
        for (let trade of ["Sweep", "Mirror", "Carrier"]) {
          await page.evaluate((t) => {
            let el = document.querySelector("#Trade");
            el.value = t;
            el.dispatchEvent(new Event("change"));
            document.querySelector("#auto").click();
          }, trade);
          await page.clock.runFor(30200);
          if ((await page.locator("#auto").textContent()) === "Stop")
            throw Error("Fight timer " + trade);
          console.log(trade, "30s finished");
        }
        await page.evaluate(() => document.querySelector("#quiz").click());
        for (let i = 0; i < 10; i++) {
          await page.clock.runFor(520);
          await page.evaluate(() =>
            document.querySelector("#answer button").click(),
          );
        }
        console.log(await page.locator("#result").textContent());
      }
      await page.close();
    }
    await page.reload();
    await page.selectOption("#Enemy", "mixed");
  }
  const data = await page.evaluate(async () => {
    const { mix } = await import("./sound.js"),
      { cfg } = await import("./config.js");
    let ctx = new OfflineAudioContext(1, 48000 * 16, 48000),
      b = mix(ctx, { ...cfg, music: 1, effects: 1 });
    b.update("boss");
    for (let i = 0; i < 320; i++) {
      let t = i / 20;
      if (i % 8 === 0) b.play("warning", 0, t);
      b.play(Object.keys(cfg.sounds)[i % Object.keys(cfg.sounds).length], 0, t);
      for (let j = 0; j < 96; j++)
        b.play(["china", "wood", "brass", "iron", "thud", "kill"][j % 6], 0, t);
    }
    let a = (await ctx.startRendering()).getChannelData(0),
      bytes = new Uint8Array(a.buffer),
      s = "";
    for (let j = 0; j < bytes.length; j += 8192)
      s += String.fromCharCode(...bytes.subarray(j, j + 8192));
    return btoa(s);
  });
  const file = join(tmpdir(), "fog-feel.f32");
  writeFileSync(file, Buffer.from(data, "base64"));
  console.log(
    spawnSync(
      "ffmpeg",
      [
        "-hide_banner",
        "-f",
        "f32le",
        "-ar",
        "48000",
        "-ac",
        "1",
        "-i",
        file,
        "-af",
        "ebur128=peak=true",
        "-f",
        "null",
        "-",
      ],
      { encoding: "utf8" },
    )
      .stderr.split("Summary:")
      .at(-1),
  );
  console.log({ errors });
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
