// How much a player has to read. Runs inside the page, for the checks only.
export const read = () => {
  const code = document.documentElement.lang || "en",
    cut = new Intl.Segmenter(code, { granularity: "word" }),
    count = (t) =>
      [...cut.segment(t)].filter(
        (w) => w.isWordLike && /\p{L}{2,}/u.test(w.segment),
      ).length,
    seen = (e) => {
      if (e.closest("textarea,canvas,svg,.sr")) return false;
      const r = e.getBoundingClientRect(),
        s = getComputedStyle(e);
      if (
        !r.width ||
        !r.height ||
        s.visibility === "hidden" ||
        +s.opacity === 0
      )
        return false;
      let box = { t: 0, l: 0, b: innerHeight, r: innerWidth };
      for (let p = e; p; p = p.parentElement) {
        if (p.hidden || getComputedStyle(p).display === "none") return false;
        if (!/auto|scroll|hidden/.test(getComputedStyle(p).overflowY)) continue;
        const q = p.getBoundingClientRect();
        box = {
          t: Math.max(box.t, q.top),
          l: Math.max(box.l, q.left),
          b: Math.min(box.b, q.bottom),
          r: Math.min(box.r, q.right),
        };
      }
      return (
        r.top < box.b - 4 &&
        r.bottom > box.t + 4 &&
        r.left < box.r &&
        r.right > box.l
      );
    },
    texts = (root) => {
      const out = [],
        walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const n = walk.currentNode;
        if (n.textContent.trim() && seen(n.parentElement)) out.push(n);
      }
      return out;
    },
    words = (root) => texts(root).reduce((n, t) => n + count(t.textContent), 0),
    main = document.querySelector("main"),
    hud = document.querySelector("#hud"),
    play = main.classList.contains("play"),
    root = play ? hud : main,
    list = texts(root),
    // Icons that hold a letter are pictures here, so only real text is styled.
    styles = (k) => [
      ...new Set(
        list
          .filter((t) => /[\p{L}\p{N}]/u.test(t.textContent))
          .map((t) => getComputedStyle(t.parentElement)[k]),
      ),
    ];
  return {
    mode: main.className,
    words: words(root) + (play ? words(document.querySelector("#gauge")) : 0),
    // Danger may speak in a sentence, so it is counted apart.
    danger: play
      ? [...hud.querySelectorAll(".red")].reduce((n, e) => n + words(e), 0)
      : 0,
    // A row with a number is read like a card, not pressed like a button.
    cards: [...main.querySelectorAll(".card,.trait,.slot")].map((e) =>
      words(e),
    ),
    buttons: [...root.querySelectorAll("button:not(.card,.trait,.slot)")].map(
      (e) => [words(e), e.textContent.trim()],
    ),
    small: list.filter(
      (t) => parseFloat(getComputedStyle(t.parentElement).fontSize) < 16,
    ).length,
    sizes: styles("fontSize"),
    colours: styles("color"),
    mains: main.querySelectorAll("button.main").length,
    mute: [...root.querySelectorAll("button")].filter(
      (b) => !(b.textContent.trim() || b.getAttribute("aria-label")),
    ).length,
  };
};
