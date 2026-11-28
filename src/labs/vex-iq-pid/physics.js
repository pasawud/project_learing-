// src/labs/vex-iq-pid/physics.js
// Pure deterministic discrete-time 20ms VEX IQ PID control simulation.
// Zero references to window, document, or Canvas.

import { VEX_IQ_LOOP_DT } from '../vex-iq-specs.js';

export const FRICTION_PROFILES = Object.freeze({
  low: Object.freeze({ id: 'low', label: 'พื้นลื่น (Low Friction)', drag: 1.8, coulomb: 1.5 }),
  normal: Object.freeze({ id: 'normal', label: 'มาตรฐานสนาม IQ (Normal)', drag: 3.2, coulomb: 4.0 }),
  high: Object.freeze({ id: 'high', label: 'พรมหนืด (High Friction)', drag: 4.8, coulomb: 8.0 }),
});

const K_DRIVE = 2.8;
const TOTAL_STEPS = 250; // 5.0 s at dt = 0.02 s
const PLAY_CYCLE_S = 5.6; // 5.0 s drive + 0.6 s final pause

function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function normalizeZero(value) {
  return Object.is(value, -0) || Math.abs(value) < 1e-12 ? 0 : value;
}

export function simulateVexPid(state = {}) {
  const safe = state && typeof state === 'object' ? state : {};
  const controlMode = ['time', 'p', 'pid'].includes(safe.controlMode) ? safe.controlMode : 'pid';
  const targetCm = clamp(safe.targetCm ?? 100, 40, 150);
  const kp = clamp(safe.kp ?? 1.8, 0.2, 4.0);
  const ki = clamp(safe.ki ?? 0.6, 0.0, 1.0);
  const kd = clamp(safe.kd ?? 0.3, 0.0, 1.5);
  const frictionProfile = FRICTION_PROFILES[safe.frictionLevel] ?? FRICTION_PROFILES.normal;

  const dt = VEX_IQ_LOOP_DT;
  const tOpen = Math.max(0.1, targetCm / 85);

  let x = 0;
  let v = 0;
  let integral = 0;
  let prevErr = targetCm;
  let maxXCm = 0;
  const trace = [];

  for (let k = 0; k <= TOTAL_STEPS; k += 1) {
    const t = Number((k * dt).toFixed(4));
    const error = targetCm - x;
    let u = 0;

    if (controlMode === 'time') {
      u = t < tOpen ? 100 : 0;
    } else if (controlMode === 'p') {
      u = clamp(kp * error, -100, 100);
    } else {
      if (Math.abs(error) < 15) {
        integral = clamp(integral + error * dt, -30, 30);
      } else {
        integral *= 0.9;
      }
      const deriv = k === 0 ? 0 : (error - prevErr) / dt;
      u = clamp(kp * error + ki * integral + kd * deriv, -100, 100);
    }

    prevErr = error;
    if (x > maxXCm) maxXCm = x;
    trace.push({ t, x: normalizeZero(x), u: normalizeZero(u), error: normalizeZero(error) });

    if (k === TOTAL_STEPS) break;

    const driveAccel = K_DRIVE * u;
    if (Math.abs(v) < 0.4 && Math.abs(driveAccel) <= frictionProfile.coulomb) {
      v = 0;
    } else {
      const signV = v !== 0 ? Math.sign(v) : Math.sign(driveAccel);
      const a = driveAccel - frictionProfile.drag * v - frictionProfile.coulomb * signV;
      v += a * dt;
      x += v * dt;
    }
  }

  const finalXCm = trace[trace.length - 1].x;
  const finalErrorCm = normalizeZero(targetCm - finalXCm);
  const overshootPct = normalizeZero(Math.max(0, ((maxXCm - targetCm) / targetCm) * 100));

  let settlingTimeS = null;
  if (Math.abs(finalErrorCm) <= 2.0) {
    settlingTimeS = trace[trace.length - 1].t;
    for (let i = trace.length - 1; i >= 0; i -= 1) {
      if (Math.abs(targetCm - trace[i].x) <= 2.0) {
        settlingTimeS = trace[i].t;
      } else {
        break;
      }
    }
  }

  return {
    controlMode,
    targetCm,
    kp,
    ki,
    kd,
    frictionLevel: frictionProfile.id,
    frictionLabel: frictionProfile.label,
    tOpen: normalizeZero(tOpen),
    trace,
    finalXCm: normalizeZero(finalXCm),
    finalErrorCm,
    maxXCm: normalizeZero(maxXCm),
    overshootPct,
    settlingTimeS,
    settled: settlingTimeS !== null,
  };
}

export function stepVexPidAnimation(animState = {}, _result = {}, dt = 0) {
  const safeAnim = animState && typeof animState === 'object' ? animState : {};
  const clampedDt = Math.min(0.05, Math.max(0, Number(dt) || 0));
  return {
    playTime: ((Number(safeAnim.playTime) || 0) + clampedDt) % PLAY_CYCLE_S,
  };
}
