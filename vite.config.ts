import { defineConfig } from "vite";
import { NAME_HTML } from "./name.ts";
import { en } from "./text/en.ts";
// The page needs its name before any script runs, for tabs and shared links.
export default defineConfig({
  plugins: [
    {
      name: "game-name",
      transformIndexHtml: (html) =>
        html
          .replaceAll("%NAME%", NAME_HTML)
          .replaceAll("%TAGLINE%", en.tagline),
    },
  ],
});
