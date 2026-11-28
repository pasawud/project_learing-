// src/labs/vex-iq-drivetrain/content.js
// 3-tier Fundamental -> Intermediate -> Advanced knowledge, telemetry, and presets for VEX IQ Drivetrain.

import { normalizeDepth } from '../../core/depth.js';
import { formatNumber } from '../../core/mathRender.js';
import { VEX_IQ_MOTOR } from '../vex-iq-specs.js';

export const VEX_DRIVETRAIN_PRESETS = [
  {
    id: 'iq-drive-standard',
    label: 'ขับตรงมาตรฐาน (1:1)',
    params: { driveMotors: 2, driverTeeth: 36, drivenTeeth: 36, wheelType: '200mm', robotMassKg: 1.5, rampDeg: 0 },
  },
  {
    id: 'iq-drive-speed',
    label: 'สายสปีดล้อใหญ่ (2:1 Overdrive)',
    params: { driveMotors: 4, driverTeeth: 48, drivenTeeth: 24, wheelType: '250mm', robotMassKg: 1.4, rampDeg: 0 },
  },
  {
    id: 'iq-drive-ramp',
    label: 'ไต่ทางลาดชัน (1:3 Torque)',
    params: { driveMotors: 2, driverTeeth: 12, drivenTeeth: 36, wheelType: '200mm', robotMassKg: 2.0, rampDeg: 20 },
  },
  {
    id: 'iq-drive-challenge',
    label: 'ท้าทาย: 2 มอเตอร์ ล้อ 250mm ไต่ทางลาด 20°',
    isChallenge: true,
    targetText: 'คงค่า 2 มอเตอร์, ล้อ 250mm, หนัก ≥ 2.5 kg, ชัน ≥ 20° แล้วทดเฟืองให้ไต่ไหวและภาระมอเตอร์ ≤ 35%',
    params: { driveMotors: 2, driverTeeth: 36, drivenTeeth: 36, wheelType: '250mm', robotMassKg: 2.5, rampDeg: 20 },
    checkChallenge(state, result) {
      return (
        result.driveMotors === 2 &&
        result.wheelType === '250mm' &&
        state.robotMassKg >= 2.5 &&
        state.rampDeg >= 20 &&
        result.drivenTeeth > result.driverTeeth &&
        result.canClimb &&
        result.loadFraction <= 0.35
      );
    },
  },
];

export function getVexDrivetrainTelemetry(state, result, depth) {
  const tier = normalizeDepth(depth);
  const items = [
    {
      label: 'ความเร็วสูงสุด (Top Speed)',
      value: `${formatNumber(result.linearSpeedMs, 2)} m/s (${formatNumber(result.wheelRpm, 0)} RPM)`,
      tone: 'input',
    },
    {
      label: 'แรงผลักสูงสุด (Max Push)',
      value: `${formatNumber(result.maxPushForceN, 1)} N`,
      tone: 'output',
    },
    {
      label: 'ภาระมอเตอร์ (Motor Load)',
      value: `${formatNumber(result.loadFraction * 100, 1)}% (${result.canClimb ? 'ไต่ไหว' : 'ค้าง!'})`,
      tone: result.loadZone === 'overload' ? 'output' : 'success',
    },
  ];
  if (tier !== 'elementary') {
    items.push({
      label: 'เวลาวิ่ง 2 m โดยประมาณ',
      value: `${formatNumber(result.sprint2mTimeS, 2)} s`,
      tone: 'accent',
    });
  }
  return items;
}

