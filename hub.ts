// Screens between runs: town map, gear, forge, option lines, memory cards and
// save tools. main.ts hands over the few things these need. Every screen shows
// one decision. Its details button opens the sentences.
import { shared, skillsOf } from "./trades.ts";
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
const pct = (n: number) => "+" + Math.round(n * 100) + "%";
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
// What a piece does, as pictures with two or three words each.
export function traits(i: gear.Item) {
  const part = (picture: string, word: string, off = false) =>
      `<div class="${off ? "off" : ""}">${picture}<span>${word}</span></div>`,
    o = gear.owns[i.own];
  return `<div class="traits">${[
    ...(o
      ? [part(tool(o.trade), T.owns[i.own].name, o.trade !== d.save.last)]
      : []),
    ...i.lines.map((l) => part(traitIcon(l.k), T.brief.traits[l.k])),
    ...(i.plus >= 4 ? [part(markIcon(i.slot, 32), T.marks[i.slot].name)] : []),
    ...(i.card >= 0 ? [part(thing("memory"), T.memories[i.card].name)] : []),
  ].join("")}</div>`;
}
// The same piece in full sentences, for the details view.
export function itemBody(i: gear.Item) {
  const o = gear.owns[i.own],
    mark = T.marks[i.slot];
  return (
    row(
      frame(i, 1),
      itemName(i),
      `${T.slotLines[i.slot]} ${pct(gear.share(i))}`,
    ) +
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
          gear.lineText(l),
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
      .map((v) => ({ v, n: gear.change(k, v) }))
      .sort((a, b) => b.n - a.n),
    junk = s.items.filter(
      (v) => !s.worn.includes(v.id) && gear.change(k, v) <= 0,
    ),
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
  d.show(
    "gear",
    `<article>${bar(T.gear.head)}
<div class="chips">${chip(sign("number.power"), gear.power(k), T.gear.power)}${money()}</div>
<div class="slots">${T.slots
      .map((n, x) => {
        const v = worn[x],
          better = s.items.some(
            (w) => w.slot === x && w !== v && gear.change(k, w) > 0,
          );
        return `<button class="slot" aria-label="${n}${v ? ": " + itemName(v) : ""}" aria-pressed="${x === slot}">${v ? frame(v, 3) : `<span class="frame none">${sign("slot." + ["tool", "coat", "charm"][x])}</span>`}${better ? `<span class="better">${ic("up", 24, "good")}</span>` : ""}</button>`;
      })
      .join("")}</div>
${i ? `<strong>${gear.title(i)}</strong>${traits(i)}` : `<p>${T.gear.none}</p>`}
<div class="note" role="status">${note}</div>
<div class="scroll bag" aria-label="${T.gear.bag}">${bag
      .map(
        ({ v, n }) =>
          `<button class="loot" aria-label="${itemName(v)}, ${n > 0 ? T.gear.better(n) : n < 0 ? T.gear.worse(-n) : T.gear.same}">${frame(v)}<span class="chip">${n ? ic(n > 0 ? "up" : "down", 16, n > 0 ? "good" : "bad") : ""}${Math.abs(n)}</span></button>`,
      )
      .join(
        "",
      )}${swap ? `<button class="loot" aria-label="${T.gear.build}"><span class="plain">${ic("plus", 32)}</span></button>` : ""}${junk.length ? `<button class="loot" aria-label="${T.gear.junk(junk.length)}"><span class="plain">${thing("scrap", 2)}</span><span>${junk.length}</span></button>` : ""}</div>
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
            row(ic("bag", 32), T.gear.bag, `${s.items.length}/${gear.G.bag}`),
          here,
        ),
      ...[0, 1, 2].map((x) => () => gearView(x, "", back)),
      ...bag.map(
        ({ v }) =>
          () =>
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
      ...(junk.length
        ? [
            () =>
              ask(
                T.gear.junkAsk(junk.length),
                "",
                thing("scrap", 3),
                junk
                  .slice(0, 12)
                  .map((v) => frame(v, 1))
                  .join(""),
                T.gear.scrapWord,
                clear,
                here,
              ),
          ]
        : []),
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
// Worn piece on the left, new one on the right, one number above.
export function compareView(
  v: gear.Item,
  o: { wear: Act; scrap?: Act; back: Act; inRun?: boolean },
) {
  const k = saves.kit(d.save),
    old = k.worn[v.slot],
    n = gear.change(k, v),
    [coins, bits] = old ? gear.refund(old) : [0, 0],
    side = (i: gear.Item | undefined, head: string) =>
      `<div class="side">${sr(head)}${i ? `${frame(i, 3)}${sr(itemName(i))}${traits(i)}` : `<span class="frame none">${sr(T.gear.empty)}</span>`}</div>`;
  d.show(
    "versus",
    `<article>${bar((o.inRun ? T.gear.found : T.gear.compare)(T.slots[v.slot]), !o.inRun)}
<div class="big huge">${n ? ic(n > 0 ? "up" : "down", 40, n > 0 ? "good" : "bad") : ""}<span>${Math.abs(n)}</span>${sr(n > 0 ? T.gear.better(n) : n < 0 ? T.gear.worse(-n) : T.gear.same)}</div>
<div class="sides">${side(old, T.gear.now)}${ic("arrow", 32)}${side(v, T.gear.fresh)}</div>
<div class="go">${o.inRun ? tile(ic("bag", 32), T.gear.keep) : ""}${o.scrap ? tile(thing("scrap"), T.gear.scrapWord) : ""}<button class="main">${T.gear.wear}</button></div></article>`,
    [
      ...(o.inRun ? [] : [o.back]),
      () =>
        info(
          T.slots[v.slot],
          row(
            sign("number.power"),
            T.gear.power,
            T.gear.change(gear.power(k), gear.power(k) + n),
          ) +
            itemBody(v) +
            (old
              ? `<h3>${T.gear.now}</h3>` +
                itemBody(old) +
                (old.plus
                  ? row(thing("scrap"), "", T.gear.refund(bits, coins))
                  : "")
              : ""),
          () => compareView(v, o),
        ),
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
    gain = i.plus < 4 ? 4 : 7;
  d.show(
    "smith",
    `<article>${bar(T.forge.head)}
<div class="chips">${money()}</div>
<div class="anvil ${last}">${frame(i, 5)}</div>
<div class="chips huge">${top ? ic("star", 40) + sr(T.forge.full) : `<span>+${i.plus}</span>${ic("arrow", 32)}<span>+${i.plus + 1}</span>`}</div>
<div class="note" role="status">${last === "done" ? T.forge.done(i.plus) : last === "miss" ? T.forge.missed + sr(T.forge.miss(odds)) : ""}</div>
${
  top
    ? ""
    : `<div class="ring" style="--n:${odds / 100}"><strong class="huge">${odds}%</strong>${sr(T.forge.chance(odds))}</div>
<div class="chips">${named("mark" + i.slot, markIcon(i.slot, 32), mark.name, "+" + gain)}</div>
<div class="chips">${price(cost)}</div>
<div class="go"><button class="main" ${short ? "disabled" : ""}>${T.forge.strike}</button></div>`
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
                `${pct(gear.share(i))} → ${pct(gear.share(i, i.plus + 1))}`,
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
