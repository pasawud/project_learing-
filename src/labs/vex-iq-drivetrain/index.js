// src/labs/vex-iq-drivetrain/index.js
// VEX IQ Drivetrain & Gear Ratio lab definition.

import { computeVexDrivetrain, stepVexDrivetrain } from './physics.js';
import { renderVexDrivetrain } from './renderer.js';
import {
  VEX_DRIVETRAIN_PRESETS,
  getVexDrivetrainKnowledge,
  getVexDrivetrainTelemetry,
} from './content.js';

export const vexIqDrivetrainLab = {
  id: 'vex-iq-drivetrain',
  category: 'vex-iq',
  title: 'ชุดขับเคลื่อนและอัตราทด VEX IQ (Drivetrain)',
  subtitle: 'เลือกจำนวนมอเตอร์ เฟือง 12T–60T และล้อ 200mm/250mm เพื่อสมดุลความเร็วกับแรงไต่ทางลาด',
  summaryByDepth: {
    elementary: 'พื้นฐาน VEX IQ: จับคู่เฟืองเล็ก-ใหญ่และล้อ 200mm/250mm เพื่อดูความเร็วและแรงผลัก',
    highschool: 'คำนวณความเร็วเชิงเส้น แรงผลักเพลาล้อ และภาระมอเตอร์เมื่อขึ้นทางลาด',
    university: 'วิเคราะห์สัดส่วน Stall Load และแรงต้านการกลิ้งเพื่อออกแบบชุดขับไม่ให้มอเตอร์ร้อน/ค้าง',
  },
  keyVariables: ['2M / 4M', '12T–60T', '200 / 250mm', 'Motor Load %'],

  defaultState: {
    driveMotors: 2,
    driverTeeth: 12,
    drivenTeeth: 36,
    wheelType: '200mm',
    robotMassKg: 1.5,
    rampDeg: 0,
  },

  defaultAnimState: {
    driverAngle: 0,
    wheelAngle: 0,
    scrollOffset: 0,
  },

  controlsSchema: [
    {
      key: 'driveMotors',
      type: 'pills',
      label: 'จำนวนมอเตอร์ขับ (Drive Motors)',
      options: [
        { value: 2, label: '2 มอเตอร์' },
        { value: 4, label: '4 มอเตอร์' },
      ],
    },
    {
      key: 'driverTeeth',
      type: 'pills',
      label: 'เฟืองต้นกำลัง (Driver Gear)',
      options: [12, 24, 36, 48, 60].map((t) => ({ value: t, label: `${t}T` })),
    },
    {
      key: 'drivenTeeth',
      type: 'pills',
      label: 'เฟืองขับล้อ (Driven Gear)',
      options: [12, 24, 36, 48, 60].map((t) => ({ value: t, label: `${t}T` })),
    },
    {
      key: 'wheelType',
      type: 'segmented',
      label: 'ขนาดล้อ VEX IQ (Wheel Size)',
      options: [
        { value: '200mm', label: '200mm Travel' },
        { value: '250mm', label: '250mm Travel' },
      ],
    },
    {
      key: 'robotMassKg',
      type: 'range',
      label: 'มวลหุ่นยนต์ (Robot Mass)',
      min: 0.8,
      max: 3.5,
      step: 0.1,
      unit: 'kg',
      decimals: 1,
    },
    {
      key: 'rampDeg',
      type: 'range',
      label: 'ความชันทางลาด (Ramp Angle)',
      min: 0,
      max: 25,
      step: 1,
      unit: '°',
      decimals: 0,
    },
  ],

  compute(state) {
    return computeVexDrivetrain(state);
  },

  stepAnimation(animState, result, dt) {
    return stepVexDrivetrain(animState, result, dt);
  },

  render(canvas, state, result, animState) {
    renderVexDrivetrain(canvas, state, result, animState);
  },

  getTelemetry(state, result, depth) {
    return getVexDrivetrainTelemetry(state, result, depth);
  },

  getKnowledge(state, result, depth) {
    return getVexDrivetrainKnowledge(state, result, depth);
  },

  presets: VEX_DRIVETRAIN_PRESETS,

  getChallengeStatus(state, result, activeChallenge = null) {
    if (!activeChallenge || typeof activeChallenge.checkChallenge !== 'function') {
      return false;
    }
    return Boolean(activeChallenge.checkChallenge(state, result));
  },
};
