// Screens between runs: town map, gear, forge, option lines, memory cards and
// save tools. main.ts hands over the few things these need. Every screen shows
// one decision. Its details button opens the sentences.
import { shared, skillsOf } from "./trades.ts";
import { C } from "./config.ts";
import * as gear from "./gear.ts";
import * as saves from "./save.ts";
import { T } from "./words.ts";
import {
  icon,
  skillArt,
  tool,
  thing,
  memoryArt,
  face,
  figure,
} from "./instrument.ts";
import {
  districts,
  keyOf,
  levelOf,
  ranks,
  nameOf,
  stage,
  star,
  taskOf,
  town,
  type Stage,
} from "./stages.ts";
import { bodies } from "./art.ts";
import { build as paintTown, town as drawTown } from "./town.ts";
import {
  bar,
  chip,
  fresh,
  ic,
  info,
  markIcon,
  named,
  pips,
  row,
  sign,
  sr,
  tap,
  tile,
  traitIcon,
  type Act,
} from "./kit.ts";
export type Desk = {
  save: saves.Save;
  show: (mode: string, html: string, actions: Act[]) => void;
  tune: (key: string) => void;
  home: Act;
  // Starts a stage, or lets the player choose a trade for it first.
  enter: (s: Stage) => void;
  choose: (s: Stage) => void;
};
let d: Desk;
export const open = (desk: Desk) => (d = desk);
const keep = () => saves.keep(d.save);
export const money = (s = d.save) =>
  chip(thing("coin"), s.coins, T.coins("")) +
  chip(thing("scrap"), s.scrap, T.scrap(""));
export const itemIcon = (i: gear.Item, scale = 1) =>
  thing(
    i.own >= 0 ? "own" + i.own : ["tool", "coat", "charm"][i.slot] + i.kind,
    scale,
  );
export const itemName = (i: gear.Item) =>
  `${gear.title(i)}, ${T.rarities[i.rarity]}`;
export const frame = (i: gear.Item, scale = 2) =>
  `<span data-hold="item:${i.id}" class="frame r${i.rarity} ${i.plus >= 7 ? "top" : i.plus >= 4 ? "hot" : ""}">${itemIcon(i, scale)}${i.plus ? `<span class="tag">+${i.plus}</span>` : ""}</span>`;
// One picture for each main number, the same on every gear screen. The third is
// the object of the trade that wears it.
const effectIcon = (slot: number) =>
  slot === 2
    ? tool(d.save.last)
    : sign(["number.damage", "number.health"][slot], 32);
const unit = (slot: number) => (slot === 1 ? "" : "%");
const gain = (i: gear.Item | undefined, slot = i!.slot, plus = i?.plus) =>
  "+" + gear.adds(i, plus) + unit(slot);
// A piece and what it adds, for lists of things just found.
export const prize = (i: gear.Item) =>
  `<span class="prize">${frame(i)}<span class="chip">${effectIcon(i.slot)}<span>${gain(i)}</span></span>${sr(`${itemName(i)}, ${T.gear.effects[i.slot]} ${gain(i)}`)}</span>`;
export const prizeLine = (i: gear.Item) =>
  `${T.gear.effects[i.slot]} ${gain(i)}`;
// Up or down by arrow and sign, never by colour alone.
const signed = (n: number, after = "") =>
  (n > 0 ? "+" : "−") + Math.round(Math.abs(n) * 10) / 10 + after;
const delta = (up: number, text: string) =>
  up
    ? `<span class="chip delta">${ic(up > 0 ? "up" : "down", 16, up > 0 ? "good" : "less")}<span>${text}</span></span>`
    : `<span class="chip delta">=</span>`;
// One trait, special part, forge mark or memory: how it looks, what it is
// called, its number and its full sentence.
type Part = {
  icon: string;
  name: string;
  value: string;
  // What it asks for, or why it does nothing.
  sub: string;
  full: string;
  // Another worn piece gives more of the same, so this one does nothing.
  idle?: boolean;
};
function part(what: gear.Fact["what"], k: number, v: number): Part {
  if (what === "line")
    return {
      icon: traitIcon(k),
      name: T.brief.traits[k],
      value: gear.every(k)
        ? "1/" + v
        : k < 3
          ? "×" + v
          : k === 6
            ? String(v)
            : k === 7
              ? T.seconds(v)
              : v + "%",
      sub: T.gear.cost[k] ?? "",
      full: T.traits[k].say(String(v)),
    };
  if (what === "mark")
    return {
      // Not the tool from the slot sign: that one stands for skill damage.
      icon: k ? markIcon(k, 32) : ic("blade", 28),
      name: T.marks[k].name,
      value:
        k === 1 ? T.seconds(C.worn.guard[v - 1]) : "×" + (k ? v * 2 - 1 : v),
      sub: "",
      full: T.marks[k][4] + (v > 1 ? "<br>" + T.marks[k][7] : ""),
    };
  if (what === "card")
    return {
      icon: thing("memory"),
      name: T.memories[k].name,
      value: "",
      sub: "",
      full: T.memories[k].act,
    };
  const o = gear.owns[k],
    works = o.trade === d.save.last,
    act = `${gear.ownOf(k)} ${T.owns[k].act}`;
  return {
    icon: o.skill < 0 ? tool(o.trade) : skillArt(o.skill),
    name: works ? gear.ownOf(k) : T.gear.trait,
    value: "",
    sub: works ? T.owns[k].act : T.gear.off(T.trades[o.trade]),
    full: act + (works ? "" : "<br>" + T.ownOnly(T.trades[o.trade])),
  };
}
const partText = (p: Part) =>
  `<span class="say"><span>${p.name}</span>${p.sub ? `<span class="sub">${p.sub}</span>` : ""}</span>`;
const partInfo = (p: Part, back: Act) => () =>
  info(p.name, row(p.icon, p.name, p.full), back);
