// src/labs/hydraulics/content.js
// 3-tier Thai/English explanations, live formulas, telemetry, and presets for Hydraulics lab.
// Safe to import in headless JS environments (no top-level window/document access).

import { normalizeDepth } from '../../core/depth.js';
import { formatNumber } from '../../core/mathRender.js';

export const HYDRAULICS_PRESETS = [
  {
    id: 'car-lift',
    label: 'แม่แรงยกรถ (Car Lift)',
    description: 'ท่อเล็ก 2 cm กดด้วยแรง 80 N ยกฝั่งท่อใหญ่ 20 cm ได้ถึง 8,000 N (100 เท่า!)',
    isChallenge: false,
    params: {
      F1: 80,
      d1: 2,
      d2: 20,
      dx1: 8,
      fluid: 'oil',
    },
  },
  {
    id: 'equal-pipe',
    label: 'ท่อขนาดเท่ากัน (1:1 Pipe)',
    description: 'เมื่อ d₁ = d₂ = 6 cm แรงที่ได้และระยะขยับจะเท่ากัน 1:1 พอดี',
    isChallenge: false,
    params: {
      F1: 50,
      d1: 6,
      d2: 6,
      dx1: 5,
      fluid: 'water',
    },
  },
  {
    id: 'glycerin-press',
    label: 'อัดไฮดรอลิกกลีเซอรีน (Glycerin)',
    description: 'ใช้กลีเซอรีนความหนาแน่นสูง (1,260 kg/m³) เพื่อเทียบความดันสถิต ΔP_h ในระดับเชิงลึก',
    isChallenge: false,
    params: {
      F1: 60,
      d1: 4,
      d2: 12,
      dx1: 6,
      fluid: 'glycerin',
    },
  },
  {
    id: 'hydraulics-challenge',
    label: 'สร้างแม่แรง: F₁ = 50 N ยก F₂ ≥ 800 N',
    description: 'ปรับขนาดเส้นผ่านศูนย์กลางลูกสูบให้แรงกด F₁ = 50 N สามารถยกแรง F₂ ≥ 800 N ได้ (อย่างน้อย 16 เท่า)',
    targetText: 'สร้างแม่แรงที่ออกแรงกด F₁ = 50 N แล้วยกแรง F₂ ≥ 800 N ได้ (อย่างน้อย 16 เท่า)',
    isChallenge: true,
    params: {
      F1: 50,
      d1: 6,
      d2: 12,
      dx1: 5,
      fluid: 'oil',
    },
    checkChallenge(_state, result) {
      return (
        Math.abs(result.F1 - 50) < 1e-6 &&
        result.F2 >= 800 - 1e-9
      );
    },
  },
];

export function getHydraulicsTelemetry(_state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);
  const items = [
    {
      label: 'ความดันของไหล (Pressure P)',
      value: formatNumber(result.pressureKPa, 2),
      unit: 'kPa',
      tone: 'accent',
      subtext: `${formatNumber(result.pressurePa, 0)} Pa (เท่ากันทั้งระบบ)`,
    },
    {
      label: 'แรงยกขาออก (Output Force F₂)',
      value: formatNumber(result.F2, 1),
      unit: 'N',
      tone: 'output',
      subtext: `อัตราขยายแรง MA = ${formatNumber(result.mechanicalAdvantage, 2)}×`,
    },
    {
      label: 'ระยะยกฝั่งใหญ่ (Stroke Δx₂)',
      value: formatNumber(result.dx2, 2),
      unit: 'cm',
      tone: 'accent',
      subtext: `กดฝั่งเล็ก Δx₁ = ${formatNumber(result.dx1, 1)} cm`,
    },
  ];

  if (tier !== 'elementary') {
    items.push({
      label: 'งานขาเข้า / ขาออก (W₁ = W₂)',
      value: `${formatNumber(result.workIn, 2)} / ${formatNumber(result.workOut, 2)}`,
      unit: 'J',
      tone: 'success',
      subtext: 'อนุรักษ์งานในของไหลอุดมคติ',
    });
  }

  if (tier === 'university') {
    const pct = result.pressurePa > 0 ? (result.hydrostaticDiffPa / result.pressurePa) * 100 : 0;
    items.push({
      label: 'ความดันสถิตเทียบ ΔP_h = ρgΔh',
      value: formatNumber(result.hydrostaticDiffPa, 1),
      unit: 'Pa',
      tone: 'accent',
      subtext: `ρ=${result.fluidInfo.density} kg/m³, Δh=${formatNumber(result.deltaH, 4)} m (${formatNumber(pct, 2)}% ของ P)`,
    });
  }

  return items;
}

