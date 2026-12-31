# Into the Fog · Round 10, three thrills

## What is new

- **One More Street.** After a clear, go home or walk on for 45 seconds, up to three times. The stage reward and gear are stored before the question appears. The screen shows the bonus held, the next bonus, your health and what a fall costs. A fall loses only the bonus. Taught in 2-4. Anyone who has reached 2-4, or played an older version, sees it on every stage.
- **Full Lamp.** In about two stages out of five a can of oil appears once, from 3-2 on. For 8 seconds enemies run, bosses move at 45% speed and the music brightens. The light blinks and a tone sounds 2 seconds before it ends.
- **Fog Closes In.** On fog level 3 and up the fog takes ground in three steps from 60% of the stage. The next ring is dashed on the street and map 7 seconds ahead. The last ring is 780 steps across.

Pictures: [the choice](round10/390-street.png) · [walking on](round10/390-street-walk.png) · [bonus lost](round10/390-street-lost.png) · [oil](round10/390-oil.png) · [Full Lamp](round10/390-glow.png) · [fading](round10/390-glow-end.png) · [next ring](round10/390-closing.png) · [fog edge](round10/390-closing-edge.png) · wide: [lamp](round10/1440-glow.png), [ring](round10/1440-closing.png)

## Home or walk on

Chance to survive each street, with the number of simulated tries:

|          | Weak      | Average   | Strong    | All       |
| -------- | --------- | --------- | --------- | --------- |
| street 1 | 46% (168) | 74% (168) | 86% (168) | 69% (504) |
| street 2 | 44% (78)  | 61% (125) | 82% (144) | 66% (347) |
| street 3 | 38% (34)  | 58% (76)  | 82% (118) | 68% (228) |

Coins a minute, against playing the same stage again (`STREET=3 node career.mjs 24 0`):

|         | Home | Up to 1 | Up to 2 | Up to 3 |
| ------- | ---: | ------: | ------: | ------: |
| Weak    | 36.8 |    35.6 |    33.0 |    30.8 |
| Average | 36.8 |    38.7 |    37.4 |    36.6 |
| Strong  | 36.9 |    40.0 |    42.6 |    48.0 |

For an average player the choices are within 5%. Weak players do better at home, strong ones by walking on. On higher fog levels walking pays 7-18% more for average players, because their gear has grown past the stage. Gear found on the extra streets is not counted.

Full Lamp does not change who wins: 89% with it and 91% without.

## Difficulty

`node career.mjs 60`, 60 saves for each player. Win rate / mean tries / most tries.

| Stage | Weak          | Average        | Strong         | Asks |
| ----- | ------------- | -------------- | -------------- | ---: |
| 1-1   | 91% / 1.1 / 3 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  100 |
| 1-2   | 94% / 1.1 / 3 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  112 |
| 1-3   | 95% / 1.1 / 2 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  120 |
| 1-4   | 90% / 1.1 / 2 | 98% / 1.0 / 2  | 100% / 1.0 / 1 |  134 |
| 1-5   | 87% / 1.1 / 3 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  148 |
| 2-1   | 78% / 1.3 / 4 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  158 |
| 2-2   | 86% / 1.2 / 3 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  166 |
| 2-3   | 97% / 1.0 / 2 | 97% / 1.0 / 2  | 98% / 1.0 / 2  |  171 |
| 2-4   | 91% / 1.1 / 3 | 97% / 1.0 / 2  | 98% / 1.0 / 2  |  176 |
| 2-5   | 78% / 1.3 / 4 | 98% / 1.0 / 2  | 98% / 1.0 / 2  |  182 |
| 3-1   | 79% / 1.3 / 3 | 90% / 1.1 / 4  | 98% / 1.0 / 2  |  189 |
| 3-2   | 79% / 1.3 / 4 | 91% / 1.1 / 3  | 94% / 1.1 / 3  |  196 |
| 3-3   | 83% / 1.2 / 3 | 94% / 1.1 / 2  | 98% / 1.0 / 2  |  204 |
| 3-4   | 79% / 1.3 / 4 | 90% / 1.1 / 3  | 95% / 1.1 / 2  |  212 |
| 3-5   | 82% / 1.2 / 4 | 100% / 1.0 / 1 | 94% / 1.1 / 3  |  219 |

- Nobody needed more than 4 tries on any story stage.
- 2-1 is harder than 1-4 for weak players: 78% against 90%, with 61% health left against 66%. Average and strong players won both nearly every time, so for them the gap does not show.
- The longest losing runs all belonged to weak Letter Carriers before that trade has a path. That trade now starts story stages with 22% more damage and more armour until the path is chosen.
- 3-5 at fog level 3 right after the story: strong 46%, average 54%, weak 21% (24 saves each).
- Free Night: dodger 75%, circling 29%.

| Fog level | Weak                 | Average              | Strong               |
| --------- | -------------------- | -------------------- | -------------------- |
| 1         | 88% / 1.1 / 0% / 0%  | 100% / 1.0 / 0% / 0% | 96% / 1.0 / 0% / 0%  |
| 2         | 92% / 1.1 / 0% / 0%  | 98% / 1.0 / 0% / 0%  | 100% / 1.0 / 0% / 0% |
| 3         | 50% / 1.9 / 11% / 4% | 83% / 1.2 / 0% / 0%  | 90% / 1.1 / 0% / 0%  |
| 4         | 46% / 2.2 / 14% / 0% | 70% / 1.4 / 2% / 0%  | 79% / 1.3 / 0% / 0%  |
| 5         | 44% / 2.2 / 16% / 5% | 73% / 1.4 / 0% / 0%  | 79% / 1.3 / 0% / 0%  |

Win rate / mean tries / over 4 / not beaten in 8. Only 3 saves each.

## Crowds on a phone

[Before](round10/before/390-crowd.png) · [after](round10/390-crowd.png), the same 96-enemy test. Broken enemies had been piling up on top of living ones. They now sink and fade, enemies keep more distance, our effects fade by up to half as the screen fills, only the newest hits are drawn whole, and the hero stands on a clear dark ring.

## Checks

70 tests, build, 102 stage runs with every trade at both sizes, 12 fog level runs, 12 Free Nights, menus in both languages, old saves and the production build pass with no console errors. 96 enemies: 56.8 FPS at 390x844 and 56.6 at 1440x900.

## Weak, or for a person to judge

- Whether 45 seconds feels tense or long, and whether the question after every clear becomes tiring.
- The new lamp music has not been heard by anyone.
- Closing fog plus doubled steam grates puts a lot of red on a phone in Laundry Row.
- Simulated players always walk to the oil. A person may ignore it.

---

# Into the Fog · Round 9, finishing

## Simulated careers

`node career.mjs 40` plays 40 saves from empty for each kind of player, all trades and both paths. Cells read win rate per run / mean tries / most tries. A loss gives no hidden help. "Cards" are level choices, "all" adds runes, paths, awakening and gear compared in the street.

| Stage | Weak          | Average        | Strong         | Asks | Power       | From gear | Cards |  All |
| ----- | ------------- | -------------- | -------------- | ---: | ----------- | --------: | ----: | ---: |
| 1-1   | 89% / 1.1 / 3 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  100 | 100/100/100 |       10% |   7.0 | 10.0 |
| 1-2   | 87% / 1.1 / 4 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  112 | 119/119/120 |       15% |   8.4 |  9.9 |
| 1-3   | 91% / 1.1 / 2 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  120 | 126/125/127 |       18% |   9.2 | 10.4 |
| 1-4   | 77% / 1.3 / 3 | 98% / 1.0 / 2  | 100% / 1.0 / 1 |  134 | 145/141/143 |       23% |   9.1 |  9.4 |
| 1-5   | 78% / 1.3 / 4 | 100% / 1.0 / 1 | 98% / 1.0 / 2  |  148 | 157/156/155 |       24% |   9.0 |  9.5 |
| 2-1   | 80% / 1.3 / 3 | 95% / 1.1 / 3  | 100% / 1.0 / 1 |  158 | 166/165/165 |       26% |   9.3 |  9.5 |
| 2-2   | 91% / 1.1 / 2 | 100% / 1.0 / 1 | 95% / 1.1 / 2  |  166 | 173/171/172 |       25% |   9.3 | 13.6 |
| 2-3   | 93% / 1.1 / 2 | 98% / 1.0 / 2  | 98% / 1.0 / 2  |  171 | 178/177/177 |       26% |   9.2 | 14.4 |
| 2-4   | 89% / 1.1 / 3 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |  176 | 182/181/181 |       26% |   9.7 | 15.0 |
| 2-5   | 85% / 1.2 / 3 | 98% / 1.0 / 2  | 98% / 1.0 / 2  |  182 | 189/188/187 |       28% |   9.0 | 14.4 |
| 3-1   | 85% / 1.2 / 3 | 95% / 1.1 / 2  | 100% / 1.0 / 1 |  189 | 200/200/200 |       32% |   9.3 | 14.5 |
| 3-2   | 74% / 1.4 / 4 | 91% / 1.1 / 2  | 95% / 1.1 / 2  |  196 | 207/205/206 |       33% |   9.2 | 14.3 |
| 3-3   | 91% / 1.1 / 2 | 95% / 1.1 / 2  | 98% / 1.0 / 2  |  204 | 212/211/212 |       33% |   9.2 | 14.3 |
| 3-4   | 85% / 1.2 / 3 | 100% / 1.0 / 1 | 98% / 1.0 / 2  |  212 | 216/219/217 |       34% |   9.2 | 14.3 |
| 3-5   | 85% / 1.2 / 3 | 93% / 1.1 / 2  | 93% / 1.1 / 2  |  219 | 222/225/219 |       34% |   9.1 | 14.2 |

- No save gets stuck. Nobody needs more than 4 tries.
- 2-1 against 1-4: weak 80% and 77%, average 95% and 98%, strong 100% and 100%. It is no longer clearly easier, but it is not clearly harder either.
- For average and strong players the bosses are not a wall. Keeping the weakest player at 4 tries without help leaves the others winning 91-100%. Difficulty for them starts at the fog levels.
- A typical lost run gives 79 coins, 4 scrap and 5.6 pieces of gear after 3.2 minutes.
- First +4 after about 10 minutes, first +7 after 31-35, first memory after 12-13.
- Level cards per stage fell from 14-25 to 7-10. All choices together are 9-15 once runes, paths and awakening are open.

### Fog levels 1 to 5

`CLIMB=1 node career.mjs 4 0`, 4 saves for each player, so read these as rough. Cells read win rate / mean tries / share needing over 4 / share not beaten in 8.

| Level | Weak                 | Average             | Strong               | Coins, win | Coins, loss | Asks |
| ----- | -------------------- | ------------------- | -------------------- | ---------: | ----------: | ---: |
| 1     | 78% / 1.3 / 0% / 0%  | 94% / 1.1 / 0% / 0% | 100% / 1.0 / 0% / 0% |        179 |          76 |  171 |
| 2     | 86% / 1.2 / 0% / 0%  | 92% / 1.1 / 0% / 0% | 98% / 1.0 / 0% / 0%  |        257 |         151 |  192 |
| 3     | 55% / 1.8 / 5% / 3%  | 85% / 1.2 / 0% / 0% | 82% / 1.2 / 0% / 0%  |        304 |         147 |  215 |
| 4     | 38% / 2.5 / 17% / 3% | 69% / 1.4 / 2% / 2% | 88% / 1.1 / 0% / 0%  |        368 |         157 |  243 |
| 5     | 34% / 2.8 / 25% / 4% | 63% / 1.6 / 3% / 0% | 61% / 1.6 / 3% / 3%  |        439 |         194 |  274 |

One direct try at fog level 3 on 3-5 right after the story, the old thick fog: strong 46%, average 42%, weak 8% (24 saves each).

A wanted trade piece takes about 6 runs or 19 minutes on level 1, 2-3 runs on level 3 and under 2 on level 5. Win rate by trade and stage on levels 2-5, favourites marked:

- Chimney Sweep 1-1* 100%, 1-2 100%, 1-3 100%, 1-4* 92%, 1-5 92%, 2-1* 100%, 2-2 67%, 2-3 75%, 2-4 60%, 2-5 60%, 3-1* 63%, 3-2 46%, 3-3 75%, 3-4 63%, 3-5* 39%
- Mirror Maker 1-1 100%, 1-2* 96%, 1-3 96%, 1-4 69%, 1-5* 32%, 2-1 59%, 2-2* 68%, 2-3 57%, 2-4* 63%, 2-5 61%, 3-1 53%, 3-2* 50%, 3-3 53%, 3-4 62%, 3-5 34%
- Letter Carrier 1-1 92%, 1-2 100%, 1-3* 92%, 1-4 100%, 1-5 75%, 2-1 44%, 2-2 86%, 2-3* 75%, 2-4 71%, 2-5* 71%, 3-1 67%, 3-2 50%, 3-3* 75%, 3-4* 67%, 3-5 80%

worn at ranks 3-5, win rate against 58% Ten Minutes Slow 70% (63), Running Hot 61% (696), Heavy Load 60% (563), Twice Over 59% (537), Hold Still 59% (621), Tea, Still Warm 58% (897), A Dress, Finished 58% (598), Smells of Sunlight 58% (448), Flying Shards 58% (746), Soup for the Lane 58% (456), Next in Line 58% (370), One Umbrella 57% (229), Passed Mark 56% (642), Lingering Soot 55% (615), Spark Fire 55% (723), Steam Jolt 53% (391). Nothing dominates. An early version of Smells of Sunlight won 85% against 65% and was cut back.

### Coins and scrap