const slotSign = (x: number) =>
  sign("slot." + ["tool", "coat", "charm"][x], 16);
// The worn piece in another slot that makes this line of a worn piece idle.
function other(i: gear.Item, l: gear.Line) {
  const k = saves.kit(d.save),
    slot = gear.giver(k, l.k);
  if (k.worn[i.slot] !== i || slot === i.slot) return;
  return {
    slot,
    text: T.gear.gives(T.slots[slot], part("line", l.k, k.lines[l.k]).value),
  };
}
// What a piece brings besides its main number.
const partsOf = (i: gear.Item): Part[] => [
  ...(i.own >= 0 ? [part("own", i.own, 1)] : []),
  ...i.lines.map((l) => {
    const p = part("line", l.k, gear.kinds[l.k].values[l.v]),
      g = other(i, l);
    if (!g) return p;
    return {
      ...p,
      sub: `<span class="from">${slotSign(g.slot)}${g.text}</span>`,
      full: `${p.full}<br>${g.text}`,
      idle: true,
    };
  }),
  ...(gear.mark(i) ? [part("mark", i.slot, gear.mark(i))] : []),
  ...(i.card >= 0 ? [part("card", i.card, 1)] : []),
];
// The same piece in full sentences, for the details view.
export function itemBody(i: gear.Item) {
  const o = gear.owns[i.own],
    mark = T.marks[i.slot];
  return (
    row(frame(i, 1), itemName(i), `${T.slotLines[i.slot]} ${gain(i)}`) +
    (o
      ? row(
          tool(o.trade),
          T.owns[i.own].name,
          `${gear.ownOf(i.own)} ${T.owns[i.own].act}${o.trade === d.save.last ? "" : "<br>" + T.ownOnly(T.trades[o.trade])}`,
        )
      : "") +
    i.lines
      .map((l) =>
        row(
          traitIcon(l.k),
          `${T.traits[l.k].name} · ${T.sizes[l.v]}`,
          gear.lineText(l) + (other(i, l) ? "<br>" + other(i, l)!.text : ""),
        ),
      )
      .join("") +
    row(
      markIcon(i.slot, 32),
      `+4 ${mark.name}`,
      `${mark[4]}<br>+7: ${mark[7]}`,
    ) +
    (i.card >= 0
      ? row(thing("memory"), T.memories[i.card].name, T.memories[i.card].act)
      : "")
  );
}
export const goalList = (most: number) =>
  saves
    .goals(d.save, most)
    .map((g) =>
      row(
        sign("number.goal"),
        g.text,
        `${g.share >= 1 ? T.goals.ready : `${Math.min(g.now, g.need)}/${g.need}`}<div class="fill" style="--n:${g.share}"></div>`,
      ),
    )
    .join("");
const clock = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
// ---- Town map
// Where the five stages stand along the street, in per cent, bottom to top.
const stops = [
  [24, 84],
  [70, 70],
  [30, 53],
  [73, 37],
  [40, 17],
];
const laws = ["law.lamp", "law.steam", "law.tram"],
  twists = [
    "",
    "rank.twins",
    "rank.doubleStrike",
    "rank.visitor",
    "rank.visitingBoss",
  ];
