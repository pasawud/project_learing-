// tests/gears.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeGearTrain, stepGearAngles } from '../src/labs/gears/physics.js';
import { gearsLab } from '../src/labs/gears/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  let pathsCount = 0;
  let arcsCount = 0;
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
    arc: () => {
      arcsCount += 1;
    },
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    setLineDash: noop,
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
    getPathsCount: () => pathsCount,
    getArcsCount: () => arcsCount,
    canvas: {
      clientWidth: width,
      clientHeight: height,
      width,
      height,
      getContext: () => ctx,
    },
  };
}

runSuite('Gears Physics', [
  ['2-gear 16->32 halves speed, reverses direction, doubles ideal torque', () => {
    const res = computeGearTrain({ mode: '2-gear', N1: 16, N2: 32, NIdler: 20, omega1: 60, torque1: 10, efficiency: 100 });
    assertNear(res.ratio, 2.0, 1e-6);
    assertNear(res.omega2, -30, 1e-6);
    assertNear(res.torque2, 20, 1e-6);
    assertNear(res.powerIn, res.powerOut, 1e-6);
  }],
  ['3-gear-idler preserves input direction and ratio N2/N1 regardless of NIdler', () => {
    const res = computeGearTrain({ mode: '3-gear-idler', N1: 16, N2: 32, NIdler: 24, omega1: 60, torque1: 10, efficiency: 100 });
    assertNear(res.ratio, 2.0, 1e-6);
    assertNear(res.omega2, 30, 1e-6);
    assertNear(res.omegaIdler, -40, 1e-6);
  }],
  ['efficiency reduces output torque and power linearly without altering speed', () => {
    const res = computeGearTrain({ mode: '2-gear', N1: 10, N2: 40, NIdler: 20, omega1: 100, torque1: 10, efficiency: 80 });
    assertNear(res.omega2, -25, 1e-6);
    assertNear(res.torque2, 32, 1e-6);
    assertNear(res.powerOut, res.powerIn * 0.8, 1e-6);
  }],
  ['zero and negative input speeds produce finite outputs with proper signs', () => {
    const zero = computeGearTrain({ mode: '2-gear', N1: 8, N2: 48, NIdler: 20, omega1: 0, torque1: 10, efficiency: 95 });
    assertEqual(zero.omega2, 0);
    assertTrue(Number.isFinite(zero.powerIn) && Number.isFinite(zero.powerOut));
    const neg = computeGearTrain({ mode: '2-gear', N1: 16, N2: 32, NIdler: 20, omega1: -120, torque1: 10, efficiency: 100 });
    assertNear(neg.omega2, 60, 1e-6);
  }],
  ['stepGearAngles advances phases consistently with meshing ratio', () => {
    const res = computeGearTrain({ mode: '2-gear', N1: 16, N2: 32, NIdler: 20, omega1: 60, torque1: 10, efficiency: 100 });
    const next = stepGearAngles({ phi1: 0, phiIdler: 0, phi2: 0 }, res, 0.25);
    assertNear(next.phi1, Math.PI / 2, 1e-6);
    assertNear(next.phi2, -Math.PI / 4, 1e-6);
  }],
  ['clamps out-of-range tooth counts and efficiency safely', () => {
    const res = computeGearTrain({ mode: '3-gear-idler', N1: 2, N2: 100, NIdler: 1, omega1: 60, torque1: 10, efficiency: 10 });
    // N1 clamped to 8, N2 clamped to 48, NIdler clamped to 8, efficiency clamped to 50%
    assertNear(res.ratio, 6.0, 1e-6);
    assertNear(res.efficiency, 50, 1e-6);
    assertNear(res.torque2, 30, 1e-6);
    assertNear(res.omegaIdler, -60, 1e-6);
    assertNear(res.pitchVelocityRatio, 1.0, 1e-6);
  }],
  ['stepGearAngles advances idler phase in 3-gear-idler mode continuously', () => {
    const res = computeGearTrain({ mode: '3-gear-idler', N1: 16, N2: 32, NIdler: 24, omega1: 60, torque1: 10, efficiency: 100 });
    const next = stepGearAngles({ phi1: 0, phiIdler: 0, phi2: 0 }, res, 0.25);
    assertNear(next.phi1, Math.PI / 2, 1e-6);
    assertNear(next.phiIdler, -Math.PI / 3, 1e-6);
    assertNear(next.phi2, Math.PI / 4, 1e-6);
  }],
  ['stepGearAngles advances continuously past 2*PI without snapping derived phases', () => {
    const res = computeGearTrain({ mode: '3-gear-idler', N1: 16, NIdler: 20, N2: 32, omega1: 60, torque1: 10, efficiency: 95 });
    let angles = { phi1: 0, phiIdler: 0, phi2: 0 };
    // Step 1.25 s (75 steps of 1/60s) -> 1.25 revolutions of driver (2.5*PI)
    const dt = 1 / 60;
    let prevDerived2 = 0;
    let prevDerivedIdler = 0;
    for (let i = 0; i < 75; i += 1) {
      angles = stepGearAngles(angles, res, dt);
      const derivedIdler = angles.phi1 * (res.N1 / res.NIdler);
      const derived2 = angles.phi1 * (res.N1 / res.N2);
      assertTrue(Math.abs(derivedIdler - prevDerivedIdler) < 0.2, 'idler phase jumped');
      assertTrue(Math.abs(derived2 - prevDerived2) < 0.2, 'driven phase jumped');
      prevDerivedIdler = derivedIdler;
      prevDerived2 = derived2;
    }
    assertNear(angles.phi1, 2.5 * Math.PI, 1e-6);
    assertNear(angles.phi1 * (res.N1 / res.N2), 1.25 * Math.PI, 1e-6);
    assertNear(angles.phi2, 1.25 * Math.PI, 1e-6);
  }],
]);

