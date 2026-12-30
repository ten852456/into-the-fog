import {
  icon,
  tool,
  bust,
  face,
  chart,
  pointers,
  demo,
  thing,
  memoryArt,
} from "./instrument.ts";
import * as gear from "./gear.ts";
import * as hub from "./hub.ts";
import * as feel from "./feel.ts";
import { nameOf, ranks, stage, tune, type Stage } from "./stages.ts";
import { build as paintTown } from "./town.ts";
import { prefs, apply, settings } from "./settings.ts";
import { asset, cards as deck, extras, load } from "./atlas.ts";
import Phaser from "phaser";
import "./style.css";
import {
  Run,
  boss as isBoss,
  reward,
  profile,
  refusal,
  type Card,
  type Skill,
} from "./rules.ts";
import * as saves from "./save.ts";
import { T, nameOf as wordFor, speak } from "./words.ts";
import { C } from "./config.ts";
import { field, title, warm } from "./art.ts";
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
// Screens that belong to a run keep the EXP bar above them.
const inRun = "play choose level info pause words map settings versus".split(
  " ",
);
function show(m: string, html = "", actions: (() => void)[] = []) {
  // Comparing from the gear screen is not part of a run.
  gauge.hidden =
    !inRun.includes(m) ||
    ["gear", "title"].includes(mode) ||
    (m === "settings" && gauge.hidden);
  mode = m;
  if (!inRun.includes(m)) feel.sound.update("menu");
  drag = undefined;
  hud.hidden = m !== "play";
  main.className = m;
  main.innerHTML = html;
  if (m !== "play")
    (
      main.querySelector<HTMLElement>("button.main:enabled") ??
      main.querySelector<HTMLElement>("button,input")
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
    rune,
    awaken,
    level,
  };
  screens[r.decision]?.();
}
function play() {
  if (r.decision) {
    offer();
    return;
  }
  show("play");
  status();
}
// Better than what is worn: compare at once, one tap to put it on.
function found() {
  const i = r.finds.shift()!;
  // A later piece may have beaten it already, or it was scrapped by a full bag.
  if (!saves.piece(save, i.id) || gear.change(r.kit, i) <= 0) return play();
  hub.compareView(i, {
    inRun: true,
    back: play,
    wear: () => {
      saves.wear(save, i.id);
      saves.keep(save);
      r.wear(saves.kit(save, r.path));
      play();
    },
  });
}
// Everything picked up is written to storage at once.
let stowed = 0,
  learned: number[] = [],
  bits = 0,
  strongest = 0;
