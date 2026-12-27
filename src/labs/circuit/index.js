// Electrical lab: two lamps on one battery, in series or in parallel.
import { formatNumber as f } from '../../core/mathRender.js';
import { computeCircuit, stepCircuit } from './physics.js';
import { renderCircuit } from './renderer.js';

const mA = (amps) => f(amps * 1000, 0);

export const circuitLab = {
  id: 'circuit',
  category: 'electrical',
  title: 'วงจรไฟฟ้าอนุกรมและขนาน (Series & Parallel Circuits)',
  subtitle: 'ต่อหลอดไฟสองหลอดเข้ากับแบตเตอรี่ แล้วดูว่ากระแส แรงดัน และความสว่างแบ่งกันอย่างไร',
  summaryByDepth: {
    elementary: 'ต่อหลอดไฟสองแบบ แล้วดูว่าแบบไหนสว่างกว่า',
    highschool: 'ใช้กฎของโอห์มหากระแส แรงดัน และกำลังของแต่ละหลอด',
    university: 'ใช้กฎของเคอร์ชอฟฟ์และดูว่ากำลังไฟฟ้าไปอยู่ที่ไหน',
  },
  keyVariables: ['V', 'I', 'R', 'P'],
  defaultState: { mode: 'series', V: 9, R1: 30, R2: 30 },
  defaultAnimState: { q1: 0, q2: 0 },
  controlsSchema: [
    {
      key: 'mode',
      type: 'segmented',
      label: 'วิธีต่อหลอดไฟ',
      options: [{ value: 'series', label: 'อนุกรม (เรียงกัน)' }, { value: 'parallel', label: 'ขนาน (แยกทาง)' }],
    },
    { key: 'V', type: 'range', label: 'แรงดันแบตเตอรี่ V', min: 1.5, max: 12, step: 1.5, unit: 'V', decimals: 1 },
    { key: 'R1', type: 'range', label: 'ความต้านทานหลอด 1 R₁', min: 10, max: 100, step: 5, unit: 'Ω', decimals: 0 },
    { key: 'R2', type: 'range', label: 'ความต้านทานหลอด 2 R₂', min: 10, max: 100, step: 5, unit: 'Ω', decimals: 0 },
  ],
  compute: computeCircuit,
  stepAnimation: stepCircuit,
  render: renderCircuit,
  getTelemetry(state, r, depth) {
    const items = [
      { label: 'กระแสรวมจากแบตเตอรี่', value: mA(r.I), unit: 'mA', tone: 'input' },
      { label: 'กำลังของหลอด 1', value: f(r.P1, 2), unit: 'W', tone: 'output', subtext: 'ยิ่งมากยิ่งสว่าง' },
      { label: 'กำลังของหลอด 2', value: f(r.P2, 2), unit: 'W', tone: 'output', subtext: 'ยิ่งมากยิ่งสว่าง' },
    ];
    if (depth !== 'elementary') {
      items.push({ label: 'ความต้านทานรวม', value: f(r.Req, 1), unit: 'Ω', tone: 'accent' });
      items.push({ label: 'แรงดันตกคร่อม V₁ / V₂', value: `${f(r.V1, 1)} / ${f(r.V2, 1)}`, unit: 'V', tone: 'accent' });
    }
    return items;
  },
  getKnowledge(state, r, depth) {
    const series = r.mode === 'series';
    const brighter = Math.abs(r.P1 - r.P2) < 1e-9 ? 'สองหลอดสว่างเท่ากัน' : `หลอด ${r.P1 > r.P2 ? 1 : 2} สว่างกว่า`;
    if (depth === 'elementary') {
      return {
        title: series ? 'ต่อเรียงกัน กระแสมีทางเดียว' : 'ต่อขนาน กระแสมีสองทาง',
        summary: series
          ? `กระแสต้องผ่านทั้งสองหลอด จึงไหลได้แค่ ${mA(r.I)} mA และตอนนี้${brighter}`
          : `แต่ละหลอดมีทางของตัวเองและได้แรงดันเต็ม ${f(r.V, 1)} V แบตเตอรี่จึงจ่ายถึง ${mA(r.I)} mA ตอนนี้${brighter}`,
        formulas: [{ label: 'กฎของโอห์ม', tex: 'I = \\frac{V}{R}', fallback: 'I = V / R', displayMode: false }],
      };
    }
    const req = series
      ? { tex: `R = R_1 + R_2 = ${r.R1} + ${r.R2} = ${f(r.Req, 1)}\\ \\Omega`, fallback: `R = R₁ + R₂ = ${f(r.Req, 1)} Ω` }
      : { tex: `R = \\frac{R_1 R_2}{R_1 + R_2} = ${f(r.Req, 1)}\\ \\Omega`, fallback: `R = R₁R₂/(R₁+R₂) = ${f(r.Req, 1)} Ω` };
    const formulas = [
      { label: 'ความต้านทานรวม', ...req, displayMode: true },
      { label: 'กระแสรวม', tex: `I = \\frac{V}{R} = \\frac{${f(r.V, 1)}}{${f(r.Req, 1)}} = ${f(r.I, 3)}\\ \\text{A}`, fallback: `I = V/R = ${f(r.I, 3)} A`, displayMode: true },
    ];
    if (depth === 'highschool') {
      formulas.push({ label: 'กำลังหลอด 1', tex: `P_1 = V_1 I_1 = ${f(r.V1, 2)} \\times ${f(r.I1, 3)} = ${f(r.P1, 2)}\\ \\text{W}`, fallback: `P₁ = V₁I₁ = ${f(r.P1, 2)} W`, displayMode: true });
      return {
        title: series ? 'อนุกรม: กระแสเท่ากัน แรงดันแบ่งกัน' : 'ขนาน: แรงดันเท่ากัน กระแสแบ่งกัน',
        summary: series
          ? `กระแส ${mA(r.I)} mA ไหลผ่านทุกจุด ส่วนแรงดัน ${f(r.V, 1)} V แบ่งเป็น ${f(r.V1, 1)} V กับ ${f(r.V2, 1)} V ตามความต้านทาน`
          : `ทุกหลอดได้ ${f(r.V, 1)} V เท่ากัน ส่วนกระแสแบ่งเป็น ${mA(r.I1)} mA กับ ${mA(r.I2)} mA หลอดที่ต้านน้อยได้กระแสมากกว่า`,
        formulas,
      };
    }
    formulas.push({
      label: series ? 'KVL: ผลรวมแรงดันรอบวงเป็นศูนย์' : 'KCL: กระแสเข้าโหนดเท่ากับกระแสออก',
      tex: series ? `V - IR_1 - IR_2 = ${f(r.V, 1)} - ${f(r.V1, 2)} - ${f(r.V2, 2)} = 0` : `I = I_1 + I_2 = ${f(r.I1, 3)} + ${f(r.I2, 3)} = ${f(r.I, 3)}\\ \\text{A}`,
      fallback: series ? 'V − IR₁ − IR₂ = 0' : `I = I₁ + I₂ = ${f(r.I, 3)} A`,
      displayMode: true,
    });
    return {
      title: 'กำลังที่จ่ายเท่ากับกำลังที่ใช้',
      summary: `แบตเตอรี่จ่าย ${f(r.P, 2)} W หลอดทั้งสองใช้ ${f(r.P1, 2)} + ${f(r.P2, 2)} W ${series ? 'ในวงจรอนุกรม P แปรผันตรงกับ R (P = I²R)' : 'ในวงจรขนาน P แปรผกผันกับ R (P = V²/R)'}`,
      formulas,
      note: 'แบบจำลองนี้ให้แบตเตอรี่ไม่มีความต้านทานภายใน และ R คงที่ หลอดไส้จริงมี R สูงขึ้นมากเมื่อไส้ร้อน',
    };
  },
  presets: [
    { id: 'fairy', label: 'ไฟประดับแบบเรียง', description: 'หลอดเท่ากันต่ออนุกรม', params: { mode: 'series', V: 9, R1: 30, R2: 30 } },
    { id: 'house', label: 'ปลั๊กไฟในบ้าน', description: 'ต่อขนาน ทุกจุดได้แรงดันเต็ม', params: { mode: 'parallel', V: 9, R1: 30, R2: 30 } },
    { id: 'uneven', label: 'หลอดไม่เท่ากัน', description: 'อนุกรม หลอดที่ต้านมากกว่ากลับสว่างกว่า', params: { mode: 'series', V: 12, R1: 20, R2: 80 } },
    {
      id: 'circuit-challenge',
      label: 'หลอด 2 สว่างกว่า 2 เท่าพอดี',
      targetText: 'ต่อแบบขนาน แล้วปรับให้หลอด 2 มีกำลังเป็น 2 เท่าของหลอด 1 พอดี โดยกระแสรวมไม่เกิน 500 mA',
      isChallenge: true,
      params: { mode: 'series', V: 9, R1: 30, R2: 30 },
      checkChallenge: (s, r) => s.mode === 'parallel' && Math.abs(r.P2 / r.P1 - 2) < 1e-6 && r.I <= 0.5 + 1e-9,
    },
  ],
  getChallengeStatus: (state, result, challenge = null) => Boolean(challenge?.checkChallenge?.(state, result)),
};
