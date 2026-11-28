// src/labs/vex-iq-pid/index.js
// VEX IQ Autonomous Gyro & PID Control lab module.

import { simulateVexPid, stepVexPidAnimation } from './physics.js';
import { renderVexPid } from './renderer.js';
import { VEX_PID_PRESETS, getVexPidKnowledge, getVexPidTelemetry } from './content.js';

export const vexIqPidLab = {
  id: 'vex-iq-pid',
  category: 'vex-iq',
  title: 'ระบบควบคุมอัตโนมัติ VEX IQ (Gyro & PID)',
  subtitle: 'เปรียบเทียบเดินตามเวลา (Time-based) กับ P และ Discrete PID บนลูป 20 ms ภายใต้แรงเสียดทานสนามจริง',
  summaryByDepth: {
    elementary: 'เข้าใจว่าทำไมหุ่นต้องใช้เซนเซอร์ชะลอความเร็วก่อนถึงเส้นชัยแทนการนับเวลาเดิน',
    highschool: 'ทดลองจูน Kp, Ki, Kd และดูกราฟระยะทาง Overshoot และความแม่นยำในการหยุด',
    university: 'วิเคราะห์ Discrete-Time PID บนลูป 20 ms, Conditional Anti-Windup และ Coulomb Stiction',
  },
  keyVariables: ['Time / P / PID', 'Kp / Ki / Kd', '20 ms Loop', 'Overshoot %'],

  defaultState: {
    controlMode: 'pid',
    targetCm: 100,
    kp: 1.8,
    ki: 0.6,
    kd: 0.3,
    frictionLevel: 'normal',
  },

  defaultAnimState: {
    playTime: 0,
  },

  controlsSchema: [
    {
      key: 'controlMode',
      type: 'segmented',
      label: 'รูปแบบการควบคุม (Control Mode)',
      options: [
        { value: 'time', label: 'ตั้งเวลา (Time)' },
        { value: 'p', label: 'P-Control' },
        { value: 'pid', label: 'PID Control' },
      ],
    },
    {
      key: 'targetCm',
      type: 'range',
      label: 'ระยะเป้าหมาย (Target Distance)',
      min: 40,
      max: 150,
      step: 10,
      unit: 'cm',
      decimals: 0,
    },
    {
      key: 'kp',
      type: 'range',
      label: 'Proportional Gain (Kp)',
      min: 0.2,
      max: 4.0,
      step: 0.1,
      decimals: 1,
      visible: (state) => state.controlMode !== 'time',
    },
    {
      key: 'ki',
      type: 'range',
      label: 'Integral Gain (Ki)',
      min: 0.0,
      max: 1.0,
      step: 0.05,
      decimals: 2,
      visible: (state) => state.controlMode === 'pid',
    },
    {
      key: 'kd',
      type: 'range',
      label: 'Derivative Gain (Kd)',
      min: 0.0,
      max: 1.5,
      step: 0.05,
      decimals: 2,
      visible: (state) => state.controlMode === 'pid',
    },
    {
      key: 'frictionLevel',
      type: 'pills',
      label: 'สภาพแรงเสียดทานพื้น (Floor Friction)',
      options: [
        { value: 'low', label: 'พื้นลื่น (Low)' },
        { value: 'normal', label: 'มาตรฐาน (Normal)' },
        { value: 'high', label: 'พรมหนืด (High)' },
      ],
    },
  ],

  compute(state) {
    return simulateVexPid(state);
  },

  stepAnimation(animState, result, dt) {
    return stepVexPidAnimation(animState, result, dt);
  },

  render(canvas, state, result, animState) {
    renderVexPid(canvas, state, result, animState);
  },

  getTelemetry(state, result, depth) {
    return getVexPidTelemetry(state, result, depth);
  },

  getKnowledge(state, result, depth) {
    return getVexPidKnowledge(state, result, depth);
  },

  presets: VEX_PID_PRESETS,

  getChallengeStatus(state, result, activeChallenge = null) {
    if (!activeChallenge || typeof activeChallenge.checkChallenge !== 'function') {
      return false;
    }
    return Boolean(activeChallenge.checkChallenge(state, result));
  },
};
