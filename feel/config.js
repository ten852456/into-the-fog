// Durations in ms, distances in logical pixels, gains linear.
export const cfg = {
  pause: 42,
  shake: 3,
  push: 24,
  music: 0.52,
  effects: 0.74,
  opacity: 1,
  // Attack multipliers and presentation caps.
  multipliers: {
    heavy: 1.45,
    critical: 1.55,
    reaction: 1.24,
    kill: 1.85,
    boss: 1.3,
  },
  flash: 55,
  killFlash: 110,
  maxShake: 5,
  warningDim: 0.42,
  warningGap: 1600,
  bossPush: 0.08,
  potPush: 0.47,
  // Gain automation uses seconds. Loop duration matches the four 4s measures.
  mute: false,
  reduceShake: false,
  reduceFlash: false,
  pauseGap: 260,
  voices: 12,
  group: 0.055,
  loop: 16,
  rate: 22050,
  master: 0.4,
  limit: 0.84,
  weights: {
    light: { wind: 60, strike: 44, settle: 135, force: 0.52, pitch: 1.2 },
    medium: { wind: 105, strike: 55, settle: 210, force: 0.79, pitch: 1 },
    heavy: { wind: 178, strike: 65, settle: 340, force: 1.35, pitch: 0.78 },
  },
  trades: { Sweep: "heavy", Mirror: "medium", Carrier: "light" },
  // Those who joined the town later. The lab shows only the first three.
  later: {
    Bell: "heavy",
    Clock: "light",
    Lamp: "medium",
    Weaver: "light",
    Undertaker: "heavy",
  },
  skills: {
    spark: "light",
    bell: "heavy",
    ash: "heavy",
    brush: "heavy",
    soot: "medium",
    ember: "medium",
    shard: "medium",
    mirror: "medium",
    afterimage: "medium",
    letter: "light",
    seal: "medium",
    return: "light",
    furnace: "heavy",
    awakened: "heavy",
  },
  // frequency, decay seconds, noise fraction, gain, onset seconds, end frequency
  sounds: {
    Sweep: [
      [330, 0.16, 0.93, 0.46, 0, 80],
      [590, 0.09, 0.9, 0.24, 0.055],
    ],
    Mirror: [
      [2440, 0.078, 0.56, 0.34],
      [3130, 0.32, 0.02, 0.14, 0.18],
    ],
    Carrier: [
      [1850, 0.045, 0.95, 0.52],
      [990, 0.038, 0.84, 0.32, 0.026],
    ],
    // A low brass bell with its hum.
    Bell: [
      [392, 0.42, 0.02, 0.27, 0, 388],
      [1046, 0.26, 0.02, 0.12],
      [196, 0.5, 0.05, 0.18, 0.01],
    ],
    // One dry tick and the catch behind it.
    Clock: [
      [2900, 0.026, 0.45, 0.4],
      [1450, 0.034, 0.3, 0.3, 0.05],
    ],
    // Oil that takes: a soft rush upwards.
    Lamp: [
      [320, 0.24, 0.96, 0.46, 0, 1150],
      [150, 0.12, 0.6, 0.2, 0.02],
    ],
    // The shuttle against the frame, there and back.
    Weaver: [
      [760, 0.04, 0.5, 0.38],
      [1080, 0.045, 0.35, 0.24, 0.07],
    ],
    // Iron into earth.
    Undertaker: [
      [130, 0.2, 0.92, 0.56, 0, 62],
      [840, 0.05, 0.6, 0.18],
    ],
    china: [
      [1270, 0.21, 0.08, 0.23],
      [2165, 0.13, 0.06, 0.15],
    ],
    iron: [
      [188, 0.35, 0.32, 0.39],
      [472, 0.31, 0.12, 0.2],
    ],
    wood: [[310, 0.105, 0.51, 0.41, 0, 120]],
    brass: [
      [465, 0.47, 0.03, 0.29],
      [1180, 0.29, 0.06, 0.15],
    ],
    thud: [[146, 0.27, 0.15, 0.85, 0, 46]],
    stamp: [[240, 0.16, 0.28, 0.66, 0, 68]],
    critical: [
      [830, 0.21, 0.13, 0.32],
      [1310, 0.2, 0.04, 0.25, 0.05],
    ],
    reaction: [[375, 0.23, 0.55, 0.47, 0, 930]],
    boss: [[104, 0.55, 0.35, 0.64, 0, 39]],
    kill: [
      [570, 0.37, 0.79, 0.49, 0, 72],
      [96, 0.4, 0.1, 0.55, 0.04, 49],
    ],
    hurt: [[282, 0.34, 0.3, 0.55, 0, 69]],
    warning: [
      [694, 0.14, 0.05, 0.43],
      [925, 0.24, 0.06, 0.45, 0.14],
    ],
    spark: [[984, 0.16, 0, 0.19, 0, 1150]],
    level: [
      [330, 0.55, 0, 0.29],
      [495, 0.49, 0, 0.29, 0.14],
      [880, 0.76, 0, 0.25, 0.31],
    ],
    wake: [[119, 0.62, 0.39, 0.37, 0, 317]],
    awakening: [
      [165, 1, 0.1, 0.46],
      [492, 1, 0.02, 0.33, 0.24],
      [739, 1.2, 0, 0.29, 0.42],
    ],
    arrival: [
      [81, 1.8, 0.28, 0.63, 0, 47],
      [143, 1.4, 0.17, 0.29, 0.4],
    ],
    defeat: [
      [104, 1.6, 0.5, 0.58, 0, 35],
      [554, 1.7, 0, 0.24, 0.55],
    ],
    coin: [
      [1390, 0.12, 0, 0.19],
      [1860, 0.24, 0, 0.19, 0.055],
    ],
    // Home with the bonus: a door bell, a latch, then coins into a tin.
    // The Street Wakes: a bell far down the street, then many feet.
    toll: [
      [98, 2.8, 0.01, 0.62, 0, 93],
      [196, 2.2, 0, 0.2, 0.01],
      [277, 1.5, 0, 0.1, 0.02],
      [49, 2.4, 0.2, 0.35, 0],
    ],
    tramp: [
      [58, 0.5, 0.75, 0.6, 0, 44],
      [66, 0.5, 0.75, 0.5, 0.21, 46],
      [54, 0.5, 0.75, 0.55, 0.43, 42],
      [63, 0.9, 0.75, 0.5, 0.64, 40],
    ],
    // Cutting through: each kill in a rush a step higher.
    cut: [
      [520, 0.09, 0.35, 0.3, 0, 260],
      [1040, 0.06, 0, 0.1],
    ],
    // Something met for the first time.
    find: [
      [880, 0.5, 0, 0.16],
      [1318, 0.7, 0, 0.16, 0.09],
    ],
    bank: [
      [1318, 0.9, 0.01, 0.24],
      [1047, 1.1, 0.01, 0.24, 0.16],
      [150, 0.18, 0.5, 0.4, 0.42, 70],
      [523, 1.4, 0, 0.2, 0.5],
      [659, 1.4, 0, 0.2, 0.62],
      [784, 1.6, 0, 0.22, 0.74],
    ],
    gear: [
      [369, 0.28, 0.21, 0.29],
      [552, 0.4, 0.02, 0.21, 0.08],
    ],
    success: [
      [442, 0.31, 0, 0.24],
      [665, 0.39, 0, 0.24, 0.1],
    ],
    failure: [[218, 0.28, 0.19, 0.33, 0, 109]],
    button: [[663, 0.055, 0.21, 0.17, 0, 373]],
    grind: [[116, 0.44, 0.84, 0.37, 0, 61]],
  },
  // beat in seconds, partial, duration, amplitude
  bells: [
    [1, 329, 3, 0.13],
    [6.5, 246, 3, 0.12],
    [10, 349, 3, 0.11],
    [13, 185, 2, 0.16],
  ],
  gold: "#fff1ba",
  teal: "#86eee0",
  danger: "#ff5836",
  materials: {
    china: "#d7e3dd",
    iron: "#8593a1",
    wood: "#b39171",
    brass: "#d9bd79",
  },
  fight: 30000,
  interval: 720,
  warningTime: 1100,
  quizTime: 480,
  particles: 160,
};
