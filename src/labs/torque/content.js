// src/labs/torque/content.js
// 3-tier Thai/English explanations, live formulas, telemetry, and presets for the Torque & Levers lab.
// Safe to import in headless JS environments (no top-level window/document access).

import { normalizeDepth } from '../../core/depth.js';
import { formatNumber } from '../../core/mathRender.js';

export const TORQUE_PRESETS = [
  {
    id: 'wrench-90',
    label: 'ออกแรงตั้งฉาก (90°)',
    description: 'ออกแรงตั้งฉากกับด้ามประแจ (θ = 90°) ได้แขนโมเมนต์ตั้งฉากเต็มความยาว r⊥ = r และแรงบิดสูงสุด',
    isChallenge: false,
    params: {
      mode: 'wrench',
      r: 1.5,
      F: 40,
      thetaDeg: 90,
    },
  },
  {
    id: 'wrench-30',
    label: 'ออกแรงเฉียง (30°)',
    description: 'ออกแรงทำมุม 30° แม้แรง F และระยะ r เท่าเดิม แต่ sin(30°) = 0.5 จึงได้แรงบิดเหลือเพียงครึ่งเดียว',
    isChallenge: false,
    params: {
      mode: 'wrench',
      r: 1.5,
      F: 40,
      thetaDeg: 30,
    },
  },
  {
    id: 'balance-asymmetric',
    label: 'คานสมดุลต่างระยะ (2:1)',
    description: 'ฝั่งซ้ายแรงมากอยู่ใกล้ (60 N ที่ 1.0 m) สมดุลกับฝั่งขวาแรงน้อยกว่าครึ่งหนึ่งแต่อยู่ไกลเป็นสองเท่า (30 N ที่ 2.0 m)',
    isChallenge: false,
    params: {
      mode: 'balance',
      r1: 1.0,
      F1: 60,
      r2: 2.0,
      F2: 30,
    },
  },
  {
    id: 'torque-challenge',
    label: 'ภารกิจ: ปรับระยะ r₂ จนคานสมดุล',
    description: 'โหมดคานสมดุล: ทางซ้าย F₁ = 60 N, r₁ = 1.0 m ให้ตั้ง F₂ = 20 N แล้วปรับ r₂ จนคานสมดุล',
    targetText: 'โหมดคานสมดุล: ทางซ้าย F₁ = 60 N, r₁ = 1.0 m ให้ตั้ง F₂ = 20 N แล้วปรับ r₂ จนคานสมดุล',
    isChallenge: true,
    params: {
      mode: 'balance',
      r1: 1.0,
      F1: 60,
      r2: 1.5,
      F2: 20,
    },
    checkChallenge(state, result) {
      return (
        state?.mode === 'balance' &&
        Math.abs(Number(state.F1) - 60) < 1e-6 &&
        Math.abs(Number(state.r1) - 1.0) < 1e-6 &&
        Math.abs(Number(state.F2) - 20) < 1e-6 &&
        Boolean(result?.isBalanced)
      );
    },
  },
];

