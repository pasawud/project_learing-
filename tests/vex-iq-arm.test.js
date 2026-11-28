// tests/vex-iq-arm.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeVexArm, stepVexArm } from '../src/labs/vex-iq-arm/physics.js';
import { vexIqArmLab } from '../src/labs/vex-iq-arm/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const rects = [];
  const arrows = [];
  let clears = 0;
  let pathsCount = 0;
  let arcsCount = 0;
  let lastMove = null;
  const noop = () => {};
  const ctx = {
    setTransform: noop,
    clearRect: () => {
      clears += 1;
    },
    fillRect: (x, y, w, h) => {
      rects.push({ x, y, w, h });
    },
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: () => {
      pathsCount += 1;
    },
    moveTo: (x, y) => {
      lastMove = { x, y };
    },
    lineTo: (x, y) => {
      if (lastMove && ctx.strokeStyle === '#ea580c') {
        arrows.push({ x1: lastMove.x, y1: lastMove.y, x2: x, y2: y });
      }
      lastMove = { x, y };
    },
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
    measureText: (str) => ({ width: String(str ?? '').length * 6.0 }),
    fillText: (text, x, y) => {
      const textStr = String(text);
      const w = textStr.length * 6.0;
      const left = ctx.textAlign === 'center' ? x - w / 2 : ctx.textAlign === 'right' ? x - w : x;
      texts.push({ text: textStr, x, y, left, right: left + w });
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
    rects,
    arrows,
    getClears: () => clears,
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
  ['renderVexArm clears canvas, keeps -20/90 deg arm in bounds, and avoids mobile clipping on 640x400, 360x270, 300x225', () => {
    for (const [w, h] of [[640, 400], [360, 270], [300, 225]]) {
      for (const angle of [-20, 0, 90]) {
        const mock = createMockCanvas(w, h);
        const st = { ...vexIqArmLab.defaultState, armPitch: 20, payloadGrams: 450, rubberBands: 4, armAngleDeg: angle };
        const res = vexIqArmLab.compute(st);
        vexIqArmLab.render(mock.canvas, st, res, vexIqArmLab.defaultAnimState);
        assertTrue(mock.getClears() >= 1, 'must clearRect each render');
        assertTrue(mock.rects.some((r) => r.x === 0 && r.y === 0 && r.w >= w && r.h >= h), 'must fill background');
        assertTrue(mock.getPathsCount() > 3);
        assertTrue(mock.getArcsCount() >= 2);
        for (const t of mock.texts) {
          assertTrue(t.left >= 0 && t.right <= w, `text clipped (${w}x${h}, ${angle}°): "${t.text}" [${t.left.toFixed(1)}..${t.right.toFixed(1)}]`);
          assertTrue(t.y >= 0 && t.y <= h, `text y out of bounds (${w}x${h}, ${angle}°): ${t.text} at ${t.y}`);
        }
        const gaugeTop = h - 48;
        for (const seg of mock.arrows) {
          assertTrue(seg.y1 <= gaugeTop && seg.y2 <= gaugeTop, `arrow enters gauge (${w}x${h}, ${angle}°): y=${seg.y2} > ${gaugeTop}`);
        }
      }
    }
  }],
]);
