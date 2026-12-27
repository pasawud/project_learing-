// Thermal lab: heat conduction through a house wall.
import { formatNumber as f } from '../../core/mathRender.js';
import { WALL_MATERIALS, computeHeat, stepHeat } from './physics.js';
import { renderHeat } from './renderer.js';

export const heatLab = {
  id: 'heat',
  category: 'thermal',
  title: 'ความร้อนผ่านผนังบ้าน (Heat Transfer)',
  subtitle: 'เลือกวัสดุผนังและใส่ฉนวน แล้วดูว่าความร้อนเข้าห้องแอร์เท่าไร และเสียค่าไฟกี่บาท',
  summaryByDepth: {
    elementary: 'สร้างผนังกันร้อน ให้ห้องแอร์เย็นและประหยัดไฟ',
    highschool: 'คำนวณอัตราการไหลของความร้อนจากวัสดุและความหนา',
    university: 'ใช้วงจรความต้านทานความร้อนและโปรไฟล์อุณหภูมิ',
  },
  keyVariables: ['k', 'ΔT', 'R', 'Q'],
  defaultState: { wall: 'concrete', thickness: 10, insulation: 0, Tout: 38, Tin: 25 },
  defaultAnimState: { phase: 0 },
  controlsSchema: [
    { key: 'wall', type: 'pills', label: 'วัสดุผนัง', options: Object.entries(WALL_MATERIALS).map(([value, m]) => ({ value, label: m.label })) },
    { key: 'thickness', type: 'range', label: 'ความหนาผนัง', min: 5, max: 30, step: 1, unit: 'cm', decimals: 0 },
    { key: 'insulation', type: 'range', label: 'ความหนาฉนวนโฟม', min: 0, max: 10, step: 1, unit: 'cm', decimals: 0 },
    { key: 'Tout', type: 'range', label: 'อุณหภูมินอกบ้าน', min: 10, max: 45, step: 1, unit: '°C', decimals: 0 },
    { key: 'Tin', type: 'range', label: 'อุณหภูมิในห้อง', min: 18, max: 30, step: 1, unit: '°C', decimals: 0 },
  ],
  compute: computeHeat,
  stepAnimation: stepHeat,
  render: renderHeat,
  getTelemetry(state, r, depth) {
    const items = [
      { label: 'ความร้อนผ่านผนัง 10 m²', value: f(Math.abs(r.Q), 0), unit: 'W', tone: 'output', subtext: r.Q > 0 ? 'ไหลเข้าห้อง' : r.Q < 0 ? 'ไหลออกจากห้อง' : 'สมดุล' },
      { label: 'ค่าไฟแอร์ส่วนนี้ต่อเดือน', value: f(r.bahtPerMonth, 0), unit: 'บาท', tone: 'accent', subtext: 'คิดที่ 4.20 บาท/หน่วย แอร์ COP 3' },
    ];
    if (depth !== 'elementary') {
      items.push({ label: 'ความต้านทานความร้อนรวม', value: f(r.Rtotal, 2), unit: 'm²·K/W', tone: 'input' });
      items.push({ label: 'ค่า U ของผนัง', value: f(r.U, 2), unit: 'W/m²·K', tone: 'input' });
    }
    return items;
  },
  getKnowledge(state, r, depth) {
    const dT = r.Tout - r.Tin;
    if (depth === 'elementary') {
      return {
        title: 'ความร้อนไหลจากที่ร้อนไปที่เย็นเสมอ',
        summary: r.Q > 0
          ? `ตอนนี้ความร้อนเข้าห้อง ${f(r.Q, 0)} W พอ ๆ กับเปิดหลอดไฟ 10 W ทิ้งไว้ ${f(r.Q / 10, 0)} ดวง แอร์ต้องคอยขนออกไป`
          : r.Q < 0 ? 'ข้างนอกเย็นกว่าในห้อง ความร้อนจึงไหลออก' : 'สองฝั่งร้อนเท่ากัน ความร้อนจึงไม่ไหล',
        formulas: [{ label: 'จำง่าย ๆ', tex: '\\text{ต่างกันมาก} \\Rightarrow \\text{ไหลมาก}', fallback: 'ต่างกันมาก → ไหลมาก', displayMode: false }],
      };
    }
    const flow = { label: 'อัตราการไหลของความร้อน', tex: `Q = \\frac{A\\,\\Delta T}{R} = \\frac{10 \\times ${f(dT, 0)}}{${f(r.Rtotal, 3)}} = ${f(r.Q, 0)}\\ \\text{W}`, fallback: `Q = A·ΔT/R = ${f(r.Q, 0)} W`, displayMode: true };
    if (depth === 'highschool') {
      return {
        title: 'ความต้านทานความร้อนของแต่ละชั้นบวกกันได้',
        summary: `ผนัง${r.mat.label}มี R = ${f(r.Rwall, 3)} ส่วนฉนวนมี R = ${f(r.Rfoam, 3)} m²·K/W`,
        formulas: [
          { label: 'ความต้านทานของผนัง', tex: `R = \\frac{L}{k} = \\frac{${f(r.thickness / 100, 2)}}{${r.mat.k}} = ${f(r.Rwall, 3)}`, fallback: `R = L/k = ${f(r.Rwall, 3)}`, displayMode: true },
          flow,
        ],
      };
    }
    return {
      title: 'วงจรความต้านทานความร้อนแบบอนุกรม',
      summary: `ฟลักซ์ ${f(r.flux, 1)} W/m² เท่ากันทุกชั้น อุณหภูมิจึงตกมากที่สุดในชั้นที่ R สูงสุด`,
      formulas: [
        { label: 'ความต้านทานรวม (ฟิล์มอากาศนอก + ผนัง + โฟม + ฟิล์มอากาศใน)', tex: `R = 0.04 + ${f(r.Rwall, 3)} + ${f(r.Rfoam, 3)} + 0.13 = ${f(r.Rtotal, 3)}`, fallback: `R = ${f(r.Rtotal, 3)} m²·K/W`, displayMode: true },
        flow,
      ],
      note: 'เป็นสภาวะคงตัวหนึ่งมิติ ไม่คิดแสงแดดที่ผิวผนังและความร้อนสะสมในผนัง ซึ่งมีผลมากกับบ้านในเมืองไทย',
    };
  },
  presets: [
    { id: 'row-house', label: 'ผนังปูนตอนบ่าย', params: { wall: 'concrete', thickness: 10, insulation: 0, Tout: 38, Tin: 25 } },
    { id: 'light-block', label: 'อิฐมวลเบา', params: { wall: 'aerated', thickness: 10, insulation: 0, Tout: 38, Tin: 25 } },
    { id: 'icebox', label: 'หนาแบบกระติกน้ำแข็ง', params: { wall: 'aerated', thickness: 10, insulation: 10, Tout: 38, Tin: 25 } },
    {
      id: 'heat-challenge',
      label: 'ลดความร้อนให้เหลือไม่เกิน 60 W',
      targetText: 'ผนังคอนกรีต 10 cm นอกบ้าน 38°C ในห้อง 25°C ใส่ฉนวนไม่เกิน 8 cm ให้ความร้อนเข้าไม่เกิน 60 W',
      isChallenge: true,
      params: { wall: 'concrete', thickness: 10, insulation: 0, Tout: 38, Tin: 25 },
      checkChallenge: (s, r) => s.wall === 'concrete' && s.thickness === 10 && s.Tout === 38 && s.Tin === 25 && s.insulation <= 8 && r.Q <= 60,
    },
  ],
  getChallengeStatus: (state, result, challenge = null) => Boolean(challenge?.checkChallenge?.(state, result)),
};
