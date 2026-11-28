// tests/code-library.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { highlightCode } from '../src/library/codeHighlight.js';
import {
  simulateControlPattern,
  computeEncoderConversion,
  computeCompoundGearMath,
  computeArmCodeMath,
  computeArcadeMixing,
} from '../src/library/simulator.js';
import { renderLibraryCanvas } from '../src/library/renderer.js';
import {
  LIBRARY_CATEGORIES,
  LIBRARY_LEVELS,
  LIBRARY_ENTRIES,
  getLibraryEntryById,
  filterLibraryEntries,
} from '../src/library/catalog.js';
import { DEPTH_TIERS } from '../src/core/depth.js';

function createMockCanvas(width = 640, height = 400) {
  const texts = [];
  const rects = [];
  let clears = 0;
  let pathsCount = 0;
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
    arc: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    setLineDash: noop,
    measureText: (str) => ({ width: String(str ?? '').length * 6.0 }),
    fillText: (text, x, y) => {
      const s = String(text);
      const w = s.length * 6.0;
      const left = ctx.textAlign === 'center' ? x - w / 2 : ctx.textAlign === 'right' ? x - w : x;
      texts.push({ text: s, x, y, left, right: left + w });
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
    canvas: {
      clientWidth: width,
      clientHeight: height,
      width,
      height,
      getContext: () => ctx,
    },
  };
}

runSuite('Code Highlighter', [
  ['escapes HTML/XSS payloads and C++ template angle brackets safely', () => {
    const raw = '#include <iostream>\nconst char* x = "<script>alert(1)</script>";\nreturn std::clamp<double>(v, -100, 100);';
    const html = highlightCode(raw, 'cpp');
    assertTrue(!html.includes('<script>'), 'must never emit raw <script>');
    assertTrue(html.includes('&lt;script&gt;'), 'must escape script tags');
    assertTrue(html.includes('&lt;iostream&gt;'), 'must escape <iostream>');
    assertTrue(!html.includes('<double>'), 'must never emit raw <double>');
    assertTrue(html.includes('&lt;<span class="tok-kw">double</span>&gt;'), 'must escape <double> brackets around keyword');
  }],
  ['highlights C++ comments, strings, keywords, and numbers without corrupting string interiors', () => {
    const raw = '// if 42\nconst double kp = 1.8;\nconst char* msg = "if return 99";';
    const html = highlightCode(raw, 'cpp');
    assertTrue(html.includes('<span class="tok-comment">// if 42</span>'));
    assertTrue(html.includes('<span class="tok-kw">const</span>'));
    assertTrue(html.includes('<span class="tok-kw">double</span>'));
    assertTrue(html.includes('<span class="tok-num">1.8</span>'));
    assertTrue(html.includes('<span class="tok-string">&quot;if return 99&quot;</span>'));
  }],
  ['highlights Pseudocode keywords, hash comments, and numbers cleanly', () => {
    const raw = '# PID loop\nFUNCTION step(err)\n  IF err > 0 THEN\n    RETURN 100\n  ENDIF';
    const html = highlightCode(raw, 'pseudocode');
    assertTrue(html.includes('<span class="tok-comment"># PID loop</span>'));
    assertTrue(html.includes('<span class="tok-kw">FUNCTION</span>'));
    assertTrue(html.includes('<span class="tok-kw">IF</span>'));
    assertTrue(html.includes('<span class="tok-kw">RETURN</span>'));
    assertTrue(html.includes('<span class="tok-num">100</span>'));
  }],
]);

