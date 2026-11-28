// src/labs/vex-iq-drivetrain/physics.js
// Pure deterministic physics for VEX IQ drivetrain gear ratios, speed, push force, and ramp load.
// Zero references to window, document, or Canvas.

import { GRAVITY_MS2, VEX_IQ_MOTOR, getVexWheel } from '../vex-iq-specs.js';

function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function normalizeZero(value) {
  return Object.is(value, -0) || Math.abs(value) < 1e-12 ? 0 : value;
}

export function computeVexDrivetrain(state = {}) {
  const safe = state && typeof state === 'object' ? state : {};
  const driveMotors = Number(safe.driveMotors) === 4 ? 4 : 2;
  const driverTeeth = clamp(Math.round(Number(safe.driverTeeth ?? 12)), 12, 60);
  const drivenTeeth = clamp(Math.round(Number(safe.drivenTeeth ?? 36)), 12, 60);
  const wheel = getVexWheel(safe.wheelType);
  const robotMassKg = clamp(safe.robotMassKg ?? 1.5, 0.8, 3.5);
  const rampDeg = clamp(safe.rampDeg ?? 0, 0, 25);

  const ratio = drivenTeeth / driverTeeth;
  const wheelRpm = VEX_IQ_MOTOR.freeSpeedRpm / ratio;
  const linearSpeedMs = (wheelRpm / 60) * (wheel.circumferenceMm / 1000);

  const totalMotorStallTorqueNm = driveMotors * VEX_IQ_MOTOR.stallTorqueNm;
  const axleStallTorqueNm = totalMotorStallTorqueNm * ratio;
  const maxPushForceN = axleStallTorqueNm / wheel.radiusM;

  const rampRad = (rampDeg * Math.PI) / 180;
  const rollingResistanceN = 0.04 * robotMassKg * GRAVITY_MS2 * Math.cos(rampRad);
  const rampGravityForceN = robotMassKg * GRAVITY_MS2 * Math.sin(rampRad);
  const requiredForceN = rollingResistanceN + rampGravityForceN;

  const motorLoadTorqueNm = (requiredForceN * wheel.radiusM) / (driveMotors * ratio);
  const loadFraction = motorLoadTorqueNm / VEX_IQ_MOTOR.stallTorqueNm;
  const canClimb = loadFraction < 0.85;

  let loadZone = 'safe';
  if (loadFraction >= VEX_IQ_MOTOR.warningLoadFraction) {
    loadZone = 'overload';
  } else if (loadFraction >= 0.45) {
    loadZone = 'heavy';
  }

  const effectiveSpeedMs = linearSpeedMs * Math.max(0.15, 1 - loadFraction * 0.7);
  const accelRampTime = 0.25 * (robotMassKg / 1.5) * (1 / Math.max(0.5, driveMotors / 2));
  const sprint2mTimeS = accelRampTime + 2.0 / Math.max(0.05, effectiveSpeedMs);

  return {
    driveMotors,
    driverTeeth,
    drivenTeeth,
    wheelType: wheel.id,
    wheel,
    ratio,
    wheelRpm: normalizeZero(wheelRpm),
    linearSpeedMs: normalizeZero(linearSpeedMs),
    axleStallTorqueNm: normalizeZero(axleStallTorqueNm),
    maxPushForceN: normalizeZero(maxPushForceN),
    rollingResistanceN: normalizeZero(rollingResistanceN),
    rampGravityForceN: normalizeZero(rampGravityForceN),
    requiredForceN: normalizeZero(requiredForceN),
    motorLoadTorqueNm: normalizeZero(motorLoadTorqueNm),
    loadFraction: normalizeZero(loadFraction),
    canClimb,
    loadZone,
    sprint2mTimeS: normalizeZero(sprint2mTimeS),
  };
}

export function stepVexDrivetrain(animState = {}, result = {}, dt = 0) {
  const safeAnim = animState && typeof animState === 'object' ? animState : {};
  const clampedDt = Math.min(0.05, Math.max(0, Number(dt) || 0));
  const driverRpm = VEX_IQ_MOTOR.freeSpeedRpm;
  const wheelRpm = Number.isFinite(result.wheelRpm) ? result.wheelRpm : driverRpm;
  const speedScale = result.canClimb === false ? 0.12 : 1;

  const omegaDriver = (driverRpm * 2 * Math.PI) / 60;
  const omegaWheel = (wheelRpm * 2 * Math.PI) / 60;
  const wheelSpeedMs = Number.isFinite(result.linearSpeedMs) ? result.linearSpeedMs : 0.4;

  return {
    driverAngle: (Number(safeAnim.driverAngle) || 0) + omegaDriver * speedScale * clampedDt,
    wheelAngle: (Number(safeAnim.wheelAngle) || 0) + omegaWheel * speedScale * clampedDt,
    scrollOffset: ((Number(safeAnim.scrollOffset) || 0) + wheelSpeedMs * 70 * speedScale * clampedDt) % 48,
  };
}
