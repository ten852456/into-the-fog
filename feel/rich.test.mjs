import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cfg } from "./config.js";
import { made, rich, sounds, whole } from "./rich.js";
import { paste, sets } from "./choose.js";
import { old } from "./old.js";
import { keys } from "./sound.js";
import { trades } from "../trades.ts";
import { apart, describe, ours, theirs } from "./measure.mjs";
const danger = ["toll", "tramp"];
test("the game has every new sound and none of those it replaced", () => {
  const twelve = Object.keys(rich).sort();
  assert.equal(twelve.length, 12);
  for (const list of [old, sounds])
    assert.deepEqual(Object.keys(list).sort(), twelve);
  assert.deepEqual(Object.values(sets).flat().sort(), twelve);
  for (const k of twelve)
    assert.ok(!cfg.sounds[k], k + " is still the old one");
  // Each name once, and one for every trade.
  assert.equal(new Set(keys).size, keys.length);
  for (const t of trades) assert.ok(rich[t.feel], t.feel);
});
test("every new sound is clean", () => {
  for (const [key, s] of Object.entries(rich)) {
    assert.equal(s.at.length, s.parts.length, key);
    const a = whole(s);
    assert.ok(
      a.every((v) => Math.abs(v) < 1),
      key,
    );
    // It ends in silence, so it cannot click.
    assert.ok(Math.abs(a.at(-1)) < 0.004, key);
    // The same every time. Only sound.js varies the pitch.
    assert.deepEqual(a, whole(s));
    assert.equal(made(s).jobs(a).length, s.parts.length);
    // No crushed samples anywhere: nothing here sounds like an old console.
    assert.ok(
      s.parts.every((p) => !p[15]),
      key,
    );
  }
});
test("as loud as the old ones, with more body, and clear of danger", () => {
  const warnings = ["warning", "hurt", "boss", "arrival"].map((k) => ours(k)),
    far = (k, get) =>
      Math.min(
        ...[...danger.map(get), ...warnings].map((v) =>
          apart(describe(get(k)), describe(v)),
        ),
      );
  for (const key of Object.keys(rich)) {
    const a = describe(ours(key)),
      b = describe(theirs(key)),
      lift = rich[key].lift ?? 0;
    assert.ok(
      Math.abs(b.ear - a.ear - lift) < 2.5,
      key + " " + (b.ear - a.ear),
    );
    assert.ok(Math.abs(b.phone - a.phone - lift) < 2.5, key);
    assert.equal(lift > 0, danger.includes(key));
    if (!danger.includes(key)) assert.ok(far(key, theirs) > 0.3, key);
  }
});
test("pasted ZzFX code is read as numbers and nothing else", () => {
  const p = paste("zzfx(...[1.2,,90,.01,,.2,4,,-3]); // Shoot 12").parts[0];
  assert.deepEqual(p, [
    1.2,
    undefined,
    90,
    0.01,
    undefined,
    0.2,
    4,
    undefined,
    -3,
  ]);
  assert.ok(whole(paste("1,.05,220,0,.1,.2")).length > 9000);
  for (const bad of ["", "hello", "zzfx()", "[1,,alert(1)]", "[1,,9,99]"])
    assert.equal(paste(bad), undefined, bad);
});
test("the licence stays with the copied code", () => {
  const s = readFileSync(new URL("zzfx.js", import.meta.url), "utf8");
  assert.ok(s.includes("Copyright (c) 2019 - Frank Force"));
  assert.ok(s.includes("Permission is hereby granted"));
  assert.ok(!/AudioContext\(|new AudioContext/.test(s));
  // The build drops comments, so the same words ship as a file of their own.
  const plain = (v) => v.replace(/[\s-]+/g, " "),
    file = readFileSync(
      new URL("../public/zzfx-license.txt", import.meta.url),
      "utf8",
    );
  assert.ok(plain(file).includes("Copyright (c) 2019 Frank Force"));
  const words = s.slice(
    s.indexOf("Permission is hereby"),
    s.indexOf("*/", s.indexOf("Permission is hereby")),
  );
  assert.ok(plain(file).includes(plain(words).trim()));
});
