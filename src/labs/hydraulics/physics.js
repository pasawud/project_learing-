// src/labs/hydraulics/physics.js
// Pure deterministic Pascal's Law hydraulic press physics and hydrostatic comparison.
// Zero references to window, document, or Canvas for headless jsc -m testing.

const GRAVITY = 9.81;
const STROKE_ANGULAR_SPEED = 1.6; // rad/s (~3.9s full push-return cycle)

export const FLUIDS = Object.freeze({
  water: Object.freeze({
    id: 'water',
    density: 1000,
    label: 'น้ำ (Water)',
    color: '#0ea5e9',
    surfaceColor: '#38bdf8',
    deepColor: '#0284c7',
  }),
  oil: Object.freeze({
    id: 'oil',
    density: 850,
    label: 'น้ำมันไฮดรอลิก (Hydraulic Oil)',
    color: '#f59e0b',
    surfaceColor: '#fbbf24',
    deepColor: '#d97706',
  }),
  glycerin: Object.freeze({
    id: 'glycerin',
    density: 1260,
    label: 'กลีเซอรีน (Glycerin)',
    color: '#14b8a6',
    surfaceColor: '#2dd4bf',
    deepColor: '#0f766e',
  }),
});

function clamp(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function normalizeZero(value) {
  return value === 0 ? 0 : value;
}

/**
 * Computes ideal Pascal's Law hydraulic press outputs plus university-tier hydrostatic head comparison.
 *
 * @param {object} params
 * @param {number} [params.F1=50] Input force on small piston in N (clamped 10..200)
 * @param {number} [params.d1=4] Small piston diameter in cm (clamped 2..10)
 * @param {number} [params.d2=16] Large piston diameter in cm (clamped 6..30)
 * @param {number} [params.dx1=5] Input stroke pushed down in cm (clamped 1..10)
 * @param {'water'|'oil'|'glycerin'} [params.fluid='oil'] Working fluid key
 */
export function computeHydraulics({
  F1 = 50,
  d1 = 4,
  d2 = 16,
  dx1 = 5,
  fluid = 'oil',
} = {}) {
  const cleanF1 = clamp(F1, 10, 200, 50);
  const cleanD1 = clamp(d1, 2, 10, 4);
  const cleanD2 = clamp(d2, 6, 30, 16);
  const cleanDx1 = clamp(dx1, 1, 10, 5);
  const fluidKey = Object.prototype.hasOwnProperty.call(FLUIDS, fluid) ? fluid : 'oil';
  const fluidInfo = FLUIDS[fluidKey];

  // Convert piston diameters from cm to meters: radius r = d / 200 (m).
  const A1 = Math.PI * (cleanD1 / 200) ** 2;
  const A2 = Math.PI * (cleanD2 / 200) ** 2;

  const pressurePa = cleanF1 / A1;
  const pressureKPa = pressurePa / 1000;

  const diameterRatio = cleanD2 / cleanD1;
  const mechanicalAdvantage = diameterRatio ** 2;
  const F2 = cleanF1 * mechanicalAdvantage;

  // Volume conservation A1 * dx1 = A2 * dx2.
  const dx2 = cleanDx1 * (cleanD1 / cleanD2) ** 2;

  // Work conservation in an ideal incompressible hydraulic press.
  const workIn = cleanF1 * (cleanDx1 / 100);
  const workOut = F2 * (dx2 / 100);

  // Post-stroke column height difference (m) and hydrostatic pressure offset (Pa).
  const deltaH = (cleanDx1 + dx2) / 100;
  const hydrostaticDiffPa = normalizeZero(fluidInfo.density * GRAVITY * deltaH);

  return {
    F1: cleanF1,
    d1: cleanD1,
    d2: cleanD2,
    dx1: cleanDx1,
    fluid: fluidKey,
    fluidInfo,
    A1,
    A2,
    pressurePa,
    pressureKPa,
    F2,
    mechanicalAdvantage,
    dx2,
    workIn,
    workOut,
    deltaH,
    hydrostaticDiffPa,
  };
}

/**
 * Advances smooth oscillatory stroke cycle in [0, 1] for visual piston animation.
 *
 * @param {{ phase?: number, strokeFactor?: number }} animState
 * @param {object} _result
 * @param {number} dt Timestep in seconds
 * @returns {{ phase: number, strokeFactor: number }}
 */
export function stepHydraulicsAnimation(animState = {}, _result = {}, dt = 0) {
  const safeDt = Number.isFinite(Number(dt)) ? Math.max(0, Math.min(0.1, Number(dt))) : 0;
  const prevPhase = Number.isFinite(Number(animState.phase)) ? Number(animState.phase) : Math.PI;
  const phase = (prevPhase + STROKE_ANGULAR_SPEED * safeDt) % (Math.PI * 2);
  const strokeFactor = 0.5 * (1 - Math.cos(phase));
  return {
    phase: normalizeZero(phase),
    strokeFactor: normalizeZero(strokeFactor),
  };
}
