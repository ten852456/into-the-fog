import { defineConfig, type Plugin } from "vite";
import { NAME, NAME_HTML } from "./name.ts";
import { en } from "./text/en.ts";
// What a phone needs to keep the game as an icon. Every address in it starts
// from where the file lies, so any sub-folder works.
const manifest = JSON.stringify(
  {
    name: NAME,
    short_name: NAME,
    description: en.tagline,
    lang: "en",
    start_url: "./",
    scope: "./",
    display: "fullscreen",
    display_override: ["fullscreen", "standalone"],
    background_color: "#0b111c",
    theme_color: "#0b111c",
    categories: ["games"],
    icons: [
      { src: "icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "icon-mask-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  },
  null,
  1,
);
// The page needs its name before any script runs, for tabs and shared links.
const page: Plugin = {
  name: "game-name",
  transformIndexHtml: (html) =>
    html.replaceAll("%NAME%", NAME_HTML).replaceAll("%TAGLINE%", en.tagline),
  configureServer: (server) =>
    void server.middlewares.use((req, res, next) => {
      if (
        !(req as { originalUrl?: string }).originalUrl?.endsWith(
          "/app.webmanifest",
        )
      )
        return next();
      res.setHeader("Content-Type", "application/manifest+json");
      res.end(manifest);
    }),
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "app.webmanifest",
      source: manifest,
    });
  },
};
export default defineConfig({ plugins: [page] });
