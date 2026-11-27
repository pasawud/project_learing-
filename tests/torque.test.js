// tests/torque.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeWrenchTorque, computeBalanceBeam, stepBeamMotion } from '../src/labs/torque/physics.js';
import { torqueLab } from '../src/labs/torque/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const worldPoints = [];
  const stateStack = [];
  let current = { tx: 0, ty: 0, rot: 0 };
  const noop = () => {};
  const toWorld = (x, y) => {
    const cos = Math.cos(current.rot);
    const sin = Math.sin(current.rot);
    return {
      x: current.tx + x * cos - y * sin,
      y: current.ty + x * sin + y * cos,
    };
  };
  const recordPt = (x, y) => {
    const pt = toWorld(x, y);
    worldPoints.push({ x: pt.x, y: pt.y, strokeStyle: ctx.strokeStyle });
  };
  const ctx = {
    setTransform: noop,
    clearRect: noop,
    fillRect: noop,
    save: () => {
      stateStack.push({ ...current });
    },
    restore: () => {
      if (stateStack.length > 0) current = stateStack.pop();
    },
    translate: (dx, dy) => {
      const pt = toWorld(dx, dy);
      current.tx = pt.x;
      current.ty = pt.y;
    },
    rotate: (rad) => {
      current.rot += rad;
    },
    beginPath: noop,
    moveTo: recordPt,
    lineTo: recordPt,
    closePath: noop,
    arc: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    setLineDash: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: (str) => ({ width: String(str ?? '').length * 7 }),
    fillText: (text, x, y) => {
      const widthPx = String(text ?? '').length * 7;
      const pt = toWorld(x, y);
      texts.push({
        text: String(text),
        x: pt.x,
        y: pt.y,
        width: widthPx,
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
    worldPoints,
    canvas: {
      clientWidth: width,
      clientHeight: height,
      width,
      height,
      getContext: () => ctx,
    },
  };
}

runSuite('Torque Physics', [
  ['wrench torque at 90 deg equals r * F', () => {
    const res = computeWrenchTorque({ r: 1.5, F: 40, thetaDeg: 90 });
    assertNear(res.torque, 60, 1e-6);
    assertNear(res.rPerp, 1.5, 1e-6);
    assertNear(res.fPerp, 40, 1e-6);
  }],
  ['wrench torque at 30 deg and 150 deg equals half of 90 deg', () => {
    const r30 = computeWrenchTorque({ r: 1.5, F: 40, thetaDeg: 30 });
    const r150 = computeWrenchTorque({ r: 1.5, F: 40, thetaDeg: 150 });
    assertNear(r30.torque, 30, 1e-6);
    assertNear(r150.torque, 30, 1e-6);
  }],
  ['extreme angles 15 and 165 stay finite and positive', () => {
    const r15 = computeWrenchTorque({ r: 0.2, F: 5, thetaDeg: 15 });
    const r165 = computeWrenchTorque({ r: 3.0, F: 100, thetaDeg: 165 });
    assertTrue(Number.isFinite(r15.torque) && r15.torque > 0);
    assertTrue(Number.isFinite(r165.torque) && r165.torque > 0);
  }],
  ['balance beam detects equilibrium when |netTorque| <= 0.5', () => {
    const eq = computeBalanceBeam({ r1: 1.0, F1: 60, r2: 3.0, F2: 20 });
    assertNear(eq.netTorque, 0, 1e-6);
    assertTrue(eq.isBalanced);
    const boundary = computeBalanceBeam({ r1: 1.0, F1: 60, r2: 2.975, F2: 20 });
    assertNear(boundary.netTorque, 0.5, 1e-6);
    assertTrue(boundary.isBalanced);
    const unbal = computeBalanceBeam({ r1: 1.0, F1: 60, r2: 2.0, F2: 20 });
    assertNear(unbal.netTorque, 20, 1e-6);
    assertTrue(!unbal.isBalanced);
  }],
  ['stepBeamMotion clamps tilt angle within +/-22 degrees', () => {
    let state = { angleRad: 0, angularVel: 0 };
    for (let i = 0; i < 200; i += 1) {
      state = stepBeamMotion(state, 80, 0.02);
    }
    const maxRad = (22 * Math.PI) / 180 + 1e-6;
    assertTrue(Math.abs(state.angleRad) <= maxRad);
    assertTrue(state.angleRad > 0.35, 'positive netTorque should tilt CCW (+angleRad)');

    let negState = { angleRad: 0, angularVel: 0 };
    for (let i = 0; i < 200; i += 1) {
      negState = stepBeamMotion(negState, -80, 0.02);
    }
    assertTrue(Math.abs(negState.angleRad) <= maxRad);
    assertTrue(negState.angleRad < -0.35, 'negative netTorque should tilt CW (-angleRad)');
  }],
  ['stepBeamMotion settles back toward level when netTorque is zero', () => {
    let state = { angleRad: (18 * Math.PI) / 180, angularVel: 0 };
    for (let i = 0; i < 300; i += 1) {
      state = stepBeamMotion(state, 0, 0.02);
    }
    assertNear(state.angleRad, 0, 1e-2);
    assertNear(state.angularVel, 0, 1e-2);
  }],
]);

runSuite('Torque Lab Contract', [
  ['torqueLab exposes metadata, controls, 3+ presets with challenge, and 3-tier knowledge', () => {
    assertEqual(torqueLab.id, 'torque');
    assertEqual(torqueLab.category, 'engineering');
    assertTrue(torqueLab.presets.length >= 3);

    const challenge = torqueLab.presets.find((p) => p.isChallenge);
    assertTrue(Boolean(challenge));

    const startState = { ...torqueLab.defaultState, ...challenge.params };
    const startResult = torqueLab.compute(startState);
    assertEqual(torqueLab.getChallengeStatus(startState, startResult, challenge), false);

    const passState = { mode: 'balance', r1: 1.0, F1: 60, r2: 3.0, F2: 20 };
    const passResult = torqueLab.compute(passState);
    assertEqual(torqueLab.getChallengeStatus(passState, passResult, challenge), true);

    for (const mode of ['wrench', 'balance']) {
      const state = mode === 'wrench'
        ? { ...torqueLab.defaultState, mode: 'wrench' }
        : { ...torqueLab.defaultState, mode: 'balance' };
      const res = torqueLab.compute(state);
      assertEqual(res.mode, mode);

      for (const tier of ['elementary', 'highschool', 'university']) {
        const k = torqueLab.getKnowledge(state, res, tier);
        assertTrue(Boolean(k.title) && Boolean(k.summary));
        assertTrue(Array.isArray(k.formulas) && k.formulas.length > 0);
      }

      const telemetry = torqueLab.getTelemetry(state, res, 'university');
      assertTrue(Array.isArray(telemetry) && telemetry.length >= 3);
    }
  }],
  ['renderTorqueLab keeps r and rPerp labels separated across 15..165 deg and renders balance mode', () => {
    for (const rVal of [0.2, 1.5, 3.0]) {
      for (const thetaDeg of [15, 30, 70, 85, 90, 95, 110, 150, 165]) {
        const mock = createMockCanvas();
        const state = { ...torqueLab.defaultState, mode: 'wrench', r: rVal, F: 40, thetaDeg };
        const res = torqueLab.compute(state);
        torqueLab.render(mock.canvas, state, res, torqueLab.defaultAnimState);

        const rLabel = mock.texts.find((t) => t.text.startsWith('r = '));
        const rPerpLabel = mock.texts.find((t) => t.text.startsWith('r⊥ = '));
        assertTrue(Boolean(rLabel) && Boolean(rPerpLabel), `missing labels at r=${rVal}, theta=${thetaDeg}`);

        const rCenterY = rLabel.baseline === 'top' ? rLabel.y + 6 : rLabel.y;
        const rPerpCenterY = rPerpLabel.baseline === 'bottom'
          ? rPerpLabel.y - 6
          : rPerpLabel.baseline === 'top'
            ? rPerpLabel.y + 6
            : rPerpLabel.y;
        const dy = Math.abs(rCenterY - rPerpCenterY);
        const dx = Math.abs(rLabel.x - rPerpLabel.x);
        assertTrue(dy >= 16 || dx >= 50, `labels overlap at r=${rVal}, theta=${thetaDeg} (dx=${dx}, dy=${dy})`);
      }
    }

    const balMock = createMockCanvas();
    const balState = { mode: 'balance', r1: 1.0, F1: 60, r2: 3.0, F2: 20 };
    const balRes = torqueLab.compute(balState);
    torqueLab.render(balMock.canvas, balState, balRes, { angleRad: 0, angularVel: 0 });
    assertTrue(balMock.texts.some((t) => t.text.includes('สมดุล')));

    const uniKnowledge = torqueLab.getKnowledge(balState, balRes, 'university');
    assertTrue(uniKnowledge.formulas[0].tex.includes('\\ddot{\\theta}'), 'balance university formula should use theta');
    assertTrue(!uniKnowledge.formulas[0].tex.includes('\\ddot{\\alpha}'), 'balance university formula should not use alpha for angle');
  }],
  ['renderTorqueLab keeps balance arrows above ground and mobile 300x225 coords in bounds', () => {
    const tiltRad = (22 * Math.PI) / 180;
    for (const [w, h] of [[640, 400], [300, 225]]) {
      for (const angleRad of [tiltRad, -tiltRad, 0]) {
        const mock = createMockCanvas(w, h);
        const state = { mode: 'balance', r1: 3.0, F1: 100, r2: 3.0, F2: 100 };
        const res = torqueLab.compute(state);
        torqueLab.render(mock.canvas, state, res, { angleRad, angularVel: 0 });
        for (const t of mock.texts) {
          assertTrue(t.x >= 0 && t.x <= w, `balance text x out of bounds (${w}x${h}): ${t.text} at ${t.x}`);
          assertTrue(t.y >= 0 && t.y <= h, `balance text y out of bounds (${w}x${h}): ${t.text} at ${t.y}`);
        }
        const groundY = h - Math.round(Math.min(40, Math.max(24, h * 0.095)));
        for (const pt of mock.worldPoints) {
          assertTrue(pt.x >= 0 && pt.x <= w + 0.5, `balance pt x out of bounds (${w}x${h}): ${pt.x}`);
          assertTrue(pt.y >= 0 && pt.y <= h + 0.5, `balance pt y out of bounds (${w}x${h}): ${pt.y}`);
          if (pt.strokeStyle === '#4f46e5' || pt.strokeStyle === '#ea580c') {
            assertTrue(pt.y < groundY, `balance force arrow/marker pierced groundY (${groundY}): ${pt.y}`);
          }
        }
      }

      for (const params of [
        { r: 3.0, F: 100, thetaDeg: 90 },
        { r: 3.0, F: 100, thetaDeg: 15 },
        { r: 0.2, F: 40, thetaDeg: 165 },
      ]) {
        const mock = createMockCanvas(w, h);
        const state = { ...torqueLab.defaultState, mode: 'wrench', ...params };
        const res = torqueLab.compute(state);
        torqueLab.render(mock.canvas, state, res, torqueLab.defaultAnimState);
        for (const t of mock.texts) {
          assertTrue(t.x >= 0 && t.x <= w, `wrench text x out of bounds (${w}x${h}): ${t.text} at ${t.x}`);
          assertTrue(t.y >= 0 && t.y <= h, `wrench text y out of bounds (${w}x${h}): ${t.text} at ${t.y}`);
        }
        const tauLabel = mock.texts.find((t) => t.text.startsWith('τ = '));
        assertTrue(Boolean(tauLabel), 'missing tau label');
        const leftEdge = tauLabel.align === 'right' ? tauLabel.x - tauLabel.width : tauLabel.x;
        assertTrue(leftEdge >= 12, `tau label left-clipped on ${w}x${h}: leftEdge=${leftEdge}`);
      }
    }
  }],
]);
