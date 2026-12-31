// The twelve effect sounds that rich.js replaced on 31 December 2026. The game no
// longer has them. Only the compare page and the tools for it read this file.
import { cfg } from "./config.js";
import { add } from "./sound.js";
export const old = {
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
  iron: [
    [188, 0.35, 0.32, 0.39],
    [472, 0.31, 0.12, 0.2],
  ],
  grind: [[116, 0.44, 0.84, 0.37, 0, 61]],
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
};
// As sound.js wants a sound. Any other key gives ours from config.js.
export function before(key) {
  const notes = old[key] ?? cfg.sounds[key];
  return {
    rate: cfg.rate,
    length: Math.ceil(
      cfg.rate * Math.max(...notes.map(([, d, , , s = 0]) => s + d)),
    ),
    jobs: (into) => [() => add(into, notes)],
  };
}
