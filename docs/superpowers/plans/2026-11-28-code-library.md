# Code & Formula Reference Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a searchable, interactive Code & Formula Reference Library (`#/library` and `#/library/:id`) covering 4 Control/PID patterns and 4 Engineering/Robotics Calculation patterns in framework-agnostic C++17 and Pseudocode, with XSS-safe syntax highlighting, Copy button, 3-tier depth knowledge, live dry-run Canvas simulations, and full unit/E2E verification.

**Architecture:** Modular ES2022 layers under `src/library/` sharing `src/core/*` (`controls.js`, `canvasUtils.js`, `mathRender.js`, `depth.js`) and reusing pure physics helpers (`src/labs/vex-iq-pid/physics.js`, `src/labs/vex-iq-arm/physics.js`). `codeHighlight.js`, `simulator.js`, and `catalog.js` contain zero top-level DOM/Canvas references so `jsc -m` runs all tests headlessly. `src/main.js` adds `#/library` and `#/library/:id` routes plus top navigation state synced across views.

**Tech Stack:** HTML5, CSS3, Vanilla ES2022 Modules, HTML5 Canvas 2D, KaTeX CDN + Unicode fallback, macOS JavaScriptCore (`jsc -m`), Python 3 `http.server` + Browser E2E.

**Spec:** [2026-11-28-code-library-design.md](file:///Users/chequeky/Documents/project_learning/docs/superpowers/specs/2026-11-28-code-library-design.md)

## Global Constraints

- Primary UI and explanations in Thai, paired with standard English engineering terms in parentheses or labels.
- Zero-build static deployment: native ES2022 modules running cleanly over `python3 -m http.server` and GitHub Pages.
- `src/library/codeHighlight.js`, `src/library/simulator.js`, and `src/library/catalog.js` MUST have ZERO top-level references to `window`, `document`, or `Canvas` so `jsc -m tests/physics.test.js` runs headlessly.
- All code snippets MUST be framework-agnostic C++17 (`std::clamp`, `std::fabs`, `std::cos`, pure structs/functions with concise VEXcode mapping comments) alongside structured Pseudocode.
- `highlightCode` MUST escape `&`, `<`, `>`, `"`, `'` before wrapping syntax tokens in `<span class="tok-*">`.
- `src/library/renderer.js` MUST guard `!canvas`/`!ctx`, clear and fill background (`COLORS.bg`), clip banners, and fit all labels within `640×400`, `360×270`, and `300×225`.

## Review Focus

- **XSS & regex double-wrapping in `highlightCode`:** C++ snippets containing `<iostream>`, `std::clamp<double>`, `<=`, `>=`, strings containing keywords (`"if return 123"`), or raw `<script>` strings must never render unescaped HTML or corrupt `<span class="tok-*">` tags.
- **Control pattern edge cases (`time`, `bang-bang`, `p`, `pd`, `pid`, `slew-gyro`):** `deadbandCm = 0.5..10`, `slewStepPct = 2..50`, `kpGyro = 0..3.0`, `driftBiasDeg = -15..15`, `antiWindupCm = 5..40` must produce finite `251`-point traces without `NaN`s, with Slew delta bounded (`|u_drive[k] - u_drive[k-1]| <= slewStepPct + 1e-6`) and Gyro holding `|finalHeadingErrorDeg|` smaller than `kpGyro = 0`.
- **Arcade desaturation & zero inputs:** `throttle = 100, turn = 100` must scale `leftPct`/`rightPct` proportionally without exceeding `100%` (`leftPct = 100, rightPct = 0`), and values inside `deadband` must zero cleanly to `0` (no `-0`).
- **Search & filter interaction in `#/library`:** Typing queries with regex metacharacters (`C++`, `std::`, `(`, `[`) or switching Category/Level pills must filter safely without throwing or breaking DOM escaping.
- **Mobile `375×812` header & code blocks:** Adding `.primary-nav` (`Labs` | `Library`) in `.header-inner` alongside `.depth-switcher`, code viewer tabs, and `303×227` Canvas must produce zero horizontal page overflow (`scrollWidth <= 375`).

---

### Task 1: XSS-Safe Syntax Highlighter (`src/library/codeHighlight.js`)

**Files:**
- Create: `src/library/codeHighlight.js`
- Create: `tests/code-library.test.js`

**Interfaces:**
- Consumes: `src/core/mathRender.js` (`escapeHtml`)
- Produces: `highlightCode(source, language = 'cpp') -> string`

- [ ] **Step 1: Write failing `highlightCode` tests in `tests/code-library.test.js`**

Test:
1. Escapes `<script>alert("x")</script>` and `<iostream>` / `std::clamp<double>` safely (`!<script>`, contains `&lt;iostream&gt;`).
2. Highlights C++ comments (`// ...`), strings (`"if 42"` without wrapping `if` or `42` inside string), keywords (`const`, `double`, `return`, `std`, `clamp`), and numbers without corrupting span attributes.
3. Highlights Pseudocode keywords (`FUNCTION`, `IF`, `THEN`, `ELSE`, `WHILE`, `RETURN`), `#` comments, and numbers cleanly.

- [ ] **Step 2: Run `jsc -m tests/code-library.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/code-library.test.js`
Expected: FAIL because `src/library/codeHighlight.js` does not exist yet.

- [ ] **Step 3: Implement `src/library/codeHighlight.js`**

Single-pass tokenizer on raw `source` string matching `(comment)|(string)|(word)|(number)|(other)`: each matched token is HTML-escaped via `escapeHtml()` before wrapping in `<span class="tok-comment|tok-string|tok-kw|tok-num">`, guaranteeing zero double-wrapping and full XSS safety.

- [ ] **Step 4: Run `jsc -m tests/code-library.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/code-library.test.js`
Expected: PASS (`3/3 passed`).

- [ ] **Step 5: Commit Task 1**

```bash
git add src/library/codeHighlight.js tests/code-library.test.js
git commit -m "feat(library): add zero-dependency XSS-safe syntax highlighter"
```

---

### Task 2: Library Simulation Engine (`src/library/simulator.js`) & Canvas Renderer (`src/library/renderer.js`)

**Files:**
- Create: `src/library/simulator.js`
- Create: `src/library/renderer.js`
- Modify: `tests/code-library.test.js`

**Interfaces:**
- Consumes: `src/labs/vex-iq-pid/physics.js` (`FRICTION_PROFILES`), `src/labs/vex-iq-arm/physics.js` (`computeVexArm`), `src/labs/vex-iq-specs.js` (`VEX_IQ_LOOP_DT`), `src/core/{canvasUtils.js, mathRender.js}`
- Produces:
  - `simulateControlPattern(patternId, params) -> { patternId, trace, baselineHeadingTrace, finalXCm, finalErrorCm, overshootPct, settlingTimeS, maxHeadingErrorDeg, finalHeadingErrorDeg, peakOutputPct, peakStepDeltaPct }`
  - `computeEncoderConversion(params) -> { wheelCircumferenceMm, gearRatio, targetCm, ticksPerRev, wheelRevs, motorRevs, motorDegrees, totalTicks, cmPerTick }`
  - `computeCompoundGearMath(params) -> { N1, N2, N3, N4, useTwoStage, stage1Ratio, stage2Ratio, totalRatio, motorFreeRpm, motorStallNm, outputRpm, stallTorqueNm, recommendedSafeTorqueNm }`
  - `computeArmCodeMath(params)` (delegates to `computeVexArm`)
  - `computeArcadeMixing(params) -> { throttle, turn, deadband, curveMode, curvedThrottle, curvedTurn, rawLeft, rawRight, leftPct, rightPct, wasDesaturated }`
  - `renderLibraryCanvas(canvas, kind, params, result)`

- [ ] **Step 1: Add failing `simulator.js` and `renderer.js` tests to `tests/code-library.test.js`**

Test all 6 `simulateControlPattern` modes (`time`, `bang-bang`, `p`, `pd`, `pid`, `slew-gyro` — verifying Slew delta cap `<= slewStepPct + 1e-6`, Gyro heading error reduction vs `kpGyro = 0`, anti-windup & deadband), `computeEncoderConversion`, `computeCompoundGearMath`, `computeArcadeMixing` (deadband, squared curve, desaturation), and `renderLibraryCanvas` (`clearRect`, bg `fillRect`, bounds on `640×400`, `360×270`, `300×225`).

- [ ] **Step 2: Run `jsc -m tests/code-library.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/code-library.test.js`
Expected: FAIL because `src/library/simulator.js` and `src/library/renderer.js` do not exist yet.

- [ ] **Step 3: Implement `src/library/simulator.js` and `src/library/renderer.js`**

- `simulator.js`: exact models from Spec §4.2, safe clamping, `-0` normalization.
- `renderer.js`: crisp visualizations for all 5 `simulatorKind`s (`'control'` dual `x(t)` + `u(t)` or heading plot with dashed `kpGyro=0` baseline; `'encoder'` wheel unroll & degree arc; `'gear'` ratio/torque bar chart; `'arm'` arm/rubber/motor load visual; `'arcade'` left/right motor differential bars showing raw vs desaturated `%`), with `clearRect`, `COLORS.bg`, clipped banners, and responsive scaling across `640×400`, `360×270`, and `300×225`.

- [ ] **Step 4: Run `jsc -m tests/code-library.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/code-library.test.js`
Expected: PASS (all highlighter + simulator + renderer tests passing).

- [ ] **Step 5: Commit Task 2**

```bash
git add src/library/simulator.js src/library/renderer.js tests/code-library.test.js
git commit -m "feat(library): add pattern simulation engine and responsive canvas renderer"
```

---

### Task 3: 8-Entry Reference Catalog (`src/library/catalog.js`)

**Files:**
- Create: `src/library/catalog.js`
- Modify: `tests/code-library.test.js`

**Interfaces:**
- Consumes: `src/library/{simulator.js, renderer.js}`, `src/core/{depth.js, mathRender.js}`
- Produces: `LIBRARY_CATEGORIES`, `LIBRARY_LEVELS`, `LIBRARY_ENTRIES`, `getLibraryEntryById(id)`, `filterLibraryEntries({ query, category, level })`

- [ ] **Step 1: Add failing catalog invariant & filter tests to `tests/code-library.test.js`**

Verify 8 unique entries (`4` control, `4` math), each has `pseudocode`, `cpp` (framework-agnostic C++17), all 3 depth tiers via `getKnowledge(params, result, tier)` with `{ label, tex, fallback, displayMode }` formula descriptors, non-empty `getTelemetry`, valid `render()`, and safe `filterLibraryEntries` handling regex-like search strings (`"C++"`, `"std::"`, `"["`).

- [ ] **Step 2: Run `jsc -m tests/code-library.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/code-library.test.js`
Expected: FAIL because `src/library/catalog.js` does not exist yet.

- [ ] **Step 3: Implement `src/library/catalog.js`**

Write all 8 complete entries (`ctrl-open-loop-bangbang`, `ctrl-p-pd`, `ctrl-pid-antiwindup`, `ctrl-slew-gyro-straight`, `math-encoder-distance`, `math-gear-ratio-torque`, `math-arm-gravity-band`, `math-arcade-drive-mixing`) with authentic Thai explanations & pitfalls across 3 depth tiers, crisp Pseudocode + framework-agnostic C++17 implementations, interactive `controlsSchema`, telemetry, and canvas render calls.

- [ ] **Step 4: Run `jsc -m tests/code-library.test.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/code-library.test.js`
Expected: PASS (all highlighter, simulator, renderer, and catalog tests pass).

- [ ] **Step 5: Commit Task 3**

```bash
git add src/library/catalog.js tests/code-library.test.js
git commit -m "feat(library): add 8-entry Pseudocode and C++ reference catalog"
```

---

### Task 4: Library Views, Navigation, Styles, Unified Tests & Browser E2E

**Files:**
- Create: `src/library/view.js`
- Modify: `index.html`
- Modify: `styles/main.css`
- Modify: `src/main.js`
- Modify: `tests/physics.test.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: `src/library/{catalog.js, codeHighlight.js}`, `src/core/{controls.js, depth.js, mathRender.js}`
- Produces: `mountLibraryCatalog(appEl, state, onDepthReady)`, `mountLibraryDetail(appEl, entryId, state, onDepthReady)`

- [ ] **Step 1: Update `tests/physics.test.js` with `./code-library.test.js` and `#/library` route tests (RED)**

Import `./code-library.test.js` and add assertions in `Lab Registry Invariants` (or a `Router Parsing` suite) checking `parseRoute('#/library')` -> `{ view: 'library' }` and `parseRoute('#/library/ctrl-pid-antiwindup')` -> `{ view: 'library-detail', entryId: 'ctrl-pid-antiwindup' }`.

- [ ] **Step 2: Run `jsc -m tests/physics.test.js` to verify RED**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js`
Expected: FAIL on `parseRoute('#/library')` returning `{ view: 'hub' }`.

- [ ] **Step 3: Implement `src/library/view.js`, update `index.html`, `styles/main.css`, `src/main.js`, and `README.md`**

- `src/library/view.js`:
  - `mountLibraryCatalog`: renders hero, keyword search input (keeping focus/caret cleanly without re-creating input on keystroke!), category & level filter pills, and entry cards linking to `#/library/<id>`.
  - `mountLibraryDetail`: renders breadcrumb + optional cross-link to `#/lab/<relatedLabId>`, Code Viewer (`Pseudocode` | `C++` | `Side-by-Side` on desktop) using `highlightCode()` + Copy button with `"คัดลอกแล้ว ✓"` feedback, interactive dry-run simulator (`createLabControls` + HiDPI Canvas + `renderTelemetry`), and depth-aware `renderKnowledgePanel()` synced with global depth switcher!
- `index.html` & `styles/main.css`: add `.primary-nav` (`ห้องทดลอง (Labs)` | `คลังโค้ด & สูตร (Library)`) responsive at `375px`, plus `.library-*`, `.code-viewer`, and `.tok-*` syntax highlighting styles.
- `src/main.js`: update `parseRoute` for `#/library` and `#/library/:id`, sync active `.primary-nav-link` state, and wire `mountLibraryCatalog` / `mountLibraryDetail` cleanly with `cleanupView()`.

- [ ] **Step 4: Run `jsc -m tests/physics.test.js` and `jsc -m src/main.js` to verify GREEN**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js && /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m src/main.js`
Expected: PASS across all suites (0 failed).

- [ ] **Step 5: Commit Task 4, run Final Whole-Branch Review & Browser E2E Verification**

```bash
git add src/library/view.js index.html styles/main.css src/main.js tests/physics.test.js README.md
git commit -m "feat(library): wire Code & Formula Library UI, navigation, and routing"
```
Then run Browser E2E (`tests/run.html`, Hub ↔ Library nav, search & filters, Pseudocode/C++/Side-by-Side/Copy, live dry-run simulator & KaTeX across all 3 depth tiers, `375×812` mobile overflow check, `0` console/page errors) and whole-branch final review before merging to `main` and pushing to GitHub.
