// src/labs/gears/physics.js
// Pure deterministic gear train physics (2-gear and 3-gear-idler).
// Zero references to window, document, or Canvas for headless jsc -m testing.

const TAU = Math.PI * 2;
const RPM_TO_RAD_PER_SEC = Math.PI / 30;

function clamp(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function clampInt(value, min, max, fallback) {
  return Math.round(clamp(value, min, max, fallback));
}

function normalizeZero(value) {
  return value === 0 ? 0 : value;
}

function wrapSignedAngle(angle) {
  if (!Number.isFinite(angle)) return 0;
  const wrapped = angle % TAU;
  return normalizeZero(wrapped);
}

/**
 * Computes steady-state kinematics, torque, power, and direction for a spur gear train.
 *
 * @param {object} params
 * @param {'2-gear'|'3-gear-idler'} [params.mode='2-gear']
 * @param {number} [params.N1=16] Driver tooth count (clamped 8..48)
 * @param {number} [params.N2=32] Driven tooth count (clamped 8..48)
 * @param {number} [params.NIdler=20] Idler tooth count (clamped 8..40)
 * @param {number} [params.omega1=60] Input angular speed in RPM
 * @param {number} [params.torque1=10] Input torque in N*m
 * @param {number} [params.efficiency=95] Mechanical efficiency in percent (clamped 50..100)
 */
export function computeGearTrain({
  mode = '2-gear',
  N1 = 16,
  N2 = 32,
  NIdler = 20,
  omega1 = 60,
  torque1 = 10,
  efficiency = 95,
} = {}) {
  const cleanMode = mode === '3-gear-idler' ? '3-gear-idler' : '2-gear';
  const n1 = clampInt(N1, 8, 48, 16);
  const n2 = clampInt(N2, 8, 48, 32);
  const nIdler = clampInt(NIdler, 8, 40, 20);
  const w1 = normalizeZero(Number.isFinite(Number(omega1)) ? Number(omega1) : 0);
  const t1 = normalizeZero(Number.isFinite(Number(torque1)) ? Number(torque1) : 10);
  const eff = clamp(efficiency, 50, 100, 95);

  const ratio = n2 / n1;
  const isIdler = cleanMode === '3-gear-idler';

  const omegaIdler = isIdler ? normalizeZero(-(w1 * n1) / nIdler) : 0;
  const omega2 = isIdler ? normalizeZero(w1 / ratio) : normalizeZero(-w1 / ratio);

  // Output torque magnitude reflects mechanical advantage and efficiency loss.
  const torque2 = normalizeZero(Math.abs(t1) * ratio * (eff / 100));

  const powerIn = normalizeZero(Math.abs(t1 * w1 * RPM_TO_RAD_PER_SEC));
  const powerOut = normalizeZero(powerIn * (eff / 100));

  // Ideal non-slipping spur mesh keeps tangential pitch-circle speed equal (|omega1*N1| == |omega2*N2|).
  const pitchVelocityRatio = w1 === 0 ? 1 : Math.abs((omega2 * n2) / (w1 * n1));

  let directionLabel = 'หยุดนิ่ง (Stationary)';
  if (w1 !== 0) {
    directionLabel = isIdler
      ? 'ทิศทางเดียวกัน (Same Direction)'
      : 'ทิศทางตรงข้าม (Reversed)';
  }

  return {
    mode: cleanMode,
    N1: n1,
    N2: n2,
    NIdler: nIdler,
    ratio,
    omega1: w1,
    omegaIdler,
    omega2,
    torque1: t1,
    torque2,
    powerIn,
    powerOut,
    efficiency: eff,
    pitchVelocityRatio,
    directionLabel,
  };
}

/**
 * Advances gear rotational phases (radians) over timestep dt (seconds).
 *
 * @param {{ phi1?: number, phiIdler?: number, phi2?: number }} angles
 * @param {{ omega1: number, omegaIdler?: number, omega2: number }} result
 * @param {number} dt
 * @returns {{ phi1: number, phiIdler: number, phi2: number }}
 */
export function stepGearAngles(angles = {}, result = {}, dt = 0) {
  const safeDt = Number.isFinite(Number(dt)) ? Math.max(0, Number(dt)) : 0;
  const p1 = Number.isFinite(Number(angles.phi1)) ? Number(angles.phi1) : 0;
  const pIdler = Number.isFinite(Number(angles.phiIdler)) ? Number(angles.phiIdler) : 0;
  const p2 = Number.isFinite(Number(angles.phi2)) ? Number(angles.phi2) : 0;

  const w1 = Number.isFinite(Number(result.omega1)) ? Number(result.omega1) : 0;
  const wIdler = Number.isFinite(Number(result.omegaIdler)) ? Number(result.omegaIdler) : 0;
  const w2 = Number.isFinite(Number(result.omega2)) ? Number(result.omega2) : 0;

  return {
    phi1: wrapSignedAngle(p1 + w1 * RPM_TO_RAD_PER_SEC * safeDt),
    phiIdler: wrapSignedAngle(pIdler + wIdler * RPM_TO_RAD_PER_SEC * safeDt),
    phi2: wrapSignedAngle(p2 + w2 * RPM_TO_RAD_PER_SEC * safeDt),
  };
}
