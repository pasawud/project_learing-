// Digital lab: single gates, then a 4-bit adder built from them.
import { computeLogic, toBinary } from './physics.js';
import { renderLogic } from './renderer.js';

const BITS = [{ value: 0, label: '0 (ปิด)' }, { value: 1, label: '1 (เปิด)' }];
const isGate = (s) => s.mode === 'gate';
const isAdder = (s) => s.mode === 'adder';

const RULES = {
  and: { text: 'ออก 1 เมื่อ A และ B เป็น 1 ทั้งคู่', tex: 'Y = A \\cdot B', fallback: 'Y = A · B' },
  or: { text: 'ออก 1 เมื่อมีอย่างน้อยหนึ่งตัวเป็น 1', tex: 'Y = A + B', fallback: 'Y = A + B' },
  xor: { text: 'ออก 1 เมื่อ A กับ B ต่างกัน', tex: 'Y = A \\oplus B', fallback: 'Y = A ⊕ B' },
  nand: { text: 'กลับผลของ AND: ออก 0 เฉพาะตอนเป็น 1 ทั้งคู่', tex: 'Y = \\overline{A \\cdot B}', fallback: 'Y = NOT(A · B)' },
  nor: { text: 'กลับผลของ OR: ออก 1 เฉพาะตอนเป็น 0 ทั้งคู่', tex: 'Y = \\overline{A + B}', fallback: 'Y = NOT(A + B)' },
};

export const logicLab = {
  id: 'logic',
  category: 'digital',
  isStatic: true,
  title: 'ลอจิกเกตและเลขฐานสอง (Logic Gates & Binary)',
  subtitle: 'เริ่มจากสวิตช์สองตัว แล้วต่อเกตให้กลายเป็นเครื่องบวกเลขแบบเดียวกับในคอมพิวเตอร์',
  summaryByDepth: {
    elementary: 'เปิดปิดสวิตช์สองตัว แล้วทายว่าไฟจะติดไหม',
    highschool: 'อ่านตารางค่าความจริงและบวกเลขฐานสอง',
    university: 'สร้างวงจรบวก 4 บิต และดูว่าตัวทดหน่วงเวลาอย่างไร',
  },
  keyVariables: ['A', 'B', 'AND / OR / XOR', 'Carry'],
  defaultState: { mode: 'gate', gate: 'and', a: 1, b: 0, x: 5, y: 3 },
  defaultAnimState: {},
  controlsSchema: [
    { key: 'mode', type: 'segmented', label: 'สิ่งที่จะทดลอง', options: [{ value: 'gate', label: 'เกตเดี่ยว' }, { value: 'adder', label: 'เครื่องบวกเลข 4 บิต' }] },
    { key: 'gate', type: 'pills', label: 'ชนิดเกต', options: Object.keys(RULES).map((value) => ({ value, label: value.toUpperCase() })), visible: isGate },
    { key: 'a', type: 'segmented', label: 'สวิตช์ A', options: BITS, visible: isGate },
    { key: 'b', type: 'segmented', label: 'สวิตช์ B', options: BITS, visible: isGate },
    { key: 'x', type: 'range', label: 'จำนวน X', min: 0, max: 15, step: 1, visible: isAdder, format: (v) => `${v} = ${toBinary(v)}₂` },
    { key: 'y', type: 'range', label: 'จำนวน Y', min: 0, max: 15, step: 1, visible: isAdder, format: (v) => `${v} = ${toBinary(v)}₂` },
  ],
  compute: computeLogic,
  stepAnimation: (anim) => anim,
  render: renderLogic,
  getTelemetry(state, r) {
    if (r.mode === 'gate') {
      return [
        { label: 'สัญญาณเข้า A, B', value: `${r.a}, ${r.b}`, tone: 'input' },
        { label: `ผลจากเกต ${r.gate.toUpperCase()}`, value: String(r.out), tone: r.out ? 'success' : 'output' },
      ];
    }
    return [
      { label: 'ผลบวกฐานสิบ', value: String(r.total), tone: 'output' },
      { label: 'ผลบวกฐานสอง', value: toBinary(r.total, 5), tone: 'output' },
      { label: 'จำนวนหลักที่มีการทด', value: String(r.bits.filter((b) => b.cout).length), tone: 'accent' },
    ];
  },
  getKnowledge(state, r, depth) {
    if (r.mode === 'gate') {
      const rule = RULES[r.gate];
      return {
        title: `เกต ${r.gate.toUpperCase()}`,
        summary: `${rule.text} ตอนนี้ A = ${r.a}, B = ${r.b} จึงได้ ${r.out}`,
        formulas: [{ label: 'เขียนแบบพีชคณิตบูลีน', tex: rule.tex, fallback: rule.fallback, displayMode: depth !== 'elementary' }],
        note: depth === 'university' && (r.gate === 'nand' || r.gate === 'nor') ? `${r.gate.toUpperCase()} เป็นเกตสากล: ใช้ชนิดเดียวสร้างเกตอื่นได้ทุกแบบ` : undefined,
      };
    }
    const sum = { label: 'ผลบวก', tex: `${toBinary(r.x)}_2 + ${toBinary(r.y)}_2 = ${toBinary(r.total, 5)}_2 = ${r.total}`, fallback: `${toBinary(r.x)} + ${toBinary(r.y)} = ${toBinary(r.total, 5)} = ${r.total}`, displayMode: depth !== 'elementary' };
    if (depth !== 'university') {
      return {
        title: 'บวกทีละหลัก ถ้าเกิน 1 ให้ทด',
        summary: 'เลขฐานสองมีแค่ 0 กับ 1 ดังนั้น 1 + 1 จึงเขียน 0 แล้วทด 1 ไปหลักถัดไปทางซ้าย',
        formulas: [sum],
      };
    }
    return {
      title: 'Full adder และ ripple carry',
      summary: 'แต่ละหลักต้องรอตัวทดจากหลักก่อนหน้า เวลาหน่วงจึงเพิ่มตามจำนวนบิต',
      formulas: [
        { label: 'บิตผลบวก', tex: 'S = X \\oplus Y \\oplus C_{in}', fallback: 'S = X ⊕ Y ⊕ Cin', displayMode: true },
        { label: 'ตัวทด', tex: 'C_{out} = XY + C_{in}(X \\oplus Y)', fallback: 'Cout = XY + Cin(X ⊕ Y)', displayMode: true },
        sum,
      ],
    };
  },
  presets: [
    { id: 'door', label: 'กริ่งรถเมล์ (OR)', params: { mode: 'gate', gate: 'or', a: 1, b: 0 } },
    { id: 'stairs', label: 'สวิตช์ไฟบันได (XOR)', params: { mode: 'gate', gate: 'xor', a: 1, b: 1 } },
    { id: 'add', label: 'บวก 5 + 3', params: { mode: 'adder', x: 5, y: 3 } },
    {
      id: 'logic-challenge',
      label: 'ทดทุกหลักให้ได้ 16',
      targetText: 'ใช้เครื่องบวกเลข หาจำนวน X กับ Y ที่บวกกันได้ 16 พอดี และเกิดการทดครบทั้ง 4 หลัก',
      isChallenge: true,
      params: { mode: 'adder', x: 8, y: 8 },
      checkChallenge: (s, r) => s.mode === 'adder' && r.total === 16 && r.bits.every((b) => b.cout === 1),
    },
  ],
  getChallengeStatus: (state, result, challenge = null) => Boolean(challenge?.checkChallenge?.(state, result)),
};
