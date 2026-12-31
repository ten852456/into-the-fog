// The game as an icon on the phone's own screen: whether it already is one, and
// a picture of how. Never comes up by itself.
import { NAME_HTML } from "./name.ts";
import { asset } from "./atlas.ts";
import { bar, show } from "./kit.ts";
import { T } from "./words.ts";
type Invite = Event & { prompt: () => Promise<unknown> };
let invite: Invite | undefined;
// Some browsers would show their own bar. Ours waits in the settings instead.
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  invite = e as Invite;
});
addEventListener("appinstalled", () => (invite = undefined));
export const installed = () =>
  ["fullscreen", "standalone"].some(
    (v) => matchMedia(`(display-mode: ${v})`).matches,
  ) || (navigator as { standalone?: boolean }).standalone === true;
// Asks the browser not to clear the save when space runs low. Only in the
// installed game: a plain page could make some browsers ask the player.
if (installed()) navigator.storage?.persist?.().catch(() => {});
const line = (d: string, wide = 4) =>
  `<svg class="step" style="stroke-width:${wide}" viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg>`;
const share = line("M24 30V6M15 15l9-9 9 9M14 21h-4v21h28V21h-4"),
  dots = line("M24 10v.1M24 24v.1M24 38v.1", 8),
  plus = line("M8 8h32v32H8zM24 16v16M16 24h16"),
  next = line("M16 10l14 14-14 14");
export function installView(back: () => void) {
  const way = (first: string, name: string, fact: string) =>
    `<div class="way-in"><strong>${name}</strong><div class="steps">${first}${next}${plus}${next}<img src="${asset("icon-192.png")}" width="56" height="56" alt="${NAME_HTML}"></div><p>${fact}</p></div>`;
  show(
    "install",
    `<article>${bar(T.install.head, true, false)}<div class="ways-in">${way(share, T.install.phone, T.install.own)}${way(dots, T.install.droid, T.install.shared)}</div>${invite ? `<div class="go"><button class="main">${T.install.add}</button></div>` : ""}</article>`,
    [
      back,
      () => {
        void invite?.prompt();
        invite = undefined;
        back();
      },
    ],
  );
}
