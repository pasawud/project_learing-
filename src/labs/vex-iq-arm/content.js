// src/labs/vex-iq-arm/content.js
// 3-tier Fundamental -> Intermediate -> Advanced knowledge, telemetry, and presets for VEX IQ Arm Lift.

import { normalizeDepth } from '../../core/depth.js';
import { formatNumber } from '../../core/mathRender.js';
import { VEX_IQ_MOTOR } from '../vex-iq-specs.js';

export const VEX_ARM_PRESETS = [
  {
    id: 'iq-arm-standard',
    label: 'แขนยกมาตรฐาน (1:3)',
    params: { armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 14, payloadGrams: 200, rubberBands: 0, armAngleDeg: 0 },
  },
  {
    id: 'iq-arm-stall',
    label: 'แขนยาวของหนัก (มอเตอร์ค้าง!)',
    params: { armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 18, payloadGrams: 450, rubberBands: 0, armAngleDeg: 0 },
  },
  {
    id: 'iq-arm-assisted',
    label: 'ใส่ยางรัดช่วยยก (4 เส้น)',
    params: { armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 18, payloadGrams: 450, rubberBands: 4, armAngleDeg: 0 },
  },
  {
    id: 'iq-arm-challenge',
    label: 'ท้าทาย: ใช้ยางรัดช่วยแขนยาว 18 Pitch ยก 450g',
    isChallenge: true,
    targetText: 'คง 1 มอเตอร์, 12T→36T, แขน ≥ 18 Pitch, ของ ≥ 450g, มุม ~0° แล้วใส่ยางรัดจนภาระ ≤ 35% โดยไม่ตึงเกิน (ไม่ดีดขึ้นเอง)',
    params: { armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 18, payloadGrams: 450, rubberBands: 0, armAngleDeg: 0 },
    checkChallenge(state, result) {
      return (
        result.armMotors === 1 &&
        result.driverTeeth === 12 &&
        result.drivenTeeth === 36 &&
        result.armPitch >= 18 &&
        result.payloadGrams >= 450 &&
        Math.abs(result.armAngleDeg) <= 5 &&
        result.canHold &&
        !result.isOverBanded &&
        result.motorLoadFraction <= 0.35
      );
    },
  },
];

export function getVexArmTelemetry(state, result, depth) {
  const tier = normalizeDepth(depth);
  const items = [
    {
      label: 'ทอร์กโน้มถ่วง (Gravity Torque)',
      value: `${formatNumber(result.gravityTorqueNm, 2)} N·m`,
      tone: 'output',
    },
    {
      label: 'แรงช่วยจากยางรัด (Assist)',
      value: `${formatNumber(result.rubberAssistNm, 2)} N·m (${result.rubberBands} เส้น)`,
      tone: 'accent',
    },
    {
      label: 'ภาระมอเตอร์ (Motor Load)',
      value: `${formatNumber(result.motorLoadFraction * 100, 1)}% (${result.isOverBanded ? 'ตึงเกิน' : result.canHold ? 'ยกไหว' : 'ค้าง!'})`,
      tone: !result.canHold || result.isOverBanded ? 'output' : 'success',
    },
  ];
  if (tier !== 'elementary') {
    items.push({
      label: 'ความเร็วปลายแขนสูงสุด',
      value: `${formatNumber(result.maxArmSpeedDegPerSec, 0)} °/s`,
      tone: 'input',
    });
  }
  return items;
}

