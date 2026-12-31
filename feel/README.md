# ฝ่าหมอก · Night workshop

From the repository root run `npm run dev -- --port 5279` and open http://localhost:5279/feel/ . This is a separate Vite development entry. The game itself imports config.js, impact.js and sound.js from here through feel.ts, so values tuned in the workshop reach the game. draw.js is for the workshop only. Scroll the phone panel for the remaining controls. Tap Strike or the street for audio. Choose a trade and Fight for a 30-second cycle. Before removes impact feedback while preserving danger information. Five overlays ember, bell, ash, shard and letter. The quiz hides each example after 480 ms, then waits for a choice.

## Integration

- Create one `audio()` from sound.js. Call `unlock()` on the first gesture. Call `update('menu'|'town'|'danger'|'boss')` on scene changes and after changing the shared config. The context suspends on hide. Four synchronized 16-second mono loops use generated partials and filtered noise. No external audio, samples or downloads. Runtime PCM uses more memory than the shipped source.
- `play(key, semitones)` takes keys from config.js. Pass streak for spark and rarity index times four for gear. Same-key events coalesce within 55 ms. Twelve effect voices, three reserved slots for loud events, plus four music layers. A soft limiter follows the music and effects buses.
- Create one `impact(bus)`. Call `wind(trade, weight)` at attack input, then `land({trade,weight,type,material,marked,now})` per contact. Use one monotonic millisecond clock. Apply maximum returned shake and pause per batch, never their sum. Keep walking independent of the attack pose. The lab simulates contact and respawn on stationary props. Its Before view is a stripped baseline, not a replay of the live game.
- Use draw.js with a Canvas 2D context. Layer ground and fog, friendly effects, enemies, hero, then warnings. All twelve skill slots have weight mappings in config.js. Some share representative shapes. Ember and furnace use a pale flame, seals use teal and gold. Integration on d1ce689 must replace friendly orange in config.ts skill slots 0, 3, 4, 11 and art.ts around 72–99, 445–451, 494 and 558. Keep hostile warnings around 310–372 distinct. Inspect baked sprite colours separately when integrating. No existing art or gameplay was modified.

## Checks

Run `node feel/check.mjs` against the server with Chrome and FFmpeg installed. Six captures land in the OS temp folder as 390 or 1440 plus color, gray or deutan and .png. The deutan matrix is an approximation. Initial grayscale lanes blended into cobbles. A bright inset edge, dark shadow, teeth and arrow now separate them from translucent friendly arcs. Individual friendly projectiles can still disappear under dense enemies by design.

Chrome desktop at 96 mixed props and five skills averaged 56.8 FPS at 390×844 and 56.7 FPS at 1440×900 over four seconds each, no horizontal overflow or console errors. This is viewport emulation, not phone hardware. Virtual time completed three fights and ten quiz answers. The scripted score is not a recognition test.

A 16-second 48 kHz mono offline render with both sliders at maximum, boss layers and 96 requests per 50 ms measured −14.5 LUFS integrated and −3.0 dBTP with FFmpeg ebur128. No clipping observed. Noise and pitch vary per run. Sound and shared config total 8,226 bytes before compression. No audio files ship.

I cannot hear this as a player does. Check brush scrape versus thud, glass echo fatigue, stamp audibility, warning dominance, loop seams, and boss bass on headphones and phone speakers. Judge the quiz unaided with sound off too.

## Fuller effect sounds

`rich.js` holds the recipes for each trade's attack, a hit on iron with its gear scrape, and the horde's bell and steps. The owner chose all twelve by ear on 31 December 2026. `zzfx.js` (ZzFX by Frank Force, MIT, licence shipped as `public/zzfx-license.txt`) turns them into samples and does nothing else. All other effects are still in `config.js`. `sound.js` plays both kinds alike: they are made piece by piece while idle, and one that is needed earlier is finished on the spot.

- **Change one.** Edit its `parts` in `rich.js`, then run `node feel/measure.mjs --level` and write down the `level` it prints.
- **Try someone else's.** `npm run compare` writes `compare/index.html`, one file for any web server, also at `/feel/compare.html` in development. Old is what the game had before, New is what it has now. Paste what the ZzFX designer page copies, `zzfx(...[...])`, under ZzFX code. It is read as numbers and never run. To keep it, put the list into `parts` with `at: [0]` and set the `level` as above.
- **Not in the game.** `compare.*`, `choose.js` and `old.js` belong to that page only. `check.mjs built` fails if any of it gets into the build.

`node feel/measure.mjs` prints how loud, deep and long each sound is beside the one it replaced, and how far it lies from the danger sounds. `node feel/compare-check.mjs` tests the page and mixes the same fight with old and new sounds (needs FFmpeg).