function bank() {
  if (!r.stage) return;
  for (; stowed < r.found.length; stowed++) saves.stow(save, r.found[stowed]);
  for (const c of r.memos.splice(0)) {
    const extra = saves.remember(save, c);
    if (extra) {
      bits += extra;
      r.say(T.say.again(extra));
    } else learned.push(c);
  }
  save.pity = [...r.pity];
  strongest = Math.max(strongest, gear.power(saves.kit(save, r.path)));
  save.live = { key: r.stage.key, coins: Math.round(r.purse), t: r.t };
  saves.keep(save);
}
let going: Stage | undefined;
function start(path: number, skill: number) {
  tune(going, free);
  paintTown(going ? going.look : -1);
  tutorial = replay || !localStorage.guided;
  replay = false;
  localStorage.guided = "1";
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
  stowed = bits = strongest = 0;
  learned = [];
  saves.keep(save);
  bank();
  bossHere = false;
  lastFlare = 0;
  lastReward = 0;
  play();
}
function credits() {
  show(
    "credits",
    `<article><h2>${T.credits.head}</h2>${T.credits.body.map((v) => `<p>${v}</p>`).join("")}<button>${T.back}</button></article>`,
    [home],
  );
}
function home() {
  const bagged = save.items.length > 0,
    memo = save.memories.length > 0,
    first = !save.picked && !save.veteran;
  show(
    "title",
    `<header><h1>${T.title}</h1><p>${T.tagline}</p></header>
<footer><button>${saves.reached(save) || save.veteran ? T.home.go : T.home.start}　›</button><div class="menu">${[
      ...(bagged ? [`${thing("anvil")} ${T.home.gear}`] : []),
      ...(memo ? [`${thing("memory")} ${T.home.memories}`] : []),
      `${icon(22)} ${T.home.free}`,
    ]
      .map((t) => `<button class="sub">${t}</button>`)
      .join(
        "",
      )}</div><p>${rescued && fresh ? T.home.rescued(rescued.coins) : T.home.how}</p><small>${[save.best ? T.home.best(save.best) : "", save.coins ? T.coins(save.coins) : ""].filter(Boolean).join("　•　")}</small></footer><div class="top"><button id="replay" class="sub">${T.home.teach}</button><button id="options" class="sub">${T.home.settings}</button><button id="saves" class="sub">${T.home.save}</button><button id="lang" class="sub">${T.other}</button></div><button id="credits" class="plain">${T.home.credits}</button>`,
    [
      first
        ? () => {
            // Straight into the first stage: one choice, then play.
            going = stage(0);
            trade();
          }
        : () => hub.map(),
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
      () => options(home),
      () => hub.saveView(home),
      () => {
        talk(save.lang === "en" ? "th" : "en");
        home();
      },
      credits,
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
const tint = ["#f0d59a", "#86cfc4", "#cfe3a4"];
function night(i: number) {
  const n = T.nights[i];
  return n
    ? `<div class="night"><span>${T.trade.tonight}</span> <strong>${n.name}</strong><div class="bad">▼ ${n.bad}</div><div class="good">▲ ${n.good}</div></div>`
    : "";
}
function best(key: string) {
  const b = save.records[key];
  return b
    ? `${T.trade.won(b.wins, b.runs)} · ${time(b.time)} · ${T.trade.kills(b.kills)}`
    : T.trade.none;
}
// Everything about a run is decided here, before the clock starts.
function trade(path = save.last, first = save.begin[path], note = "") {
  const tonight = going ? -1 : saves.roll(save),
    grown = gear.tradeLevel(save.trade[path]),
    thing = T.relics[path];
  save.last = path;
  saves.keep(save);
  const action = T.skills[first][1];
  show(
    "trade",
    `<article style="--c:${tint[path]}"><h2>${going ? nameOf(going) : T.trade.head}</h2>${going ? "" : night(tonight)}
 <div class="deck">${T.trades
   .map(
     (p, i) =>
       `<button class="card pickTrade" aria-pressed="${i === path}" style="--c:${tint[i]}"><img src="${asset(deck[i] + ".png")}" width="260" height="390" alt=""><strong>${p}</strong></button>`,
   )
   .join("")}</div>
 <div class="who">${bust(path)}<div class="about"><strong>${T.trades[path]}</strong><div>${T.playstyle[path].join("<br>")}</div>
 <div class="line">${tool(path)} <b>${thing.name}</b><br>${thing.line}</div></div></div>
 ${
   going
     ? `<div class="records"><span>${T.trade.level(grown.level, gear.G.trade.most)}</span> ${T.trade.gives(Math.round(grown.level * gear.G.trade.step * 100))}${grown.need ? `<br><small>${T.trade.toNext(grown.need - grown.xp)}</small>` : ""}</div>`
     : `<div class="records"><span>${T.trade.record}</span> ${best(String(path))}<br><small>${T.branches[
         path
       ]
         .map((b, i) => {
           const v = save.records[path + "." + i];
           return (
             b.name +
             (v ? `: ${T.trade.won(v.wins, v.runs)}` : ": " + T.trade.untried)
           );
         })
         .join(" · ")}</small></div>`
 }
 <div class="starts"><small>${T.trade.firstSkill} · ${action}</small><div>${saves
   .starts(path)
   .map(
     (id) =>
       `<button class="sub" aria-pressed="${id === first}">${icon(id)} ${T.skills[id][0]}${saves.owned(save, id) ? "" : `<span class="price">${T.coins(C.startCost)}</span>`}</button>`,
   )
   .join("")}</div></div>
 <div class="note" role="status">${note}</div>
 <div class="go"><button class="sub">${T.back}</button>${going ? "" : `<button class="sub">${T.trade.shop} · ${T.coins(save.coins)}</button>`}<button class="main">${going ? T.trade.enter : T.trade.go} ›</button></div></article>`,
    [
      ...T.trades.map((_, i) => () => trade(i)),
      ...saves.starts(path).map((id) => () => {
        if (saves.owned(save, id)) return trade(path, id);
        if (saves.buy(save, "starts", id))
          return trade(path, id, T.trade.unlocked(T.skills[id][0]));
        trade(path, first, T.trade.short(C.startCost - save.coins));
      }),
      () =>
        going && (save.picked || save.veteran) ? hub.map(going.level) : home(),
      ...(going ? [] : [shop]),
      () => {
        start(path, first);
      },
    ],
  );
  main.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true });
}
// Coins buy new nights here and new starting skills on the trade screen.
function shop() {
  const list = C.nights.flatMap((n, i) => (n.cost ? [i] : []));
  show(
    "shop",
    `<article><h2>${T.shop.head}</h2><div>${T.shop.have(save.coins)}</div><p>${T.shop.line}</p>${list
      .map((i) => {
        const n = T.nights[i],
          cost = C.nights[i].cost!,
          have = save.nights.includes(i),
          short = cost - save.coins;
        return `<button class="card" ${have || short > 0 ? "disabled" : ""}><strong>${n.name}</strong><em>${have ? T.shop.owned : short > 0 ? T.shop.short(short) : T.coins(cost)}</em><div class="bad">▼ ${n.bad}</div><div class="good">▲ ${n.good}</div></button>`;
      })
      .join("")}<button>${T.back}</button></article>`,
    [
      ...list.map((i) => () => {
        saves.buy(save, "nights", i);
        saves.keep(save);
        shop();
      }),
      () => trade(),
    ],
  );
}
// The path taken, or while playing when it comes.
function build(over = false) {
  const b = T.branches[r.path]?.[r.branch];
  return `<div class="build"><strong>${T.trades[r.path] ?? ""}</strong><div>${b ? T.pause.pathName(b.name) : over ? "" : !r.stage ? T.pause.pathAfterClock : r.can("branch") ? T.pause.pathHalf : ""}</div></div>`;
}
type Option = {
  html: string;
  act: () => void;
  // Shows the skill before and after this rune.
  preview?: [Skill, number];
  color?: string;
};
// One layout for every choice made during a run.
function choose(head: string, tip: string, list: Option[], extra = "") {
  feel.sound.play("level");
  show(
    "choose",
    `<article class="picks">${extra}<h2>${head}</h2><div>${tip}</div>${list
      .map(
        (o) =>
          `<button class="card pick" ${o.color ? `style="--c:${o.color}"` : ""}>${o.html}${o.preview ? '<canvas class="demo" width="640" height="144"></canvas>' : ""}</button>`,
      )
      .join("")}</article>`,
    list.map((o) => () => {
      o.act();
      tutorial = false;
      updateGauge();
      play();
    }),
  );
  const shown = list.flatMap((o) => (o.preview ? [o.preview] : []));
  main
    .querySelectorAll<HTMLCanvasElement>(".demo")
    .forEach((canvas, i) => demo(canvas, r.path, ...shown[i]));
}
const kind = (id: number, text: string) =>
  `<span class="kind">${icon(id)} ${text}</span>`;
function armor(n: number) {
  const pct = Math.abs(Math.round(100 - 100 / (1 + n)));
  return pct
    ? `<div class="${n > 0 ? "good" : "bad"}">${n > 0 ? "▲" : "▼"} ${n > 0 ? T.choose.less(pct) : T.choose.more(pct)}</div>`
    : "";
}
function branch() {
  choose(
    T.choose.path,
    r.stage ? T.choose.half : T.choose.clock,
    T.branches[r.path].map((b, i) => ({
      color: tint[r.path],
      html: `${kind(3 + r.path * 3 + i, T.choose.pathN(i + 1))}<strong>${b.name}</strong><div>${b.line}</div><small>${b.gain}</small>${armor(C.branchArmor[r.path][i])}`,
      act: () => void r.choosePath(i),
    })),
    face(r.path),
  );
}
function risk() {
  const x = C.risk;
  choose(T.risk, T.choose.onlyOnce, [
    {
      color: "#c298cc",
      html: `${kind(21, T.choose.accept)}<strong>${T.choose.bargain}</strong><div class="bad">▼ ${T.choose.pain(x.pain)}</div><div class="good">▲ ${T.choose.gain(x.coins)}</div>`,
      act: () => r.answer(true),
    },
    {
      html: `${kind(22, T.choose.walk)}<strong>${T.choose.refuse}</strong><div>${T.choose.nothing}</div>`,
      act: () => r.answer(false),
    },
  ]);
}
function rune() {
  choose(
    T.choose.rune,
    T.choose.runeTip,
    r.runeCards().map(({ s, i, also }) => ({
      html: `${kind(12 + i, T.runes[i])}<strong>${T.choose.forSkill(T.skills[s.id][0])}</strong><div>${T.fits[s.id][i]}</div><small>${T.runeLines[i]}</small>${also ? `<div class="also">${T.choose.also(T.skills[also.s.id][0], T.runes[also.i])}</div>` : ""}<span class="compare"><span>${T.choose.before}</span><span>${T.choose.after}</span></span>`,
      act: () => void r.engrave(s, i, also),
      preview: [s, i] as [Skill, number],
    })),
  );
}
function awaken() {
  choose(
    T.choose.awaken,
    T.choose.awakenTip,
    r.sleepers.map((s) => ({
      color: "#ffe499",
      html: `${kind(s.id, T.skills[s.id][0])}<strong>${T.awakenings[s.id][0]}</strong><div>${T.awakenings[s.id][1]}</div>`,
      act: () => void r.wakeSkill(s),
    })),
  );
}
function level() {
  choose(
    r.queued > 1 ? T.choose.many(r.queued) : T.hud.level(r.level),
    r.waiting
      ? T.choose.late(time(C.awaken))
      : tutorial
        ? T.choose.first
        : T.choose.heal(C.heal * r.night("heal")),
    r.cards().map((c) => ({ html: cardFace(c), act: () => void r.take(c) })),
  );
}
function cardFace(c: Card) {
  const card = (
    id: number,
    type: string,
    name: string,
    desc: string,
    more: string,
  ) =>
    `${kind(id, type)}<strong>${name}</strong><div>${desc}</div><small>${more}</small>`;
  if (c.kind === "new" || c.kind === "up") {
    const [name, desc, change] = T.skills[c.id],
      s = r.skills.find((s) => s.id === c.id);
    if (!s)
      return card(
        c.id,
        T.choose.newSkill,
        T.levelN(name, C.freshLevel),
        desc,
        T.choose.top(change),
      );
    const power = (s: Skill) =>
      Math.round(profile(s).damage * (1 + C.powerStep * r.stats[0]));
    const also = r.partner(c.id);
    return card(
      c.id,
      T.choose.upgrade,
      T.levelN(name, s.l + 1),
      T.choose.damage(power(s), power({ ...s, l: s.l + 1 })) +
        "<br>" +
        T.choose.top(change),
      also
        ? `<span class="also">${T.choose.alsoLevel(T.skills[also.id][0], also.l + 1)}</span>`
        : desc,
    );
  }
  if (c.kind === "stat") {
    const i = c.id,
      factor = [C.powerStep, C.speedStep, C.armorStep][i],
      pct = (n: number) =>
        Math.round(100 * (i === 2 ? 1 - 1 / (1 + n * factor) : n * factor)) +
        "%",
      n = r.stats[i];
    return card(
      18 + i,
      T.choose.stat,
      T.stats[i],
      T.statLines[i],
      T.choose.statGain(pct(n), pct(C.statCap)),
    );
  }
  if (c.kind === "heal")
    return card(
      21,
      T.choose.bonus,
      T.choose.tonic,
      T.choose.tonicLine(C.spare.heal * r.night("heal")),
      T.choose.now,
    );
  return card(
    24,
    T.choose.bonus,
    T.choose.pouch,
    T.choose.pouchLine(C.spare.coins * r.night("coins")),
    T.choose.later,
  );
}
function explain(s: Skill) {
  const [name, action, change] = T.skills[s.id];
  return `<section>${icon(s.id)} <strong>${T.levelN(s.awake ? T.awakenings[s.id][0] : name, s.l)}</strong><div>${action} · ${T.pause.every(r.interval(s).toFixed(1))}</div><small>${T.choose.top(change)}</small>
 ${s.awake ? "<div>" + T.wokeNow + T.awakenings[s.id][1] + "</div>" : ""}
 ${s.r.map((i) => "<div>" + icon(12 + i, 24) + " " + T.runes[i] + " · " + T.fits[s.id][i] + "</div>").join("")}</section>`;
}
// Current state of the main trade's object, in words short enough for the HUD.
function relicState(): [string, number, boolean] {
  if (r.path === 0)
    return r.fullAt
      ? [T.relicFull, 1, true]
      : [r.charge + "/" + r.furnaceNeed, r.charge / r.furnaceNeed, false];
  if (r.path === 1)
    return r.echo?.strong
      ? [T.relicStrong, 1, true]
      : r.t >= r.readyAt
        ? [T.relicReady, 1, true]
        : [
            T.seconds(Math.ceil(r.readyAt - r.t)),
            1 - (r.readyAt - r.t) / r.blockEvery,
            false,
          ];
  return [
    r.rank >= r.rankCap ? T.relicMost : T.relicRank(r.rank),
    r.rank / r.rankCap,
    !!r.marked,
  ];
}
function relicText() {
  const { name, line, woke } = T.relics[r.path],
    b = T.branches[r.path][r.branch];
  return `<section>${tool(r.path)} <strong>${name} · ${relicState()[0]}</strong><div>${line}</div><small>${r.woken ? T.wokeNow + woke : r.can("wake") ? T.wakesAt(time(C.wake)) + woke : ""}</small>${b ? `<div>${T.pause.pathName(b.name)}. ${b.line}</div>` : ""}</section>`;
}
function relicView() {
  const m = C.mirror,
    s = C.stamp;
  show(
    "info",
    `<article>${face(r.path)}${relicText()}<p>${
      [
        T.relicHow[0](r.furnaceNeed, 0, 0, 0, 0),
        T.relicHow[1](
          m.lag,
          m.swing,
          Math.round(m.level * 100),
          Math.round(r.blockEvery * 10) / 10,
          m.block,
        ),
        T.relicHow[2](s.every, Math.round(s.grow * 100), r.rankCap, 0, 0),
      ][r.path]
    }</p><p>${T.relicAlone}</p><button>${T.resume}</button></article>`,
    [play],
  );
}
function pause() {
  if (mode === "pause") return play();
  if (mode !== "play") return;
  show(
    "pause",
    `<article><h2>${T.pause.head(time(r.t))}</h2>
 <div class="who">${bust(r.path)}<div class="about">${build()}<div class="line">${r.stage ? nameOf(r.stage) + (r.stage.rank > 1 ? " · " + T.end.nextRank(r.stage.rank) : "") + [...r.stage.rules.map((v) => T.districts[v].law), ...T.ranks.slice(1, r.stage.rank).map((v) => "+ " + v)].map((v) => `<div>${v}</div>`).join("") : `${T.nights[r.tonight]?.name ?? ""}<div class="bad">▼ ${T.nights[r.tonight]?.bad ?? "-"}</div><div class="good">▲ ${T.nights[r.tonight]?.good ?? "-"}</div>`}</div>
 <div class="line">${T.stats.map((n, i) => n + ": " + (r.stats[i] ? T.pause.full : T.pause.empty)).join("<br>")}</div></div></div>
 <div class="scroll">${relicText()}<small>${T.pause.tap}</small>${r.skills
   .map(
     (s) =>
       `<details><summary>${icon(s.id)} ${T.levelN(T.skills[s.id][0], s.l)} · ${s.r.length ? T.runes[s.r[0]] : T.pause.noRune}${s.awake ? " · " + T.pause.awake : ""}</summary>${explain(s)}</details>`,
   )
   .join("")}</div>
 <div class="go"><button class="main">${T.resume}</button><button class="sub">${T.pause.words}</button><button class="sub">${T.hud.map}</button><button class="sub">${T.pause.settings}</button><button class="sub">${T.pause.leave}</button></div></article>`,
    [play, glossary, mapView, () => options(pauseBack), leave],
  );
}
function leave() {
  show(
    "info",
    `<article><h2>${T.pause.leaveHead}</h2><p>${T.pause.leaveLine}</p><div class="go"><button class="sub">${T.resume}</button><button class="main">${T.pause.leave}</button></div></article>`,
    [
      play,
      () => {
        r.cause = "left";
        r.attack = "";
        end();
      },
    ],
  );
}
// Every word the game uses for states, meetings and runes.
function glossary() {
  const row = (id: number, name: string, line: string) =>
    `<section>${icon(id)} <strong>${name}</strong><div>${line}</div></section>`;
  show(
    "words",
    `<article><h2>${T.words.head}</h2><div class="scroll">
 <h3>${T.words.states}</h3>${T.states.map((s, i) => row([15, 4, 10, 25][i], s.name, s.line)).join("")}
 <h3>${T.words.meet}</h3>${T.reactions.map((s, i) => row([15, 6, 1, 17, 6, 10][i], s.name, s.line)).join("")}
 <p>${T.words.rest(C.react.rest)}</p>
 <h3>${T.words.runes}</h3>${T.runes
   .map((name, i) =>
     row(
       12 + i,
       name,
       `${T.runeLines[i]}<br><small>${T.words.works}${T.skills
         .filter((_, k) => C.fits[k].includes(i))
         .map((s) => s[0])
         .join(", ")}<br>${T.words.others}${T.refuse[i]}</small>`,
     ),
   )
   .join("")}
 <h3>${T.words.night}</h3>
 <p>${(r.stage
   ? [
       r.can("wake") ? time(C.wake) + " " + T.words.wake : "",
       time(C.mini) + " " + (r.can("branch") ? T.words.slotPath : T.words.slot),
       r.can("awaken") ? time(C.awaken) + " " + T.words.awaken : "",
       r.stage.boss >= 0
         ? time(C.final) + " " + T.enemies[r.stage.boss]
         : time(C.duration) + " " + T.words.through,
     ]
   : [
       time(C.wake) + " " + T.words.wake,
       time(C.mini) + " " + T.words.clock,
       time(C.awaken) + " " + T.words.awaken,
       time(C.final) + " " + T.words.cabinet,
     ]
 )
   .filter(Boolean)
   .join("<br>")}</p>
 <h3>${T.words.danger}</h3>
 <p>${[T.words.list[0], T.words.giant[!r.stage ? "rune" : r.can("rune") ? "both" : "gear"], ...T.words.list.slice(1)].join("<br>")}</p></div>
 <button>${T.back}</button></article>`,
    [pauseBack],
  );
}
function pauseBack() {
  mode = "play";
  pause();
}
function options(back: () => void) {
  show(
    "settings",
    `<article><h2>${T.settings.head}</h2><div class="pref langs"><span>${T.settings.language}</span><button class="sub" aria-pressed="${save.lang === "en"}">${T.languages[0]}</button><button class="sub" aria-pressed="${save.lang === "th"}">${T.languages[1]}</button></div>${settings()}<div class="go"><button class="main">${T.back}</button></div></article>`,
    [
      ...(["en", "th"] as const).map((code) => () => {
        talk(code);
        options(back);
      }),
      back,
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
function mapView() {
  const e = C.map.stops[r.event];
  show(
    "map",
    r.stage
      ? `<article><h2>${T.chart.head}</h2>${chart(r, C.map.large)}<div>▲ ${T.chart.you}　♛ ${T.chart.boss}　▧ ${T.chart.crowd}　■ ${T.chart.drop}</div><p>${r.stage.rules.map((v) => T.districts[v].law).join("<br>") || T.chart.noRule}</p><button>${T.resume}</button></article>`
      : `<article><h2>${T.chart.head}</h2>${chart(r, C.map.large)}
 <div>▲ ${T.chart.you}　♛ ${T.chart.boss}　▧ ${T.chart.crowd}</div><div>◇ ${T.chart.gift}　◆ ${T.risk}</div>
 ${C.map.stops.map((_, i) => "<div>" + ["1", "2", "3"][i] + " " + T.stops[i] + ": " + reward(i) + "</div>").join("")}<div>◆ ${T.risk}: ${T.chart.risk} (${r.settled ? T.chart.used : r.risky ? T.chart.open : T.chart.opens(time(C.risk.start))})</div>
 <p>${e ? T.stops[r.event] + ": " + T.hud.ends(Math.ceil(e.start + C.map.duration - r.t)) : T.chart.optional}<br>${T.chart.stay(C.map.hold)}</p><button>${T.resume}</button></article>`,
    [play],
  );
}
function skillView(s: Skill) {
  show(
    "info",
    `<article>${explain(s)}<p>${T.pause.attack(Math.round(profile(s).damage * (1 + r.stats[0] * C.powerStep)))}</p>${s.r.length ? "" : `<div class="fitsList">${T.runes.map((n, i) => `<div class="${refusal(s, i) ? "no" : "yes"}">${icon(12 + i)} ${n}: ${refusal(s, i) || T.fits[s.id][i]}</div>`).join("")}</div>`}<button>${T.resume}</button></article>`,
    [play],
  );
}
// Who or what struck last.
const whoHit = () =>
  r.source < 0 ? T.street[-r.source - 1] : T.enemies[r.source];
function end() {
  r.lootStep(0, true);
  const win = r.won && !r.cause,
    { stage: here } = r,
    rows = r.skills.map(
      (s) => [T.skills[s.id][0], s.damage] as [string, number],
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
  const why = win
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
    actions: (() => void)[],
    buttons: string,
    fresh = false;
  if (here) {
    bank();
    const got = saves.settle(save, here, r.path, {
      t: Math.min(r.t, C.duration),
      won: win,
      purse: r.purse,
      power: strongest,
      left: Math.max(0, (100 * r.hp) / r.full),
    });
    const done = win ? saves.fulfil(save, here, (t) => r.fulfilled(t)) : [];
    const items = r.found.filter((i) => saves.piece(save, i.id)),
      melted = r.found.length - items.length;
    if (got.first) {
      const gift = gear.make(here.lv, here.luck, here.boss >= 0 ? 2 : 1);
      saves.stow(save, gift);
      items.push(gift);
    }
    fresh = got.record;
    kept = `<div class="kept"><div>${T.end.got} ${thing("coin")} +${got.coins} ${thing("scrap")} +${got.scrap + bits}${got.rate < 1 ? ` <small>${T.end.cut(Math.round(got.rate * 100))}</small>` : ""}</div><div class="row">${items
      .slice(0, 7)
      .map(
        (i) =>
          `<span class="frame r${i.rarity}" title="${gear.title(i)}">${hub.itemIcon(i)}<small style="color:${gear.rarities[i.rarity].color}">${gear.rarities[i.rarity].shape}</small></span>`,
      )
      .join(
        "",
      )}${items.length > 7 ? `<span>+${items.length - 7}</span>` : ""}</div>${done.map((v) => `<div class="good">✓ ${v.text} ${thing("coin")} +${v.coins}${v.night >= 0 ? `<br>${T.end.night(T.nights[v.night].name)}` : ""}</div>`).join("")}${learned.map((c) => `<div class="good">${T.end.memory(T.memories[c].name)}</div>`).join("")}${melted ? `<small>${T.end.melted(melted)}</small>` : ""}</div>`;
    const next = stage(here.level + 1),
      again = () => {
        going = here;
        start(r.path, save.begin[r.path]);
      },
      story = here.rank === 1,
      higher = here.rank < ranks.length,
      onward = win && (story || higher);
    buttons = `<button class="sub">${T.end.stages}</button><button class="sub">${T.end.gear}</button>${onward ? `<button class="sub">${T.again}</button>` : ""}<button class="main">${onward ? (story ? T.end.nextStage(next.floor ? T.floor(next.floor) : next.key) : T.end.nextRank(here.rank + 1)) : T.again} ›</button>`;
    actions = [
      () => hub.map(Math.min(here.level, saves.reached(save))),
      () => hub.gearView(0, "", () => hub.map()),
      ...(onward
        ? [again, () => hub.map(story ? next.level : here.level)]
        : [again]),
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
    kept = `<div class="kept">${T.end.got} ${thing("coin")} +${purse} · <small>${T.end.total(save.coins)}</small></div>`;
    buttons = `<button class="sub">${T.end.home}</button><button class="sub">${T.end.trade}</button><button class="main">${T.again} ›</button>`;
    actions = [
      home,
      () => trade(),
      () => {
        going = undefined;
        start(r.path, save.begin[r.path]);
      },
    ];
  }
  saves.keep(save);
  const card = () => {
    show(
      "end",
      `<article><h2>${win ? (here ? T.end.clear : T.end.dawn) : T.end.lost}</h2>
 <div class="who">${(here ? face : bust)(r.path, win ? "calm" : "hurt")}<div class="about">${here ? `<div class="build"><strong>${nameOf(here)}${here.rank > 1 ? "<br>" + T.end.nextRank(here.rank) : ""}</strong></div>` : build(true)}
 <div class="line">${why}</div>
 <div class="line">${time(r.t)} · ${T.hud.level(r.level)}<br>${T.end.kills(r.kills)}</div>${fresh ? `<div class="good">${T.end.record}</div>` : ""}</div></div>
 ${kept}
 <div class="damage">${T.end.damage}</div><div class="bars">${rows
   .slice(0, 6)
   .filter(([, n]) => n > 0)
   .map(
     ([name, n]) =>
       `<div style="--n:${n / rows[0][1]}"><span>${name}</span><b>${Math.round((100 * n) / total)}%</b></div>`,
   )
   .join("")}</div>
 ${here ? hub.goalList(1) : ""}
 <div class="go">${buttons}</div></article>`,
      actions,
    );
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
      first,
    );
  else first();
}
const gauge = document.createElement("div");
gauge.id = "gauge";
gauge.hidden = true;
gauge.innerHTML =
  '<span></span><div role="progressbar" ><div></div></div><output></output>';
document.body.append(gauge);
const track = gauge.querySelector("div")!,
  fill = track.querySelector("div")!;
function updateGauge(full = false) {
  const fraction = full ? 1 : r.xp / r.needed;
  gauge.classList.toggle("near", fraction >= C.xp.near);
  gauge.classList.toggle("full", full);
  gauge.querySelector("span")!.textContent = T.hud.level(r.level);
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
  '<button id="pause"></button><aside></aside><div id="goal"></div><button id="mini"></button><button id="relic" hidden></button><div id="alerts"></div><div id="point"></div><div id="tags"></div><div id="guide"></div><div id="banner"></div><nav></nav>';
const el = (id: string) => document.getElementById(id)!;
// Words that are only written once. Again whenever the language changes.
function dub() {
  document.documentElement.lang = T.code;
  document.title = T.title;
  el("pause").textContent = T.hud.pause;
  el("mini").setAttribute("aria-label", T.hud.openMap);
  hud.querySelector<HTMLElement>("nav")!.dataset.tip = T.hud.tapSkill;
  track.setAttribute("aria-label", T.hud.sparksBar);
  skillKey = "";
  mapAt = -1;
}
el("pause").onclick = pause;
el("mini").onclick = mapView;
el("relic").onclick = relicView;
// What just became stronger, in two short lines.
function flareText(key: string) {
  const b = T.branches[r.path][r.branch],
    s = r.awakened,
    [name, line] = {
      wake: [T.hud.awake(T.relics[r.path].name), T.relics[r.path].woke],
      branch: [b?.name, b?.line],
      awaken: s ? T.awakenings[s.id] : ["", ""],
      cap: T.hud.cap,
    }[key]!;
  return `<strong>${name}</strong><div>${line}</div>`;
}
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
  const [goal, deadline] = r.stage
    ? r.stage.boss >= 0 && !r.final
      ? ([T.hud.bossIn, C.final] as const)
      : ([r.stage.boss >= 0 ? T.hud.beatIn : T.hud.dawnIn, C.duration] as const)
    : !r.woken
      ? ([T.hud.wakesIn(T.relics[r.path].name), C.wake] as const)
      : !r.mini
        ? ([T.hud.clockIn, C.mini] as const)
        : !r.final
          ? r.t < C.awaken
            ? ([T.hud.awakenIn, C.awaken] as const)
            : ([T.hud.cabinetIn, C.final] as const)
          : ([T.hud.dawnIn, C.duration] as const);
  const line = `${icon(21, 22)} ${T.hud.health} ${Math.min(Math.ceil(r.hp), Math.round(r.full))}/${Math.round(r.full)}　${icon(22, 22)} ${time(r.t)}<meter min="0" max="${Math.round(r.full)}" value="${Math.ceil(r.hp)}"></meter>`;
  const a = hud.querySelector("aside")!;
  if (a.dataset.last !== line) {
    a.innerHTML = line;
    a.dataset.last = line;
  }
  el("goal").textContent =
    (boss
      ? T.enemies[boss.id] +
        " · " +
        (r.stage
          ? Math.ceil((100 * boss.hp) / (boss.most ?? boss.hp)) + "%"
          : Math.ceil(boss.hp)) +
        (boss.doors ? " · " + T.hud.doors(boss.doors) : "") +
        "\n"
      : "") + T.hud.left(goal, time(Math.ceil(deadline - r.t)));
  if (mapAt < 0 || r.t - mapAt > 0.14) {
    el("mini").innerHTML = chart(r, C.map.mini) + T.hud.map;
    el("point").innerHTML = pointers(r);
    mapAt = r.t;
  }
  const shielded = r.echo?.strong,
    hit =
      r.immune > r.t &&
      !shielded &&
      r.source > -9 &&
      r.t - r.guarded > C.iframes;
  el("alerts").innerHTML =
    (r.ward > r.t
      ? "<div>" + T.hud.shield(Math.ceil(r.ward - r.t)) + "</div>"
      : "") +
    (shielded ? "<div>" + T.hud.blocked + "</div>" : "") +
    (hit
      ? '<div class="red">' +
        T.hud.hit(
          whoHit(),
          r.attack ? T.attacks[r.attack] : "",
          T.directions[r.direction],
        ) +
        "</div>"
      : "") +
    (r.tram && r.t < r.tram.end
      ? `<div class="red">⚠ ${T.hud.tram}</div>`
      : r.steam || r.vents.length
        ? `<div class="red">⚠ ${T.hud.steam}</div>`
        : boss
          ? `<div class="red">⚠ ${T.hud.blast}</div>`
          : stop
            ? "<div>◇ " +
              T.stops[r.event] +
              " · " +
              (r.hold
                ? T.hud.stay((C.map.hold - r.hold).toFixed(1))
                : T.hud.ends(Math.ceil(stop.start + C.map.duration - r.t))) +
              "<br>" +
              reward(r.event) +
              "</div>"
            : r.risky
              ? "<div>◆ " +
                T.risk +
                "<br>" +
                (r.hold
                  ? T.hud.stay((C.map.hold - r.hold).toFixed(1))
                  : T.hud.ends(
                      Math.ceil(C.risk.start + C.map.duration - r.t),
                    )) +
                "</div>"
              : r.until > r.t
                ? "<div>" + icon(23, 24) + r.message + "</div>"
                : "");
  const thing = el("relic");
  thing.hidden = false;
  {
    const [text, share, lit] = relicState(),
      key = r.path + text + share.toFixed(2) + lit + r.woken;
    if (thing.dataset.key !== key) {
      thing.dataset.key = key;
      thing.className =
        ["sooty", "glass", "wax"][r.path] +
        (lit ? " lit" : "") +
        (r.woken ? " woke" : "");
      thing.setAttribute("aria-label", T.relics[r.path].name + " " + text);
      thing.innerHTML = `<span class="dial" style="--share:${share}">${tool(r.path)}</span><span>${text}</span>`;
    }
  }
  const f = r.flare && r.t - r.flare.at < 2.8 ? r.flare.key : "";
  if (el("banner").dataset.key !== f) {
    el("banner").dataset.key = f;
    el("banner").innerHTML = f ? flareText(f) : "";
  }
  if (tutorial && r.t >= r.tipUntil) {
    if (
      (step === 0 && (r.moving || r.t > 4)) ||
      (step === 1 && r.kills && r.t > stamp + 2) ||
      (step === 2 && r.collected && r.t > stamp + 1.7) ||
      (step === 3 && r.t > stamp + 1.8)
    ) {
      step++;
      stamp = r.t;
    }
    const text = T.hud.guide[step];
    if (el("guide").dataset.tip !== text) {
      el("guide").dataset.tip = text;
      el("guide").innerHTML = text + ` <button>${T.hud.skip}</button>`;
      el("guide").querySelector("button")!.onclick = () => (tutorial = false);
    }
  } else {
    // First sight of an attack or an object: one line, a few seconds.
    const tip = r.t < r.tipUntil ? r.tip : "";
    if (el("guide").dataset.tip !== tip) {
      el("guide").dataset.tip = tip;
      el("guide").textContent = tip;
    }
  }
  const key = JSON.stringify(r.skills.map((s) => [s.id, s.l, s.r, s.awake]));
  const nav = hud.querySelector("nav")!;
  if (skillKey !== key) {
    skillKey = key;
    nav.innerHTML = r.skills
      .map(
        (s) =>
          `<button class="${s.awake ? "awake" : ""}" aria-label="${T.hud.skill(T.skills[s.id][0])}">${icon(s.id, 48)}<span class="sockets">${Array.from({ length: C.sockets }, (_, i) => (s.r[i] != null ? icon(12 + s.r[i]) : "◇")).join("")}</span><span class="cool"></span></button>`,
      )
      .join("");
    nav
      .querySelectorAll("button")
      .forEach((b, i) => (b.onclick = () => skillView(r.skills[i])));
  }
  nav
    .querySelectorAll<HTMLElement>(".cool")
    .forEach(
      (v, i) =>
        (v.style.width =
          100 *
            Math.max(0, (r.skills[i].next - r.t) / r.interval(r.skills[i])) +
          "%"),
    );
  const tags = r.labels.filter((m) => m.until - C.firstUse <= r.t),
    spot = (m: { x: number; y: number }) => [
      Math.max(70, Math.min(innerWidth - 70, innerWidth / 2 + m.x - r.p.x)),
      Math.max(
        290,
        Math.min(innerHeight - 240, innerHeight / 2 + m.y - r.p.y - 44),
      ),
    ];
  el("tags").innerHTML = tags
    .map((m, i) => {
      let [x, y] = spot(m);
      if (i) {
        const [a, b] = spot(tags[0]);
        if (Math.abs(x - a) < 130 && Math.abs(y - b) < 38) y = b + 38;
      }
      return `<span style="left:${x}px;top:${y}px">${m.text}</span>`;
    })
    .join("");
  if (was !== r.collected) {
    was = r.collected;
  }
}
const backButton = () =>
  [...main.querySelectorAll<HTMLElement>(".go button")].find(
    (b) => b.textContent === T.back,
  );
onkeydown = (e) => {
  if (e.target instanceof HTMLTextAreaElement) return;
  keys.add(e.code);
  if (e.code === "Escape" && !e.repeat) {
    if (["info", "map"].includes(mode)) play();
    else if (mode === "words") pauseBack();
    else if (["trade", "shop"].includes(mode))
      mode === "shop" ? trade() : home();
    // Every other screen's last button goes back or keeps things as they are.
    else if (["city", "gear", "memories", "saves", "smith"].includes(mode))
      mode === "city" ? home() : backButton()?.click();
    else if (mode === "party" || mode === "versus")
      main.querySelector<HTMLElement>("button")?.click();
    else if (mode === "settings") backButton()?.click();
    else pause();
  }
};
onkeyup = (e) => keys.delete(e.code);
// Leaving the tab or closing it pauses and stores the stage as it stands.
const away = () => {
  keys.clear();
  if (mode === "play") {
    bank();
    pause();
  }
};
document.addEventListener("visibilitychange", () => document.hidden && away());
addEventListener("pagehide", () => {
  if (r.stage && inRun.includes(mode)) bank();
});
onblur = () => {
  keys.clear();
  if (mode === "play") pause();
};
onpointerdown = (e) => {
  if (mode === "play" && e.target instanceof HTMLCanvasElement)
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
  const giant = r.mobs.some((m) => isBoss(m.id));
  if (giant && !bossHere) feel.sound.play("arrival");
  if (!giant && bossHere && !r.cause) feel.sound.play("defeat");
  bossHere = giant;
  if (old > r.hp) feel.sound.play("hurt");
  if (r.found.length > stowed || r.memos.length) bank();
  if (r.cause) {
    r.fallAt = r.t;
    mode = "fall";
    setTimeout(end, prefs.quiet ? 0 : 480);
  } else if (r.done) end();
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
      },
      prefs.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 390,
    );
  } else offer();
}
feel.tune();
dub();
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
    home();
    document.body.dataset.ready = "1";
    this.events.on("update", (time: number, ms: number) => {
      const g = texture.context,
        w = g.canvas.width,
        h = g.canvas.height;
      if (mode === "title") title(g, w, h, time / 1000);
      else if (mode === "play") {
        for (let i = 0; i < speed && mode === "play"; i++)
          tick(Math.min(ms / 1000, 0.05));
        if (mode === "play") status();
        field(g, w, h, r);
        if (drag) {
          g.strokeStyle = "#ffce78";
          g.lineWidth = 3;
          g.beginPath();
          g.arc(drag[0], drag[1], 42, 0, 7);
          g.stroke();
        }
      } else if (mode === "fall") {
        r.fallAt -= ms / 1000;
        field(g, w, h, r);
      } else return;
      texture.refresh();
    });
  }
}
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
      new Phaser.Game({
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
