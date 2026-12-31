import { cfg as C } from "./config.js";
// Call wind at input and land at contact. Never suspend input or movement.
export function impact(sound, settings = C) {
  let next = 0;
  return {
    wind(trade, weight = C.trades[trade] || C.later[trade]) {
      sound.play(trade, 0, undefined, C.weights[weight].pitch);
      return C.weights[weight];
    },
    land({
      trade,
      material,
      type = "normal",
      marked = false,
      weight = C.trades[trade] || C.later[trade],
      now = performance.now(),
    }) {
      const heavy = weight === "heavy" || type === "heavy",
        boss = type === "boss",
        kill = type === "kill";
      const force = C.weights[weight].force * (C.multipliers[type] || 1);
      let pause = 0;
      if (heavy && now >= next && settings.pause) {
        pause = Math.min(60, Math.max(20, settings.pause));
        next = now + C.pauseGap;
      }
      if (type !== "normal" && type !== "heavy") sound.play(type);
      if (heavy) sound.play("thud");
      if (marked && trade === "Carrier") sound.play("stamp");
      sound.play(material);
      if (material === "iron") sound.play("grind");
      return {
        pause,
        shake: settings.reduceShake
          ? 0
          : Math.min(C.maxShake, settings.shake * force),
        push:
          settings.push *
          force *
          (boss ? C.bossPush : material === "iron" ? C.potPush : 1),
        flash: settings.reduceFlash ? 0 : kill ? C.killFlash : C.flash,
        force,
      };
    },
  };
}