export function getTorqueTelemetry(state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);

  if (result?.mode === 'balance') {
    const items = [
      {
        label: 'แรงบิดฝั่งซ้าย (τ_CCW)',
        value: formatNumber(result.torqueCCW, 1),
        unit: 'N·m',
        tone: 'input',
        subtext: `r₁ · F₁ = ${formatNumber(result.r1, 1)} × ${formatNumber(result.F1, 0)}`,
      },
      {
        label: 'แรงบิดฝั่งขวา (τ_CW)',
        value: formatNumber(result.torqueCW, 1),
        unit: 'N·m',
        tone: 'output',
        subtext: `r₂ · F₂ = ${formatNumber(result.r2, 1)} × ${formatNumber(result.F2, 0)}`,
      },
      {
        label: 'แรงบิดสุทธิ (τ_net)',
        value: `${result.netTorque > 0 ? '+' : ''}${formatNumber(result.netTorque, 1)}`,
        unit: 'N·m',
        tone: result.isBalanced ? 'success' : 'accent',
        subtext: result.isBalanced ? 'สมดุล (|τ_net| ≤ 0.5)' : (result.netTorque > 0 ? 'เอียงซ้าย (CCW)' : 'เอียงขวา (CW)'),
      },
    ];

    if (tier !== 'elementary') {
      items.push({
        label: 'อัตราส่วนแขนโมเมนต์ (r₂ / r₁)',
        value: formatNumber(result.r2 / result.r1, 2),
        tone: 'accent',
        subtext: `อัตราส่วนแรง F₁ / F₂ = ${formatNumber(result.F1 / result.F2, 2)}`,
      });
    }
    return items;
  }

  // Wrench mode telemetry
  const items = [
    {
      label: 'แรงบิด (Torque, τ)',
      value: formatNumber(result.torque, 2),
      unit: 'N·m',
      tone: 'output',
      subtext: `r · F · sin(${formatNumber(result.thetaDeg, 0)}°)`,
    },
    {
      label: 'แขนโมเมนต์ตั้งฉาก (r⊥)',
      value: formatNumber(result.rPerp, 2),
      unit: 'm',
      tone: 'accent',
      subtext: `จากระยะเต็ม r = ${formatNumber(result.r, 1)} m`,
    },
    {
      label: 'แรงตั้งฉาก (F⊥)',
      value: formatNumber(result.fPerp, 1),
      unit: 'N',
      tone: 'input',
      subtext: `จากแรงที่ออก F = ${formatNumber(result.F, 0)} N`,
    },
  ];

  if (tier === 'university') {
    const ratio = result.r > 0 ? result.rPerp / result.r : 0;
    items.push({
      label: 'ประสิทธิภาพมุม (sin θ)',
      value: `${formatNumber(ratio * 100, 0)}%`,
      tone: ratio >= 0.99 ? 'success' : 'accent',
      subtext: `θ = ${formatNumber(result.thetaRad, 2)} rad`,
    });
  }

  return items;
}

