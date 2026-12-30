// Balance desk. Seconds, world pixels, HP. Slot cap includes the boss reward.
export type Night = {
  name: string;
  bad: string;
  good: string;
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
export const C = {
  title: { th: "ฝ่าหมอก", en: "Into the Fog" },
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
      { name: "หอนาฬิกา", x: -420, y: -370, start: 30 },
      { name: "โรงหม้อไอน้ำ", x: 515, y: 280, start: 102 },
      { name: "ที่ทำการไปรษณีย์", x: -350, y: 560, start: 193 },
    ],
  },
  firstUse: 2,
  crowdGap: 40,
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
  // Also the earliest time the very last skill level can be taken.
  awaken: 225,
  // XP per cup, scissors, pot, clock and cabinet. Last curve step repeats with growth.
  xp: {
    values: [2, 3, 5, 45, 75],
    // Half-width of a spark: base + root * sqrt(its EXP), up to most.
    size: { base: 2.5, root: 0.95, most: 12 },
    // A drop joins a waiting spark this close. Past the cap, the closest two join.
    merge: 60,
    most: 26,
    curve: [16, 38, 52, 64, 78, 90, 104, 118, 130, 144, 158, 174, 190],
    growth: 20,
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
  // Each stat stops here. Later levels turn into health, coins or a shield.
  statCap: 2,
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
  tough: 0.1,
  // Object and reaction damage follows enemy health by this power.
  keep: 0.75,
  bite: 0.05,
  bossBite: 0.006,
  haste: 0.022,
  // Fastest walking multiplier.
  hasteMost: 2.8,
  // Monster name, health, speed, contact damage, radius, tint
  enemies: [
    ["ถ้วยร้าว", 16, 44, 7, 12, "#c0daea"],
    ["กรรไกรหลงทาง", 12, 84, 6, 11, "#ed968e"],
    ["หม้อคลั่ง", 42, 36, 7, 17, "#aa91dd"],
    ["นาฬิกากินคืน", 390, 70, 19, 30, "#ff9153"],
    ["ตู้กลืนเมือง", 850, 77, 23, 39, "#eb6991"],
  ] as const,
  warning: 1.45,
  blast: 94,
  pulse: 5,
  bossSpawn: 180,
  bossHeal: 20,
  deck: ["แปรงเหล็ก", "กระจกร้าว", "ซองไร้ชื่อ"],
  paths: ["คนกวาดปล่องไฟ", "ช่างกระจก", "คนส่งจดหมาย"],
  playstyle: [
    "ประชิด · กวาดฝูงแล้วระเบิดเขม่า",
    "ตั้งรับ · ปล่อยให้เงาฟาดแทนคุณ",
    "ระยะไกล · ตีตราแล้วล่าทีละตัว",
  ],
  stats: ["พลัง", "ความเร็ว", "ความอึด"],
  // Object carried by the main trade. Times in seconds, distances in world pixels.
  relics: [
    {
      name: "เตาเขม่า",
      line: "กำจัดศัตรูใกล้ตัวจนเตาเต็ม แล้วระเบิดเขม่าชะลอรอบตัว",
      woke: "ระเบิดสองระลอก วงนอกกว้างขึ้น",
      first: "เตาเต็มแล้วระเบิดเอง · ศัตรูรอบตัวช้าลง",
    },
    {
      name: "กระจกผิดเวลา",
      line: "เงาที่มาช้าฟาดวงกว้างเอง กันได้ 1 ครั้ง แล้วฟาดกลับแรงขึ้น",
      woke: "เงาฟาดทั้งข้างหน้าและข้างหลัง",
      first: "เงาที่มาช้าฟาดเอง · ถ้ากระจกกันให้ เงาจะแรงขึ้น",
    },
    {
      name: "ตราไร้ชื่อ",
      line: "ตีตราตัวอึดสุดใกล้ตัว ตัวนั้นตายแล้วตราย้ายและแรงขึ้น",
      woke: "ตรากว้างขึ้นและตีถี่ขึ้น",
      first: "ตราเลือกตัวอึดสุดเอง · ตัวนั้นตายแล้วตราแรงขึ้น",
    },
  ],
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
  stamp: {
    near: 300,
    every: 1.15,
    move: 0.4,
    radius: 56,
    damage: 15,
    grow: 0.1,
    cap: 12,
  },
  tipSeconds: 5,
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
  // Name, description, level III, damage, interval, aim range, impact radius, tint
  skills: [
    ["ไส้ไฟ", "ยิงประกายใส่ตัวใกล้", "ยิงคู่", 21, 0.95, 265, 29, "#ffc566"],
    [
      "ระฆังลม",
      "ผลักฝูงรอบตัวให้ถอย ยกเว้นบอส",
      "สั่นสองครั้ง ครั้งแรกทำให้ร้าว",
      32,
      1.29,
      0,
      157,
      "#7cebd5",
    ],
    ["ฝนขี้เถ้า", "โปรยเถ้าใส่ตัวไกล", "เถ้าติดไฟซ้ำ", 34, 1.84, 290, 76, "#ddb5fa"],
    [
      "แปรงกวาดราตรี",
      "ประชิด · กวาดแปรงรอบตัว",
      "เกี่ยวศัตรูเข้าหา",
      54,
      1.05,
      0,
      203,
      "#ff906b",
    ],
    ["ม่านเขม่า", "พ่นเขม่าชะลอศัตรู", "ค้างเป็นเมฆเขม่า", 62, 1.43, 149, 84, "#ffc16a"],
    ["ถ่านคุ", "ลากไฟผ่านศัตรู", "เผาสองทาง", 38, 0.65, 158, 30, "#ffe2ad"],
    [
      "เศษแก้วพราว",
      "เวท · สาดเศษแก้วเป็นวง",
      "แตกซ้ำอีกระลอก",
      42,
      1.18,
      260,
      99,
      "#82ece6",
    ],
    [
      "กระจกหักแสง",
      "สะท้อนกระสุนไปอีกเป้า",
      "แยกเงาสองทาง",
      26,
      0.86,
      300,
      35,
      "#abafff",
    ],
    ["เงาค้าง", "เงาโจมตีตามหลัง", "สะท้อนซ้ำอีกครั้ง", 30, 1.32, 250, 67, "#ff9bbe"],
    [
      "ซองบิน",
      "ยิงไกล · ปาจดหมายทะลุเป้า",
      "ชิ่งหาเป้าใหม่",
      37,
      1.13,
      295,
      23,
      "#91e2ad",
    ],
    ["ครั่งผนึก", "ประทับตราสองเป้าหมาย", "ระเบิดกว้าง", 23, 0.62, 315, 28, "#e1ed96"],
    [
      "จดหมายตีกลับ",
      "วกกลับหาเป้าที่มีตรา",
      "แยกเป็นสองซอง",
      48,
      1.55,
      345,
      86,
      "#ffa976",
    ],
  ] as const,
  levelGain: 0.32,
  // Pulling stops this far from the walker so a crowd never lands on top.
  pullStop: 110,
  chain: 190,
  // The four visible states. Times in seconds.
  states: [
    { name: "ติดไฟ", line: "เสียชีวิตต่อเนื่อง" },
    { name: "เขม่า", line: "เดินช้าลง" },
    { name: "ตรา", line: "จดหมายตีกลับตามหา" },
    { name: "ร้าว", line: "รอระฆังทุบให้แตก" },
  ],
  burn: { seconds: 2.4, every: 0.4, share: 0.13 },
  soot: { seconds: 2.4, speed: 0.6 },
  mark: { seconds: 6 },
  crack: { seconds: 6 },
  // Meetings of two states. Each enemy rests `rest` seconds between reactions and
  // reaction damage never starts another one, so chains always end.
  reactions: [
    { name: "ระเบิดเขม่า", line: "เขม่า + ไฟ · ระเบิดใส่ตัวรอบข้าง" },
    { name: "ตีซ้ำรอยตรา", line: "ตรา + เศษแก้ว · โดนซ้ำอีกครั้ง" },
    { name: "แตกกระจาย", line: "ร้าว + ระฆัง · แบ่งความเสียหายให้ตัวข้างๆ" },
    { name: "เมฆเขม่า", line: "เขม่า + ดูด · รวมเป็นเมฆก้อนเดียว ไฟจุดแล้วระเบิด" },
    { name: "แก้วติดไฟ", line: "ไฟ + เศษแก้ว · ไฟลามไปตัวข้างๆ" },
    { name: "ครั่งแตก", line: "ตรา + เขม่า · เขม่าฟุ้งใส่ตัวรอบข้าง" },
  ],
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
  touch: [0, 1, 2, 2, 2, 0, 3, 3, 4, 4, 4, 5],
  runes: ["แยกยิง", "ชิ่ง", "วงกว้าง", "ทิ้งไฟ", "ร่ายซ้ำ", "ดูดเข้า"],
  effects: [
    "ยิงออกสามทิศพร้อมกัน เหมาะตอนโดนล้อม",
    "เด้งต่อ 3 ครั้ง แรงขึ้นทุกครั้ง เหมาะกับฝูงแน่น",
    "เดินสะสมพลังก่อนปล่อย ยิ่งเดินไกลวงยิ่งใหญ่",
    "พื้นตรงที่โดนลุกไหม้ ล่อศัตรูให้เดินผ่าน",
    "ทิ้งเงาไว้ตรงที่ยืน เงาร่ายซ้ำจากที่เดิม",
    "ดูดฝูงมารวมก่อนตี เขม่าจะรวมเป็นเมฆ",
  ],
  // Reason shown for every pairing that is not in `fits`.
  refuse: [
    "ต้องเป็นสกิลที่พุ่งออกไปหาเป้า",
    "ต้องเป็นสกิลที่ชนเป้าแล้วไปต่อได้",
    "ต้องเป็นสกิลที่ปล่อยเป็นวง",
    "ไฟจะทับผลเดิมของสกิลนี้",
    "สกิลนี้ร่ายซ้ำแล้วไม่ต่างจากเดิม",
    "สกิลนี้ไม่มีจุดรวมฝูง",
  ],
  // Two good runes for each skill, with what the pair does. Everything else is blocked.
  fits: [
    { 0: "ประกายพุ่งสามทิศ", 1: "ประกายกระโดดจุดไฟต่อกัน" },
    { 2: "เดินให้ไกล แล้วระฆังดังทั้งถนน", 5: "ระฆังกลับด้าน ดูดฝูงเข้าแทนผลัก" },
    { 3: "เถ้าตกแล้วพื้นคุแดง", 5: "พายุเถ้าหมุนฝูงมารวมกัน" },
    { 3: "รอยแปรงลุกเป็นวงรอบที่ยืน", 4: "เงาแปรงกวาดซ้ำที่เดิม" },
    { 2: "เดินสะสมเขม่า แล้วพ่นม่านยักษ์", 5: "ม่านสูบฝูงเข้าเมฆ" },
    { 0: "ลากไฟสามแฉก", 3: "ทางไฟค้างบนพื้น" },
    { 1: "วงแก้วกระโดดไปแตกต่อ", 5: "แก้วดูดเข้ากลางวงก่อนแตก" },
    { 0: "แสงหักออกสามทิศ", 1: "แสงสะท้อนต่ออีกสามเป้า" },
    { 2: "เงาโตตามระยะที่เดิน", 4: "เงาค้างอีกตนที่เดิม" },
    { 1: "จดหมายพับมุมหาคนถัดไป", 4: "ตู้จดหมายเงายิงจากที่เดิม" },
    { 0: "ประทับตราสามทิศ", 3: "ครั่งหยดเป็นแอ่งไฟ" },
    { 4: "จดหมายอีกฉบับออกจากที่เดิม", 5: "ซองห่อฝูงมากองรวม" },
  ] as Record<number, string>[],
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
  // One level III skill with a rune wakes up once per run.
  awakenings: [
    ["ดาวตะเกียง", "ประกายแตกออกแปดทิศรอบตัว"],
    ["ระฆังหยุดเวลา", "ศัตรูที่โดนหยุดนิ่ง 0.8 วิ"],
    ["พายุเถ้า", "เถ้าตกอีกสามจุดรอบตัว"],
    ["กวาดทั้งถนน", "คลื่นแปรงวงใหญ่ตามออกไป"],
    ["เมฆเดินตาม", "เมฆเขม่าห่อรอบตัวคุณตลอด"],
    ["ล้อไฟ", "กองไฟสามกองหมุนรอบตัว"],
    ["แก้วย้อนกลับ", "เศษแก้วพุ่งกลับมาหาคุณอีกรอบ"],
    ["ลำแสงทะลุ", "แสงผ่าทุกตัวที่ขวางทาง"],
    ["เงาคู่", "เงาอีกตนระเบิดรอบตัวคุณ"],
    ["ฝูงซอง", "ปาจดหมายห้าฉบับพร้อมกัน"],
    ["ตราหลวง", "ทุกตัวที่มีตราระเบิดพร้อมกัน"],
    ["ไปรษณีย์วน", "จดหมายวนหาทุกตัวที่มีตรา"],
  ],
  // Two ways for each trade to grow after the clock falls.
  branches: [
    [
      {
        name: "เตาแดง",
        line: "แปรงและเตาติดไฟ · ใกล้ตัวแรงขึ้น",
        gain: "ยืนชิดฝูงได้ · เตาเต็มเร็วขึ้นแต่วงแคบลง",
      },
      {
        name: "เจ้าเขม่า",
        line: "เตาทิ้งเมฆเขม่าก้อนใหญ่ · ไฟจุดเมฆแล้วระเบิด",
        gain: "ฝูงช้าทั้งกลุ่ม · เตาเต็มช้าลง",
      },
    ],
    [
      {
        name: "โล่สะท้อน",
        line: "กันได้บ่อยขึ้น · เงาแรงฟาดรอบทิศ",
        gain: "อึดขึ้น · ปล่อยให้ศัตรูชนแล้วสวนกลับ",
      },
      {
        name: "พันเศษ",
        line: "เงาฟาดแล้วเศษแก้วพุ่งใส่อีกหลายตัว",
        gain: "สกิลแก้วยิงเพิ่มอีกเป้า · ทำให้ร้าวทั้งฝูง",
      },
    ],
    [
      {
        name: "ล่าหมายหัว",
        line: "ตัวที่มีตราใหญ่โดนแรงขึ้นจากทุกสกิล",
        gain: "ตัวนั้นตายแล้วระเบิด · เหมาะกับบอสและตัวอึด",
      },
      {
        name: "จดหมายลูกโซ่",
        line: "ตราลามไปอีกสามตัวทุกครั้งที่ตี",
        gain: "ซองบินและครั่งโดนเพิ่มอีกเป้า · เหมาะกับฝูง",
      },
    ],
  ],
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
  },
  // Harm shrugged off after choosing, for each trade and branch. Below 0 hurts more.
  branchArmor: [
    [0, -0.1],
    [0.24, 0.2],
    [0.3, 0.14],
  ],
  // Stronger object from `wake` on.
  woken: {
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
    name: "แท่นต่อรอง",
    x: 380,
    y: -420,
    start: 66,
    pain: 30,
    coins: 20,
  },
  // The last boss closes its doors. Each reaction breaks one, or time does.
  doors: { count: 3, guard: 0.45, seconds: 15 },
  // Leftover levels.
  spare: { heal: 30, coins: 12, shield: 6 },
  coins: { kill: 0.03, elite: 5, boss: 15, win: 30, rune: 8 },
  // One of these happens each run. Unlisted numbers stay at 1.
  nights: [
    {
      name: "หมอกหนาทึบ",
      bad: "ศัตรูโผล่ใกล้ตัวขึ้น",
      good: "EXP เพิ่ม 10%",
      near: 0.84,
      exp: 1.1,
    },
    {
      name: "กรรไกรรวมพล",
      bad: "กรรไกรพุ่งถี่ขึ้น",
      good: "ดูดประกายได้ไกลขึ้น 60%",
      dash: 0.7,
      pull: 1.6,
    },
    {
      name: "ท่อไอน้ำรั่ว",
      bad: "ท่อระเบิดถี่ขึ้น",
      good: "ไอน้ำทำร้ายศัตรูด้วย",
      steam: 0.55,
      scald: 90,
    },
    {
      name: "ตลาดมืดเปิด",
      bad: "ฟื้นชีวิตได้ครึ่งเดียว",
      good: "ได้เหรียญสองเท่า",
      heal: 0.5,
      coins: 2,
    },
    {
      name: "น้ำมันนองถนน",
      bad: "ศัตรูเร็วขึ้น 6%",
      good: "ไฟลุกนานสองเท่า",
      speed: 1.06,
      burn: 2,
    },
    {
      name: "พระจันทร์ร้าว",
      bad: "ศัตรูทนขึ้น 14%",
      good: "ศัตรูบางตัวร้าวมาก่อน",
      health: 1.14,
      cracked: 0.3,
      cost: 60,
    },
    {
      name: "เทศกาลฝูงชน",
      bad: "ฝูงใหญ่ขึ้น 40%",
      good: "ตัวถือรูนให้เหรียญสี่เท่า",
      pack: 1.4,
      bounty: 4,
      cost: 60,
    },
    {
      name: "คืนรองเท้าหนัก",
      bad: "คุณเดินช้าลง 6%",
      good: "ได้รูนแล้วมีโล่ 6 วิ",
      walk: 0.94,
      ward: 6,
      cost: 60,
    },
  ] as Night[],
  // Price of starting with one of a trade's other two skills.
  startCost: 40,
};

// Same game squeezed or stretched to another length, for comparing run lengths.
export function setMinutes(minutes: number) {
  const k = (minutes * 60) / C.duration,
    scale = (o: object, keys: string[], by: number) => {
      for (const key of keys) (o as Record<string, number>)[key] *= by;
    };
  C.final = minutes * 60 - 30 * Math.max(k, 0.8);
  C.duration = minutes * 60;
  scale(C, ["mini", "wake", "awaken", "late"], k);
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
