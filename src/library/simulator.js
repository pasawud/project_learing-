// src/library/simulator.js
// Pure deterministic simulation & math models for the Code & Formula Reference Library.
// Zero references to window, document, or Canvas.

import { VEX_IQ_LOOP_DT } from '../labs/vex-iq-specs.js';
import { FRICTION_PROFILES } from '../labs/vex-iq-pid/physics.js';
import { computeVexArm } from '../labs/vex-iq-arm/physics.js';

const K_DRIVE = 2.8;
const TOTAL_STEPS = 250;

function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function normalizeZero(value) {
  return Object.is(value, -0) || Math.abs(value) < 1e-12 ? 0 : value;
}

function runControlLoop(patternId, params) {
  const safe = params && typeof params === 'object' ? params : {};
  const targetCm = clamp(safe.targetCm ?? 100, 40, 150);
  const kp = clamp(safe.kp ?? 1.8, 0.2, 4.0);
  const ki = clamp(safe.ki ?? 0.6, 0.0, 1.0);
  const kd = clamp(safe.kd ?? 0.3, 0.0, 1.5);
  const deadbandCm = clamp(safe.deadbandCm ?? 1.5, 0.5, 10);
  const powerPct = clamp(safe.powerPct ?? 75, 30, 100);
  const antiWindupCm = clamp(safe.antiWindupCm ?? 15, 5, 40);
  const slewStepPct = clamp(safe.slewStepPct ?? 8, 2, 50);
  const kpGyro = clamp(safe.kpGyro ?? 1.8, 0.0, 3.0);
  const driftBiasDeg = clamp(safe.driftBiasDeg ?? 10, -15, 15);
  const frictionProfile = FRICTION_PROFILES[safe.frictionLevel] ?? FRICTION_PROFILES.normal;

  const dt = VEX_IQ_LOOP_DT;
  const tOpen = Math.max(0.1, targetCm / 85);

  let x = 0;
  let v = 0;
  let integral = 0;
  let prevErr = targetCm;
  let prevDriveU = 0;
  let headingErrDeg = 0;
  let maxXCm = 0;
  let maxHeadingErrorDeg = 0;
  let peakOutputPct = 0;
  let peakStepDeltaPct = 0;
  const trace = [];

  for (let k = 0; k <= TOTAL_STEPS; k += 1) {
    const t = Number((k * dt).toFixed(4));
    const error = targetCm - x;
    const deriv = k === 0 ? 0 : (error - prevErr) / dt;
    let u = 0;
    let driveU = 0;
    let turnCorr = 0;

    if (patternId === 'time') {
      u = t < tOpen ? 100 : 0;
      driveU = u;
    } else if (patternId === 'bang-bang') {
      u = error > deadbandCm ? powerPct : error < -deadbandCm ? -powerPct : 0;
      driveU = u;
    } else if (patternId === 'p') {
      u = clamp(kp * error, -100, 100);
      driveU = u;
    } else if (patternId === 'pd') {
      u = clamp(kp * error + kd * deriv, -100, 100);
      driveU = u;
    } else if (patternId === 'slew-gyro') {
      const rawDrive = clamp(1.8 * error + 0.3 * deriv, -100, 100);
      driveU = k === 0
        ? clamp(rawDrive, -slewStepPct, slewStepPct)
        : prevDriveU + clamp(rawDrive - prevDriveU, -slewStepPct, slewStepPct);
      if (k > 0) {
        const delta = Math.abs(driveU - prevDriveU);
        if (delta > peakStepDeltaPct) peakStepDeltaPct = delta;
      }
      prevDriveU = driveU;

      turnCorr = clamp(kpGyro * (-headingErrDeg), -35, 35);
      const leftU = clamp(driveU + turnCorr, -100, 100);
      const rightU = clamp(driveU - turnCorr, -100, 100);
      u = (leftU + rightU) / 2;
    } else {
      // 'pid' with conditional integration anti-windup + exit deadband
      if (Math.abs(error) < antiWindupCm) {
        integral = clamp(integral + error * dt, -30, 30);
      } else {
        integral *= 0.9;
      }
      const rawPid = clamp(kp * error + ki * integral + kd * deriv, -100, 100);
      u = Math.abs(error) <= deadbandCm && Math.abs(v) < 2.0 ? 0 : rawPid;
      driveU = u;
    }

    prevErr = error;
    if (x > maxXCm) maxXCm = x;
    if (Math.abs(u) > peakOutputPct) peakOutputPct = Math.abs(u);
    if (Math.abs(headingErrDeg) > maxHeadingErrorDeg) maxHeadingErrorDeg = Math.abs(headingErrDeg);

    trace.push({
      t,
      x: normalizeZero(x),
      u: normalizeZero(u),
      driveU: normalizeZero(driveU),
      error: normalizeZero(error),
      headingErrDeg: normalizeZero(headingErrDeg),
    });

    if (k === TOTAL_STEPS) break;

    if (patternId === 'slew-gyro') {
      const omegaDeg = (Math.abs(v) / 60) * driftBiasDeg + 1.4 * turnCorr;
      headingErrDeg += omegaDeg * dt;
    }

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
    patternId,
    targetCm,
    trace,
    finalXCm,
    finalErrorCm,
    maxXCm: normalizeZero(maxXCm),
    overshootPct,
    settlingTimeS,
    settled: settlingTimeS !== null,
    maxHeadingErrorDeg: normalizeZero(maxHeadingErrorDeg),
    finalHeadingErrorDeg: trace[trace.length - 1].headingErrDeg,
    peakOutputPct: normalizeZero(peakOutputPct),
    peakStepDeltaPct: normalizeZero(peakStepDeltaPct),
  };
}

