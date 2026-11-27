// src/labs/torque/index.js
// Torque & Levers lab module definition exporting torqueLab for the central lab registry.
// Safe to import in headless JS environments (no top-level window/document access).

import { computeBalanceBeam, computeWrenchTorque, stepBeamMotion } from './physics.js';
import { renderTorqueLab } from './renderer.js';
import { TORQUE_PRESETS, getTorqueKnowledge, getTorqueTelemetry } from './content.js';

export const torqueLab = {
  id: 'torque',
  category: 'engineering',
  title: 'แรงบิดและสมดุลคาน (Torque & Levers)',
  subtitle: 'สำรวจความสัมพันธ์ระหว่างระยะแขนโมเมนต์ มุมที่ออกแรง แขนตั้งฉาก r⊥ และสมดุลของคาน',
  summaryByDepth: {
    elementary: 'สังเกตว่าจับด้ามประแจไกลจุดหมุนและดึงตั้งฉากช่วยขันนอตง่ายขึ้นอย่างไร และจัดสมดุลคานกระดกอย่างไร',
    highschool: 'คำนวณแรงบิด τ = rF sinθ แขนโมเมนต์ตั้งฉาก r⊥ และเงื่อนไขสมดุลต่อการหมุน Στ = 0',
    university: 'วิเคราะห์ผลคูณเชิงเวกเตอร์ τ = r × F แนวเส้นแรง (Line of Action) และพลศาสตร์การหมุนแบบหน่วง',
  },
  keyVariables: ['Lever Arm (r)', 'Force (F)', 'Angle (θ)', 'Equilibrium (Στ = 0)'],

  defaultState: {
    mode: 'wrench',
    r: 1.5,
    F: 40,
    thetaDeg: 90,
    r1: 1.0,
    F1: 60,
    r2: 2.0,
    F2: 20,
  },

  defaultAnimState: {
    angleRad: 0,
    angularVel: 0,
  },

  controlsSchema: [
    {
      key: 'mode',
      type: 'segmented',
      label: 'โหมดการทดลอง (Simulation Mode)',
      options: [
        { value: 'wrench', label: 'ประแจขันนอต (Wrench)' },
        { value: 'balance', label: 'คานสมดุล (Balance Beam)' },
      ],
    },
    {
      key: 'r',
      type: 'range',
      label: 'ความยาวแขนประแจ r (Lever Arm)',
      min: 0.2,
      max: 3.0,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      visible: (state) => state.mode !== 'balance',
    },
    {
      key: 'F',
      type: 'range',
      label: 'ขนาดแรงที่ออก F (Applied Force)',
      min: 5,
      max: 100,
      step: 5,
      unit: 'N',
      decimals: 0,
      visible: (state) => state.mode !== 'balance',
    },
    {
      key: 'thetaDeg',
      type: 'range',
      label: 'มุมที่ออกแรง θ (Force Angle)',
      min: 15,
      max: 165,
      step: 5,
      unit: '°',
      decimals: 0,
      visible: (state) => state.mode !== 'balance',
    },
    {
      key: 'r1',
      type: 'range',
      label: 'ระยะฝั่งซ้าย r₁ (Left Distance)',
      min: 0.2,
      max: 3.0,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      visible: (state) => state.mode === 'balance',
    },
    {
      key: 'F1',
      type: 'range',
      label: 'แรงฝั่งซ้าย F₁ (Left Force)',
      min: 5,
      max: 100,
      step: 5,
      unit: 'N',
      decimals: 0,
      visible: (state) => state.mode === 'balance',
    },
    {
      key: 'r2',
      type: 'range',
      label: 'ระยะฝั่งขวา r₂ (Right Distance)',
      min: 0.2,
      max: 3.0,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      visible: (state) => state.mode === 'balance',
    },
    {
      key: 'F2',
      type: 'range',
      label: 'แรงฝั่งขวา F₂ (Right Force)',
      min: 5,
      max: 100,
      step: 5,
      unit: 'N',
      decimals: 0,
      visible: (state) => state.mode === 'balance',
    },
  ],

  compute(state = {}) {
    if (state?.mode === 'balance') {
      return {
        mode: 'balance',
        ...computeBalanceBeam(state),
      };
    }
    return {
      mode: 'wrench',
      ...computeWrenchTorque(state),
    };
  },

  stepAnimation(animState, result, dt) {
    if (result?.mode === 'balance') {
      return stepBeamMotion(animState, result.netTorque, dt);
    }
    return { angleRad: 0, angularVel: 0 };
  },

  render(canvas, state, result, animState) {
    renderTorqueLab(canvas, state, result, animState);
  },

  getTelemetry(state, result, depth) {
    return getTorqueTelemetry(state, result, depth);
  },

  getKnowledge(state, result, depth) {
    return getTorqueKnowledge(state, result, depth);
  },

  presets: TORQUE_PRESETS,

  getChallengeStatus(state, result, activeChallenge = null) {
    if (!activeChallenge || typeof activeChallenge.checkChallenge !== 'function') {
      return false;
    }
    return Boolean(activeChallenge.checkChallenge(state, result));
  },
};