runSuite('Library Simulator & Renderer', [
  ['simulateControlPattern handles time, bang-bang, p, pd, pid cleanly over 251 steps', () => {
    for (const mode of ['time', 'bang-bang', 'p', 'pd', 'pid']) {
      const res = simulateControlPattern(mode, { targetCm: 100, kp: 2.0, ki: 0.6, kd: 0.3, deadbandCm: 1.5, powerPct: 80 });
      assertEqual(res.trace.length, 251);
      assertTrue(Number.isFinite(res.finalXCm) && Number.isFinite(res.finalErrorCm));
    }
    const pd = simulateControlPattern('pd', { targetCm: 100, kp: 3.6, kd: 0.45, frictionLevel: 'normal' });
    const p = simulateControlPattern('p', { targetCm: 100, kp: 3.6, frictionLevel: 'normal' });
    assertTrue(pd.overshootPct < p.overshootPct, 'PD damping must reduce overshoot vs P-only');
  }],
  ['simulateControlPattern slew-gyro limits output slew step and reduces heading drift', () => {
    const noGyro = simulateControlPattern('slew-gyro', {
      targetCm: 100,
      slewStepPct: 6,
      kpGyro: 0,
      driftBiasDeg: 10,
    });
    const withGyro = simulateControlPattern('slew-gyro', {
      targetCm: 100,
      slewStepPct: 6,
      kpGyro: 1.8,
      driftBiasDeg: 10,
    });
    assertTrue(withGyro.peakStepDeltaPct <= 6 + 1e-6, `slew step exceeded 6: ${withGyro.peakStepDeltaPct}`);
    assertTrue(Math.abs(noGyro.finalHeadingErrorDeg) > 8, `expected drift without gyro, got ${noGyro.finalHeadingErrorDeg}`);
    assertTrue(Math.abs(withGyro.finalHeadingErrorDeg) < 1.5, `expected gyro to hold heading, got ${withGyro.finalHeadingErrorDeg}`);
    assertEqual(withGyro.baselineHeadingTrace.length, 251);
  }],
  ['computeEncoderConversion, computeCompoundGearMath, and computeArmCodeMath return exact math', () => {
    const enc = computeEncoderConversion({ wheelCircumferenceMm: 200, gearRatio: 3, targetCm: 100, ticksPerRev: 360 });
    assertNear(enc.wheelRevs, 5, 1e-6);
    assertNear(enc.motorRevs, 15, 1e-6);
    assertNear(enc.motorDegrees, 5400, 1e-6);
    assertNear(enc.totalTicks, 5400, 1e-6);

    const gear = computeCompoundGearMath({ N1: 12, N2: 36, N3: 12, N4: 60, useTwoStage: true, motorFreeRpm: 120, motorStallNm: 0.41 });
    assertNear(gear.totalRatio, 15, 1e-6);
    assertNear(gear.outputRpm, 8, 1e-6);
    assertNear(gear.stallTorqueNm, 6.15, 1e-6);

    const arm = computeArmCodeMath({ armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 18, payloadGrams: 450, rubberBands: 4, armAngleDeg: 0 });
    assertTrue(arm.canHold && arm.motorLoadFraction <= 0.35);
  }],
  ['computeArcadeMixing enforces deadband, squared curve, and proportional desaturation', () => {
    const dead = computeArcadeMixing({ throttle: 4, turn: -3, deadband: 5, curveMode: 'linear' });
    assertEqual(dead.leftPct, 0);
    assertEqual(dead.rightPct, 0);

    const sq = computeArcadeMixing({ throttle: 50, turn: 0, deadband: 5, curveMode: 'squared' });
    assertNear(sq.leftPct, 25, 1e-6);

    const desat = computeArcadeMixing({ throttle: 100, turn: 100, deadband: 5, curveMode: 'linear' });
    assertTrue(desat.wasDesaturated);
    assertNear(desat.leftPct, 100, 1e-6);
    assertNear(desat.rightPct, 0, 1e-6);
  }],
  ['renderLibraryCanvas clears canvas and fits bounds across all 5 simulator kinds on 640x400, 360x270, 300x225', () => {
    const fixtures = [
      ['control', { mode: 'pid', targetCm: 100, kp: 1.8, ki: 0.6, kd: 0.3 }, simulateControlPattern('pid', { targetCm: 100, kp: 1.8, ki: 0.6, kd: 0.3 })],
      ['control', { mode: 'slew-gyro', targetCm: 100, slewStepPct: 8, kpGyro: 1.8, driftBiasDeg: 10 }, simulateControlPattern('slew-gyro', { targetCm: 100, slewStepPct: 8, kpGyro: 1.8, driftBiasDeg: 10 })],
      ['encoder', { wheelCircumferenceMm: 200, gearRatio: 1, targetCm: 100, ticksPerRev: 360 }, computeEncoderConversion({ wheelCircumferenceMm: 200, gearRatio: 1, targetCm: 100, ticksPerRev: 360 })],
      ['gear', { N1: 12, N2: 36, N3: 12, N4: 36, useTwoStage: false, motorFreeRpm: 120, motorStallNm: 0.41 }, computeCompoundGearMath({ N1: 12, N2: 36, N3: 12, N4: 36, useTwoStage: false, motorFreeRpm: 120, motorStallNm: 0.41 })],
      ['arm', { armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 18, payloadGrams: 450, rubberBands: 4, armAngleDeg: 0 }, computeArmCodeMath({ armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 18, payloadGrams: 450, rubberBands: 4, armAngleDeg: 0 })],
      ['arcade', { throttle: 80, turn: 40, deadband: 5, curveMode: 'linear' }, computeArcadeMixing({ throttle: 80, turn: 40, deadband: 5, curveMode: 'linear' })],
    ];
    for (const [w, h] of [[640, 400], [360, 270], [300, 225]]) {
      for (const [kind, params, result] of fixtures) {
        const mock = createMockCanvas(w, h);
        renderLibraryCanvas(mock.canvas, kind, params, result);
        assertTrue(mock.getClears() >= 1, `missing clearRect for ${kind}`);
        assertTrue(mock.rects.some((r) => r.x === 0 && r.y === 0 && r.w >= w && r.h >= h), `missing bg fill for ${kind}`);
        assertTrue(mock.getPathsCount() >= 2, `missing draw paths for ${kind}`);
        for (const t of mock.texts) {
          assertTrue(t.left >= 0 && t.right <= w, `text clipped (${kind} ${w}x${h}): "${t.text}" [${t.left.toFixed(1)}..${t.right.toFixed(1)}]`);
          assertTrue(t.y >= 0 && t.y <= h, `text y out of bounds (${kind} ${w}x${h}): ${t.text} at ${t.y}`);
        }
      }
    }
  }],
]);