export function getVexDrivetrainKnowledge(state, result, depth) {
  const tier = normalizeDepth(depth);
  const ratioStr = formatNumber(result.ratio, 2);
  const speedStr = formatNumber(result.linearSpeedMs, 2);
  const rpmStr = formatNumber(result.wheelRpm, 1);
  const pushStr = formatNumber(result.maxPushForceN, 1);
  const loadPctStr = formatNumber(result.loadFraction * 100, 1);

  if (tier === 'elementary') {
    return {
      title: 'พื้นฐานชุดขับเคลื่อน VEX IQ (Fundamental)',
      summary: 'VEX IQ ใช้เฟือง 12T–60T และล้อ 200mm หรือ 250mm เพื่อเลือกระหว่าง "วิ่งเร็ว" กับ "แรงผลักเยอะ"',
      bullets: [
        'เฟืองขับเล็ก + เฟืองล้อใหญ่ (เช่น 12T → 36T) จะได้แรงผลักและแรงไต่ทางลาดมากขึ้น 3 เท่า แต่วิ่งช้าลง 3 เท่า',
        'ล้อ 250mm วิ่งหนึ่งรอบไปไกลกว่าล้อ 200mm จึงเร็วกว่า 25% แต่ต้องใช้แรงบิดหมุนล้อมากขึ้น',
        'ใช้ 4 มอเตอร์ช่วยแบ่งเบาแรงต่อตัวลงครึ่งหนึ่งเมื่อเทียบกับ 2 มอเตอร์',
      ],
      formulas: [
        {
          label: 'อัตราทดอย่างง่าย (Gear Ratio)',
          tex: `i = \\frac{${result.drivenTeeth}}{${result.driverTeeth}} = ${ratioStr}\\text{ เท่า}`,
          fallback: `i = ${result.drivenTeeth} / ${result.driverTeeth} = ${ratioStr} เท่า`,
          displayMode: true,
        },
      ],
      note: `ตอนนี้ล้อหมุน ${rpmStr} RPM ได้ความเร็ว ${speedStr} m/s (${result.canClimb ? 'มอเตอร์รับภาระไหว' : 'ภาระเกิน ควรทดเฟืองเพิ่มแรง'})`,
    };
  }

  if (tier === 'highschool') {
    return {
      title: 'การคำนวณความเร็วและแรงขับ VEX IQ (Intermediate)',
      summary: 'ความเร็วเชิงเส้นขึ้นกับรอบหมุนล้อและเส้นรอบวงล้อ ส่วนแรงผลักสูงสุดขึ้นกับแรงบิดที่เพลาหารด้วยรัศมีล้อ',
      bullets: [
        `Smart Motor VEX IQ หมุนเปล่า ~${VEX_IQ_MOTOR.freeSpeedRpm} RPM และมี Stall Torque ${VEX_IQ_MOTOR.stallTorqueNm} N·m ต่อตัว`,
        `อัตราทด i = N_ตาม / N_ขับ = ${ratioStr} : 1 ทำให้รอบล้อ ω = 120 / ${ratioStr} = ${rpmStr} RPM`,
        `เส้นรอบวงล้อ ${result.wheel.circumferenceMm} mm ให้ความเร็วสูงสุด v = (${rpmStr}/60) × ${formatNumber(result.wheel.circumferenceMm / 1000, 2)} = ${speedStr} m/s`,
      ],
      formulas: [
        {
          label: 'ความเร็วเชิงเส้นสูงสุด (Linear Speed)',
          tex: `v = \\frac{120 / i}{60} \\cdot C_{\\text{wheel}} = ${speedStr}\\text{ m/s}`,
          fallback: `v = ((120 / i) / 60) · C = ${speedStr} m/s`,
          displayMode: true,
        },
        {
          label: 'แรงผลักสูงสุดที่เพลา (Max Push Force)',
          tex: `F_{\\max} = \\frac{N_m \\cdot \\tau_{\\text{stall}} \\cdot i}{r_{\\text{wheel}}} = ${pushStr}\\text{ N}`,
          fallback: `F_max = (N_m · τ_stall · i) / r_wheel = ${pushStr} N`,
          displayMode: true,
        },
      ],
      note: `แรงต้านรวมปัจจุบัน ${formatNumber(result.requiredForceN, 2)} N คิดเป็นภาระ ${loadPctStr}% ของแรงบิดมอเตอร์สูงสุด`,
    };
  }

  return {
    title: 'พลศาสตร์ชุดขับและขีดจำกัดความร้อน (Advanced VEX IQ)',
    summary: 'ในการแข่งขันจริงควรคุมภาระต่อเนื่องของ VEX IQ Smart Motor ให้ต่ำกว่า ~50% ของ Stall Torque เพื่อลดความร้อนและอาการตกกำลัง',
    bullets: [
      `แรงที่ต้องใช้ไต่ทางลาดรวมแรงต้านการกลิ้ง: F_req = mg(sin θ + μ_r cos θ) = ${formatNumber(result.requiredForceN, 2)} N (μ_r = 0.04)`,
      `แรงบิดที่มอเตอร์แต่ละตัวต้องจ่าย: τ_m = (F_req · r_wheel) / (N_m · i) = ${formatNumber(result.motorLoadTorqueNm, 3)} N·m`,
      `สัดส่วนภาระ τ_m / τ_stall = ${loadPctStr}% (เกณฑ์แนะนำ ≤ 50%, จุดค้างเมื่อรวมแรงเสียดทานชุดเกียร์ ≥ 85%)`,
    ],
    formulas: [
      {
        label: 'แรงบิดภาระต่อมอเตอร์ (Motor Load Torque)',
        tex: `\\tau_m = \\frac{mg(\\sin\\theta + \\mu_r\\cos\\theta)\\,r_w}{N_m \\cdot i} = ${formatNumber(result.motorLoadTorqueNm, 3)}\\text{ N}\\cdot\\text{m}`,
        fallback: `τ_m = mg(sinθ + μcosθ)r_w / (N_m·i) = ${formatNumber(result.motorLoadTorqueNm, 3)} N·m`,
        displayMode: true,
      },
      {
        label: 'สัดส่วนภาระและเวลาวิ่ง 2 m (Load & Sprint)',
        tex: `\\text{Load} = \\frac{\\tau_m}{0.41} = ${loadPctStr}\\%,\\quad t_{2\\text{m}} \\approx ${formatNumber(result.sprint2mTimeS, 2)}\\text{ s}`,
        fallback: `Load = τ_m / 0.41 = ${loadPctStr}%, t_2m ≈ ${formatNumber(result.sprint2mTimeS, 2)} s`,
        displayMode: true,
      },
    ],
    note: 'การอัปเกรดเป็น 4 มอเตอร์ หรือเปลี่ยนล้อ 250mm เป็น 200mm พร้อมทดเฟืองลดความเร็วช่วยลดกระแสและความร้อนได้ทันที',
  };
}
