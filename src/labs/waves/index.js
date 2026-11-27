// src/labs/waves/index.js
// Waves & Pendulum lab module definition exporting wavesLab for the central lab registry.
// Safe to import in headless JS environments (no top-level window/document access).

import {
  GRAVITY_PRESETS,
  computePendulumMetrics,
  computeWaveMetrics,
  stepPendulumRK4,
} from './physics.js';
import { renderWavesLab } from './renderer.js';
import { WAVES_PRESETS, getWavesKnowledge, getWavesTelemetry } from './content.js';

const DEG_TO_RAD = Math.PI / 180;
const MAX_TRACE_POINTS = 480;
const DEFAULT_THETA0_DEG = 25;
const DEFAULT_THETA0_RAD = DEFAULT_THETA0_DEG * DEG_TO_RAD;

function createFreshPendulumAnimState(theta0Deg = DEFAULT_THETA0_DEG) {
  const cleanDeg = Number.isFinite(Number(theta0Deg)) ? Number(theta0Deg) : DEFAULT_THETA0_DEG;
  const theta0Rad = cleanDeg * DEG_TO_RAD;
  return {
    mode: 'pendulum',
    theta0Deg: cleanDeg,
    theta: theta0Rad,
    omega: 0,
    totalEnergyNorm: 1 - Math.cos(theta0Rad),
    t: 0,
    history: [{ t: 0, theta: theta0Rad }],
    waveTime: 0,
  };
}