runSuite('Library Catalog Invariants', [
  ['defines 8 unique entries (4 control, 4 math) with Pseudocode, C++17, 3 depth tiers, and working dry-run sims', () => {
    assertEqual(LIBRARY_CATEGORIES.map((c) => c.id).join(','), 'all,control,math');
    assertEqual(LIBRARY_LEVELS.map((l) => l.id).join(','), 'all,fundamental,intermediate,advanced');
    assertEqual(LIBRARY_ENTRIES.length, 8);
    assertEqual(filterLibraryEntries({ category: 'control' }).length, 4);
    assertEqual(filterLibraryEntries({ category: 'math' }).length, 4);
    assertEqual(getLibraryEntryById('ctrl-pid-antiwindup')?.id, 'ctrl-pid-antiwindup');
    assertEqual(getLibraryEntryById('unknown'), null);

    const ids = new Set();
    for (const entry of LIBRARY_ENTRIES) {
      assertTrue(!ids.has(entry.id), `duplicate entry id: ${entry.id}`);
      ids.add(entry.id);
      assertTrue(typeof entry.pseudocode === 'string' && entry.pseudocode.length > 40, `missing pseudocode on ${entry.id}`);
      assertTrue(typeof entry.cpp === 'string' && entry.cpp.length > 40, `missing cpp on ${entry.id}`);
      assertTrue(Array.isArray(entry.controlsSchema) && entry.controlsSchema.length > 0, `missing controlsSchema on ${entry.id}`);

      const params = { ...entry.defaultSimParams };
      const res = entry.compute(params);
      assertTrue(res && typeof res === 'object', `compute failed on ${entry.id}`);
      const tel = entry.getTelemetry(params, res);
      assertTrue(Array.isArray(tel) && tel.length >= 3, `telemetry missing on ${entry.id}`);

      for (const tier of DEPTH_TIERS) {
        assertTrue(typeof entry.summaryByDepth[tier] === 'string' && entry.summaryByDepth[tier].length > 0);
        const k = entry.getKnowledge(params, res, tier);
        assertTrue(Boolean(k.title) && Boolean(k.summary) && Array.isArray(k.formulas) && k.formulas.length > 0);
        for (const f of k.formulas) {
          assertTrue(typeof f.label === 'string' && typeof f.tex === 'string' && typeof f.fallback === 'string');
        }
      }

      const mock = createMockCanvas(300, 225);
      entry.render(mock.canvas, params, res);
      assertTrue(mock.getClears() >= 1, `entry.render did not clearRect on ${entry.id}`);
      for (const t of mock.texts) {
        assertTrue(t.left >= 0 && t.right <= 300, `entry ${entry.id} clipped on 300x225: "${t.text}" [${t.left.toFixed(1)}..${t.right.toFixed(1)}]`);
      }
    }
  }],
  ['filterLibraryEntries handles regex-special search queries safely without throwing', () => {
    const cppMatches = filterLibraryEntries({ query: 'std::clamp' });
    assertTrue(cppMatches.length >= 1, 'should match std::clamp in C++ snippets');
    const bracketMatches = filterLibraryEntries({ query: '[k]' });
    assertTrue(Array.isArray(bracketMatches));
    const emptyMatches = filterLibraryEntries({ query: '(((' });
    assertEqual(emptyMatches.length, 0);
  }],
  ['enforces VEX V5/IQ motor stall torque values, PID guard/deadband parity, Arm C++ parity, and narrow card bounds', () => {
    const gearEntry = getLibraryEntryById('math-gear-ratio-torque');
    assertNear(gearEntry.compute({ ...gearEntry.defaultSimParams, motorFreeRpm: 120 }).motorStallNm, 0.41, 1e-6);
    assertNear(gearEntry.compute({ ...gearEntry.defaultSimParams, motorFreeRpm: 100 }).motorStallNm, 2.1, 1e-6);
    assertNear(gearEntry.compute({ ...gearEntry.defaultSimParams, motorFreeRpm: 200 }).motorStallNm, 1.05, 1e-6);
    assertNear(gearEntry.compute({ ...gearEntry.defaultSimParams, motorFreeRpm: 600 }).motorStallNm, 0.35, 1e-6);

    const pidEntry = getLibraryEntryById('ctrl-pid-antiwindup');
    assertTrue(pidEntry.pseudocode.includes('state.initialized'), 'PID pseudocode must include first-step initialized guard');
    assertTrue(/deadband/i.test(pidEntry.pseudocode), 'PID pseudocode must include exit deadband logic');
    assertTrue(/deadband/i.test(pidEntry.cpp), 'PID C++ must include exit deadband logic');

    const armEntry = getLibraryEntryById('math-arm-gravity-band');
    assertTrue(armEntry.cpp.includes('computeArmLoadPct'), 'Arm C++ must include computeArmLoadPct helper matching pseudocode');
    const armK = armEntry.getKnowledge(armEntry.defaultSimParams, armEntry.compute(armEntry.defaultSimParams), 'highschool');
    assertTrue(
      `${armK.summary} ${armK.bullets.join(' ')}`.includes('12T→36T'),
      'Arm knowledge must state the assumed 12T→36T (i = 3) reduction',
    );

    const encMock = createMockCanvas(300, 225);
    const encEntry = getLibraryEntryById('math-encoder-distance');
    encEntry.render(encMock.canvas, encEntry.defaultSimParams, encEntry.compute(encEntry.defaultSimParams));
    const encCardRight = Math.round(300 * 0.5) + Math.max(120, 300 - Math.round(300 * 0.5) - 18);
    for (const t of encMock.texts.filter((x) => x.left >= 150 && x.y >= 54)) {
      assertTrue(t.right <= encCardRight - 4, `encoder narrow card text overflow: "${t.text}" right=${t.right} > ${encCardRight - 4}`);
    }

    const arcMock = createMockCanvas(300, 225);
    const arcEntry = getLibraryEntryById('math-arcade-drive-mixing');
    arcEntry.render(arcMock.canvas, { throttle: 100, turn: 0, deadband: 5, curveMode: 'linear' }, arcEntry.compute({ throttle: 100, turn: 0, deadband: 5, curveMode: 'linear' }));
    const arcCardRight = Math.round(300 * 0.5) + Math.max(120, 300 - Math.round(300 * 0.5) - 20);
    for (const t of arcMock.texts.filter((x) => x.left >= 150 && x.y >= 56)) {
      assertTrue(t.right <= arcCardRight - 4, `arcade narrow card text overflow: "${t.text}" right=${t.right} > ${arcCardRight - 4}`);
    }
  }],
]);