export function getVexArmKnowledge(state, result, depth) {
  const tier = normalizeDepth(depth);
  const gStr = formatNumber(result.gravityTorqueNm, 2);
  const rStr = formatNumber(result.rubberAssistNm, 2);
  const netStr = formatNumber(result.netRequiredTorqueNm, 2);
  const loadStr = formatNumber(result.motorLoadFraction * 100, 1);

  if (tier === 'elementary') {
    return {
      title: 'พื้นฐานแขนกลและยางรัดช่วยยก VEX IQ (Fundamental)',
      summary: 'แขนกลยิ่งยาวหรือถือของยิ่งหนัก มอเตอร์ยิ่งเหนื่อย แต่การใช้เฟืองทดและการคล้องยางรัดช่วยให้ยกของหนักได้สบายขึ้น',
      bullets: [
        'เมื่อแขนยื่นตรงขนานพื้น (0°) แรงโน้มถ่วงจะดึงหนักที่สุด แต่พอยกขึ้นตั้งฉาก (90°) แขนจะเบาลง',
        'ยางรัด (Rubber Bands) ทำหน้าที่เหมือนสปริงช่วยดึงแขนขึ้น มอเตอร์จึงไม่ต้องแบกน้ำหนักทั้งหมดคนเดียว',
        'ถ้าใส่ยางรัดมากเกินไป แขนจะดีดลอยขึ้นเองและบังคับลงยาก',
      ],
      formulas: [
        {
          label: 'แรงบิดสุทธิหลังยางช่วยยก (Net Torque)',
          tex: `\\tau_{\\text{net}} = ${gStr} - ${rStr} = ${netStr}\\text{ N}\\cdot\\text{m}`,
          fallback: `τ_net = ${gStr} − ${rStr} = ${netStr} N·m`,
          displayMode: true,
        },
      ],
      note: result.isOverBanded
        ? 'ตอนนี้ยางรัดดึงแรงกว่าน้ำหนักแขน (ตึงเกิน) ลองลดจำนวนยางลง 1 เส้น'
        : result.canHold
          ? `มอเตอร์รับภาระ ${loadStr}% ของกำลังสูงสุด ยกค้างได้อย่างมั่นคง`
          : 'ภาระเกินกำลังมอเตอร์! ลองเพิ่มจำนวนยางรัด ใช้เฟือง 60T หรือใช้ 2 มอเตอร์ช่วยกัน',
    };
  }

  if (tier === 'highschool') {
    return {
      title: 'สมดุลโมเมนต์และการทดเกียร์แขนกล (Intermediate)',
      summary: 'ความยาว 1 Pitch ของ VEX IQ เท่ากับ 12.7 mm (0.5 นิ้ว) โดยทอร์กจากแรงโน้มถ่วงแปรผันตาม L และ cos θ',
      bullets: [
        `ความยาวแขน ${result.armPitch} Pitch = ${formatNumber(result.armLengthM * 100, 1)} cm (มวลคาน ~${formatNumber(result.armMassKg * 1000, 0)} g + ชิ้นงาน ${result.payloadGrams} g)`,
        `แรงบิดที่ข้อต่อจากน้ำหนัก: τ_g = (m_load·L + m_arm·L/2) g cos θ = ${gStr} N·m`,
        `ทอร์กที่มอเตอร์ต้องจ่ายต่อตัว: τ_m = |τ_net| / (N_m · i) = ${formatNumber(result.motorTorquePerMotorNm, 3)} N·m (เทียบ Stall ${VEX_IQ_MOTOR.stallTorqueNm} N·m)`,
      ],
      formulas: [
        {
          label: 'ทอร์กจากแรงโน้มถ่วง (Gravity Torque)',
          tex: `\\tau_g = \\left(m_p L + m_a\\frac{L}{2}\\right)g\\cos\\theta = ${gStr}\\text{ N}\\cdot\\text{m}`,
          fallback: `τ_g = (m_p·L + m_a·L/2)·g·cosθ = ${gStr} N·m`,
          displayMode: true,
        },
        {
          label: 'ทอร์กภาระต่อมอเตอร์ (Motor Torque)',
          tex: `\\tau_m = \\frac{|\\tau_g - \\tau_{\\text{band}}|}{N_m \\cdot i} = ${formatNumber(result.motorTorquePerMotorNm, 3)}\\text{ N}\\cdot\\text{m}`,
          fallback: `τ_m = |τ_g − τ_band| / (N_m · i) = ${formatNumber(result.motorTorquePerMotorNm, 3)} N·m`,
          displayMode: true,
        },
      ],
      note: `อัตราทด ${formatNumber(result.ratio, 2)} : 1 ให้ความเร็วแขนสูงสุด ${formatNumber(result.maxArmSpeedDegPerSec, 0)} °/s`,
    };
  }

  return {
    title: 'วิศวกรรม Counterbalance และขอบเขตความล้าของมอเตอร์ (Advanced)',
    summary: 'การถ่วงดุลแบบสามเหลี่ยม (Triangular Rubber Band Geometry) สร้างทอร์กชดเชยใกล้เคียง cos θ เพื่อลดค่า Hold Current ของ Smart Motor',
    bullets: [
      `จุดยึดยางบนเสาและจุดบนแขนสร้างมุมแปรผันตาม θ: τ_band ≈ n_bands · 0.22 · cos(θ − 10°) = ${rStr} N·m`,
      `การออกแบบระดับแข่งขันมักจูน τ_net ให้อยู่ในช่วง 10–30% ของ Stall Capacity (ตอนนี้ ${loadStr}%) เพื่อไม่ให้แขนตกกระแทกและไม่ดีดขึ้นเอง`,
      'เมื่อใช้ชิ้นส่วน VEX IQ ควรหลีกเลี่ยงภาระ > 50% เพื่อลดอาการเฟืองพลาสติกรูดและมอเตอร์ตัดกำลังจากความร้อน',
    ],
    formulas: [
      {
        label: 'ทอร์กสุทธิตามมุมยก (Net Torque vs θ)',
        tex: `\\tau_{\\text{net}}(\\theta) = \\tau_g(\\theta) - \\tau_{\\text{band}}(\\theta) = ${netStr}\\text{ N}\\cdot\\text{m}`,
        fallback: `τ_net(θ) = τ_g(θ) − τ_band(θ) = ${netStr} N·m`,
        displayMode: true,
      },
      {
        label: 'สัดส่วนภาระมอเตอร์ (Stall Load Ratio)',
        tex: `\\text{Load} = \\frac{\\tau_m}{0.41} = ${loadStr}\\%`,
        fallback: `Load = τ_m / 0.41 = ${loadStr}%`,
        displayMode: true,
      },
    ],
    note: 'ข้อสังเกต: ถ้าออกแบบให้แขนยกเบาลงเมื่อใกล้แนวตั้ง แขนจะกางออกและยึดตำแหน่งด้วย PID Position Hold ของมอเตอร์ได้แม่นยำขึ้น',
  };
}
