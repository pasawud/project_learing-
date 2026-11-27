// tests/torque.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeWrenchTorque, computeBalanceBeam, stepBeamMotion } from '../src/labs/torque/physics.js';
import { torqueLab } from '../src/labs/torque/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const noop = () => {};
  const ctx = {
    setTransform: noop,
    clearRect: noop,
    fillRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    arc: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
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
  }],
]);
