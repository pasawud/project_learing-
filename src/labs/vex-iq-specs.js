// src/labs/vex-iq-specs.js
// Shared VEX IQ hardware specifications (Smart Motor, gears, wheels, beam pitch, control loop).
// Pure constants & helper safe for headless JS environments.

export const VEX_IQ_MOTOR = Object.freeze({
  freeSpeedRpm: 120,
  stallTorqueNm: 0.41,
  safeLoadFraction: 0.50,
  warningLoadFraction: 0.75,
});

export const VEX_IQ_GEARS = Object.freeze([12, 24, 36, 48, 60]);

export const VEX_IQ_WHEELS = Object.freeze({
  '200mm': Object.freeze({
    id: '200mm',
    label: 'ล้อ 200mm Travel',
    circumferenceMm: 200,
    diameterMm: 200 / Math.PI,
    radiusM: 0.1 / Math.PI,
  }),
  '250mm': Object.freeze({
    id: '250mm',
    label: 'ล้อ 250mm Travel',
    circumferenceMm: 250,
    diameterMm: 250 / Math.PI,
    radiusM: 0.125 / Math.PI,
  }),
});

export const VEX_IQ_PITCH_MM = 12.7;
export const VEX_IQ_LOOP_DT = 0.02;
export const GRAVITY_MS2 = 9.81;

export function getVexWheel(wheelType) {
  return VEX_IQ_WHEELS[wheelType] ?? VEX_IQ_WHEELS['200mm'];
}
