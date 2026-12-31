# Cinder & Cog

The name lives in `name.ts`. `tools/logo.py` draws the title emblem and the browser icon.

A survival action game set in a gaslight town, built with Phaser, TypeScript and Vite. English is the default. Thai is one tap away on the title and in settings.

**Play it:** https://ten852456.github.io/into-the-fog/

## Run it

Node.js 24 and npm:

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5226 --strictPort
```

Drag, or use the arrow keys, to walk. You attack by yourself. Esc pauses.

## The game

- **Stages.** Three districts of five stages, then The Fog Below, which has no last floor. Stages last 3 minutes, boss stages up to 5. Each teaches at most two new things.
- **Fog levels.** Every cleared stage can be replayed at levels 2 to 5. Each adds one rule and pays more. The highest level open always pays in full.
- **Trades.** Eight, each with its own object, three skills and two paths. Three are there from the start; the others join after 1-5, 2-5 and 3-5, the Weaver and the Undertaker after 1-5 and 2-5 at fog level 3.
- **Shifts and leaders.** After each horde the street changes who walks it. A leader with one habit of its own comes in the quiet between.
- **Kills shorten waits.** Each trade in its own way, never by more than a fifth of a wait. The object's dial shows it.
- **Gear.** Three slots, four rarities. Forging to +7 never breaks anything. Traits can be rerolled one at a time. Scrapping returns 80% of what was spent.
- **Memories.** One card from every enemy and boss, with odds and a guaranteed count.
- **One More Street.** After a clear, take the reward home or walk up to three more streets for a bonus. A fall loses only that bonus.
- **Full Lamp.** A rare can of oil that makes enemies run for 8 seconds.
- **Fog Closes In.** From fog level 3 the safe ground shrinks near the end.
- **Free Night.** The original 5-minute run. Gear has no effect there.

- **On a phone.** Upright or on its side, whichever way it is held. After a pause the street counts three back in. Settings offer a cooler picture, vibration where the browser has it, and how to put the game on the home screen.

No real money, ads, daily login or energy. A lost run keeps what was found and gives no hidden help.

## Saves

`fogSave` in localStorage, version 3. Every older format loads, and the save it replaced stays beside it as `fogSaveV1` or `fogSaveV2`. The title screen can copy, load and reset a save.

## Where things are

| File                       | Holds                                                                 |
| -------------------------- | --------------------------------------------------------------------- |
| `text/en.ts`, `text/th.ts` | Every word a player reads                                             |
| `config.ts`                | Combat numbers                                                        |
| `stages.ts`                | Stages, fog levels, what each stage is known for, tasks               |
| `gear.ts`                  | Gear, forge, traits, memories                                         |
| `save.ts`                  | Saves, rewards, goals                                                 |
| `rules.ts`                 | The fight itself, without screen or sound                             |
| `install.ts`               | The home screen: picture of how, and whether it is there already      |
| `feel.ts`, `feel/`         | Weight, debris, sound and music. `feel/README.md` covers the workshop |
| `tools/forge.py`           | Draws the added enemies, gear icons and cards. Needs Pillow           |
| `tools/street.py`          | Draws the Wet Sheet and the Old Newspaper                             |

## Check it

- `npm test` and `npm run build`
- `node check.mjs` plays everything in installed Chrome at both sizes. Name parts to run fewer: `lean` (counts words, sizes and colours on every screen, upright, sideways and wide), `phone` (turning, notches, counts, shakes), `ui`, `hub`, `back`, `stages 0`, `stages 1`, `stages 2`, `ranks`, `runs`, `built`, `fps`. Parts can run side by side with different `PORT`s, but run `fps` alone.
- `node gap.mjs` shows what skill is worth: where players of different skill lose health and what could have been avoided. `WHO=weak,strong,circle` picks them.
- `npm run compare` makes a page to compare effect sounds and try others, `compare/index.html`. It is no part of the game. See `feel/README.md`.
- `node career.mjs 40` simulates whole saves. `CLIMB=1` adds the fog levels, `HARD=3` one try at level 3, `STREET=3` the extra streets and when to stop. `node balance.mjs 60` does Free Night.

Results and open points are in [UX-REVIEW.md](UX-REVIEW.md).

## Publish

`npx vite build --base=./`, then upload everything in `dist`. Any sub-folder works, but it needs a web server. `app.webmanifest` is written by the build and starts from its own folder.
