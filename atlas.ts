import { trades } from "./trades.ts";
// Pixel sheets from public/. Paths stay relative so the game runs under any folder.
type Clip = { frames: number[]; ms: number; loop: boolean };
type Sheet = {
  image: HTMLImageElement | HTMLCanvasElement;
  // Address for CSS when the picture was recoloured after loading.
  url?: string;
  cell: number[];
  columns: number;
  anchor: number[];
  clips: Record<string, Clip>;
};
export const asset = (name: string) => import.meta.env.BASE_URL + name;
// Everything a run needs. Portraits come right after, memory cards on demand.
const names = [
  "sprites",
  "monsters",
  "effects",
  "icons",
  "engines",
  "cinders",
  "gear",
  "town",
];
export const cards = trades.map((t) => t.art);
export const sheets: Record<string, Sheet> = {};
// Kept in memory so the browser does not decode them again.
const held: HTMLImageElement[] = [];
async function picture(name: string) {
  const image = new Image();
  held.push(image);
  image.src = asset(name + ".png");
  await image.decode();
  return image;
}
export async function sheet(name: string) {
  const [meta, image] = await Promise.all([
    fetch(asset(name + ".json")).then((r) => {
      if (!r.ok) throw new Error(name + ".json " + r.status);
      return r.json();
    }),
    picture(name),
  ]);
  sheets[name] = { ...meta, image };
}
export const load = () => Promise.all(names.map(sheet));
// Fetched while the title is already on screen, so later screens never flicker.
export const extras = () =>
  Promise.all([
    sheet("memories"),
    ...cards.flatMap((name) => [
      picture(name),
      ...["calm", "hurt", "calm-face", "hurt-face"].map((mood) =>
        picture(`portrait-${name}-${mood}`),
      ),
    ]),
  ]);
// Frame of a clip after some seconds. One-shot clips hold their last frame.
export function frame(sheet: string, clip: string, seconds = 0) {
  const { frames, ms, loop } = sheets[sheet].clips[clip];
  const i = ms ? Math.max(0, Math.floor((seconds * 1000) / ms)) : 0;
  return frames[loop ? i % frames.length : Math.min(i, frames.length - 1)];
}
// Draws with the clip's anchor at x, y. Source pixels stay square.
export function sprite(
  g: CanvasRenderingContext2D,
  sheet: string,
  clip: string,
  x: number,
  y: number,
  seconds = 0,
  source?: CanvasImageSource,
) {
  const s = sheets[sheet],
    [w, h] = s.cell,
    i = frame(sheet, clip, seconds);
  g.drawImage(
    source ?? s.image,
    (i % s.columns) * w,
    Math.floor(i / s.columns) * h,
    w,
    h,
    Math.round(x) - s.anchor[0],
    Math.round(y) - s.anchor[1],
    w,
    h,
  );
}
// Copy of a sheet with every colour passed through a small function.
export function recolour(
  sheet: string,
  change: (r: number, g: number, b: number) => number[],
) {
  const { image } = sheets[sheet],
    c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  const g = c.getContext("2d")!;
  g.drawImage(image, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height),
    d = data.data;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3]) [d[i], d[i + 1], d[i + 2]] = change(d[i], d[i + 1], d[i + 2]);
  g.putImageData(data, 0, 0);
  return c;
}
