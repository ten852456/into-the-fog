// Press and hold to see the numbers. One finger, a resting mouse or a key opens
// them, letting go closes them, and none of it ever picks anything.
import { buzz } from "./settings.ts";
type Tell = (el: HTMLElement) => string;
const WAIT = 300,
  // Ordinary taps wait this long after a choice opens, so a finger that was
  // still steering cannot choose.
  CALM = 350,
  HOLD = "[data-hold]";
let tell: Tell = () => "",
  since = 0,
  timer = 0,
  held: HTMLElement | undefined,
  // Only a press swallows the tap that ends it. A resting mouse may still click.
  pressed = false,
  start = { x: 0, y: 0 };
const ring = document.createElement("div"),
  peek = document.createElement("div");
ring.id = "ring";
ring.innerHTML =
  '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="28"/></svg>';
peek.id = "peek";
ring.hidden = peek.hidden = true;
export const opened = () => (since = performance.now());
export const early = () => performance.now() - since < CALM;
function close() {
  clearTimeout(timer);
  timer = 0;
  ring.hidden = peek.hidden = true;
  if (!held) return;
  held.classList.remove("open");
  held.querySelector(":scope > .facts")?.remove();
  held.dispatchEvent(new CustomEvent("shut", { bubbles: true }));
  held = undefined;
}
function open(el: HTMLElement) {
  const html = tell(el);
  ring.hidden = true;
  if (!html) return;
  held = el;
  el.classList.add("open");
  el.dispatchEvent(new CustomEvent("show", { bubbles: true }));
  if (el.classList.contains("pick")) {
    // A card opens where it stands.
    const box = document.createElement("div");
    box.className = "facts";
    box.innerHTML = html;
    el.append(box);
    return;
  }
  peek.innerHTML = html;
  peek.hidden = false;
  const a = el.getBoundingClientRect(),
    b = peek.getBoundingClientRect();
  peek.style.left =
    Math.max(
      8,
      Math.min(innerWidth - b.width - 8, a.left + a.width / 2 - b.width / 2),
    ) + "px";
  peek.style.top =
    (a.top - b.height - 12 > 8
      ? a.top - b.height - 12
      : Math.min(innerHeight - b.height - 8, a.bottom + 12)) + "px";
}
export function listen(fn: Tell) {
  tell = fn;
  document.body.append(ring, peek);
  const find = (e: Event) =>
    (e.target as HTMLElement).closest?.<HTMLElement>(HOLD) ?? undefined;
  addEventListener("pointerdown", (e) => {
    close();
    pressed = false;
    const el = find(e);
    if (!el) return;
    start = { x: e.clientX, y: e.clientY };
    ring.style.left = e.clientX + "px";
    ring.style.top = e.clientY + "px";
    ring.hidden = false;
    timer = window.setTimeout(() => {
      pressed = true;
      open(el);
      if (e.pointerType === "touch" && held) buzz(12);
    }, WAIT);
  });
  addEventListener("pointermove", (e) => {
    // Sliding off closes it, and the tap that follows does nothing.
    if (e.buttons || e.pointerType === "touch") {
      if (!timer) return;
      const off = Math.hypot(e.clientX - start.x, e.clientY - start.y) > 24;
      if (off || (held && find(e) !== held && e.pointerType === "mouse")) {
        pressed = true;
        close();
      }
      return;
    }
    const el = find(e);
    if (el === held) return;
    close();
    if (el) timer = window.setTimeout(() => open(el), WAIT);
  });
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, close);
  addEventListener("contextmenu", (e) => find(e) && e.preventDefault());
  addEventListener(
    "click",
    (e) => {
      const el = find(e),
        choice = (e.target as HTMLElement).closest?.(".pick,.way");
      if ((el && pressed && e.detail) || (choice && early())) {
        e.stopPropagation();
        e.preventDefault();
      }
      pressed = false;
    },
    true,
  );
  // The same on a keyboard: E, held down, on whatever has the focus.
  addEventListener("keydown", (e) => {
    // Enter held down presses one button once, never the next screen's too.
    if (e.repeat && e.key === "Enter") e.preventDefault();
    if (e.code !== "KeyE" || e.repeat) return;
    const el = document.activeElement?.closest<HTMLElement>(HOLD);
    if (el) open(el);
  });
  addEventListener("keyup", (e) => e.code === "KeyE" && close());
}
