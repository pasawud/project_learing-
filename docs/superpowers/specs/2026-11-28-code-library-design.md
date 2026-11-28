# Code & Formula Reference Library (Pseudocode & C++) — Design Specification

**Date:** 2026-11-28  
**Project:** SciEng Lab (`/Users/chequeky/Documents/project_learning`)  
**Repository:** `https://github.com/pasawud/project_learing-`  
**Scope:** Add a searchable, interactive **Code & Formula Reference Library (`#/library` and `#/library/:id`)** covering **Control / PID patterns** and **Engineering & Robotics Calculations** in **Pseudocode** and **C++**, paired with live dry-run simulations.

---

## 1. Intent & Why

Learners and robotics competitors often understand physics concepts in a simulator yet struggle to translate those formulas and feedback loops into clean, bug-free robot code. Conversely, copying opaque C++ snippets without understanding why anti-windup, slew-rate limiting, or arcade desaturation exists leads to fragile robots.

Adding a dedicated **Code & Formula Library (`คลังโค้ด & สูตร`)** transforms SciEng Lab into an all-in-one reference repository ("Library รวมข้อมูล") where learners browse, search, compare **Pseudocode ↔ C++**, copy production-grade patterns, read pitfalls tailored to the global 3-tier depth switcher (`ประถม` / `มัธยม` / `มหาลัย`), and test live dry-run outputs immediately.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **Top-Level Navigation (`index.html`, `src/main.js`, `styles/main.css`):**
   - Clean 2-tab switcher in `.header-inner`: `ห้องทดลอง (Labs)` (`#/`) and `คลังโค้ด & สูตร (Library)` (`#/library`), synced with the existing 3-tier global depth switcher and responsive at `375px` mobile width.
   - Hash routes: `#/library` (catalog with keyword search, domain filter, difficulty filter) and `#/library/<id>` (entry detail view with safe unknown-ID fallback).
2. **Comprehensive 8-Entry Reference Catalog (`src/library/catalog.js`):**
   - **Control & PID Patterns (`control` — 4 entries):**
     1. `ctrl-open-loop-bangbang` — Open-Loop (Time) vs. Bang-Bang Control *(Fundamental)*
     2. `ctrl-p-pd` — Proportional (P) & PD Control *(Intermediate)*
     3. `ctrl-pid-antiwindup` — Discrete PID + Anti-Windup & Exit Deadband *(Advanced)*
     4. `ctrl-slew-gyro-straight` — Slew Rate Limiting & Gyro Heading Hold *(Advanced)*
   - **Calculations & Kinematics (`math` — 4 entries):**
     5. `math-encoder-distance` — Encoder Degrees / Ticks ↔ Distance (cm) *(Fundamental)*
     6. `math-gear-ratio-torque` — Compound Gear Ratio, Wheel Speed & Safe Stall Margin *(Intermediate)*
     7. `math-arm-gravity-band` — Arm Gravity Torque & Rubber Band Counterbalance *(Intermediate)*
     8. `math-arcade-drive-mixing` — Arcade Drive Mixing, Expo Curve & Desaturation *(Fundamental)*
3. **Dual-Language Code Viewer (`Pseudocode` & `C++`) + Zero-Dependency Highlighter (`src/library/codeHighlight.js`):**
   - Every entry provides clean, complete, copy-ready `pseudocode` and **framework-agnostic C++17** (`std::clamp`, `std::fabs`, `std::cos`, pure structs/functions with concise `// VEXcode IQ/V5:` integration comments so snippets work across VEX IQ, VEX V5, and standard C++ without SDK lock-in).
   - Pure XSS-safe syntax tokenizer (`escapeHtml` before token wrapping) supporting line/block comments, strings, numbers, and keywords, with a **Copy** button (`navigator.clipboard.writeText` with textarea fallback) and desktop Side-by-Side / Mobile Tabbed toggle.
4. **Live Dry-Run Pattern Simulator (`src/library/simulator.js`, `src/library/renderer.js`):**
   - Every Library entry includes interactive parameter sliders/pills (reusing `src/core/controls.js`), a HiDPI Canvas visual trace/diagram, and live variable readouts showing how inputs map through the exact code logic.
5. **Cross-Linking with Labs:**
   - Entries link directly to related interactive labs (`relatedLabId`, e.g., `#/lab/vex-iq-pid`, `#/lab/vex-iq-drivetrain`, `#/lab/vex-iq-arm`, `#/lab/gears`) and reuse pure physics helpers where appropriate.

### Non-Goals
- Full in-browser C++ compiler, WebAssembly toolchain, or live robot USB/Bluetooth deployment.
- Editable free-form IDE with arbitrary user script `eval()` execution (all simulations run deterministic, validated parameter models).
- User accounts, bookmarks, or backend CMS.

### Anti-Goals
- Static markdown walls of unhighlighted code without interactive parameter feedback.
- Unescaped HTML injection in syntax highlighting or search rendering.
- Header overflow or clipped code blocks on `375px` mobile screens.

---

## 3. Architecture & File Layout

