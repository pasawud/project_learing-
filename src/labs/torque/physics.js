// src/labs/torque/physics.js
// Pure deterministic torque (wrench) and balance beam physics.
// Zero references to window, document, or Canvas for headless jsc -m testing.

const DEG_TO_RAD = Math.PI / 180;
const MAX_BEAM_ANGLE_RAD = 22 * DEG_TO_RAD;
const BALANCE_TOLERANCE_NM = 0.5;

// Rotational dynamics constants for smooth damped beam tilt animation.
const BEAM_INERTIA = 4.0;
const BEAM_RESTORING_K = 12.0;
const BEAM_DAMPING = 9.0;

function clamp(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function normalizeZero(value) {
  return value === 0 ? 0 : value;
}

/**
 * Computes single-arm wrench torque and perpendicular components.
 *
 * @param {object} params
 * @param {number} [params.r=1.5] Lever arm length in meters (0.2..3.0)
 * @param {number} [params.F=40] Applied force in Newtons (5..100)
 * @param {number} [params.thetaDeg=90] Angle between lever arm and force in degrees (0..180)
 * @returns {{ r: number, F: number, thetaDeg: number, thetaRad: number, torque: number, rPerp: number, fPerp: number }}
 */
export function computeWrenchTorque({ r = 1.5, F = 40, thetaDeg = 90 } = {}) {
  const cleanR = clamp(r, 0.2, 3.0, 1.5);
  const cleanF = clamp(F, 5, 100, 40);
  const cleanThetaDeg = clamp(thetaDeg, 0, 180, 90);
  const thetaRad = cleanThetaDeg * DEG_TO_RAD;
  const sinTheta = Math.sin(thetaRad);

  const rPerp = normalizeZero(cleanR * sinTheta);
  const fPerp = normalizeZero(cleanF * sinTheta);
  const torque = normalizeZero(cleanR * cleanF * sinTheta);

  return {
    r: cleanR,
    F: cleanF,
    thetaDeg: cleanThetaDeg,
    thetaRad,
    torque,
    rPerp,
    fPerp,
  };
}

/**
 * Computes two-sided balance beam torques and equilibrium state.
 * Left side produces counter-clockwise (+CCW) torque; right side produces clockwise (CW) torque.
 *
 * @param {object} params
 * @param {number} [params.r1=1.0] Left distance from fulcrum in meters (0.2..3.0)
 * @param {number} [params.F1=60] Left downward force in Newtons (5..100)
 * @param {number} [params.r2=2.0] Right distance from fulcrum in meters (0.2..3.0)
 * @param {number} [params.F2=20] Right downward force in Newtons (5..100)
 * @returns {{ r1: number, F1: number, r2: number, F2: number, torqueCCW: number, torqueCW: number, netTorque: number, isBalanced: boolean }}
 */
export function computeBalanceBeam({ r1 = 1.0, F1 = 60, r2 = 2.0, F2 = 20 } = {}) {
  const cleanR1 = clamp(r1, 0.2, 3.0, 1.0);
  const cleanF1 = clamp(F1, 5, 100, 60);
  const cleanR2 = clamp(r2, 0.2, 3.0, 2.0);
  const cleanF2 = clamp(F2, 5, 100, 20);

  const torqueCCW = normalizeZero(cleanR1 * cleanF1);
  const torqueCW = normalizeZero(cleanR2 * cleanF2);
  const netTorque = normalizeZero(torqueCCW - torqueCW);
  const isBalanced = Math.abs(netTorque) <= BALANCE_TOLERANCE_NM + 1e-12;

  return {
    r1: cleanR1,
    F1: cleanF1,
    r2: cleanR2,
    F2: cleanF2,
    torqueCCW,
    torqueCW,
    netTorque,
    isBalanced,
  };
}

/**
 * Advances balance beam tilt angle (CCW positive) and angular velocity with damping,
 * clamped within +/-22 degrees.
 *
 * @param {{ angleRad?: number, angularVel?: number }} state
 * @param {number} netTorque Net CCW torque in N*m
 * @param {number} dt Timestep in seconds
 * @returns {{ angleRad: number, angularVel: number }}
 */
export function stepBeamMotion(state = {}, netTorque = 0, dt = 0) {
  const prevAngle = clamp(state.angleRad, -MAX_BEAM_ANGLE_RAD, MAX_BEAM_ANGLE_RAD, 0);
  const prevVel = Number.isFinite(Number(state.angularVel)) ? Number(state.angularVel) : 0;
  const torque = Number.isFinite(Number(netTorque)) ? Number(netTorque) : 0;
  const safeDt = Number.isFinite(Number(dt)) ? Math.min(0.05, Math.max(0, Number(dt))) : 0;

  if (safeDt === 0) {
    return { angleRad: normalizeZero(prevAngle), angularVel: normalizeZero(prevVel) };
  }

  // Substep for numerical stability across large torque values.
  const substeps = 2;
  const h = safeDt / substeps;
  let angle = prevAngle;
  let vel = prevVel;

  for (let i = 0; i < substeps; i += 1) {
    const angularAccel = (torque - BEAM_RESTORING_K * angle - BEAM_DAMPING * vel) / BEAM_INERTIA;
    vel += angularAccel * h;
    angle += vel * h;

    if (angle >= MAX_BEAM_ANGLE_RAD) {
      angle = MAX_BEAM_ANGLE_RAD;
      if (vel > 0) vel = 0;
    } else if (angle <= -MAX_BEAM_ANGLE_RAD) {
      angle = -MAX_BEAM_ANGLE_RAD;
      if (vel < 0) vel = 0;
    }
  }

  return {
    angleRad: normalizeZero(angle),
    angularVel: normalizeZero(vel),
  };
}
