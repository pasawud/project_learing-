// src/labs/gears/index.js
// Gears lab module definition exporting gearsLab for the central lab registry.
// Safe to import in headless JS environments (no top-level window/document access).

import { computeGearTrain, stepGearAngles } from './physics.js';
import { renderGearTrain } from './renderer.js';
import { GEARS_PRESETS, getGearsKnowledge, getGearsTelemetry } from './content.js';

export const gearsLab = {
  id: 'gears',
  category: 'engineering',
  title: 'ระบบเฟืองและอัตราทด (Gear Trains)',
  subtitle: 'สำรวจความสัมพันธ์ระหว่างจำนวนฟัน ความเร็วรอบ แรงบิด และทิศทางการหมุนของชุดเฟือง',
  summaryByDepth: {
    elementary: 'สังเกตว่าเฟืองเล็กกับเฟืองใหญ่หมุนเร็ว-ช้าต่างกันอย่างไร และเฟืองกลางช่วยกลับทิศได้อย่างไร',
    highschool: 'คำนวณอัตราทดเกียร์ i = N₂/N₁ ความเร็วรอบ ω₂ และแรงบิดขาออก τ₂ แบบเห็นตัวเลขทันที',
    university: 'วิเคราะห์สมดุลกำลังกล P = τω ประสิทธิภาพเชิงกล η และความเร็วเชิงเส้นบนวงพิตช์',
  },
  keyVariables: ['N₁ / N₂', 'RPM (ω)', 'Torque (τ)', 'Efficiency (η)'],

  defaultState: {
    mode: '2-gear',
    N1: 16,
    N2: 32,
    NIdler: 20,
    omega1: 60,
    torque1: 10,
    efficiency: 95,
  },

  defaultAnimState: {
    phi1: 0,
    phiIdler: 0,
    phi2: 0,
  },

  controlsSchema: [
    {
      key: 'mode',
      type: 'segmented',
      label: 'รูปแบบชุดเฟือง (Gear Train Mode)',
      options: [
        { value: '2-gear', label: '2 เฟือง (ขับตรง)' },
        { value: '3-gear-idler', label: '3 เฟือง (มีเฟืองกลาง)' },
      ],
    },
    {
      key: 'N1',
      type: 'range',
      label: 'ฟันเฟืองต้นกำลัง N₁ (Driver Teeth)',
      min: 8,
      max: 48,
      step: 1,
      unit: 'ฟัน',
      decimals: 0,
    },
    {
      key: 'NIdler',
      type: 'range',
      label: 'ฟันเฟืองกลาง N_idler (Idler Teeth)',
      min: 8,
      max: 40,
      step: 1,
      unit: 'ฟัน',
      decimals: 0,
      visible: (state) => state.mode === '3-gear-idler',
    },
    {
      key: 'N2',
      type: 'range',
      label: 'ฟันเฟืองตาม N₂ (Driven Teeth)',
      min: 8,
      max: 48,
      step: 1,
      unit: 'ฟัน',
      decimals: 0,
    },
    {
      key: 'omega1',
      type: 'range',
      label: 'ความเร็วรอบขาเข้า ω₁ (Input Speed)',
      min: -120,
      max: 120,
      step: 5,
      unit: 'RPM',
      decimals: 0,
    },
    {
      key: 'torque1',
      type: 'range',
      label: 'แรงบิดขาเข้า τ₁ (Input Torque)',
      min: 1,
      max: 50,
      step: 1,
      unit: 'N·m',
      decimals: 0,
    },
    {
      key: 'efficiency',
      type: 'range',
      label: 'ประสิทธิภาพเชิงกล η (Efficiency)',
      min: 50,
      max: 100,
      step: 1,
      unit: '%',
      decimals: 0,
      disabled: (_state, depth) => depth === 'elementary',
      lockedNote: 'ระดับประถมแสดงแนวคิดพื้นฐาน (เปลี่ยนเป็น มัธยม หรือ มหาลัย เพื่อปรับค่า η)',
    },
  ],

  compute(state) {
    return computeGearTrain(state);
  },

  stepAnimation(animState, result, dt) {
    return stepGearAngles(animState, result, dt);
  },

  render(canvas, state, result, animState) {
    renderGearTrain(canvas, state, result, animState);
  },

  getTelemetry(state, result, depth) {
    return getGearsTelemetry(state, result, depth);
  },

  getKnowledge(state, result, depth) {
    return getGearsKnowledge(state, result, depth);
  },

  presets: GEARS_PRESETS,

  getChallengeStatus(state, result, activeChallenge = null) {
    if (!activeChallenge || typeof activeChallenge.checkChallenge !== 'function') {
      return false;
    }
    return Boolean(activeChallenge.checkChallenge(state, result));
  },
};
