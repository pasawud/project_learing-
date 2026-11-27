// src/labs/gears/content.js
// 3-tier Thai/English explanations, live formulas, telemetry, and presets for the Gears lab.
// Safe to import in headless JS environments (no top-level window/document access).

import { normalizeDepth } from '../../core/depth.js';
import { formatNumber } from '../../core/mathRender.js';

export const GEARS_PRESETS = [
  {
    id: 'high-torque',
    label: 'ขึ้นเนิน (High Torque)',
    description: 'เฟืองเล็กขับเฟืองใหญ่ ลดความเร็วลง 3.5 เท่า แต่ได้แรงบิดมหาศาลเหมือนเกียร์ต่ำจักรยาน',
    isChallenge: false,
    params: {
      mode: '2-gear',
      N1: 12,
      N2: 42,
      NIdler: 20,
      omega1: 60,
      torque1: 10,
      efficiency: 95,
    },
  },
  {
    id: 'speed-overdrive',
    label: 'ปั่นเร็ว (Speed Overdrive)',
    description: 'เฟืองใหญ่ขับเฟืองเล็ก เพิ่มความเร็วรอบขาออกเป็น 2.5 เท่า แต่แรงบิดลดลงตามสัดส่วน',
    isChallenge: false,
    params: {
      mode: '2-gear',
      N1: 40,
      N2: 16,
      NIdler: 20,
      omega1: 60,
      torque1: 10,
      efficiency: 95,
    },
  },
  {
    id: 'idler-direction',
    label: 'เฟืองกลางกลับทิศ (Idler)',
    description: 'แทรกเฟืองกลางเพื่อให้เฟืองตามหมุนทิศเดียวกับเฟืองต้นกำลัง โดยอัตราทดยังคงเป็น N₂ / N₁',
    isChallenge: false,
    params: {
      mode: '3-gear-idler',
      N1: 16,
      NIdler: 20,
      N2: 32,
      omega1: 60,
      torque1: 10,
      efficiency: 95,
    },
  },
  {
    id: 'gears-challenge',
    label: 'ตั้งแรงบิดขาออก ≥ 30 N·m (หมุนทิศเดียวกัน)',
    description: 'ปรับชุดเฟืองให้ได้แรงบิดขาออก τ₂ ≥ 30 N·m โดยคงแรงบิดขาเข้า τ₁ = 10 N·m และหมุนทิศทางเดียวกับเฟืองต้นกำลัง',
    targetText: 'ตั้งเฟืองให้ได้แรงบิดขาออก ≥ 30 N·m โดยที่ τ₁ = 10 N·m และหมุนทิศทางเดียวกับเฟืองต้นกำลัง',
    isChallenge: true,
    params: {
      mode: '2-gear',
      N1: 16,
      NIdler: 20,
      N2: 32,
      omega1: 60,
      torque1: 10,
      efficiency: 95,
    },
    checkChallenge(state, result) {
      return (
        state.mode === '3-gear-idler' &&
        Math.abs(Number(state.torque1) - 10) < 1e-6 &&
        Math.abs(Number(state.omega1)) > 0 &&
        result.torque2 >= 30 - 1e-9
      );
    },
  },
];

export function getGearsTelemetry(state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);
  const items = [
    {
      label: 'อัตราทดเกียร์ (Gear Ratio)',
      value: `${formatNumber(result.ratio, 2)} : 1`,
      tone: 'accent',
      subtext: `N₂ / N₁ = ${result.N2} / ${result.N1}`,
    },
    {
      label: 'ความเร็วรอบขาออก (ω₂)',
      value: formatNumber(result.omega2, 1),
      unit: 'RPM',
      tone: 'output',
      subtext: result.directionLabel,
    },
    {
      label: 'แรงบิดขาออก (τ₂)',
      value: formatNumber(result.torque2, 2),
      unit: 'N·m',
      tone: 'output',
      subtext: `ขาเข้า τ₁ = ${formatNumber(result.torque1, 1)} N·m`,
    },
  ];

  if (result.mode === '3-gear-idler') {
    items.push({
      label: 'ความเร็วเฟืองกลาง (ω_idler)',
      value: formatNumber(result.omegaIdler, 1),
      unit: 'RPM',
      tone: 'accent',
      subtext: `N_idler = ${result.NIdler} ฟัน`,
    });
  }

  if (tier !== 'elementary') {
    items.push({
      label: 'กำลังกลขาออก / ขาเข้า (P₂ / P₁)',
      value: `${formatNumber(result.powerOut, 1)} / ${formatNumber(result.powerIn, 1)}`,
      unit: 'W',
      tone: 'success',
      subtext: `ประสิทธิภาพ η = ${formatNumber(result.efficiency, 0)}%`,
    });
  }

  return items;
}