export function simulateControlPattern(patternId = 'pid', params = {}) {
  const activeId = ['time', 'bang-bang', 'p', 'pd', 'pid', 'slew-gyro'].includes(patternId)
    ? patternId
    : 'pid';
  const primary = runControlLoop(activeId, params);

  let baselineHeadingTrace = [];
  if (activeId === 'slew-gyro') {
    const noGyro = runControlLoop('slew-gyro', { ...(params || {}), kpGyro: 0 });
    baselineHeadingTrace = noGyro.trace.map((pt) => ({ t: pt.t, headingErrDeg: pt.headingErrDeg }));
  }

  return {
    ...primary,
    baselineHeadingTrace,
  };
}

export function computeEncoderConversion(params = {}) {
  const safe = params && typeof params === 'object' ? params : {};
  const wheelCircumferenceMm = clamp(safe.wheelCircumferenceMm ?? 200, 100, 400);
  const gearRatio = clamp(safe.gearRatio ?? 1.0, 0.2, 5.0);
  const targetCm = clamp(safe.targetCm ?? 100, 10, 300);
  const ticksPerRev = clamp(Math.round(Number(safe.ticksPerRev ?? 360)), 100, 2000);

  const wheelRevs = (targetCm * 10) / wheelCircumferenceMm;
  const motorRevs = wheelRevs * gearRatio;
  const motorDegrees = motorRevs * 360;
  const totalTicks = motorRevs * ticksPerRev;
  const cmPerTick = (wheelCircumferenceMm / 10) / (gearRatio * ticksPerRev);

  return {
    wheelCircumferenceMm,
    gearRatio,
    targetCm,
    ticksPerRev,
    wheelRevs: normalizeZero(wheelRevs),
    motorRevs: normalizeZero(motorRevs),
    motorDegrees: normalizeZero(motorDegrees),
    totalTicks: normalizeZero(totalTicks),
    cmPerTick: normalizeZero(cmPerTick),
  };
}

export function computeCompoundGearMath(params = {}) {
  const safe = params && typeof params === 'object' ? params : {};
  const N1 = clamp(Math.round(Number(safe.N1 ?? 12)), 12, 84);
  const N2 = clamp(Math.round(Number(safe.N2 ?? 36)), 12, 84);
  const useTwoStage = Boolean(safe.useTwoStage);
  const N3 = useTwoStage ? clamp(Math.round(Number(safe.N3 ?? 12)), 12, 84) : 12;
  const N4 = useTwoStage ? clamp(Math.round(Number(safe.N4 ?? 36)), 12, 84) : 12;
  const motorFreeRpm = clamp(safe.motorFreeRpm ?? 120, 50, 600);
  const motorStallNm = clamp(safe.motorStallNm ?? 0.41, 0.2, 3.0);

  const stage1Ratio = N2 / N1;
  const stage2Ratio = useTwoStage ? N4 / N3 : 1.0;
  const totalRatio = stage1Ratio * stage2Ratio;
  const outputRpm = motorFreeRpm / totalRatio;
  const stallTorqueNm = motorStallNm * totalRatio;
  const recommendedSafeTorqueNm = stallTorqueNm * 0.5;

  return {
    N1,
    N2,
    N3,
    N4,
    useTwoStage,
    stage1Ratio: normalizeZero(stage1Ratio),
    stage2Ratio: normalizeZero(stage2Ratio),
    totalRatio: normalizeZero(totalRatio),
    motorFreeRpm,
    motorStallNm,
    outputRpm: normalizeZero(outputRpm),
    stallTorqueNm: normalizeZero(stallTorqueNm),
    recommendedSafeTorqueNm: normalizeZero(recommendedSafeTorqueNm),
  };
}

export function computeArmCodeMath(params = {}) {
  return computeVexArm(params);
}

export function computeArcadeMixing(params = {}) {
  const safe = params && typeof params === 'object' ? params : {};
  const throttle = clamp(safe.throttle ?? 70, -100, 100);
  const turn = clamp(safe.turn ?? 40, -100, 100);
  const deadband = clamp(safe.deadband ?? 5, 0, 15);
  const curveMode = safe.curveMode === 'squared' ? 'squared' : 'linear';

  const applyDeadband = (v) => (Math.abs(v) < deadband ? 0 : v);
  const applyCurve = (v) => (curveMode === 'squared' ? Math.sign(v) * ((v * v) / 100) : v);

  const dThrottle = applyDeadband(throttle);
  const dTurn = applyDeadband(turn);
  const curvedThrottle = applyCurve(dThrottle);
  const curvedTurn = applyCurve(dTurn);

  const rawLeft = curvedThrottle + curvedTurn;
  const rawRight = curvedThrottle - curvedTurn;
  const maxMag = Math.max(Math.abs(rawLeft), Math.abs(rawRight), 100);
  const scale = 100 / maxMag;
  const leftPct = rawLeft * scale;
  const rightPct = rawRight * scale;

  return {
    throttle,
    turn,
    deadband,
    curveMode,
    curvedThrottle: normalizeZero(curvedThrottle),
    curvedTurn: normalizeZero(curvedTurn),
    rawLeft: normalizeZero(rawLeft),
    rawRight: normalizeZero(rawRight),
    leftPct: normalizeZero(leftPct),
    rightPct: normalizeZero(rightPct),
    wasDesaturated: maxMag > 100,
  };
}