export const wavesLab = {
  id: 'waves',
  category: 'science',
  title: 'คลื่นและการสั่นพ้อง (Waves & Pendulum)',
  subtitle: 'สำรวจการแกว่งของลูกตุ้มนาฬิกาแบบหน่วง กราฟ θ(t) และคลื่นตามขวาง λ = v / f',
  summaryByDepth: {
    elementary: 'สังเกตว่าเชือกยาว-สั้นและแรงโน้มถ่วงทำให้ลูกตุ้มแกว่งช้าเร็วต่างกันอย่างไร และคลื่นพาพลังงานไปโดยอนุภาคแค่สั่นขึ้น-ลง',
    highschool: 'คำนวณคาบลูกตุ้ม T = 2π√(L/g) ความถี่ f = 1/T และสมการคลื่นตามขวาง v = fλ พร้อมกราฟเวลาจริง',
    university: 'วิเคราะห์สมการลูกตุ้มไม่เชิงเส้น θ̈ + bθ̇ + (g/L)sinθ = 0 ด้วย RK4 และสมการคลื่น 1 มิติ y(x,t) = A sin(kx − ωt)',
  },
  keyVariables: ['Length (L)', 'Gravity (g)', 'Damping (b)', 'Wavelength (λ = v/f)'],

  defaultState: {
    mode: 'pendulum',
    L: 1.5,
    g: GRAVITY_PRESETS.earth,
    theta0Deg: DEFAULT_THETA0_DEG,
    damping: 0.02,
    frequency: 1.0,
    amplitude: 40,
    speed: 120,
  },

  defaultAnimState: {
    mode: 'pendulum',
    theta0Deg: DEFAULT_THETA0_DEG,
    theta: DEFAULT_THETA0_RAD,
    omega: 0,
    totalEnergyNorm: 1 - Math.cos(DEFAULT_THETA0_RAD),
    t: 0,
    history: [{ t: 0, theta: DEFAULT_THETA0_RAD }],
    waveTime: 0,
  },

  controlsSchema: [
    {
      key: 'mode',
      type: 'segmented',
      label: 'โหมดการทดลอง (Simulation Mode)',
      options: [
        { value: 'pendulum', label: 'ลูกตุ้มนาฬิกา (Pendulum)' },
        { value: 'wave', label: 'คลื่นตามขวาง (Wave)' },
      ],
    },
    {
      key: 'L',
      type: 'range',
      label: 'ความยาวเชือก L (String Length)',
      min: 0.5,
      max: 4.0,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      visible: (state) => state.mode !== 'wave',
    },
    {
      key: 'g',
      type: 'range',
      label: 'ความเร่งโน้มถ่วง g (Gravity)',
      min: 1.5,
      max: 20.0,
      step: 0.01,
      unit: 'm/s²',
      decimals: 2,
      help: 'โลก = 9.81, ดวงจันทร์ = 1.62, ดาวอังคาร = 3.71 m/s²',
      visible: (state) => state.mode !== 'wave',
    },
    {
      key: 'theta0Deg',
      type: 'range',
      label: 'มุมปล่อยเริ่มต้น θ₀ (Initial Angle)',
      min: 5,
      max: 60,
      step: 5,
      unit: '°',
      decimals: 0,
      visible: (state) => state.mode !== 'wave',
    },
    {
      key: 'damping',
      type: 'range',
      label: 'ความหน่วง b (Damping)',
      min: 0,
      max: 0.5,
      step: 0.05,
      unit: 's⁻¹',
      decimals: 2,
      visible: (state) => state.mode !== 'wave',
    },
    {
      key: 'frequency',
      type: 'range',
      label: 'ความถี่คลื่น f (Frequency)',
      min: 0.2,
      max: 3.0,
      step: 0.1,
      unit: 'Hz',
      decimals: 1,
      visible: (state) => state.mode === 'wave',
    },
    {
      key: 'amplitude',
      type: 'range',
      label: 'แอมพลิจูด A (Amplitude)',
      min: 10,
      max: 80,
      step: 5,
      unit: 'cm',
      decimals: 0,
      visible: (state) => state.mode === 'wave',
    },
    {
      key: 'speed',
      type: 'range',
      label: 'ความเร็วคลื่น v (Wave Speed)',
      min: 40,
      max: 240,
      step: 10,
      unit: 'cm/s',
      decimals: 0,
      visible: (state) => state.mode === 'wave',
    },
  ],

  compute(state = {}) {
    if (state?.mode === 'wave') {
      return {
        mode: 'wave',
        ...computeWaveMetrics(state),
      };
    }
    return {
      mode: 'pendulum',
      ...computePendulumMetrics(state),
    };
  },

  stepAnimation(animState = {}, result = {}, dt = 0) {
    const safeDt = Number.isFinite(Number(dt)) ? Math.max(0, Math.min(0.1, Number(dt))) : 0;

    if (result?.mode === 'wave') {
      const prevWaveTime = Number.isFinite(Number(animState.waveTime)) ? Number(animState.waveTime) : 0;
      const period = Number.isFinite(Number(result.period)) && result.period > 0 ? result.period : 1;
      const nextWaveTime = (prevWaveTime + safeDt) % (period * 100);
      return {
        ...animState,
        mode: 'wave',
        waveTime: nextWaveTime,
      };
    }

    const targetTheta0Deg = Number.isFinite(Number(result?.theta0Deg))
      ? Number(result.theta0Deg)
      : DEFAULT_THETA0_DEG;

    // Reset pendulum angle, angular velocity, and trace history cleanly when switching back
    // from wave mode or when the user changes initial release angle theta0Deg.
    const needsReset = animState.mode !== 'pendulum' || animState.theta0Deg !== targetTheta0Deg;
    const baseState = needsReset
      ? createFreshPendulumAnimState(targetTheta0Deg)
      : {
          mode: 'pendulum',
          theta0Deg: targetTheta0Deg,
          theta: Number.isFinite(Number(animState.theta)) ? Number(animState.theta) : targetTheta0Deg * DEG_TO_RAD,
          omega: Number.isFinite(Number(animState.omega)) ? Number(animState.omega) : 0,
          totalEnergyNorm: Number.isFinite(Number(animState.totalEnergyNorm))
            ? Number(animState.totalEnergyNorm)
            : 1 - Math.cos(targetTheta0Deg * DEG_TO_RAD),
          t: Number.isFinite(Number(animState.t)) ? Number(animState.t) : 0,
          history: Array.isArray(animState.history) && animState.history.length > 0
            ? animState.history
            : [{ t: 0, theta: targetTheta0Deg * DEG_TO_RAD }],
          waveTime: 0,
        };

    if (safeDt === 0) {
      return baseState;
    }

    const stepped = stepPendulumRK4(baseState, result, safeDt);
    const nextT = baseState.t + safeDt;
    const nextHistory = [...baseState.history, { t: nextT, theta: stepped.theta }];
    if (nextHistory.length > MAX_TRACE_POINTS) {
      nextHistory.splice(0, nextHistory.length - MAX_TRACE_POINTS);
    }

    return {
      mode: 'pendulum',
      theta0Deg: targetTheta0Deg,
      theta: stepped.theta,
      omega: stepped.omega,
      totalEnergyNorm: stepped.totalEnergyNorm,
      t: nextT,
      history: nextHistory,
      waveTime: 0,
    };
  },

  render(canvas, state, result, animState = {}) {
    if (result?.mode !== 'wave' && (animState.mode !== 'pendulum' || animState.theta0Deg !== result?.theta0Deg)) {
      const freshAnim = createFreshPendulumAnimState(result?.theta0Deg ?? state?.theta0Deg);
      renderWavesLab(canvas, state, result, freshAnim);
      return;
    }
    renderWavesLab(canvas, state, result, animState);
  },

  getTelemetry(state, result, depth) {
    return getWavesTelemetry(state, result, depth);
  },

  getKnowledge(state, result, depth) {
    return getWavesKnowledge(state, result, depth);
  },

  presets: WAVES_PRESETS,

  getChallengeStatus(state, result, activeChallenge = null) {
    if (!activeChallenge || typeof activeChallenge.checkChallenge !== 'function') {
      return false;
    }
    return Boolean(activeChallenge.checkChallenge(state, result));
  },
};

export { GRAVITY_PRESETS };
