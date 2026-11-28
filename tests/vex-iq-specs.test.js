// tests/vex-iq-specs.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import {
  VEX_IQ_MOTOR,
  VEX_IQ_GEARS,
  VEX_IQ_WHEELS,
  VEX_IQ_PITCH_MM,
  VEX_IQ_LOOP_DT,
  GRAVITY_MS2,
  getVexWheel,
} from '../src/labs/vex-iq-specs.js';

runSuite('VEX IQ Hardware Specs', [
  ['motor, pitch, loop dt, and gravity constants match VEX IQ specs', () => {
    assertEqual(VEX_IQ_MOTOR.freeSpeedRpm, 120);
    assertNear(VEX_IQ_MOTOR.stallTorqueNm, 0.41, 1e-9);
    assertNear(VEX_IQ_PITCH_MM, 12.7, 1e-9);
    assertNear(VEX_IQ_LOOP_DT, 0.02, 1e-9);
    assertNear(GRAVITY_MS2, 9.81, 1e-9);
  }],
  ['standard gears and wheel circumferences resolve with safe fallback', () => {
    assertEqual(VEX_IQ_GEARS.join(','), '12,24,36,48,60');
    assertEqual(VEX_IQ_WHEELS['200mm'].circumferenceMm, 200);
    assertNear(getVexWheel('250mm').radiusM, 0.125 / Math.PI, 1e-9);
    assertEqual(getVexWheel('unknown').id, '200mm');
    assertTrue(Object.isFrozen(VEX_IQ_GEARS));
  }],
]);
