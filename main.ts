import {
  icon,
  skillArt,
  runeIcon,
  tool,
  bust,
  face,
  chart,
  pointers,
  demo,
  act,
  thing,
  memoryArt,
  figure,
  engineArt,
  cinderArt,
  skillIcon,
} from "./instrument.ts";
import {
  bar,
  chip,
  fresh as early,
  ic,
  info,
  named,
  nightChips,
  nightSign,
  pips,
  row,
  sign,
  signOf,
  sr,
  tap,
  tile,
  use,
} from "./kit.ts";
import * as gear from "./gear.ts";
import * as hub from "./hub.ts";
import {
  cardOf,
  fan,
  fanned,
  nameOfCard,
  released,
  rows,
  tarot,
} from "./deck.ts";
import { firstSkill, skillsOf, trades } from "./trades.ts";
import * as holding from "./hold.ts";
import { catalog, metWith, nameOfFind } from "./found.ts";
import * as feel from "./feel.ts";
import { nameOf, ranks, stage, tune, type Stage } from "./stages.ts";
import { build as paintTown } from "./town.ts";
import { prefs, apply, buzz, settings } from "./settings.ts";
import { installed, installView } from "./install.ts";
import { asset, cards as deck, extras, load } from "./atlas.ts";
import Phaser from "phaser";
import "./style.css";
import {
  ENGINE,
  isEngine,
  Run,
  boss as isBoss,
  reward,
  skill as blank,
  refusal,
  type Card,
  type Skill,
} from "./rules.ts";
import * as saves from "./save.ts";
import { put as store, refused } from "./store.ts";
import { NAME_HTML } from "./name.ts";
import { T, nameOf as wordFor, skillText, speak } from "./words.ts";
import { C } from "./config.ts";
import { bodies, field, scene, title, warm } from "./art.ts";
// Add ?minutes=3 to the address to feel a shorter run.
const wish = Number(new URLSearchParams(location.search).get("minutes"));
const free = wish >= 2 && wish <= 8 ? wish : 5;
tune(undefined, free);
const save = saves.load();
speak(save.lang);
// A stage cut short by closing the page still pays for the time survived.
const rescued = saves.recover(save, stage);
if (rescued) saves.keep(save);

const main = document.querySelector("main")!,
  hud = document.querySelector<HTMLElement>("#hud")!;
let r = new Run(),
  mode = "title",
  keys = new Set<string>(),
  drag: number[] | undefined;
const time = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
// Screens of a run. Everything found so far is stored if the page closes there.
const inRun =
  "play count choose turn level info pause words map settings versus ask bank".split(
    " ",
  );
const running = () => mode === "play" || mode === "count";
function show(m: string, html = "", actions: (() => void)[] = []) {
  gauge.hidden = m !== "play";
  hud.inert = false;
  mode = m;
  if (!inRun.includes(m)) feel.sound.update("menu");
  drag = undefined;
  hud.hidden = m !== "play";
  main.className = m;
  main.innerHTML = html;
  if (m !== "play")
    (
      main.querySelector<HTMLElement>("button.main:enabled") ??
      main.querySelector<HTMLElement>(
        ".card,button:not([data-back],[data-info]),input",
      ) ??
      main.querySelector<HTMLElement>("button")
    )?.focus({ preventScroll: true });
  main.querySelectorAll("button").forEach(
    (b, i) =>
      (b.onclick = () => {
        feel.sound.unlock();
        feel.sound.play("button");
        actions[i]();
      }),
  );
}
function offer() {
  const screens: Record<string, () => void> = {
    gear: found,
    branch,
    risk,
    stoke,
    bind,
    level,
  };
  screens[r.decision]?.();
}
// After a win nothing is offered until its screen has been answered.
const settled = () => !!paid?.win && !r.street;
// Back from a pause: the picture stands still for three beats. A finger or a key
// may already point the way, and the walker goes there on the last one.
const BEAT = 620;
let left = 0;
function ready() {
  // A choice comes first, and the scene after a win never waits.
  if (settled() || r.decision) return play();
  show("play");
  mode = "count";
  left = 3 * BEAT;
  status();
}
// After a card the street goes on at once, unless it was read for a while and
// something stands close by.
let asked = 0;
function walkOn() {
  const long = performance.now() - asked > C.ready.read * 1000,
    close =
      feel.danger(r) < C.ready.near ||
      r.mobs.some((m) => Math.hypot(m.x - r.p.x, m.y - r.p.y) < C.ready.foe);
  return long && close ? ready() : play();
}
function play() {
  if (r.decision && !settled()) {
    offer();
    return;
  }
  show("play");
  status();
}
// The piece, and the bag it went into. It waits behind every other sign.
function passing() {
  if (asideEnd && r.t > asideEnd) {
    aside.shift();
    asideEnd = 0;
  }
  if (!aside.length) return "";
  asideEnd ||= r.t + 2.4;
  return `<div class="plate stowed">${hub.itemIcon(aside[0])}${ic("arrow", 16)}${ic("bag", 24)}${sr(T.say.bagged(hub.itemName(aside[0])))}</div>`;
}
// Better than what is worn: compare at once, one tap to put it on.
function found() {
  const i = r.finds.shift()!;
  // A later piece may have beaten it already, or it was scrapped by a full bag.
  if (!saves.piece(save, i.id)) return play();
  if (gear.change(r.kit, i) <= 0) {
    if (gear.tempts(r.kit, i)) aside.push(i);
    else saves.see(save, i.id);
    return play();
  }
  asked = performance.now();
  hub.compareView(i, {
    inRun: true,
    back: walkOn,
    wear: () => {
      saves.wear(save, i.id);
      saves.keep(save);
      r.wear(saves.kit(save, r.path));
      walkOn();
    },
  });
}
// Everything picked up is written to storage at once.
let stowed = 0,
  // Better in something but weaker overall: these go to the bag without a stop,
  // one passing sign each.
  aside: gear.Item[] = [],
  asideEnd = 0,
  learned: number[] = [],
  bits = 0,
  strongest = 0;
function bank() {
  if (!r.stage) return;
  for (; stowed < r.found.length; stowed++) {
    const i = r.found[stowed];
    saves.stow(save, i);
    // A full bag may have turned it into scrap at once.
    if (!saves.piece(save, i.id) || !gear.tempts(r.kit, i)) continue;
    save.unseen.push(i.id);
    if (!r.finds.includes(i)) aside.push(i);
  }
  for (const c of r.memos.splice(0)) {
    const extra = saves.remember(save, c);
    if (extra) {
      bits += extra;
      r.say(T.say.again(extra), "scrap", "+" + extra);
    } else learned.push(c);
  }
  save.pity = [...r.pity];
  save.known = [...r.known];
  strongest = Math.max(strongest, gear.power(saves.kit(save, r.path)));
  // After a clear the stage is already paid, so nothing is left to rescue.
  save.live = paid
    ? null
    : { key: r.stage.key, coins: Math.round(r.purse), t: r.t };
  saves.keep(save);
}
// A stage's pay is stored the moment it is won or lost. One More Street only
// ever plays for a bonus on top.
type Paid = {
  win: boolean;
  got: saves.Reward;
  tasks: ReturnType<typeof saves.fulfil>;
  gift?: gear.Item;
  purse: number;
  // Health left at the win, in per cent.
  left: number;
  // Whole bonus after 0 to 3 streets, and what became of it.
  pots: { coins: number; scrap: number }[];
};
let paid: Paid | undefined,
  // Real time of the win, for the scene that follows a beaten boss.
  wonAt = 0;
function payStage(win: boolean) {
  const here = r.stage!;
  // What still lies in the street after a win is picked up when the scene ends.
  if (!win) r.lootStep(0, true);
  bank();
  const sum = {
      t: Math.min(r.t, C.duration),
      won: win,
      purse: r.purse,
      power: strongest,
      left: Math.max(0, (100 * r.hp) / r.full),
    },
    pots = [0, 1, 2, 3].map((n) => saves.pot(save, here, sum, n)),
    got = saves.settle(save, here, r.path, sum),
    tasks = win ? saves.fulfil(save, here, (t) => r.fulfilled(t)) : [];
  paid = { win, got, tasks, purse: r.purse, left: sum.left, pots };
  wonAt = performance.now();
  if (got.first) {
    paid.gift = gear.make(here.lv, here.luck, here.boss >= 0 ? 2 : 1);
    saves.stow(save, paid.gift);
  }
  r.reach = saves.reached(save);
  saves.keep(save);
}
const spell = (p: { coins: number; scrap: number }) =>
  `${T.coins(p.coins)}, ${T.scrap(p.scrap)}`;
