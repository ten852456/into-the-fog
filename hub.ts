// Screens between runs: town map, gear, forge, option lines, memory cards and
// save tools. main.ts hands over the few things these need.
import { C } from "./config.ts";
import * as gear from "./gear.ts";
import * as saves from "./save.ts";
import { T } from "./words.ts";
import { icon, tool, thing, memoryArt, figure } from "./instrument.ts";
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
type Act = () => void;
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
const signed = (n: number) =>
  n > 0
    ? `<span class="good">${T.gear.better(n)}</span>`
    : n < 0
      ? `<span class="bad">${T.gear.worse(-n)}</span>`
      : `<span>${T.gear.same}</span>`;
export const money = (s = d.save) =>
  `<span class="money">${thing("coin")} ${s.coins}</span><span class="money">${thing("scrap")} ${s.scrap}</span>`;
export const itemIcon = (i: gear.Item, scale = 1) =>
  thing(
    i.own >= 0 ? "own" + i.own : ["tool", "coat", "charm"][i.slot] + i.kind,
    scale,
  );
const ownText = (n: number, path: number) => {
  const o = gear.owns[n];
  return `<div class="opt ${o.trade === path ? "mine" : "other"}"><b>${gear.ownOf(n)}</b> ${T.owns[n].act}${o.trade === path ? "" : `<br><small>${T.ownOnly(T.trades[o.trade])}</small>`}</div>`;
};
const rarity = (i: gear.Item) => {
  const r = gear.rarities[i.rarity];
  return `<span class="rarity" style="color:${r.color}">${r.shape} ${T.rarities[i.rarity]}</span>`;
};
const pct = (n: number) => "+" + Math.round(n * 100) + "%";
export function itemBody(i: gear.Item) {
  const mark = T.marks[i.slot];
  return `<div>${T.slotLines[i.slot]} ${pct(gear.share(i))}</div>${i.own >= 0 ? ownText(i.own, d.save.last) : ""}${i.lines
    .map(
      (l) =>
        `<div class="opt"><b>${T.traits[l.k].name}</b> ${gear.lineText(l)}</div>`,
    )
    .join("")}${
    i.plus >= 4
      ? `<div class="opt mark"><b>${mark.name}</b> ${mark[i.plus >= 7 ? 7 : 4]}</div>`
      : ""
  }${i.card >= 0 ? `<div class="opt memo"><b>${T.memories[i.card].name}</b> ${T.memories[i.card].act}</div>` : ""}`;
}
const frame = (i: gear.Item, scale = 2) =>
  `<span class="frame r${i.rarity} ${i.plus >= 7 ? "top" : i.plus >= 4 ? "hot" : ""}">${itemIcon(i, scale)}</span>`;
