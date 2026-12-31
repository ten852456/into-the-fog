# เครดิต

เกมนี้ทำขึ้นเพื่อเล่นกันเอง ไม่แสวงหารายได้ ไม่มีการขายหรือโฆษณา ตัวละคร โลก ภาพ และระบบเป็นงานต้นฉบับ ได้แรงบันดาลใจด้านบรรยากาศจากนิยายแนวลึกลับยุคตะเกียงแก๊ส เช่น Lord of the Mysteries และไม่มีความเกี่ยวข้องกับผู้สร้างหรือเจ้าของสิทธิ์

## ภาพและเสียง

- ฉากบนการ์ดอาชีพสามใบ (sweep.png, mirror.png, carrier.png) สร้างด้วย AI สร้างภาพ แล้วลดสีให้ตรงกับชุดสีของเกม กรอบทองเหลืองของการ์ดวาดด้วยโค้ด
- ตัวละคร ศัตรู บอส ไอคอน เอฟเฟกต์ ของประจำอาชีพ และชิ้นส่วนเมืองใน PNG ที่เหลือ วาดด้วยโค้ดทั้งหมด
- ร่ม เตารีด กระเป๋า รถราง ไอคอนของสวมใส่ และการ์ดความทรงจำ 9 ใบ วาดด้วยโค้ดใน tools/forge.py
- ผังเมือง รางรถราง ลังไม้ แสง หมอก และวงเตือน วาดด้วยโค้ดตอนเปิดเกม
- เสียงสังเคราะห์ด้วย Web Audio ไม่มีไฟล์เสียง ฟอนต์ หรือสื่อ CC0 จากภายนอก

### State, danger and number icons

Original pixel drawings for this game by ten852456 with Codex: `icon-lab/icons.png`, with its lookup in `icon-lab/icons.json`. Colours come from the project palette in `public/items.png` and `public/icons.png`. The plain keys are 32 px drawings, `@16` keys are separate compact drawings, and the `tiny.<state>.<0-4>` gauges are 12 px. Skill and rune icons keep their original sheet.

### Title emblem and browser icon

`public/logo.png` and `public/favicon.png`, a glowing cinder held in a brass cog, are original and drawn by code in `tools/logo.py` with the game's own palette.

### Trade menu portraits

The original twelve transparent `public/portrait-*.png` files are AI-generated illustrations and their head-and-shoulders crops. OpenAI image generation used the original trade cards, item sheet and approved Letter Carrier study as references. Each trade was drawn as a calm and hurt pair, then cropped and scaled for the menu.

### Typeface

IBM Plex Sans Thai Looped, SIL Open Font License 1.1. The license ships as `font-license.txt`.

### Bell Ringer

The Bell Ringer card and paired portraits are original OpenAI image generations using the project?s own art as style references. The illustrations were resized, colour-mapped to the project palette and fitted to the existing brass frame and portrait crops. The forty walker frames were drawn separately with pixel primitives in Pillow and appended to the sprite atlas.

### Clockmaker and Lamplighter

The two cards and the calm and hurt portrait pairs are original OpenAI image generations made with this project's cards and portraits as visual references. The art was scaled and mapped to the game palette, with the existing brass frame on the cards and separate face crops for the portraits. The 80 walker frames were drawn with pixel primitives in Pillow and appended to the existing atlas.

### Weaver, Undertaker, Wet Sheet and Old Newspaper

The Weaver and Undertaker cards and four full-length portraits are original OpenAI image generations using this project's art for visual reference. They were scaled and palette-mapped, with the existing brass frame, hand-drawn wrist thread detail and separate face crops. The 80 walker frames and 20 enemy frames were drawn in code with Pillow pixel primitives.

### Walker pose studies, round 19

The nine original walkers in `round19/keys.png` were painted with OpenAI image generation from the town portraits and custom jointed guides. [agent-sprite-forge](https://github.com/0x0funky/agent-sprite-forge/tree/b04eff2879d7197150dc0cc62ced638d3f0ddeb8) by 0x0funky (2026, MIT License) provided the pose guides, pixel-grid recovery, head registration and pixel repairs. The review sheets use the game palette and street tiles.

The round 19 production atlas replaces the earlier walkers. Original OpenAI paintings supply the hit, kneeling and fallen poses. Forge recovered the pixel grids. The walking, breathing and equipment variants use registered parts of the painted figures, with separate boot contacts, hand positions and tool details. The atlas uses 32 game colours and transparency.

### Effect sound generator

`feel/zzfx.js` holds the sample generator of ZzFX v1.4.1 by Frank Force, https://github.com/KilledByAPixel/ZzFX, MIT License, copyright (c) 2019 Frank Force. The licence text stands in that file. It makes twelve effect sounds of the game: the attack of each of the eight trades, a hit on iron and its gear scrape, and the bell and steps of the horde. The recipes in `feel/rich.js` are our own. The licence ships with the game as `zzfx-license.txt`.