// The stage or a street is over and the walker still stands. Two pictures: the
// lit door with what is held now, and the next street with what it could be.
function cross(again = false) {
  if (!r.stage) return end();
  if (!paid) payStage(true);
  if (!again) {
    r.lootStep(0, true);
    bank();
  }
  if (!r.canGoOn) return goHome();
  const w = T.more,
    n = r.street,
    now = paid!.pots[n],
    next = paid!.pots[n + 1],
    go = `${sr(w.risk(r.peril))}<span class="peril" aria-hidden="true">${ic("warn")}${Array.from({ length: 5 }, (_, i) => `<i class="${i < r.peril ? "on" : ""}"></i>`).join("")}</span>`;
  if (!again) feel.sound.play("success");
  show(
    "choose",
    `<article class="fork">${bar(w.head, false)}
<div class="ways">
<button class="way home"><canvas width="328" height="700"></canvas><strong>${w.home}</strong><span class="foot">${n ? chip(thing("coin"), "+" + now.coins, w.now(spell(now))) : ic("check", 32, "good") + sr(w.safe)}</span></button>
<button class="way walk"><canvas width="328" height="700"></canvas>${pips(n + 1, C.more.most, w.names[n])}<strong>${w.walk}</strong><span class="foot">${chip(thing("coin"), "+" + next.coins, w.next(spell(next)))}</span>${go}</button>
</div>
<div class="chips">${chip(sign("number.health"), `${Math.ceil(r.hp)}/${Math.round(r.full)}`, T.hud.health)}</div></article>`,
    [
      () =>
        info(
          w.head,
          row(ic("check", 32, "good"), w.home, `${w.safe}.<br>${w.grows}.`) +
            row(
              ic("warn", 32),
              w.names[n],
              `${w.lines[n]}.<br>${w.wait(C.more.seconds)}.`,
            ) +
            row(
              sign("number.health"),
              "",
              `${w.risk(r.peril)}.<br>${w.lose}.`,
            ) +
            row(
              thing("coin"),
              "",
              paid!.pots
                .slice(1)
                .map((p, i) => `${i + 1}. ${w.names[i]}: ${spell(p)}`)
                .join("<br>"),
            ),
          () => cross(true),
        ),
      goHome,
      () => {
        r.goOn();
        // Its name once, with how far along it is.
        r.say(`${w.names[n]}. ${w.lines[n]}`, "street" + n, `${n + 1}/3`);
        feel.sound.play("arrival");
        play();
      },
    ],
  );
  main
    .querySelectorAll("canvas")
    .forEach((c, i) => scene(c, i ? "walk" : "home", r.path, n));
  // A finger still steering must not choose.
  if (again) return;
  const box = main.querySelector<HTMLElement>("article")!;
  box.inert = true;
  setTimeout(() => (box.inert = false), 450);
}
let bonus: { coins: number; scrap: number } | undefined;
function goHome() {
  if (!r.street) return end();
  bonus = paid!.pots[r.street];
  save.coins += bonus.coins;
  save.scrap += bonus.scrap;
  saves.keep(save);
  arrive(bonus);
}
// The bonus is stored already. This is the moment to enjoy it.
function arrive(got: { coins: number; scrap: number }) {
  feel.sound.play("bank");
  show(
    "bank",
    `<article><h2>${T.more.banked}</h2><canvas width="328" height="440"></canvas><div class="huge chip">${thing("coin", 2)}<span id="count">+${got.coins}</span></div><div class="chips">${chip(thing("scrap"), "+" + got.scrap, T.scrap(""))}</div>${pips(r.street, C.more.most, T.more.names[r.street - 1])}<div class="go"><button class="main">${T.end.on}</button></div></article>`,
    [end],
  );
  scene(main.querySelector("canvas")!, "bank", r.path);
  if (prefs.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  // Counts up with the coins that land, each a little higher than the last.
  const start = performance.now(),
    out = main.querySelector<HTMLElement>("#count")!;
  let rung = 0;
  const count = () => {
    if (!out.isConnected) return;
    const u = Math.min(
      1,
      Math.max(0, (performance.now() - start - 700) / 1300),
    );
    out.textContent = "+" + Math.round(got.coins * u);
    if (u * 8 > rung) feel.sound.play("coin", rung++);
    if (u < 1) requestAnimationFrame(count);
  };
  count();
}
let going: Stage | undefined;
function start(path: number, skill: number) {
  tune(going, free);
  paintTown(going ? going.look : -1);
  tutorial = replay || !localStorage.guided;
  replay = false;
  store("guided", "1");
  step = 0;
  stamp = 0;
  mapAt = -1;
  skillKey = "";
  was = 0;
  gauge.classList.remove("full", "near");
  feel.sound.unlock();
  feel.reset();
  save.last = path;
  save.picked = true;
  save.begin[path] = skill;
  r = going
    ? new Run(path, skill, -1, going, saves.kit(save, path))
    : new Run(path, skill, saves.roll(save));
  r.veteran = save.veteran;
  r.pity = [...save.pity];
  stowed = bits = strongest = asideEnd = 0;
  aside = [];
  paid = bonus = undefined;
  r.reach = saves.reached(save);
  r.known = new Set(save.known);
  shown = undefined;
  learned = [];
  saves.keep(save);
  bank();
  bossHere = false;
  lastFlare = 0;
  lastReward = 0;
  play();
}
function credits(back: () => void) {
  info(T.credits.head, T.credits.body.map((v) => `<p>${v}</p>`).join(""), back);
}
function home() {
  const bagged = save.items.length > 0,
    memo = save.memories.length > 0,
    first = !save.picked && !save.veteran;
  show(
    "title",
    `<header><img class="logo" src="${asset("logo.png")}" width="128" height="128" alt=""><h1>${NAME_HTML}</h1><p>${T.tagline}</p></header>
<footer><div class="chips">${rescued && fresh ? chip(ic("check", 24, "good"), rescued.coins ? "+" + rescued.coins : "", T.home.rescued(rescued.coins)) : ""}${save.best ? chip(ic("crown"), save.best, T.home.best(save.best)) : ""}${save.coins ? chip(thing("coin"), save.coins, T.coins("")) : ""}</div>
<button class="main">${saves.reached(save) || save.veteran ? T.home.go : T.home.start}</button><div class="menu">${bagged ? tile(ic("bag", 32), T.home.gear, 'data-to="gear"') : ""}${memo ? tile(thing("memory"), T.home.memories, 'data-to="memories"') : ""}${tile(ic("star", 32), T.home.free, 'data-to="free"')}</div></footer>
<div class="top">${tap(ic("help"), T.home.teach, 'id="replay"')}${tap(sign("action.settings"), T.home.settings, 'id="options"')}<button id="lang">${T.other}</button></div>`,
    [
      first
        ? () => {
            // Straight into the first stage: one choice, then play.
            going = stage(0);
            trade();
          }
        : // The next stage lies open, so playing is four taps away.
          () => hub.map(Math.min(saves.reached(save), 1e4)),
      ...(bagged ? [() => hub.gearView(0, "", home)] : []),
      ...(memo ? [() => hub.memoryView(home)] : []),
      () => {
        going = undefined;
        trade();
      },
      () => {
        replay = true;
        going = stage(0);
        trade();
      },
      () => options(home, true),
      () => {
        talk(save.lang === "en" ? "th" : "en");
        home();
      },
    ],
  );
  fresh = false;
}
// The other language, everywhere at once and kept in the save.
function talk(code: "en" | "th") {
  saves.talk(save, code);
  dub();
}
let fresh = true;
use(show);
hub.open({
  save,
  show,
  tune: (k) => feel.sound.play(k),
  home,
  enter: (s) => {
    going = s;
    start(save.last, save.begin[save.last]);
  },
  choose: (s) => {
    going = s;
    trade();
  },
});
let replay = false;
const both = (n: { bad: string; good: string }) =>
  `${ic("down", 20, "bad")} ${n.bad}<br>${ic("up", 20, "good")} ${n.good}`;
// Before a new stage and before a night: who goes. Every card is alike and none
// is chosen beforehand. `lifted` only comes back from this screen's own details.
function trade(lifted = -1) {
  const tonight = going ? -1 : saves.roll(save),
    hand = crowd(),
    // Nobody has played yet, so nothing was played last.
    last = save.picked || save.veteran ? save.last : -1;
  let chosen = lifted;
  saves.keep(save);
  show(
    "trade",
    `<article>${bar(T.trade.head)}
${tonight < 0 ? "" : `<div class="chips night">${early("night." + tonight) ? `<span class="chip">${nightSign(tonight)}<span>${T.nights[tonight].name}</span></span>` : ""}${nightChips(tonight)}</div>`}
<div class="hand ${fanned(hand.length) ? "fan" : lifted < 0 ? "tall" : ""} ${rows(hand.length)}" style="--frame:url(${new URL(asset("frame.png"), document.baseURI)})">${hand
      .map((f) => {
        const { tint, reach } = trades[f.path];
        return `<button class="tarot card" data-path="${f.path}" aria-pressed="false" aria-label="${nameOfCard(f)}, ${f.name}" style="--c:${tint}">${tarot(f)}<strong>${f.name}</strong><span class="how">${sign(reach)}${sr(T.range[f.path])}${f.path === last ? `<span class="last">${T.trade.last}</span>` : ""}</span></button>`;
      })
      .join("")}</div>
<div class="stand"><canvas aria-hidden="true"></canvas><div class="about" role="status"></div></div>
<div class="go">${going ? "" : tap(ic("bag"), T.trade.shop)}<button class="main" disabled>${going ? T.trade.enter : T.trade.go}</button></div></article>`,
    [
      () =>
        going && (save.picked || save.veteran) ? hub.map(going.level) : home(),
      () => (chosen < 0 ? tradeList() : tradeInfo(chosen)),
      ...hand.map((_, i) => () => lift(i)),
      ...(going ? [] : [shop]),
      () => start(chosen, save.begin[chosen]),
    ],
  );
  const cards = [...main.querySelectorAll<HTMLElement>(".tarot")],
    canvas = main.querySelector("canvas")!,
    about = main.querySelector(".about")!,
    go = main.querySelector<HTMLButtonElement>(".go .main")!;
  // Twice the shown size keeps the pixel figures clean.
  const fit = () => {
    canvas.width = canvas.clientWidth * 2;
    canvas.height = canvas.clientHeight * 2;
  };
  // Turned over, the figure stands in a place of another size.
  const { width: wide, height: high } = canvas.getBoundingClientRect(),
    seen = [wide, high];
  new ResizeObserver(() => {
    const now = [canvas.clientWidth, canvas.clientHeight];
    if (chosen < 0 || (now[0] === seen[0] && now[1] === seen[1])) return;
    [seen[0], seen[1]] = now;
    fit();
    act(canvas, chosen, { ...blank(save.begin[chosen]), l: 1 });
  }).observe(canvas);
  if (fanned(hand.length)) fan(main.querySelector(".hand")!);
  function lift(i: number) {
    const { path } = hand[i],
      // Worn pieces that only another trade can use. A fact, not advice.
      others = saves
        .wornBy(save)
        .flatMap((v) => (v && v.own >= 0 ? [v.own] : []))
        .filter((own) => gear.owns[own].trade !== path);
    chosen = path;
    cards.forEach((c, k) => c.setAttribute("aria-pressed", String(k === i)));
    main
      .querySelector<HTMLElement>("article")!
      .style.setProperty("--c", trades[path].tint);
    main.querySelector(".stand")!.classList.add("lit");
    main.querySelector(".hand")!.classList.remove("tall");
    fit();
    about.innerHTML = `<p>${T.brief.trades[path]}</p>${others.length ? `<span class="chip others">${others.map((n) => thing("own" + n)).join("")}<span>${T.trade.others}</span></span>` : ""}`;
    go.disabled = false;
    if (fanned(hand.length)) {
      const c = cards[i],
        box = c.parentElement!;
      box.scrollTo({
        left: c.offsetLeft + (c.offsetWidth - box.clientWidth) / 2,
        behavior: still() ? "auto" : "smooth",
      });
    }
    act(canvas, path, { ...blank(save.begin[path]), l: 1 });
  }
  if (lifted >= 0) lift(hand.findIndex((f) => f.path === lifted));
  // Nothing is singled out before the player does it.
  else (document.activeElement as HTMLElement)?.blur();
  // The street is laid out while somebody chooses, not when they set out.
  setTimeout(() => {
    if (mode === "trade") paintTown(going ? going.look : -1);
  }, 280);
}
// In development ?deck=22 shows a full deck, made of the cards there are.
function crowd() {
  const deck = released(),
    n =
      import.meta.env.DEV &&
      Number(new URLSearchParams(location.search).get("deck"));
  return n
    ? Array.from({ length: Math.min(22, n) }, (_, arcana) => ({
        ...deck[arcana % deck.length],
        arcana,
      }))
    : deck;
}
// Who there is, before one is chosen.
function tradeList() {
  info(
    T.trade.head,
    released()
      .map(({ path }) =>
        row(
          sign(trades[path].reach),
          `${T.trades[path]}. ${T.range[path]}`,
          `${T.brief.trades[path]}.<br>${T.playstyle[path][1]}`,
        ),
      )
      .join(""),
    () => trade(),
  );
}
// The object, the record and the first skill, which is chosen here.
function tradeInfo(path: number, note = "") {
  const grown = gear.tradeLevel(save.trade[path]),
    first = save.begin[path],
    n = T.nights[going ? -1 : save.tonight],
    record = (key: string) => {
      const b = save.records[key];
      return b
        ? `${T.trade.won(b.wins, b.runs)}, ${time(b.time)}, ${T.trade.kills(b.kills)}`
        : T.trade.none;
    };
  info(
    T.trades[path],
    `<h3>${T.trade.firstSkill}</h3><div class="starts">${saves
      .starts(path)
      .map(
        (id) =>
          `<button aria-pressed="${id === first}">${skillArt(id, 48)}<span>${T.skills[id][0]}<br><small>${T.skills[id][1]}</small></span>${saves.owned(save, id) ? "" : chip(thing("coin"), C.startCost, T.coins(""))}</button>`,
      )
      .join("")}</div><div class="note" role="status">${note}</div>` +
      row(tool(path), T.relics[path].name, T.relics[path].line) +
      row(
        sign(trades[path].reach),
        T.playstyle[path][0],
        T.playstyle[path][1],
      ) +
      (n ? row(nightSign(save.tonight), n.name, both(n)) : "") +
      row(
        ic("up", 32),
        T.trade.level(grown.level, gear.G.trade.most),
        `${T.trade.gives(Math.round(grown.level * gear.G.trade.step * 100))}${grown.need ? "<br>" + T.trade.toNext(grown.need - grown.xp) : ""}`,
      ) +
      row(
        ic("crown", 32),
        `${T.home.free}: ${T.trade.record}`,
        record(String(path)) +
          T.branches[path]
            .map((_, i) => `<br>${T.trade.sides[i]}: ${record(path + "." + i)}`)
            .join(""),
      ),
    () => trade(path),
    saves.starts(path).map((id) => () => {
      if (saves.owned(save, id) || saves.buy(save, "starts", id)) {
        save.begin[path] = id;
        saves.keep(save);
        tradeInfo(path, T.trade.unlocked(T.skills[id][0]));
      } else tradeInfo(path, T.trade.short(C.startCost - save.coins));
    }),
  );
}
// Coins buy new nights here.
function shop() {
  const list = C.nights.flatMap((n, i) => (n.cost ? [i] : []));
  show(
    "shop",
    `<article>${bar(T.shop.head)}<div class="chips">${chip(thing("coin"), save.coins, T.shop.have(save.coins))}</div>${list
      .map((i) => {
        const n = T.nights[i],
          cost = C.nights[i].cost!,
          have = save.nights.includes(i);
        return `<button class="card" ${have || cost > save.coins ? "disabled" : ""}><span class="pic">${nightSign(i)}</span><span class="say"><strong>${n.name}</strong><span class="foot">${nightChips(i)}</span></span>${have ? ic("check", 32, "good") + sr(T.shop.owned) : chip(thing("coin"), cost, T.coins(""))}</button>`;
      })
      .join("")}</article>`,
    [
      () => trade(),
      () =>
        info(
          T.shop.head,
          `<p>${T.shop.line}</p>` +
            list
              .map((i) =>
                row(nightSign(i), T.nights[i].name, both(T.nights[i])),
              )
              .join(""),
          shop,
        ),
      ...list.map((i) => () => {
        saves.buy(save, "nights", i);
        saves.keep(save);
        shop();
      }),
    ],
  );
}
type Option = {
  // What kind of card it is, by shape and one word.
  kind:
    "bound" | "fresh" | "more" | "cinder" | "body" | "gift" | "path" | "pass";
  art: string;
  name: string;
  brief: string;
  // A plain change, for cards that have nothing to show moving.
  foot?: string;
  // Read out by screen readers, and in the details of the whole screen.
  full: string;
  act: () => void;
  // Shown after it instead of the street, and the card's own mark.
  then?: () => void;
  key?: string;
  // Shown while held: rows of label, now and after.
  facts?: Fact[];
  lines?: string[];
  // Loops on the card. With a rune: before and after.
  preview?: [Skill, number];
  // Half a card: 1 for the left half, 2 for the right.
  half?: number;
  // Said once above both halves.
  head?: string;
  // Places on the skill bar this card fills or raises.
  slots?: number[];
};
type Fact = [
  label: string,
  now: string | number | undefined,
  after: string | number,
];
const shapes = {
  fresh: "plus",
  more: "up",
  cinder: "flame",
  body: "heart",
  gift: "gift",
  path: "arrow",
  pass: "arrow",
  bound: "link",
};
// The bar as it will be: five places, the last one shut until its hour.
const places = () => Array.from({ length: C.slots }, (_, i) => r.skills[i]);
let offered: Option[] = [];
function choose(head: string, note: string, list: Option[], again = false) {
  if (!again) feel.sound.play("level");
  offered = list;
  const hint = !again && early("hold");
  show(
    "choose",
    `<article class="picks">${bar(head, false)}<div class="cards">${list
      .map(
        (o, i) =>
          `${o.half === 1 ? `<div class="halves"><div class="both">${o.head}<span class="badge">${ic(shapes[o.kind], 20)}${T.kinds[o.kind]}</span></div>` : ""}<button class="card pick ${o.kind} ${o.half ? "half" : ""}" data-hold="card:${i}" ${o.key ? `data-key="${o.key}"` : ""} aria-keyshortcuts="E" aria-description="${plain(o.full)}"><span class="pic">${o.art}</span><span class="say"><strong>${o.name}</strong>${o.half ? sr(o.brief) : `<span>${o.brief}</span>`}${o.foot ? `<span class="foot">${o.foot}</span>` : ""}</span>${o.half ? "" : `<span class="badge">${ic(shapes[o.kind], 20)}${T.kinds[o.kind]}</span>`}${
            o.slots
              ? `<span class="where" aria-hidden="true">${places()
                  .map(
                    (_, k) =>
                      `<i class="${o.slots!.includes(k) ? "on" : ""}"></i>`,
                  )
                  .join("")}</span>`
              : ""
          }${o.preview ? `<canvas class="demo" width="${o.half ? 320 : 640}" height="144"></canvas>` : ""}</button>${o.half === 2 ? "</div>" : ""}`,
      )
      .join("")}</div>
<div class="kit">${places()
      .map((v, k) =>
        v
          ? `<span class="place" data-place="${k}" data-hold="skill:${v.id}" tabindex="0" role="img" aria-label="${isEngine(v) ? skillText(v.id)[0] : T.levelN(T.skills[v.id][0], v.l)}">${skillIcon(v.id)}${isEngine(v) ? "" : pips(v.l, 3)}</span>`
          : `<span class="place none" data-place="${k}">${k >= r.limit ? ic("lock", 20) : ""}</span>`,
      )
      .join("")}</div>${hint ? `<p class="hint">${T.hold}</p>` : ""}</article>`,
    [
      () =>
        info(
          head,
          (note ? `<p>${note}</p>` : "") +
            list.map((o) => row(o.art, o.name, o.full)).join(""),
          () => choose(head, note, list, true),
        ),
      ...list.map((o) => () => {
        o.act();
        tutorial = false;
        updateGauge();
        (o.then ?? walkOn)();
      }),
    ],
  );
  // Nothing is singled out. The focus shows once a key is used.
  (document.activeElement as HTMLElement)?.blur();
  if (!again) {
    holding.opened();
    asked = performance.now();
  }
  main.querySelectorAll<HTMLElement>(".pick").forEach((el, i) => {
    const light = (on: boolean) =>
      list[i].slots?.forEach((k) =>
        main.querySelector(`[data-place="${k}"]`)?.classList.toggle("lit", on),
      );
    el.addEventListener("show", () => light(true));
    el.addEventListener("shut", () => light(false));
    el.addEventListener("focus", () => light(el.matches(":focus-visible")));
    el.addEventListener("blur", () => light(false));
  });
  const shown = list.filter((o) => o.preview);
  main
    .querySelectorAll<HTMLCanvasElement>(".demo")
    .forEach((canvas, i) =>
      demo(canvas, r.path, ...shown[i].preview!, !!shown[i].half),
    );
}
const plain = (html: string) =>
  html
    .replace(/<br>/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/"/g, "&quot;");
// A skill's numbers, and what they become.
function numbers(s: Skill, after?: Skill): Fact[] {
  const a = r.facts(s),
    b = after ? r.facts(after) : a,
    F = T.facts,
    many = (n: number) => (n ? String(n) : F.all),
    row = (
      label: string,
      k: keyof typeof a,
      say: (n: number) => string = String,
    ): Fact => [label, after ? say(a[k]) : undefined, say(b[k])];
  return [
    row(F.damage, "damage"),
    row(F.every, "every", (n) => T.seconds(n)),
    row(F.area, "area", (n) => n + " " + T.signs.metres),
    row(F.targets, "targets", many),
    row(F.second, "second", (n) => "~" + n),
  ];
}
const table = (rows: Fact[], lines: string[] = []) =>
  `<dl>${rows
    .map(
      ([label, now, after]) =>
        `<div class="${now !== undefined && now !== after ? "changed" : ""}"><dt>${label}</dt><dd>${now !== undefined && now !== after ? `${now} → <b>${after}</b>` : after}</dd></div>`,
    )
    .join("")}</dl>${lines.map((v) => `<p>${v}</p>`).join("")}`;
// What a held thing says, by its kind and number.
function told(el: HTMLElement): string {
  const [kind, key] = (el.dataset.hold ?? "").split(/:(.*)/s),
    n = Number(key);
  if (kind === "card") {
    const o = offered[n];
    return o ? table(o.facts ?? [], o.lines ?? [o.full]) : "";
  }
  if (kind === "skill" && n >= ENGINE) {
    const [name, does, fault] = T.engines[n - ENGINE];
    return `<strong>${name}</strong>${table([], [does, fault])}`;
  }
  if (kind === "skill") {
    const s = r.skills.find((v) => v.id === n) ?? {
        ...blank(n),
        l: 1,
      },
      [name, does, third] = T.skills[n];
    return `<strong>${T.levelN(name, s.l)}</strong>${table(numbers(s), [
      does,
      T.choose.top(third),
      ...metWith(n, r.known),
    ])}`;
  }
  if (kind === "rune")
    return `<strong>${T.runes[n]}</strong><p>${T.runeLines[n]}</p>`;
  if (kind === "item") {
    const i = saves.piece(save, n);
    return i ? hub.itemBody(i) : "";
  }
  if (kind === "text") return `<p>${key}</p>`;
  return "";
}
holding.listen(told);
const change = (
  picture: string,
  a: string | number,
  b: string | number,
  label: string,
) =>
  `<span class="chip">${picture}<span aria-hidden="true">${a} → ${b}</span>${sr(label)}</span>`;
function branch() {
  choose(
    T.choose.path,
    r.stage ? T.choose.half : T.choose.clock,
    // Either side may come first.
    [0, 1]
      .sort(() => Math.random() - 0.5)
      .map((i) => {
        const b = T.branches[r.path][i],
          n = C.branchArmor[r.path][i],
          pct = Math.abs(Math.round(100 - 100 / (1 + n))),
          armor = n > 0 ? T.choose.less(pct) : T.choose.more(pct);
        return {
          kind: "path" as const,
          key: "side" + i,
          art: tarot(cardOf(r.path), i, false),
          name: T.trade.sides[i],
          brief: T.brief.paths[r.path][i],
          foot: pct
            ? chip(
                sign("number.defence") +
                  ic(n > 0 ? "up" : "down", 20, n > 0 ? "good" : "bad"),
                pct + "%",
                armor,
              )
            : "",
          full: `${b.line}. ${b.gain}.${pct ? " " + armor + "." : ""}`,
          act: () => void r.choosePath(i),
          then: turn,
        };
      }),
  );
}
// The card turns once, then the street goes on by itself. A tap skips it.
function turn() {
  const now = () => mode === "turn" && walkOn();
  show(
    "turn",
    `<button class="turning" style="--c:${trades[r.path].tint}">${tarot(cardOf(r.path), r.branch)}<strong>${T.trade.sides[r.branch]}</strong><span>${T.trades[r.path]}</span></button>`,
    [now],
  );
  feel.sound.play("arrival");
  setTimeout(now, still() ? 900 : 1500);
}
const still = () =>
  !!prefs.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches;
function risk() {
  const x = C.risk;
  choose(T.risk, T.choose.onlyOnce, [
    {
      kind: "gift",
      art: icon(17, 72),
      name: T.choose.accept,
      brief: T.choose.bargain,
      foot:
        chip(ic("heart", 24, "bad"), "−" + x.pain, "") +
        chip(sign("danger.boss"), "", "") +
        chip(thing("coin"), "+" + x.coins, ""),
      full: `${T.choose.pain(x.pain)}. ${T.choose.gain(x.coins)}.`,
      act: () => r.answer(true),
    },
    {
      kind: "pass",
      art: ic("boot", 64),
      name: T.choose.refuse,
      brief: T.choose.nothing,
      full: T.choose.nothing,
      act: () => r.answer(false),
    },
  ]);
}
// Embers for the object: three coals, each with a gain that stays and a flaw that
// burns away. Both are on the card, and none is said to be better.
function stoke() {
  const need = C.stoke.burn[r.path];
  choose(
    T.choose.stoke,
    T.burns[r.path](need) + ".",
    r.cinderCards.map((k) => {
      const w = T.cinders[k],
        [more, less] = cinderSays(k);
      return {
        kind: "cinder" as const,
        key: "c" + k,
        art: cinderArt(k, 3),
        name: w.name,
        brief: w.boon,
        foot: `<span class="flaw">${ic("down", 20, "bad")}${w.flaw}</span><span class="chip burns" aria-hidden="true">${tool(r.path)}<span>×${need}</span></span>`,
        full: `${more}. ${less}. ${T.burns[r.path](need)}.`,
        lines: [more, less, T.burns[r.path](need)],
        act: () => void r.stoke(k),
      };
    }),
  );
}
// A cinder's gain and flaw in numbers, from the rules.
function cinderSays(k: number): [string, string] {
  const [up, down] = Object.values(C.cinders[k]) as number[],
    w = T.cinders[k],
    pct = (n: number) => Math.round(n * 100);
  return [
    w.more(
      "tough" in C.cinders[k]
        ? pct(1 - 1 / (1 + up))
        : "warm" in C.cinders[k]
          ? Math.round(1 / up)
          : pct(up),
    ),
    w.less(pct(down)),
  ];
}
// Two finished skills can become one engine. Keeping both is an answer too, and
// neither is said to be better. An engine has no name until it was made once.
function bind() {
  const parts = r.bindable.flatMap((k) => C.engines[k].parts),
    slots = r.skills.flatMap((s, i) => (parts.includes(s.id) ? [i] : []));
  choose(
    T.choose.bind,
    T.choose.bindTip,
    [
      ...r.bindable.map((k): Option => {
        const [name, does, fault] = T.engines[k],
          [brief, flaw] = T.brief.engines[k],
          [a, b] = C.engines[k].parts,
          from = `${T.skills[a][0]} + ${T.skills[b][0]}`;
        return {
          kind: "bound",
          key: "e" + k,
          art: engineArt(k, 1.5),
          name: r.known.has("e" + k) ? name : T.choose.unnamed,
          brief,
          foot: `<span class="flaw">${ic("down", 20, "bad")}${flaw}</span>`,
          full: `${from}. ${does}. ${fault}.`,
          lines: [from, does, fault],
          slots: r.skills.flatMap((s, i) =>
            C.engines[k].parts.includes(s.id) ? [i] : [],
          ),
          act: () => void r.bind(k),
        };
      }),
      {
        kind: "pass" as const,
        key: "apart",
        art: `<span class="pair">${[...new Set(parts)]
          .slice(0, 2)
          .map((id) => skillArt(id, 48))
          .join("")}</span>`,
        name: T.choose.apart,
        brief: T.choose.nothing,
        full: T.choose.nothing,
        slots,
        act: () => r.leave(),
      },
    ].sort(() => Math.random() - 0.5),
  );
}
function level() {
  choose(
    r.queued > 1 ? T.choose.many(r.queued) : T.choose.card,
    r.waiting
      ? T.choose.late(time(C.bind))
      : tutorial
        ? T.choose.first
        : T.choose.heal(
            Math.round(C.heal * r.night("heal") * (r.stage ? C.swarm.heal : 1)),
          ),
    // In any order: no place on the screen means anything.
    r
      .cards()
      .map((c) => ({ c, k: Math.random() }))
      .sort((a, b) => a.k - b.k)
      // Both runes of a last level, in any order, each a card of its own.
      .flatMap(({ c }): (Card & { half?: number })[] =>
        C.twoRunes && c.kind === "up" && r.crowns(c.id)
          ? [...C.fits[c.id]]
              .sort(() => Math.random() - 0.5)
              .map((rune, i) => ({ ...c, rune, half: i + 1 }))
          : [c],
      )
      .map((c) => ({
        ...cardFace(c),
        half: c.half,
        act: () => void r.take(c),
      })),
  );
}
function cardFace(c: Card): Omit<Option, "act"> {
  if (c.kind === "new" || c.kind === "up") {
    const [name, desc, third] = T.skills[c.id],
      s = r.skills.find((s) => s.id === c.id);
    if (!s) {
      // The slot an engine freed is filled in one go.
      const made = {
        ...blank(c.id),
        l: r.engine ? C.maxLevel : C.freshLevel,
      };
      return {
        kind: "fresh",
        art: skillArt(c.id, 72),
        name,
        brief: T.brief.skills[c.id],
        full: `${T.choose.newSkill}. ${desc}. ${T.choose.top(third)}.`,
        facts: numbers(made),
        lines: [desc, T.choose.top(third)],
        slots: [r.skills.length],
        preview: [made, -1],
      };
    }
    const also = r.partner(c.id),
      crowned = r.crowns(c.id),
      rune = crowned ? (c.rune ?? r.runeOf(c.id)) : -1,
      after = { ...s, l: s.l + 1, r: crowned ? [rune] : s.r };
    return {
      kind: "more",
      art: c.rune === undefined ? skillArt(c.id, 72) : runeIcon(c.rune, 48),
      head: `${skillArt(c.id, 24)}<strong>${name}</strong>`,
      name: c.rune === undefined ? name : T.runes[c.rune],
      brief:
        c.rune !== undefined
          ? T.brief.runes[c.rune]
          : after.l === 3
            ? third[0].toUpperCase() + third.slice(1)
            : T.brief.skills[c.id],
      foot:
        crowned && c.rune === undefined
          ? `<span class="chip">${runeIcon(rune)}${sr(T.runes[rune])}</span>`
          : "",
      full: `${T.choose.upgrade}. ${T.levelN(name, after.l)}. ${desc}. ${T.choose.top(third)}.${crowned ? ` ${T.runes[rune]}: ${T.fits[c.id][rune]}.` : ""}${also ? " " + T.choose.alsoLevel(T.skills[also.id][0], also.l + 1) + "." : ""}`,
      facts: numbers(s, after),
      lines: [
        T.choose.top(third),
        ...(crowned ? [`${T.runes[rune]}: ${T.fits[c.id][rune]}`] : []),
        ...(also ? [T.choose.alsoLevel(T.skills[also.id][0], also.l + 1)] : []),
      ],
      slots: [r.skills.indexOf(s), ...(also ? [r.skills.indexOf(also)] : [])],
      // The top level brings a rune: what it changes runs beside the old way.
      preview: [{ ...after, r: [] }, rune],
    };
  }
  if (c.kind === "stat") {
    const i = c.id,
      factor = [C.powerStep, C.speedStep, C.armorStep][i],
      pct = (n: number) =>
        Math.round(100 * (i === 2 ? 1 - 1 / (1 + n * factor) : n * factor)) +
        "%",
      n = r.stats[i],
      picture = sign(
        ["number.damage", "number.speed", "number.defence"][i],
        64,
      );
    return {
      kind: "body",
      facts: [[T.stats[i], pct(n), pct(C.statCap)]],
      lines: [T.statLines[i]],
      art: picture,
      name: T.stats[i],
      brief: T.brief.stats[i],
      foot: change("", pct(n), pct(C.statCap), T.choose.stat),
      full: `${T.statLines[i]}. ${T.choose.statGain(pct(n), pct(C.statCap))}.`,
    };
  }
  if (c.kind === "heal") {
    const n = C.spare.heal * r.night("heal");
    return {
      kind: "gift",
      art: ic("heart", 64),
      name: T.choose.tonic,
      brief: T.choose.now,
      foot: chip(ic("heart", 24, "good"), "+" + n, ""),
      full: T.choose.tonicLine(n),
    };
  }
  const n = C.spare.coins * r.night("coins");
  return {
    kind: "gift",
    art: thing("coin", 3),
    name: T.choose.pouch,
    brief: T.choose.later,
    foot: chip(thing("coin"), "+" + n, ""),
    full: T.choose.pouchLine(n),
  };
}
// Current state of the main trade's object: a sign or number for the HUD, how
// full it is, whether it is lit, and the words behind it.
function relicState(): [string, number, boolean, string] {
  if (r.path === 0)
    return r.fullAt
      ? [ic("bolt", 20), 1, true, T.relicFull]
      : [
          Math.floor(r.charge) + "/" + r.furnaceNeed,
          r.charge / r.furnaceNeed,
          false,
          Math.floor(r.charge) + "/" + r.furnaceNeed,
        ];
  if (r.path === 7) {
    if (r.coffin) {
      const left = Math.ceil(r.coffin.until - r.t);
      return [ic("down", 20), 1, true, T.seconds(Math.max(0, left))];
    }
    const n = `${Math.floor(r.charge)}/${r.coffinCap}`;
    return [n, Math.min(1, r.charge / r.coffinCap), false, n];
  }
  if (r.path === 6) {
    const up = r.mobs.filter((m) => m.hung).length,
      u = Math.min(1, r.charge / r.liftEvery);
    return [
      up ? "↑" + up : String(Math.max(0, Math.ceil(r.liftEvery - r.charge))),
      u,
      up > 0,
      T.seconds(Math.max(0, Math.ceil(r.liftEvery - r.charge))),
    ];
  }
  if (r.path === 5) {
    const n = `${r.posts.length}/${r.postMost}`;
    return [n, r.charge / C.poles.step, r.lines.length > 0, n];
  }
  if (r.path === 4) {
    const u = Math.min(1, r.charge / r.watchEvery),
      left = Math.max(0, Math.ceil(r.watchEvery - r.charge));
    return [String(left), u, u > 0.86, T.seconds(left)];
  }
  if (r.path === 3) {
    const n = Math.floor((100 * r.charge) / r.bellNeed);
    return r.tolls.length
      ? [ic("bell", 20), 1, true, T.relicFull]
      : [n + "%", n / 100, false, n + "%"];
  }
  if (r.path === 1) {
    if (r.echo?.strong) return [ic("bolt", 20), 1, true, T.relicStrong];
    if (r.t >= r.readyAt) return [ic("shield", 20), 1, true, T.relicReady];
    const left = r.readyAt - r.t;
    return [
      String(Math.ceil(left)),
      1 - left / r.blockEvery,
      false,
      T.seconds(Math.ceil(left)),
    ];
  }
  return [
    r.rank >= r.rankCap ? ic("star", 20) : "×" + r.rank,
    r.rank / r.rankCap,
    !!r.marked,
    r.rank >= r.rankCap ? T.relicMost : T.relicRank(r.rank),
  ];
}
// The card as it lies now, small.
const sideArt = () =>
  `<span class="mini-card">${tarot(cardOf(r.path), r.branch, false)}</span>`;
function relicView(back: () => void = ready) {
  const m = C.mirror,
    s = C.stamp,
    { name, line, woke } = T.relics[r.path],
    b = T.branches[r.path][r.branch],
    how = [
      T.relicHow[0](r.furnaceNeed, 0, 0, 0, 0),
      T.relicHow[1](
        m.lag,
        m.swing,
        Math.round(m.level * 100),
        Math.round(r.blockEvery * 10) / 10,
        m.block,
      ),
      T.relicHow[2](s.every, Math.round(s.grow * 100), r.rankCap, 0, 0),
      T.relicHow[3](
        C.bell.crowd,
        Math.round(100 * (r.is(3, 1) ? C.branch.back.echo : C.bell.echo)),
        0,
        0,
        0,
      ),
      T.relicHow[4](
        Math.round(r.watchEvery * 10) / 10,
        Math.round(100 * (r.is(4, 1) ? C.branch.deep.slow : C.watch.slow)),
        Math.round(100 * (r.is(4, 1) ? C.branch.deep.keep : C.watch.keep)),
        0,
        0,
      ),
      T.relicHow[5](
        r.postMost,
        Math.round(100 * (r.is(5, 0) ? C.branch.closed.hold : C.poles.hold)),
        r.postLast,
        0,
        0,
      ),
      T.relicHow[6](
        Math.round(r.liftEvery * 10) / 10,
        r.liftMost,
        r.hangTime,
        0,
        0,
      ),
      T.relicHow[7](
        r.coffinCap,
        Math.round(100 * r.coffinTake),
        r.coffinStay,
        0,
        0,
      ),
    ][r.path];
  info(
    name,
    row(tool(r.path, 2), relicState()[3], line) +
      row(ic("info", 32), "", `${how}<br>${T.relicAlone}`) +
      (r.woken || r.can("wake")
        ? row(
            ic("star", 32),
            "",
            (r.woken ? T.wokeNow : T.wakesAt(time(C.wake))) + woke,
          )
        : "") +
      (b ? row(sideArt(), T.trade.sides[r.branch], b.line) : "") +
      r.cinders
        .map((c) => {
          const [more, less] = cinderSays(c.k);
          return row(
            cinderArt(c.k, 2),
            T.cinders[c.k].name,
            `${more}<br>${c.left ? `${less}. ${T.burns[r.path](c.need)}, ${T.flawLeft(c.left)}` : T.flawGone}`,
          );
        })
        .join(""),
    back,
  );
}
function skillView(s: Skill, back: () => void = ready) {
  if (isEngine(s)) {
    const k = s.id - ENGINE,
      [name, does, fault] = T.engines[k];
    return info(
      name,
      row(engineArt(k), name, does) +
        row(ic("down", 32, "bad"), "", fault) +
        C.engines[k].parts
          .map((id) => row(skillArt(id), T.skills[id][0], T.skills[id][1]))
          .join(""),
      back,
    );
  }
  const [name, action, third] = T.skills[s.id];
  info(
    name,
    row(
      skillArt(s.id, 48),
      T.levelN(name, s.l),
      `${action}. ${T.pause.every(r.interval(s).toFixed(1))}<br>${T.choose.top(third)}`,
    ) +
      row(sign("number.damage"), "", T.pause.attack(r.facts(s).damage)) +
      metWith(s.id, r.known)
        .map((v) => row(ic("spark", 32), "", v))
        .join(""),
    back,
  );
}
function pause() {
  if (mode === "pause") return ready();
  if (!running()) return;
  const b = T.branches[r.path][r.branch],
    n = T.nights[r.tonight];
  show(
    "pause",
    `<article>${bar(T.pause.head(time(r.t)), false)}
<div class="face"><span class="held">${tarot(cardOf(r.path), r.branch)}</span><div class="say"><strong>${T.trades[r.path]}</strong>${b ? `<span>${T.trade.sides[r.branch]}</span>` : ""}</div></div>
<div class="skills"><button aria-label="${T.relics[r.path].name}">${tool(r.path, 2)}${ic(r.woken ? "star" : "info", 20)}</button>${r.skills
      .map(
        (s) =>
          `<button data-hold="skill:${s.id}" aria-label="${isEngine(s) ? skillText(s.id)[0] : T.levelN(T.skills[s.id][0], s.l)}">${skillIcon(s.id)}<span class="foot">${isEngine(s) ? ic("link", 20) : pips(s.l, 3)}${s.r.map((i) => runeIcon(i)).join("")}</span></button>`,
      )
      .join("")}</div>
<div class="menu">${tile(ic("book", 32), T.pause.words)}${tile(sign("action.map"), T.hud.map)}${tile(sign("action.settings"), T.pause.settings)}${tile(ic("exit", 32), T.pause.leave)}</div>
<div class="go"><button class="main">${T.resume}</button></div></article>`,
    [
      () =>
        info(
          r.stage ? nameOf(r.stage) : T.home.free,
          (r.stage
            ? [
                ...r.stage.rules.map((v) => T.districts[v].law),
                ...T.ranks.slice(1, r.stage.rank),
              ]
                .map((v) => row(ic("warn", 32), "", v))
                .join("") || row(ic("check", 32), "", T.map.noRule)
            : n
              ? row(nightSign(r.tonight), n.name, both(n))
              : "") +
            (b
              ? row(sideArt(), T.trade.sides[r.branch], b.line)
              : !r.stage || r.can("branch")
                ? row(
                    ic("arrow", 32),
                    "",
                    r.stage ? T.pause.pathHalf : T.pause.pathAfterClock,
                  )
                : "") +
            T.stats
              .map((v, i) =>
                row(
                  sign(["number.damage", "number.speed", "number.defence"][i]),
                  v,
                  r.stats[i] ? T.pause.full : T.pause.empty,
                ),
              )
              .join(""),
          pauseBack,
        ),
      () => relicView(pauseBack),
      ...r.skills.map((s) => () => skillView(s, pauseBack)),
      glossary,
      () => mapView(pauseBack),
      () => options(pauseBack),
      leave,
      ready,
    ],
  );
}
function leave() {
  show(
    "ask",
    `<article>${bar(T.pause.leaveHead, true, false)}<div class="anvil">${ic("exit", 96)}</div><p>${r.street ? T.more.leave : T.pause.leaveLine}</p><div class="go"><button class="main">${T.pause.leave}</button></div></article>`,
    [
      pauseBack,
      () => {
        // Leaving the scene after a win is still a win.
        if (paid && !r.street) return cross();
        r.cause = "left";
        r.attack = "";
        end();
      },
    ],
  );
}
// Every state, meeting and rune as a picture with its name. Tap one to read it.
function glossary() {
  const items = catalog(),
    known = new Set(save.known),
    had = items.filter((v) => known.has(v.key));
  const story = (
      r.stage
        ? [
            r.can("wake") ? [C.wake, T.words.wake] : [],
            [C.mini, r.can("branch") ? T.words.slotPath : T.words.slot],
            r.can("bind") ? [C.bind, T.words.bind] : [],
            r.stage.boss >= 0
              ? [C.final, T.enemies[r.stage.boss]]
              : [C.duration, T.words.through],
          ]
        : [
            [C.wake, T.words.wake],
            [C.mini, T.words.clock],
            [C.bind, T.words.bind],
            [C.final, T.words.cabinet],
          ]
    ) as [number, string][],
    dangers = [
      T.words.list[0],
      T.words.giant[!r.stage ? "rune" : r.can("rune") ? "both" : "gear"],
      ...T.words.list.slice(1),
    ];
  show(
    "words",
    `<article>${bar(`${T.words.head} ${had.length}/${items.length}`)}<div class="scroll skills">${items
      .map((v) =>
        known.has(v.key)
          ? `<button data-hold="text:${v.line.replace(/<[^>]*>/g, " ")}">${v.art}<span>${v.name}</span></button>`
          : `<span class="dark" role="img" aria-label="${T.words.unmet}">${v.art}</span>`,
      )
      .join("")}</div></article>`,
    [
      pauseBack,
      () =>
        info(
          T.words.head,
          `<h3>${T.words.night}</h3>` +
            story
              .filter((v) => v.length)
              .map(([at, line]) => row(ic("clock", 32), time(at), line))
              .join("") +
            `<h3>${T.words.danger}</h3>` +
            dangers
              .map((line, i) =>
                row(
                  [
                    ic("spark", 32),
                    ic("giant", 32),
                    sign("danger.dash"),
                    sign("danger.circle"),
                    ic("near", 32),
                    ic("info", 32),
                  ][i],
                  "",
                  line,
                ),
              )
              .join(""),
          glossary,
        ),
      ...had.map((v) => () => info(v.name, row(v.art, "", v.line), glossary)),
    ],
  );
}
function pauseBack() {
  mode = "play";
  pause();
}
// The save tools are only offered from home. They would pull a run apart.
function options(back: () => void, atHome = false) {
  const again = () => options(back, atHome);
  show(
    "settings",
    `<article>${bar(T.settings.head, true, false)}<div class="scroll"><div class="pref langs"><span>${T.settings.language}</span><button aria-pressed="${save.lang === "en"}">${T.languages[0]}</button><button aria-pressed="${save.lang === "th"}">${T.languages[1]}</button></div><div class="pref langs pace"><span>${T.settings.pace}</span>${T.settings.paces.map((v, i) => `<button aria-pressed="${prefs.pace === i}">${v}</button>`).join("")}</div>${settings()}</div>${atHome ? `<div class="menu">${tile(ic("save", 32), T.home.save, 'id="saves"')}${tile(ic("info", 32), T.home.credits, 'id="credits"')}${installed() ? "" : tile(ic("house", 32), T.install.head, 'id="install"')}</div>` : ""}</article>`,
    [
      back,
      ...(["en", "th"] as const).map((code) => () => {
        talk(code);
        again();
      }),
      ...[0, 1].map((i) => () => {
        prefs.pace = i;
        apply();
        pace();
        again();
      }),
      ...(atHome
        ? [
            () => hub.saveView(again),
            () => credits(again),
            () => installView(again),
          ]
        : []),
    ],
  );
  main.querySelectorAll("input").forEach(
    (el) =>
      (el.oninput = () => {
        prefs[el.dataset.key!] =
          el.type === "checkbox" ? el.checked : Number(el.value);
        if (el.nextElementSibling)
          el.nextElementSibling.textContent = el.value + "%";
        apply();
        feel.tune();
      }),
  );
}
function mapView(back: () => void = ready) {
  const e = C.map.stops[r.event],
    key = (picture: string, word: string) =>
      `<span class="chip">${picture}<span>${word}</span></span>`,
    bit = (path: string, fill: string) =>
      `<svg class="ic" width="24" height="24" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${path}" fill="${fill}" stroke="#10171b"/></svg>`;
  show(
    "map",
    `<article>${bar(T.chart.head)}<div class="chart">${chart(r, C.map.large)}</div>
<div class="chips">${key(bit("M0 -7L6 5L0 3L-6 5Z", "#89fff1"), T.chart.you)}${key(bit("M-7 -5L-3 0L0 -6L3 0L7 -5L6 5H-6Z", "#ff6876"), T.chart.boss)}${key(bit("M-7 -7H7V7H-7Z", "#e99163"), T.chart.crowd)}${key(r.stage ? bit("M-5 -5H5V5H-5Z", "#8fe0b4") : bit("M0 -9L9 0L0 9L-9 0Z", "#ffcf54"), r.stage ? T.chart.drop : T.chart.gift)}</div>
<div class="go"><button class="main">${T.resume}</button></div></article>`,
    [
      back,
      () =>
        info(
          T.chart.head,
          r.stage
            ? r.stage.rules
                .map((v) =>
                  row(
                    sign(["law.lamp", "law.steam", "law.tram"][v]),
                    "",
                    T.districts[v].law,
                  ),
                )
                .join("") || `<p>${T.chart.noRule}</p>`
            : C.map.stops
                .map((_, i) =>
                  row(
                    ic("gift", 32),
                    `${i + 1} ${T.stops[i]}`,
                    reward(i) +
                      (i === r.event
                        ? ". " +
                          T.hud.ends(Math.ceil(e.start + C.map.duration - r.t))
                        : ""),
                  ),
                )
                .join("") +
                row(
                  ic("spark", 32),
                  T.risk,
                  `${T.chart.risk}, ${r.settled ? T.chart.used : r.risky ? T.chart.open : T.chart.opens(time(C.risk.start))}`,
                ) +
                `<p>${T.chart.optional}. ${T.chart.stay(C.map.hold)}</p>`,
          () => mapView(back),
        ),
      ready,
    ],
  );
}
// Who or what struck last.
const whoHit = () =>
  r.source < 0 ? T.street[-r.source - 1] : T.enemies[r.source];
const foe = () =>
  r.source < 0
    ? sign(
        ["danger.scald", "danger.grate", "law.tram", "law.below"][
          -r.source - 1
        ],
      )
    : figure(bodies[r.source]);
function end() {
  r.lootStep(0, true);
  if (r.stage && !paid) payStage(r.won && !r.cause);
  const win = paid ? paid.win : r.won && !r.cause,
    // Cleared first, then fell on an extra street.
    fell = win && !!r.cause,
    { stage: here } = r,
    rows = [...r.skills, ...r.scrapped].map(
      (s) => [skillText(s.id)[0], s.damage] as [string, number],
    );
  rows.push([T.relics[r.path].name, r.relicDamage]);
  if (r.reactDamage) rows.push([T.reaction, r.reactDamage]);
  rows.push(
    ...Object.entries(r.extra).map(([k, n]): [string, number] => [
      wordFor(k),
      n,
    ]),
  );
  rows.sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((n, v) => n + v[1], 0) || 1,
    left = r.mobs.find((m) => isBoss(m.id));
  const why =
    win && !fell
      ? here
        ? here.boss >= 0
          ? T.end.beat(T.enemies[here.boss])
          : T.end.lasted
        : T.end.morning
      : (r.cause === "left"
          ? T.end.left
          : r.cause === "fog"
            ? T.end.fog
            : T.end.by(whoHit(), r.attack ? T.attacks[r.attack] : "")) +
        (left
          ? "<br>" +
            T.end.bossLeft(
              T.enemies[left.id],
              Math.max(1, Math.round((100 * left.hp) / (left.most ?? left.hp))),
            )
          : "");
  // Rewards are stored before anything is shown.
  let kept = "",
    more = "",
    actions: (() => void)[],
    buttons: string,
    fresh = false;
  if (here) {
    bank();
    const { got, tasks: done, gift } = paid!,
      // Coins picked up on the extra streets are kept either way.
      extra = Math.round((r.purse - paid!.purse) * got.rate);
    save.coins += extra;
    const items = r.found.filter((i) => saves.piece(save, i.id)),
      melted = r.found.length - items.length;
    if (gift) items.push(gift);
    fresh = got.record;
    const most = 6;
    kept = `<div class="chips">${chip(thing("coin"), "+" + (got.coins + extra), T.coins(""))}${chip(thing("scrap"), "+" + (got.scrap + bits), T.scrap(""))}${bonus ? chip(ic("house"), "+" + bonus.coins, T.more.banked) : fell && r.street > 1 ? chip(ic("close", 24, "bad") + thing("coin"), `<s>${paid!.pots[r.street - 1].coins}</s>`, T.more.lost) : ""}${got.rate < 1 ? chip(ic("down", 24, "bad"), Math.round(got.rate * 100) + "%", T.end.cut(Math.round(got.rate * 100))) : ""}</div><div class="loots">${items
      .slice(0, most)
      .map(hub.prize)
      .join(
        "",
      )}${items.length > most ? `<span>+${items.length - most}</span>` : ""}${learned.map((c) => `<span class="chip">${memoryArt(gear.memories[c].art)}${sr(T.end.memory(T.memories[c].name))}</span>`).join("")}</div>${
      done.length
        ? `<div class="chips">${done.map((v) => chip(ic("check", 24, "good") + thing("coin"), "+" + v.coins, v.text) + (v.night >= 0 ? chip(ic("star"), "", T.end.night(T.nights[v.night].name)) : "")).join("")}</div>`
        : ""
    }`;
    more =
      done
        .map((v) =>
          row(
            ic("check", 32, "good"),
            v.text,
            v.night >= 0 ? T.end.night(T.nights[v.night].name) : "",
          ),
        )
        .join("") +
      learned
        .map((c) => row(thing("memory"), T.memories[c].name, T.memories[c].act))
        .join("") +
      items
        .map((i) => row(hub.frame(i, 1), hub.itemName(i), hub.prizeLine(i)))
        .join("") +
      (got.rate < 1
        ? row(ic("down", 32), "", T.end.cut(Math.round(got.rate * 100)))
        : "") +
      (melted ? row(thing("scrap"), "", T.end.melted(melted)) : "") +
      hub.goalList(3);
    const next = stage(here.level + 1),
      again = () => {
        going = here;
        start(r.path, save.begin[r.path]);
      },
      story = here.rank === 1,
      higher = here.rank < ranks.length,
      onward = win && (story || higher),
      // Won with ease: the next fog level steps forward. A sign, not advice.
      strong = win && story && higher && paid!.left > 80;
    buttons = `<div class="menu">${tile(sign("action.map"), T.end.stages)}${tile(ic("bag", 32), T.end.gear)}${strong ? tile(ic("steam", 32), T.end.nextRank(here.rank + 1), 'data-fog class="tile glow"') : ""}</div>${rematch(!onward)}${onward ? `<button class="main">${T.next}</button>` : ""}`;
    actions = [
      () => hub.map(Math.min(here.level, saves.reached(save)), 0, false),
      () => hub.gearView(0, "", card),
      ...(strong ? [() => hub.map(here.level, here.rank + 1)] : []),
      again,
      () => {
        going = here;
        trade();
      },
      ...(onward ? [() => hub.map(story ? next.level : here.level)] : []),
    ];
  } else {
    const purse = r.purse;
    // A first try is no record yet, unless it was won.
    const before = save.records[r.path]?.runs ?? 0;
    fresh = saves.record(save, {
      path: r.path,
      branch: r.branch,
      t: Math.min(r.t, C.duration),
      kills: r.kills,
      won: win,
      purse,
    });
    fresh &&= win || before > 0;
    kept = `<div class="chips">${chip(thing("coin"), "+" + purse, T.end.total(save.coins))}</div>`;
    buttons = `<div class="menu">${tile(ic("back", 32), T.end.home)}</div>${rematch(true)}`;
    actions = [
      home,
      () => {
        going = undefined;
        start(r.path, save.begin[r.path]);
      },
      () => {
        going = undefined;
        trade();
      },
    ];
  }
  saves.keep(save);
  // Who ended it, and how much of the boss was left.
  const ending =
      win && !fell
        ? here && here.boss >= 0
          ? `${ic("check", 32, "good")}${figure(bodies[here.boss])}`
          : sign("number.goal", 64)
        : r.cause === "left"
          ? ic("exit", 48)
          : r.cause === "fog"
            ? sign("number.time", 48)
            : foe() + ic("arrow", 32, "bad"),
    ratio = left
      ? Math.max(1, Math.round((100 * left.hp) / (left.most ?? left.hp)))
      : 0;
  const foeIcon = () => (win && !fell ? sign("number.goal") : foe());
  let shown = false;
  const card = () => {
    show(
      "end",
      `<article>${bar(win ? (here ? T.end.clear : T.end.dawn) : T.end.lost, false)}
<div class="face">${win && !fell ? "" : ending}${face(r.path, win && !fell ? "calm" : "hurt")}${win && !fell ? ending : ""}${sr(why)}</div>
${left && !win ? `<div class="line">${figure(bodies[left.id])}<strong>${ratio}%</strong><span class="fill" style="--n:${ratio / 100}"></span></div>` : ""}
<div class="chips">${chip(sign("number.time"), time(r.t))}${chip(ic("crowd"), r.kills, T.end.kills(r.kills))}${fresh ? chip(ic("crown"), T.end.record) : ""}${refused ? chip(ic("warn", 24, "bad"), T.saves.failed) : ""}</div>
<div class="loots kept">${kept}</div>
<div class="go">${buttons}</div></article>`,
      [
        () =>
          info(
            here ? nameOf(here) : T.home.free,
            row(foeIcon(), "", why) +
              `<h3>${T.damageBy}</h3><div class="bars">${rows
                .filter(([, n]) => n > 0)
                .map(
                  ([name, n]) =>
                    `<div style="--n:${n / rows[0][1]}"><span>${name}</span><span>${Math.round((100 * n) / total)}%</span></div>`,
                )
                .join("")}</div>` +
              more,
            card,
          ),
        ...actions,
      ],
    );
    if (shown) return;
    shown = true;
    // Fingers still steering when the run ends must not press a button.
    const go = main.querySelector<HTMLElement>(".go")!;
    go.inert = true;
    setTimeout(() => {
      go.inert = false;
      go.querySelector<HTMLElement>(".main")?.focus({ preventScroll: true });
    }, 450);
  };
  // Big moments only: a district boss for the first time, then a first card.
  const memo = learned[0];
  const first = () =>
    memo === undefined || save.memories.length > learned.length
      ? card()
      : hub.party(
          memoryArt(gear.memories[memo].art, 2),
          T.memory.firstHead,
          `${T.memories[memo].name}<br><em>${T.memories[memo].lore}</em>`,
          card,
        );
  // Somebody whose stage this was joins, with the card the player will find.
  const comer = trades.findIndex(
      (t) => t.after === here?.level && (t.fog ?? 1) === here?.rank,
    ),
    joined = () =>
      comer < 0
        ? first()
        : hub.party(
            `<span class="guest">${tarot(cardOf(comer))}</span>`,
            T.end.joins(T.trades[comer]),
            T.brief.trades[comer],
            first,
          );
  if (
    win &&
    here &&
    here.boss >= 0 &&
    !here.floor &&
    here.rank === 1 &&
    save.stages[here.key].wins === 1
  )
    hub.party(
      bust(r.path),
      T.end.district(T.districts[here.look].name),
      here.level < 14
        ? T.end.openNext(T.districts[here.look + 1].name)
        : T.end.openDeep,
      joined,
    );
  // At a higher fog level only the newcomer is news.
  else if (win && here && comer >= 0 && save.stages[here.key].wins === 1)
    joined();
  else first();
}
// The same again, or somebody else: two buttons of one size.
const rematch = (lead: boolean) =>
  `<div class="rematch ${lead ? "lead" : ""}"><button class="${lead ? "main" : ""} again">${face(r.path)}<span>${T.again}</span></button><button class="change">${ic("swap", 32)}<span>${T.trade.change}</span></button></div>`;
const gauge = document.createElement("div");
gauge.id = "gauge";
gauge.hidden = true;
gauge.innerHTML =
  '<span></span><div role="progressbar" ><div></div></div><output class="sr"></output>';
document.body.append(gauge);
const track = gauge.querySelector("div")!,
  fill = track.querySelector("div")!;
function updateGauge(full = false) {
  const fraction = full ? 1 : r.xp / r.needed;
  gauge.classList.toggle("near", fraction >= C.xp.near);
  gauge.classList.toggle("full", full);
  gauge.querySelector("span")!.innerHTML =
    `<span aria-hidden="true">${r.level}</span>${sr(T.hud.level(r.level))}`;
  const label = T.hud.sparks(Math.floor(r.xp), r.needed);
  if (
    gauge.querySelector("output")!.textContent === label &&
    !full &&
    !gauge.dataset.reset
  )
    return;
  gauge.dataset.reset = full ? "1" : "";
  gauge.querySelector("output")!.textContent = full ? T.hud.levelUp : label;
  track.setAttribute("aria-valuemax", String(r.needed));
  track.setAttribute(
    "aria-valuenow",
    String(full ? r.needed : Math.floor(r.xp)),
  );
  fill.style.transform = "scaleX(" + fraction + ")";
}
hud.innerHTML =
  '<button id="pause"></button><aside><div class="life"></div><div class="plate" id="clock"></div><div id="goal"></div></aside><button id="mini"></button><button id="relic" hidden></button><div id="alerts"></div><div id="point"></div><div id="tags"></div><div id="guide"></div><div id="banner"></div><div id="ready"></div><nav></nav>';
const el = (id: string) => document.getElementById(id)!;
// Words that are only written once. Again whenever the language changes.
function dub() {
  document.documentElement.lang = T.code;
  document.title = T.title;
  el("pause").innerHTML = sign("action.pause");
  el("pause").className = "round";
  el("pause").setAttribute("aria-label", T.hud.pause);
  el("mini").setAttribute("aria-label", T.hud.openMap);
  track.setAttribute("aria-label", T.hud.sparksBar);
  skillKey = "";
  mapAt = -1;
}
el("pause").onclick = pause;
el("mini").onclick = () => mapView();
el("relic").onclick = () => relicView();
// What just became stronger: one picture and its name.
function flareText(key: string) {
  const b = T.branches[r.path][r.branch],
    e = r.engine,
    [art, name, line] = {
      wake: [
        tool(r.path),
        T.hud.awake(T.relics[r.path].name),
        T.relics[r.path].woke,
      ],
      branch: [sideArt(), T.trade.sides[r.branch], b?.line],
      bind: e
        ? [ic("link"), T.engines[e.k][0], T.engines[e.k][1]]
        : ["", "", ""],
      cap: [ic("star"), ...T.hud.cap],
    }[key]!;
  return `${art}<span>${name}</span>${sr(line)}`;
}
// Something that has just happened for the first time gets its name, once, near
// where it happened. It waits while a danger mark lies there or bigger news is
// on screen. No explanation: that is in the glossary, for whoever looks.
let shown: { key: string; x: number; y: number; until: number } | undefined;
function announce(busy: boolean) {
  if (r.news.length && save.known.length !== r.known.size) {
    save.known = [...r.known];
    saves.keep(save);
  }
  if (shown && r.t > shown.until) shown = undefined;
  // A rune on one more skill is noted without a word.
  while (r.news[0]?.key[0] === "p") r.news.shift();
  if (!shown && !busy && r.news.length) {
    const n = r.news[0],
      // Old news is told over the walker's head.
      late = r.t - n.at > 1.4,
      spot = late ? { x: r.p.x, y: r.p.y - 76 } : { x: n.x, y: n.y - 44 },
      // Room for the signs above and the skills below.
      brim = innerHeight < 540 ? 124 : 230,
      x = Math.max(
        -innerWidth / 2 + 80,
        Math.min(innerWidth / 2 - 80, spot.x - r.p.x),
      ),
      y = Math.max(
        -innerHeight / 2 + brim,
        Math.min(innerHeight / 2 - brim, spot.y - r.p.y),
      );
    if (feel.danger(r, { x: r.p.x + x, y: r.p.y + y }) > 46) {
      shown = { key: n.key, x: r.p.x + x, y: r.p.y + y, until: r.t + 2.2 };
      r.news.shift();
      feel.sound.play("find");
    }
  }
  const e = shown && nameOfFind(shown.key);
  put(
    "tags",
    e
      ? `<span class="find" data-key="${shown!.key}">${e.art}<span>${e.name}</span></span>`
      : "",
  );
  if (shown) {
    const tag = el("tags").firstElementChild as HTMLElement;
    // Between the signs and the skills, also after the phone was turned.
    const brim = innerHeight < 540 ? 110 : 200,
      within = (v: number, most: number, edge: number) =>
        Math.max(edge, Math.min(most - edge, most / 2 + v)) + "px";
    tag.style.left = within(shown.x - r.p.x, innerWidth, 70);
    tag.style.top = within(shown.y - r.p.y, innerHeight, brim);
  }
}
// Written again only when it changed, so nothing blinks or is read out twice.
function put(id: string, html: string) {
  const e = el(id);
  if (e.dataset.last === html) return;
  e.dataset.last = html;
  e.innerHTML = html;
}
// Which danger is in the street. A sign only: its shape says the rest.
const warn = (key: string, text: string) =>
  `<div class="plate red">${sign("danger." + key)}${sr(text)}</div>`;
let mapAt = -1,
  skillKey = "",
  was = 0,
  tutorial = false,
  step = 0,
  stamp = 0;
function status() {
  updateGauge();
  const boss = r.mobs.find((m) => isBoss(m.id));
  const stop = C.map.stops[r.event];
  const [goal, deadline, art] = (
    r.street
      ? [T.more.timer, r.streetEnd, ic("house")]
      : r.stage
        ? r.stage.boss >= 0 && !r.final
          ? [T.hud.bossIn, C.final, figure(bodies[r.stage.boss])]
          : [
              r.stage.boss >= 0 ? T.hud.beatIn : T.hud.dawnIn,
              C.duration,
              sign("number.goal"),
            ]
        : !r.woken
          ? [T.hud.wakesIn(T.relics[r.path].name), C.wake, tool(r.path)]
          : !r.mini
            ? [T.hud.clockIn, C.mini, figure(bodies[3])]
            : !r.final
              ? r.t < C.bind
                ? [T.hud.bindIn, C.bind, ic("link")]
                : [T.hud.cabinetIn, C.final, figure(bodies[4])]
              : [T.hud.dawnIn, C.duration, sign("number.goal")]
  ) as [string, number, string];
  const life = hud.querySelector<HTMLElement>(".life")!,
    hp = Math.min(Math.ceil(r.hp), Math.round(r.full)),
    full = Math.round(r.full),
    line = hp + "/" + full;
  if (life.dataset.last !== line + T.code) {
    life.dataset.last = line + T.code;
    life.style.setProperty("--n", String(hp / full));
    life.innerHTML = `${sign("number.health")}<span aria-hidden="true">${line}</span>${sr(T.hud.health + " " + line)}`;
  }
  put("clock", `${sign("number.time")}<span>${time(r.t)}</span>`);
  if (boss) {
    const share = Math.ceil((100 * boss.hp) / (boss.most ?? boss.hp));
    put(
      "goal",
      `<div class="plate">${figure(bodies[boss.id])}<span>${r.stage || boss.most ? share + "%" : Math.ceil(boss.hp)}</span>${sr(T.enemies[boss.id])}${boss.doors ? pips(boss.doors, C.doors.count, T.hud.doors(boss.doors)) : ""}<span>${time(Math.ceil(deadline - r.t))}</span></div>`,
    );
  } else
    put(
      "goal",
      `<div class="plate">${art}<span>${time(Math.ceil(deadline - r.t))}</span>${sr(goal)}</div>`,
    );
  if (mapAt < 0 || r.t - mapAt > 0.14) {
    el("mini").innerHTML = chart(r, C.map.mini);
    el("point").innerHTML = prefs.arrows ? pointers(r) : "";
    mapAt = r.t;
  }
  const shielded = r.echo?.strong,
    hit =
      r.immune > r.t &&
      !shielded &&
      r.source > -9 &&
      r.t - r.guarded > C.iframes;
  const left = (until: number) =>
    r.hold
      ? chip("", (C.map.hold - r.hold).toFixed(1) + "s", T.hud.stay(""))
      : chip("", Math.ceil(until - r.t) + "s", "");
  put(
    "alerts",
    (r.ward > r.t
      ? `<div class="plate">${chip(sign("state.shielded"), Math.ceil(r.ward - r.t) + "s", T.hud.shield(Math.ceil(r.ward - r.t)))}</div>`
      : "") +
      (shielded
        ? `<div class="plate">${tool(1)}${ic("shield")}${sr(T.hud.blocked)}</div>`
        : "") +
      // Where the hit came from, and who it was.
      (hit
        ? `<div class="plate red">${r.direction < 8 ? `<span style="rotate:${r.direction * 45}deg">${ic("arrow")}</span>` : ""}${foe()}${sr(T.hud.hit(whoHit(), r.attack ? T.attacks[r.attack] : "", T.directions[r.direction]))}</div>`
        : "") +
      (r.glowing
        ? `<div class="plate lit">${ic("flame")}<span>${Math.ceil(r.glowEnd - r.t)}</span>${sr(r.glowEnd - r.t <= C.glow.warning ? T.hud.dim : T.hud.glow(Math.ceil(r.glowEnd - r.t)))}</div>`
        : "") +
      (r.closing && Math.hypot(r.p.x - r.safe!.x, r.p.y - r.safe!.y) > r.safe!.r
        ? warn("circle", T.hud.outside)
        : r.closing && r.t < r.closing.at
          ? `<div class="plate">${ic("steam", 32)}<span>${Math.ceil(r.closing.at - r.t)}</span>${sr(T.hud.closing(Math.ceil(r.closing.at - r.t)))}</div>`
          : "") +
      (r.tram && r.t < r.tram.end
        ? warn("dash", T.hud.tram)
        : r.steam || r.vents.length
          ? warn("grate", T.hud.steam)
          : boss && r.warning && r.warning.at > r.t
            ? warn("circle", T.hud.blast)
            : stop
              ? `<div class="plate">${ic("gift")}${left(stop.start + C.map.duration)}${sr(T.stops[r.event] + ". " + reward(r.event))}</div>`
              : r.risky
                ? `<div class="plate">${ic("spark")}${left(C.risk.start + C.map.duration)}${sr(T.risk)}</div>`
                : r.until > r.t
                  ? `<div class="plate">${signOf(r.sign)}${/^street/.test(r.sign) ? `<span>${T.more.names[Number(r.sign.slice(6))]}</span>` : r.sign === "horde" && early("horde") ? `<span>${r.message}</span>` : ""}${r.amount ? `<span aria-hidden="true">${r.amount}</span>` : ""}${sr(r.message)}</div>`
                  : passing()),
  );
  const thing = el("relic");
  thing.hidden = false;
  {
    const [text, share, lit, words] = relicState(),
      key =
        r.path +
        text +
        share.toFixed(2) +
        lit +
        r.woken +
        r.cinders.map((c) => c.k + "-" + c.left);
    if (thing.dataset.key !== key) {
      thing.dataset.key = key;
      thing.className =
        (["sooty", "glass", "wax"][r.path] ?? "") +
        (lit ? " lit" : "") +
        (r.woken ? " woke" : "");
      thing.setAttribute("aria-label", T.relics[r.path].name + " " + words);
      thing.style.setProperty("--share", String(share));
      thing.style.setProperty("--c", trades[r.path].tint);
      thing.innerHTML = `<span class="dial">${tool(r.path)}</span><span class="count">${text}</span><span class="coals">${r.cinders.map((c) => `<span class="coal ${c.left ? "raw" : ""}">${cinderArt(c.k)}${c.left ? `<span>${c.left}</span>` : ""}</span>`).join("")}</span>`;
    }
  }
  // How far kills have brought the skills on, in each object's own way.
  const each = [
      0,
      0,
      C.brisk.round.each,
      C.brisk.swing.each,
      C.brisk.hand.each,
    ][r.path],
    beat = each
      ? r.counted / each
      : r.path === 1
        ? Math.min(1, (r.t - r.jumped) / 0.3)
        : r.hastened;
  thing.dataset.beat = String(r.path);
  thing.style.setProperty(
    "--beat",
    (r.path === 3 && r.swung ? 1 - beat : beat).toFixed(2),
  );
  thing.style.setProperty("--clean", r.clean.toFixed(1));
  thing.classList.toggle("jump", r.path > 1 && r.t - r.jumped < 0.22);
  const f = r.flare && r.t - r.flare.at < 2.8 ? r.flare.key : "";
  if (el("banner").dataset.key !== f) {
    el("banner").dataset.key = f;
    el("banner").innerHTML = f ? flareText(f) : "";
  }
  if (tutorial) {
    if (
      (step === 0 && (r.moving || r.t > 4)) ||
      (step === 1 && r.kills && r.t > stamp + 2) ||
      (step === 2 && r.collected && r.t > stamp + 1.7) ||
      (step === 3 && r.t > stamp + 1.8)
    ) {
      step++;
      stamp = r.t;
    }
    const text = T.hud.guide[step] ?? "";
    if (el("guide").dataset.tip !== text + step) {
      el("guide").dataset.tip = text + step;
      hud.dataset.lesson = ["drag", "hit", "spark", "map", "bar"][step] ?? "";
      // Shown by movement first: a dragging hand, or a pulsing sign.
      el("guide").innerHTML = text
        ? `<div class="${step ? "point" : "drag"}">${ic(["hand", "blade", "spark", "map", "up"][step], 56)}</div><div class="plate">${text}</div><button>${T.hud.skip}</button>`
        : "";
      const skip = el("guide").querySelector("button");
      if (skip) skip.onclick = () => (tutorial = false);
    }
  } else {
    // After the first lesson nobody is told what to do.
    if (el("guide").dataset.tip) {
      el("guide").dataset.tip = el("guide").innerHTML = "";
      hud.dataset.lesson = "";
    }
  }
  const key = JSON.stringify(r.skills.map((s) => [s.id, s.l, s.r]));
  const nav = hud.querySelector("nav")!;
  if (skillKey !== key) {
    skillKey = key;
    nav.innerHTML = r.skills
      .map(
        (s) =>
          `<button class="${isEngine(s) ? "engine" : ""}" aria-label="${T.hud.skill(skillText(s.id)[0])}">${skillIcon(s.id)}<span class="sockets">${s.r.map((i) => runeIcon(i)).join("")}</span><span class="cool"></span></button>`,
      )
      .join("");
    nav.querySelectorAll("button").forEach(
      (b, i) =>
        (b.onclick = () => {
          skillKey = "";
          skillView(r.skills[i]);
        }),
    );
  }
  nav.querySelectorAll<HTMLElement>(".cool").forEach((v, i) => {
    const s = r.skills[i],
      rest = isEngine(s)
        ? r.engineRest
        : Math.max(0, (s.next - r.t) / r.interval(s));
    v.style.width = 100 * rest + "%";
    if (isEngine(s)) v.parentElement!.classList.toggle("idle", rest > 0.02);
  });
  announce(!!f);
  if (was !== r.collected) {
    was = r.collected;
  }
}
onkeydown = (e) => {
  if (e.target instanceof HTMLTextAreaElement) return;
  keys.add(e.code);
  if (e.code === "Escape" && !e.repeat) {
    // Back is always the same button. A choice in a run has none.
    const back = main.querySelector<HTMLElement>("[data-back]");
    if (back) back.click();
    else if (mode === "party" || mode === "versus")
      main
        .querySelector<HTMLElement>(mode === "party" ? "button" : ".tile")
        ?.click();
    else pause();
  }
};
onkeyup = (e) => keys.delete(e.code);
// Leaving the tab or closing it pauses and stores the stage as it stands.
const away = () => {
  keys.clear();
  if (running()) {
    bank();
    pause();
  }
};
document.addEventListener("visibilitychange", () => document.hidden && away());
addEventListener("pagehide", () => {
  if (!r.stage || !inRun.includes(mode)) return;
  if (paid) r.lootStep(0, true);
  bank();
});
// Phaser puts its own function into window.onblur, so this one listens beside it.
addEventListener("blur", () => {
  keys.clear();
  if (running()) pause();
});
onpointerdown = (e) => {
  if (running() && e.target instanceof HTMLCanvasElement)
    drag = [e.clientX, e.clientY, 0, 0];
};
onpointermove = (e) => {
  if (drag) {
    drag[2] = (e.clientX - drag[0]) / C.joystick;
    drag[3] = (e.clientY - drag[1]) / C.joystick;
  }
};
onpointerup = onpointercancel = () => (drag = undefined);
const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
let bossHere = false,
  bright = false,
  lastReward = 0,
  lastFlare = 0;
function tick(dt: number) {
  dt *= Number(prefs.speed) / 100;
  const old = r.hp,
    pilot = steer?.(r);
  r.step(
    dt,
    pilot
      ? pilot.x
      : (drag?.[2] ?? key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft")),
    pilot
      ? pilot.y
      : (drag?.[3] ?? key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp")),
  );
  feel.after(r);
  feel.sound.update(feel.mood(r));
  if (r.until > r.t && r.until !== lastReward) {
    feel.sound.play("coin");
    lastReward = r.until;
  }
  if (r.flare && r.flare.at !== lastFlare) {
    lastFlare = r.flare.at;
    feel.sound.play(r.flare.key === "wake" ? "wake" : "awakening");
  }
  // Two soft calls before the bright light ends.
  if (r.glowing) {
    const left = r.glowEnd - r.t;
    if (!bright) feel.sound.play("awakening");
    if (left <= C.glow.warning && left + dt > C.glow.warning)
      feel.sound.play("failure");
  }
  bright = r.glowing;
  // The bell tolls three times, then many feet.
  const o = r.horde;
  if (o) {
    for (const s of [0, 1.7, 3.4])
      if (r.t >= o.warned + s && r.t - dt < o.warned + s)
        feel.sound.play("toll");
    if (r.t >= o.at && r.t - dt < o.at) feel.sound.play("tramp");
  }
  const giant = r.mobs.some((m) => isBoss(m.id));
  if (giant && !bossHere) feel.sound.play("arrival");
  if (!giant && bossHere && !r.cause) feel.sound.play("defeat");
  bossHere = giant;
  if (old > r.hp) {
    feel.sound.play("hurt");
    buzz(35);
  }
  if (r.found.length > stowed || r.memos.length) bank();
  if (r.cause) {
    r.fallAt = r.t;
    mode = "fall";
    setTimeout(end, prefs.quiet ? 0 : 480);
    return;
  }
  // Paid at the winning blow, so nothing that follows can take it away.
  if (r.stage && r.won && !paid) payStage(true);
  if (r.done) cross();
  // No card opens between the win and its screen. Any left wait for a street.
  else if (settled()) return;
  else if (r.queued) {
    mode = "level";
    drag = undefined;
    hud.style.pointerEvents = "none";
    hud.inert = true;
    updateGauge(true);
    setTimeout(
      () => {
        if (mode !== "level") return;
        hud.inert = false;
        updateGauge();
        offer();
        // Nothing to offer after all: walk on instead of waiting for ever.
        if (mode === "level") play();
      },
      prefs.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 390,
    );
  } else offer();
}
// However slow the frames come, a won stage shows its screen in time. Runs apart
// from the drawing, and only while the game itself is on screen.
setInterval(() => {
  if (
    r.stage &&
    settled() &&
    ["play", "level"].includes(mode) &&
    performance.now() - wonAt >= C.victory * 1000
  )
    cross();
}, 100);
// One bad frame is logged and skipped. It must not end the loop.
let grumbled = "";
function safely(what: () => void) {
  try {
    what();
  } catch (e) {
    if (grumbled !== String(e)) console.error(e);
    grumbled = String(e);
  }
}
feel.tune();
dub();
// Where the finger went down, and which way it already points.
function thumb(g: CanvasRenderingContext2D) {
  if (!drag) return;
  const [x, y, a, b] = drag,
    k = 30 / Math.max(1, Math.hypot(a, b));
  g.strokeStyle = "#ffce78";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(x, y, 42, 0, 7);
  g.stroke();
  g.fillStyle = "#ffce7899";
  g.beginPath();
  g.arc(x + a * k, y + b * k, 12, 0, 7);
  g.fill();
}
class Night extends Phaser.Scene {
  create() {
    const texture = this.textures.createCanvas("town", 1, 1)!,
      img = this.add.image(0, 0, "town").setOrigin(0);
    const resize = () => {
      texture.setSize(innerWidth, innerHeight);
      img.setDisplaySize(innerWidth, innerHeight);
    };
    resize();
    this.scale.on("resize", resize);
    pace();
    home();
    document.body.dataset.ready = "1";
    // Real time since the last picture. Phaser's own number runs ahead as soon as
    // pictures are held back, and the street would run ahead with it.
    let last = 0;
    this.events.on("update", (time: number) => {
      const now = performance.now(),
        ms = Math.min(250, now - last);
      last = now;
      const g = texture.context,
        w = g.canvas.width,
        h = g.canvas.height;
      if (mode === "title") title(g, w, h, time / 1000);
      else if (mode === "play") {
        // Half the pictures, but the street still moves in steps of the same
        // size, so nothing about the fight changes.
        const steps = prefs.pace ? 2 : 1;
        for (let i = 0; i < speed * steps && mode === "play"; i++)
          safely(() => tick(Math.min(ms / 1000, 0.05) / steps));
        if (mode === "play") safely(status);
        safely(() => field(g, w, h, r));
        thumb(g);
      } else if (mode === "count") {
        put("ready", `<span>${Math.ceil(left / BEAT)}</span>`);
        safely(() => field(g, w, h, r));
        thumb(g);
        left -= Math.min(ms, 100);
        if (left <= 0) {
          put("ready", "");
          mode = "play";
        }
      } else if (mode === "fall") {
        r.fallAt -= ms / 1000;
        field(g, w, h, r);
      } else return;
      texture.refresh();
    });
  }
}
// Turned in the middle of a run: both hands moved, so it counts back in. A turn
// changes no screen. Styles and observers put everything where it belongs.
matchMedia("(orientation: portrait)").addEventListener("change", () => {
  drag = undefined;
  if (running()) ready();
});
// Every picture the screen can show, or thirty a second. A little above the round
// number, so none is dropped twice in a row.
let game: Phaser.Game | undefined;
const pace = () => game?.loop.setFPSLimit(prefs.pace ? 31 : 0);
let speed = 1,
  steer: ((r: Run) => { x: number; y: number }) | undefined;
if (import.meta.env.DEV)
  Object.assign(window, {
    qa: {
      set steer(f: typeof steer) {
        steer = f;
      },
      get run() {
        return r;
      },
      get save() {
        return save;
      },
      set speed(n: number) {
        speed = n;
      },
    },
  });
main.innerHTML = `<p class="wait">${T.loading}</p>`;
load()
  .then(warm)
  .then(
    () => {
      // A slow or broken picture only leaves its place empty.
      extras().catch(() => {});
      game = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: "world",
        pixelArt: true,
        scale: { mode: Phaser.Scale.RESIZE },
        scene: Night,
        audio: { noAudio: true },
      });
    },
    () => {
      main.innerHTML = `<article><p>${T.failed}</p><button>${T.retry}</button></article>`;
      main.querySelector("button")!.onclick = () => location.reload();
    },
  );
