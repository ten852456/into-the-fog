// Effect sounds with more body. ZzFX makes the samples, sound.js plays them.
// The owner chose all of them by ear on 31 December 2026.
//
// A sound is one or more ZzFX lists laid over each other. Lists copied from the
// ZzFX designer page fit as they are, holes and all:
//   [volume, randomness, frequency, attack, sustain, release, shape, shapeCurve,
//    slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation,
//    bitCrush, delay, sustainVolume, decay, tremolo, filter]
// `at` is when each list starts, in seconds. `level` brings the whole sound to the
// loudness of the one it replaced: `node feel/measure.mjs --level` prints it. `lift`
// is how many dB louder than that it should be, `rate` how fine the samples are.
import { buildSamples } from "./zzfx.js";
// Deep sounds have nothing above 11 kHz and are done in half the time.
const rateOf = (s) => s.rate ?? 44100;
export const rich = {
  // A stiff brush over brick: low push, dry bristles, soot falling after.
  Sweep: {
    level: 0.139,
    at: [0, 0.01, 0.07],
    parts: [
      [0.8, 0, 96, 0.012, 0.02, 0.11, 0, 1.3, -1.6],
      [
        1,
        0,
        340,
        0.035,
        0.05,
        0.13,
        4,
        1,
        -3,
        ,
        ,
        ,
        ,
        1.2,
        ,
        ,
        ,
        0.8,
        ,
        ,
        -760,
      ],
      [
        0.6,
        0,
        900,
        0.02,
        0.03,
        0.16,
        4,
        1,
        ,
        ,
        ,
        ,
        0.021,
        2,
        ,
        ,
        ,
        0.7,
        ,
        0.5,
        700,
      ],
    ],
  },
  // A heavy hand mirror: the brass back first, then glass, then its reflection.
  Mirror: {
    level: 0.364,
    at: [0, 0, 0.012],
    parts: [
      [0.5, 0, 247, 0.002, 0.008, 0.09, 0, 1.1, -0.6],
      [0.75, 0, 1180, 0.002, 0.012, 0.26, 0, 1, , , , , , , 41, , 0.085, 0.8],
      [0.42, 0, 2310, 0.004, , 0.22, 0, 1, , , , , , , 7, , 0.085],
    ],
  },
  // A letter that snaps open, and the stamp under it.
  Carrier: {
    level: 0.218,
    at: [0, 0.018, 0.02],
    parts: [
      [0.8, 0, 1500, 0.001, 0.01, 0.045, 4, 1, , , , , , 3, , , , , , , 900],
      [0.85, 0, 148, 0.002, 0.012, 0.08, 0, 1.4, -2.4],
      [0.45, 0, 420, 0.002, 0.008, 0.05, 1, 1.2, -4, , , , , 0.4],
    ],
  },
  // A hand bell of thick bronze: hum, strike and a minor third, soon damped.
  Bell: {
    level: 0.319,
    at: [0, 0, 0.003, 0],
    parts: [
      [0.7, 0, 262, 0.003, 0.03, 0.42, 0, 1, , , , , , , , , 0.11],
      [0.5, 0, 524, 0.002, 0.02, 0.34, 0, 1, , , , , , , 3],
      [0.32, 0, 629, 0.002, 0.01, 0.26],
      [0.4, 0, 1330, 0.001, , 0.06, 0, 1, , , , , , 0.6],
    ],
  },
  // An escapement in a wooden case: catch, knock, and the case answers.
  Clock: {
    level: 0.169,
    at: [0, 0, 0.052, 0.054],
    parts: [
      [0.8, 0, 1720, 0.001, 0.004, 0.03, 1, 1, , , , , , 0.7],
      [0.5, 0, 214, 0.001, 0.006, 0.045, 0, 1.2, -1.2],
      [0.7, 0, 1240, 0.001, 0.004, 0.036, 1, 1, , , , , , 0.5],
      [0.55, 0, 166, 0.001, 0.008, 0.06, 0, 1.2, -1],
    ],
  },
  // Gas that takes: a soft low breath, then the flame stands.
  Lamp: {
    level: 0.149,
    at: [0, 0.02, 0.06],
    parts: [
      [0.75, 0, 74, 0.03, 0.03, 0.13, 0, 1.2, 0.7],
      [
        1,
        0,
        190,
        0.05,
        0.05,
        0.17,
        4,
        1,
        1.4,
        ,
        ,
        ,
        ,
        1.4,
        ,
        ,
        ,
        0.8,
        ,
        ,
        -620,
      ],
      [
        0.5,
        0,
        620,
        0.03,
        0.04,
        0.15,
        4,
        1,
        ,
        ,
        ,
        ,
        0.034,
        2,
        ,
        ,
        ,
        0.6,
        ,
        0.4,
        420,
      ],
    ],
  },
  // The shuttle through the loom: wood on wood, there and back.
  Weaver: {
    level: 0.204,
    at: [0, 0.001, 0.082, 0.083],
    parts: [
      [0.9, 0, 440, 0.001, 0.006, 0.045, 1, 1.3, -3],
      [0.55, 0, 1060, 0.001, 0.003, 0.03, 0, 1, , , , , , 1.6],
      [0.9, 0, 330, 0.001, 0.007, 0.055, 1, 1.3, -2],
      [0.5, 0, 840, 0.001, 0.003, 0.03, 0, 1, , , , , , 1.6],
    ],
  },
  // Spade: the blade rings short, the earth takes it.
  Undertaker: {
    level: 0.101,
    at: [0, 0.004, 0.02],
    parts: [
      [0.6, 0, 640, 0.001, 0.008, 0.13, 0, 1, , , , , , , 97],
      [0.95, 0, 82, 0.004, 0.02, 0.14, 0, 1.5, -1.1],
      [
        1,
        0,
        230,
        0.008,
        0.03,
        0.17,
        4,
        1,
        -1,
        ,
        ,
        ,
        ,
        1.8,
        ,
        ,
        ,
        0.7,
        ,
        ,
        -520,
      ],
    ],
  },
  // A hit on iron: the blow, then a thick plate that rings out of tune.
  iron: {
    level: 0.328,
    at: [0, 0, 0.001, 0.002],
    parts: [
      [0.9, 0, 88, 0.002, 0.012, 0.1, 0, 1.4, -0.9],
      [0.75, 0, 187, 0.001, 0.02, 0.26, 0, 1, , , , , , , 53],
      [0.5, 0, 431, 0.001, 0.01, 0.24, 0, 1, , , , , , , 118],
      [0.5, 0, 1100, 0.001, 0.003, 0.05, 4, 1, , , , , , 2, , , , , , , 350],
    ],
  },
  // What scrapes along with it: slow gear teeth, not a buzz.
  grind: {
    level: 0.14,
    at: [0, 0],
    parts: [
      [
        0.7,
        0,
        71,
        0.02,
        0.1,
        0.2,
        2,
        1,
        -0.2,
        ,
        ,
        ,
        0.047,
        0.5,
        ,
        ,
        ,
        0.8,
        ,
        0.9,
        -420,
      ],
      [
        0.35,
        0,
        240,
        0.02,
        0.09,
        0.18,
        4,
        1,
        ,
        ,
        ,
        ,
        0.047,
        1.5,
        ,
        ,
        ,
        0.7,
        ,
        0.9,
        -900,
      ],
    ],
  },
  // The town's great bell through the fog. Far lower and longer than any tool.
  toll: {
    level: 0.354,
    lift: 3,
    rate: 22050,
    at: [0, 0, 0, 0.004, 0],
    parts: [
      [0.5, 0, 65.4, 0.012, 0.5, 2.3],
      [0.8, 0, 130.8, 0.006, 0.3, 1.7, 0, 1, , , , , , , , , 0.31],
      [0.5, 0, 155.6, 0.006, 0.2, 1.4, 0, 1, , , , , , , , , 0.31],
      [0.42, 0, 261.6, 0.004, 0.1, 0.9, 0, 1, , , , , , , 2],
      [0.5, 0, 392, 0.002, 0.01, 0.16, 0, 1, , , , , , 0.5],
    ],
  },
  // Many boots on wet stone, nearer with every step.
  tramp: {
    level: 0.078,
    // Ours was lost under a fight. It is danger, so this one is louder.
    lift: 9,
    rate: 22050,
    at: [0, 0.01, 0.22, 0.235, 0.45, 0.46, 0.66, 0.675],
    parts: [
      [0.8, 0, 62, 0.006, 0.05, 0.2, 0, 1.6, -0.5],
      [0.45, 0, 190, 0.012, 0.05, 0.15, 4, 1, , , , , , 2, , , , 0.7, , , -380],
      [0.9, 0, 56, 0.006, 0.05, 0.2, 0, 1.6, -0.5],
      [0.55, 0, 170, 0.012, 0.05, 0.15, 4, 1, , , , , , 2, , , , 0.7, , , -380],
      [1, 0, 60, 0.006, 0.05, 0.22, 0, 1.6, -0.5],
      [0.65, 0, 205, 0.012, 0.05, 0.16, 4, 1, , , , , , 2, , , , 0.7, , , -420],
      [1.2, 0, 52, 0.006, 0.07, 0.42, 0, 1.6, -0.3],
      [0.8, 0, 160, 0.012, 0.09, 0.4, 4, 1, , , , , , 2, , , , 0.7, , , -420],
    ],
  },
};
// A sound as sound.js wants it: how long, how fine, and jobs that each lay down one
// part, so that no single moment is long. The pitch never varies in here, because
// sound.js does that when it plays.
export function made(s) {
  const rate = rateOf(s),
    loud = s.level * 10 ** ((s.lift ?? 0) / 20),
    lasts = (p, i) =>
      s.at[i] +
      (p[3] || 9 / rate) +
      (p[4] ?? 0) +
      (p[5] ?? 0.1) +
      (p[16] ?? 0) +
      (p[18] ?? 0);
  return {
    rate,
    length: Math.ceil(rate * Math.max(...s.parts.map(lasts))) + 1,
    jobs: (into) =>
      s.parts.map((p, i) => () => {
        const [volume, , ...rest] = p,
          from = Math.round(s.at[i] * rate),
          b = buildSamples(rate, volume, 0, ...rest);
        for (let k = 0; k < b.length && from + k < into.length; k++)
          into[from + k] += b[k] * loud;
      }),
  };
}
// The sounds of the game that are made this way.
export const sounds = Object.fromEntries(
  Object.entries(rich).map(([key, s]) => [key, made(s)]),
);
export function whole(s) {
  const m = made(s),
    a = new Float32Array(m.length);
  for (const job of m.jobs(a)) job();
  return a;
}