export function getGearsKnowledge(state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);
  const n1 = result.N1;
  const n2 = result.N2;
  const nIdler = result.NIdler;
  const iStr = formatNumber(result.ratio, 2);
  const w1Str = formatNumber(result.omega1, 1);
  const w2Str = formatNumber(result.omega2, 1);
  const absW2Str = formatNumber(Math.abs(result.omega2), 1);
  const t1Str = formatNumber(result.torque1, 1);
  const t2Str = formatNumber(result.torque2, 2);
  const effDec = formatNumber(result.efficiency / 100, 2);
  const pInStr = formatNumber(result.powerIn, 1);
  const pOutStr = formatNumber(result.powerOut, 1);

  if (tier === 'elementary') {
    const sizeRelation = n2 > n1
      ? `ตอนนี้เฟืองตาม (${n2} ฟัน) ใหญ่กว่าเฟืองต้นกำลัง (${n1} ฟัน) จึงหมุนช้าลงแต่มีแรงบิดมากขึ้น!`
      : n2 < n1
        ? `ตอนนี้เฟืองตาม (${n2} ฟัน) เล็กกว่าเฟืองต้นกำลัง (${n1} ฟัน) จึงหมุนเร็วขึ้น แต่แรงบิดน้อยลง`
        : `เฟืองทั้งสองมี ${n1} ฟันเท่ากัน จึงหมุนเร็วเท่ากันและแรงบิดเท่ากัน`;

    return {
      title: 'เฟืองเล็กหมุนเร็ว เฟืองใหญ่หมุนช้าแต่มีแรงบิดมาก',
      summary: `${sizeRelation} ลองสังเกตจุดสีเขียวตรงจุดขบกันของฟันเฟือง: ฟันทุกซี่เคลื่อนที่ไปด้วยระยะทางเท่ากัน`,
      analogy: 'เหมือนเกียร์จักรยาน: เมื่อปั่นขึ้นเนิน เราใช้จานหน้าเล็กกับเฟืองหลังใหญ่ ทำให้ขาออกหมุนช้าลงแต่ปั่นขึ้นทางชันได้สบาย',
      bullets: [
        `โหมด ${result.mode === '3-gear-idler' ? '3 เฟือง (มีเฟืองกลาง)' : '2 เฟือง'}: เฟืองตาม${result.mode === '3-gear-idler' ? 'หมุนทิศทางเดียวกับ' : 'หมุนกลับทิศกับ'}เฟืองต้นกำลัง (${result.directionLabel})`,
        `ความเร็วขาเข้า ${w1Str} RPM → ความเร็วขาออก ${w2Str} RPM`,
        `แรงบิดขาเข้า ${t1Str} N·m → แรงบิดขาออก ${t2Str} N·m`,
      ],
      formulas: [
        {
          label: 'อัตราทดอย่างง่าย (Ratio)',
          tex: `i = \\frac{N_2}{N_1} = \\frac{${n2}}{${n1}} = ${iStr}`,
          fallback: `i = N₂ / N₁ = ${n2} / ${n1} = ${iStr}`,
          displayMode: false,
        },
      ],
      note: 'เคล็ดลับ: อยากให้เฟืองตามหมุนทิศทางเดียวกับเฟืองต้นกำลัง ให้สลับเป็นโหมด "3 เฟือง (มีเฟืองกลาง)"',
    };
  }

  if (tier === 'highschool') {
    return {
      title: 'อัตราทดความเร็ว (Gear Ratio) และการคูณแรงบิด (Torque)',
      summary: 'เมื่อฟันเฟืองขบกันโดยไม่ลื่นไถล จำนวนฟันจะเป็นตัวกำหนดสัดส่วนความเร็วรอบและแรงบิดโดยตรง',
      analogy: 'เฟืองกลาง (Idler) ทำหน้าที่เหมือนสะพานส่งต่อการเคลื่อนที่ จึงช่วยกลับทิศทางหมุนให้เหมือนต้นกำลังได้โดยไม่เปลี่ยนอัตราทดรวม',
      bullets: [
        `เฟืองต้นกำลัง N₁ = ${n1} ฟัน และเฟืองตาม N₂ = ${n2} ฟัน ให้อัตราทด i = ${iStr}`,
        result.mode === '3-gear-idler'
          ? `เฟืองกลาง (${nIdler} ฟัน) หมุนที่ ${formatNumber(result.omegaIdler, 1)} RPM เพื่อกลับทิศให้ ω₂ = +ω₁ / i`
          : 'ในระบบ 2 เฟืองที่ขบภายนอก เฟืองตามจะหมุนกลับทิศ (เครื่องหมายลบ): ω₂ = -ω₁ / i',
        `เมื่อรวมประสิทธิภาพ η = ${formatNumber(result.efficiency, 0)}% แรงบิดขาออกคือ ${t2Str} N·m`,
      ],
      formulas: [
        {
          label: 'สมการอัตราทดและความเร็วรอบ',
          tex: `i = \\frac{N_2}{N_1} = \\frac{${n2}}{${n1}} = ${iStr}, \\quad |\\omega_2| = \\frac{|\\omega_1|}{i} = \\frac{${formatNumber(Math.abs(result.omega1), 1)}}{${iStr}} = ${absW2Str}\\text{ RPM}`,
          fallback: `i = N₂/N₁ = ${n2}/${n1} = ${iStr},  |ω₂| = |ω₁|/i = ${absW2Str} RPM`,
          displayMode: true,
        },
        {
          label: 'สมการแรงบิดขาออก (Torque Multiplication)',
          tex: `\\tau_2 = |\\tau_1| \\cdot \\frac{N_2}{N_1} \\cdot \\eta = ${t1Str} \\times ${iStr} \\times ${effDec} = ${t2Str}\\text{ N}\\cdot\\text{m}`,
          fallback: `τ₂ = |τ₁| · (N₂/N₁) · η = ${t1Str} × ${iStr} × ${effDec} = ${t2Str} N·m`,
          displayMode: true,
        },
      ],
    };
  }

  // university tier
  return {
    title: 'การอนุรักษ์กำลังกล ความเร็วเชิงเส้นบนวงพิตช์ และการสูญเสียพลังงาน',
    summary: 'ที่จุดขบกัน (Pitch Point) ความเร็วเชิงเส้นของวงพิตช์ทั้งสองเฟืองต้องเท่ากัน (vₚ = ω₁R₁ = |ω₂|R₂) ทำให้อัตราทดเป็นส่วนกลับของอัตราส่วนความเร็วเชิงมุม และกำลังขาออกถูกจำกัดด้วยประสิทธิภาพเชิงกล η',
    analogy: 'เฟืองกลาง (Idler) มีผลต่อระยะห่างระหว่างเพลาและเครื่องหมายของเวกเตอร์ความเร็วเชิงมุม แต่ตัดทอนกันพอดีในสมการอัตราทดรวม (N_idler / N₁)·(N₂ / N_idler) = N₂ / N₁',
    bullets: [
      `ความเร็วเชิงเส้นวงพิตช์สัมพัทธ์ (Pitch Velocity Ratio): |ω₂·N₂| / |ω₁·N₁| = ${formatNumber(result.pitchVelocityRatio, 2)} (ไม่ลื่นไถล)`,
      `การแปลงหน่วยความเร็วเชิงมุม: ω (rad/s) = ω (RPM) × 2π / 60`,
      `การสูญเสียจากแรงเสียดทานและการขบฟัน (1 − η = ${formatNumber(100 - result.efficiency, 0)}%): สูญเสียกำลังไป ${formatNumber(result.powerIn - result.powerOut, 1)} W`,
    ],
    formulas: [
      {
        label: 'กำลังกลขาเข้า (Input Mechanical Power)',
        tex: `P_{\\text{in}} = \\left|\\tau_1 \\cdot \\omega_1 \\cdot \\frac{2\\pi}{60}\\right| = \\left|${t1Str} \\times ${w1Str} \\times \\frac{2\\pi}{60}\\right| = ${pInStr}\\text{ W}`,
        fallback: `P_in = |τ₁ · ω₁ · (2π/60)| = ${pInStr} W`,
        displayMode: true,
      },
      {
        label: 'กำลังกลขาออกและประสิทธิภาพ (Power & Efficiency)',
        tex: `P_{\\text{out}} = \\eta P_{\\text{in}} = ${effDec} \\times ${pInStr} = ${pOutStr}\\text{ W}, \\quad \\tau_2 = \\eta\\,|\\tau_1|\\,\\frac{N_2}{N_1} = ${t2Str}\\text{ N}\\cdot\\text{m}`,
        fallback: `P_out = η · P_in = ${effDec} × ${pInStr} = ${pOutStr} W,  τ₂ = ${t2Str} N·m`,
        displayMode: true,
      },
    ],
    note: result.mode === '3-gear-idler'
      ? `สำหรับโหมด 3 เฟือง: ω_idler = -ω₁(N₁/N_idler) = ${formatNumber(result.omegaIdler, 1)} RPM และ ω₂ = -ω_idler(N_idler/N₂) = ${result.omega2 > 0 ? `+${w2Str}` : w2Str} RPM`
      : 'หมายเหตุ: เฟืองขบภายนอก (External Mesh) จะกลับทิศทางการหมุนทุกคู่ที่ขบกัน (จำนวนจุดขบคี่ = กลับทิศ, คู่ = ทิศเดิม)',
  };
}
