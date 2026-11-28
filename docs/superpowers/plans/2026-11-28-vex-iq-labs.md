# VEX IQ Knowledge & Interactive Labs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a dedicated `VEX IQ (Robotics)` (`vex-iq`) category to SciEng Lab with shared VEX IQ hardware specs and three interactive labs (Drivetrain & Gear Ratio, Arm Lift & Rubber Band Counterbalance, Autonomous Gyro/PID Control), full 3-tier Fundamental→Advanced pedagogy, presets/challenges, headless `jsc -m` unit tests, and Browser E2E verification.

**Architecture:** Extend the existing zero-build ES2022 module architecture. Centralize VEX IQ hardware specifications (`VEX_IQ_MOTOR`, `VEX_IQ_GEARS`, `VEX_IQ_WHEELS`, `VEX_IQ_PITCH_MM`, `VEX_IQ_LOOP_DT`) in `src/labs/vex-iq-specs.js`, implement each lab cleanly split into pure headless `physics.js`, HiDPI responsive `renderer.js`, 3-tier `content.js`, and `index.js`, and register all 3 labs under `vex-iq` in `src/labs/registry.js` and `src/main.js`.

**Tech Stack:** HTML5, CSS3, Vanilla ES2022 Modules, HTML5 Canvas 2D (`setupHiDPICanvas`, `drawArrow`, `drawGrid`), KaTeX CDN + Unicode fallback (`renderMath`), macOS JavaScriptCore (`jsc -m`) unit tests, Python 3 `http.server` + Browser E2E.

