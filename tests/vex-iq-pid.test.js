// tests/vex-iq-pid.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { FRICTION_PROFILES, simulateVexPid, stepVexPidAnimation } from '../src/labs/vex-iq-pid/physics.js';
import { vexIqPidLab } from '../src/labs/vex-iq-pid/index.js';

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

runSuite('VEX IQ PID Physics', [
  ['time mode lands near target on normal friction, overshoots on low, undershoots on high', () => {
    const normal100 = simulateVexPid({ controlMode: 'time', targetCm: 100, frictionLevel: 'normal' });
    const normal40 = simulateVexPid({ controlMode: 'time', targetCm: 40, frictionLevel: 'normal' });
    const low100 = simulateVexPid({ controlMode: 'time', targetCm: 100, frictionLevel: 'low' });
    const high100 = simulateVexPid({ controlMode: 'time', targetCm: 100, frictionLevel: 'high' });

    assertTrue(Math.abs(normal100.finalErrorCm) <= 1.0, `normal100 err=${normal100.finalErrorCm}`);
    assertTrue(Math.abs(normal40.finalErrorCm) <= 1.0, `normal40 err=${normal40.finalErrorCm}`);
    assertTrue(low100.finalXCm > 140, `expected low overshoot > 140, got ${low100.finalXCm}`);
    assertTrue(high100.finalXCm < 80, `expected high undershoot < 80, got ${high100.finalXCm}`);
    assertEqual(normal100.trace.length, 251);
  }],
  ['P-only high gain (kp=4.0) produces overshoot > 5% on normal friction', () => {
    const pOsc = simulateVexPid({
      controlMode: 'p',
      targetCm: 100,
      kp: 4.0,
      ki: 0,
      kd: 0,
      frictionLevel: 'normal',
    });
    assertTrue(pOsc.overshootPct > 5.0, `expected overshoot > 5%, got ${pOsc.overshootPct}`);
  }],
  ['tuned PID (1.8 / 0.60 / 0.30) settles smoothly on normal friction', () => {
    const tuned = simulateVexPid({
      controlMode: 'pid',
      targetCm: 100,
      kp: 1.8,
      ki: 0.6,
      kd: 0.3,
      frictionLevel: 'normal',
    });
    assertTrue(tuned.settled && tuned.settlingTimeS <= 2.6, `settle=${tuned.settlingTimeS}`);
    assertTrue(Math.abs(tuned.finalErrorCm) <= 1.5, `err=${tuned.finalErrorCm}`);
    assertTrue(tuned.overshootPct <= 3.0, `os=${tuned.overshootPct}`);
  }],
  ['stepVexPidAnimation wraps cleanly in [0, 5.6) and FRICTION_PROFILES defines 3 profiles', () => {
    assertEqual(Object.keys(FRICTION_PROFILES).join(','), 'low,normal,high');
    const clamped = stepVexPidAnimation({ playTime: 5.5 }, {}, 0.2);
    assertNear(clamped.playTime, 5.55, 1e-6);
    const wrapped = stepVexPidAnimation({ playTime: 5.58 }, {}, 0.05);
    assertNear(wrapped.playTime, 0.03, 1e-6);
  }],
]);

runSuite('VEX IQ PID Lab Contract', [
  ['iq-pid-challenge starts failing on high friction P-mode and passes when tuned in PID mode', () => {
    assertEqual(vexIqPidLab.id, 'vex-iq-pid');
    assertEqual(vexIqPidLab.category, 'vex-iq');
    const ch = vexIqPidLab.presets.find((p) => p.isChallenge);
    assertTrue(Boolean(ch));

    const startRes = vexIqPidLab.compute(ch.params);
    assertTrue(!vexIqPidLab.getChallengeStatus(ch.params, startRes, ch), 'start state should not pass');

    const solvedState = {
      ...ch.params,
      controlMode: 'pid',
      kp: 2.8,
      ki: 0.8,
      kd: 0.3,
    };
    const solvedRes = vexIqPidLab.compute(solvedState);
    assertTrue(
      vexIqPidLab.getChallengeStatus(solvedState, solvedRes, ch),
      `expected solved challenge to pass (err=${solvedRes.finalErrorCm}, os=${solvedRes.overshootPct}, t=${solvedRes.settlingTimeS})`,
    );

    for (const tier of ['elementary', 'highschool', 'university']) {
      const k = vexIqPidLab.getKnowledge(solvedState, solvedRes, tier);
      assertTrue(Boolean(k.title) && Boolean(k.summary) && k.formulas.length > 0);
    }
  }],
  ['renderVexPid stays inside bounds on desktop 640x400 and mobile 300x225 across modes', () => {
    for (const [w, h] of [[640, 400], [300, 225]]) {
      for (const controlMode of ['time', 'p', 'pid']) {
        const mock = createMockCanvas(w, h);
        const st = { ...vexIqPidLab.defaultState, controlMode };
        const res = vexIqPidLab.compute(st);
        vexIqPidLab.render(mock.canvas, st, res, { playTime: 1.5 });
        assertTrue(mock.getPathsCount() > 3);
        for (const t of mock.texts) {
          assertTrue(t.x >= 0 && t.x <= w, `text x out of bounds (${w}x${h}): ${t.text} at ${t.x}`);
          assertTrue(t.y >= 0 && t.y <= h, `text y out of bounds (${w}x${h}): ${t.text} at ${t.y}`);
        }
      }
    }
  }],
]);
