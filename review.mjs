import { chromium } from "playwright";
import { readdirSync, readFileSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome" });
for (const width of [390, 1440]) {
  const names = readdirSync("round10").filter((n) => n.startsWith(width + "-"));
  const w = width === 390 ? 220 : 440;
  const page = await b.newPage({
    viewport: { width: w * (width === 390 ? 4 : 2), height: 500 },
  });
  const images = names.map(
    (n) =>
      '<img width="' +
      w +
      '" src="data:image/png;base64,' +
      readFileSync("round10/" + n).toString("base64") +
      '">',
  );
  const n = width === 390 ? 8 : 6;
  for (let i = 0; i < names.length; i += n) {
    await page.setContent(
      '<body style="background:#333;margin:0;line-height:0">' +
        images.slice(i, i + n).join(""),
    );
    await page.screenshot({
      path: "round10/review" + width + "-" + i + ".png",
      fullPage: true,
    });
  }
  await page.close();
}
await b.close();
