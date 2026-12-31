// node feel/build-compare.mjs   one file with everything in it: compare/index.html
// Put it on any web server to open it on a phone. It is no part of `vite build`.
import { build } from "vite";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
const out = await build({
  configFile: false,
  logLevel: "warn",
  build: {
    write: false,
    modulePreload: false,
    rollupOptions: { input: "feel/compare.js" },
  },
});
const source = readFileSync("feel/zzfx.js", "utf8"),
  licence = source.slice(
    source.indexOf("  ZzFX MIT License"),
    source.indexOf("SOFTWARE.\n", source.indexOf("AUTHORS OR")) + 9,
  );
const code = out.output.find((v) => v.type === "chunk").code,
  page = readFileSync("feel/compare.html", "utf8").replace(
    '<script type="module" src="./compare.js"></script>',
    () =>
      `<script type="module">${code.replaceAll("</script", "<\\/script")}</script>\n<!--\nUses the sample generator of ZzFX, https://github.com/KilledByAPixel/ZzFX\n\n${licence}\n-->`,
  );
mkdirSync("compare", { recursive: true });
writeFileSync("compare/index.html", page);
console.log("compare/index.html", Math.round(page.length / 1024) + " kB");
