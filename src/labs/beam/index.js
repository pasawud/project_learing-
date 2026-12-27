// Structural lab: a simply supported beam under one load.
import { formatNumber as f } from '../../core/mathRender.js';
import { BEAM_MATERIALS, computeBeam } from './physics.js';
import { renderBeam } from './renderer.js';

const mm = (m) => f(m * 1000, m < 0.01 ? 2 : 1);
const MPa = (pa) => f(pa / 1e6, 1);

export const beamLab = {
  id: 'beam',
  category: 'structural',
  isStatic: true,
  title: 'คานและสะพาน (Beams & Bridges)',
  subtitle: 'วางน้ำหนักบนคาน แล้วดูว่าคานแอ่นแค่ไหน เสารับเท่าไร และจะหักหรือไม่',
  summaryByDepth: {
    elementary: 'ทำสะพานให้แข็งแรง โดยเลือกความหนาและวัสดุ',
    highschool: 'หาแรงที่เสารับ โมเมนต์ดัด และค่าความปลอดภัย',
    university: 'วิเคราะห์ความเค้นดัดและการแอ่นด้วยทฤษฎีคานออยเลอร์–แบร์นูลลี',
  },
  keyVariables: ['P', 'L', 'M', 'σ', 'δ'],
  defaultState: { material: 'wood', L: 3, h: 10, P: 1000, posPct: 50 },
  defaultAnimState: {},
  controlsSchema: [
    { key: 'material', type: 'pills', label: 'วัสดุ', options: Object.entries(BEAM_MATERIALS).map(([value, m]) => ({ value, label: m.label })) },
    { key: 'h', type: 'range', label: 'ความหนาคาน h', min: 4, max: 30, step: 1, unit: 'cm', decimals: 0, help: 'คานกว้าง 10 cm เท่ากันทุกแบบ' },
    { key: 'L', type: 'range', label: 'ความยาวช่วงคาน L', min: 1, max: 6, step: 0.5, unit: 'm', decimals: 1 },
    { key: 'P', type: 'range', label: 'น้ำหนักที่กด P', min: 100, max: 10000, step: 100, unit: 'N', decimals: 0, help: 'คนหนัก 60 kg กดประมาณ 600 N' },
    { key: 'posPct', type: 'range', label: 'ตำแหน่งน้ำหนัก (จากซ้าย)', min: 10, max: 90, step: 5, unit: '%', decimals: 0 },
  ],
  compute: computeBeam,
  stepAnimation: (anim) => anim,
  render: renderBeam,
  getTelemetry(state, r, depth) {
    const items = [
      { label: 'คานแอ่นมากสุด', value: mm(r.deflMax), unit: 'mm', tone: r.tooSoft ? 'output' : 'success', subtext: `เกณฑ์ทั่วไปไม่เกิน ${mm(r.deflLimit)} mm` },
      { label: 'ค่าความปลอดภัย', value: `${f(r.safety, 1)} เท่า`, tone: r.broken ? 'output' : 'success', subtext: r.broken ? 'คานรับไม่ไหว' : 'ต้องมากกว่า 1 จึงไม่หัก' },
      { label: 'เสาซ้าย / เสาขวารับ', value: `${f(r.RA, 0)} / ${f(r.RB, 0)}`, unit: 'N', tone: 'input' },
    ];
    if (depth !== 'elementary') {
      items.push({ label: 'โมเมนต์ดัดสูงสุด', value: f(r.Mmax, 0), unit: 'N·m', tone: 'accent' });
      items.push({ label: 'ความเค้นดัดสูงสุด', value: MPa(r.stress), unit: 'MPa', tone: 'accent', subtext: `วัสดุทนได้ ${MPa(r.mat.strength)} MPa` });
    }
    return items;
  },
  getKnowledge(state, r, depth) {
    const verdict = r.broken ? 'ตอนนี้คานรับไม่ไหวแล้ว' : r.tooSoft ? 'คานยังไม่หัก แต่แอ่นมากจนคนเดินรู้สึกได้' : 'คานรับไหวและแทบไม่แอ่น';
    const moment = { label: 'โมเมนต์ดัดสูงสุด', tex: `M = \\frac{P\\,a\\,b}{L} = \\frac{${f(r.P, 0)} \\times ${f(r.a, 2)} \\times ${f(r.b, 2)}}{${f(r.L, 1)}} = ${f(r.Mmax, 0)}\\ \\text{N}{\\cdot}\\text{m}`, fallback: `M = P·a·b/L = ${f(r.Mmax, 0)} N·m`, displayMode: true };
    if (depth === 'elementary') {
      return {
        title: 'คานหนาขึ้นนิดเดียว แข็งขึ้นมาก',
        summary: `${verdict} ลองเพิ่มความหนาเป็น 2 เท่า แล้วดูว่าการแอ่นเหลือเท่าไร`,
        formulas: [{ label: 'ผลของความหนา', tex: '\\text{หนา 2 เท่า} \\Rightarrow \\text{แอ่นเหลือ } \\tfrac{1}{8}', fallback: 'หนา 2 เท่า → แอ่นเหลือ 1/8', displayMode: false }],
      };
    }
    if (depth === 'highschool') {
      return {
        title: 'เสาไหนใกล้น้ำหนัก เสานั้นรับมากกว่า',
        summary: `น้ำหนักอยู่ห่างเสาซ้าย ${f(r.a, 2)} m และห่างเสาขวา ${f(r.b, 2)} m ${verdict}`,
        formulas: [
          { label: 'แรงที่เสาซ้าย', tex: `R_A = \\frac{P\\,b}{L} = \\frac{${f(r.P, 0)} \\times ${f(r.b, 2)}}{${f(r.L, 1)}} = ${f(r.RA, 0)}\\ \\text{N}`, fallback: `R_A = P·b/L = ${f(r.RA, 0)} N`, displayMode: true },
          moment,
        ],
      };
    }
    return {
      title: 'โมเมนต์ความเฉื่อยของหน้าตัดคุมทั้งความเค้นและการแอ่น',
      summary: `หน้าตัดนี้มี I = ${f(r.I * 1e8, 1)} cm⁴ ความเค้นดัดสูงสุด ${MPa(r.stress)} MPa เทียบกับที่วัสดุทนได้ ${MPa(r.mat.strength)} MPa`,
      formulas: [
        { label: 'ความเค้นดัด', tex: `\\sigma = \\frac{M c}{I} = \\frac{6M}{b_w h^2} = ${MPa(r.stress)}\\ \\text{MPa}`, fallback: `σ = Mc/I = ${MPa(r.stress)} MPa`, displayMode: true },
        { label: 'การแอ่นสูงสุด (s คือระยะที่สั้นกว่าระหว่าง a กับ b)', tex: `\\delta = \\frac{P s (L^2 - s^2)^{3/2}}{9\\sqrt{3}\\, L E I} = ${mm(r.deflMax)}\\ \\text{mm}`, fallback: `δ = P·s·(L²−s²)^1.5 / (9√3·L·E·I) = ${mm(r.deflMax)} mm`, displayMode: true },
      ],
      note: 'ไม่คิดน้ำหนักตัวคาน การเฉือน และการโก่งด้านข้าง ค่ากำลังวัสดุเป็นค่าทั่วไปสำหรับการเรียน ห้ามใช้ออกแบบโครงสร้างจริง',
    };
  },
  presets: [
    { id: 'plank', label: 'แผ่นไม้ข้ามคู', params: { material: 'wood', L: 2, h: 4, P: 600, posPct: 50 } },
    { id: 'floor', label: 'คานพื้นบ้าน', params: { material: 'wood', L: 4, h: 20, P: 3000, posPct: 50 } },
    { id: 'break', label: 'คานหัก', params: { material: 'wood', L: 5, h: 8, P: 5000, posPct: 50 } },
    {
      id: 'beam-challenge',
      label: 'สะพานไม้ที่ใช้ไม้น้อย',
      targetText: 'ใช้ไม้ ช่วงยาว 4 m วางน้ำหนัก 3000 N ตรงกลาง ให้แอ่นไม่เกินเกณฑ์ โดยความหนาไม่เกิน 18 cm',
      isChallenge: true,
      params: { material: 'wood', L: 4, h: 10, P: 3000, posPct: 50 },
      checkChallenge: (s, r) => s.material === 'wood' && s.L === 4 && s.P === 3000 && s.posPct === 50 && s.h <= 18 && !r.tooSoft && !r.broken,
    },
  ],
  getChallengeStatus: (state, result, challenge = null) => Boolean(challenge?.checkChallenge?.(state, result)),
};
