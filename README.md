# SciEng Lab: เรียนวิศวกรรมด้วยการลงมือลอง

เว็บเรียนวิศวกรรมภาษาไทยสำหรับทุกวัย ทุกหัวข้อมีเครื่องจำลองที่ปรับค่าได้ บทเรียน และแบบทดสอบ
แบ่งเป็นสามระดับ: **เริ่มต้น** (ไม่ใช้สูตร), **คำนวณ** (ระดับมัธยม) และ **เชิงลึก** (ระดับมหาวิทยาลัย)

เป็น ES modules ล้วน ไม่มีขั้นตอน build ความคืบหน้าของผู้เรียนเก็บใน `localStorage` ของเบราว์เซอร์เท่านั้น

## หัวข้อ

| หน่วย | หัวข้อ |
| --- | --- |
| แรงและเครื่องกล | `torque`, `gears`, `hydraulics` |
| โครงสร้าง | `beam` |
| ไฟฟ้าและดิจิทัล | `circuit`, `logic` |
| ความร้อนและการสั่น | `heat`, `waves` |
| หุ่นยนต์ VEX IQ | `vex-iq-drivetrain`, `vex-iq-arm`, `vex-iq-pid` |

นอกจากนี้มีคลังโค้ดและสูตร (`#/library`) 8 รายการ ทั้ง Pseudocode และ C++17

## เปิดใช้งานในเครื่อง

```bash
npm start
```

แล้วเปิด <http://localhost:8000/> (ใช้ Python 3 เป็นเซิร์ฟเวอร์ ไม่ต้อง `npm install`)

## เทสต์

```bash
npm test
```

หรือเปิด <http://localhost:8000/tests/run.html>

## โครงสร้างโค้ด

- `src/labs/<id>/` เครื่องจำลอง: `physics.js` คำนวณ, `renderer.js` วาดภาพ, `index.js` ตัวควบคุมและภารกิจ
- `src/learn/path.js` ลำดับหน่วยและหัวข้อ
- `src/learn/lessons/` เนื้อหาบทเรียนและแบบทดสอบ
- `src/learn/progress.js` ความคืบหน้าของผู้เรียน
- `src/views/` หน้าแรก หน้าหัวข้อ และแบบทดสอบ
- `src/library/` คลังโค้ดและสูตร
- `vendor/katex/` KaTeX 0.16.11 (MIT) เก็บไว้ในโปรเจกต์เพื่อไม่ต้องพึ่ง CDN

### เพิ่มหัวข้อใหม่

1. สร้างแล็บใน `src/labs/<id>/` แล้วเพิ่มใน `src/labs/registry.js`
2. เขียนบทเรียนใน `src/learn/lessons/` แล้วเพิ่มใน `LESSONS` และ `UNITS` ของ `src/learn/path.js`
3. เพิ่มไอคอนใน `src/views/icons.js` และแก้รายชื่อแล็บใน `tests/physics.test.js`
4. รัน `npm test` ซึ่งตรวจว่าทุกหัวข้อมีเนื้อหาครบสามระดับ

## เผยแพร่ด้วย GitHub Pages

เปิด GitHub Pages จากรากของ branch `main` ได้เลย