```text
index.html                         # Add primary-nav (Labs | Library) inside .header-inner
styles/main.css                    # Add .primary-nav, .library-grid, .code-viewer, syntax token colors
src/
├── main.js                        # Extend parseRoute (#/library, #/library/:id) + active nav sync
└── library/
    ├── codeHighlight.js           # Pure XSS-safe Pseudocode & C++ tokenizer (headless testable)
    ├── simulator.js               # Pure deterministic simulation & math models for all 8 patterns
    ├── renderer.js                # HiDPI Canvas renderer for Control traces & Math diagrams
    ├── catalog.js                 # Central registry of 8 Library entries (Pseudocode, C++, 3-tier docs, pitfalls)
    └── view.js                    # Catalog (#/library) and Detail (#/library/:id) DOM controllers
tests/
└── code-library.test.js           # Unit, contract, XSS-highlighter, and Canvas bounds tests
```

---

## 4. Module & Mathematical Specifications

### 4.1 Syntax Highlighter (`src/library/codeHighlight.js`)
- `highlightCode(source, language)`:
  - Escapes `&`, `<`, `>`, `"`, `'` first so `<iostream>`, `std::clamp<double>`, or untrusted text never injects raw HTML.
  - Tokenizes in a single left-to-right regex pass (avoiding double-wrapping inside already-emitted `<span class="tok-*">`):
    - Comments (`//...`, `/*...*/`, `#...`) → `tok-comment`
    - Strings (`"..."`, `'...'`) → `tok-string`
    - Keywords (`FUNCTION|IF|THEN|ELSE|WHILE|FOR|RETURN|REPEAT|UNTIL|SET|AND|OR|NOT` for `pseudocode`; `const|constexpr|double|float|int|bool|void|if|else|while|for|return|struct|using|namespace|std|clamp|fabs|cos|sin|max|min|abs` for `cpp`) → `tok-kw`
    - Numbers (`\b\d+(\.\d+)?\b`) → `tok-num`

### 4.2 Simulation Models (`src/library/simulator.js`)
1. **`simulateControlPattern(patternId, params)`:**
   - Discrete **`dt = 0.02 s`**, horizon `5.0 s` (`250` steps, `251` trace points), reusing `FRICTION_PROFILES` (`low: {drag: 1.8, coulomb: 1.5}`, `normal: {drag: 3.2, coulomb: 4.0}`, `high: {drag: 4.8, coulomb: 8.0}`) and `K_DRIVE = 2.8`:
     - `'time'`: `u = t < targetCm / 85 ? 100 : 0`
     - `'bang-bang'`: `u = err > deadbandCm ? powerPct : err < -deadbandCm ? -powerPct : 0` (`deadbandCm` `0.5..10`, `powerPct` `30..100`).
     - `'p'`: `u = clamp(kp * err, -100, 100)`
     - `'pd'`: `deriv = k === 0 ? 0 : (err - prevErr) / dt`; `u = clamp(kp * err + kd * deriv, -100, 100)`.
     - `'pid'`: conditional integration (`|err| < antiWindupCm` → `integral = clamp(integral + err * dt, -30, 30)`, else `integral *= 0.9`), exit `deadbandCm` stops motor (`u = 0`) when `|err| <= deadbandCm && |v| < 2.0`.
     - `'slew-gyro'` (Builder Call — exact coupled forward PD + slew + heading drift):
       - Forward `rawDrive = clamp(1.8 * err + 0.30 * deriv, -100, 100)` is slew-limited first: `driveU = prevDriveU + clamp(rawDrive - prevDriveU, -slewStepPct, slewStepPct)` (`slewStepPct`: `2..50` %/step; `50` effectively unthrottled, `6–10` smooths launch).
       - Gyro heading loop: `turnCorr = clamp(kpGyro * (-headingErrDeg), -35, 35)` (`kpGyro`: `0.0..3.0`, `driftBiasDeg`: `-15..15` deg/s at `60 cm/s`).
       - Differential mixing: `leftU = clamp(driveU + turnCorr, -100, 100)`, `rightU = clamp(driveU - turnCorr, -100, 100)`, forward command `u = (leftU + rightU) / 2`.
       - Heading kinematics per step: `omegaDeg = (Math.abs(v) / 60) * driftBiasDeg + 1.4 * turnCorr`, `headingErrDeg += omegaDeg * dt`. (Verified in `jsc`: `driftBiasDeg = 10`, `kpGyro = 0` drifts to `~16.5°`; `kpGyro = 1.8` holds `finalHeadingErrorDeg ≈ 0.00°`.)
   - **Mode switching vs. comparison (Builder Call):** Paired entries (`ctrl-open-loop-bangbang` switches `'time' | 'bang-bang'` via a `mode` segmented pill; `ctrl-p-pd` switches `'p' | 'pd'`). In `ctrl-slew-gyro-straight`, `simulateControlPattern('slew-gyro', ...)` also computes the unassisted `kpGyro: 0` baseline heading trace so the Canvas renders both the drift baseline (dashed) and active Gyro-corrected heading!
   - Returns `{ patternId, trace, finalXCm, finalErrorCm, overshootPct, settlingTimeS, maxHeadingErrorDeg, finalHeadingErrorDeg, peakOutputPct, peakStepDeltaPct }`.