**Spec:** [2026-11-28-vex-iq-labs-design.md](file:///Users/chequeky/Documents/project_learning/docs/superpowers/specs/2026-11-28-vex-iq-labs-design.md)

## Global Constraints

- Primary UI and explanations in Thai, paired with standard English VEX IQ technical terms in parentheses or labels.
- Zero-build static deployment: native ES2022 modules running cleanly over `python3 -m http.server` and GitHub Pages.
- Every `physics.js` module and `src/labs/vex-iq-specs.js` MUST export pure deterministic functions/constants with ZERO references to `window`, `document`, or `Canvas`.
- `renderer.js`, `content.js`, `index.js`, and `registry.js` MUST NOT access `window` or `document` at top-level import time so `jsc -m tests/physics.test.js` runs headlessly.
- All renderers MUST scale cleanly to both desktop (`640×400`) and mobile (`300×225` and `360×270`) without inverting geometry, overflowing banners, or clipping labels.
- `VEX V5` is out of scope for this plan (deferred to a separate phase).

## Review Focus

- **Drivetrain extreme gears & zero/steep ramp:** `12T→60T` and `60T→12T` at `rampDeg = 0°` and `25°` with `robotMassKg = 0.8..3.5` must stay finite, never divide by zero, and correctly classify `loadZone` (`safe`, `heavy`, `overload`) and `canClimb`.
- **Arm over-banding & negative angle (`-20°` to `90°`):** `rubberBands = 6` on light payloads (`50 g`) produces negative `netRequiredTorqueNm`; `motorLoadFraction` must still remain non-negative using `|netRequiredTorqueNm|`, while `iq-arm-challenge` must reject over-banded states (`netRequiredTorqueNm < 0`).
- **PID edge inputs & stiction:** `targetCm = 40..150`, `controlMode = 'time' | 'p' | 'pid'`, `ki = 0`, `kd = 0` over `250` discrete `20 ms` steps (`5.0 s`) must never produce `NaN`, must satisfy anti-windup bounds (`[-30, 30]`), and `settlingTimeS` must return `null` when final error exceeds `2.0 cm`.
- **Responsive mobile Canvas (`300×225`, `360×270`) and narrow header:** Hub filter pills (`4` categories: `ทั้งหมด`, `วิศวกรรม`, `วิทยาศาสตร์`, `VEX IQ`) and all 3 VEX IQ canvases must render without horizontal page overflow or clipped text.
- **Preset/Challenge immutability & state preservation:** Selecting presets or challenges and then moving sliders must not mutate shared `defaultState` / `preset.params` objects, and challenge banners must remain sticky while tuning toward the pass condition.

---

### Task 1: Shared VEX IQ Hardware Specs (`src/labs/vex-iq-specs.js`)

**Files:**
- Create: `src/labs/vex-iq-specs.js`
- Create: `tests/vex-iq-specs.test.js`

**Interfaces:**
- Consumes: none
- Produces:
  - `VEX_IQ_MOTOR` (`{ freeSpeedRpm: 120, stallTorqueNm: 0.41, safeLoadFraction: 0.5, warningLoadFraction: 0.75 }`)
  - `VEX_IQ_GEARS` (`[12, 24, 36, 48, 60]`)
  - `VEX_IQ_WHEELS` (`'200mm'`, `'250mm'`)
  - `VEX_IQ_PITCH_MM` (`12.7`), `VEX_IQ_LOOP_DT` (`0.02`), `GRAVITY_MS2` (`9.81`)
  - `getVexWheel(wheelType)`

- [ ] **Step 1: Write failing `tests/vex-iq-specs.test.js`**

```js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import {
  VEX_IQ_MOTOR,
  VEX_IQ_GEARS,
  VEX_IQ_WHEELS,
  VEX_IQ_PITCH_MM,
  VEX_IQ_LOOP_DT,
  GRAVITY_MS2,
  getVexWheel,
} from '../src/labs/vex-iq-specs.js';

runSuite('VEX IQ Hardware Specs', [
  ['motor, pitch, loop dt, and gravity constants match VEX IQ specs', () => {
    assertEqual(VEX_IQ_MOTOR.freeSpeedRpm, 120);
    assertNear(VEX_IQ_MOTOR.stallTorqueNm, 0.41, 1e-9);
    assertNear(VEX_IQ_PITCH_MM, 12.7, 1e-9);
    assertNear(VEX_IQ_LOOP_DT, 0.02, 1e-9);
    assertNear(GRAVITY_MS2, 9.81, 1e-9);
  }],
  ['standard gears and wheel circumferences resolve with safe fallback', () => {
    assertEqual(VEX_IQ_GEARS.join(','), '12,24,36,48,60');
    assertEqual(VEX_IQ_WHEELS['200mm'].circumferenceMm, 200);
    assertNear(getVexWheel('250mm').radiusM, 0.125 / Math.PI, 1e-9);
    assertEqual(getVexWheel('unknown').id, '200mm');
    assertTrue(Object.isFrozen(VEX_IQ_GEARS));
  }],
]);
```

- [ ] **Step 2: Run `jsc -m tests/vex-iq-specs.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-specs.test.js`
Expected: FAIL because `src/labs/vex-iq-specs.js` does not exist yet.

- [ ] **Step 3: Implement `src/labs/vex-iq-specs.js`**

Export frozen `VEX_IQ_MOTOR`, `VEX_IQ_GEARS`, `VEX_IQ_WHEELS`, `VEX_IQ_PITCH_MM`, `VEX_IQ_LOOP_DT`, `GRAVITY_MS2`, and `getVexWheel(wheelType)`.

- [ ] **Step 4: Run `jsc -m tests/vex-iq-specs.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-specs.test.js`
Expected: PASS (`2/2 passed`).

- [ ] **Step 5: Commit Task 1**

```bash
git add src/labs/vex-iq-specs.js tests/vex-iq-specs.test.js
git commit -m "feat(vex-iq): add shared VEX IQ hardware specs"
```

---

### Task 2: VEX IQ Drivetrain & Gear Ratio Lab (`vex-iq-drivetrain`)

**Files:**
- Create: `src/labs/vex-iq-drivetrain/physics.js`
- Create: `src/labs/vex-iq-drivetrain/renderer.js`
- Create: `src/labs/vex-iq-drivetrain/content.js`
- Create: `src/labs/vex-iq-drivetrain/index.js`
- Create: `tests/vex-iq-drivetrain.test.js`

**Interfaces:**
- Consumes: `src/labs/vex-iq-specs.js`, `src/core/{canvasUtils.js, mathRender.js, depth.js}`
- Produces:
  - `computeVexDrivetrain(state) -> { driveMotors, driverTeeth, drivenTeeth, wheelType, wheel, ratio, wheelRpm, linearSpeedMs, axleStallTorqueNm, maxPushForceN, rollingResistanceN, rampGravityForceN, requiredForceN, motorLoadTorqueNm, loadFraction, canClimb, loadZone, sprint2mTimeS }`
  - `stepVexDrivetrain(animState, result, dt) -> { driverAngle, wheelAngle, scrollOffset }`
  - `vexIqDrivetrainLab`

- [ ] **Step 1: Write failing `tests/vex-iq-drivetrain.test.js`**

Include physics tests (1:1 vs 1:3 reduction triples push force & cuts speed by 1/3; 4 motors halve per-motor load fraction vs 2 motors; 20° steep ramp stalls 2-motor 36:36 overdrive/1:1 while 12:36 passes `canClimb`; extreme bounds finite) + contract/challenge/3-tier knowledge/mock-canvas (`640×400` and `300×225`) render bounds checks.

- [ ] **Step 2: Run `jsc -m tests/vex-iq-drivetrain.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-drivetrain.test.js`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/labs/vex-iq-drivetrain/{physics.js, renderer.js, content.js, index.js}`**

- `physics.js`: exact equations from Spec §4.1, safe clamping, `-0` normalization.
- `renderer.js`: side-view VEX IQ chassis on tilted ramp (`rampDeg`), rotating gear pair + rolling wheel, push vs resistance arrows, motor load progress bar (`safe`/`heavy`/`overload`), clipped banner, responsive scaling across `640×400` and `300×225`.
- `content.js`: 3-tier Thai/English Fundamental→Intermediate→Advanced pedagogy with live KaTeX/Unicode substitutions, telemetry strip, 4 presets including `iq-drive-challenge`.
- `index.js`: exports `vexIqDrivetrainLab`.

- [ ] **Step 4: Run `jsc -m tests/vex-iq-drivetrain.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-drivetrain.test.js`
Expected: PASS (all tests passed).

- [ ] **Step 5: Commit Task 2**

```bash
git add src/labs/vex-iq-drivetrain tests/vex-iq-drivetrain.test.js
git commit -m "feat(vex-iq): implement drivetrain and gear ratio lab"
```

---

### Task 3: VEX IQ Arm Lift & Rubber Band Counterbalance Lab (`vex-iq-arm`)

**Files:**
- Create: `src/labs/vex-iq-arm/physics.js`
- Create: `src/labs/vex-iq-arm/renderer.js`
- Create: `src/labs/vex-iq-arm/content.js`
- Create: `src/labs/vex-iq-arm/index.js`
- Create: `tests/vex-iq-arm.test.js`

**Interfaces:**
- Consumes: `src/labs/vex-iq-specs.js`, `src/core/{canvasUtils.js, mathRender.js, depth.js}`
- Produces:
  - `computeVexArm(state) -> { armMotors, driverTeeth, drivenTeeth, ratio, armPitch, armLengthM, armMassKg, payloadGrams, payloadKg, rubberBands, armAngleDeg, gravityTorqueNm, rubberAssistNm, netRequiredTorqueNm, isOverBanded, motorTorquePerMotorNm, motorLoadFraction, canHold, maxArmSpeedDegPerSec }`
  - `stepVexArm(animState, result, dt) -> { pulsePhase }`
  - `vexIqArmLab`

- [ ] **Step 1: Write failing `tests/vex-iq-arm.test.js`**

Include physics tests (`18 pitch, 450g, 0°, 12T→36T, 0 bands` stalls `motorLoadFraction > 0.85`; adding `4` rubber bands brings `motorLoadFraction <= 0.35` with `netRequiredTorqueNm >= 0`; `6` bands produces `isOverBanded === true` and `iq-arm-challenge` rejects `6` bands while passing `4` or `5` bands; angle `90°` minimizes gravity torque) + lab contract/3-tier/mock-canvas (`640×400` and `300×225`) render bounds checks.

- [ ] **Step 2: Run `jsc -m tests/vex-iq-arm.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-arm.test.js`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/labs/vex-iq-arm/{physics.js, renderer.js, content.js, index.js}`**

- `physics.js`: exact equations from Spec §4.2, `isOverBanded = netRequiredTorqueNm < 0`.
- `renderer.js`: upright tower, VEX IQ beam with `armPitch` pitch holes, meshing gear pair at pivot, stretched orange rubber band triangle (`rubberBands` count shown), payload block, torque-balance bar (Gravity vs Rubber Assist vs Motor Capacity), over-banded indicator, responsive `640×400` and `300×225` layout.
- `content.js`: 3-tier Thai/English pedagogy (Rubber Band Counterbalance Fundamental→Intermediate→Advanced) + live KaTeX/Unicode equations + 4 presets including `iq-arm-challenge`.
- `index.js`: exports `vexIqArmLab`.

- [ ] **Step 4: Run `jsc -m tests/vex-iq-arm.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-arm.test.js`
Expected: PASS (all tests passed).

- [ ] **Step 5: Commit Task 3**

```bash
git add src/labs/vex-iq-arm tests/vex-iq-arm.test.js
git commit -m "feat(vex-iq): implement arm lift and rubber band counterbalance lab"
```

---

### Task 4: VEX IQ Autonomous Control: Gyro & PID Lab (`vex-iq-pid`)

**Files:**
- Create: `src/labs/vex-iq-pid/physics.js`
- Create: `src/labs/vex-iq-pid/renderer.js`
- Create: `src/labs/vex-iq-pid/content.js`
- Create: `src/labs/vex-iq-pid/index.js`
- Create: `tests/vex-iq-pid.test.js`

**Interfaces:**
- Consumes: `src/labs/vex-iq-specs.js`, `src/core/{canvasUtils.js, mathRender.js, depth.js}`
- Produces:
  - `FRICTION_PROFILES` (`low`, `normal`, `high`)
  - `simulateVexPid(state) -> { controlMode, targetCm, kp, ki, kd, frictionLevel, tOpen, trace, finalXCm, finalErrorCm, maxXCm, overshootPct, settlingTimeS, settled }`
  - `stepVexPidAnimation(animState, result, dt) -> { playTime }`
  - `vexIqPidLab`

- [ ] **Step 1: Write failing `tests/vex-iq-pid.test.js`**

Include physics tests (`time` mode lands within `±0.5 cm` at `normal` friction for `100 cm` & `40 cm`, overshoots heavily on `low`, undershoots on `high`; `p` mode with `kp = 4.0` shows >5% overshoot; `pid` tuned `1.8/0.60/0.30` settles cleanly on `normal`; `iq-pid-challenge` starts failing in `p` mode on `high` friction and passes when tuned in `pid` mode with `settlingTimeS <= 3.5`; `trace` has `251` finite points at `dt = 0.02 s`) + lab contract/3-tier/mock-canvas (`640×400` and `300×225`) render bounds checks.

- [ ] **Step 2: Run `jsc -m tests/vex-iq-pid.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-pid.test.js`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/labs/vex-iq-pid/{physics.js, renderer.js, content.js, index.js}`**

- `physics.js`: exact calibrated discrete `20 ms` plant & PID controller from Spec §4.3.
- `renderer.js`: split top/bottom responsive Canvas — top VEX IQ field tile strip (`0..160 cm`) with `±2 cm` target tolerance band, animated VEX IQ robot + distance sensor beam + motor `%` bar; bottom `x(t)` vs `targetCm` step-response curve with settling band & playhead cursor.
- `content.js`: 3-tier Thai/English pedagogy (`Time-based vs P` → `P + D` → `Discrete 20ms PID + Anti-windup`), live error/command readout, 4 presets including `iq-pid-challenge`.
- `index.js`: exports `vexIqPidLab`.

- [ ] **Step 4: Run `jsc -m tests/vex-iq-pid.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/vex-iq-pid.test.js`
Expected: PASS (all tests passed).

- [ ] **Step 5: Commit Task 4**

```bash
git add src/labs/vex-iq-pid tests/vex-iq-pid.test.js
git commit -m "feat(vex-iq): implement autonomous PID control lab"
```

---

### Task 5: Hub Integration, Category Styles, Unified Tests & Browser E2E

**Files:**
- Modify: `src/labs/registry.js`
- Modify: `src/main.js`
- Modify: `styles/main.css`
- Modify: `tests/physics.test.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: `src/labs/vex-iq-{drivetrain,arm,pid}/index.js`, `tests/vex-iq-{specs,drivetrain,arm,pid}.test.js`
- Produces: 7 registered labs across `all`, `engineering`, `science`, `vex-iq`.

- [ ] **Step 1: Update `tests/physics.test.js` first to enforce `vex-iq` category and 7 labs (RED)**

Import the 4 new VEX IQ test files (`vex-iq-specs.test.js`, `vex-iq-drivetrain.test.js`, `vex-iq-arm.test.js`, `vex-iq-pid.test.js`), update `LAB_CATEGORIES` assertion to `all,engineering,science,vex-iq`, `LABS.length === 7`, and `filterLabsByCategory('vex-iq').length === 3`.

- [ ] **Step 2: Run `jsc -m tests/physics.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js`
Expected: FAIL on `LAB_CATEGORIES` / `LABS.length` before updating `registry.js`.

- [ ] **Step 3: Update `src/labs/registry.js`, `src/main.js`, `styles/main.css`, and `README.md`**

- `registry.js`: add `{ id: 'vex-iq', label: 'VEX IQ (Robotics)' }`, add `vexIqDrivetrainLab`, `vexIqArmLab`, `vexIqPidLab` to `LABS`, update `filterLabsByCategory` to support `'vex-iq'`.
- `main.js`: add `'vex-iq': 'VEX IQ (Robotics)'` to `CATEGORY_LABELS`, add crisp SVG icons for `'vex-iq-drivetrain'`, `'vex-iq-arm'`, `'vex-iq-pid'` in `getLabIconSvg()`, and apply category badge class `lab-category-tag--${escapeHtml(lab.category)}`.
- `styles/main.css`: add `.lab-category-tag--vex-iq` subtle teal badge accent and ensure 4 category filter pills wrap cleanly on `375px` mobile.
- `README.md`: list the 3 new VEX IQ labs alongside the original 4 labs.

- [ ] **Step 4: Run `jsc -m tests/physics.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js`
Expected: PASS (100% pass across all 14+ suites, 0 failed).

- [ ] **Step 5: Commit Task 5**

```bash
git add src/labs/registry.js src/main.js styles/main.css tests/physics.test.js README.md
git commit -m "feat(vex-iq): integrate VEX IQ category and 3 robotics labs into hub"
```