runSuite('Gears Lab Contract', [
  ['gearsLab exposes metadata, 4 presets with challenge, and 3-tier knowledge', () => {
    assertEqual(gearsLab.id, 'gears');
    assertEqual(gearsLab.category, 'engineering');
    assertTrue(gearsLab.presets.length >= 4);
    const challenge = gearsLab.presets.find((p) => p.isChallenge);
    assertTrue(Boolean(challenge));

    const baseState = { ...gearsLab.defaultState };
    const baseResult = gearsLab.compute(baseState);
    assertEqual(gearsLab.getChallengeStatus(baseState, baseResult, challenge), false);

    const passingState = { ...gearsLab.defaultState, mode: '3-gear-idler', N1: 12, N2: 40, torque1: 10, efficiency: 95, omega1: 60 };
    const passingResult = gearsLab.compute(passingState);
    assertEqual(gearsLab.getChallengeStatus(passingState, passingResult, challenge), true);

    for (const tier of ['elementary', 'highschool', 'university']) {
      const k = gearsLab.getKnowledge(baseState, baseResult, tier);
      assertTrue(Boolean(k.title) && Boolean(k.summary));
      assertTrue(Array.isArray(k.formulas) && k.formulas.length > 0);
    }
    const telemetry = gearsLab.getTelemetry(baseState, baseResult, 'university');
    assertTrue(Array.isArray(telemetry) && telemetry.length >= 4);
  }],
  ['getGearsKnowledge university note formats negative omega2 without +- sign', () => {
    const state = { ...gearsLab.defaultState, mode: '3-gear-idler', N1: 16, NIdler: 20, N2: 32, omega1: -60 };
    const result = gearsLab.compute(state);
    const k = gearsLab.getKnowledge(state, result, 'university');
    assertTrue(!k.note.includes('+-'), `note should not contain "+-": ${k.note}`);
    assertTrue(k.note.includes('-30.0 RPM'), `note should contain "-30.0 RPM": ${k.note}`);
  }],
  ['renderGearTrain renders desktop and mobile 300x225 cleanly and avoids small-tooth idler label overlap', () => {
    const cases = [
      { width: 640, height: 400, state: { ...gearsLab.defaultState, mode: '2-gear' } },
      { width: 300, height: 225, state: { ...gearsLab.defaultState, mode: '2-gear' } },
      { width: 640, height: 400, state: { ...gearsLab.defaultState, mode: '3-gear-idler', N1: 8, NIdler: 8, N2: 48 } },
      { width: 360, height: 270, state: { ...gearsLab.defaultState, mode: '3-gear-idler', N1: 8, NIdler: 8, N2: 48 } },
      { width: 300, height: 225, state: { ...gearsLab.defaultState, mode: '3-gear-idler', N1: 8, NIdler: 8, N2: 48 } },
      { width: 300, height: 225, state: { ...gearsLab.defaultState, mode: '3-gear-idler', N1: 16, NIdler: 40, N2: 32 } },
    ];
    for (const c of cases) {
      const mock = createMockCanvas(c.width, c.height);
      const res = gearsLab.compute(c.state);
      gearsLab.render(mock.canvas, c.state, res, gearsLab.defaultAnimState);
      assertTrue(mock.getPathsCount() > 4);
      assertTrue(mock.getArcsCount() >= 2);
      for (const t of mock.texts) {
        assertTrue(t.x >= 0 && t.x <= c.width, `text x out of bounds (${c.width}x${c.height}): ${t.text} at ${t.x}`);
        assertTrue(t.y >= 0 && t.y <= c.height, `text y out of bounds (${c.width}x${c.height}): ${t.text} at ${t.y}`);
      }
      if (c.state.mode === '3-gear-idler') {
        const driverLabel = mock.texts.find((t) => t.text.includes('ต้นกำลัง'));
        const idlerLabel = mock.texts.find((t) => t.text.includes('เฟืองกลาง'));
        const drivenLabel = mock.texts.find((t) => t.text.includes('เฟืองตาม'));
        assertTrue(Boolean(driverLabel && idlerLabel && drivenLabel), 'missing 3-gear labels');
        assertTrue(
          Math.abs(idlerLabel.y - driverLabel.y) >= 24,
          `idler label overlapped vertically on ${c.width}x${c.height} (y=${idlerLabel.y} vs ${driverLabel.y})`,
        );
        if (c.width === 360 && c.height === 270) {
          assertTrue(driverLabel.y >= 220, `360x270 label clamped too high onto teeth: y=${driverLabel.y}`);
        }
      }
    }
  }],
]);