|       | Comes from                                                                                                                                                        | Goes to                                    |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Coins | Stages (double on each first clear, up to 2.8 times by fog level), enemies, giants, bosses, spare levels, 80% of forging returned, tasks, memory sets, Free Night | Forge, reroll, build, first skills, nights |
| Scrap | Stages, scrapping gear (deeper gear gives more), repeated memories, 80% of forging returned                                                                       | Forge, reroll, build                       |

Building now costs more scrap and fewer coins. Average players hold 326 coins and 96 scrap after the story and 449 and 823 after climbing every level. Weak players still end the whole climb with about 3,100 spare scrap.

## Free Night

Dodger 76-77%, walking in circles about 30%, standing still 0%. About 9 level cards and 3 rune cards instead of 19 and 5.

## Feel and danger

- Sound, weights and timing come from `feel/` through `feel.ts`. Pauses, pushes and the lunge move only the picture, so walking and balance are untouched.
- Our effects are teal and pale gold on one sheet under the enemies. Danger alone is red-orange with a toothed edge, drawn last. Within 70 steps of danger our sheet fades to 42%. The setting offers 100, 70 and 40%.
- Offline render with boss music and 96 requests every 50 ms at full volume: peak 0.75, no clipped samples.

## First-time and returning players

| Severity | Found                                                                         | Now                                                  |
| -------- | ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| 3        | Thai said burning enemies "die continuously"                                  | Loses health over time                               |
| 3        | Pause in a stage told players to choose a path after a clock that never comes | Says when the path comes, or nothing                 |
| 2        | Power on the map and gear screens looked like two numbers                     | One "Your power", with what the stage asks beside it |
| 2        | The gauge word EXP was never explained                                        | Sparks everywhere                                    |
| 2        | A first losing try was called a new best                                      | Only after an earlier try                            |
| 2        | Settings could only be reached during a run                                   | Also on the title                                    |
| 2        | Mixed panels, switches and back buttons                                       | One style                                            |

## Text

English is the default, Thai is on the title and in settings and is kept in the save. All text is in `text/en.ts` and `text/th.ts`. Tests fail on a missing line or on words left in the code. The typeface is IBM Plex Sans Thai Looped (SIL Open Font License, 61 KB).

### The 20 Thai lines changed most

|     | Before                                    | Now                                            |
| --- | ----------------------------------------- | ---------------------------------------------- |
| 1   | เสียชีวิตต่อเนื่อง                              | ชีวิตลดลงเรื่อยๆ                                   |
| 2   | ร่ายซ้ำทุกครั้งที่ 6 แต่ทุกสกิลช้าลง 5%              | ใช้สกิลครบ 6 ครั้ง แถมฟรี 1 ครั้ง แต่ทุกสกิลช้าลง 5%      |
| 3   | แพ้ · แสงดับลง                              | ตะเกียงดับแล้ว                                    |
| 4   | คืนนี้คุณเป็นใคร                               | คืนนี้เป็นใครดี                                     |
| 5   | ของประจำอาชีพทำงานแล้ว ทุกสกิลพร้อมเร็วขึ้น 0.3 วิ | ของประจำตัวทำงานทีไร ทุกสกิลพร้อมเร็วขึ้น 0.3 วิ        |
| 6   | นาฬิกากินคืน                                 | นาฬิกาหิวโซ                                      |
| 7   | ตู้กลืนเมือง                                  | ตู้กลืนคน                                         |
| 8   | กระเป๋าหลงทาง                              | กระเป๋าไม่มีคนมารับ                                |
| 9   | ชีวิตลด 30 ทันที และตัวถือรูนโผล่มา 1 ตัว          | ชีวิตหายทันที 30 และตัวยักษ์โผล่มา                     |
| 10  | เดินสะสมพลังก่อนปล่อย ยิ่งเดินไกลวงยิ่งใหญ่         | ยิ่งเดินไกลก่อนปล่อย วงยิ่งใหญ่                        |
| 11  | พลังเกินด่าน รางวัลเหลือ 60%                   | คุณเก่งเกินด่านนี้ รางวัลเหลือ 60%                     |
| 12  | ยังไม่ติด · ของไม่พัง ระดับไม่ลด โอกาสเพิ่มเป็น 95% | ยังไม่ติด แต่ของไม่พัง ครั้งหน้าโอกาส 95%               |
| 13  | กำจัดแล้ว 300/1000 ตัว · ครบแล้วได้แน่          | ล้มไปแล้ว 300/1000 ครบเมื่อไรได้แน่                  |
| 14  | กระจกกันไว้ให้ · เงาจะฟาดกลับแรงขึ้น            | กระจกกันให้แล้ว เดี๋ยวเงาเอาคืน                      |
| 15  | ร่มกางบังตัวรอบข้าง · รอหุบหรือจับคู่สถานะ         | ร่มกางอยู่ ตัวข้างในแทบไม่เจ็บ รอหุบ หรือทำให้สถานะเจอกัน |
| 16  | ตัวใหญ่ถือรูนมาแล้ว · กำจัดเพื่อรับรูน              | ตัวยักษ์ถือรูนมาแล้ว ล้มมันเพื่อเอารูน                    |
| 17  | คนขับรอเธอที่ป้ายสุดท้ายทุกคืน จนลืมทางกลับอู่        | คนขับจอดรอเธอที่ป้ายสุดท้ายทุกคืน จนลืมทางกลับ           |
| 18  | คืนนั้นฝนตกหนัก ร่มกลับมาถึงบ้านคันเดียว            | คืนนั้นออกไปกันสองคน มีแต่ร่มที่กลับบ้าน                  |
| 19  | จัดของเสร็จตั้งแต่เมื่อคืน แล้วลืมว่าจะไปไหน         | จัดกระเป๋าเสร็จตั้งแต่เมื่อคืน พอเช้ามาไม่มีใครรู้ว่าจะไปไหน  |
| 20  | จบรอบตอนนี้                                 | ออกตอนนี้เลยไหม                                  |

### Glossary

**Core terms**