// Without a level the whole street is shown. With one, its sheet opens.
export function map(level?: number, wish = 0, opened = level !== undefined) {
  const s = d.save,
    top = Math.min(saves.reached(s), 1e4),
    at = level ?? top,
    deep = at >= town,
    area = deep ? 3 : Math.floor(at / 5),
    from = deep ? Math.max(town, at - 2) : area * 5,
    list = Array.from({ length: 5 }, (_, i) => from + i),
    place = deep ? T.deep : T.districts[area],
    won = (n: number) =>
      deep
        ? Number(saves.cleared(s, stage(n).key))
        : saves.rankOpen(s, n) -
          Number(!saves.cleared(s, stage(n, ranks.length).key)),
    nodes = list
      .map((n, i) => {
        const v = stage(n),
          done = won(n),
          [x, y] = stops[i];
        return `<button class="node ${v.boss >= 0 ? "boss" : ""} ${done ? "done" : n === top ? "next" : ""}" style="left:${x}%;top:${y}%" aria-pressed="${opened && n === at}" ${n <= top ? "" : "disabled"} aria-label="${nameOf(v)}">${v.boss >= 0 ? figure(bodies[v.boss]) : n > top ? sign("action.lock") : v.floor || v.key}${done && !deep ? pips(done, ranks.length) : ""}</button>`;
      })
      .join(""),
    road = (a: number, b: number, look: string) =>
      `<path class="${look}" d="M${stops
        .slice(a, b + 1)
        .map((p) => p.join(" "))
        .join("L")}"/>`,
    walked = Math.max(0, Math.min(4, top - from)),
    sheet = opened ? sheetOf(at, wish) : undefined;
  d.show(
    "city",
    `<article>${bar(place.name, true, true, sheet?.news)}
<div class="street"><canvas></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${road(walked, 4, "")}${road(0, walked, "walked")}</svg>${nodes}</div>
${
  sheet
    ? sheet.html
    : `<div class="tabs">${[...T.districts.map((v) => v.name), T.deep.name]
        .map(
          (n, i) =>
            `<button aria-pressed="${i === area}" aria-label="${top >= i * 5 ? n : T.map.closed}" ${top >= i * 5 ? "" : "disabled"}>${top < i * 5 ? sign("action.lock") : i < 3 ? figure(bodies[[0, 6, 7][i]]) : ic("steam", 32)}</button>`,
        )
        .join("")}</div>`
}</article>`,
    [
      () => (opened ? map(at, 0, false) : d.home()),
      () =>
        sheet
          ? info(nameOf(sheet.st), sheet.more, () => map(at, sheet.st.rank))
          : info(
              place.name,
              row(sign("action.map"), "", place.line) +
                (deep ? "" : row(sign(laws[area]), "", T.districts[area].law)),
              () => map(at, 0, false),
            ),
      ...list.map((n) => () => map(n)),
      ...(sheet
        ? sheet.acts
        : [0, 1, 2, 3].map(
            (i) => () =>
              map(
                Math.max(i * 5, Math.min(top, i === 3 ? 1e4 : i * 5 + 4)),
                0,
                false,
              ),
          )),
    ],
  );
  // The real street of that district, seen from above, under the stages.
  const canvas = document.querySelector<HTMLCanvasElement>(".street canvas")!,
    g = canvas.getContext("2d")!;
  // Again whenever its place has another size, as when the phone is turned.
  const paint = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || (canvas.width === width && canvas.height === height)) return;
    canvas.width = width;
    canvas.height = height;
    paintTown(deep ? stage(at).look : area);
    drawTown(g, 0, -60, canvas.width, canvas.height);
    const dusk = g.createLinearGradient(0, 0, 0, height),
      // The part not reached yet lies under fog.
      edge = Math.max(0.02, Math.min(0.98, (stops[walked][1] - 12) / 100));
    dusk.addColorStop(0, walked < 4 ? "#0b1520d0" : "#0b152055");
    dusk.addColorStop(edge, walked < 4 ? "#0b1520a0" : "#0b152055");
    dusk.addColorStop(Math.min(1, edge + 0.14), "#0b152040");
    dusk.addColorStop(1, "#0b152055");
    g.fillStyle = dusk;
    g.fillRect(0, 0, width, height);
  };
  paint();
  new ResizeObserver(paint).observe(canvas);
}
// Everything about one stage: what waits, how hard, what it pays, and Enter.
function sheetOf(level: number, wish: number) {
  const s = d.save,
    deep = level >= town,
    high = deep ? 1 : saves.rankOpen(s, level),
    // A cleared stage opens on the highest fog level there is to win.
    rank = Math.min(high, wish || high),
    st = stage(level, rank),
    beaten = !deep && high > 1,
    mine = gear.power(saves.kit(s)),
    rate = saves.worthwhile(s, st, mine),
    pay = saves.reward(s, st, {
      t: st.minutes * 60,
      won: true,
      purse: 0,
      power: mine,
    }),
    best = s.stages[st.key],
    ratio = mine / st.power,
    feel = ratio < 0.8 ? 0 : ratio < 0.93 ? 1 : 2,
    known = star(level),
    share = gear.starOdds(st.rank),
    odds = gear.rarityOdds(st.lv, st.luck),
    percent = (n: number) => Math.round(n * 100) + "%",
    cards = [...new Set([...st.foes.map(([id]) => id), st.boss])].filter(
      (id) => id >= 0 && gear.memories[id] && !s.memories.includes(id),
    ),
    first = !beaten && !deep && !s.veteran,
    goal =
      st.boss >= 0 ? T.map.beat(T.enemies[st.boss]) : T.map.last(st.minutes);
  const news = (first && st.ideas.length > 0) || (beaten && rank === high),
    done = (t: string) => s.tasks.includes(keyOf(level) + ":" + t);
  const html = `<div class="sheet">
<div class="split"><strong class="huge">${st.floor || st.key.replace(/r\d$/, "")}</strong><span class="chip">${st.boss >= 0 ? figure(bodies[st.boss]) + sr(goal) : sign("number.time") + `<span>${clock(st.minutes * 60)}</span>` + sr(goal)}</span>${
    deep
      ? "<span></span>"
      : `<div class="tasks">${taskOf(level)
          .map(
            (t) =>
              `<span data-hold="text:${T.tasks[t]}" class="mark ${done(t) ? "done" : ""}">${sign("task." + t)}${done(t) ? `<span class="tick">${ic("check", 20, "good")}</span>` : ""}${sr(T.tasks[t])}</span>`,
          )
          .join("")}</div>`
  }</div>
${
  // What the two marks mean, said for a moment the first few times.
  deep || !taskOf(level).some((t) => !done(t) && fresh("task." + t))
    ? ""
    : `<div class="whisper" aria-hidden="true">${taskOf(level)
        .map(
          (t) => `<span class="chip">${sign("task." + t)}${T.tasks[t]}</span>`,
        )
        .join("")}</div>`
}
<div class="line foes">${st.foes.map(([id]) => `<span data-hold="text:${T.enemies[id]}">${figure(bodies[id])}${sr(T.enemies[id])}</span>`).join("")}</div>
${
  beaten
    ? `<div class="ranks">${ic("steam", 32)}${ranks
        .map(
          (_, i) =>
            `<button aria-label="${T.end.nextRank(i + 1)}" aria-pressed="${i + 1 === rank}" ${i === high - 1 && i && !saves.cleared(s, stage(level, i + 1).key) && (s.stages[stage(level, i).key]?.left ?? 0) > 80 ? 'class="glow"' : ""} ${i < high ? "" : "disabled"}>${i < high ? i + 1 : ic("lock", 20)}</button>`,
        )
        .join("")}</div>`
    : ""
}
<div class="need ${["over", "hard", ""][feel]}" style="--n:${Math.min(1, ratio)}">${ic(["giant", "warn", "check"][feel])}<span aria-hidden="true">${mine} / ${st.power}</span>${sr(`${T.map.yours} ${mine}. ${T.map.asks(st.power)}, ${T.map.feel[feel]}`)}</div>
<div class="chips">${pay.first ? chip(ic("gift", 32), "+1", T.map.first) : deep ? "" : chip(thing("own" + known.own), percent(share.own), T.owns[known.own].name)}${chip(thing("coin"), pay.coins, T.map.pays)}${rate < 1 ? chip(ic("down", 24, "bad"), percent(rate), T.map.tooStrong(percent(rate))) : ""}</div>
<div class="go"><button class="who" aria-label="${T.trades[s.last]}. ${T.trade.change}">${face(s.last)}<span>${T.trades[s.last]}</span>${ic("swap")}</button><button class="main">${T.map.enter}</button></div></div>`;
  const more =
    st.rules.map((r) => row(sign(laws[r]), "", T.districts[r].law)).join("") +
    T.ranks
      .slice(1, st.rank)
      .map((v, i) => row(sign(twists[i + 1]), T.end.nextRank(i + 2), v))
      .join("") +
    st.ideas
      .map((i) => row(ic("spark", 32), T.ideas[i][0], T.ideas[i][1]))
      .join("") +
    row(sign("number.goal"), "", goal) +
    row(
      sign("number.power"),
      T.map.feel[feel],
      `${T.map.yours} ${mine}. ${T.map.asks(st.power)}.${rate < 1 ? " " + T.map.tooStrong(percent(rate)) + ". " + (high > rank ? T.map.fullAt(high) : "") : ""}`,
    ) +
    row(
      sign("number.dropChance"),
      T.map.odds,
      gear.rarities
        .map((_, i) => `${T.rarities[i]} ${percent(odds[i])}`)
        .join("<br>"),
    ) +
    (deep
      ? ""
      : row(
          thing("own" + known.own),
          `${T.map.star}: ${T.owns[known.own].name}`,
          `${T.trades[known.trade]}. ${gear.ownOf(known.own)}, ${percent(share.own)}`,
        ) +
        row(
          traitIcon(known.line),
          T.map.trait(T.traits[known.line].name),
          percent(share.line),
        ) +
        (cards.length
          ? row(
              thing("memory"),
              T.memory.head,
              cards.map((id) => T.memories[id].name).join("<br>"),
            )
          : "") +
        taskOf(level)
          .map((t) =>
            row(
              sign("task." + t),
              T.tasks[t],
              done(t) ? T.map.cleared : `+${T.coins(40 + 6 * level)}`,
            ),
          )
          .join("")) +
    row(
      sign("number.time"),
      "",
      best
        ? best.wins
          ? T.map.best(best.wins, best.tries, best.left)
          : T.map.tried(best.tries, clock(best.time))
        : T.map.never,
    );
  return {
    st,
    html,
    more,
    news,
    acts: [
      ...(beaten ? ranks.map((_, i) => () => map(level, i + 1)) : []),
      () => d.choose(st),
      // A stage never tried always asks who goes. After that it is one tap.
      () => (s.picked && best ? d.enter(st) : d.choose(st)),
    ],
  };
}
// ---- Gear
export function gearView(slot = 0, note = "", back: Act = d.home) {
  const s = d.save,
    k = saves.kit(s),
    worn = saves.wornBy(s),
    i = worn[slot],
    top = saves.reached(s),
    smith = (s.veteran || top > 2) && !!i,
    memo = (s.veteran || top > 3) && s.memories.length > 0 && !!i,
    swap = s.veteran || top > 7,
    deep = saves.depth(s),
    cost = gear.buildPrice(deep),
    bag = s.items
      .filter((v) => v.slot === slot && v !== i)
      .sort((a, b) => gear.share(b) - gear.share(a)),
    junk = bag.filter((v) => gear.spare(i, v)),
    parts = i ? partsOf(i) : [],
    here = (text = "") => gearView(slot, text, back);
  const build = () => {
    const v = gear.build(s, slot, deep);
    if (!v) return here();
    saves.stow(s, v);
    keep();
    d.tune("gear");
    here(T.gear.got(gear.title(v)));
  };
  const clear = () => {
    const before = [s.coins, s.scrap];
    for (const v of junk) {
      // A card is never lost with its piece.
      v.card = -1;
      saves.scrap(s, v.id);
    }
    keep();
    here(T.gear.scrapped(s.scrap - before[1], s.coins - before[0]));
  };
  // A piece in the bag: its own main number, and that against the worn one.
  const loot = (v: gear.Item, tag = "button") => {
    const n = gear.adds(v) - gear.adds(i),
      by = signed(n, unit(slot)),
      more = gear.brings(k, v),
      closed = s.unseen.includes(v.id),
      label = `${itemName(v)}, ${T.gear.effects[slot]} ${gain(v)}, ${n > 0 ? T.gear.better(by) : n < 0 ? T.gear.worse(by) : T.gear.same}${more ? ". " + T.gear.brings : ""}${closed ? ". " + T.gear.unseen : ""}`;
    return `<${tag} class="loot ${closed ? "unseen" : ""}" ${tag === "button" ? `aria-label="${label}"` : ""}>${frame(v)}${more ? `<span class="new">${ic("spark", 16)}</span>` : ""}<strong>${gain(v)}</strong>${delta(Math.sign(n), by)}</${tag}>`;
  };
  // What goes is on screen, piece by piece, before it goes.
  const junkView = () => {
    const back = junk.map(gear.refund),
      sum = (at: number) => back.reduce((n, r) => n + r[at], 0);
    d.show(
      "junk",
      `<article>${bar(T.gear.junkAsk(junk.length), true, false)}
<p>${T.gear.junkLine}</p>
<div class="scroll bag">${junk.map((v) => loot(v, "span")).join("")}</div>
<div class="chips">${chip(thing("scrap"), "+" + sum(1), T.scrap(""))}${sum(0) ? chip(thing("coin"), "+" + sum(0), T.coins("")) : ""}</div>
<div class="go"><button class="main">${T.gear.scrapWord}</button></div></article>`,
      [() => here(), clear],
    );
  };
  d.show(
    "gear",
    `<article>${bar(T.gear.head)}
<div class="chips">${chip(sign("number.power"), `${T.gear.powerWord} ${gear.power(k)}`, T.gear.power)}${money()}</div>
<div class="slots">${T.slots
      .map((n, x) => {
        const v = worn[x],
          better = s.items.some(
            (w) => w.slot === x && w !== v && gear.adds(w) > gear.adds(v),
          ),
          closed = s.items.some((w) => w.slot === x && s.unseen.includes(w.id));
        return `<button class="slot ${closed ? "unseen" : ""}" aria-label="${n}${v ? ": " + itemName(v) : ""}, ${T.gear.effects[x]} ${gain(v, x)}${better ? ". " + T.gear.inBag : ""}${closed ? ". " + T.gear.unseen : ""}" aria-pressed="${x === slot}">${v ? frame(v) : `<span class="frame none">${sign("slot." + ["tool", "coat", "charm"][x])}</span>`}${better ? `<span class="better">${ic("up", 20, "good")}</span>` : ""}<strong>${n}</strong><span class="chip">${effectIcon(x)}<span>${gain(v, x)}</span></span><span class="sub">${T.gear.effects[x]}</span></button>`;
      })
      .join("")}</div>
<div class="piece">${
      i
        ? `<div class="head"><div><strong>${gear.plainName(i)}</strong><span class="chips"><span class="chip"><i class="shape" style="color:${gear.rarities[i.rarity].color}">${gear.rarities[i.rarity].shape}</i>${T.rarities[i.rarity]}</span>${chip(thing("anvil"), "+" + i.plus, T.forge.head)}</span></div><div class="gain"><span class="chip huge">${effectIcon(slot)}<span>${gain(i)}</span></span>${sr(T.gear.effects[slot])}</div></div>
<div class="traits">${parts.map((p) => `<button class="trait ${p.idle ? "idle" : ""}">${p.icon}${partText(p)}<strong>${p.value}</strong></button>`).join("")}</div>`
        : `<p>${T.gear.none}</p>`
    }</div>
<div class="note" role="status">${note}</div>
<h3 class="bag-head">${T.gear.bagOf(T.slots[slot])}</h3>
<div class="scroll bag">${bag.map((v) => loot(v)).join("")}${swap ? `<button class="loot" aria-label="${T.gear.build}"><span class="plain">${ic("plus", 32)}</span><span>${T.gear.build}</span></button>` : ""}${junk.length ? `<button class="loot" aria-label="${T.gear.junk(junk.length)}"><span class="plain">${thing("scrap", 2)}</span><span>${T.gear.scrapWord} ${junk.length}</span></button>` : ""}</div>
${smith || memo ? `<div class="go">${swap && i ? tile(sign("action.reroll"), T.gear.reroll) : ""}${memo ? tile(thing("memory"), T.gear.memory) : ""}${smith ? `<button class="main">${T.gear.forge}</button>` : ""}</div>` : ""}</article>`,
    [
      back,
      () =>
        info(
          T.gear.head,
          (i ? itemBody(i) : "") +
            row(
              sign("number.power"),
              T.gear.power,
              `${gear.power(k)}. ${T.gear.nextStage(stage(top).power)}`,
            ) +
            T.slots
              .map((n, x) =>
                row(
                  sign("slot." + ["tool", "coat", "charm"][x]),
                  n,
                  T.slotLines[x],
                ),
              )
              .join("") +
            row(ic("spark", 32), "", T.gear.brings) +
            row(ic("bag", 32), T.gear.bag, `${s.items.length}/${gear.G.bag}`),
          here,
        ),
      ...[0, 1, 2].map((x) => () => gearView(x, "", back)),
      ...parts.map((p) => partInfo(p, here)),
      ...bag.map(
        (v) => () =>
          compareView(v, {
            wear: () => {
              saves.wear(s, v.id);
              keep();
              here(T.gear.worn);
            },
            scrap: () => {
              v.card = -1;
              const [c, b] = gear.refund(v);
              saves.scrap(s, v.id);
              keep();
              here(T.gear.scrapped(b, c));
            },
            back: () => here(),
          }),
      ),
      ...(swap
        ? [
            () =>
              ask(
                T.gear.buildAsk(T.slots[slot]),
                T.gear.buildLine,
                `<span class="frame r2">${thing(["tool", "coat", "charm"][slot] + "0", 5)}</span>`,
                price(cost),
                T.gear.build,
                build,
                here,
                s.coins < cost[0] || s.scrap < cost[1],
              ),
          ]
        : []),
      ...(junk.length ? [junkView] : []),
      ...(swap && i ? [() => rerollView(i.id, here)] : []),
      ...(memo ? [() => memoryView(here, i.id)] : []),
      ...(smith ? [() => smithView(i.id, "", here)] : []),
    ],
  );
}
// Coins and scrap, with a cross on what is missing.
const price = ([coins, bits]: number[]) =>
  [
    ["coin", coins, d.save.coins],
    ["scrap", bits, d.save.scrap],
  ]
    .filter(([, n]) => n)
    .map(([k, n, have]) =>
      chip(
        thing(k as string) + (have < n ? ic("close", 20, "bad") : ""),
        n,
        have < n
          ? T.forge.lack(
              (k === "coin" ? T.coins : T.scrap)(
                (n as number) - (have as number),
              ),
            )
          : (k === "coin" ? T.coins : T.scrap)(""),
      ),
    )
    .join("");