export function getHydraulicsKnowledge(_state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);
  const f1Str = formatNumber(result.F1, 0);
  const f2Str = formatNumber(result.F2, 1);
  const d1Str = formatNumber(result.d1, 1);
  const d2Str = formatNumber(result.d2, 1);
  const dx1Str = formatNumber(result.dx1, 1);
  const dx2Str = formatNumber(result.dx2, 2);
  const maStr = formatNumber(result.mechanicalAdvantage, 2);
  const pKpaStr = formatNumber(result.pressureKPa, 2);
  const pPaStr = formatNumber(result.pressurePa, 0);
  const wStr = formatNumber(result.workIn, 2);
  const dhStr = formatNumber(result.deltaH, 4);
  const dphStr = formatNumber(result.hydrostaticDiffPa, 1);
  const ratioPct = result.pressurePa > 0
    ? formatNumber((result.hydrostaticDiffPa / result.pressurePa) * 100, 2)
    : '0.00';

  if (tier === 'elementary') {
    return {
      title: 'ท่อเล็กกดเบาๆ ยกของหนักฝั่งท่อใหญ่ได้ แต่ขยับขึ้นนิดเดียว',
      summary: `เมื่อกดท่อเล็ก (d₁ = ${d1Str} cm) ด้วยแรง ${f1Str} N ความดันจะถูกส่งผ่านของเหลวไปยังท่อใหญ่ (d₂ = ${d2Str} cm) ทำให้ได้แรงยกถึง ${f2Str} N!`,
      analogy: 'เหมือนกระบอกฉีดยา 2 อันต่อสายยาง: ดันหลอดเล็กเข้าไปไกลๆ จะดันหลอดใหญ่ให้ขยับออกมานิดเดียว แต่แรงดันมหาศาล',
      bullets: [
        `แรงเพิ่มขึ้น ${maStr} เท่า (จาก ${f1Str} N เป็น ${f2Str} N)`,
        `แต่ระยะทางต้องแลกกัน: กดลง ${dx1Str} cm ฝั่งใหญ่ยกขึ้นเพียง ${dx2Str} cm`,
        `ของเหลวที่ใช้: ${result.fluidInfo.label} ส่งผ่านความดันได้ทั่วถึงทุกทิศทาง`,
      ],
      formulas: [
        {
          label: 'สัดส่วนการขยายแรงอย่างง่าย',
          tex: `\\text{แรงยก } F_2 = ${f1Str}\\text{ N} \\times ${maStr} = ${f2Str}\\text{ N}`,
          fallback: `แรงยก F₂ = ${f1Str} N × ${maStr} = ${f2Str} N`,
          displayMode: false,
        },
      ],
      note: 'จำง่ายๆ: "แรงมากขึ้นกี่เท่า ระยะทางฝั่งยกจะน้อยลงเท่านั้นเท่า" เพื่อความยุติธรรมของพลังงาน',
    };
  }

  if (tier === 'highschool') {
    return {
      title: 'กฎของปาสคาล (Pascal’s Law) และการแลกเปลี่ยนระยะชัก',
      summary: 'ความดันส่วนเพิ่มที่กระทำต่อของไหลในภาชนะปิดจะถูกถ่ายทอดอย่างสม่ำเสมอทุกจุด (P = F₁/A₁ = F₂/A₂) เนื่องจากพื้นที่หน้าตัดแปรผันตาม d² การเพิ่มเส้นผ่านศูนย์กลาง 2 เท่าจึงทำให้แรงเพิ่มขึ้นถึง 4 เท่า',
      analogy: 'พื้นที่วงกลม A = π(d/2)² โตตามกำลังสองของเส้นผ่านศูนย์กลาง ดังนั้นแม่แรงจึงขยายแรงได้มหาศาลแม้ขนาดกระบอกต่างกันไม่กี่เท่า',
      bullets: [
        `ความดันในระบบ P = F₁ / A₁ = ${pKpaStr} kPa (${pPaStr} Pa)`,
        `อัตราขยายเชิงกล MA = (d₂ / d₁)² = (${d2Str} / ${d1Str})² = ${maStr}`,
        `การอนุรักษ์ปริมาตรของไหล (A₁Δx₁ = A₂Δx₂): ระยะยก Δx₂ = ${dx2Str} cm`,
      ],
      formulas: [
        {
          label: 'กฎของปาสคาล (Pascal’s Law)',
          tex: `P = \\frac{F_1}{A_1} = \\frac{F_2}{A_2} \\implies F_2 = F_1\\left(\\frac{d_2}{d_1}\\right)^2 = ${f1Str}\\left(\\frac{${d2Str}}{${d1Str}}\\right)^2 = ${f2Str}\\text{ N}`,
          fallback: `P = F₁/A₁ = F₂/A₂  ⇒  F₂ = ${f1Str} × (${d2Str}/${d1Str})² = ${f2Str} N`,
          displayMode: true,
        },
        {
          label: 'ระยะชักจากการอนุรักษ์ปริมาตร',
          tex: `\\Delta x_2 = \\Delta x_1\\left(\\frac{d_1}{d_2}\\right)^2 = ${dx1Str}\\left(\\frac{${d1Str}}{${d2Str}}\\right)^2 = ${dx2Str}\\text{ cm}`,
          fallback: `Δx₂ = Δx₁(d₁/d₂)² = ${dx1Str} × (${d1Str}/${d2Str})² = ${dx2Str} cm`,
          displayMode: true,
        },
      ],
    };
  }

  // university tier
  return {
    title: 'สมดุลงานกล สมมติฐานของไหลอัดตัวไม่ได้ และความดันสถิตเปรียบเทียบ',
    summary: 'ภายใต้สมมติฐานของไหลอัดตัวไม่ได้ (Incompressible Fluid, Bulk Modulus สูงมาก) ปริมาตรที่ถูกแทนที่เท่ากัน (dV = A₁dx₁ = A₂dx₂) ทำให้งานกลอนุรักษ์ทุกขณะ (W₁ = W₂) ส่วนผลต่างระดับของเหลว Δh ก่อให้เกิดความดันสถิต ΔP_h = ρgΔh ซึ่งเล็กน้อยมากเมื่อเทียบกับความดันใช้งานของแม่แรง',
    analogy: 'แบบจำลองอุดมคติใช้สมการปาสคาลบริสุทธิ์สำหรับแรงยก F₂ ส่วนค่า ΔP_h แสดงไว้เพื่อประเมินขนาดของผลกระทบจากแรงโน้มถ่วง (Hydrostatic Head) ตามชนิดของไหล',
    bullets: [
      `งานกลขาเข้าและขาออก: W₁ = F₁Δx₁ = ${wStr} J และ W₂ = F₂Δx₂ = ${wStr} J`,
      `ผลต่างความสูงหลังชัก Δh = (Δx₁ + Δx₂) / 100 = ${dhStr} m`,
      `ความดันสถิตจากของไหล (${result.fluidInfo.label}, ρ = ${result.fluidInfo.density} kg/m³): ΔP_h = ${dphStr} Pa คิดเป็นเพียง ${ratioPct}% ของ P (${pPaStr} Pa)`,
    ],
    formulas: [
      {
        label: 'การอนุรักษ์งานกล (Virtual Work / Energy Conservation)',
        tex: `W_1 = \\int F_1\\,dx_1 = ${f1Str}\\left(\\frac{${dx1Str}}{100}\\right) = ${wStr}\\text{ J} = F_2\\left(\\frac{${dx2Str}}{100}\\right) = W_2`,
        fallback: `W₁ = F₁·Δx₁ = ${wStr} J = F₂·Δx₂ = W₂`,
        displayMode: true,
      },
      {
        label: 'การเปรียบเทียบความดันสถิต (Hydrostatic Head Comparison)',
        tex: `\\Delta P_h = \\rho g \\Delta h = ${result.fluidInfo.density} \\times 9.81 \\times ${dhStr} = ${dphStr}\\text{ Pa} \\ll P = ${pPaStr}\\text{ Pa}`,
        fallback: `ΔP_h = ρgΔh = ${result.fluidInfo.density} × 9.81 × ${dhStr} = ${dphStr} Pa ≪ P = ${pPaStr} Pa`,
        displayMode: true,
      },
    ],
    note: 'หมายเหตุเชิงวิศวกรรม: ในระบบจริงที่ใช้งานแรงดันสูง (หลาย MPa) การเสียรูปยืดหยุ่นของซีลและท่อยางจะทำให้ระยะชักจริงเพิ่มขึ้นเล็กน้อย แต่ ΔP_h ระดับร้อย Pa ยังถือว่าตัดทิ้งได้',
  };
}