| English                   | ไทย          |
| ------------------------- | ------------ |
| Trade                     | อาชีพ         |
| Skill                     | สกิล          |
| Level                     | เลเวล / ระดับ |
| Spark                     | ประกาย       |
| Rune                      | รูน           |
| Path                      | เส้นทาง       |
| Awakening                 | ปลุกสกิล       |
| State                     | สถานะ        |
| Reaction                  | ผลจากสถานะ   |
| Object (each trade's own) | ของประจำตัว   |
| Giant                     | ตัวยักษ์        |
| Gear                      | ของสวมใส่     |
| Trait                     | ออปชัน        |
| Forge                     | ตีเหล็ก        |
| Reroll                    | สุ่มออปชัน      |
| Scrap                     | เศษ          |
| Coin                      | เหรียญ        |
| Power                     | พลัง          |
| Memory                    | ความทรงจำ    |
| Fog level                 | ระดับหมอก     |
| Free Night                | คืนอิสระ       |
| The Fog Below             | หมอกลึก       |

**Trades**

| English        | ไทย          |
| -------------- | ------------ |
| Chimney Sweep  | คนกวาดปล่องไฟ |
| Mirror Maker   | ช่างกระจก     |
| Letter Carrier | คนส่งจดหมาย   |

**Objects**

| English        | ไทย         |
| -------------- | ----------- |
| Soot Stove     | เตาเขม่า     |
| Late Mirror    | กระจกผิดเวลา |
| Nameless Stamp | ตราไร้ชื่อ     |

**Enemies and bosses**

| English                | ไทย             |
| ---------------------- | --------------- |
| Cracked Cup            | ถ้วยร้าว          |
| Stray Scissors         | กรรไกรหลงทาง    |
| Boiling Pot            | หม้อเดือด         |
| The Hungry Clock       | นาฬิกาหิวโซ       |
| The Swallowing Cabinet | ตู้กลืนคน          |
| Lost Umbrella          | ร่มไม่มีเจ้าของ     |
| Walking Iron           | เตารีดเดินได้      |
| Unclaimed Suitcase     | กระเป๋าไม่มีคนมารับ |
| The Driverless Tram    | รถรางไร้คนขับ     |

**Districts**

| English      | ไทย       |
| ------------ | --------- |
| Tea Lane     | ตรอกน้ำชา  |
| Laundry Row  | ย่านซักรีด   |
| Last Station | สถานีสุดท้าย |

**Skills**

| English       | ไทย        |
| ------------- | ---------- |
| Wick Shot     | ไส้ตะเกียง   |
| Wind Bell     | ระฆังลม     |
| Ash Rain      | ฝนขี้เถ้า     |
| Night Brush   | แปรงยามดึก  |
| Soot Veil     | ม่านเขม่า    |
| Live Coal     | ถ่านแดง     |
| Glass Burst   | แก้วแตก     |
| Bent Light    | แสงหัก      |
| Late Shadow   | เงามาช้า    |
| Flying Letter | ซองบิน      |
| Wax Seal      | ตราครั่ง     |
| Returned Mail | จดหมายตีกลับ |

**Awakened skills**

| English          | ไทย         |
| ---------------- | ----------- |
| Lamp Star        | ดาวตะเกียง   |
| Stopped Bell     | ระฆังหยุดเวลา |
| Ash on Ash       | พายุขี้เถ้า     |
| Whole Street     | กวาดทั้งถนน   |
| Walking Cloud    | เมฆเดินตาม   |
| Wheel of Coal    | ล้อถ่าน       |
| Glass Comes Back | แก้วคืนกลับ    |
| Straight Through | ทะลุหมด      |
| Two Shadows      | เงาสองตน    |
| Five Letters     | ห้าฉบับรวด    |
| Every Seal       | ตราทุกดวง    |
| Round Trip       | ส่งให้ครบ     |

**States**

| English | ไทย      |
| ------- | -------- |
| Burning | ติดไฟ     |
| Sooty   | เปื้อนเขม่า |
| Marked  | มีตรา     |
| Cracked | ร้าว      |

**Reactions**

| English    | ไทย       |
| ---------- | --------- |
| Soot Blast | เขม่าระเบิด |
| Second Cut | ซ้ำแผลเดิม  |
| Shatter    | แตกละเอียด |
| Soot Cloud | เมฆเขม่า   |
| Hot Glass  | แก้วร้อน    |
| Broken Wax | ครั่งแตก    |

**Runes**

| English | ไทย    |
| ------- | ------ |
| Split   | แยกยิง  |
| Bounce  | ชิ่ง     |
| Wide    | วงกว้าง |
| Embers  | ทิ้งไฟ   |
| Echo    | เงาซ้ำ  |
| Pull    | ดูดเข้า  |

**Paths**

| English         | ไทย          |
| --------------- | ------------ |
| Red Stove       | เตาแดง       |
| Soot Keeper     | เจ้าเขม่า      |
| Guard Glass     | กระจกคุ้มกัน    |
| Scattered Glass | เศษแก้วกระจาย |
| Last Reminder   | ฉบับสุดท้าย     |
| Chain Letter    | จดหมายลูกโซ่   |

**Gear slots**

| English | ไทย     |
| ------- | ------- |
| Tool    | เครื่องมือ |
| Coat    | เสื้อคลุม  |
| Charm   | ของพก   |

**Rarities**

| English   | ไทย   |
| --------- | ----- |
| Discarded | ของทิ้ง |
| Scratched | มีรอย  |
| Named     | มีชื่อ   |
| Haunted   | มีผีสิง  |

**Pieces**

| English            | ไทย              |
| ------------------ | ---------------- |
| Burnt Wire Brush   | แปรงลวดไหม้       |
| Pipe Hammer        | ค้อนเคาะท่อ        |
| Wick Trimmer       | กรรไกรตัดไส้ตะเกียง |
| Night Shift Coat   | เสื้อกะดึก          |
| Soot Cloak         | ผ้าคลุมเขม่า        |
| Someone's Raincoat | เสื้อกันฝนของใครไม่รู้ |
| Stopped Watch      | นาฬิกาตาย         |
| Doorless Key       | กุญแจไม่มีประตู      |
| Two-Faced Coin     | เหรียญสองหน้า      |

**Trade pieces**

| English             | ไทย             |
| ------------------- | --------------- |
| Big Brush           | แปรงหัวโต        |
| Double Stove        | เตาสองชั้น        |
| Glazier's Glove     | ถุงมือช่างแก้ว      |
| Cracked Hand Mirror | กระจกพกร้าว      |
| Mail Cape           | ผ้าคลุมกันฝนไปรษณีย์ |
| Long Stamp          | ตราด้ามยาว       |

**Traits**

| English        | ไทย       |
| -------------- | --------- |
| Lingering Soot | เขม่าติดค้าง |
| Flying Shards  | เศษกระเด็น |
| Passed Mark    | ส่งตราต่อ   |
| Spark Fire     | ไฟประกาย  |
| Hold Still     | ยืนปักหลัก   |
| Running Hot    | เลือดร้อน   |
| Steam Jolt     | ไอสะดุ้ง    |
| Next in Line   | มือไว      |
| Twice Over     | แถมให้อีกที  |
| Heavy Load     | แบกของหนัก |

**+4 and +7 marks**

| English       | ไทย     |
| ------------- | ------- |
| Keen Edge     | คมจัด    |
| Breath of Fog | โล่หมอก  |
| Follow Flame  | ไฟตามตัว |

**Memories**

| English            | ไทย           |
| ------------------ | ------------- |
| Tea, Still Warm    | ชายังอุ่นอยู่      |
| A Dress, Finished  | ตัดครั้งสุดท้าย    |
| Soup for the Lane  | ซุปของคนทั้งตรอก |
| Ten Minutes Slow   | ช้าไปสิบนาที     |
| Small Coats        | เสื้อตัวเล็ก      |
| One Umbrella       | ร่มคันเดียว      |
| Smells of Sunlight | กลิ่นแดด        |
| No Address         | ไม่ได้เขียนที่อยู่   |
| The Only Passenger | ผู้โดยสารคนเดียว |

**Nights**

| English           | ไทย         |
| ----------------- | ----------- |
| Close Fog         | หมอกประชิด   |
| Scissors Night    | คืนกรรไกร    |
| Leaking Pipes     | ท่อรั่วทั้งเมือง  |
| Back-Door Market  | ตลาดหลังร้าน  |
| Oil on the Street | น้ำมันหกทั้งถนน |
| Cracked Moon      | พระจันทร์ร้าว  |
| Crowded Night     | คืนคนแน่น     |
| Heavy Boots       | รองเท้าหนัก   |

**Map places**

| English      | ไทย          |
| ------------ | ------------ |
| Clock Tower  | หอนาฬิกา      |
| Boiler House | โรงต้มไอน้ำ    |
| Post Office  | ที่ทำการไปรษณีย์ |
| The Bargain  | โต๊ะต่อรอง     |

## Checks

- 67 tests, type check and build pass.
- All 15 stages, The Fog Below floors 1 and 5, both sizes, each trade in gear normal for the stage: 102 runs finish with no console errors. The Mirror Maker's third runs in Thai. Twelve more runs cover fog levels 2 to 5.
- 12 full Free Nights, every menu in both languages at both sizes, and the production build from a nested folder.
- Saves written by the code of all four published formats load with nothing lost.
- First load 639 KB. On simulated 4G with a slow processor the title shows after 1.7 s and play starts at 2.6 s. Portraits follow in the background, 1.2 MB in all.
- The build holds no names, emails or local paths. Screenshots are in `round9/`, earlier ones in `round9/before/`.
- 96 enemies with a full build: 56.6 FPS at 390x844 and 56.7 at 1440x900.

## Weak, or for a person to judge

- Nobody has played this on a real phone, and I cannot hear the sound. Listen for tiring glass and stamp sounds, the loop seam and boss bass on phone speakers.
- The title Into the Fog is already used by several small games on itch.io and a tabletop starter booklet. Keeping it is the owner's decision.
- Web searches covered about a dozen of the riskiest names. Seven were changed: Deep Fog, Final Notice, Quick Hands, Fog Shield, The Last Cut, Hot Blood, Ash Storm. The first five were found in other works. The remaining names were not searched one by one.
- The Thai needs a native reader. The glossary above is the place to correct names.
- The Mirror Maker on 1-5 is the weakest pair on high fog levels (32%).
- The first run on a slow phone may stutter once for about 0.2 seconds while the town is painted.

---

# ฝ่าหมอก · รอบ 8 ด่าน ของติดตัว และการเติบโต

## ผลจำลองทั้งอาชีพผู้เล่น

`node career.mjs 40` เล่นตั้งแต่เซฟว่าง 40 เซฟต่อผู้เล่น 1 แบบ ครบ 3 อาชีพ 2 ทาง สวมของที่ดีกว่า ตีเหล็ก สุ่มออปชัน และใส่การ์ดเอง ผู้เล่นอ่อนเห็นศัตรูใกล้ เห็นคำเตือนช้า 0.6 วิ และเลือกการ์ดสุ่ม 60% ผู้เล่นกลางคือตัวหลบที่ชนะโหมดอิสระ 76%

ช่องผู้เล่นคือ อัตราผ่านต่อรอบ / จำนวนครั้งเฉลี่ย / มากสุดของ 40 เซฟ ช่องพลังคือ อ่อน/กลาง/เก่ง ตอนเข้าด่านครั้งแรก พลังติดตัวคือส่วนของความเสียหายที่จะหายไปถ้าไม่มีของและขั้นอาชีพ

| ด่าน | อ่อน           | กลาง           | เก่ง            | แนะนำ | พลังจริง      | พลังติดตัว |
| --- | ------------- | -------------- | -------------- | ----: | ----------- | ------: |
| 1-1 | 87% / 1.1 / 3 | 100% / 1.0 / 1 | 100% / 1.0 / 1 |   100 | 100/100/100 |     10% |
| 1-2 | 91% / 1.1 / 2 | 93% / 1.1 / 3  | 100% / 1.0 / 1 |   112 | 119/118/119 |     14% |
| 1-3 | 85% / 1.2 / 3 | 98% / 1.0 / 2  | 100% / 1.0 / 1 |   120 | 127/124/124 |     16% |
| 1-4 | 74% / 1.4 / 4 | 87% / 1.1 / 2  | 93% / 1.1 / 2  |   132 | 141/137/139 |     22% |
| 1-5 | 61% / 1.6 / 4 | 87% / 1.1 / 3  | 98% / 1.0 / 2  |   148 | 155/151/154 |     26% |
| 2-1 | 68% / 1.5 / 4 | 91% / 1.1 / 3  | 95% / 1.1 / 2  |   160 | 168/165/165 |     27% |
| 2-2 | 74% / 1.4 / 3 | 82% / 1.2 / 3  | 95% / 1.1 / 2  |   166 | 173/171/170 |     26% |
| 2-3 | 83% / 1.2 / 3 | 85% / 1.2 / 2  | 89% / 1.1 / 2  |   172 | 176/175/176 |     27% |
| 2-4 | 71% / 1.4 / 2 | 87% / 1.1 / 3  | 87% / 1.1 / 2  |   178 | 180/178/179 |     28% |
| 2-5 | 51% / 1.9 / 4 | 82% / 1.2 / 4  | 89% / 1.1 / 2  |   184 | 187/183/183 |     31% |
| 3-1 | 53% / 1.9 / 5 | 80% / 1.3 / 3  | 85% / 1.2 / 3  |   190 | 197/195/192 |     35% |
| 3-2 | 55% / 1.8 / 3 | 73% / 1.4 / 3  | 85% / 1.2 / 2  |   195 | 202/202/198 |     36% |
| 3-3 | 44% / 2.3 / 5 | 61% / 1.6 / 4  | 71% / 1.4 / 3  |   202 | 208/207/205 |     39% |
| 3-4 | 48% / 2.1 / 4 | 71% / 1.4 / 3  | 82% / 1.2 / 3  |   210 | 216/212/211 |     39% |
| 3-5 | 41% / 2.5 / 5 | 63% / 1.6 / 4  | 66% / 1.5 / 4  |   217 | 221/219/218 |     41% |

ไม่มีเซฟใดติดค้าง ผู้เล่นกลางและเก่งไม่เกิน 4 ครั้งทุกด่าน ผู้เล่นอ่อนเกิน 4 ครั้งใน 3-1, 3-3 และ 3-5 (มากสุด 5) บอสแต่ละย่านยากสุดหรือเกือบสุดของย่านสำหรับผู้เล่นอ่อน ผู้เล่นกลางเจอ 3-3 ยากใกล้เคียงบอส 3-5 ด่านแรกหลังบอสของผู้เล่นเก่งยากเท่าหรือยากกว่าด่านต้นของย่านก่อน แต่ง่ายกว่าบอสที่เพิ่งผ่าน

| ผู้เล่น | ผ่าน 3-5 | +4 แรก | +7 แรก | การ์ดแรก | เหรียญเข้า | ใช้ตีเหล็ก | เหลือ เหรียญ/เศษ | การ์ด |
| ---- | ------: | -----: | -----: | ------: | -------: | ------: | -------------: | ---: |
| อ่อน  |  79 นาที | 11 นาที | 54 นาที |  13 นาที |    3,296 |   3,941 |      298 / 452 |  7/9 |
| กลาง |  61 นาที | 10 นาที | 44 นาที |  12 นาที |    3,052 |   3,942 |      248 / 268 |  7/9 |
| เก่ง  |  56 นาที | 10 นาที | 41 นาที |  12 นาที |    3,040 |   3,807 |      262 / 239 |  7/9 |

เป็นเวลาเล่นในด่าน ไม่รวมหน้าจอ ใช้ตีเหล็กมากกว่าเหรียญเข้าเพราะแยกชิ้นเก่าได้คืน 80%

### หมอกลึกและหมอกหนา

`node career.mjs 5 20` (5 เซฟต่อแบบ ตัวเลขจึงหยาบ)

| ชั้น  | อ่อน            | กลาง           | เก่ง            |
| --- | -------------- | -------------- | -------------- |
| e1  | 45% / 2.2 / 3  | 56% / 1.8 / 3  | 83% / 1.2 / 2  |
| e5  | 56% / 1.8 / 2  | 83% / 1.2 / 2  | 100% / 1.0 / 1 |
| e10 | 33% / 3.0 / 4  | 100% / 1.0 / 1 | 83% / 1.2 / 2  |
| e15 | 20% / 5.0 / 6  | 38% / 2.6 / 5  | 50% / 2.0 / 3  |
| e20 | 13% / 6.4 / 99 | 23% / 4.4 / 7  | 29% / 3.4 / 5  |

หมอกหนา ลอง 1 ครั้งหลังผ่านทุกด่าน (12 เซฟ) ผู้เล่นกลางผ่านย่านแรก 67-100% ย่านสอง 42-100% ย่านสาม 0-67% บอส 3-5 หมอกหนายังแทบไม่มีใครผ่าน (เก่ง 17%) เป็นความยากที่เลือกเอง

### เหรียญและเศษ

|       | ได้จาก                                                                                                                      | ใช้กับ                                                                                                  |
| ----- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| เหรียญ | จบด่าน (ผ่านครั้งแรก 2 เท่า หมอกหนา 1.6 เท่า) · ศัตรู ตัวใหญ่ บอส · การ์ดของแถม · คืนจากการแยก · ครบชุดความทรงจำ 750 ครั้งเดียว · โหมดอิสระ | ตีเหล็ก 562 ต่อชิ้นถ้าไม่พลาด · สุ่มออปชัน 20 หรือล็อกชนิด 55 · ประกอบของใหม่ 90 ขึ้นไป · สกิลเริ่มต้น 40 · เหตุประจำคืน 60 |
| เศษ   | จบด่าน · แยกของ 2-12 · คืนจากการแยก · การ์ดซ้ำ 6 หรือ 15                                                                        | ตีเหล็ก 91 ต่อชิ้น · สุ่มออปชัน 3 หรือ 8 · ประกอบของใหม่ 40 ขึ้นไป                                                |

เหรียญคงเหลือเฉลี่ยตลอดทาง (ผู้เล่นกลาง): 1-5 54, 2-5 94, 3-5 256, ชั้น 5 231, ชั้น 10 263, ชั้น 15 334, ชั้น 20 294 ไม่กองและไม่ติด ผู้เล่นอ่อนมีเศษเหลือสะสมถึงราว 1,000 ที่ชั้น 20 เพราะเหรียญหมดก่อน

## ของตื่นที่ 1:15

ความเสียหายต่อวินาทีเฉลี่ย 48 รอบ โหมดอิสระ

| ช่วง       | รวม ก่อนแก้ | รวม หลังแก้ | ของประจำอาชีพ ก่อนแก้ | หลังแก้ |
| --------- | --------: | --------: | -----------------: | ----: |
| 15 วิก่อนตื่น |        49 |        69 |                  4 |    10 |
| 5 วิแรก    |        99 |       125 |                 13 |    49 |
| 10 วิถัดมา  |        58 |        90 |                  7 |    21 |

ฝูงแตกตื่นวิ่งเข้ามาก่อน 3 วิ แล้วคลื่นแสงฟาดทั้งวง ของทำงานเร็วสองเท่า 11 วิ และแรงขึ้น 50% ถาวร โหมดอิสระยังอยู่ในเป้า หลบชนะ 76% เดินวน 23% ยืนนิ่ง 0%

เอฟเฟกต์ช่วงท้าย: วาดผลสถานะเต็มรูปเฉพาะ 5 อันล่าสุด การโจมตี 9 อันล่าสุด ที่เหลือเป็นภาพเล็กจาง ขอบวงแดงและเส้นแดงวาดทับทุกอย่างเสมอ

## ภาพ

- เริ่ม [หน้าแรก](../fog-progress/round8/390-home.png) · [แผนที่เมือง](../fog-progress/round8/390-map-first.png) · [หมอกหนา](../fog-progress/round8/390-map-thick.png) · [เดสก์ท็อป](../fog-progress/round8/1440-map-3-1.png)
- ย่าน [ตรอกน้ำชา](../fog-progress/round8/390-stage-1-2.png) · [ย่านซักรีด](../fog-progress/round8/390-stage-2-4.png) · [สถานี](../fog-progress/round8/390-stage-3-3.png) · [หมอกลึก](../fog-progress/round8/390-stage-e2.png)
- บอส [นาฬิกา](../fog-progress/round8/390-stage-1-5.png) · [ตู้](../fog-progress/round8/390-stage-2-5.png) · [รถราง](../fog-progress/round8/390-stage-3-5.png)
- ของ [เจอของกลางด่าน](../fog-progress/round8/390-find.png) · [ของสวมใส่](../fog-progress/round8/390-gear.png) · [ตีเหล็ก](../fog-progress/round8/390-forge.png) · [ได้ +4](../fog-progress/round8/390-plus4.png) · [เลือกออปชัน](../fog-progress/round8/390-reroll-choice.png) · [ความทรงจำ](../fog-progress/round8/390-memories.png)
- จบ [ผ่านด่าน](../fog-progress/round8/390-end-1-1.png) · [แพ้](../fog-progress/round8/390-loss.png) · [ข้อมูลเกม](../fog-progress/round8/390-saves.png) · [ฝูง 96 ตัว](../fog-progress/round8/390-crowd.png)

## สิ่งที่พบและแก้ระหว่างตรวจ

| ระดับ | สิ่งที่พบ                                                     | แก้เป็น                                |
| ---- | --------------------------------------------------------- | ------------------------------------ |
| 3    | กระเป๋าหลงทางแตกแล้วไม่มีของหลุดออกมา                          | ออกมาในจังหวะถัดไป แล้วปรับย่าน 3 ใหม่     |
| 3    | คนส่งจดหมายผ่านด่านต้นได้น้อยกว่าอาชีพอื่นมาก เพราะยังไม่มีเกราะจากทาง | ได้เกราะตั้งแต่เริ่มด่าน                    |
| 3    | ผู้เล่นอ่อนบางเซฟแพ้ด่านเดิม 12 ครั้ง                              | แสงสำรองหลังแพ้ แสดงไว้ในหน้าด่าน         |
| 2    | หมอกลึกมีเหรียญกองกว่า 2,500                                  | ประกอบของใหม่ และชั้นลึกให้ของที่แรงขึ้นต่อ    |
| 2    | หน้าของสวมใส่บนจอเล็กบีบกล่องรายละเอียดจนข้อความถูกทับ             | ให้เฉพาะรายการของเลื่อนได้ และเพิ่มการตรวจ |

## ผลตรวจ

- `npm test` ผ่าน 57 รายการ `npm run build` ผ่าน
- ทุกด่าน 1-1 ถึง 3-5 และชั้น 1, 2, 5 เล่นจบผ่านหน้าจอจริงแบบเร่งเวลาทั้งสองขนาด 36 ชุด ไม่มีข้อผิดพลาดในคอนโซล ชุดนี้ใส่ของ +7 เพื่อให้จบ ความยากดูจากตารางด้านบน
- โหมดอิสระ 12 ชุด หน้าจอระหว่างรอบ และรุ่น production ผ่านทั้งสองขนาด
- ศัตรู 96 ตัว ของ +7 ครบ การ์ด 3 ใบ สกิลเต็ม ชั้นที่รวมกฎ: 56.6 FPS ที่ 390×844 และ 56.7 FPS ที่ 1440×900
- โหลดแรก 603 KB จนเห็นหน้าแรก รวม 1,145 KB ที่จำลอง 4G 9 Mbps และ CPU ช้าลง 4 เท่า เห็นหน้าแรก 1.6 วิ เริ่มเล่นได้ 2.4 วิ

## ยังไม่ได้ทำหรือยังไม่ได้ตรวจ

- เป้าหมายย่อยของด่าน และของที่ช่วยเลือกการ์ดสกิล ยกไปรอบหน้า
- ยังไม่ได้ลองกับคนจริงหรือโทรศัพท์จริง
- การ์ดเลเวลราว 14-25 ใบต่อด่านยังขัดจังหวะบ่อย

---

# ฝ่าหมอก · รอบ 7 หนึ่งอาชีพต่อรอบ สถานะ รูน และจังหวะแรงขึ้น

## เทียบกับเป้าหมาย

`node balance.mjs 160` จำลอง 960 รอบต่อวิธีเดิน (160 เมล็ดสุ่ม × 6 ทาง ครบ 8 เหตุประจำคืน) ตัวจำลองเลือกการ์ดด้วยกฎเดียวกับหน้าจอ

| เป้าหมาย                        |              ผล 5 นาที |              ผล 3 นาที |
| ------------------------------ | --------------------: | --------------------: |
| ยืนนิ่ง 0%                        |            0/960 (0%) |          1% (360 รอบ) |
| เดินวน 10-35%                   |                   20% |         42% (480 รอบ) |
| หลบและเก็บ 65-85%               |                   77% |                   85% |
| ทางใดห่างจากค่าเฉลี่ยไม่เกิน 12 จุด   |               มากสุด 9 |               มากสุด 7 |
| ไม่มีสกิลเกิน 45% ของความเสียหาย    |             มากสุด 27% |             มากสุด 27% |
| สกิลครบราว 4:00-4:20 ไม่ก่อน 3:45 | เฉลี่ย 4:12 (3:49-4:29) | เฉลี่ย 2:35 (2:23-2:49) |

ส่วนที่มากกว่าสกิลใดๆ คือผลจากสถานะเจอกัน สูงสุด 38% ในทางเจ้าเขม่า นับแยกจากสกิล

| ทาง                     | หลบชนะ | เดินวนชนะ | หลบชนะ 3 นาที | สกิลแรงสุด         | ของประจำอาชีพ |  สถานะเจอกัน |
| ----------------------- | -----: | -------: | -----------: | ---------------- | -----------: | ----------: |
| คนกวาดปล่องไฟ · เตาแดง   |    84% |      16% |          92% | แปรงกวาดราตรี 18% |          17% |         23% |
| คนกวาดปล่องไฟ · เจ้าเขม่า  |    83% |      31% |          89% | แปรงกวาดราตรี 16% |          11% |         38% |
| ช่างกระจก · โล่สะท้อน      |    75% |      14% |          78% | เศษแก้วพราว 23%   |          12% |         13% |
| ช่างกระจก · พันเศษ        |    68% |      27% |          79% | เศษแก้วพราว 27%   |          18% |         10% |
| คนส่งจดหมาย · ล่าหมายหัว   |    76% |      13% |          88% | จดหมายตีกลับ 21%   |          27% | ไม่ติด 5 อันดับ |
| คนส่งจดหมาย · จดหมายลูกโซ่ |    74% |      20% |          83% | จดหมายตีกลับ 21%   |          24% | ไม่ติด 5 อันดับ |

สลับสกิลเริ่มต้นที่ปลดล็อกได้ด้วย (1,440 รอบ) หลบชนะ 77% แต่ละทางอยู่ที่ 71-87% เหตุประจำคืนแต่ละแบบให้ผลหลบชนะ 72-82%

### จังหวะแรงขึ้น (แบบหลบและเก็บ เร็วสุด / เฉลี่ย / ช้าสุด)

| จังหวะ          |                           5 นาที |              3 นาที |
| -------------- | ------------------------------: | -----------------: |
| ของประจำอาชีพตื่น |                      1:15 ทุกครั้ง |               0:45 |
| เลือกทาง        |              2:30 / 2:32 / 2:52 | 1:30 / 1:32 / 1:43 |
| ปลุกสกิล         |              3:45 / 3:45 / 3:45 |               2:15 |
| สกิลครบ         | 3:49 / 4:12 / 4:29 (98% ของรอบ) | 2:23 / 2:35 / 2:49 |

ความเสียหายต่อวินาทีในแต่ละช่วง 30 วินาที: 22, 39, 61, 68, 80, 190, 455, 913, 1691, 2336 (3 นาที: 23, 65, 80, 257, 1001, 2095) ตัวเลขนี้ขึ้นกับจำนวนและความทนของศัตรูด้วย ช่วง 1:00-2:30 จึงดูแบนทั้งที่ของตื่นแล้ว เพราะศัตรูตายหมดก่อน

เหรียญเฉลี่ยต่อรอบ 180 เมื่อหลบเก่ง และ 83 เมื่อเดินวน สกิลเริ่มต้นราคา 40 เหตุประจำคืนราคา 60 ปลดล็อกครบทุกอย่างใช้ 420 เหรียญ ได้รูนครบ 5 ช่องโดยเฉลี่ย

**3 หรือ 5 นาที** รุ่น 3 นาทีย่อทุกจังหวะลงและให้เลเวลเท่ากัน การ์ดจึงขึ้นถี่กว่า 1.7 เท่า และง่ายกว่าในตัวจำลองจนเดินวนชนะเกินเป้า ถ้าเลือก 3 นาทีต้องปรับความยากใหม่ก่อน ลองได้ที่ `?minutes=3`

## ภาพ

- ก่อนเริ่ม [เลือกอาชีพ](round7/390-trade.png) · [มีสถิติ](round7/390-trade-records.png) · [เดสก์ท็อป](round7/1440-trade.png) · [ร้าน](round7/390-shop.png)
- จังหวะ [ของตื่น](round7/390-wake.png) · [เลือกทาง](round7/390-branch.png) · [ปลุกสกิล](round7/390-awaken-offer.png) · [สกิลที่ตื่น](round7/390-awaken.png) · [บอสปิดบาน](round7/390-doors.png)
- สถานะ [ทั้งสี่](round7/390-states.png) · [เขม่าเจอไฟ](round7/390-soot-fire.png) · [เมฆเขม่า](round7/390-cloud.png) · [สมุดคำ](round7/390-words.png)
- ทาง [โล่สะท้อน](round7/390-mirror-guard.png) · [พันเศษ](round7/390-mirror-shards.png) · [ล่าหมายหัว](round7/390-carrier-hunt.png) · [ลูกโซ่](round7/390-carrier-chain.png)
- รูนเดียวกันต่างสกิล [ชิ่งกับซองบิน](round7/390-rune-1-skill-9.png) · [ชิ่งกับเศษแก้ว](round7/390-rune-1-skill-6.png) · [ทิ้งไฟกับฝนขี้เถ้า](round7/390-rune-3-skill-2.png) · [ทิ้งไฟกับครั่ง](round7/390-rune-3-skill-10.png)
- จบรอบ [ชนะ](round7/390-carrierB-win.png) · [แพ้](round7/390-death.png) · [เดสก์ท็อป](round7/1440-sweepA-win.png) · [ฝูง 96 ตัว](round7/390-crowd.png)

## สิ่งที่พบและแก้ระหว่างตรวจ

| ระดับ | สิ่งที่พบ                                  | แก้เป็น                                            |
| ---- | -------------------------------------- | ------------------------------------------------ |
| 3    | แอ่งครั่งติดไฟเป็นวงแดงทึบ เหมือนวงเตือนอันตราย | ใช้สีอำพัน สีแดงทึบเหลือไว้ให้อันตรายเท่านั้น                |
| 2    | ป้ายชื่อครั้งแรกซ้อนกันกลางจอสูงสุด 5 ป้าย       | แสดงเฉพาะสถานะและผลที่เกิด ทีละไม่เกิน 2 ป้าย ที่เหลือรอคิว |
| 2    | ภาพตัวละครขึ้นช้าตอนสลับอาชีพ                | โหลดไว้ก่อนเปิดหน้าแรก                               |
| 2    | หน้าเลือกอาชีพเกินจอเล็กเมื่อมีสถิติ             | ย่อสถิติของทั้งสองทางเป็นบรรทัดเดียว                     |

## ผลตรวจ

- `npm test` ผ่าน 31 รายการ `npm run build` ผ่าน
- เล่นเต็มรอบผ่านหน้าจอจริงแบบเร่งเวลาครบ 3 อาชีพ × 2 ทาง × 2 ขนาด ชนะครบ 12 ชุด (3 ชุดแพ้ก่อนแล้วเล่นใหม่) ไม่มีข้อผิดพลาดในคอนโซล
- รุ่น production จากโฟลเดอร์ย่อย เล่นความเร็วจริงจนของตื่นที่ 1:15 ทั้งสองขนาด ไม่มีข้อผิดพลาด
- ศัตรู 96 ตัวพร้อมชุดสกิลเต็มและรูนครบ: 57.0 FPS ที่ 390×844 และ 56.8 FPS ที่ 1440×900

## ยังไม่ได้ตรวจ

ยังไม่ได้ลองบนโทรศัพท์จริงหรือกับผู้เล่นใหม่ อัตราชนะมาจากตัวหลบจำลอง ไม่ใช่คน ควรดูว่าคนจำสถานะทั้งสี่ได้หรือไม่ และการ์ดราว 20 ใบต่อรอบขัดจังหวะเกินไปหรือไม่ เมื่อเปิดตัวอักษรใหญ่บนจอเล็ก หน้าเลือกอาชีพอาจต้องเลื่อน

---

# ฝ่าหมอก · รอบ 6 ประกาย EXP และกระจกผิดเวลา

| สิ่งที่พบ               | ก่อน                                                        | หลัง                                                                                                                                  |
| ------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| ประกายบังจอเมื่อฝูงใหญ่  | วาดทับวงเตือน ไม่จำกัดจำนวน [ภาพ](round6/390-crowd-before.png) | วาดใต้วงเตือน ศัตรู และผู้เล่น รวมดวงใกล้กัน รอเก็บไม่เกิน 26 ดวง ดวงเล็กสีหม่นและนิ่ง [ภาพ](round6/390-crowd.png) · [เดสก์ท็อป](round6/1440-crowd.png) |
| กระจกผิดเวลาอ่อนเกินไป | ทำงานเมื่อโดนโจมตีเท่านั้น 0-1% ของความเสียหาย                    | ฟาดวงกว้างเอง โดนหลายตัว 8-13% พร้อมชื่อและตัวเลข [ภาพ](round6/390-reflection.png) · [กันการโจมตี](round6/390-echo.png)                      |

`node balance.mjs 36` จำลอง 216 รอบต่อวิธีเดิน

| การเดิน             | เป้าหมาย | ก่อน | หลัง |
| ------------------ | ------: | --: | --: |
| ยืนอยู่กับที่            |      0% |  0% |  0% |
| เดินวนเป็นวง         |  20-50% | 22% | 21% |
| หลบและตามเก็บประกาย |  70-90% | 90% | 88% |

| หลัก → รอง                 | หลบชนะ ก่อน |   หลัง | ของประจำอาชีพ ก่อน | หลัง | สกิลที่แรงสุดหลังแก้   |
| ------------------------- | ---------: | ----: | ---------------: | --: | ---------------- |
| คนกวาดปล่องไฟ → ช่างกระจก   |      30/36 | 30/36 |              11% | 12% | แปรงกวาดราตรี 27% |
| คนกวาดปล่องไฟ → คนส่งจดหมาย |      35/36 | 32/36 |              15% | 13% | แปรงกวาดราตรี 33% |
| ช่างกระจก → คนกวาดปล่องไฟ   |      33/36 | 33/36 |               0% |  8% | แปรงกวาดราตรี 32% |
| ช่างกระจก → คนส่งจดหมาย     |      31/36 | 33/36 |               1% | 13% | ระฆังลม 24%       |
| คนส่งจดหมาย → คนกวาดปล่องไฟ |      35/36 | 32/36 |              19% | 18% | แปรงกวาดราตรี 33% |
| คนส่งจดหมาย → ช่างกระจก     |      30/36 | 29/36 |              21% | 21% | ซองบิน 20%        |

เพื่อรักษาความยาก เศษแก้วพราวแรงขึ้นจาก 36 เป็น 42 จดหมายซ้ำของคู่กระจกกับจดหมายแรง 1.15 เท่า และศัตรูช่วงท้ายชนแรงขึ้น (`bite` 0.035 เป็น 0.042) แบบยืนนิ่งตายก่อนได้สกิลอื่น ไส้ไฟจึงมีสัดส่วน 43-47% ในรอบเหล่านั้น

ตรวจแล้ว: ทดสอบ 26 รายการ รวม EXP ไม่หายเมื่อรวมประกาย ตรวจหน้าจอและเล่นเต็มรอบทั้งสองขนาดไม่มีข้อผิดพลาดในคอนโซล ศัตรู 96 ตัวได้ 56.0 FPS ที่ 390×844 และ 56.7 FPS ที่ 1440×900

---

# ฝ่าหมอก · รอบ 5 ภาพชุดใหม่ ของประจำอาชีพ และความยาก

## ผลจำลองความยาก

`node balance.mjs 36` ที่ 30 ก้าวต่อวินาที 216 รอบต่อวิธีเดิน (36 เมล็ดสุ่ม × 6 ลำดับอาชีพ)

| การเดิน             | เป้าหมาย |           ชนะ | รอดเฉลี่ย |
| ------------------ | ------: | ------------: | ------: |
| ยืนอยู่กับที่            |      0% |    0/216 (0%) |   105 วิ |
| เดินวนเป็นวง         |  20-50% |  47/216 (22%) |   281 วิ |
| หลบและตามเก็บประกาย |  70-90% | 194/216 (90%) |   299 วิ |

| หลัก → รอง                 |   หลบและเก็บ | เดินวน |
| ------------------------- | ----------: | ----: |
| คนกวาดปล่องไฟ → ช่างกระจก   | 30/36 (83%) |  6/36 |
| คนกวาดปล่องไฟ → คนส่งจดหมาย | 35/36 (97%) | 10/36 |
| ช่างกระจก → คนกวาดปล่องไฟ   | 33/36 (92%) |  6/36 |
| ช่างกระจก → คนส่งจดหมาย     | 31/36 (86%) |  7/36 |
| คนส่งจดหมาย → คนกวาดปล่องไฟ | 35/36 (97%) | 12/36 |
| คนส่งจดหมาย → ช่างกระจก     | 30/36 (83%) |  6/36 |

ตัวหลบใน `pilot.mjs` วางแผนทุก 0.24 วินาที เห็นคำเตือนช้า 0.35 วินาที และพลาดเปลี่ยนทิศ 12% ของครั้ง เป็นค่าสมมติของผู้เล่นที่ตั้งใจ ไม่ใช่อัตราชนะของคนจริง การ์ดในตัวจำลองสุ่มแบบง่าย ไม่ใช่ตัวเลือกจากหน้าจอ ผลเดินวน 22% และผลหลบ 90% อยู่ชิดขอบเป้าหมาย

## สิ่งที่แก้

| ระดับก่อนแก้ | สิ่งที่พบ                                                        | ผลหลังแก้                                                                                                                       |
| --------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| 3         | เดินวนอย่างเดียวชนะทุกครั้ง                                        | [กรรไกรเล็งเส้นแดง](round5/390-dash.png)ไปยังจุดที่กำลังจะเดินถึง และ[หม้อสาดน้ำเดือด](round5/390-pool.png)ดักหน้า                          |
| 3         | แปรงระดับ 3 ดึงบอสและหม้อมาทับตัวผู้เล่น ทำให้ลำดับที่มีคนกวาดปล่องไฟแพ้บ่อย | หยุดดึงที่ระยะ 110 หน่วยและไม่ดึงบอส                                                                                                 |
| 2         | การ์ดอาชีพมีแต่ไอคอน                                             | แสดงภาพเต็มใบพร้อมคำอธิบาย [มือถือ](round5/390-trade.png) · [อาชีพรอง](round5/390-secondary.png) · [เดสก์ท็อป](round5/1440-trade.png) |
| 2         | ฉากเมืองซ้ำเป็นตาราง                                            | [ถนน](round5/1440-street.png)วางของแบบสุ่มเมล็ดคงที่ รางโค้ง ร้านห้าสี และโทนพื้นต่างกัน                                                   |
| 2         | เงาของกระจกอาจดูเหมือนเกมหน่วง                                  | [เงาค้างตรงจุดที่โดน](round5/390-echo.png) มีวงนับถอยหลังและเส้นชี้เป้า                                                                  |
| 1         | แถบแจ้งเตือนว่างเมื่อกระจกกันการโจมตี                               | เปลี่ยนเป็น "กระจกกันไว้ให้"                                                                                                        |

ภาพอื่น [หน้าแรก](round5/390-title.png) · [เตาระเบิด](round5/1440-furnace.png) · [ตราไร้ชื่อ](round5/390-stamp.png) · [รายละเอียดของประจำอาชีพ](round5/390-relic.png) · [เปรียบเทียบรูน](round5/390-runes.png) · [ฝูง 96 ตัว](round5/1440-crowd.png)

## ผลตรวจ

- `npm test` ผ่าน 24 รายการ รวมของประจำอาชีพทั้งสาม การพุ่ง น้ำเดือด และระยะดึงของแปรง
- เล่นเต็มรอบด้วยตัวหลบแบบเร่งเวลาที่ 390×844 และ 1440×900 ครบสามอาชีพหลัก ชนะทั้งหกรอบ ไม่มีข้อผิดพลาดในคอนโซล
- ศัตรู 96 ตัว เฉลี่ย 4 วินาที หลังให้เบราว์เซอร์พัก 1.5 วินาที: 55.9 FPS ที่ 390×844 และ 56.8 FPS ที่ 1440×900 ถ้าวัดทันทีที่เปิดเบราว์เซอร์ใหม่ได้ 51.5 FPS บนจอเล็ก และมีจังหวะค้างราว 0.17 วินาทีขณะ Chrome เตรียม shader
- เริ่มใหม่ พัก ตั้งค่า และสอนเล่นซ้ำ ทำงานทั้งสองขนาด
- รุ่น production จากโฟลเดอร์ย่อย: เล่นด้วยแป้นพิมพ์ที่ความเร็วจริงจนเลือกอาชีพที่ 1:30 ทั้งสองขนาด ไม่มีไฟล์หายและไม่มีข้อผิดพลาด ([ภาพ](round5/390-built.png)) ไม่ได้เล่นรุ่นนี้จนจบ 5 นาที การเล่นเต็มรอบใช้รุ่นพัฒนา

## ยังไม่ได้ตรวจ

ยังไม่ได้ลองบนโทรศัพท์จริงหรือกับผู้เล่นใหม่ ควรดูว่าคนอ่านเส้นแดงทันหรือไม่ และช่วงหลัง 3:05 รู้สึกยุติธรรมหรือไม่ จอเล็กเห็นด้านข้างแคบลงกว่าเดิม (195 จาก 250 หน่วย) เพื่อให้พิกเซลคม

---

## บันทึกเดิมของรอบ 4

### ฝ่าหมอก · รอบ 4 การเก็บ EXP และจังหวะการเล่น

คะแนนจากการกำจัดจะอยู่ในประกายจนกว่าจะเก็บได้ เดินเข้าใกล้ในระยะ 136 หน่วยเพื่อดูดประกาย ประกายถ้วย กรรไกร หม้อ นาฬิกา และตู้ให้ EXP 2, 3, 5, 45 และ 75 ตามลำดับ การรับการ์ดฟื้นชีวิต 6 หน่วย ยกเลิกการฟื้นชีวิตจากจำนวนประกายเพื่อให้ผู้เล่นแยกความหมายของแถบทั้งสองได้

ระดับแรกใช้ 18 EXP หลังจากนั้นใช้ตาราง `C.xp.curve` ส่วนเกินสะสมต่อ ถ้าได้หลายเลเวล เกมหยุดเพื่อเลือกการ์ดทีละใบ การเลือกอาชีพที่ 1:30 และหลังปราบนาฬิกามาก่อนคิวการ์ดและไม่ใช้สิทธิ์ในคิว บอสยังมาที่ 2:30 และ 4:30

## การจำลอง 108 รอบ

ใช้ `node balance.mjs` ที่ 30 ก้าวต่อวินาที หกเมล็ดสุ่มต่อหกลำดับอาชีพในแต่ละแบบ เลือกระฆังลมและฝนขี้เถ้าก่อน แล้วสุ่มอัปเกรด สวมรูนเมื่อถึงตัวเลือกลำดับที่ 6 และ 10 หากมีคู่ที่ใช้ได้ ตัวจำลองใช้กฎต่อสู้โดยตรง ไม่ได้สุ่มจากการ์ดที่ปรากฏในเบราว์เซอร์

| การเดิน                  |          ชนะ | ถึงบอสสุดท้าย | รอดเฉลี่ย | เลเวลแรกเฉลี่ย | ช่วงห่างเลเวลเฉลี่ย |
| ----------------------- | -----------: | ---------: | ------: | -----------: | --------------: |
| ยืนอยู่กับที่                 |    0/36 (0%) |       0/36 | 151.5 วิ |        7.5 วิ |          52.5 วิ |
| เดินวนเป็นวง              | 36/36 (100%) |      36/36 |   300 วิ |       10.0 วิ |          23.6 วิ |
| หลบวงแดงและตามเก็บประกาย | 36/36 (100%) |      36/36 |   300 วิ |        8.1 วิ |          21.2 วิ |

รอบที่ได้เลเวลแรกช้าที่สุดใช้ 13.6 วินาที การยืนเฉยทำให้เก็บประกายไกลตัวไม่ได้ ท่อไอน้ำเตือนล่วงหน้า 1.45 วินาที เริ่มวินาทีที่ 32 แล้วเว้น 16 วินาทีต่อครั้ง ระฆังลมผลักศัตรูธรรมดาที่รอดจากการโจมตีให้ถอย 64 หน่วย บอสไม่ถอย

การเดินวนให้ผลดีเท่าการไล่เก็บเมื่อดูแค่จำนวนรอบที่ชนะ การไล่เก็บให้การ์ดเร็วขึ้น ตัวเลขนี้ไม่ใช่อัตราชนะที่คาดของคนเล่นครั้งแรก ควรทดลองว่าผู้เล่นใหม่สังเกตวงเตือนทันหรือไม่ และการเดินวนง่ายเกินไปหรือไม่

## ตรวจหน้าจอและการทำงาน

- [เกจระหว่างเก็บ](round4/390-exp.png) · [ใกล้เต็ม](round4/390-near.png) · [ประกายบอสและจังหวะเลเวลเพิ่ม](round4/level-burst.png) · [การ์ดใบแรก](round4/390-first.png)
- [คำอธิบายในหน้าพัก](round4/390-glossary.png) · [คิวหลายเลเวล](round4/390-queue.png) · [เปรียบเทียบรูนทั้งหก](round4/390-six.png) · [จบเกมบนมือถือ](round4/390-end.png) · [จบเกมบนเดสก์ท็อป](round4/1440-end.png)
- ระดับ 3 เดิมการรออยู่กับที่ให้การ์ดตามเวลา แก้โดยให้ EXP เฉพาะเมื่อเก็บประกาย และทดสอบว่าการรอ 40 วินาทีไม่ให้ EXP
- ระดับ 2 หน้าคิวหลายใบเคยบอกเลเวลต่างจากเกจ แก้โดยแสดงจำนวนใบที่ต้องเลือกและใช้เกจเป็นตัวบอกเลเวลปัจจุบัน
- ระดับ 2 ภาพตัวอย่างรูนดูคล้ายกัน แก้โดยใช้ภาพศัตรูและการโจมตีชุดเดียวกับสนาม พร้อมลูกศร เปลวไฟ หรือเครื่องหมายซ้ำตามผลรูน
- ระดับ 1 จอเล็กเมื่อทดสอบฝูง 96 ตัวมีประกายจำนวนมาก สีของประกายต่างจากสัญญาณอันตรายและวาดไว้ใต้ศัตรู ต้องถามคนเล่นจริงว่ามองเห็นชัดพอหรือไม่
- `npm test` ผ่าน 18 รายการ รวมการดูดประกาย การทบ EXP คิวหลายใบ ลำดับอาชีพ ขีดจำกัดช่องและรูน การผลัก และการหลบท่อไอน้ำ `npm run build` ผ่านการตรวจชนิดข้อมูลและสร้างไฟล์ มีคำเตือนขนาดไฟล์รวม Phaser
- `node check.mjs` เล่นใน Chrome แบบเร่งเวลา ใช้การสัมผัสจำลองหรือแป้นพิมพ์ตอนเริ่มแล้วจำลองการเดินวนในเกม เลเวลแรกที่ 9.31 วินาทีทั้งสองขนาด อาชีพหลักที่ 90.01 วินาที ผ่านทั้งสองบอสจนถึง 5:00 ไม่มีข้อผิดพลาดในคอนโซล
- 390×844 จบเลเวล 15 อาชีพรองที่ 153.47 วินาที 56.58 FPS ที่ศัตรู 96 ตัว
- 1440×900 จบเลเวล 14 อาชีพรองที่ 153.34 วินาที 56.83 FPS ที่ศัตรู 96 ตัว
- ทดสอบฝูงแยกที่ความเร็วปกติในฉากเลเวล 14 พร้อมห้าสกิลเป็นเวลา 2.2 วินาที เติมจำนวนศัตรูทุกเฟรม ทดสอบคิวสองใบโดยให้ 81 EXP ในฉากแยก ภาพเปรียบเทียบรูนใช้สกิลไส้ไฟเดียวกันทั้งหกแบบ
- การทดสอบนี้ยังไม่ยืนยันประสิทธิภาพบนมือถือจริงและความเข้าใจของผู้เล่นใหม่

---

## บันทึกเดิมของรอบ 3 ก่อนเปลี่ยนระบบ EXP

### ฝ่าหมอก · รอบตรวจการเล่นครั้งแรกและการกลับมาเล่น

ตรวจหน้าจอด้วย Chrome ที่ 390×844 แบบสัมผัสจำลอง และ 1440×900 แบบแป้นพิมพ์กับเมาส์ ตรวจภาพทุกหน้าจากชุดทดสอบหลังเล่น รวมถึงภาพจำลองการมองสีและภาพไอคอนขาวดำ ผลนี้มาจากผู้พัฒนาและสคริปต์ ยังไม่มีผู้เล่นใหม่มาทดลองจริง

ระดับ 0 ไม่มีปัญหา · 1 เล็กน้อย · 2 ทำให้ลังเล · 3 ทำให้ตัดสินใจผิด · 4 เล่นต่อไม่ได้

| ระดับก่อนแก้ | สิ่งที่สังเกตได้                                           | ผลหลังแก้                                                                                                                |
| --------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 3         | ตัวเลขบนจอไม่บอกว่าเป้าหมายถัดไปคืออะไร                    | [เดิม](shots/before/1440-play.png) → [ใหม่](shots/1440-play.png) แสดงชีวิต เวลา และเวลาถอยหลังถึงเป้าหมาย แตะสกิลเพื่อดูรายละเอียด |
| 3         | แผนที่แสดงชื่อตัวแปรแทนระยะเวลายืน และจับคู่สถานที่กับคำอธิบายยาก | [เดิม](shots/before/390-map.png) → [ใหม่](shots/390-map.png) ใส่เลขสถานที่และเวลายืน 1.6 วินาที                                |
| 3         | ชื่อสกิลกับโบนัสซ้อนทับกัน                                   | [เดิม](shots/before/390-play.png) → [ใหม่](shots/390-play.png) แยกบรรทัดและจำกัดตำแหน่งบนจอ                                 |
| 2         | ต้องเลื่อนจอพักจึงจะเห็นสกิลที่ห้า                             | [เดิม](shots/before/390-build.png) → [ใหม่](shots/390-build.png) แสดงห้าช่องและเปิดรายละเอียดทีละสกิล                          |
| 2         | ตัวอย่างรูนแยกซ้ายขวาไม่ชัดและข้อความไม่บอกประโยชน์           | [เดิม](shots/before/390-choice1.png) → [ใหม่](shots/390-choice1.png) แสดงการโจมตีด้วยกติกาจริงก่อนและหลังใส่รูน                  |
| 2         | ศัตรูกองซ้อนกันเมื่อเข้ารุม                                  | [เดิม](shots/before/390-crowd.png) → [ใหม่](shots/390-crowd.png) เพิ่มระยะห่างและแยกรูปร่าง                                   |
| 2         | ชื่อสถานที่ที่อยู่ริมจอลอดใต้เป้าหมาย                           | [เดิม](shots/before/1440-event.png) → [ใหม่](shots/1440-event.png) เว้นพื้นที่ให้แถบข้อมูล                                       |
| 2         | ไม่รู้ว่าค่ารายสกิลหลังจบเกมคืออะไร                          | [เดิม](shots/before/1440-end.png) → [ใหม่](shots/1440-end.png) ระบุความเสียหายและสัดส่วน                                     |
| 1         | เมื่อเปิดอักษรใหญ่ รายละเอียดสกิลหลายรูนอาจยาวเกินจอ          | เลื่อนเฉพาะรายการสกิลได้ ปุ่มเล่นต่ออยู่นอกรายการ                                                                                |
| 0         | การเล่นซ้ำ                                             | เริ่มใหม่และรีโหลดแล้วไม่สอนซ้ำ ปุ่มสอนเล่นเปิดใหม่ได้ กดข้ามได้ทั้งสองขนาด                                                             |

ภาพเดิมเป็นภาพจากรอบพัฒนา ยกเว้น 1440-play ซึ่งมาจากรุ่นก่อนหน้า ภาพรวมหลังแก้ [มือถือ 1](shots/review390-0.png) · [2](shots/review390-8.png) · [3](shots/review390-16.png) · [เดสก์ท็อป 1](shots/review1440-0.png) · [2](shots/review1440-6.png) · [3](shots/review1440-12.png) · [4](shots/review1440-18.png)

## วิธีตรวจ

- `npm test` ผ่าน 13 รายการ รวมอาชีพทั้งหกลำดับ ช่องที่ห้า รูน จุดกิจกรรม เวลาหมด การเดินออกจากพื้นที่ และรางวัลครั้งเดียว
- `npm run build` ผ่านการตรวจ TypeScript และสร้างไฟล์สำเร็จ Vite เตือนขนาดไฟล์รวม Phaser
- `node check.mjs` แล้ว `node review.mjs` สร้างภาพและแผ่นรวมภาพใน shots/ ทั้งสองขนาด ชนะที่ 5:00 แบบเร่งเวลาโดยไม่รับรางวัลแผนที่ ไม่มีข้อผิดพลาดในคอนโซล ทดสอบแยกด้วยสถานการณ์จำลองเพื่อดูรางวัลไปรษณีย์และหน้าตาย
- วัดเฟรมปกติ 2.2 วินาที เติมศัตรูให้ครบ 96 ตัว มือถือจำลอง 56.76 FPS เดสก์ท็อป 56.80 FPS การทดสอบนี้วัดรอบวาดของเบราว์เซอร์บนเครื่องเดียว
- ตรวจภาพจำลอง deuteranopia ทั้งสองจอ ไอคอนขาวดำที่ 24, 32 และ 48 พิกเซล และภาพเบลอหน้าแรก ปุ่มเริ่มยังเด่น วงอันตรายมีฟันสามเหลี่ยมพร้อมข้อความเตือน
- ตรวจการบันทึกความเร็ว 90% หลังโหลดใหม่ และทดลองอักษรใหญ่กับความคมชัดสูง

## สัดส่วนความเสียหายเฉลี่ย (%)

`node balance.mjs` ใช้หกเมล็ดสุ่มต่อคู่ สี่รอบเดินวน สองรอบยืนอยู่กับที่ เลือกสามสกิลร่วมก่อน แล้วสุ่มอัปเกรดและใส่รูน ไม่เก็บรางวัลแผนที่ ตัวเลขปัดเศษแยกช่อง

| หลัก → รอง                 | ไส้ไฟ | ระฆังลม | ฝนขี้เถ้า |  หลัก |  รอง | ชนะ |
| ------------------------- | ---: | -----: | -----: | ---: | ---: | --: |
| คนกวาดปล่องไฟ → ช่างกระจก   | 24.9 |    5.3 |   24.9 | 18.0 | 26.9 | 6/6 |
| คนกวาดปล่องไฟ → คนส่งจดหมาย | 27.3 |    5.8 |   26.7 | 22.2 | 18.0 | 6/6 |
| ช่างกระจก → คนกวาดปล่องไฟ   | 21.6 |    5.0 |   23.1 | 23.1 | 27.2 | 6/6 |
| ช่างกระจก → คนส่งจดหมาย     | 21.2 |    5.6 |   24.1 | 17.0 | 32.1 | 6/6 |
| คนส่งจดหมาย → คนกวาดปล่องไฟ | 21.7 |    6.7 |   24.3 | 15.7 | 31.7 | 5/6 |
| คนส่งจดหมาย → ช่างกระจก     | 23.0 |    8.0 |   25.3 | 25.1 | 18.5 | 6/6 |

สกิลหลักและรองในตารางคือแปรงกวาดราตรี เศษแก้วพราว หรือซองบินตามอาชีพ ผลเฉลี่ยไม่ได้รับประกันทุกชุดสกิลหรือทุกวิธีเล่น ระฆังลมทำความเสียหายน้อยที่สุด ควรสังเกตว่าผู้เล่นรู้สึกว่าการกันฝูงระยะประชิดคุ้มช่องหรือไม่

## สิ่งที่ต้องลองกับคนจริง

ให้ผู้เล่นใหม่บอกว่าเหตุใดจึงเพิ่มระดับ วิธีรับรางวัล และความต่างของรูนโดยไม่ชี้นำ จับเวลาการอ่านและสังเกตการหลบวงบอส ลองการถือโทรศัพท์มือเดียวบนเครื่องจริงและถามว่าการแจ้งเตือนกับเสียงรบกวนหรือไม่ ยังไม่ได้วัดความหน่วงจากนิ้วถึงจอด้วยอุปกรณ์จริงหรือยืนยันเกณฑ์ 50 มิลลิวินาที

## New interface: one decision a screen

Words visible at 390 x 844, English / Thai, counted by `node check.mjs lean` with the browser's own word segmenter. Numbers and single letters are not words. "Before" is the last finished build.

| Screen                      | Before    | After   | Where the rest went                                            |
| --------------------------- | --------- | ------- | -------------------------------------------------------------- |
| Title, home                 | 41 / 35   | 20 / 22 | Save data and credits are in settings                          |
| First trade                 | 66 / 62   | 17 / 15 | Info: object rules, trade level, records, first skill          |
| Free Night trade            | 84        | 17 / 16 | Info, plus tonight's event in words                            |
| Map                         | new       | 2 / 2   | A drawn street. Info: the district's rule                      |
| Stage sheet                 | 85 / 89   | 3 / 4   | Info: rules, drop odds, known-for list, tasks in words, record |
| Stage sheet with fog levels | 78 / 79   | 3 / 4   | The same                                                       |
| Level cards                 | 50        | 21 / 15 | Info: level 3, partner skill, full lines                       |
| Path                        | 54        | 14 / 12 | Info                                                           |
| Rune                        | 87        | 17 / 9  | Info. The small before-and-after scenes stay                   |
| Awakening                   | 61        | 25 / 20 | Info                                                           |
| Bargain                     | 35        | 10 / 7  | Info                                                           |
| Gear                        | 58 / 62   | 13 / 17 | Info: full trait text, slot meaning, bag space                 |
| Compare                     | 71 / 64   | 18 / 18 | Info: both pieces in full                                      |
| Found in a run              | 40 / 35   | 22 / 18 | Info                                                           |
| Forge                       | 27 / 21   | 4 / 3   | Info: next chance after a miss, both marks                     |
| Reroll                      | 67 / 63   | 10 / 11 | Info: how it works, odds, every trait                          |
| Keep one                    | 29 / 32   | 8 / 10  | Info                                                           |
| Memories                    | 121 / 122 | 1 / 3   | Tap a card, then info for its story and odds                   |
| Shop                        | 50        | 9 / 9   | Info                                                           |
| Pause                       | 50 / 47   | 11 / 7  | Tap a skill or the object. Info: stage rule and stats          |
| Guide                       | 62        | 22 / 23 | Tap a picture. Info: how a run unfolds, dangers                |
| End                         | 31        | 9 / 8   | Info: what struck, damage by skill, goals                      |
| Playing, first lesson       | 19        | 5 / 6   | The hand and the pulsing map or bar show it                    |
| Playing, busy moment        | 49        | 10 / 8  | Screen reader text only                                        |

Limits tested in both languages, both sizes and with large text: 35 words a screen, 10 a card, 3 a button, 12 while playing apart from a danger warning, 16 px and up, three sizes, two text colours, one main button, a name on every button. Reading views behind the info button hold the sentences and are not limited in words.

### Five-second review

Each screenshot was asked: what is this, what do I press, what do I gain. This was a review by the maker, not by players. Failed at first and changed:

- Loss: the arrow from the enemy looked like a back button. It now points from the enemy to the hurt face.
- Rune: three cards with the same rune looked alike. The skill it changes is now the large picture.
- First lesson: Skip lay under the thumb and caught the first drag. It moved below the map.
- Map: the street was too dark to be seen as a street, and "1-1r2" meant nothing.
- Playing: skill hint, state names and the big news could stand on screen together. Only one shows now.
- Short phones: Enter fell below the edge. It now stays at the bottom.

Weak points left: task and event signs have to be learned, and only the details view explains them. State gauges over enemies are 12 px, so on a small phone they are a hint and the body effect says the rest.

## One More Street on the new interface

After a clear the walker stands before two pictures: a lit door with what is held now, and the next street with what it could be, how dangerous it looks and how far along it is. Seven words in English, five in Thai. Everything the stage paid is stored before this screen opens, so a fall can only cost the bonus.

| Street         | Looks                                  | Plays                                                   |
| -------------- | -------------------------------------- | ------------------------------------------------------- |
| 1 Rain         | Blue, puddles and rain                 | 30% more enemies, 7% slower, one giant                  |
| 2 Blind Street | Violet, drifting ash, eyes in the dark | Strangers from other districts, 30% tougher, two giants |
| 3 Last Light   | Almost black, only the lantern         | Fewer, 14% faster, 55% tougher, one giant               |

The darkness lies under the enemies and the warnings, so both stay as clear as before.

### When to go home

`STREET=3 node career.mjs 60 0`, 180 simulated saves, 420 walks for each kind of player. Coins a minute, counting the time each street takes:

| Player  | Go home | Up to 1 | Up to 2 | Up to 3 | Weighing it well |
| ------- | ------- | ------- | ------- | ------- | ---------------- |
| Weak    | 36.8    | 35.7    | 32.2    | 29.5    | 37.5             |
| Average | 36.9    | 39.5    | 38.6    | 36.7    | 43.2             |
| Strong  | 36.9    | 40.5    | 42.0    | 45.4    | 48.8             |

How often the best stop is after 0, 1, 2 or 3 streets, for someone who looks at their health: weak 66 / 34 / 0 / 0%, average 20 / 38 / 22 / 20%, strong 11 / 25 / 20 / 43%. These shares were worked out from the same walks they are measured on, so they flatter the player a little. The danger meter follows the same numbers: an average player in good health survives Rain about 9 times in 10, a badly hurt one about 1 in 8.

### Difficulty

2-1 against 1-4: a weak player wins 78% of tries against 90%. For average and strong players both stages are close to 100%, so they will hardly feel the step. Nobody needed more than 4 tries on any stage in 180 saves. 3-4 and 3-5 were eased a little after one save needed 5 and one needed 6.

## Cinder & Cog: from the win to the next screen

The game has a new name, kept in `name.ts`. Save keys and the save text format are unchanged.

Each path was staged on the published build and again after the fix. Time is real time from the winning moment.

| What happens                                  | Before              | After                                     |
| --------------------------------------------- | ------------------- | ----------------------------------------- |
| Time runs out on a normal stage               | at once             | at once                                   |
| Boss beaten                                   | 2.5 s               | 1.9 s                                     |
| Boss beaten, processor slowed 20 times        | 12.9 s              | 2.0 s                                     |
| Level gained during the boss scene            | a card opened first | 1.9 s, the card waits for the next street |
| Storage full or refused                       | frozen for good     | at once, with a "Not saved" sign          |
| Icon picture never loads                      | frozen for good     | at once                                   |
| Tab closed during the boss scene              | the win was lost    | the win is stored                         |
| A level card that is gone when it should open | waits for ever      | at once                                   |

The last one has the same signs as the test that once waited 9 seconds, and only the test could cause it: it emptied the list of waiting cards during the 0.4 s before a card opens. The first failure left no picture, so this is the best explanation and not a proof. The four others are faults a player could meet.

What changed: the stage is paid at the winning blow, once; no card opens between the win and its screen; a clock outside the drawing loop opens the screen if frames are slow; a fault in one frame is logged and skipped; storage errors no longer stop the game. `node check.mjs win` plays 18 fixed seeds with random speed, disturbances, pauses, closed tabs and full storage. `SEEDS=31-74` plays others.

Rain now has weather that matters. Enemies wade slowly through real puddles, and every seven seconds a gust shoves the whole street sideways: umbrellas far, irons barely, bosses and giants not at all. An average player earns 39.2 coins a minute with one street against 36.9 going home.

Correction to the round before: "nobody needed more than 4 tries" held for 60 saves of each player. With 90, a weak player needs 5 to 7 tries at some stage now and then, in the version before this round as well.

## The Street Wakes: crowds, hordes and less guiding

The first real player said 1-1 was far too easy. Measured on the published build: 3 to 9 enemies on screen, 160 of 180 seconds with nobody within reach, 0.3 hits a run and 96% health left for an average player. Standing still won 38%, slow circling 75%.

| 1-1                                      | Published     | Now              |
| ---------------------------------------- | ------------- | ---------------- |
| Enemies on screen, by sixth of the stage | 3 5 5 5 6 9   | 3 25 21 21 27 55 |
| Most at once                             | 21            | 134              |
| Kills                                    | 458           | 2,500            |
| Hits taken, average player               | 0.3           | 2.9              |
| Times surrounded                         | 0.7           | 15               |
| Standing still / slow circling wins      | 38% / 75%     | 0% / 0%          |
| Levels, screens, coins                   | 8.1, 12.0, 29 | 8.7, 11.4, 26    |

First scissors at 0:40, first horde at 1:00, first red circle at 1:08, giant at 1:36.

**The many.** 84% of a stage's crowd is small: one or two blows, no tricks, a tenth of the sparks and coins. They fan out, lead the walker's path, come in packs and bite harder the more of them touch, but one crush never kills somebody who still had a quarter of their health, and every bump throws the nearest back. Walking into them parts them. Whoever stays in one place draws more, tougher and emptier-handed ones.

**The Street Wakes.** Two hordes in a normal stage, three before a boss: a wall, a closing ring, two crossing rivers, a stampede. Five seconds of stuttering light, a low bell and dust running the way they will come. Nothing marks a side or a gap. The thin stretch is somewhere else each time, the ring's gap drifts and closes. A test walks every shape with every trade at plain gear on four stages until somebody lives.

**Removed from play:** every line that said what to do (16 of them, such as "Step aside" and "Wait until the umbrella shuts"), the sentences on danger signs, "Tap a skill", and the arrows at the edge of the screen, which are now a setting and off. The first-run lesson stays.

**Simulated careers**, wins per try for weak / average / strong / skilled: 1-1 74/88/82/82, 1-5 70/100/100/88, 2-1 54/78/93/82, 2-5 78/93/93/88, 3-1 44/47/52/82, 3-5 50/78/88/74.

## Standing still

The owner stood still for the first minute and lived. Measured on that build, health after 20 / 40 / 60 s and time of death, 8 runs each:

| Stage, trade | Before                         | After                    | Standing 15 s inside the first minute, after |
| ------------ | ------------------------------ | ------------------------ | -------------------------------------------- |
| 1-1 Sweep    | 100 / 100 / 100, alive at 2:00 | 78 / 0 / 0, dead at 39 s | 18% of health                                |
| 1-1 Mirror   | 100 / 100 / 100, alive         | 78 / 0 / 0, 36 s         | 11%                                          |
| 1-1 Carrier  | 100 / 98 / 97, alive           | 76 / 0 / 0, 35 s         | 24%                                          |
| 1-2          | 84 to 98% at 60 s              | dead at 34 to 36 s       | 17 to 19%                                    |
| 1-3          | 32 to 90% at 60 s              | dead at 29 to 37 s       | 20 to 28%                                    |
| 1-4          | 64 to 95% at 60 s              | dead at 31 to 33 s       | 16 to 30%                                    |
| 1-5          | 9 to 87% at 60 s               | dead at 22 to 29 s       | 23 to 52%                                    |

After a calm start and nine seconds on one spot, small enemies stop just outside the widest skill and throw, full-sized scissors dash, pots scald the spot and plated ones walk through the blows. They go back to hunting as soon as the walker leaves. The Sweep's own numbers did not change. An average player who moves has 97 to 100% health at one minute, as before.

## Who goes: the arcana cards

- Every new stage and every night asks who goes. All cards are alike, nothing is
  chosen beforehand, and the last one played only carries two small words.
- Title to playing is four taps: Go, Enter, a card, Enter stage. A new player
  needs three. The title now opens the map with the next stage's sheet open.
- A stage tried before starts in one tap with whoever its button shows.
- After a loss, Play again (with the portrait) and Change are the same size.
- The two branches are Upright and Reversed. They come in any order, show their
  effect in the same way, and the card turns for a second and a half, or a tap.
- Number and name are set by the game in our own 5 by 7 dot letters.
- A trade is one entry in `trades.ts`, `objects.ts` and the text files, its
  numbers in `config.ts`, and its art. Fights are identical to before the move.
- In development, `?deck=22` shows a full deck as a fan. It is not in the build.

Weak points: at 390 px a card is 121 px wide, so its art is small. The space
under the cards is empty until one is lifted.

## Bound Engines and Stoke

- From 2-3 on, two finished skills of a trade can become one engine: a new move,
  a new picture, one bad habit, and a free slot that is filled at once with a
  finished skill. Keeping both is an equal card. Awakening is gone.
- Nothing says which skills belong together. An engine is "Unnamed" until it was
  made once. After that its name is in the guide.
- From 2-2 on, a felled giant or visiting boss leaves embers: one of three
  cinders goes into the object, twice a stage at most. Its gain stays. Its flaw
  burns away after 9 stove bursts, 8 reflections or 36 marked enemies.
- The rune screen is gone. A skill gets its rune at level 3, and its card shows
  the skill without and with it.
- Choices a stage from 2-2 on: 14.1 before both, 13.9 now.

| Engine       | Damage since binding | 95 of 100 runs below | Runs won |
| ------------ | -------------------- | -------------------- | -------- |
| Cinder Wheel | 26%                  | 37%                  | 93%      |
| Black Snow   | 21%                  | 29%                  | 95%      |
| Glass Chime  | 29%                  | 42%                  | 70%      |
| Twin Lantern | 24%                  | 42%                  | 83%      |
| Paper Train  | 20%                  | 29%                  | 87%      |
| Candle Row   | 21%                  | 40%                  | 78%      |

| Cinder      | Gain                     | Flaw               | Runs won | Flaw lasts |
| ----------- | ------------------------ | ------------------ | -------- | ---------- |
| Thick Soot  | Object hits 70% harder   | Shorter light      | 77%      | 35 s       |
| Quick Spark | Skills 18% faster        | Hits hurt 22% more | 77%      | 39 s       |
| Brass Skin  | Hits hurt 22% less       | Walk 10% slower    | 78%      | 37 s       |
| Warm Ash    | 1 health every 22 kills  | Enemies 12% faster | 85%      | 32 s       |
| Wide Draft  | Skills reach 16% farther | Healing halved     | 80%      | 46 s       |
| Loose Valve | Object works 35% faster  | Skills 14% later   | 82%      | 29 s       |

Weak points: the Mirror Maker falls behind at high fog levels (about a third of
tries won in districts 2 and 3, fog 2 to 5). Free Night got easier: the scripted
player wins 89% instead of about 77%. Strong scripted players win almost every
first try from 2-3 on.

## The Bell Ringer, even trades and the choice of rune

- XX Judgement, the Bell Ringer joins after the first win at 2-5, with one screen
  that shows the card. Before that nothing on any screen hints at it.
- "Rings in a rhythm; every wave pushes the crowd and the echo returns." Walking
  among enemies charges the Cracked Hand Bell. It tolls outwards, and the echo
  comes home to wherever the walker is by then.
- Four cards stand two by two, all of one size. Five or more become the fan.
- Card and portraits are plain placeholders made by `tools/ringer.py`. The walker
  uses the plain figure. Icons, engine and gear pictures are final.
- A skill's last level shows both runes that suit it, half a card each, on the
  same screen as before. `twoRunes: false` in config.ts deals the rune again.

Scripted players with the same gear, first tries only, districts 2 and 3:

| Trade          | Fog 1 | Fog 2-5 | Free Night, upright / reversed |
| -------------- | ----- | ------- | ------------------------------ |
| Chimney Sweep  | 56%   | 42%     | 85% / 73%                      |
| Mirror Maker   | 47%   | 45%     | 88% / 80%                      |
| Letter Carrier | 49%   | 41%     | 78% / 83%                      |
| Bell Ringer    | 55%   | 40%     | 85% / 73%                      |

Before this round the same test gave 40%, 11% and 19% at fog 2 to 5.

Weak points: strong players still clear most stages at the first try. Cobble
Chimes does the least of the eight engines, about an eighth of all damage.

## Six characters: the Clockmaker and the Lamplighter

- X, the Clockmaker joins after 1-5: "Slows the street, then lets the stolen
  seconds strike at once." The Backward Watch slows who is near, keeps part of
  each blow landed there and gives all of it back when its hand is at twelve.
- IX, the Lamplighter joins after 3-5: "Lights lamps and fights from the ground
  between them." Walking leaves lamps, and the lines that join them burn and hold.
- One newcomer for each district: 1-5, 2-5 (Bell Ringer), 3-5.
- Four cards stand two by two, five and six three by two, more become the fan.
  "Last played" stands under the card. Rune halves say one word under a picture
  twice as high; what the rune does is said when held.
- From 2-2 on, who has not been touched for 20 seconds is hunted: two packs close
  in from both sides of the way ahead. One hit ends the hunt. Ordinary contact in
  districts 2 and 3 hurts less than before in return.

Scripted players, same gear, first tries, districts 2 and 3:

| Trade          | Fog 1 | Fog 2-5 | Standing still falls at the latest |
| -------------- | ----- | ------- | ---------------------------------- |
| Chimney Sweep  | 74%   | 48%     | 42 s                               |
| Mirror Maker   | 73%   | 51%     | 38 s                               |
| Letter Carrier | 79%   | 47%     | 38 s                               |
| Bell Ringer    | 81%   | 52%     | 41 s                               |
| Clockmaker     | 80%   | 52%     | 39 s                               |
| Lamplighter    | 81%   | 50%     | 36 s                               |

Tools: `node still.mjs` stands still with everybody. `REAL=1 LOW=3 node
career.mjs` and `HIGH=1 node career.mjs` give the table above in a minute each.

### Pictures still to be drawn

Files of the same name and size replace the placeholders. No code changes.

| File                                                    | Size    |
| ------------------------------------------------------- | ------- |
| `public/clock.png`, `public/lamp.png`                   | 260x390 |
| `public/portrait-clock-calm.png`, `-hurt.png`           | 200x260 |
| `public/portrait-lamp-calm.png`, `-hurt.png`            | 200x260 |
| `public/portrait-clock-calm-face.png`, `-hurt-face.png` | 96x96   |
| `public/portrait-lamp-calm-face.png`, `-hurt-face.png`  | 96x96   |

Walkers go at the end of `public/sprites.png` (64x64 cells, 10 in a row) and into
`sprites.json`: `clock.<way>.<move>` and `lamp.<way>.<move>` for the ways south,
north, east, west and the moves idle (2 frames, 540 ms, loop), walk (4, 120 ms,
loop), hit (2, 95 ms), defeat (2, 210 ms). That is 40 frames each. They show up as
soon as `<name>.south.idle` exists; the plain walker stands in until then.

## Eight characters, shifts, leaders and quicker skills

- XII, the Weaver joins after 1-5 at fog 3. The Bone Shuttle lifts the nearest
  enemies on threads and drops them on others.
- XIII, the Undertaker joins after 2-5 at fog 3. The Strapped Coffin takes weak
  enemies while it is carried. Full, it is set down ahead and stands open. This
  is not the first idea: filling up by deaths nearby and then bursting is what
  the Sweep's stove does, so the coffin takes the living instead.
- Eight cards stand clear at 390 px without swiping. Old saves get both at once
  if they had cleared those stages.

### The street changes shift

From 1-3 on each stage has three shifts, boss stages four. A horde ends a shift:
some kinds walk off, others arrive, and each kind moves in its own way. New are
the Wet Sheet (Laundry Row, drifts and makes the walker wet and slow) and the Old
Newspaper (Last Station, tumbles fast and flies up). Tea Lane gets no new kind.

Between hordes a leader comes, one of the kinds in that shift, larger and with
danger-colour spikes. Each kind has one habit, always marked on the ground first:
three pots in a row, cuts back and forth, a ring of six, four turning spokes, a
long line, thrown cases, a row of five, a flock.

Packs that cross the way ahead run faster the longer nobody has been touched. One
hit slows them again. This is what presses good players: harder contact alone did
not reach them (82% won), faster packs did (74%).

### Kills bring skills back

One wait never loses more than 20% (`C.brisk.most`). It began at 30%, which put
strong players at 79%, so it was lowered before anything else.

| Trade          | What counts                                | What comes sooner              | On the dial            |
| -------------- | ------------------------------------------ | ------------------------------ | ---------------------- |
| Chimney Sweep  | each death close to the stove              | all skills, a little           | glow climbs            |
| Mirror Maker   | each death                                 | only the skill that did it     | light runs over glass  |
| Letter Carrier | every 8th death, or the one with the stamp | the skill that would come last | eight doors            |
| Bell Ringer    | every 10th death                           | everything on one stroke       | bell swings to a side  |
| Clockmaker     | every 12th death                           | all skills and the watch       | twelve minutes         |
| Lamplighter    | deaths in the light                        | the next lamp and all skills   | light spreads          |
| Weaver         | deaths while somebody hangs                | the shuttle and all skills     | shuttle runs on thread |
| Undertaker     | each one laid in the coffin                | the coffin and all skills      | straps close           |

### Does each skill belong to its person?

Beats: light and quick are Letter Carrier, Mirror Maker and Clockmaker. Slow and
heavy with a tool seen going up first are Bell Ringer (Long Toll, Bell Drop),
Undertaker (Spade) and the Weaver's Dropped Thimble. Laid down and waiting are
Lamplighter, Left Note and Cold Earth. The Sweep scrubs steadily.

Could have belonged to anybody, and changed:

- Glass Burst was a circle of damage. It now breaks into five splinters that fly
  on, nine at the top level.
- Measuring Tape hit the weakened harder. Now whoever is measured fits the coffin
  with more health left.
- Spade and Long Toll were as quick as light tools. Now slower, harder, and
  raised first.
- Five trades borrowed another trade's swing. Each has its own sound now: brass
  hum, dry tick, oil catching, shuttle on wood, iron in earth.

Still the plainest: Live Coal, Wax Seal and Pole Thrust (a line or a circle with
a good picture). Wick Shot, Wind Bell and Ash Rain are shared and belong to the
town. At the top level Tick-Tock, Bent Light and Bell Drop only add one target.

### Numbers

Whole careers, first tries in 2-1 to 3-5, scripted players:

| When                | Strong          | Weak            | Most tries, weak |
| ------------------- | --------------- | --------------- | ---------------- |
| Before this round   | 88%             |                 |                  |
| Shifts and leaders  | 75.6% (24 each) | 76.7% (24 each) | 5                |
| With quicker skills | 74.0% (32 each) | 71.8% (32 each) | 5, at 2-1 only   |

After that only the Mirror Maker, Lamplighter and the high fog levels were nudged.

Same gear, first tries, districts 2 and 3 (240 a trade at fog 1; 240 at fog 2-5)
and Free Night (80 a trade):

| Trade          | Fog 1 | Fog 2-5 | Free Night |
| -------------- | ----- | ------- | ---------- |
| Chimney Sweep  | 70%   | 46%     | 78%        |
| Mirror Maker   | 70%   | 50%     | 83%        |
| Letter Carrier | 70%   | 50%     | 74%        |
| Bell Ringer    | 75%   | 48%     | 76%        |
| Clockmaker     | 69%   | 55%     | 79%        |
| Lamplighter    | 68%   | 50%     | 80%        |
| Weaver         | 72%   | 55%     | 79%        |
| Undertaker     | 71%   | 48%     | 84%        |

Standing still falls after 42 seconds at the latest, with all eight.

Slowed phone: 53 to 55 FPS in the checks, 51 with a profiler attached. The single slow frame of about 150 ms
is still there. It comes once, 1 to 4 seconds after the test begins. In it the
browser waits about 130 ms before any of the game's code starts, and the game's
own work is as short as ever, so no part of the game was found to cause it.

Weak points: strong and weak players still win almost equally often; single
stages swing between 58% and 94%. District 1 became easier for weak players.

### Pictures still to be drawn for these

| File                                                         | Size    |
| ------------------------------------------------------------ | ------- |
| `public/weaver.png`, `public/undertaker.png`                 | 260x390 |
| `public/portrait-weaver-calm.png`, `-hurt.png`               | 200x260 |
| `public/portrait-undertaker-calm.png`, `-hurt.png`           | 200x260 |
| `public/portrait-weaver-calm-face.png`, `-hurt-face.png`     | 96x96   |
| `public/portrait-undertaker-calm-face.png`, `-hurt-face.png` | 96x96   |

Walkers `weaver.<way>.<move>` and `undertaker.<way>.<move>` in `sprites.png`,
exactly as described for the Clockmaker above, 40 frames each.

Enemies in `public/monsters.png` and `monsters.json` (80x80 cells, 12 in a row):
`sheet.move` and `paper.move` (4 frames, 135 ms, loop), `.hit` (2, 95 ms),
`.defeat` (4, 110 ms). `tools/street.py` draws the placeholders.

## In the hand: phones

No real phone was used. Everything below was checked in Chrome's phone mode with
the processor slowed four times.

- **On its side.** At 844x390 and 667x375 every screen stands in two columns, with
  the way on in the lower right corner where there is one. Turning changes no
  screen: what was chosen stays chosen. Turning in the street starts the three
  counts. Notches are kept free on all sides.
- **Three counts.** After a pause, another tab, another window, a look at the map or
  an object, and after a turn. The picture stands still and a finger may already
  point the way. A card brings no count unless it was open for 4 seconds and an
  enemy or a danger mark is close. Opening cards quickly keeps its flow.
- **Lost focus.** Phaser had replaced our listener, so a call or another window did
  not pause the game while its tab stayed visible. It does now.
- **Home screen.** Settings, Home screen: two pictures of how, and nothing comes up by
  itself. On an iPhone the installed copy keeps a save of its own; Save data
  copies one over. On Android it uses the save of the browser it came from.
  There is no copy for playing without a connection.
- **Picture.** Smooth shows every picture the screen can. Cool shows thirty a second
  with less drifting fog, fewer splinters and fewer of our own effects. Danger is
  drawn the same. A middle step was built, saved nothing measurable, and was
  taken out again.
- **Vibration.** 12 ms when something held opens, 35 ms when hurt, never more often
  than every 300 ms and never for hits we deal. Off in the settings. Where a browser
  has none, as on iPhones, the switch is not shown. It does not follow Less
  flash, which is about light.

300 enemies, slowed phone, two runs:

| Size    | Picture | Pictures a second | Work in one | Work in a second |
| ------- | ------- | ----------------- | ----------- | ---------------- |
| 390x844 | Smooth  | 54 to 55          | 13 ms       | 719 to 734 ms    |
| 390x844 | Cool    | 31                | 18 ms       | 547 to 551 ms    |
| 844x390 | Smooth  | 55                | 13 ms       | 700 to 724 ms    |
| 844x390 | Cool    | 31                | 18 ms       | 537 to 571 ms    |

The street runs at the same speed in both, in steps of the same size. The game now
measures real time itself. Phaser's own number would have run 43% too fast at
thirty pictures, and a little too slow whenever pictures were dropped.

Weak points: heat and battery were not measured, only work. On its side the street
shows less above and below the walker. Signs beside the cards are close together
at 667x375, and the names of the stage's tasks cover part of the map for four
seconds. In Smooth, the single slow picture of about 150 ms still appears in some runs.

## Fuller effect sounds

The owner listened to old and new and chose all twelve new ones: each trade's attack,
a hit on iron with its gear scrape, and the horde's bell and steps. They are in the
game now and the old recipes are out of it. ZzFX (MIT) makes the samples from our own
recipes, our own mixer plays them. Music and every other effect are as before.

They were made and tuned by measuring:

- As loud as the old ones within 2.5 dB, both on a good speaker and on a phone's. The
  horde's bell and steps are louder on purpose, by 3 and 9 dB. In a fight the old
  steps lay about 18 dB below everything else on a phone.
- More body: below 250 Hz lies half of the Sweep's sound (before about a tenth), and
  over half of the Letter Carrier's (before a few per cent).
- Each of our own keeps its distance from the danger sounds. The closest pair is
  now the Mirror Maker and the warning; before it was iron and being hurt.
- A whole fight is as loud as before within 1 LUFS, and never clips with both
  sliders at the top.
- Making all twelve takes about 75 ms in small pieces while idle. On a slowed phone
  the longest frames are the same with and without them.

Weak points: the owner heard them on the compare page, not yet over whole evenings
of play. The new sounds stand beside older, thinner ones, such as china, wood and
the warning. A list pasted from the ZzFX page is played with our own small variation
in pitch in place of its own.

## What skill is worth

Strong and weak scripted players won almost equally often (74% and 72%). It was the
game, not the players. Same gear, 320 runs each, districts 2 and 3, before:

- Somebody walking blindly in circles won 54%, a most skilled one 68%.
- About 85% of all health went in the last third of a stage, nearly all of it to
  plain touches. Of what the strong one lost, a third had no way out at all.
- From half way on the crowd ran faster than the walker: 193 at 2:00 and 258 at
  2:30 of a three minute stage, the walker 146. A touch then hurt up to ten times
  as much. So gear and the skills that fire by themselves decided.
- The hunt eased after every hit and tightened on whoever was untouched, which
  pulled both players together.

The players had faults too, and were repaired first: they misread the size of thrown
marks, strong ones did not look ahead, weak ones made no beginner's mistakes. With
the game unchanged that moved little: 63% weak, 67% strong, 84% skilled, 63% in
circles (64 runs each).

### What changed in the game

- Nobody in the crowd outruns the walker (at most 118). Late harm and late health
  grow far less. A touch weighs more from the start, but gently in the first 25 s.
- Packs announce themselves: a red lane straight along the walker's way, 0.85 s
  before they run. A step aside is enough. Later a second lane beside it, then one
  across. Filled means about to run, edges alone mean running. The clock calls them,
  so a hit no longer eases anything.
- Small ones in sight throw at where the walker is going, all through the stage.
- Who stays untouched wins back more of the waiting of skills by kills: up to 30%
  instead of 20% after 14 seconds. A pale ring round the dial shows it. One hit
  ends it.
- No hint and no bonus after losses. Free Night and its results are as before.

### Numbers after

Whole careers, first tries in 2-1 to 3-5, 40 careers each (400 stages):

|                            | Before | After |
| -------------------------- | ------ | ----- |
| Strong                     | 74%    | 78%   |
| Weak                       | 72%    | 52%   |
| Weak: more than four tries |        | 7.8%  |
| Strong: more than four     |        | 0.5%  |

Same gear at fog 1: weak 61%, average 77%, strong 83% (640 each). At fog 2 to 5: 45%,
66%, 77% (640 each). In circles 38%, in any direction 30% (160 each).

All eight at the same gear: 71 to 76% at fog 1 (240 each), 55 to 70% at fog 2 to 5
(240 each). Standing still falls after 33 seconds at the latest, all eight.

The two aims for weak players do not go together. At one win in two tries, one stage
in sixteen takes more than four tries by chance alone (6%).

### The start

The street was painted at the moment of setting out, about 150 ms on a slowed phone.
Now that happens while a character is chosen, and all sounds and music are made while
the title is on screen. Slowed phone, six starts each, shipped builds in turn:

|                              | Before        | After       |
| ---------------------------- | ------------- | ----------- |
| Longest picture at the start | 221 to 252 ms | 58 to 63 ms |
| Music after the first tap    | 1.8 s         | under 10 ms |

The cost has moved: on the still screen of characters one picture takes about 190 ms.

Weak points: these are scripted players, not people. District 1 is easy for the weak
one (95 to 100% first tries). Late in a stage two or three lanes and several circles
can lie on the street at once. In a few weak careers one stage took more than twelve
tries. `node gap.mjs` prints where health is lost and how much was avoidable.