// One question, one main button.
function ask(
  head: string,
  line: string,
  art: string,
  detail: string,
  yes: string,
  act: Act,
  back: Act,
  off = false,
) {
  d.show(
    "ask",
    `<article>${bar(head, true, false)}<div class="anvil">${art}</div>${line ? `<p>${line}</p>` : ""}<div class="chips">${detail}</div><div class="go"><button class="main" ${off ? "disabled" : ""}>${yes}</button></div></article>`,
    [back, act],
  );
}
// One row of a table: thing, now, new and the difference. Only the ones with
// more to read are buttons.
const change = (
  icon: string,
  text: string,
  now: string,
  next: string,
  diff: string,
  look = "",
  tag = "button",
) =>
  `<${tag} class="trait ${look}">${icon}${text}<span class="was">${now}</span>${ic("arrow", 16)}<strong>${next}</strong>${diff}</${tag}>`;
// The main number in the fight before and after.
function lead(slot: number, before: gear.Kit, after: gear.Kit) {
  const [a, b] = [gear.total(before, slot), gear.total(after, slot)],
    u = unit(slot);
  return change(
    effectIcon(slot),
    `<span class="say">${T.gear.effects[slot]}</span>`,
    a + u,
    b + u,
    delta(Math.sign(b - a), signed(b - a, u)),
    "lead",
    "div",
  );
}
// One row for each thing that changes: now, new and the difference. The two
// pieces stand above their own columns.
export function compareView(
  v: gear.Item,
  o: { wear: Act; scrap?: Act; back: Act; inRun?: boolean },
) {
  if (d.save.unseen.includes(v.id)) {
    saves.see(d.save, v.id);
    keep();
  }
  const k = saves.kit(d.save),
    slot = v.slot,
    old = k.worn[slot],
    after = gear.swapped(k, v),
    [coins, bits] = old ? gear.refund(old) : [0, 0],
    // A part made for somebody else changes nothing. Only the new one says so.
    facts = gear
      .compare(k, v)
      .filter((f) => f.now || f.next || (f.what === "own" && f.k === v.own)),
    parts = facts.map((f) => part(f.what, f.k, f.next || f.now || 1)),
    again = () => compareView(v, o),
    none = `<span aria-hidden="true">–</span>${sr(T.gear.noneOf)}`,
    rows = facts.map((f, n) => {
      const p = parts[n],
        // A value that comes from another slot carries that slot's picture.
        say = (x: number, from: gear.Kit) => {
          if (!x) return none;
          const text = part(f.what, f.k, x).value || ic("check", 20),
            g = f.what === "line" ? gear.giver(from, f.k) : slot;
          return g === slot
            ? text
            : `<span class="from">${slotSign(g)}${text}${sr(T.slots[g])}</span>`;
        },
        off = !f.now && !f.next,
        // A number where the size itself moved, a plain sign where it is a rate.
        size =
          f.what === "line" && f.k > 2 && !gear.every(f.k)
            ? signed(f.next - f.now, f.k === 6 || f.k === 7 ? "" : "%")
            : f.what === "line" && f.k < 3
              ? signed(f.next - f.now)
              : f.up > 0
                ? "+"
                : "−";
      return change(
        p.icon,
        partText(p),
        say(f.now, k),
        say(f.next, after),
        off
          ? ""
          : delta(f.up, size) +
              sr(
                !f.up
                  ? T.gear.stays
                  : !f.next
                    ? T.gear.lost
                    : !f.now
                      ? T.gear.gained
                      : "",
              ),
        off ? "off" : f.up ? "" : "same",
      );
    }),
    head = (i: gear.Item | undefined, word: string) =>
      `<div class="side">${i ? frame(i) + sr(itemName(i)) : `<span class="frame none">${sr(T.gear.empty)}</span>`}<span>${word}</span></div>`;
  d.show(
    "versus",
    `<article>${bar((o.inRun ? T.gear.found : T.gear.compare)(T.slots[slot]), !o.inRun)}
<div class="sides">${head(old, T.gear.was)}${head(v, T.gear.fresh)}</div>
<div class="scroll table">${lead(slot, k, after)}${rows.join("")}</div>
<div class="total">${sign("number.power", 16)}<span>${T.gear.change(gear.power(k), gear.power(after))}</span></div>
<div class="go">${o.inRun ? tile(ic("bag", 32), T.gear.keep) : ""}${o.scrap ? tile(thing("scrap"), T.gear.scrapWord) : ""}<button class="main">${T.gear.wear}</button></div></article>`,
    [
      ...(o.inRun ? [] : [o.back]),
      () =>
        info(
          T.slots[slot],
          `<h3>${T.gear.fresh}</h3>` +
            itemBody(v) +
            (old
              ? `<h3>${T.gear.now}</h3>` +
                itemBody(old) +
                (old.plus
                  ? row(thing("scrap"), "", T.gear.refund(bits, coins))
                  : "")
              : ""),
          again,
        ),
      ...parts.map((p) => partInfo(p, again)),
      ...(o.inRun ? [o.back] : []),
      ...(o.scrap ? [o.scrap] : []),
      o.wear,
    ],
  );
}
// ---- Forge
export function smithView(id: number, last: string, back: Act) {
  const s = d.save,
    i = saves.piece(s, id)!,
    cost = gear.price(i),
    odds = gear.chance(i),
    next = Math.min(100, odds + gear.G.pity),
    short = s.coins < cost[0] || s.scrap < cost[1],
    mark = T.marks[i.slot],
    top = i.plus >= 7,
    k = saves.kit(s),
    // A row with one value on the right, for what is not a change.
    fact = (icon: string, text: string, value: string, look = "") =>
      `<div class="trait wide ${look}">${icon}${text}${value}</div>`,
    say = (name: string, sub = "") =>
      `<span class="say"><span>${name}</span>${sub ? `<span class="sub">${sub}</span>` : ""}</span>`,
    // What the fourth and the seventh level bring: had, next or still ahead.
    gifts = ([4, 7] as const)
      .map((n) =>
        fact(
          i.slot ? markIcon(i.slot, 32) : ic("blade", 28),
          say(`+${n} ${n === 4 ? mark.name : ""}`, mark[n]),
          i.plus >= n
            ? ic("check", 20, "good")
            : i.plus + 1 === n
              ? ic("up", 20, "good")
              : "",
          i.plus + 1 === n ? "soon" : "",
        ),
      )
      .join("");
  d.show(
    "smith",
    `<article>${bar(T.forge.head)}
<div class="chips">${money()}</div>
<div class="anvil ${last}">${frame(i, 5)}</div>
${top ? `<div class="chips huge">${ic("star", 40)}<span>${T.forge.full}</span></div>` : ""}
<div class="note" role="status">${last === "done" ? T.forge.done(i.plus) : last === "miss" ? T.forge.missed + sr(T.forge.miss(odds)) : ""}</div>
<div class="scroll table">${
      top
        ? ""
        : lead(i.slot, k, gear.forged(k, i.slot)) +
          change(
            thing("anvil"),
            say(T.forge.level),
            "+" + i.plus,
            "+" + (i.plus + 1),
            delta(1, "+1"),
            "",
            "div",
          ) +
          fact(
            ic("dice", 28),
            say(T.forge.odds),
            `<strong>${odds}%</strong>${sr(T.forge.chance(odds))}`,
          ) +
          fact(
            ic("swap", 28),
            say(T.forge.cost),
            `<span class="chips">${price(cost)}</span>`,
          )
    }${gifts}</div>
${
  top
    ? ""
    : `<div class="go"><button class="main" ${short ? "disabled" : ""}>${T.forge.strike}</button></div>`
}</article>`,
    [
      back,
      () =>
        info(
          T.forge.head,
          (top
            ? row(ic("star", 32), T.forge.full, "")
            : row(
                ic("dice", 32),
                T.forge.chance(odds),
                odds < 100 ? T.forge.ifMiss(next) : T.forge.sure,
              ) +
              row(
                ic("up", 32, "good"),
                T.slotLines[i.slot],
                `${gain(i)} → ${gain(i, i.slot, i.plus + 1)}`,
              )) + itemBody(i),
          () => smithView(id, "", back),
        ),
      () => {
        const got = gear.forge(s, i);
        keep();
        d.tune(got === "done" ? "success" : "failure");
        if (got === "done" && (i.plus === 4 || i.plus === 7))
          return party(
            frame(i, 5),
            `+${i.plus} ${mark.name}`,
            mark[i.plus],
            () => smithView(id, "done", back),
          );
        smithView(id, got, back);
      },
    ],
  );
}
// ---- Option lines
export function rerollView(id: number, back: Act, lock = false) {
  const s = d.save,
    i = saves.piece(s, id)!,
    cost = lock ? gear.G.lock : gear.G.reroll,
    short = s.coins < cost[0] || s.scrap < cost[1],
    o = s.offer,
    of = o && saves.piece(s, o.id);
  const say = (l: gear.Line, word = "") =>
    `<span class="pic">${traitIcon(l.k, 64)}</span><span class="say">${word ? `<strong>${word}</strong>` : ""}<span>${T.brief.traits[l.k]}</span><span class="foot">${pips(l.v + 1, 3, T.sizes[l.v])}</span>${sr(gear.lineText(l))}</span>`;
  const all = (slot: number) =>
    gear.kinds
      .flatMap((k, n) =>
        k.slots.includes(slot)
          ? [
              row(
                traitIcon(n),
                T.traits[n].name,
                T.traits[n].say(k.values.join("/")),
              ),
            ]
          : [],
      )
      .join("");
  if (o && of) {
    // Already paid. Waits here even after the page was closed.
    const done = (take: boolean) => {
      if (take) of.lines[o.at] = o.line;
      s.offer = null;
      keep();
      rerollView(of.id, back);
    };
    return d.show(
      "reroll",
      `<article class="picks">${bar(T.reroll.pickHead, false)}
<button class="card">${say(of.lines[o.at], T.reroll.old)}</button>
<button class="card new">${say(o.line, T.reroll.fresh)}</button></article>`,
      [
        () =>
          info(
            T.reroll.pickHead,
            [of.lines[o.at], o.line]
              .map((l) =>
                row(
                  traitIcon(l.k),
                  `${T.traits[l.k].name} · ${T.sizes[l.v]}`,
                  gear.lineText(l),
                ),
              )
              .join(""),
            () => rerollView(id, back),
          ),
        () => done(false),
        () => done(true),
      ],
    );
  }
  d.show(
    "reroll",
    `<article class="picks">${bar(T.reroll.head)}
<div class="chips">${money()}</div>
<div class="line">${frame(i, 3)}</div>
${i.lines.map((l) => `<button class="card" ${short ? "disabled" : ""}>${say(l)}${sign("action.reroll")}</button>`).join("")}
<div class="split"><button class="lock line" aria-pressed="${lock}">${sign("action.lock")}<span>${T.reroll.keepTrait}</span></button><div class="chips">${price(cost)}</div></div></article>`,
    [
      back,
      () =>
        info(
          T.reroll.head,
          row(sign("action.reroll"), "", T.reroll.how) +
            row(
              sign("action.lock"),
              "",
              T.reroll.lock(gear.G.lock[0], gear.G.lock[1]),
            ) +
            row(ic("dice", 32), "", T.reroll.odds) +
            all(i.slot),
          () => rerollView(id, back, lock),
        ),
      ...i.lines.map((_, at) => () => {
        const line = gear.reroll(s, i, at, lock);
        if (line) s.offer = { id, at, line };
        keep();
        d.tune("gear");
        rerollView(id, back);
      }),
      () => rerollView(id, back, !lock),
    ],
  );
}
// ---- Memory cards
export function memoryView(back: Act, id = 0) {
  const s = d.save,
    acts: Act[] = [];
  const page = (k: number) => {
    const own = s.memories.includes(k),
      m = gear.memories[k],
      share = Math.min(1, s.pity[k] / m.pity);
    acts.push(() => memoryCard(k, () => memoryView(back, id), id));
    return `<button class="page ${own ? "" : "lost"}" aria-label="${own ? T.memories[k].name : T.memory.lost + ". " + T.memory.beaten(Math.min(s.pity[k], m.pity), m.pity)}">${own ? memoryArt(m.art) : figure(bodies[k])}${own ? (s.items.some((i) => i.card === k) ? ic("check", 20, "good") : "") : `<span class="fill" style="--n:${share}"></span>`}</button>`;
  };
  // A row for each district, with a small reward for the full set.
  const rows = gear.G.sets
    .map((set, i) => {
      const n = set.cards.filter((k) => s.memories.includes(k)).length,
        ready = !s.sets.includes(i) && n === set.cards.length;
      const cells = set.cards.map(page).join("");
      if (ready)
        acts.push(() => {
          const coins = saves.claimSet(s, i);
          keep();
          party(
            thing("coin", 4),
            T.memory.setHead(T.districts[i].name),
            T.memory.setLine(coins),
            () => memoryView(back, id),
          );
        });
      return `<div>${cells}${ready ? `<button class="claim line" aria-label="${T.memory.claim}">${ic("gift")}<span>+${set.coins}</span>${thing("coin")}</button>` : ""}</div>`;
    })
    .join("");
  d.show(
    "memories",
    `<article>${bar(`${T.memory.head} ${s.memories.length}/${gear.memories.length}`)}<div class="scroll album">${rows}</div></article>`,
    [
      back,
      () =>
        info(
          T.memory.head,
          row(thing("memory"), "", T.memory.line) +
            gear.G.sets
              .map((set, i) =>
                row(
                  ic("gift", 32),
                  T.districts[i].name,
                  s.sets.includes(i)
                    ? T.memory.setPaid
                    : T.memory.set(set.coins),
                ),
              )
              .join(""),
          () => memoryView(back, id),
        ),
      ...acts,
    ],
  );
}
// One card, large. The piece it goes into was chosen on the gear screen.
function memoryCard(k: number, back: Act, id: number) {
  const s = d.save,
    m = gear.memories[k],
    w = T.memories[k],
    own = s.memories.includes(k),
    target = saves.piece(s, id),
    inside = s.items.find((i) => i.card === k),
    // Skills this trade can learn come first.
    pool = [...shared, ...skillsOf(s.last)],
    fit = m.with.filter((i) => pool.includes(i)),
    n = Math.min(s.pity[k], m.pity);
  const more =
    (own ? row(ic("book", 32), w.name, w.lore) : "") +
    row(ic("spark", 32), "", w.act) +
    row(
      skillArt((fit.length ? fit : m.with)[0]),
      T.memory.works +
        (fit.length ? fit : m.with).map((i) => T.skills[i][0]).join(", "),
      w.link,
    ) +
    row(
      figure(bodies[k]),
      T.memory.from(T.enemies[k]),
      `${T.memory.beaten(n, m.pity)}. ${T.memory.chance(m.pity < 10 ? Math.round(100 / m.odds) + "%" : T.memory.oneIn(m.odds))}`,
    ) +
    (inside
      ? row(frame(inside, 1), "", T.memory.inside(gear.title(inside)))
      : "");
  d.show(
    "card",
    `<article>${bar(own ? w.name : T.memory.lost)}
<div class="anvil ${own ? "" : "lost"}">${own ? memoryArt(m.art, 3) : figure(bodies[k], 3)}</div>
${own ? `<p>${w.act}</p>` : `<div class="chips">${figure(bodies[k])}<span>${n}/${m.pity}</span></div><div class="fill" style="--n:${n / m.pity}"></div>`}
<div class="line">${(fit.length ? fit : m.with).map((i) => skillArt(i) + sr(T.skills[i][0])).join("")}</div>
${own && target ? `<div class="go"><button class="main">${inside === target ? T.memory.take : T.memory.put(T.slots[target.slot])}</button></div>` : ""}</article>`,
    [
      back,
      () => info(T.memory.head, more, () => memoryCard(k, back, id)),
      () => {
        saves.insert(s, id, inside === target ? -1 : k);
        keep();
        back();
      },
    ],
  );
}
// ---- One big moment, skipped by touching anywhere
export function party(art: string, head: string, line: string, next: Act) {
  d.tune("awakening");
  d.show(
    "party",
    `<article><div class="rays">${art}</div><h2>${head}</h2><p>${line}</p><button class="main">${T.end.on}</button></article>`,
    [next],
  );
  const main = document.querySelector<HTMLElement>("main.party")!;
  // After this click has finished, so it cannot skip its own reward.
  setTimeout(() => {
    main.onclick = () => {
      main.onclick = null;
      if (main.classList.contains("party")) next();
    };
  }, 350);
}
// ---- Save as text, and starting over
export function saveView(back: Act, note = "", ask = "") {
  const s = d.save;
  d.show(
    "saves",
    `<article>${bar(T.saves.head, true, false)}<p>${T.saves.line}</p>
<textarea rows="4" spellcheck="false" aria-label="${T.saves.label}">${saves.pack(s)}</textarea>
<div class="note" role="status">${note}</div>
<div class="go">${tile(ic("save", 32), ask === "in" ? T.saves.sure : T.saves.load)}${tile(ic("again", 32), ask === "reset" ? T.saves.resetSure : T.saves.reset)}<button class="main">${T.saves.copy}</button></div></article>`,
    [
      back,
      () => {
        const text = document.querySelector("textarea")!.value,
          got = saves.unpack(text);
        if (!got) return saveView(back, T.saves.bad);
        if (ask !== "in") {
          saveView(
            back,
            T.saves.ask(
              got.coins,
              got.items.length,
              Math.min(town, saves.reached(got)),
            ),
            "in",
          );
          document.querySelector("textarea")!.value = text;
          return;
        }
        Object.assign(s, got);
        keep();
        saveView(back, T.saves.loaded);
      },
      () => {
        if (ask !== "reset") return saveView(back, T.saves.warn, "reset");
        Object.assign(s, saves.read(null));
        keep();
        d.home();
      },
      () => {
        const box = document.querySelector("textarea")!;
        box.select();
        navigator.clipboard?.writeText(box.value).then(
          () => (document.querySelector(".note")!.textContent = T.saves.copied),
          () => (document.querySelector(".note")!.textContent = T.saves.hold),
        );
      },
    ],
  );
}
export { levelOf };