export const goalList = (most: number) => {
  const list = saves.goals(d.save, most);
  return list.length
    ? `<div class="goals">${list
        .map(
          (g) =>
            `<div style="--n:${g.share}"><span>${g.text}</span><b>${g.share >= 1 ? T.goals.ready : `${Math.min(g.now, g.need)}/${g.need}`}</b></div>`,
        )
        .join("")}</div>`
    : "";
};
// ---- Town map
let rank = 1;
export function map(
  level = Math.min(saves.reached(d.save), 1e4),
  wish = 0,
  note = "",
) {
  const s = d.save,
    top = saves.reached(s),
    deep = level >= town,
    area = deep ? 3 : Math.floor(level / 5),
    high = deep ? 1 : saves.rankOpen(s, level);
  // A cleared stage opens on the highest rank there is to win.
  rank = Math.min(high, wish || high);
  const st = stage(level, rank),
    beaten = !deep && high > 1,
    k = saves.kit(s),
    mine = gear.power(k),
    rate = saves.worthwhile(s, st, mine),
    pay = saves.reward(s, st, {
      t: st.minutes * 60,
      won: true,
      purse: 0,
      power: mine,
    }),
    best = s.stages[st.key],
    list = deep
      ? [level - 1, level, level + 1].filter((n) => n >= town)
      : Array.from({ length: 5 }, (_, i) => area * 5 + i),
    ratio = mine / st.power,
    place = deep ? T.deep : T.districts[area],
    odds = gear.rarityOdds(st.lv, st.luck),
    known = star(level),
    own = gear.owns[known.own],
    share = gear.starOdds(st.rank),
    cards = [...new Set([...st.foes.map(([id]) => id), st.boss])].filter(
      (id) => id >= 0 && !s.memories.includes(id),
    ),
    fresh = !beaten && !deep && !s.veteran;
  const percent = (n: number) => Math.round(n * 100) + "%";
  d.show(
    "city",
    `<article><h2>${T.map.head}</h2>
<div class="tabs">${[...T.districts.map((v) => v.name), T.deep.name]
      .map(
        (n, i) =>
          `<button class="sub" aria-pressed="${i === area}" ${top >= i * 5 ? "" : "disabled"}>${top >= i * 5 ? n : T.map.closed}</button>`,
      )
      .join("")}</div>
<div class="place look${st.look}"><strong>${place.name}</strong>${beaten ? "" : `<div>${place.line}</div>`}</div>
<div class="road">${list
      .map((n) => {
        const v = stage(n),
          done = deep
            ? Number(saves.cleared(s, v.key))
            : saves.rankOpen(s, n) -
              Number(!saves.cleared(s, stage(n, ranks.length).key));
        return `<button class="node ${v.boss >= 0 ? "boss" : ""}" aria-pressed="${n === level}" ${n <= top ? "" : "disabled"} aria-label="${nameOf(v)}"><span>${deep ? T.floor(v.floor) : v.key}</span><small>${done ? (deep ? T.map.cleared : "✓ " + done + "/" + ranks.length) : n <= top ? T.map.fresh : T.map.locked}</small></button>`;
      })
      .join("")}</div>
<div class="stage"><div class="foes">${[...st.foes.map(([id]) => id), ...(st.boss >= 0 ? [st.boss] : [])].map((id) => figure(bodies[id])).join("")}</div>
<strong>${nameOf(st)}</strong> <span>${st.boss >= 0 ? T.map.beat(T.enemies[st.boss]) : T.map.last(st.minutes)}</span>
${
  beaten
    ? `<div class="ranks"><span>${T.map.rank}</span>${ranks.map((_, i) => `<button class="sub" aria-pressed="${i + 1 === rank}" ${i < high ? "" : "disabled"}>${i + 1}${saves.cleared(s, stage(level, i + 1).key) ? "✓" : ""}</button>`).join("")}</div>`
    : ""
}
<div class="law">${
      [
        ...st.rules.map((r) => T.districts[r].law),
        ...(st.rank > 1
          ? [
              `<b>+ ${T.ranks[st.rank - 1]}</b>${st.rank > 2 ? " · " + T.map.before : ""}`,
            ]
          : []),
      ].join("<br>") || T.map.noRule
    }</div>
${fresh ? st.ideas.map((i) => `<div class="idea"><b>${T.map.new}</b> <strong>${T.ideas[i][0]}</strong> ${T.ideas[i][1]}</div>`).join("") : ""}
<div class="need"><span>${T.map.yours} <strong>${mine}</strong></span><span class="${ratio < 0.93 ? "bad" : "good"}">${T.map.asks(st.power)} · ${T.map.feel[ratio < 0.8 ? 0 : ratio < 0.93 ? 1 : 2]}</span></div>
<div class="pays">${T.map.pays} ${thing("coin")} ${pay.coins} ${thing("scrap")} ${pay.scrap}${pay.first ? ` <span class="good">${T.map.first}</span>` : ""}${rate < 1 ? `<div class="bad">${T.map.tooStrong(percent(rate))}${high > rank ? "<br>" + T.map.fullAt(high) : ""}</div>` : ""}
<div class="odds">${gear.rarities.map((r, i) => `<span style="color:${r.color}">${r.shape} ${percent(odds[i])}</span>`).join("")}<small>${T.map.odds}</small></div></div>
${
  deep || fresh
    ? ""
    : `<div class="star"><b>${T.map.star}</b> <span class="${known.trade === s.last ? "good" : ""}">${known.trade === s.last ? T.map.mine : T.trades[known.trade]}</span>
<div>${thing("own" + known.own)} ${T.owns[known.own].name} · ${gear.ownOf(known.own)} <small>${percent(share.own)}</small></div>
<div>${thing(["tool", "coat", "charm"][gear.kinds[known.line].slots[0]] + "0")} ${T.map.trait(T.traits[known.line].name)} <small>${percent(share.line)}</small></div>
${
  cards.length
    ? `<div>${thing("memory")} ${cards
        .map((id) => T.memories[id].name)
        .slice(0, 2)
        .join(
          ", ",
        )}${cards.length > 2 ? T.map.moreCards(cards.length - 2) : ""}</div>`
    : ""
}</div>
<div class="tasks">${taskOf(level)
        .map((t) => {
          const done = s.tasks.includes(keyOf(level) + ":" + t);
          return `<div class="${done ? "good" : ""}">${done ? "✓" : "○"} ${T.tasks[t]}${done ? "" : ` ${thing("coin")} ${40 + 6 * level}`}</div>`;
        })
        .join("")}</div>`
}
<div class="record">${best ? (best.wins ? T.map.best(best.wins, best.tries, best.left) : T.map.tried(best.tries, clock(best.time))) : T.map.never}</div></div>
<div class="note" role="status">${note}</div>
<div class="go"><button class="sub">${T.back}</button><button class="sub">${tool(s.last)} ${T.trades[s.last]}</button><button class="main" ${level <= top ? "" : "disabled"}>${T.map.enter} ›</button></div></article>`,
    [
      ...[0, 1, 2, 3].map(
        (i) => () =>
          map(Math.max(i * 5, Math.min(top, i === 3 ? 1e4 : i * 5 + 4))),
      ),
      ...list.map((n) => () => map(n)),
      ...(beaten ? ranks.map((_, i) => () => map(level, i + 1)) : []),
      d.home,
      () => d.choose(st),
      () => (s.picked ? d.enter(st) : d.choose(st)),
    ],
  );
}
const clock = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
// ---- Gear
export function gearView(slot = 0, note = "", back: Act = d.home) {
  const s = d.save,
    k = saves.kit(s),
    worn = saves.wornBy(s),
    i = worn[slot],
    top = saves.reached(s),
    smith = s.veteran || top > 2,
    memo = (s.veteran || top > 3) && s.memories.length > 0,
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
  d.show(
    "gear",
    `<article><h2>${T.gear.head}</h2>
<div class="purseRow"><span>${T.gear.power} <strong>${gear.power(k)}</strong> <small>${T.gear.nextStage(stage(top).power)}</small></span></div><div class="purseRow">${money()}</div>
<div class="slots">${T.slots
      .map((n, x) => {
        const v = worn[x],
          better = s.items.some(
            (w) => w.slot === x && w !== v && gear.change(k, w) > 0,
          );
        return `<button class="slot" aria-pressed="${x === slot}">${v ? frame(v) : `<span class="frame none">${T.gear.empty}</span>`}<span>${n}${v?.plus ? " +" + v.plus : ""}</span>${better ? '<em class="dot">▲</em>' : ""}</button>`;
      })
      .join("")}</div>
<div class="detail">${i ? `<strong>${gear.title(i)}</strong> ${rarity(i)}${itemBody(i)}${memo && i.card < 0 ? `<div class="opt">${T.gear.noCard}</div>` : ""}` : T.gear.none}</div>
<div class="tools">${smith && i ? `<button class="sub">${thing("anvil")} ${T.gear.forge}</button>` : ""}${swap && i ? `<button class="sub">${T.gear.reroll}</button>` : ""}${memo && i ? `<button class="sub">${T.gear.memory}</button>` : ""}</div>
<div class="note" role="status">${note}</div>
<div class="bagHead"><span>${T.gear.bag} ${s.items.length}/${gear.G.bag}</span>${swap ? `<button class="sub" ${s.coins < cost[0] || s.scrap < cost[1] ? "disabled" : ""}>${T.gear.build} <span class="cost">${thing("coin")} ${cost[0]}</span> <span class="cost">${thing("scrap")} ${cost[1]}</span></button>` : ""}${junk.length ? `<button class="sub">${T.gear.junk(junk.length)}</button>` : ""}</div>
<div class="scroll bag">${bag.map(({ v, n }) => `<button class="card loot">${frame(v, 1)}<span><strong>${gear.title(v)}</strong> ${rarity(v)}<br>${T.slotLines[v.slot]} ${pct(gear.share(v))}</span><span class="verdict">${signed(n)}</span></button>`).join("") || `<p>${T.gear.noOther}</p>`}</div>
<div class="go"><button class="main">${T.back}</button></div></article>`,
    [
      ...[0, 1, 2].map((x) => () => gearView(x, "", back)),
      ...(smith && i ? [() => smithView(i.id, "", () => here())] : []),
      ...(swap && i ? [() => rerollView(i.id, () => here())] : []),
      ...(memo && i ? [() => memoryView(() => here(), i.id)] : []),
      ...(swap
        ? [
            () => {
              const v = gear.build(s, slot, deep);
              if (!v) return here();
              saves.stow(s, v);
              keep();
              d.tune("gear");
              here(T.gear.got(gear.title(v) + " " + T.rarities[v.rarity]));
            },
          ]
        : []),
      ...(junk.length
        ? [
            () => {
              const before = [s.coins, s.scrap];
              for (const v of junk) {
                // A card is never lost with its piece.
                v.card = -1;
                saves.scrap(s, v.id);
              }
              keep();
              here(T.gear.scrapped(s.scrap - before[1], s.coins - before[0]));
            },
          ]
        : []),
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
      back,
    ],
  );
}
// Worn piece on the left, new one on the right, verdict on top.
export function compareView(
  v: gear.Item,
  o: { wear: Act; scrap?: Act; back: Act; inRun?: boolean },
) {
  const k = saves.kit(d.save),
    old = k.worn[v.slot],
    n = gear.change(k, v),
    [coins, bits] = old ? gear.refund(old) : [0, 0],
    side = (i: gear.Item | undefined, head: string) =>
      `<div class="side"><small>${head}</small>${i ? `${frame(i)}<strong>${gear.title(i)}</strong>${rarity(i)}${itemBody(i)}` : `<span class="frame none">${T.gear.empty}</span>`}</div>`;
  d.show(
    "versus",
    `<article><h2>${(o.inRun ? T.gear.found : T.gear.compare)(T.slots[v.slot])}</h2>
<div class="big">${signed(n)} <small>${T.gear.change(gear.power(k), gear.power(k) + n)}</small></div>
<div class="sides">${side(old, T.gear.now)}${side(v, T.gear.fresh)}</div>
${old && old.plus ? `<p>${T.gear.refund(bits, coins)}</p>` : ""}
<div class="go"><button class="sub">${o.inRun ? T.gear.keep : T.back}</button>${o.scrap ? `<button class="sub">${T.gear.scrap(gear.refund(v)[1])}</button>` : ""}<button class="main">${T.gear.wear}</button></div></article>`,
    [o.back, ...(o.scrap ? [o.scrap] : []), o.wear],
  );
}
// ---- Forge
export function smithView(id: number, last: string, back: Act) {
  const s = d.save,
    i = saves.piece(s, id)!,
    [coins, bits] = gear.price(i),
    odds = gear.chance(i),
    next = Math.min(100, odds + gear.G.pity),
    lack = [
      s.coins < coins ? T.coins(coins - s.coins) : "",
      s.scrap < bits ? T.scrap(bits - s.scrap) : "",
    ].filter(Boolean),
    mark = T.marks[i.slot],
    top = i.plus >= 7;
  d.show(
    "smith",
    `<article><h2>${T.forge.head}</h2><div class="purseRow">${money()}</div>
<div class="anvil ${last}">${frame(i, 4)}<div class="steps">${Array.from({ length: 7 }, (_, n) => `<i class="${n < i.plus ? "on" : ""} ${n === 3 || n === 6 ? "key" : ""}">${n + 1}</i>`).join("")}</div></div>
<div class="result" role="status">${last === "done" ? `<span class="good">${T.forge.done(i.plus)}</span>` : last === "miss" ? `${T.forge.miss(odds)}` : "&nbsp;"}</div>
<strong>${gear.title(i)}</strong> ${rarity(i)}
<div>${T.slotLines[i.slot]} ${pct(gear.share(i))}${top ? "" : ` → <span class="good">${pct(gear.share(i, i.plus + 1))}</span>`}</div>
<div class="opt ${i.plus >= 4 ? "mark" : ""}"><b>+4 ${mark.name}</b> ${mark[4]}</div>
<div class="opt ${top ? "mark" : ""}"><b>+7</b> ${mark[7]}</div>
${top ? `<p class="good">${T.forge.full}</p>` : `<div class="chance" style="--n:${odds / 100}"><span>${T.forge.chance(odds)}</span></div><small>${odds < 100 ? T.forge.ifMiss(next) : T.forge.sure}</small>`}
<div class="go"><button class="sub">${T.back}</button>${top ? "" : `<button class="main" ${lack.length ? "disabled" : ""}>${lack.length ? T.forge.lack(lack.join(", ")) : `${T.forge.strike} · ${thing("coin")} ${coins} ${thing("scrap")} ${bits}`}</button>`}</div></article>`,
    [
      back,
      () => {
        const got = gear.forge(s, i);
        keep();
        d.tune(got === "done" ? "success" : "failure");
        if (got === "done" && (i.plus === 4 || i.plus === 7))
          return party(
            frame(i, 4),
            gear.title(i),
            `${mark.name} · ${mark[i.plus]}`,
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
    [coins, bits] = lock ? gear.G.lock : gear.G.reroll,
    lack = [
      s.coins < coins ? T.coins(coins - s.coins) : "",
      s.scrap < bits ? T.scrap(bits - s.scrap) : "",
    ].filter(Boolean),
    o = s.offer,
    of = o && saves.piece(s, o.id);
  const say = (l: gear.Line) =>
    `<strong>${T.traits[l.k].name}</strong> <span class="tier">${T.sizes[l.v]}</span><div>${gear.lineText(l)}</div>`;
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
      `<article><h2>${T.reroll.pickHead}</h2><div>${gear.title(of)}</div>
<button class="card"><small>${T.reroll.old}</small><br>${say(of.lines[o.at])}</button>
<button class="card new"><small>${T.reroll.fresh}</small><br>${say(o.line)}</button></article>`,
      [() => done(false), () => done(true)],
    );
  }
  d.show(
    "reroll",
    `<article><h2>${T.reroll.head}</h2><div class="purseRow">${money()}</div>
<div>${frame(i)}<br><strong>${gear.title(i)}</strong> ${rarity(i)}</div>
<p>${T.reroll.how}<br>${T.reroll.each} ${thing("coin")} ${coins} ${thing("scrap")} ${bits}${lack.length ? `<br><span class="bad">${T.forge.lack(lack.join(", "))}</span>` : ""}</p>
${i.lines.map((l) => `<button class="card" ${lack.length ? "disabled" : ""}>${say(l)}</button>`).join("")}
<button class="sub lock" aria-pressed="${lock}">${lock ? "✓ " : ""}${T.reroll.lock(gear.G.lock[0], gear.G.lock[1])}</button>
<details><summary>${T.reroll.all(T.slots[i.slot])}</summary>${gear.kinds
      .flatMap((k, n) =>
        k.slots.includes(i.slot)
          ? [
              `<div class="opt"><b>${T.traits[n].name}</b> ${T.traits[n].say(k.values.join("/"))}</div>`,
            ]
          : [],
      )
      .join("")}<small>${T.reroll.odds}</small></details>
<div class="go"><button class="main">${T.back}</button></div></article>`,
    [
      ...i.lines.map((_, at) => () => {
        const line = gear.reroll(s, i, at, lock);
        if (line) s.offer = { id, at, line };
        keep();
        d.tune("gear");
        rerollView(id, back);
      }),
      () => rerollView(id, back, !lock),
      back,
    ],
  );
}
// ---- Memory cards
export function memoryView(back: Act, id = 0) {
  const s = d.save,
    target = saves.piece(s, id),
    acts: Act[] = [];
  const row = (m: gear.Memory, k: number) => {
    const own = s.memories.includes(k),
      in_ = s.items.find((i) => i.card === k),
      n = s.pity[k],
      boss = m.pity < 10;
    // Matches with what this trade can learn are marked.
    const pool = [0, 1, 2, ...[0, 1, 2].map((i) => s.last * 3 + 3 + i)],
      fit = m.with.filter((i) => pool.includes(i)),
      link = `<div class="link ${fit.length ? "good" : ""}">${fit.length ? "✓ " : ""}${T.memory.works}${(fit.length ? fit : m.with).map((i) => T.skills[i][0]).join(", ")}<br>${T.memories[k].link}</div>`;
    let button = "";
    if (own && target && in_ !== target) {
      button = `<button class="sub">${T.memory.put(T.slots[target.slot])}</button>`;
      acts.push(() => {
        saves.insert(s, target.id, k);
        keep();
        memoryView(back, id);
      });
    } else if (own && target) {
      button = `<button class="sub">${T.memory.take}</button>`;
      acts.push(() => {
        saves.insert(s, target.id, -1);
        keep();
        memoryView(back, id);
      });
    }
    return `<section class="memo ${own ? "" : "lost"}"><div class="art">${own ? memoryArt(m.art) : figure(bodies[k])}</div><div><strong>${own ? T.memories[k].name : T.memory.lost}</strong><div>${T.memory.from(T.enemies[k])}</div>${own ? `<em>${T.memories[k].lore}</em><div>${T.memories[k].act}</div>${link}${in_ ? `<div class="good">${T.memory.inside(gear.title(in_))}</div>` : ""}` : `<div>${T.memories[k].act}</div>${link}`}<div class="count" style="--n:${Math.min(1, n / m.pity)}"><span>${T.memory.beaten(Math.min(n, m.pity), m.pity)}</span></div><small>${T.memory.chance(boss ? Math.round(100 / m.odds) + "%" : T.memory.oneIn(m.odds))}</small>${button}</div></section>`;
  };
  // One heading for each district, with a small reward for the full set.
  const rows = gear.G.sets
    .map((set, i) => {
      const n = set.cards.filter((k) => s.memories.includes(k)).length,
        paid = s.sets.includes(i),
        ready = !paid && n === set.cards.length;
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
      const head = `<h3>${T.districts[i].name} ${n}/${set.cards.length} <small>${paid ? T.memory.setPaid : T.memory.set(set.coins)}</small></h3>${ready ? `<button class="main">${T.memory.claim}</button>` : ""}`;
      return head + set.cards.map((k) => row(gear.memories[k], k)).join("");
    })
    .join("");
  d.show(
    "memories",
    `<article><h2>${T.memory.head} ${s.memories.length}/${gear.memories.length}</h2><div>${target ? T.memory.pick(gear.title(target)) : T.memory.line}</div><div class="scroll">${rows}</div><div class="go"><button class="main">${T.back}</button></div></article>`,
    [...acts, back],
  );
}
// ---- One big moment, skipped by touching anywhere
export function party(art: string, head: string, line: string, next: Act) {
  d.tune("awakening");
  d.show(
    "party",
    `<article><div class="rays">${art}</div><h2>${head}</h2><div>${line}</div><button>${T.end.on} ›</button></article>`,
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
    `<article><h2>${T.saves.head}</h2><p>${T.saves.line}</p>
<textarea rows="4" spellcheck="false" aria-label="${T.saves.label}">${saves.pack(s)}</textarea>
<div class="note" role="status">${note}</div>
<div class="go"><button class="sub">${T.saves.copy}</button><button class="sub">${ask === "in" ? T.saves.sure : T.saves.load}</button><button class="sub danger">${ask === "reset" ? T.saves.resetSure : T.saves.reset}</button><button class="main">${T.back}</button></div></article>`,
    [
      () => {
        const box = document.querySelector("textarea")!;
        box.select();
        navigator.clipboard?.writeText(box.value).then(
          () => (document.querySelector(".note")!.textContent = T.saves.copied),
          () => (document.querySelector(".note")!.textContent = T.saves.hold),
        );
      },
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
      back,
    ],
  );
}
export { levelOf };
