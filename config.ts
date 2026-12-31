// Balance desk. Seconds, world pixels, HP. Slot cap includes the boss reward.
export type Night = {
  cost?: number;
} & {
  [
    k in
      | "near"
      | "exp"
      | "dash"
      | "pull"
      | "steam"
      | "scald"
      | "heal"
      | "coins"
      | "speed"
      | "burn"
      | "health"
      | "cracked"
      | "pack"
      | "bounty"
      | "walk"
      | "ward"
  ]?: number;
};
// What an engine can use. Each kind fills in only its own numbers.
type EngineSpec = {
  path: number;
  parts: number[];
  damage: number;
  color: string;
} & {
  [
    k in
      | "arms"
      | "long"
      | "wide"
      | "turn"
      | "again"
      | "run"
      | "rest"
      | "every"
      | "late"
      | "radius"
      | "stay"
      | "grow"
      | "silent"
      | "lag"
      | "past"
      | "speed"
      | "far"
      | "wait"
      | "cars"
      | "range"
      | "wick"
      | "most"
  ]?: number;
};
export const C = {
  // The last slot opens when the clock falls.
  slots: 5,
  // Timed stops are optional. Positions and radii use world pixels.
  map: {
    mini: 88,
    large: 290,
    grid: 12,
    units: 10,
    edge: 32,
    radius: 90,
    hold: 1.6,
    duration: 34,
    heal: 38,
    blast: 310,
    stops: [
      { x: -420, y: -370, start: 30 },
      { x: 515, y: 280, start: 102 },
      { x: -350, y: 560, start: 193 },
    ],
  },
  firstUse: 2,
  // How many enemies carry state gauges at once. The rest show it on their body.
  stateMarks: 12,
  crowdGap: 45,
  maxLevel: 3,
  returnDelay: 0.36,
  playerRadius: 9,
  cullDistance: 780,
  hitDuration: 0.3,
  flash: 0.1,
  joystick: 32,
  sockets: 1,
  // Other run lengths can be tried with setMinutes() at the end of this file.
  duration: 300,
  // When each jump in power arrives. The clock boss opens the branch and slot 5.
  wake: 75,
  // Two finished skills can be bound from here on. Also the earliest time the
  // very last skill level can be taken.
  bind: 180,
  // XP per enemy, in the order of `enemies`. Last curve step repeats with growth.
  xp: {
    values: [2, 3, 5, 45, 75, 4, 4, 6, 75, 4, 3],
    // Half-width of a spark: base + root * sqrt(its EXP), up to most.
    size: { base: 2.5, root: 0.95, most: 12 },
    // A drop joins a waiting spark this close. Past the cap, the closest two join.
    merge: 60,
    most: 26,
    curve: [16, 72, 110, 155, 205, 255, 310, 365, 425, 490],
    growth: 60,
    pull: 136,
    grab: 16,
    velocity: 440,
    near: 0.8,
    opening: 10,
    openingRadius: 125,
  },
  // Boiler pressure targets the position at the start of a visible warning.
  steam: { start: 32, interval: 16, damage: 15 },
  bellPush: 64,
  mini: 150,
  final: 270,
  hp: 120,
  // Each stat has two steps and one card gives both.
  statCap: 2,
  // Fewer, stronger cards: a new skill arrives at this level, and an upgrade
  // also lifts the weakest other skill.
  freshLevel: 2,
  speed: 146,
  powerStep: 0.24,
  speedStep: 0.14,
  armorStep: 0.23,
  heal: 6,
  iframes: 0.85,
  arena: 960,
  spawnRadius: 324,
  cap: 96,
  spawnDelay: 0.78,
  minimumDelay: 0.16,
  ramp: 0.00235,
  wave: 24,
  pack: 9,
  // Extra enemies in each surge for every second after `late`.
  packGrowth: 0.05,
  unlockTypes: [0, 24, 48],
  growth: 0.002,
  // From `late` on, every second adds health, harder hits and faster walking.
  late: 150,
  tough: 0.112,
  // Object and reaction damage follows enemy health by this power.
  keep: 0.75,
  bite: 0.058,
  bossBite: 0.006,
  haste: 0.022,
  // Fastest walking multiplier.
  hasteMost: 2.8,
  // Health, speed, contact damage, radius, tint
  enemies: [
    [16, 44, 7, 12, "#c0daea"],
    [12, 84, 6, 11, "#ed968e"],
    [42, 36, 7, 17, "#aa91dd"],
    [390, 70, 19, 30, "#ff9153"],
    [850, 77, 23, 39, "#eb6991"],
    [30, 46, 7, 13, "#c298cc"],
    [34, 62, 7, 14, "#ff7952"],
    [58, 40, 8, 17, "#c47942"],
    [900, 62, 22, 34, "#88b6ab"],
    // A wet sheet: hardly hurts, but it slows whoever it wraps. Old news: fast,
    // straight across the street and gone.
    [26, 50, 3, 13, "#c7d6d8"],
    [15, 128, 5, 12, "#d6ccb0"],
  ] as const,
  warning: 1.45,
  blast: 94,
  pulse: 5,
  bossSpawn: 180,
  bossHeal: 20,
  furnace: {
    near: 240,
    need: 12,
    hold: 0.45,
    radius: 250,
    damage: 60,
  },
  // The reflection swings a wide arc `lag` seconds late. A blocked hit makes it
  // `block` times stronger. `level` is extra damage per walker level.
  mirror: {
    every: 12,
    lag: 0.9,
    swing: 3.6,
    near: 230,
    radius: 235,
    arc: 1.1,
    damage: 23,
    level: 0.05,
    block: 2.5,
    show: 1.1,
  },
  // The hand bell: `need` is filled by enemies within `near`, `rate` for each and
  // second of walking, `crowd` of them at most, a full-sized one for `big`. The echo returns after `wait`.
  bell: {
    need: 34,
    near: 140,
    rate: 0.75,
    crowd: 9,
    big: 2.5,
    radius: 245,
    grow: 0.42,
    wait: 0.3,
    damage: 55,
    echo: 0.7,
    push: 95,
  },
  // The watch: how near and how much slower, the share of blows it keeps, and how
  // often its hand is back at twelve. What it kept is shared by all it reaches.
  watch: {
    near: 150,
    slow: 0.28,
    keep: 0.4,
    every: 6,
    radius: 245,
    damage: 40,
    share: 5,
  },
  // The lamps: one for every `step` walked, at most `most`, each for `last`
  // seconds. Two lit one after the other are joined when within `link`.
  poles: {
    step: 120,
    most: 5,
    last: 13,
    link: 330,
    wide: 30,
    every: 0.4,
    damage: 26,
    hold: 0.45,
  },
  // The shuttle: how far it reaches, how many it hoists and how long they hang.
  // A fall is worth `damage` for every ten of the body's size, more for a
  // full-sized one, on all within `radius`.
  shuttle: {
    every: 1.3,
    near: 190,
    most: 14,
    hang: 1.4,
    damage: 165,
    big: 2,
    radius: 88,
    reach: 190,
    push: 34,
    hold: 0.6,
  },
  // The coffin: takes who is below `take` of full health within `near`, counts a
  // full-sized one as `big`, and comes down `ahead` when it holds `cap`, or
  // half-full when nobody came for `late` seconds. Then it stands open.
  coffin: {
    take: 0.35,
    near: 155,
    cap: 20,
    big: 3,
    late: 5,
    ahead: 92,
    radius: 178,
    damage: 85,
    stay: 2.4,
    draw: 150,
    pull: 52,
    slow: 0.1,
    boss: 0.6,
  },
  stamp: {
    near: 300,
    every: 1.15,
    move: 0.4,
    radius: 56,
    damage: 15,
    grow: 0.1,
    cap: 12,
  },
  // Scissors draw a lane through the point the walker is heading for, then dash.
  // One at a time at first, one more every `each` seconds up to `most`.
  dash: {
    start: 34,
    windup: 0.8,
    speed: 470,
    near: 250,
    min: 70,
    past: 70,
    rest: 6,
    most: 3,
    each: 60,
    damage: 5,
  },
  // Pots scald the path ahead. The ring shows where before the water lands.
  pool: {
    start: 58,
    windup: 1.1,
    seconds: 2,
    radius: 58,
    near: 320,
    min: 90,
    rest: 14,
    most: 2,
    each: 90,
    damage: 5,
    // Shortest wait between any two splashes.
    gap: 26,
    // Pots are clumsy. Each splash lands up to this far from the guess.
    scatter: 70,
  },
  // Fastest turn (radians per second) that those two can read ahead.
  foresight: 0.5,
  // Damage, interval, aim range, impact radius, tint
  skills: [
    [21, 0.95, 265, 29, "#fff1ba"],
    [32, 1.29, 0, 157, "#86eee0"],
    [34, 1.84, 290, 76, "#c9e8d8"],
    [54, 1.05, 0, 203, "#f3e3ae"],
    [62, 1.43, 149, 84, "#a9cfc9"],
    [38, 0.65, 158, 30, "#ffe9b0"],
    [36, 1.18, 260, 99, "#86eee0"],
    [26, 0.86, 300, 35, "#a6efe6"],
    [30, 1.32, 250, 67, "#cfe9df"],
    [37, 1.13, 295, 23, "#fff1ba"],
    [23, 0.62, 315, 28, "#9fe6cf"],
    [48, 1.55, 345, 86, "#e8e2b4"],
    [54, 1.35, 0, 182, "#ffd592"],
    [50, 1.2, 300, 86, "#f2b36b"],
    [78, 1.35, 0, 160, "#ffe9c4"],
    [34, 0.98, 275, 50, "#d7ecff"],
    [64, 1.6, 265, 100, "#9fc4e8"],
    [58, 1.35, 0, 104, "#bfe3ff"],
    [56, 1.05, 205, 30, "#ffb35c"],
    [40, 1.2, 0, 46, "#ffe0a3"],
    [30, 1.25, 0, 78, "#ff9a4a"],
    [88, 1.05, 285, 48, "#e7a9ad"],
    [92, 1.35, 0, 210, "#d99aa0"],
    [142, 1.45, 280, 104, "#ffce78"],
    [127, 1.45, 160, 98, "#c9d4cf"],
    [92, 1.0, 265, 26, "#efe3c2"],
    [30, 1.7, 255, 96, "#a9926f"],
  ] as const,
  // Glass Burst: pieces that fly on from where it broke, more at the top level.
  shatter: { count: 5, top: 9, far: 150, wide: 11, share: 0.42 },
  // Measuring Tape: how long somebody stays measured, and how much more health
  // still fits the coffin then.
  sized: { seconds: 6, fits: 1.5 },
  // Heavy tools are seen going up this long before they come down.
  raise: { 12: 0.42, 13: 0.45, 23: 0.5, 24: 0.45 } as Record<number, number>,
  // Three counts after a card: only when it was open for `read` seconds and an
  // enemy or a danger mark is this near.
  ready: { read: 4, foe: 130, near: 30 },
  // Kills shorten the waits of skills, for each trade in its own way: see
  // objects.ts. However many fall, one wait never loses more than `most`.
  brisk: {
    most: 0.2,
    // Untouched for so many seconds, and up to this much more can be won back.
    clean: { seconds: 14, more: 0.1 },
    draught: 0.03,
    glint: 0.1,
    round: { each: 8, seconds: 0.5 },
    swing: { each: 10, seconds: 0.26 },
    hand: { each: 12, seconds: 0.3 },
    oil: { lamp: 0.04, seconds: 0.03 },
    thread: { lift: 0.05, seconds: 0.035 },
    strap: { back: 0.08, seconds: 0.05 },
  },
  // Bound engines: two finished skills of one trade become a single machine.
  // `damage` is one touch before level and power. `parts` are skill numbers.
  engines: [
    // Cinder Wheel: arms of fire turn round the walker, then have to cool.
    {
      path: 0,
      parts: [3, 5],
      damage: 150,
      color: "#ffb35c",
      arms: 3,
      long: 225,
      wide: 20,
      turn: 2.7,
      again: 0.28,
      run: 6,
      rest: 2.4,
    },
    // Black Snow: falls where the walker was a moment ago.
    {
      path: 0,
      parts: [2, 4],
      damage: 80,
      color: "#9aa7ad",
      every: 0.7,
      late: 0.9,
      radius: 116,
      stay: 3.2,
      again: 0.36,
    },
    // Glass Chime: rings of glass and sound in turn. A hit silences it.
    {
      path: 1,
      parts: [1, 6],
      damage: 100,
      color: "#a6efe6",
      every: 1.05,
      radius: 268,
      grow: 0.55,
      silent: 4,
    },
    // Twin Lantern: a beam between the walker and a late shadow.
    {
      path: 1,
      parts: [7, 8],
      damage: 132,
      color: "#cfe9ff",
      lag: 1.05,
      past: 130,
      wide: 42,
      again: 0.22,
    },
    // Paper Train: flies out and home again. It cannot leave before it is back.
    {
      path: 2,
      parts: [9, 11],
      damage: 280,
      color: "#fff1ba",
      speed: 640,
      far: 390,
      wide: 64,
      wait: 0.25,
      cars: 6,
    },
    // Candle Row: wax candles that burn down first, then burst.
    {
      path: 2,
      parts: [0, 10],
      damage: 400,
      color: "#ffce78",
      every: 0.32,
      range: 290,
      wick: 1.25,
      radius: 140,
      most: 12,
    },
    // Rolling Peal: three bells circle the walker and ring in turn, then rest.
    {
      path: 3,
      parts: [12, 13],
      damage: 260,
      color: "#ffd592",
      far: 150,
      radius: 156,
      turn: 0.7,
      every: 0.36,
      rest: 1.5,
      cars: 3,
    },
    // Cobble Chimes: steps leave chimes, and all of them ring on one beat.
    {
      path: 3,
      parts: [1, 14],
      damage: 560,
      color: "#cfe9df",
      every: 1.15,
      past: 60,
      radius: 130,
      most: 10,
    },
    // Street Pendulum: a weight on a long rod, across the walker and back.
    {
      path: 4,
      parts: [15, 17],
      damage: 210,
      color: "#bfe3ff",
      far: 235,
      radius: 92,
      turn: 2.5,
      again: 0.5,
    },
    // Second Midnight: all stop, and then all are struck.
    {
      path: 4,
      parts: [2, 16],
      damage: 800,
      color: "#9fc4e8",
      every: 7,
      radius: 310,
      wait: 1,
    },
    // Street Lighthouse: two beams turning at the newest lamp.
    {
      path: 5,
      parts: [18, 19],
      damage: 165,
      color: "#ffe0a3",
      long: 330,
      wide: 30,
      turn: 1.7,
      again: 0.4,
    },
    // Running Flame: along the lamps in the order they were lit, then home.
    {
      path: 5,
      parts: [0, 20],
      damage: 480,
      color: "#ff9a4a",
      speed: 640,
      wide: 66,
      wait: 0.35,
    },
    // Great Loom: up with everybody near, then all of them down at once.
    {
      path: 6,
      parts: [21, 22],
      damage: 300,
      color: "#e7a9ad",
      every: 5,
      radius: 215,
      most: 16,
      wait: 1.1,
    },
    // Street Puppet: the heaviest one near on strings, round and round.
    {
      path: 6,
      parts: [1, 23],
      damage: 170,
      color: "#d99aa0",
      far: 138,
      radius: 66,
      turn: 3.4,
      run: 5,
      rest: 1.8,
      again: 0.35,
    },
    // Coffin Nails: nothing at all until the coffin comes down.
    {
      path: 7,
      parts: [24, 26],
      damage: 420,
      color: "#dfe6e2",
      long: 310,
      wide: 17,
      arms: 16,
      wait: 0.8,
    },
    // Night Hearse: a wide round, with open ground in the middle.
    {
      path: 7,
      parts: [2, 25],
      damage: 250,
      color: "#a9b4b0",
      far: 205,
      radius: 70,
      turn: 1.25,
      again: 0.5,
    },
  ] as EngineSpec[],
  // Stoke: a felled giant or visiting boss leaves embers, and one of three
  // cinders goes into the object. The boon stays. The flaw burns away once the
  // object has worked `burn` times: bursts, reflections or marks moved on. In a
  // crowd that is a little over half a minute for every trade.
  cinders: [
    // Thick Soot: the object hits harder, the light reaches less far.
    { object: 0.7, light: 205 },
    // Quick Spark: skills come sooner, every hit on you hurts more.
    { quick: 0.18, sore: 0.22 },
    // Brass Skin: hits hurt less, the walker is slower.
    { tough: 0.28, heavy: 0.1 },
    // Warm Ash: every kill heals a little, enemies are faster.
    { warm: 0.045, haste: 0.12 },
    // Wide Draft: everything reaches farther, healing is halved.
    { wide: 0.16, thin: 0.5 },
    // Loose Valve: the object works sooner, skills come later.
    { valve: 0.35, dull: 0.14 },
  ] as Record<string, number>[],
  // A skill's last level shows both runes that suit it, half a card each. Off,
  // the rune is dealt and the card shows which.
  twoRunes: true,
  stoke: { burn: [9, 8, 36, 5, 6, 14, 9, 5], stage: 2, free: 3 },
  levelGain: 0.32,
  // Pulling stops this far from the walker so a crowd never lands on top.
  pullStop: 110,
  chain: 190,
  // The four visible states. Times in seconds.
  burn: { seconds: 2.4, every: 0.4, share: 0.13 },
  soot: { seconds: 2.4, speed: 0.6 },
  mark: { seconds: 6 },
  crack: { seconds: 6 },
  // Meetings of two states. Each enemy rests `rest` seconds between reactions and
  // reaction damage never starts another one, so chains always end.
  react: {
    rest: 1.1,
    // Most reactions in any tenth of a second.
    most: 6,
    burst: 46,
    radius: 86,
    repeat: 0.8,
    split: 0.6,
    near: 118,
    neighbours: 4,
  },
  cloud: { seconds: 3.4, radius: 92, most: 150, grow: 6, burst: 66 },
  // Which state each skill brings. 0 fire, 1 bell, 2 soot, 3 shard, 4 mark, 5 none.
  touch: [
    0, 1, 2, 2, 2, 0, 3, 3, 4, 4, 4, 5, 1, 3, 1, 4, 1, 3, 0, 4, 0, 4, 3, 1, 2,
    4, 2,
  ],
  // The two runes that suit each skill. What each pair does is in the text.
  fits: [
    [0, 1],
    [2, 5],
    [3, 5],
    [3, 4],
    [2, 5],
    [0, 3],
    [1, 5],
    [0, 1],
    [2, 4],
    [1, 4],
    [0, 3],
    [4, 5],
    [2, 4],
    [0, 1],
    [3, 5],
    [1, 4],
    [3, 5],
    [2, 4],
    [0, 3],
    [4, 5],
    [2, 3],
    [0, 1],
    [2, 4],
    [3, 5],
    [2, 4],
    [0, 1],
    [3, 5],
  ],
  rune: {
    split: 0.8,
    fan: 0.75,
    hops: 3,
    hop: 1.15,
    // Walking this far fills the circle. Radius and damage grow by these shares.
    walk: 190,
    wide: 0.85,
    heavy: 0.55,
    zone: 2.6,
    zoneShare: 0.24,
    zoneEvery: 0.4,
    zoneMost: 9,
    ghost: 0.9,
    ghostShare: 0.7,
    pull: 1.7,
    drag: 0.68,
  },
  branch: {
    ember: { need: 8, radius: 190, damage: 1.35, near: 170, bonus: 0.38 },
    sooty: { need: 26, radius: 240, cloud: 88 },
    guard: { every: 6.5, block: 3.2 },
    shards: { count: 6, share: 0.6, reach: 320 },
    hunt: {
      bonus: 0.75,
      each: 2,
      cap: 24,
      radius: 125,
      blast: 40,
    },
    chain: { count: 3, share: 0.95, reach: 200 },
    full: { need: 27, radius: 1.25, push: 1.7 },
    shut: { cap: 0.65, radius: 1.25 },
    open: { take: 0.58, near: 1.35, cap: 1.12, stay: 3.6 },
    more: { most: 24, damage: 1.35 },
    cut: { every: 0.9, hang: 0.55, pull: 120 },
    closed: { hold: 0.6, damage: 1.3, link: 1.5 },
    burst: { last: 7, radius: 130, damage: 3.2 },
    quick: { every: 4.4, radius: 1.3, damage: 1.7 },
    deep: { slow: 0.42, keep: 0.6, every: 7.5 },
    back: { pull: 0.55, echo: 1.7, push: 1.7 },
  },
  // Harm shrugged off after choosing, for each trade and branch. Below 0 hurts more.
  branchArmor: [
    [0, -0.1],
    [0.24, 0.2],
    [0.3, 0.14],
    [0.2, 0.24],
    [0.3, 0.2],
    [0.2, 0.2],
    [0.2, 0.2],
    [0.2, 0.2],
  ],
  // In story stages before the branch is known, so no trade starts behind.
  storyArmor: [0.62, 0.28, 0.36, 0.36, 0.36, 0.36, 0.36, 0.36],
  // The same for damage, until the path is chosen.
  storyDamage: [0.92, 1.3, 1.7, 1.3, 1.3, 1.3, 1.3, 1.3],
  // Stronger object from `wake` on. A startled crowd arrives `before` seconds
  // ahead, then one wave of light hits everything within `reach`.
  woken: {
    before: 3,
    crowd: 14,
    // A second crowd follows, and the object works twice as fast for a while.
    again: 5,
    rush: 11,
    reach: 330,
    blast: 70,
    power: 1.5,
    furnace: { delay: 0.35, wider: 1.3, share: 0.7 },
    mirror: { share: 0.75 },
    stamp: { every: 0.8, wider: 1.6 },
  },
  // Tougher enemies that carry a rune. They step out of the fog again if outrun.
  elites: {
    at: [50, 115, 227],
    types: [0, 2, 0],
    health: 8,
    size: 1.6,
    far: 430,
  },
  // One optional bargain on the map.
  risk: {
    x: 380,
    y: -420,
    start: 66,
    pain: 30,
    coins: 20,
  },
  // The last boss closes its doors. Each reaction breaks one, or time does.
  doors: { count: 3, guard: 0.45, seconds: 15 },
  // Levels with nothing left to choose are paid at once without a screen:
  // health below this share, coins otherwise.
  spare: { heal: 30, coins: 12, hurt: 0.7 },
  coins: { kill: 0.03, elite: 5, boss: 15, win: 30, rune: 8 },
  // One of these happens each run. Unlisted numbers stay at 1.
  nights: [
    {
      near: 0.84,
      exp: 1.1,
    },
    {
      dash: 0.7,
      pull: 1.6,
    },
    {
      steam: 0.55,
      scald: 90,
    },
    {
      heal: 0.5,
      coins: 2,
    },
    {
      speed: 1.06,
      burn: 2,
    },
    {
      health: 1.14,
      cracked: 0.3,
      cost: 60,
    },
    {
      pack: 1.4,
      bounty: 4,
      cost: 60,
    },
    {
      walk: 0.94,
      ward: 6,
      cost: 60,
    },
  ] as Night[],
  // The crowd of the stages. Most who come are small: one or two blows each, no
  // tricks of their own, and worth little. The few full-sized ones matter.
  // Free Night against the plain numbers: enemy health, and for
  // each trade the harm it takes and the strength it has there. The mirror needs
  // longer between two blocks, or it never loses.
  free: {
    health: 1.4,
    bite: [1.4, 2.1, 1.1, 1.05, 1.6, 1.7, 1.3, 1.3],
    force: [1.1, 0.4, 1.45, 1.88, 0.53, 0.85, 1.36, 1.42],
    block: 1.9,
  },
  swarm: {
    cap: 300,
    small: 0.84,
    health: 1.6,
    harm: 2.4,
    // Aimed blows are what kills: a dash, a scald or a hot trail in the stages.
    aimed: 2.1,
    // Small scissors that dash too, how many lanes at once, and how soon the
    // next pot may throw.
    keen: 0.3,
    lanes: 5,
    splash: 11,
    // This many bodies on the walker is a pile, and it is told as one.
    pile: 6,
    // Slowest, and how much faster the quickest few are.
    pace: [0.9, 0.9],
    fastest: 92,
    size: 0.76,
    // What one small enemy counts for in sparks, coins, finds and objects.
    worth: 0.066,
    // How many times the plain rate they come at, and how many at a time.
    rate: 8,
    pack: [3, 6],
    // Share that comes from where the walker is heading, and how far they lead.
    ahead: 0.5,
    lead: 1.1,
    // How wide they fan out until this close.
    fan: 0.62,
    near: 120,
    // Each body more that touches adds this much harm, up to a limit. A bump
    // never takes more than a share of all health, nor the last bit at once.
    press: 0.12,
    pressMost: 1.9,
    bumpMost: 0.19,
    mercy: 0.25,
    // Straying less than this from one place draws more of them, up to so many
    // times more.
    stay: [110, 300],
    gather: 1.2,
    grim: 3.2,
    // And they bite harder by this much.
    spite: 0.5,
    recoil: 48,
    // Small ones give way to a walker who pushes into them.
    part: 46,
    aside: 150,
    // Weighed kills in the last moments that make a full rush, and its speed.
    rush: 14,
    rushFade: 1.5,
    haste: 0.1,
    // Width of every skill, and shots more at a time, for each trade.
    reach: [1.15, 1.4, 1.85, 1.6, 1.3, 1.35, 1.4, 1.4],
    shots: [0, 2, 2, 2, 2, 1, 2, 1],
    // Strength of everything a trade deals here, and what each fog level adds.
    // Tough enemies ask more of a trade that strikes many weakly.
    // The first district teaches, so it has none of this.
    force: [1.5, 1.22, 1.63, 0.86, 0.45, 0.9, 1.92, 1.6],
    rise: [0.05, 0.15, 0.05, -0.085, -0.15, 0.07, -0.1, -0.06],
    // How much more comes in the last half minute.
    end: 1.3,
    // Share of the healing a new level gives in the stages.
    heal: 0.35,
    // How often each kind turns up among those a stage has.
    mix: [1, 0.5, 0.28, 0, 0, 0.35, 0.5, 0.35, 0, 0.45, 0.4],
    // The kind that leads a shift comes this many times as often.
    first: 1.7,
    // Harm of a touch climbs from this share to the whole over so many seconds,
    // so somebody who first looks around gets to see what comes.
    gentle: [0.35, 25],
    // However late it gets, nobody in the crowd walks faster than this: a walker
    // who sees a way out can take it. And how much of the late harm counts here.
    top: 118,
    late: 0.1,
    // The same for how much health the late crowd has.
    tough: 0.95,
    // Learning time at the start of the very first stage.
    lesson: 24,
  },
  // Holding one spot. After a calm start the enemies answer it themselves: some
  // stop outside the weapons and throw, scissors dash at whoever has not moved,
  // pots scald the spot, and hard ones walk through the blows.
  camp: {
    // A spot is this wide, and nothing happens for the first seconds on it.
    spot: 95,
    from: 9,
    calm: 12,
    // Throwers: how far they stand from the widest skill, one more every `each`
    // seconds up to `most`, and what they throw.
    off: 34,
    each: 1.6,
    most: 7,
    throw: { every: 2.1, windup: 0.95, radius: 40, damage: 12, flight: 0.55 },
    dash: 3.4,
    pot: 3,
    brute: { every: 3.2, health: 9, harm: 1.8 },
    // Every second more on the spot, everything hurts this much more.
    grow: 0.04,
  },
  // The Street Wakes: a horde with one clear shape. Times in seconds from the
  // start. A warning by mood only, the shape, then a breath without newcomers.
  // Packs run down a red lane, straight at the walker and along the way they are
  // going: a step aside is enough, walking on is not. The clock calls them, for
  // everybody alike. First one lane, then a second beside it, then one across.
  flank: {
    level: 5,
    start: 16,
    // Seconds between two, at the start and from three quarters of the stage on.
    every: [6, 3.6],
    warning: 0.85,
    from: 330,
    speed: 235,
    lead: 0.4,
    size: [12, 26],
    apart: 24,
    // Share of the stage from which the second and the third lane come.
    beside: 0.22,
    across: 0.48,
    health: 7,
    // It was announced, so it weighs more than a plain bump.
    harm: 2.15,
  },
  // Now and then a small one stops in sight and throws at where the walker will be.
  volley: {
    level: 5,
    start: 12,
    every: [5, 2.8],
    near: 110,
    far: 240,
    ahead: 0.75,
    // How many throw at once in the last quarter.
    most: 3,
  },
  // How the small ones of each kind move, so a crowd of irons asks for other steps
  // than one of cups. Times in seconds, turns in radians, the rest is speed.
  gait: {
    sway: 0.3,
    dart: { every: 1.5, stop: 0.5, slow: 0.25, fast: 1.38 },
    glide: { turn: 0.95, pace: 1.12 },
    press: { turn: 1.25, pace: 1.2 },
    tumble: { every: 1.9, stop: 0.95, slow: 0.12, fast: 1.75 },
    drift: { turn: 0.8, pace: 1 },
    fly: { turn: 2.5, pace: 1 },
    near: 105,
  },
  // Touching a wet sheet: this much slower for so many seconds.
  wet: { slow: 0.26, seconds: 1.6 },
  // Giants from the second district on lead their shift. Each kind marks the
  // ground in its own way, always `windup` of camp.throw before it strikes.
  lead: {
    level: 5,
    aim: 2.6,
    near: 430,
    health: 1.7,
    fan: 74,
    ring: 100,
    line: 66,
    cases: 5,
    flock: 11,
  },
  horde: {
    at: [60, 126],
    late: [60, 132, 205],
    warning: 5,
    seconds: 17,
    breath: 6,
    health: 0.5,
    // Bodies at full size, and how much of that the first and the last stage get.
    size: 200,
    least: 0.36,
    each: 0.055,
    from: 430,
    wall: {
      wide: 540,
      rows: 4,
      speed: 60,
      thin: 95,
      left: 0.3,
      slow: 0.7,
      again: 8,
    },
    ring: {
      from: 400,
      to: 78,
      closing: 15,
      gap: 0.85,
      last: 0.36,
      turn: 0.13,
      stray: 0.16,
    },
    rivers: { wide: 150, speed: 98, off: 90, every: 0.24 },
    stampede: { speed: 235, every: 2.7, wide: 120 },
  },
  // Umbrellas open for a while and shelter whoever stands under them.
  canopy: { every: 6, seconds: 2.2, radius: 74, guard: 0.3 },
  // Irons leave hot patches behind them while you are near.
  press: {
    near: 340,
    every: 0.75,
    seconds: 2.4,
    radius: 25,
    most: 26,
    damage: 5,
  },
  // Things that fall out of a broken suitcase.
  inside: { count: 2, types: [0, 1] },
  // The driverless tram charges along a marked lane.
  // Seconds from beating a boss to the next screen. The clock on the wall counts
  // too, so a slow machine does not stretch it.
  victory: 1.8,
  // One More Street: after a clear, up to three risky stretches. `pots` is the
  // whole bonus after each, as a share of what a repeat clear pays. Rain brings
  // a bigger, slower crowd. The blind street brings strangers and two giants. On
  // the last street few come, but they are quick and hard. `dark` is how much
  // of the light is gone.
  more: {
    most: 3,
    seconds: 45,
    pots: [0.55, 1.3, 2.6],
    // Rain: enemies wade through puddles, and gusts shove the whole street
    // sideways, first one way, then the other. `light` is how far each enemy
    // flies: umbrellas most, irons and suitcases least.
    rain: {
      puddles: 22,
      reach: 620,
      wade: 0.45,
      every: 7,
      blow: 1.8,
      push: 105,
      you: 28,
      light: [1, 1, 0.8, 0, 0, 2.1, 0.35, 0.45, 0, 1.4, 1.8],
    },
    kinds: [
      {
        crowd: 1.05,
        pace: 0.95,
        tough: 0,
        giants: 1,
        guests: 0,
        dark: 0.34,
      },
      { crowd: 1, pace: 1, tough: 0.3, giants: 2, guests: 0.4, dark: 0.54 },
      {
        crowd: 0.85,
        pace: 1.14,
        tough: 0.55,
        giants: 1,
        guests: 0.2,
        dark: 0.76,
      },
    ],
  },
  // Full Lamp: at most one a stage, and not in every stage. Enemies run from it.
  glow: {
    chance: 0.4,
    from: 0.35,
    until: 0.75,
    away: 230,
    seconds: 8,
    warning: 2,
    flee: 1.35,
    boss: 0.45,
    reach: 430,
  },
  // The fog closes in on high ranks. `at` is a share of the stage. Each ring is
  // shown for `notice` seconds, then the fog walks to it in `walk` seconds. The
  // last ring is far wider than any warning, so there is always room to dodge.
  closing: {
    rank: 3,
    at: [0.6, 0.75, 0.88],
    radii: [700, 520, 390],
    notice: 7,
    walk: 6,
    damage: 7,
  },
  // What comes with the higher ranks: a second carrier this close behind, a
  // faster street, and how much health the visiting boss keeps.
  rank: { twin: 60, street: 0.5, guest: 0.3 },
  rail: {
    start: 0,
    windup: 1.15,
    speed: 620,
    near: 520,
    min: 0,
    past: 210,
    rest: 5.5,
    most: 1,
    each: 999,
    damage: 17,
  },
  // One rule for each district.
  rules: {
    lamps: {
      spots: [
        [-300, -150],
        [280, 190],
        [-120, 430],
        [380, -390],
        [-560, 330],
        [560, 560],
        [-520, -560],
      ],
      radius: 150,
      reach: 62,
      hold: 0.7,
      seconds: 20,
      rest: 18,
      slow: 0.55,
      heal: 1.6,
    },
    vents: {
      start: 14,
      every: 8,
      warning: 1.4,
      radius: 78,
      damage: 12,
      scald: 60,
    },
    trams: {
      start: 16,
      every: 19,
      warning: 2.1,
      tracks: [-430, 40, 520],
      speed: 1150,
      wide: 44,
      damage: 18,
      crush: 420,
    },
  },
  // Extra pieces from plain enemies, and how close loot starts to fly in.
  finds: { chance: 0.0035, pull: 120 },
  // Marks at +4 and +7, option lines and memory cards. Damage follows enemy
  // health like the objects do.
  worn: {
    slash: { every: 4, reach: 165, damage: 30 },
    guard: [30, 18],
    wisp: 12,
    flame: { radius: 150, damage: 26 },
    shard: 8,
    canopy: 12,
    tea: { radius: 90, seconds: 5 },
    cut: { rest: 4.5, speed: 620, length: 330, damage: 34 },
    soup: { every: 7, radius: 84, damage: 38 },
    jaws: 46,
    trail: { seconds: 2.6, damage: 6 },
    bag: { each: 12, damage: 34 },
    ghostTram: 70,
  },
  // Price of starting with one of a trade's other two skills.
  startCost: 40,
};

// Same game squeezed or stretched to another length. Always starts again from
// the numbers above, so stages of different lengths can follow each other.
let base: typeof C | undefined;
export function setMinutes(minutes: number) {
  base ??= structuredClone(C);
  Object.assign(C, structuredClone(base));
  const k = (minutes * 60) / C.duration,
    scale = (o: object, keys: string[], by: number) => {
      for (const key of keys) (o as Record<string, number>)[key] *= by;
    };
  C.final = minutes * 60 - 30 * Math.max(k, 0.8);
  C.duration = minutes * 60;
  scale(C, ["mini", "wake", "bind", "late"], k);
  scale(
    C,
    ["ramp", "growth", "tough", "bite", "bossBite", "haste", "packGrowth"],
    1 / k,
  );
  scale(C.steam, ["start"], k);
  for (const o of [C.dash, C.pool]) scale(o, ["start", "each"], k);
  for (const o of [...C.map.stops, C.risk]) scale(o, ["start"], k);
  scale(C.map, ["duration"], Math.max(k, 0.7));
  C.elites.at = C.elites.at.map((t) => t * k);
  C.unlockTypes = C.unlockTypes.map((t) => t * k);
  C.xp.curve = C.xp.curve.map((n) => Math.round(n * k));
}