2. **`computeEncoderConversion(params)`:**
   - Inputs: `wheelCircumferenceMm` (`100..400`, default `200`), `gearRatio` (`0.2..5.0`, default `1.0`), `targetCm` (`10..300`, default `100`), `ticksPerRev` (`360` VEX IQ deg or `900` V5 18:1 or `300` V5 6:1).
   - Outputs: `wheelRevs = (targetCm * 10) / wheelCircumferenceMm`, `motorRevs = wheelRevs * gearRatio`, `motorDegrees = motorRevs * 360`, `totalTicks = motorRevs * ticksPerRev`, `cmPerTick = (wheelCircumferenceMm / 10) / (gearRatio * ticksPerRev)`.
3. **`computeCompoundGearMath(params)`:**
   - Inputs: `N1`, `N2` (`12..84`), `N3`, `N4` (`12..84`, with stage-2 toggle or `N3 = N4 = 12` for single stage), `motorFreeRpm` (`100 | 120 | 200 | 600`), `motorStallNm` (`0.41 | 2.1`).
   - Outputs: `stage1Ratio = N2 / N1`, `stage2Ratio = N4 / N3`, `totalRatio = stage1Ratio * stage2Ratio`, `outputRpm = motorFreeRpm / totalRatio`, `stallTorqueNm = motorStallNm * totalRatio`, `recommendedSafeTorqueNm = stallTorqueNm * 0.5`.
4. **`computeArmCodeMath(params)`:**
   - Delegates directly to `computeVexArm(params)` from `src/labs/vex-iq-arm/physics.js` (zero duplication).
5. **`computeArcadeMixing(params)`:**
   - Inputs: `throttle` (`-100..100`), `turn` (`-100..100`), `deadband` (`0..15`), `curveMode` (`'linear' | 'squared'`).
   - Deadband: if `|val| < deadband`, `0`.
   - Curve: `'squared'` maps `sign(v) * (v * v) / 100`.
   - Raw mixing: `rawLeft = curvedThrottle + curvedTurn`, `rawRight = curvedThrottle - curvedTurn`.
   - Desaturation: `maxMag = Math.max(Math.abs(rawLeft), Math.abs(rawRight), 100)`, `scale = 100 / maxMag`, `leftPct = rawLeft * scale`, `rightPct = rawRight * scale`, `wasDesaturated = maxMag > 100`.

### 4.3 Catalog Entries (`src/library/catalog.js`)
Each entry defines:
- `id`, `category` (`'control' | 'math'`), `level` (`'fundamental' | 'intermediate' | 'advanced'`), `title`, `subtitle`, `tags` (`string[]`), `relatedLabId` (optional), `summaryByDepth` (`elementary`, `highschool`, `university`), `getKnowledge(params, result, depth)` (Builder Call — returns `{ title, summary, bullets, formulas, note }` with `{ label, tex, fallback, displayMode }` formula descriptors compatible with `renderKnowledgePanel()` in `src/core/controls.js`, including depth-tailored pitfalls in `bullets`/`note`), `pseudocode` (`string`), `cpp` (`string`), `simulatorKind` (`'control' | 'encoder' | 'gear' | 'arm' | 'arcade'`), `defaultSimParams`, `controlsSchema`, `compute(params)`, `getTelemetry(params, result)`, `render(canvas, params, result)`.

---

## 5. Testing & Verification Plan

- `tests/code-library.test.js`:
  - `highlightCode` escapes `<script>` / `<iostream>` safely, preserves raw text semantically, highlights comments/keywords/numbers cleanly.
  - `simulateControlPattern` covers `time`, `bang-bang`, `p`, `pd`, `pid`, `slew-gyro` — finite traces (`251` points), Bang-Bang oscillation vs PD damping, PID anti-windup & deadband, Slew Rate limits step delta `|u[k] - u[k-1]| <= slewStepPct + 1e-6`, Gyro Hold reduces `finalHeadingErrorDeg`.
  - `computeEncoderConversion`, `computeCompoundGearMath`, `computeArcadeMixing` (deadband zeroes small stick drift, squared curve halves output at 50% stick (`25%`), desaturation keeps `leftPct - rightPct` turn authority proportional while clamping `max(|leftPct|, |rightPct|) === 100`).
  - Catalog invariants: 8 unique entries (`4` control, `4` math), every entry has non-empty `pseudocode` & `cpp`, all 3 depth tiers (`elementary`, `highschool`, `university`), valid formula descriptors, and mock-canvas render bounds across `640×400`, `360×270`, and `300×225`.
- Update `tests/physics.test.js` to import `./code-library.test.js` and test `parseRoute('#/library')` & `parseRoute('#/library/ctrl-pid-antiwindup')`.
- Browser E2E: verify Hub ↔ Library switching, search & category/level filters, detail view Pseudocode ↔ C++ tabs + Side-by-Side + Copy button, live dry-run simulator controls & Canvas, `tests/run.html` 100% pass, and `375×812` mobile zero-overflow/zero-clipping.
