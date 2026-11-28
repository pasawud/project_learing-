// src/labs/vex-iq-pid/content.js
// 3-tier Fundamental -> Intermediate -> Advanced knowledge, telemetry, and presets for VEX IQ PID.

import { normalizeDepth } from '../../core/depth.js';
import { formatNumber } from '../../core/mathRender.js';
import { VEX_IQ_LOOP_DT } from '../vex-iq-specs.js';

export const VEX_PID_PRESETS = [
  {
    id: 'iq-pid-time-slip',
    label: 'ตั้งเวลาเดิน (พื้นลื่นเลยเป้า!)',
    params: { controlMode: 'time', targetCm: 100, kp: 1.8, ki: 0.6, kd: 0.3, frictionLevel: 'low' },
  },
  {
    id: 'iq-pid-p-osc',
    label: 'P-Control แรงเกิน (Overshoot)',
    params: { controlMode: 'p', targetCm: 100, kp: 4.0, ki: 0, kd: 0, frictionLevel: 'normal' },
  },
  {
    id: 'iq-pid-tuned',
    label: 'PID จูนนิ่ง (Smooth & Accurate)',
    params: { controlMode: 'pid', targetCm: 100, kp: 1.8, ki: 0.6, kd: 0.3, frictionLevel: 'normal' },
  },
  {
    id: 'iq-pid-challenge',
    label: 'ท้าทาย: จูน PID บนพรมหนืดเป้า 120 cm',
    isChallenge: true,
    targetText: 'สลับเป็นโหมด PID บนพรมหนืด (High) เป้า ≥ 120 cm แล้วจูน Kp, Ki, Kd ให้เข้าเป้า |Error| ≤ 1.5 cm, Overshoot ≤ 5% ใน ≤ 3.5 s',
    params: { controlMode: 'p', targetCm: 120, kp: 3.6, ki: 0, kd: 0, frictionLevel: 'high' },
    checkChallenge(state, result) {
      return (
        result.controlMode === 'pid' &&
        result.targetCm >= 120 &&
        result.frictionLevel === 'high' &&
        Math.abs(result.finalErrorCm) <= 1.5 &&
        result.overshootPct <= 5.0 &&
        result.settlingTimeS !== null &&
        result.settlingTimeS <= 3.5
      );
    },
  },
];

export function getVexPidTelemetry(state, result, depth) {
  const tier = normalizeDepth(depth);
  const items = [
    {
      label: 'ระยะสุดท้าย / เป้า',
      value: `${formatNumber(result.finalXCm, 1)} / ${result.targetCm} cm`,
      tone: 'input',
    },
    {
      label: 'ความคลาดเคลื่อน (Final Error)',
      value: `${formatNumber(result.finalErrorCm, 2)} cm`,
      tone: Math.abs(result.finalErrorCm) <= 2 ? 'success' : 'output',
    },
    {
      label: 'เลยเป้า (Overshoot)',
      value: `${formatNumber(result.overshootPct, 1)}%`,
      tone: result.overshootPct <= 5 ? 'success' : 'output',
    },
  ];
  if (tier !== 'elementary') {
    items.push({
      label: 'เวลาเข้าเป้า ±2cm (Settling)',
      value: result.settlingTimeS !== null ? `${formatNumber(result.settlingTimeS, 2)} s` : 'ยังไม่นิ่ง',
      tone: 'accent',
    });
  }
  return items;
}

