# เครดิต

เกมนี้ทำขึ้นเพื่อเล่นกันเอง ไม่แสวงหารายได้ ไม่มีการขายหรือโฆษณา ตัวละคร โลก ภาพ และระบบเป็นงานต้นฉบับ ได้แรงบันดาลใจด้านบรรยากาศจากนิยายแนวลึกลับยุคตะเกียงแก๊ส เช่น Lord of the Mysteries และไม่มีความเกี่ยวข้องกับผู้สร้างหรือเจ้าของสิทธิ์

## ภาพและเสียง

- ฉากบนการ์ดอาชีพสามใบ (sweep.png, mirror.png, carrier.png) สร้างด้วย AI สร้างภาพ แล้วลดสีให้ตรงกับชุดสีของเกม กรอบทองเหลืองของการ์ดวาดด้วยโค้ด
- ตัวละคร ศัตรู บอส ไอคอน เอฟเฟกต์ ของประจำอาชีพ และชิ้นส่วนเมืองใน PNG ที่เหลือ วาดด้วยโค้ดทั้งหมด
- ร่ม เตารีด กระเป๋า รถราง ไอคอนของสวมใส่ และการ์ดความทรงจำ 9 ใบ วาดด้วยโค้ดใน tools/forge.py
- ผังเมือง รางรถราง ลังไม้ แสง หมอก และวงเตือน วาดด้วยโค้ดตอนเปิดเกม
- เสียงสังเคราะห์ด้วย Web Audio ไม่มีไฟล์เสียง ฟอนต์ หรือสื่อ CC0 จากภายนอก

### Trade menu portraits

The twelve transparent `public/portrait-*.png` files are AI-generated illustrations and their head-and-shoulders crops. OpenAI image generation used the original trade cards, item sheet and approved Letter Carrier study as references. Each trade was drawn as a calm and hurt pair, then cropped and scaled for the menu.

### Typeface

IBM Plex Sans Thai Looped, SIL Open Font License 1.1. The license ships as `font-license.txt`.
