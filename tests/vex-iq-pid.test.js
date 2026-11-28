// tests/vex-iq-pid.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { FRICTION_PROFILES, simulateVexPid, stepVexPidAnimation } from '../src/labs/vex-iq-pid/physics.js';
import { vexIqPidLab } from '../src/labs/vex-iq-pid/index.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const rects = [];
  const roundRects = [];
  let clears = 0;
  let pathsCount = 0;
  let arcsCount = 0;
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
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    arc: () => {
      arcsCount += 1;
    },
    rect: noop,
    roundRect: (x, y, w, h) => {
      roundRects.push({ x, y, w, h });
    },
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
    roundRects,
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
  ['renderVexPid clears canvas, places plot title clear of curve, and fits bounds on 640x400, 360x270, 300x225', () => {
    for (const [w, h] of [[640, 400], [360, 270], [300, 225]]) {
      for (const controlMode of ['time', 'p', 'pid']) {
        const mock = createMockCanvas(w, h);
        const st = { ...vexIqPidLab.defaultState, controlMode, targetCm: 150, frictionLevel: 'low' };
        const res = vexIqPidLab.compute(st);
        vexIqPidLab.render(mock.canvas, st, res, { playTime: 1.5 });
        assertTrue(mock.getClears() >= 1, 'must clearRect each render');
        assertTrue(mock.rects.some((r) => r.x === 0 && r.y === 0 && r.w >= w && r.h >= h), 'must fill background');
        assertTrue(mock.getPathsCount() > 3);
        for (const t of mock.texts) {
          assertTrue(t.left >= 0 && t.right <= w, `text clipped (${w}x${h}, ${controlMode}): "${t.text}" [${t.left.toFixed(1)}..${t.right.toFixed(1)}]`);
          assertTrue(t.y >= 0 && t.y <= h, `text y out of bounds (${w}x${h}, ${controlMode}): ${t.text} at ${t.y}`);
        }
        const plotTitle = mock.texts.find((t) => t.text.includes('กราฟระยะทาง'));
        const plotBox = mock.roundRects.find((r) => r.h >= 60 && r.y > h * 0.35);
        assertTrue(Boolean(plotTitle && plotBox));
        assertTrue(plotTitle.y < plotBox.y, `plot title (${plotTitle.y}) must sit above plotBox (${plotBox.y})`);
      }
    }
  }],
]);