export function getTorqueKnowledge(state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);

  if (result?.mode === 'balance') {
    const r1Str = formatNumber(result.r1, 1);
    const f1Str = formatNumber(result.F1, 0);
    const r2Str = formatNumber(result.r2, 1);
    const f2Str = formatNumber(result.F2, 0);
    const tCCWStr = formatNumber(result.torqueCCW, 1);
    const tCWStr = formatNumber(result.torqueCW, 1);
    const tNetStr = formatNumber(result.netTorque, 1);

    if (tier === 'elementary') {
      const statusMsg = result.isBalanced
        ? 'ตอนนี้คานสมดุลพอดี เพราะผลคูณของน้ำหนักกับระยะทั้งสองข้างเท่ากัน!'
        : result.netTorque > 0
          ? 'ตอนนี้ฝั่งซ้ายมีแรงหมุนมากกว่า คานจึงเอียงลงทางซ้าย'
          : 'ตอนนี้ฝั่งขวามีแรงหมุนมากกว่า คานจึงเอียงลงทางขวา';

      return {
        title: 'คานสมดุล: น้ำหนักเบานั่งไกล = น้ำหนักมากนั่งใกล้',
        summary: `${statusMsg} ลองสังเกตว่าการขยับน้ำหนักออกไปไกลจุดหมุนช่วยเพิ่มแรงหมุนได้แม้ใช้แรงเท่าเดิม`,
        analogy: 'เหมือนกระดานหกในสนามเด็กเล่น: ถ้าผู้ใหญ่ตัวหนักนั่งใกล้จุดหมุน เด็กตัวเบาที่นั่งปลายกระดานอีกฝั่งก็สามารถยกผู้ใหญ่ให้คานสมดุลได้',
        bullets: [
          `ฝั่งซ้าย: แรง ${f1Str} N × ระยะ ${r1Str} m = ${tCCWStr} N·m`,
          `ฝั่งขวา: แรง ${f2Str} N × ระยะ ${r2Str} m = ${tCWStr} N·m`,
          result.isBalanced ? 'สถานะ: สมดุล (Equilibrium)' : 'ลองปรับระยะหรือแรงจนฝั่งซ้ายกับฝั่งขวาเท่ากัน',
        ],
        formulas: [
          {
            label: 'หลักสมดุลอย่างง่าย',
            tex: `F_1 \\times r_1 = ${f1Str} \\times ${r1Str} = ${tCCWStr}, \\quad F_2 \\times r_2 = ${f2Str} \\times ${r2Str} = ${tCWStr}`,
            fallback: `F₁ × r₁ = ${tCCWStr},  F₂ × r₂ = ${tCWStr}`,
            displayMode: false,
          },
        ],
        note: 'เมื่อฝั่งซ้าย = ฝั่งขวา วงแหวนสีเขียวจะเรืองขึ้นที่จุดหมุนเพื่อบอกว่าคานสมดุลแล้ว',
      };
    }

    if (tier === 'highschool') {
      return {
        title: 'สมดุลต่อการหมุนของคาน (Rotational Equilibrium)',
        summary: 'คานจะอยู่ในสมดุลเมื่อผลรวมโมเมนต์ทวนเข็มนาฬิกาเท่ากับผลรวมโมเมนต์ตามเข็มนาฬิกา (Στ = 0)',
        analogy: 'คานทำหน้าที่เป็นเครื่องกลผ่อนแรง (Lever): การเพิ่มแขนโมเมนต์ r₂ ช่วยให้ใช้แรง F₂ น้อยลงตามสัดส่วน r₁ / r₂',
        bullets: [
          `โมเมนต์ทวนเข็ม (CCW): τ₁ = r₁ F₁ = ${tCCWStr} N·m`,
          `โมเมนต์ตามเข็ม (CW): τ₂ = r₂ F₂ = ${tCWStr} N·m`,
          `โมเมนต์ลัพธ์: τ_net = τ₁ − τ₂ = ${tNetStr} N·m (สมดุลเมื่อ |τ_net| ≤ 0.5 N·m)`,
        ],
        formulas: [
          {
            label: 'เงื่อนไขสมดุลต่อการหมุน (Στ = 0)',
            tex: `\\tau_{\\text{net}} = r_1 F_1 - r_2 F_2 = (${r1Str})(${f1Str}) - (${r2Str})(${f2Str}) = ${tNetStr}\\text{ N}\\cdot\\text{m}`,
            fallback: `τ_net = r₁F₁ − r₂F₂ = (${r1Str})(${f1Str}) − (${r2Str})(${f2Str}) = ${tNetStr} N·m`,
            displayMode: true,
          },
        ],
      };
    }

    // university tier (balance)
    return {
      title: 'สมดุลสถิตและพลศาสตร์การหมุน (Static Equilibrium & Rotational Dynamics)',
      summary: 'ในระบบ 2 มิติ เวกเตอร์แรงบิดลัพธ์ชี้ตามแกน z (k̂) เมื่อ Στ ≠ 0 คานจะเกิดความเร่งเชิงมุม α = τ_net / I จนกระทั่งแรงคืนตัวจากศูนย์ถ่วงหรือจุดหยุดต้านไว้',
      analogy: 'ในเครื่องชั่งสองแขน (Analytical Balance) โมเมนต์คืนตัวจากจุดศูนย์ถ่วงที่อยู่ต่ำกว่าจุดหมุนทำให้มุมเอียงมีเสถียรภาพและสั่นหน่วงกลับสู่แนวระดับเมื่อ Στ = 0',
      bullets: [
        `ทวนเข็ม (+k̂): τ₁ = +${tCCWStr} N·m | ตามเข็ม (−k̂): τ₂ = −${tCWStr} N·m`,
        `สมการการเคลื่อนที่เชิงมุมแบบหน่วง: I·θ̈ + c·θ̇ + k·θ = τ_net (โดย θ คือมุมเอียงของคาน, จำกัด ±22°)`,
        `ความได้เปรียบเชิงกล (Mechanical Advantage): MA = F₁/F₂ = ${formatNumber(result.F1 / result.F2, 2)}`,
      ],
      formulas: [
        {
          label: 'สมดุลเวกเตอร์แรงบิดและพลศาสตร์',
          tex: `\\sum \\vec{\\tau} = (r_1 F_1 - r_2 F_2)\\,\\hat{k} = ${tNetStr}\\,\\hat{k}\\text{ N}\\cdot\\text{m}, \\quad I\\ddot{\\theta} + c\\dot{\\theta} + k\\theta = \\tau_{\\text{net}}`,
          fallback: `Στ = (r₁F₁ − r₂F₂)k̂ = ${tNetStr} k̂ N·m,  Iθ̈ + cθ̇ + kθ = τ_net`,
          displayMode: true,
        },
      ],
    };
  }

  // Wrench mode explanations
  const rStr = formatNumber(result.r, 1);
  const fStr = formatNumber(result.F, 0);
  const thetaStr = formatNumber(result.thetaDeg, 0);
  const sinStr = formatNumber(Math.sin(result.thetaRad), 3);
  const rPerpStr = formatNumber(result.rPerp, 2);
  const fPerpStr = formatNumber(result.fPerp, 1);
  const tStr = formatNumber(result.torque, 2);

  if (tier === 'elementary') {
    const angleHint = Math.abs(result.thetaDeg - 90) < 10
      ? 'ตอนนี้ออกแรงเกือบตั้งฉากกับประแจ จึงได้แรงบิดเต็มที่!'
      : 'ตอนนี้ออกแรงเฉียง ทำให้แรงบางส่วนไม่ได้ช่วยหมุนประแจ ลองปรับมุมเข้าใกล้ 90° ดูสิ';

    return {
      title: 'จับด้ามประแจให้ไกลและดึงตั้งฉาก หมุนนอตง่ายที่สุด',
      summary: `${angleHint} ยิ่งระยะ r ยาวขึ้นหรือมุม θ ใกล้ 90° เส้นสีฟ้า r⊥ จะยิ่งยาวและแรงบิด τ จะยิ่งมาก`,
      analogy: 'เหมือนการเปิดประตู: ถ้าผลักตรงลูกบิดที่อยู่ไกลบานพับและดันตั้งฉากกับบานประตู ประตูจะเปิดง่ายมาก แต่ถ้าดันใกล้บานพับหรือดันเฉียงๆ จะต้องออกแรงมากขึ้นหลายเท่า',
      bullets: [
        `ความยาวด้ามประแจ r = ${rStr} m และแรงที่ออก F = ${fStr} N`,
        `ระยะตั้งฉากที่มีผลต่อการหมุน (เส้นสีฟ้า) r⊥ = ${rPerpStr} m`,
        `แรงบิดที่ได้ τ = ${tStr} N·m`,
      ],
      formulas: [
        {
          label: 'แรงบิดจากระยะตั้งฉาก',
          tex: `\\tau = F \\times r_{\\perp} = ${fStr} \\times ${rPerpStr} = ${tStr}\\text{ N}\\cdot\\text{m}`,
          fallback: `τ = F × r⊥ = ${fStr} × ${rPerpStr} = ${tStr} N·m`,
          displayMode: false,
        },
      ],
      note: 'สังเกตว่าที่มุม 30° และ 150° ได้แรงบิดเท่ากันครึ่งหนึ่งของมุม 90°',
    };
  }

  if (tier === 'highschool') {
    return {
      title: 'แรงบิด (Torque) และองค์ประกอบตั้งฉากของแรงและระยะ',
      summary: 'แรงบิดขึ้นอยู่กับขนาดของแรง ระยะจากจุดหมุน และมุมระหว่างเวกเตอร์ทั้งสอง โดยคิดเฉพาะส่วนที่ตั้งฉากกัน (sin θ)',
      analogy: 'เราสามารถมองได้ 2 แบบที่ให้คำตอบเท่ากัน: แยกแรงให้ตั้งฉากกับด้าม (F⊥ = F sinθ) หรือลากเส้นตั้งฉากจากจุดหมุนไปยังแนวแรง (r⊥ = r sinθ)',
      bullets: [
        `มุมที่ออกแรง θ = ${thetaStr}° → sin(${thetaStr}°) = ${sinStr}`,
        `แขนโมเมนต์ตั้งฉาก r⊥ = r sinθ = ${rPerpStr} m`,
        `องค์ประกอบแรงตั้งฉาก F⊥ = F sinθ = ${fPerpStr} N`,
      ],
      formulas: [
        {
          label: 'สมการแรงบิด (Torque Equation)',
          tex: `\\tau = r F \\sin\\theta = (${rStr})(${fStr})\\sin(${thetaStr}^\\circ) = ${tStr}\\text{ N}\\cdot\\text{m}`,
          fallback: `τ = r·F·sinθ = (${rStr})(${fStr})·sin(${thetaStr}°) = ${tStr} N·m`,
          displayMode: true,
        },
        {
          label: 'ความสัมพันธ์แขนโมเมนต์ตั้งฉาก',
          tex: `r_{\\perp} = r \\sin\\theta = ${rPerpStr}\\text{ m}, \\quad F_{\\perp} = F \\sin\\theta = ${fPerpStr}\\text{ N}`,
          fallback: `r⊥ = r sinθ = ${rPerpStr} m,  F⊥ = F sinθ = ${fPerpStr} N`,
          displayMode: true,
        },
      ],
    };
  }

  // university tier (wrench)
  return {
    title: 'ผลคูณเชิงเวกเตอร์ แนวแรง (Line of Action) และแขนโมเมนต์',
    summary: 'แรงบิดคือผลคูณเชิงเวกเตอร์ τ = r × F มีทิศตั้งฉากกับระนาบของ r และ F (ตามกฎมือขวา) ขนาดเท่ากับผลคูณของขนาดแรงกับระยะตั้งฉาก r⊥ จากจุดอ้างอิงถึงแนวเส้นแรง (Line of Action)',
    analogy: 'การเลื่อนจุดกระทำแรงไปตามแนวเส้นประ (Line of Action) ไม่ทำให้เวกเตอร์แรงบิดเปลี่ยนค่า (Principle of Transmissibility ในวัตถุแข็งเกร็ง) เพราะระยะตั้งฉาก r⊥ คงเดิม',
    bullets: [
      `ขนาดเวกเตอร์แรงบิด |τ| = |r × F| = r F sinθ = ${tStr} N·m ทิศ +k̂ (ทวนเข็ม)`,
      `ระยะตั้งฉากจากจุดหมุนถึงแนวเส้นแรง: r⊥ = |r| sinθ = ${rPerpStr} m`,
      `ที่มุม θ = 0° หรือ 180° แนวแรงผ่านจุดหมุนพอดี จึงได้ τ = 0 (ไม่เกิดการหมุน)`,
    ],
    formulas: [
      {
        label: 'ผลคูณเชิงเวกเตอร์ (Vector Cross Product)',
        tex: `\\vec{\\tau} = \\vec{r} \\times \\vec{F} = (r F \\sin\\theta)\\,\\hat{k} = \\left(${rStr} \\times ${fStr} \\times ${sinStr}\\right)\\hat{k} = ${tStr}\\,\\hat{k}\\text{ N}\\cdot\\text{m}`,
        fallback: `τ = r × F = (r·F·sinθ)k̂ = ${tStr} k̂ N·m`,
        displayMode: true,
      },
      {
        label: 'นิยามแขนโมเมนต์ตั้งฉาก (Moment Arm)',
        tex: `|\\vec{\\tau}| = F \\cdot r_{\\perp} = r \\cdot F_{\\perp} = ${fStr} \\times ${rPerpStr} = ${tStr}\\text{ N}\\cdot\\text{m}`,
        fallback: `|τ| = F · r⊥ = r · F⊥ = ${fStr} × ${rPerpStr} = ${tStr} N·m`,
        displayMode: true,
      },
    ],
  };
}
