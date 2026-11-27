// tests/hydraulics.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { FLUIDS, computeHydraulics, stepHydraulicsAnimation } from '../src/labs/hydraulics/physics.js';
import { hydraulicsLab } from '../src/labs/hydraulics/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const points = [];
  const noop = () => {};
  const recordPt = (x, y) => {
    points.push({ x, y });
  };
  const ctx = {
    setTransform: noop,
    clearRect: noop,
    fillRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: noop,
    moveTo: recordPt,
    lineTo: recordPt,
    closePath: noop,
    arc: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    strokeRect: noop,
    clip: noop,
    setLineDash: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: (str) => ({ width: String(str ?? '').length * 6.5 }),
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
    globalAlpha: 1,
  };
  return {
    texts,
    points,
    canvas: {
      clientWidth: width,
      clientHeight: height,
      width,
      height,
      getContext: () => ctx,
    },
  };
}

runSuite('Hydraulics Physics', [
  ['doubling d2 quadruples output force F2 and reduces stroke dx2 to 1/4', () => {
    const base = computeHydraulics({ F1: 50, d1: 4, d2: 8, dx1: 8, fluid: 'oil' });
    const doubled = computeHydraulics({ F1: 50, d1: 4, d2: 16, dx1: 8, fluid: 'oil' });
    assertNear(base.mechanicalAdvantage, 4, 1e-6);
    assertNear(doubled.mechanicalAdvantage, 16, 1e-6);
    assertNear(doubled.F2, base.F2 * 4, 1e-6);
    assertNear(doubled.dx2, base.dx2 / 4, 1e-6);
  }],
  ['work conservation W1 == W2 holds across fluids and diameters', () => {
    const res = computeHydraulics({ F1: 80, d1: 2, d2: 20, dx1: 8, fluid: 'glycerin' });
    assertNear(res.F2, 8000, 1e-5);
    assertNear(res.dx2, 0.08, 1e-6);
    assertNear(res.workIn, res.workOut, 1e-9);
  }],
  ['equal diameters d1 == d2 give 1:1 force and stroke', () => {
    const res = computeHydraulics({ F1: 50, d1: 6, d2: 6, dx1: 5, fluid: 'water' });
    assertNear(res.F2, 50, 1e-6);
    assertNear(res.dx2, 5, 1e-6);
  }],
  ['university hydrostatic head comparison uses fluid density and stroke difference', () => {
    const water = computeHydraulics({ F1: 50, d1: 4, d2: 16, dx1: 5, fluid: 'water' });
    const glyc = computeHydraulics({ F1: 50, d1: 4, d2: 16, dx1: 5, fluid: 'glycerin' });
    assertTrue(glyc.hydrostaticDiffPa > water.hydrostaticDiffPa);
    assertNear(water.F2, glyc.F2, 1e-9);
    assertNear(water.deltaH, (5 + 5 / 16) / 100, 1e-9);
    assertNear(water.hydrostaticDiffPa, FLUIDS.water.density * 9.81 * water.deltaH, 1e-6);
  }],
  ['clamps out-of-range inputs and falls back safely on unknown fluid', () => {
    const res = computeHydraulics({ F1: -20, d1: 0.5, d2: 100, dx1: 50, fluid: 'mercury' });
    assertEqual(res.F1, 10);
    assertEqual(res.d1, 2);
    assertEqual(res.d2, 30);
    assertEqual(res.dx1, 10);
    assertTrue(Boolean(res.fluidInfo && res.fluidInfo.density > 0));
    assertNear(res.pressurePa, res.pressureKPa * 1000, 1e-6);
  }],
  ['stepHydraulicsAnimation advances phase continuously with bounded strokeFactor', () => {
    let anim = { phase: 0, strokeFactor: 0 };
    for (let i = 0; i < 120; i += 1) {
      anim = stepHydraulicsAnimation(anim, {}, 1 / 30);
      assertTrue(Number.isFinite(anim.phase) && Number.isFinite(anim.strokeFactor));
      assertTrue(anim.strokeFactor >= 0 && anim.strokeFactor <= 1);
    }
  }],
]);

