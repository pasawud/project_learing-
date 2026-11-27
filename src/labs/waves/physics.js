// src/labs/waves/physics.js
// Pure deterministic physics for Damped Simple Pendulum (sub-stepped RK4) and Transverse Waves.
// Zero references to window, document, or Canvas for headless jsc -m testing.

const DEG_TO_RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const MAX_RK4_SUBSTEP = 0.01;
const MAX_FRAME_DT = 0.2;

export const GRAVITY_PRESETS = Object.freeze({
  earth: 9.81,
  moon: 1.62,
  mars: 3.71,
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
 * Computes analytical pendulum metrics for small-angle SHM and leading-order nonlinear correction.
 *
 * @param {object} params
 * @param {number} [params.L=1.5] Pendulum string length in meters (0.2..10)
 * @param {number} [params.g=9.81] Gravitational acceleration in m/s^2 (0.5..30)
 * @param {number} [params.theta0Deg=25] Initial release angle in degrees (0..85)
 * @param {number} [params.damping=0.02] Viscous damping coefficient b in s^-1 (0..1)
 */
export function computePendulumMetrics({
  L = 1.5,
  g = GRAVITY_PRESETS.earth,
  theta0Deg = 25,
  damping = 0.02,
} = {}) {
  const cleanL = clamp(L, 0.2, 10.0, 1.5);
  const cleanG = clamp(g, 0.5, 30.0, GRAVITY_PRESETS.earth);
  const cleanTheta0Deg = clamp(theta0Deg, 0, 85, 25);
  const cleanDamping = clamp(damping, 0, 1.0, 0.02);

  const omega0 = Math.sqrt(cleanG / cleanL);
  const periodSmall = TAU / omega0;
  const frequency = 1 / periodSmall;
  const theta0Rad = cleanTheta0Deg * DEG_TO_RAD;
  const nonlinearPeriodFactor = 1 + (1 / 16) * theta0Rad * theta0Rad;
  const nonlinearPeriod = periodSmall * nonlinearPeriodFactor;
  const zeta = cleanDamping / (2 * omega0);

  return {
    L: cleanL,
    g: cleanG,
    theta0Deg: cleanTheta0Deg,
    theta0Rad,
    damping: cleanDamping,
    periodSmall,
    frequency,
    omega0,
    nonlinearPeriodFactor,
    nonlinearPeriod,
    zeta,
  };
}

function pendulumEnergyNorm(theta, omega, L, g) {
  const potentialNorm = 1 - Math.cos(theta);
  const kineticNorm = 0.5 * (L / g) * omega * omega;
  return normalizeZero(potentialNorm + kineticNorm);
}

/**
 * Advances pendulum state using 4th-order Runge-Kutta with internal sub-stepping (dt <= 0.01 s).
 * Equation of motion: theta'' = -damping * theta' - (g / L) * sin(theta)
 *
 * @param {{ theta?: number, omega?: number, totalEnergyNorm?: number }} state
 * @param {{ L?: number, g?: number, damping?: number }} params
 * @param {number} dt Timestep in seconds
 * @returns {{ theta: number, omega: number, totalEnergyNorm: number }}
 */
export function stepPendulumRK4(state = {}, params = {}, dt = 0) {
  const cleanL = clamp(params.L, 0.2, 10.0, 1.5);
  const cleanG = clamp(params.g, 0.5, 30.0, GRAVITY_PRESETS.earth);
  const cleanDamping = clamp(params.damping, 0, 1.0, 0);
  const safeDt = Number.isFinite(Number(dt)) ? Math.max(0, Math.min(MAX_FRAME_DT, Number(dt))) : 0;

  let theta = Number.isFinite(Number(state.theta)) ? Number(state.theta) : 0;
  let omega = Number.isFinite(Number(state.omega)) ? Number(state.omega) : 0;

  if (safeDt === 0) {
    return {
      theta: normalizeZero(theta),
      omega: normalizeZero(omega),
      totalEnergyNorm: pendulumEnergyNorm(theta, omega, cleanL, cleanG),
    };
  }

  const gOverL = cleanG / cleanL;
  const accel = (th, om) => -cleanDamping * om - gOverL * Math.sin(th);

  const substeps = Math.max(1, Math.ceil(safeDt / MAX_RK4_SUBSTEP));
  const h = safeDt / substeps;

  for (let i = 0; i < substeps; i += 1) {
    const k1Theta = omega;
    const k1Omega = accel(theta, omega);

    const k2Theta = omega + 0.5 * h * k1Omega;
    const k2Omega = accel(theta + 0.5 * h * k1Theta, k2Theta);

    const k3Theta = omega + 0.5 * h * k2Omega;
    const k3Omega = accel(theta + 0.5 * h * k2Theta, k3Theta);

    const k4Theta = omega + h * k3Omega;
    const k4Omega = accel(theta + h * k3Theta, k4Theta);

    theta += (h / 6) * (k1Theta + 2 * k2Theta + 2 * k3Theta + k4Theta);
    omega += (h / 6) * (k1Omega + 2 * k2Omega + 2 * k3Omega + k4Omega);
  }

  return {
    theta: normalizeZero(theta),
    omega: normalizeZero(omega),
    totalEnergyNorm: pendulumEnergyNorm(theta, omega, cleanL, cleanG),
  };
}

/**
 * Computes transverse mechanical wave properties from frequency, amplitude, and wave speed.
 *
 * @param {object} params
 * @param {number} [params.frequency=1.0] Wave frequency in Hz (0.2..3.0)
 * @param {number} [params.amplitude=40] Wave amplitude in cm-scale (10..80)
 * @param {number} [params.speed=120] Wave propagation speed in cm/s (40..240)
 */
export function computeWaveMetrics({
  frequency = 1.0,
  amplitude = 40,
  speed = 120,
} = {}) {
  const cleanFreq = clamp(frequency, 0.2, 3.0, 1.0);
  const cleanAmp = clamp(amplitude, 10, 80, 40);
  const cleanSpeed = clamp(speed, 40, 240, 120);

  const wavelength = cleanSpeed / cleanFreq;
  const period = 1 / cleanFreq;
  const angularFreq = TAU * cleanFreq;
  const waveNumber = TAU / wavelength;
  const maxParticleSpeed = angularFreq * cleanAmp;

  return {
    frequency: cleanFreq,
    amplitude: cleanAmp,
    speed: cleanSpeed,
    wavelength,
    period,
    angularFreq,
    waveNumber,
    maxParticleSpeed,
  };
}

/**
 * Evaluates transverse harmonic wave displacement y(x, t) = A sin(kx - wt).
 *
 * @param {{ frequency?: number, amplitude?: number, speed?: number }} params
 * @param {number} x Position in cm
 * @param {number} t Time in seconds
 * @returns {number} Vertical displacement in the same unit as amplitude
 */
export function waveDisplacement(params = {}, x = 0, t = 0) {
  const { amplitude, angularFreq, waveNumber } = computeWaveMetrics(params);
  const cleanX = Number.isFinite(Number(x)) ? Number(x) : 0;
  const cleanT = Number.isFinite(Number(t)) ? Number(t) : 0;
  return normalizeZero(amplitude * Math.sin(waveNumber * cleanX - angularFreq * cleanT));
}
