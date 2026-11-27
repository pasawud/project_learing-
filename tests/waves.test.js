// tests/waves.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import {
  GRAVITY_PRESETS,
  computePendulumMetrics,
  stepPendulumRK4,
  computeWaveMetrics,
  waveDisplacement,
} from '../src/labs/waves/physics.js';
import { wavesLab } from '../src/labs/waves/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const arcs = [];
  const boxes = [];
  let arcsCount = 0;
  let pathsCount = 0;
  const noop = () => {};
  const ctx = {
    setTransform: noop,
    clearRect: noop,
    fillRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: () => {
      pathsCount += 1;
    },
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    arc: (x, y, r) => {
      arcsCount += 1;
      arcs.push({ x, y, r });
    },
    rect: (x, y, w, h) => {
      boxes.push({ x, y, w, h });
    },
    roundRect: (x, y, w, h) => {
      boxes.push({ x, y, w, h });
    },
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    clip: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: (str) => ({ width: String(str ?? '').length * 7 }),
    fillText: (text, x, y) => {
      texts.push({
        text: String(text),
        x,
        y,
        align: ctx.textAlign,
        baseline: ctx.textBaseline,
      });
    },
    textAlign: 'left',
    textBaseline: 'alphabetic',
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
  };
  return {
    texts,
    arcs,
    boxes,
    getArcsCount: () => arcsCount,
    getPathsCount: () => pathsCount,
    canvas: {
      clientWidth: width,
      clientHeight: height,
      width,
      height,
      getContext: () => ctx,
    },
  };
}

runSuite('Waves & Pendulum Physics', [
  ['GRAVITY_PRESETS exposes earth, moon, and mars values', () => {
    assertNear(GRAVITY_PRESETS.earth, 9.81, 1e-6);
    assertNear(GRAVITY_PRESETS.moon, 1.62, 1e-6);
    assertNear(GRAVITY_PRESETS.mars, 3.71, 1e-6);
  }],
  ['pendulum period follows 2*pi*sqrt(L/g) for small angles', () => {
    const m = computePendulumMetrics({ L: 0.99396, g: 9.81, theta0Deg: 10, damping: 0 });
    assertNear(m.periodSmall, 2.0, 1e-3);
    assertNear(m.frequency, 0.5, 1e-3);
    const theta0Rad = (10 * Math.PI) / 180;
    assertNear(m.nonlinearPeriodFactor, 1 + (1 / 16) * theta0Rad * theta0Rad, 1e-8);
  }],
  ['undamped RK4 pendulum conserves mechanical energy over 20s', () => {
    const params = { L: 1.5, g: 9.81, damping: 0 };
    const theta0 = (25 * Math.PI) / 180;
    let state = { theta: theta0, omega: 0, totalEnergyNorm: 0 };
    const initialE = 1 - Math.cos(theta0);
    for (let i = 0; i < 2000; i += 1) {
      state = stepPendulumRK4(state, params, 0.01);
    }
    assertNear(state.totalEnergyNorm, initialE, 1e-4);
  }],
  ['undamped RK4 sub-stepping stays accurate even with large frame dt spikes', () => {
    const params = { L: 1.5, g: 9.81, damping: 0 };
    const theta0 = (30 * Math.PI) / 180;
    let state = { theta: theta0, omega: 0, totalEnergyNorm: 1 - Math.cos(theta0) };
    const initialE = state.totalEnergyNorm;
    for (let i = 0; i < 120; i += 1) {
      state = stepPendulumRK4(state, params, 0.08);
    }
    assertNear(state.totalEnergyNorm, initialE, 1e-4);
  }],
  ['damped RK4 pendulum loses energy monotonically', () => {
    const params = { L: 1.5, g: 9.81, damping: 0.3 };
    const theta0 = (30 * Math.PI) / 180;
    let state = { theta: theta0, omega: 0, totalEnergyNorm: 1 - Math.cos(theta0) };
    const initialE = state.totalEnergyNorm;
    let prevE = initialE;
    for (let i = 0; i < 500; i += 1) {
      state = stepPendulumRK4(state, params, 0.01);
      assertTrue(state.totalEnergyNorm <= prevE + 1e-10);
      prevE = state.totalEnergyNorm;
    }
    assertTrue(state.totalEnergyNorm < initialE * 0.5);
  }],
  ['transverse wave wavelength equals v / f and displacement is periodic', () => {
    const params = { frequency: 2.0, amplitude: 40, speed: 120 };
    const wm = computeWaveMetrics(params);
    assertNear(wm.wavelength, 60, 1e-6);
    assertNear(wm.period, 0.5, 1e-6);
    assertNear(wm.angularFreq, 4 * Math.PI, 1e-6);
    assertNear(wm.waveNumber, (2 * Math.PI) / 60, 1e-6);
    assertNear(wm.maxParticleSpeed, 4 * Math.PI * 40, 1e-6);

    const y0 = waveDisplacement(params, 15, 0.1);
    const yLambda = waveDisplacement(params, 15 + wm.wavelength, 0.1);
    const yPeriod = waveDisplacement(params, 15, 0.1 + wm.period);
    assertNear(y0, yLambda, 1e-6);
    assertNear(y0, yPeriod, 1e-6);
  }],
]);

