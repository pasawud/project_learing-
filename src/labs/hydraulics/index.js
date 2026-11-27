// src/labs/hydraulics/index.js
// Hydraulics & Pascal's Law lab module definition exporting hydraulicsLab for the registry.
// Safe to import in headless JS environments (no top-level window/document access).

import { FLUIDS, computeHydraulics, stepHydraulicsAnimation } from './physics.js';
import { renderHydraulicsLab } from './renderer.js';
import { HYDRAULICS_PRESETS, getHydraulicsKnowledge, getHydraulicsTelemetry } from './content.js';

export const hydraulicsLab = {
  id: 'hydraulics',
  category: 'engineering',
  title: 'ความดันของไหลและไฮดรอลิก (Hydraulics & Pascal’s Law)',
  subtitle: 'สำรวจการขยายแรงด้วยกฎของปาสคาล การแลกเปลี่ยนระยะชัก ความดันในของไหล และสมดุลงานกล',
  summaryByDepth: {
    elementary: 'สังเกตว่าท่อเล็กกดเบาๆ ยกของหนักฝั่งท่อใหญ่ได้อย่างไร และทำไมฝั่งใหญ่จึงขยับขึ้นนิดเดียว',
    highschool: 'คำนวณความดัน P = F₁/A₁ แรงยก F₂ = F₁(d₂/d₁)² และระยะยก Δx₂ จากการอนุรักษ์ปริมาตร',
    university: 'วิเคราะห์สมดุลงานกล W₁ = W₂ สมมติฐานของไหลอัดตัวไม่ได้ และเปรียบเทียบความดันสถิต ΔP_h = ρgΔh',
  },
  keyVariables: ['Force (F₁)', 'Diameters (d₁ / d₂)', 'Stroke (Δx₁)', 'Fluid (ρ)'],

  defaultState: {
    F1: 50,
    d1: 4,
    d2: 16,
    dx1: 5,
    fluid: 'oil',
  },

  defaultAnimState: {
    phase: Math.PI,
    strokeFactor: 1,
  },

  controlsSchema: [
    {
      key: 'F1',
      type: 'range',
      label: 'แรงกดฝั่งเล็ก F₁ (Input Force)',
      min: 10,
      max: 200,
      step: 5,
      unit: 'N',
      decimals: 0,
    },
    {
      key: 'd1',
      type: 'range',
      label: 'เส้นผ่านศูนย์กลางท่อเล็ก d₁ (Small Piston)',
      min: 2,
      max: 10,
      step: 0.5,
      unit: 'cm',
      decimals: 1,
    },
    {
      key: 'd2',
      type: 'range',
      label: 'เส้นผ่านศูนย์กลางท่อใหญ่ d₂ (Large Piston)',
      min: 6,
      max: 30,
      step: 1,
      unit: 'cm',
      decimals: 0,
    },
    {
      key: 'dx1',
      type: 'range',
      label: 'ระยะกดฝั่งเล็ก Δx₁ (Input Stroke)',
      min: 1,
      max: 10,
      step: 0.5,
      unit: 'cm',
      decimals: 1,
    },
    {
      key: 'fluid',
      type: 'pills',
      label: 'ชนิดของไหล (Working Fluid)',
      options: [
        { value: 'oil', label: 'น้ำมัน (850 kg/m³)' },
        { value: 'water', label: 'น้ำ (1000 kg/m³)' },
        { value: 'glycerin', label: 'กลีเซอรีน (1260 kg/m³)' },
      ],
      help: 'เปลี่ยนสีของไหลทันที และใช้คำนวณ ΔP_h = ρgΔh ในระดับมหาลัย',
    },
  ],

  compute(state) {
    return computeHydraulics(state);
  },

  stepAnimation(animState, result, dt) {
    return stepHydraulicsAnimation(animState, result, dt);
  },

  render(canvas, state, result, animState) {
    renderHydraulicsLab(canvas, state, result, animState);
  },

  getTelemetry(state, result, depth) {
    return getHydraulicsTelemetry(state, result, depth);
  },

  getKnowledge(state, result, depth) {
    return getHydraulicsKnowledge(state, result, depth);
  },

  presets: HYDRAULICS_PRESETS,

  getChallengeStatus(state, result, activeChallenge = null) {
    if (!activeChallenge || typeof activeChallenge.checkChallenge !== 'function') {
      return false;
    }
    return Boolean(activeChallenge.checkChallenge(state, result));
  },
};

export { FLUIDS };
