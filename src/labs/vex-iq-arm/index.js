// src/labs/vex-iq-arm/index.js
// VEX IQ Arm Lift & Rubber Band Counterbalance lab module.

import { computeVexArm, stepVexArm } from './physics.js';
import { renderVexArm } from './renderer.js';
import { VEX_ARM_PRESETS, getVexArmKnowledge, getVexArmTelemetry } from './content.js';

export const vexIqArmLab = {
  id: 'vex-iq-arm',
  category: 'vex-iq',
  title: 'แขนกลและยางรัดช่วยยก VEX IQ (Arm & Rubber Bands)',
  subtitle: 'ทดลองความยาวแขน (Pitch) อัตราทด และจำนวนยางรัดช่วยถ่วงน้ำหนักไม่ให้มอเตอร์ค้าง',
  summaryByDepth: {
    elementary: 'เข้าใจเหตุผลที่แขนยาวต้องใช้เฟืองทดและยางรัดช่วยยกชิ้นงานของ VEX IQ',
    highschool: 'คำนวณทอร์กจากแขนหน่วย Pitch (12.7 mm) น้ำหนักชิ้นงาน และแรงช่วยจากยางรัด',
    university: 'วิเคราะห์ทอร์กสุทธิตามมุมยก θ และการจูน Counterbalance ไม่ให้ Over-banded',
  },
  keyVariables: ['Pitch (12.7mm)', 'Gear Ratio', 'Rubber Bands', 'Stall %'],

  defaultState: {
    armMotors: 1,
    driverTeeth: 12,
    drivenTeeth: 36,
    armPitch: 14,
    payloadGrams: 200,
    rubberBands: 0,
    armAngleDeg: 0,
  },

  defaultAnimState: {
    pulsePhase: 0,
  },

  controlsSchema: [
    {
      key: 'armMotors',
      type: 'pills',
      label: 'จำนวนมอเตอร์แขน (Arm Motors)',
      options: [
        { value: 1, label: '1 มอเตอร์' },
        { value: 2, label: '2 มอเตอร์' },
      ],
    },
    {
      key: 'driverTeeth',
      type: 'pills',
      label: 'เฟืองขับ (Driver Gear)',
      options: [12, 24, 36].map((t) => ({ value: t, label: `${t}T` })),
    },
    {
      key: 'drivenTeeth',
      type: 'pills',
      label: 'เฟืองแขน (Driven Gear)',
      options: [36, 48, 60].map((t) => ({ value: t, label: `${t}T` })),
    },
    {
      key: 'armPitch',
      type: 'range',
      label: 'ความยาวแขน (Arm Length)',
      min: 8,
      max: 20,
      step: 1,
      unit: 'Pitch',
      decimals: 0,
    },
    {
      key: 'payloadGrams',
      type: 'range',
      label: 'น้ำหนักชิ้นงาน (Payload)',
      min: 50,
      max: 500,
      step: 25,
      unit: 'g',
      decimals: 0,
    },
    {
      key: 'rubberBands',
      type: 'range',
      label: 'จำนวนยางรัดช่วยยก (Rubber Bands)',
      min: 0,
      max: 6,
      step: 1,
      unit: 'เส้น',
      decimals: 0,
    },
    {
      key: 'armAngleDeg',
      type: 'range',
      label: 'มุมยกแขน (Arm Angle θ)',
      min: -20,
      max: 90,
      step: 5,
      unit: '°',
      decimals: 0,
    },
  ],

  compute(state) {
    return computeVexArm(state);
  },

  stepAnimation(animState, result, dt) {
    return stepVexArm(animState, result, dt);
  },

  render(canvas, state, result, animState) {
    renderVexArm(canvas, state, result, animState);
  },

  getTelemetry(state, result, depth) {
    return getVexArmTelemetry(state, result, depth);
  },

  getKnowledge(state, result, depth) {
    return getVexArmKnowledge(state, result, depth);
  },

  presets: VEX_ARM_PRESETS,

  getChallengeStatus(state, result, activeChallenge = null) {
    if (!activeChallenge || typeof activeChallenge.checkChallenge !== 'function') {
      return false;
    }
    return Boolean(activeChallenge.checkChallenge(state, result));
  },
};
