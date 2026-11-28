// tests/vex-iq-drivetrain.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeVexDrivetrain, stepVexDrivetrain } from '../src/labs/vex-iq-drivetrain/physics.js';
import { vexIqDrivetrainLab } from '../src/labs/vex-iq-drivetrain/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const rects = [];
  let clears = 0;
  let pathsCount = 0;
  let arcsCount = 0;
  const stack = [];
  let state = { tx: 0, ty: 0, rot: 0 };
  const noop = () => {};
  const ctx = {
    setTransform: noop,
    clearRect: () => {
      clears += 1;
    },
    fillRect: (x, y, w, h) => {
      rects.push({ x, y, w, h });
    },
    save: () => {
      stack.push({ ...state });
    },
    restore: () => {
      if (stack.length > 0) state = stack.pop();
    },
    translate: (dx, dy) => {
      const cos = Math.cos(state.rot);
      const sin = Math.sin(state.rot);
      state.tx += dx * cos - dy * sin;
      state.ty += dx * sin + dy * cos;
    },
    rotate: (rad) => {
      state.rot += rad;
    },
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
    measureText: (str) => ({ width: String(str ?? '').length * 6.0 }),
    fillText: (text, x, y) => {
      const cos = Math.cos(state.rot);
      const sin = Math.sin(state.rot);
      const wx = state.tx + x * cos - y * sin;
      const wy = state.ty + x * sin + y * cos;
      const textStr = String(text);
      const w = textStr.length * 6.0;
      const left = ctx.textAlign === 'center' ? wx - w / 2 : ctx.textAlign === 'right' ? wx - w : wx;
      const right = left + w;
      texts.push({ text: textStr, x: wx, y: wy, left, right });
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

runSuite('VEX IQ Drivetrain Physics', [
  ['1:1 vs 1:3 reduction triples push force and cuts linear speed to 1/3', () => {
    const direct = computeVexDrivetrain({
      driveMotors: 2,
      driverTeeth: 36,
      drivenTeeth: 36,
      wheelType: '200mm',
      robotMassKg: 1.5,
      rampDeg: 0,
    });
    const torque3 = computeVexDrivetrain({
      driveMotors: 2,
      driverTeeth: 12,
      drivenTeeth: 36,
      wheelType: '200mm',
      robotMassKg: 1.5,
      rampDeg: 0,
    });
    assertNear(direct.ratio, 1.0, 1e-6);
    assertNear(direct.wheelRpm, 120, 1e-6);
    assertNear(direct.linearSpeedMs, 0.4, 1e-6);
    assertNear(torque3.ratio, 3.0, 1e-6);
    assertNear(torque3.linearSpeedMs, direct.linearSpeedMs / 3, 1e-6);
    assertNear(torque3.maxPushForceN, direct.maxPushForceN * 3, 1e-6);
  }],
  ['4-motor drivetrain halves per-motor load fraction compared to 2-motor', () => {
    const two = computeVexDrivetrain({
      driveMotors: 2,
      driverTeeth: 36,
      drivenTeeth: 36,
      wheelType: '250mm',
      robotMassKg: 2.5,
      rampDeg: 15,
    });
    const four = computeVexDrivetrain({
      driveMotors: 4,
      driverTeeth: 36,
      drivenTeeth: 36,
      wheelType: '250mm',
      robotMassKg: 2.5,
      rampDeg: 15,
    });
    assertNear(four.loadFraction, two.loadFraction / 2, 1e-6);
    assertNear(four.maxPushForceN, two.maxPushForceN * 2, 1e-6);
  }],
  ['steep 20 deg ramp with 2.5kg and 250mm wheel exceeds 0.35 load at 1:1 but passes at 12T->36T', () => {
    const direct = computeVexDrivetrain({
      driveMotors: 2,
      driverTeeth: 36,
      drivenTeeth: 36,
      wheelType: '250mm',
      robotMassKg: 2.5,
      rampDeg: 20,
    });
    const gearedDown = computeVexDrivetrain({
      driveMotors: 2,
      driverTeeth: 12,
      drivenTeeth: 36,
      wheelType: '250mm',
      robotMassKg: 2.5,
      rampDeg: 20,
    });
    assertTrue(direct.loadFraction > 0.35, `expected 1:1 load > 0.35, got ${direct.loadFraction}`);
    assertTrue(gearedDown.canClimb && gearedDown.loadFraction <= 0.35, `expected 12:36 load <= 0.35, got ${gearedDown.loadFraction}`);
    assertEqual(gearedDown.loadZone, 'safe');
  }],
  ['extreme gear ratios and flat/max ramp produce finite outputs and clean animation step', () => {
    const overdrive = computeVexDrivetrain({
      driveMotors: 2,
      driverTeeth: 60,
      drivenTeeth: 12,
      wheelType: '250mm',
      robotMassKg: 3.5,
      rampDeg: 25,
    });
    assertTrue(Number.isFinite(overdrive.linearSpeedMs) && overdrive.linearSpeedMs > 0);
    assertTrue(Number.isFinite(overdrive.sprint2mTimeS) && overdrive.sprint2mTimeS > 0);
    assertEqual(overdrive.loadZone, 'overload');
    assertTrue(!overdrive.canClimb);

    const next = stepVexDrivetrain({ driverAngle: 0, wheelAngle: 0, scrollOffset: 0 }, overdrive, 0.1);
    assertTrue(Number.isFinite(next.driverAngle) && next.driverAngle > 0);
    assertTrue(Number.isFinite(next.wheelAngle) && next.wheelAngle > next.driverAngle);
  }],
]);

runSuite('VEX IQ Drivetrain Lab Contract', [
  ['vexIqDrivetrainLab exposes metadata, 4 presets with challenge, and 3-tier knowledge', () => {
    assertEqual(vexIqDrivetrainLab.id, 'vex-iq-drivetrain');
    assertEqual(vexIqDrivetrainLab.category, 'vex-iq');
    const ch = vexIqDrivetrainLab.presets.find((p) => p.isChallenge);
    assertTrue(Boolean(ch), 'missing challenge preset');

    const failRes = vexIqDrivetrainLab.compute(ch.params);
    assertTrue(!vexIqDrivetrainLab.getChallengeStatus(ch.params, failRes, ch));

    const passState = { ...ch.params, driverTeeth: 12, drivenTeeth: 36 };
    const passRes = vexIqDrivetrainLab.compute(passState);
    assertTrue(vexIqDrivetrainLab.getChallengeStatus(passState, passRes, ch));

    const cheatState = { ...passState, driveMotors: 4 };
    const cheatRes = vexIqDrivetrainLab.compute(cheatState);
    assertTrue(!vexIqDrivetrainLab.getChallengeStatus(cheatState, cheatRes, ch));

    for (const tier of ['elementary', 'highschool', 'university']) {
      const k = vexIqDrivetrainLab.getKnowledge(passState, passRes, tier);
      assertTrue(Boolean(k.title) && Boolean(k.summary) && k.formulas.length > 0);
    }
  }],
  ['renderVexDrivetrain clears canvas, avoids overlaps, and fits bounds on 640x400, 360x270, and 300x225', () => {
    for (const [w, h] of [[640, 400], [360, 270], [300, 225]]) {
      const mock = createMockCanvas(w, h);
      const st = { ...vexIqDrivetrainLab.defaultState, driverTeeth: 60, drivenTeeth: 12, rampDeg: 25 };
      const res = vexIqDrivetrainLab.compute(st);
      vexIqDrivetrainLab.render(mock.canvas, st, res, vexIqDrivetrainLab.defaultAnimState);
      assertTrue(mock.getClears() >= 1, 'must clearRect each render');
      assertTrue(mock.rects.some((r) => r.x === 0 && r.y === 0 && r.w >= w && r.h >= h), 'must fill background');
      assertTrue(mock.getPathsCount() > 3);
      assertTrue(mock.getArcsCount() >= 2);
      for (const t of mock.texts) {
        assertTrue(t.left >= 0 && t.right <= w, `text clipped horizontally (${w}x${h}): "${t.text}" [${t.left.toFixed(1)}..${t.right.toFixed(1)}]`);
        assertTrue(t.y >= 0 && t.y <= h, `text y out of bounds (${w}x${h}): ${t.text} at ${t.y}`);
      }
      const fPush = mock.texts.find((t) => t.text.includes('F_push'));
      const fReq = mock.texts.find((t) => t.text.includes('F_req'));
      assertTrue(Boolean(fPush && fReq));
      const sameRow = Math.abs(fPush.y - fReq.y) < 12;
      const horizOverlap = !(fPush.right + 4 <= fReq.left || fReq.right + 4 <= fPush.left);
      assertTrue(!(sameRow && horizOverlap), `F_push and F_req overlap on ${w}x${h}`);
    }
  }],
]);
