// src/labs/vex-iq-arm/physics.js
// Pure deterministic physics for VEX IQ arm lift torque, gear reduction, and rubber band counterbalance.
// Zero references to window, document, or Canvas.

import { GRAVITY_MS2, VEX_IQ_MOTOR, VEX_IQ_PITCH_MM } from '../vex-iq-specs.js';

function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function normalizeZero(value) {
  return Object.is(value, -0) || Math.abs(value) < 1e-12 ? 0 : value;
}

export function computeVexArm(state = {}) {
  const safe = state && typeof state === 'object' ? state : {};
  const armMotors = Number(safe.armMotors) === 2 ? 2 : 1;
  const driverTeeth = clamp(Math.round(Number(safe.driverTeeth ?? 12)), 12, 36);
  const drivenTeeth = clamp(Math.round(Number(safe.drivenTeeth ?? 36)), 36, 60);
  const armPitch = clamp(Math.round(Number(safe.armPitch ?? 14)), 8, 20);
  const payloadGrams = clamp(safe.payloadGrams ?? 200, 50, 500);
  const rubberBands = clamp(Math.round(Number(safe.rubberBands ?? 0)), 0, 6);
  const armAngleDeg = clamp(safe.armAngleDeg ?? 0, -20, 90);

  const ratio = drivenTeeth / driverTeeth;
  const armLengthM = armPitch * (VEX_IQ_PITCH_MM / 1000);
  const armMassKg = 0.08 + armPitch * 0.008;
  const payloadKg = payloadGrams / 1000;

  const cosAngle = Math.max(0, Math.cos((armAngleDeg * Math.PI) / 180));
  const gravityTorqueNm =
    (payloadKg * armLengthM + armMassKg * (armLengthM * 0.5)) * GRAVITY_MS2 * cosAngle;

  const bandFactor = Math.max(0.25, Math.cos(((armAngleDeg - 10) * Math.PI) / 180));
  const rubberAssistNm = rubberBands * 0.22 * bandFactor;
  const netRequiredTorqueNm = gravityTorqueNm - rubberAssistNm;
  const isOverBanded = netRequiredTorqueNm < -1e-9;

  const motorTorquePerMotorNm = Math.abs(netRequiredTorqueNm) / (armMotors * ratio);
  const motorLoadFraction = motorTorquePerMotorNm / VEX_IQ_MOTOR.stallTorqueNm;
  const canHold = motorLoadFraction < 0.85;
  const maxArmSpeedDegPerSec = (VEX_IQ_MOTOR.freeSpeedRpm / ratio) * 6;

  return {
    armMotors,
    driverTeeth,
    drivenTeeth,
    ratio,
    armPitch,
    armLengthM: normalizeZero(armLengthM),
    armMassKg: normalizeZero(armMassKg),
    payloadGrams,
    payloadKg: normalizeZero(payloadKg),
    rubberBands,
    armAngleDeg,
    gravityTorqueNm: normalizeZero(gravityTorqueNm),
    rubberAssistNm: normalizeZero(rubberAssistNm),
    netRequiredTorqueNm: normalizeZero(netRequiredTorqueNm),
    isOverBanded,
    motorTorquePerMotorNm: normalizeZero(motorTorquePerMotorNm),
    motorLoadFraction: normalizeZero(motorLoadFraction),
    canHold,
    maxArmSpeedDegPerSec: normalizeZero(maxArmSpeedDegPerSec),
  };
}

export function stepVexArm(animState = {}, _result = {}, dt = 0) {
  const safeAnim = animState && typeof animState === 'object' ? animState : {};
  const clampedDt = Math.min(0.05, Math.max(0, Number(dt) || 0));
  return {
    pulsePhase: ((Number(safeAnim.pulsePhase) || 0) + clampedDt * 2.4) % (Math.PI * 2),
  };
}
