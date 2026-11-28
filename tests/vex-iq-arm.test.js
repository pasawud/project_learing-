// tests/vex-iq-arm.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeVexArm, stepVexArm } from '../src/labs/vex-iq-arm/physics.js';
import { vexIqArmLab } from '../src/labs/vex-iq-arm/index.js';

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
      texts.push({ text: String(text), x, y });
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

runSuite('VEX IQ Arm Physics', [
  ['heavy long arm (18 pitch, 450g, 0 deg, 12T->36T) stalls at 0 rubber bands', () => {
    const res = computeVexArm({
      armMotors: 1,
      driverTeeth: 12,
      drivenTeeth: 36,
      armPitch: 18,
      payloadGrams: 450,
      rubberBands: 0,
      armAngleDeg: 0,
    });
    assertNear(res.ratio, 3, 1e-6);
    assertTrue(res.motorLoadFraction > 0.85, `expected stall > 0.85, got ${res.motorLoadFraction}`);
    assertTrue(!res.canHold);
    assertTrue(!res.isOverBanded);
  }],
  ['adding 4 rubber bands reduces motor load <= 0.35 while keeping netRequiredTorque >= 0', () => {
    const res = computeVexArm({
      armMotors: 1,
      driverTeeth: 12,
      drivenTeeth: 36,
      armPitch: 18,
      payloadGrams: 450,
      rubberBands: 4,
      armAngleDeg: 0,
    });
    assertTrue(res.canHold, 'expected arm to hold with 4 rubber bands');
    assertTrue(res.motorLoadFraction <= 0.35, `expected load <= 0.35, got ${res.motorLoadFraction}`);
    assertTrue(res.netRequiredTorqueNm >= 0 && !res.isOverBanded);
  }],
  ['excess rubber bands (6 on light/450g) sets isOverBanded while load remains non-negative', () => {
    const res = computeVexArm({
      armMotors: 1,
      driverTeeth: 12,
      drivenTeeth: 36,
      armPitch: 18,
      payloadGrams: 450,
      rubberBands: 6,
      armAngleDeg: 0,
    });
    assertTrue(res.netRequiredTorqueNm < 0, '6 bands should exceed gravity torque');
    assertTrue(res.isOverBanded);
    assertTrue(res.motorLoadFraction >= 0);
  }],
  ['vertical 90 deg angle zeroes gravity torque and stepVexArm stays finite', () => {
    const vert = computeVexArm({
      armMotors: 1,
      driverTeeth: 12,
      drivenTeeth: 36,
      armPitch: 14,
      payloadGrams: 200,
      rubberBands: 0,
      armAngleDeg: 90,
    });
    assertNear(vert.gravityTorqueNm, 0, 1e-9);
    const next = stepVexArm({ pulsePhase: 0 }, vert, 0.05);
    assertTrue(Number.isFinite(next.pulsePhase) && next.pulsePhase > 0);
  }],
]);

runSuite('VEX IQ Arm Lab Contract', [
  ['iq-arm-challenge passes at 4 or 5 bands and rejects 0 or 6 over-banded', () => {
    assertEqual(vexIqArmLab.id, 'vex-iq-arm');
    assertEqual(vexIqArmLab.category, 'vex-iq');
    const ch = vexIqArmLab.presets.find((p) => p.isChallenge);
    assertTrue(Boolean(ch));

    assertTrue(!vexIqArmLab.getChallengeStatus(ch.params, vexIqArmLab.compute(ch.params), ch));

    for (const bands of [4, 5]) {
      const st = { ...ch.params, rubberBands: bands };
      assertTrue(
        vexIqArmLab.getChallengeStatus(st, vexIqArmLab.compute(st), ch),
        `expected ${bands} bands to pass`,
      );
    }

    const overState = { ...ch.params, rubberBands: 6 };
    assertTrue(
      !vexIqArmLab.getChallengeStatus(overState, vexIqArmLab.compute(overState), ch),
      'expected 6 bands (over-banded) to be rejected',
    );

    for (const tier of ['elementary', 'highschool', 'university']) {
      const k = vexIqArmLab.getKnowledge(ch.params, vexIqArmLab.compute(ch.params), tier);
      assertTrue(Boolean(k.title) && Boolean(k.summary) && k.formulas.length > 0);
    }
  }],
  ['renderVexArm stays inside bounds on desktop 640x400 and mobile 300x225', () => {
    for (const [w, h] of [[640, 400], [300, 225]]) {
      const mock = createMockCanvas(w, h);
      const st = { ...vexIqArmLab.defaultState, rubberBands: 4, armAngleDeg: 25 };
      const res = vexIqArmLab.compute(st);
      vexIqArmLab.render(mock.canvas, st, res, vexIqArmLab.defaultAnimState);
      assertTrue(mock.getPathsCount() > 3);
      assertTrue(mock.getArcsCount() >= 2);
      for (const t of mock.texts) {
        assertTrue(t.x >= 0 && t.x <= w, `text x out of bounds (${w}x${h}): ${t.text} at ${t.x}`);
        assertTrue(t.y >= 0 && t.y <= h, `text y out of bounds (${w}x${h}): ${t.text} at ${t.y}`);
      }
    }
  }],
]);