runSuite('Waves Lab Contract', [
  ['wavesLab exposes metadata, controls, 3+ presets with challenge, and 3-tier knowledge', () => {
    assertEqual(wavesLab.id, 'waves');
    assertEqual(wavesLab.category, 'science');
    assertTrue(wavesLab.presets.length >= 3);
    assertTrue(Array.isArray(wavesLab.controlsSchema) && wavesLab.controlsSchema.length >= 6);

    const challenge = wavesLab.presets.find((p) => p.isChallenge);
    assertTrue(Boolean(challenge));
    assertTrue(Boolean(challenge.targetText));

    const startState = { ...wavesLab.defaultState, ...challenge.params };
    const startResult = wavesLab.compute(startState);
    assertEqual(wavesLab.getChallengeStatus(startState, startResult, challenge), false);

    const passState = { ...wavesLab.defaultState, mode: 'wave', frequency: 2.0, speed: 120 };
    const passResult = wavesLab.compute(passState);
    assertEqual(wavesLab.getChallengeStatus(passState, passResult, challenge), true);

    for (const mode of ['pendulum', 'wave']) {
      const state = { ...wavesLab.defaultState, mode };
      const res = wavesLab.compute(state);
      assertEqual(res.mode, mode);

      for (const tier of ['elementary', 'highschool', 'university']) {
        const k = wavesLab.getKnowledge(state, res, tier);
        assertTrue(Boolean(k.title) && Boolean(k.summary));
        assertTrue(Array.isArray(k.formulas) && k.formulas.length > 0);
      }

      const telemetry = wavesLab.getTelemetry(state, res, 'university');
      assertTrue(Array.isArray(telemetry) && telemetry.length >= 3);
    }
  }],
  ['wavesLab resets theta, omega, and history cleanly on theta0Deg change or mode switch', () => {
    const initialHistoryLen = wavesLab.defaultAnimState.history.length;
    const pendState = { ...wavesLab.defaultState, mode: 'pendulum', theta0Deg: 25 };
    const pendRes = wavesLab.compute(pendState);
    let anim = { ...wavesLab.defaultAnimState };
    for (let i = 0; i < 15; i += 1) {
      anim = wavesLab.stepAnimation(anim, pendRes, 0.02);
    }
    assertTrue(anim.history.length > 1);
    assertEqual(wavesLab.defaultAnimState.history.length, initialHistoryLen);

    // Changing theta0Deg resets pendulum angle, velocity, and history.
    const changedState = { ...pendState, theta0Deg: 45 };
    const changedRes = wavesLab.compute(changedState);
    const resetAnim = wavesLab.stepAnimation(anim, changedRes, 0);
    assertNear(resetAnim.theta, (45 * Math.PI) / 180, 1e-6);
    assertNear(resetAnim.omega, 0, 1e-6);
    assertEqual(resetAnim.history.length, 1);

    // Switching to wave and back to pendulum resets history cleanly.
    const waveRes = wavesLab.compute({ ...wavesLab.defaultState, mode: 'wave' });
    const waveAnim = wavesLab.stepAnimation(resetAnim, waveRes, 0.05);
    assertTrue(waveAnim.waveTime > 0);
    const backAnim = wavesLab.stepAnimation(waveAnim, pendRes, 0);
    assertNear(backAnim.theta, (25 * Math.PI) / 180, 1e-6);
    assertNear(backAnim.omega, 0, 1e-6);
    assertEqual(backAnim.history.length, 1);
  }],
  ['renderWavesLab renders pendulum and wave modes headlessly without errors', () => {
    const pendMock = createMockCanvas(640, 400);
    const pendState = { ...wavesLab.defaultState, mode: 'pendulum', theta0Deg: 30 };
    const pendRes = wavesLab.compute(pendState);
    let anim = { ...wavesLab.defaultAnimState };
    for (let i = 0; i < 10; i += 1) {
      anim = wavesLab.stepAnimation(anim, pendRes, 0.02);
    }
    wavesLab.render(pendMock.canvas, pendState, pendRes, anim);
    assertTrue(pendMock.getPathsCount() > 5);
    assertTrue(pendMock.texts.some((t) => t.text.includes('θ(t)')));
    assertTrue(pendMock.texts.some((t) => t.text.includes('T =')));

    const waveMock = createMockCanvas(640, 400);
    const waveState = { ...wavesLab.defaultState, mode: 'wave', frequency: 2.0, amplitude: 40, speed: 120 };
    const waveRes = wavesLab.compute(waveState);
    wavesLab.render(waveMock.canvas, waveState, waveRes, { ...wavesLab.defaultAnimState, mode: 'wave', waveTime: 0.25 });
    assertTrue(waveMock.getArcsCount() >= 12);
    assertTrue(waveMock.texts.some((t) => t.text.includes('λ =')));
    assertTrue(waveMock.texts.some((t) => t.text.includes('A =')));
  }],
  ['renderWavesLab stays in bounds on mobile 300x225 and handles 120 < lambda <= 240 without false >240 label', () => {
    // Mobile pendulum with max L=4.0 at theta=0 must keep bob strictly above lower theta(t) plot box
    const mobPend = createMockCanvas(300, 225);
    const maxLState = { ...wavesLab.defaultState, mode: 'pendulum', L: 4.0, theta0Deg: 25 };
    const maxLRes = wavesLab.compute(maxLState);
    wavesLab.render(mobPend.canvas, maxLState, maxLRes, {
      mode: 'pendulum',
      theta0Deg: 25,
      theta: 0,
      omega: 0,
      t: 0,
      history: [{ t: 0, theta: 0 }],
    });
    for (const t of mobPend.texts) {
      assertTrue(t.x >= 0 && t.x <= 300, `pendulum text x out of bounds: ${t.text} at ${t.x}`);
      assertTrue(t.y >= 0 && t.y <= 225, `pendulum text y out of bounds: ${t.text} at ${t.y}`);
    }
    const plotBox = mobPend.boxes.find((b) => b.w >= 120 && b.h >= 40 && b.y > 100);
    const bobArc = mobPend.arcs.find((a) => a.r >= 10);
    assertTrue(Boolean(plotBox) && Boolean(bobArc), 'expected plot box and bob arc on mobile pendulum');
    assertTrue(bobArc.y + bobArc.r < plotBox.y, `bob bottom (${bobArc.y + bobArc.r}) entered plotY (${plotBox.y})`);

    // Wavelength 180 cm (<= 240 cm) must never show (> สเกลจอ 240 cm) at any waveTime
    for (const [w, h] of [[640, 400], [300, 225]]) {
      for (const wt of [0, 0.25, 0.5, 0.75]) {
        const mock = createMockCanvas(w, h);
        const w180State = { ...wavesLab.defaultState, mode: 'wave', frequency: 1.0, amplitude: 40, speed: 180 };
        const w180Res = wavesLab.compute(w180State);
        wavesLab.render(mock.canvas, w180State, w180Res, { ...wavesLab.defaultAnimState, mode: 'wave', waveTime: wt });
        assertTrue(!mock.texts.some((t) => t.text.includes('> สเกลจอ')), `false >240 label at wt=${wt}`);
        assertTrue(mock.texts.some((t) => t.text.includes('λ = 180.0 cm')));
        for (const t of mock.texts) {
          assertTrue(t.x >= 0 && t.x <= w, `wave text x out of bounds (${w}x${h}): ${t.text} at ${t.x}`);
          assertTrue(t.y >= 0 && t.y <= h, `wave text y out of bounds (${w}x${h}): ${t.text} at ${t.y}`);
        }
      }

      // Wavelength 300 cm (> 240 cm) should show (> สเกลจอ 240 cm)
      const mock300 = createMockCanvas(w, h);
      const w300State = { ...wavesLab.defaultState, mode: 'wave', frequency: 0.8, amplitude: 40, speed: 240 };
      const w300Res = wavesLab.compute(w300State);
      wavesLab.render(mock300.canvas, w300State, w300Res, { ...wavesLab.defaultAnimState, mode: 'wave', waveTime: 0 });
      assertTrue(mock300.texts.some((t) => t.text.includes('> สเกลจอ 240 cm')));
    }
  }],
]);