runSuite('Hydraulics Lab Contract', [
  ['hydraulicsLab exposes metadata, 3+ presets with challenge, and 3-tier knowledge', () => {
    assertEqual(hydraulicsLab.id, 'hydraulics');
    assertEqual(hydraulicsLab.category, 'engineering');
    assertTrue(hydraulicsLab.presets.length >= 3);

    const keys = hydraulicsLab.controlsSchema.map((c) => c.key);
    for (const k of ['F1', 'd1', 'd2', 'dx1', 'fluid']) {
      assertTrue(keys.includes(k), `missing control ${k}`);
    }

    const challenge = hydraulicsLab.presets.find((p) => p.isChallenge);
    assertTrue(Boolean(challenge), 'missing challenge preset');

    const startState = { ...hydraulicsLab.defaultState, ...challenge.params };
    const startResult = hydraulicsLab.compute(startState);
    assertEqual(hydraulicsLab.getChallengeStatus(startState, startResult, challenge), false);

    // Passing condition: F1 = 50 N and F2 >= 800 N (d2/d1 >= 4)
    const passState = { ...hydraulicsLab.defaultState, F1: 50, d1: 4, d2: 16 };
    const passResult = hydraulicsLab.compute(passState);
    assertEqual(hydraulicsLab.getChallengeStatus(passState, passResult, challenge), true);

    // Must fail if F1 is raised to 100 N even if F2 >= 800 N
    const cheatState = { ...hydraulicsLab.defaultState, F1: 100, d1: 4, d2: 12 };
    const cheatResult = hydraulicsLab.compute(cheatState);
    assertEqual(hydraulicsLab.getChallengeStatus(cheatState, cheatResult, challenge), false);

    for (const tier of ['elementary', 'highschool', 'university']) {
      const k = hydraulicsLab.getKnowledge(passState, passResult, tier);
      assertTrue(Boolean(k.title) && Boolean(k.summary));
      assertTrue(Array.isArray(k.formulas) && k.formulas.length > 0);
    }

    const uniTelemetry = hydraulicsLab.getTelemetry(passState, passResult, 'university');
    assertTrue(Array.isArray(uniTelemetry) && uniTelemetry.length >= 4);
    assertTrue(uniTelemetry.some((item) => item.label.includes('ΔP_h') || item.label.includes('ความดันสถิต')));
  }],
  ['renderHydraulicsLab draws cylinders, pressure gauge, vectors, and keeps text inside viewport', () => {
    const cases = [
      { F1: 50, d1: 4, d2: 16, dx1: 5, fluid: 'oil' },
      { F1: 80, d1: 2, d2: 30, dx1: 10, fluid: 'glycerin' },
      { F1: 120, d1: 10, d2: 6, dx1: 2, fluid: 'water' },
    ];
    for (const [w, h] of [[640, 400], [300, 225]]) {
      for (const params of cases) {
        const mock = createMockCanvas(w, h);
        const res = hydraulicsLab.compute(params);
        hydraulicsLab.render(mock.canvas, params, res, hydraulicsLab.defaultAnimState);
        assertTrue(mock.texts.some((t) => t.text.includes('F₁') || t.text.includes('F1')));
        assertTrue(mock.texts.some((t) => t.text.includes('F₂') || t.text.includes('F2')));
        assertTrue(mock.texts.some((t) => t.text.includes('kPa')));
        for (const t of mock.texts) {
          assertTrue(t.x >= 0 && t.x <= w, `label x out of bounds (${w}x${h}): ${t.text} at ${t.x}`);
          assertTrue(t.y >= 0 && t.y <= h, `label y out of bounds (${w}x${h}): ${t.text} at ${t.y}`);
        }
        for (const pt of mock.points) {
          assertTrue(pt.x >= 0 && pt.x <= w + 0.5, `point x out of bounds (${w}x${h}): ${pt.x}`);
          assertTrue(pt.y >= 0 && pt.y <= h + 0.5, `point y out of bounds (${w}x${h}): ${pt.y}`);
        }
      }
    }
  }],
]);