export function getVexPidKnowledge(state, result, depth) {
  const tier = normalizeDepth(depth);
  const errStr = formatNumber(result.finalErrorCm, 2);
  const osStr = formatNumber(result.overshootPct, 1);

  if (tier === 'elementary') {
    return {
      title: 'ทำไมหุ่น VEX IQ ต้องรู้จัก "ชะลอเมื่อใกล้เป้า" (Fundamental)',
      summary: 'การสั่งเดินหน้าด้วยเวลา (Wait วินาที) พลาดง่ายเมื่อพื้นลื่นหรือแบตอ่อน แต่การใช้เซนเซอร์ระยะ/Gyro ช่วยให้หุ่นรู้ตัวและหยุดตรงเป้า',
      bullets: [
        'โหมด Time-based: วิ่งเต็มสปีดแล้วตัดไฟตามเวลา ถ้ายาง/พื้นเปลี่ยน หุ่นจะเลยเป้าหรือไปไม่ถึง',
        'โหมด P-Control: ยิ่งใกล้เส้นชัยยิ่งลดความเร็วมอเตอร์ลง ทำให้หยุดแม่นขึ้นมาก',
        'โหมด PID: เพิ่มเบรกอัตโนมัติ (D) และตัวช่วยดันช่วงท้าย (I) เพื่อให้เข้าเป้าเป๊ะทั้งบนพื้นลื่นและพรมหนืด',
      ],
      formulas: [
        {
          label: 'ความคลาดเคลื่อนจากเป้าหมาย (Error)',
          tex: `\\text{Error} = \\text{Target} - x = ${result.targetCm} - ${formatNumber(result.finalXCm, 1)} = ${errStr}\\text{ cm}`,
          fallback: `Error = ${result.targetCm} − ${formatNumber(result.finalXCm, 1)} = ${errStr} cm`,
          displayMode: true,
        },
      ],
      note: result.settled
        ? `หุ่นหยุดนิ่งในกรอบ ±2 cm ที่เวลา ${formatNumber(result.settlingTimeS, 2)} วินาที (Overshoot ${osStr}%)`
        : 'ตอนนี้หุ่นยังหยุดนอกกรอบ ±2 cm ลองเปลี่ยนเป็นโหมด PID และปรับค่า Kp/Ki/Kd',
    };
  }

  if (tier === 'highschool') {
    return {
      title: 'สมการควบคุม P, I และ D สำหรับ VEX IQ Autonomous (Intermediate)',
      summary: 'สมองกล VEX IQ Brain อ่าน Encoder / Gyro และคำนวณกำลังมอเตอร์ u (%) ซ้ำทุก ๆ 20 ms ตามค่าความคลาดเคลื่อน e = Target − x',
      bullets: [
        `P (Proportional): u_P = K_p · e (K_p = ${formatNumber(result.kp, 1)}) — ยิ่งมากยิ่งวิ่งเร็วแต่เสี่ยงแกว่งเลยเป้า`,
        `D (Derivative): u_D = K_d · (Δe/Δt) (K_d = ${formatNumber(result.kd, 2)}) — ช่วยหน่วงเบรกเมื่อเข้าหาเป้าเร็วเกินไป`,
        `I (Integral): u_I = K_i · ∫e dt (K_i = ${formatNumber(result.ki, 2)}) — ช่วยดันแรงเพิ่มเมื่อแรงเสียดทานหยุดหุ่นก่อนถึงเป้า`,
      ],
      formulas: [
        {
          label: 'สมการตัวควบคุม PID (PID Output)',
          tex: `u(t) = ${formatNumber(result.kp, 1)}\\,e + ${formatNumber(result.ki, 2)}\\int e\\,dt + ${formatNumber(result.kd, 2)}\\frac{de}{dt}`,
          fallback: `u(t) = ${formatNumber(result.kp, 1)}·e + ${formatNumber(result.ki, 2)}·∫e dt + ${formatNumber(result.kd, 2)}·(de/dt)`,
          displayMode: true,
        },
      ],
      note: `สภาพพื้น "${result.frictionLabel}" ให้ Final Error = ${errStr} cm และ Overshoot = ${osStr}%`,
    };
  }

  return {
    title: 'Discrete-Time PID & Anti-Windup บน VEXcode IQ (Advanced)',
    summary: `VEXcode IQ Brain ทำงานเป็นระบบดิจิทัลที่ Δt = ${VEX_IQ_LOOP_DT * 1000} ms (50 Hz) ต้องจำกัดค่าสะสม Integral (Anti-Windup) และรองรับ Stiction ของพื้นสนาม`,
    bullets: [
      'Conditional Integration (Anti-Windup): สะสม I เฉพาะเมื่อ |e| < 15 cm และจำกัดเพดานเพื่อป้องกัน Overshoot จากช่วงเร่งต้นทาง',
      'Static Coulomb Stiction: บนพรมหนืด แรงเสียดทานสถิตหยุดหุ่นก่อนถึงเป้าถ้ามีแค่ P-term (Steady-State Error)',
      'ในทางปฏิบัติของ VEX IQ มักจับคู่ Distance PID กับ Gyro Heading P/PD เพื่อคุมให้หุ่นวิ่งตรงขนานเส้นสนามพร้อมกัน',
    ],
    formulas: [
      {
        label: 'ตัวควบคุมดิจิทัล 20 ms (Discrete PID)',
        tex: `u[k] = \\text{clamp}\\!\\left(K_p e[k] + K_i\\sum e[j]\\Delta t + K_d\\frac{e[k]-e[k-1]}{\\Delta t},\\,-100,\\,100\\right)`,
        fallback: `u[k] = clamp(Kp·e[k] + Ki·Σe·Δt + Kd·(e[k]−e[k−1])/Δt, -100, 100)`,
        displayMode: true,
      },
      {
        label: 'สมรรถนะการเข้าเป้า (Settling & Overshoot)',
        tex: `\\text{Settling Time } (\\pm 2\\text{ cm}) = ${result.settlingTimeS !== null ? `${formatNumber(result.settlingTimeS, 2)}\\text{ s}` : '\\text{unsettled}'},\\quad \\text{OS} = ${osStr}\\%`,
        fallback: `Settling Time (±2 cm) = ${result.settlingTimeS !== null ? `${formatNumber(result.settlingTimeS, 2)} s` : 'unsettled'}, OS = ${osStr}%`,
        displayMode: true,
      },
    ],
    note: 'เคล็ดลับจูน PID: เริ่มจาก Ki=0, Kd=0 แล้วเพิ่ม Kp จนเริ่มแกว่ง จากนั้นเพิ่ม Kd เพื่อลด Overshoot และเติม Ki เล็กน้อยเพื่อลบ Error ช่วงท้าย',
  };
}
