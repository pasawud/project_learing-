# Engineering & Science Interactive Learning Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a zero-build, modular interactive engineering and science web app (Gears, Torque & Levers, Fluid Pressure & Hydraulics, Waves & Pendulum) with a 3-tier depth switcher (`elementary`, `highschool`, `university`), presets/challenges, automated tests, and push to `https://github.com/pasawud/project_learing-`.

**Architecture:** Native ES2022 Modules (`<script type="module">`) with a central lab registry (`src/labs/registry.js`) and a shared app shell (`src/main.js`) providing hash routing (`#/`, `#/lab/:id`), global depth state, and responsive 2-column lab workspace. Every lab cleanly separates pure deterministic physics (`physics.js`, testable headlessly with `jsc -m`), high-DPI Canvas rendering (`renderer.js`), and 3-tier Thai/English explanations + live formula substitution + presets/challenges (`content.js`).

**Tech Stack:** HTML5, CSS3 (custom properties, responsive Grid/Flexbox), Vanilla JavaScript ES2022 Modules, HTML5 Canvas 2D, KaTeX (jsDelivr CDN with Unicode/HTML fallback), macOS JavaScriptCore (`jsc -m`) for headless unit tests, Python 3 `http.server` + browser verification.

**Spec:** [2026-11-27-engineering-science-lab-design.md](file:///Users/chequeky/Documents/project_learning/docs/superpowers/specs/2026-11-27-engineering-science-lab-design.md)

## Global Constraints

- Primary UI and explanations in Thai, paired with standard English engineering terms in parentheses or labels.
- Zero-build static deployment: must work over `python3 -m http.server` and GitHub Pages without Node.js, npm, or any bundler.
- Every `src/labs/<id>/physics.js` module MUST export pure deterministic functions with zero references to `window`, `document`, or `Canvas` so tests run cleanly in `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m`. Furthermore, UI/renderer modules (`controls.js`, `renderer.js`, `labs/*/index.js`) MUST NOT access `window` or `document` at top-level import time so `registry.js` and lab metadata/challenge predicates can also be tested in `jsc -m`.
- Dedicated `git init -b main` inside `/Users/chequeky/Documents/project_learning` before any commits or push so `/Users/chequeky/.git` is never touched.
- Core Hydraulics press calculations remain ideal Pascal across all depth tiers; `fluid` density drives visual tint and a clearly labeled University-tier hydrostatic head comparison readout $\Delta P_h = \rho g \Delta h$.
- Gears v1 supports `2-gear` and `3-gear-idler` modes only (4-gear coaxial compound mode deferred post-v1).

## Review Focus

- **Extreme / zero inputs:** `omega1 = 0` or `-120` in Gears, `N1 = 8` vs `N2 = 48`, `theta = 15°` or `165°` in Torque, `damping = 0` over 20s RK4 integration in Pendulum, and `d1 = d2` in Hydraulics must never produce `NaN`, `Infinity`, division by zero, or runaway RK4 energy.
- **Mode switching state & listeners:** Switching `2-gear` ↔ `3-gear-idler`, `wrench` ↔ `balance`, or `pendulum` ↔ `wave` must cleanly swap visible controls, update formulas, and cancel prior animation frames when navigating between labs.
- **KaTeX offline / CDN fallback:** When `window.katex` is undefined (offline or blocked CDN), `renderMath()` must render readable plain Unicode/HTML math without throwing or leaking raw unstyled LaTeX errors.
- **High-DPI & responsive Canvas sizing:** Resizing between desktop 2-column (`>= 960px`) and mobile (`< 960px`) must rescale Canvas via `devicePixelRatio` without blurred strokes or clipped force arrows/gears.
- **Git repository isolation:** All git commands must execute against `/Users/chequeky/Documents/project_learning/.git` (`origin` = `https://github.com/pasawud/project_learing-.git`), never staging parent directory files.

---

### Task 1: Project Scaffolding, Core Utilities & Test Harness

**Files:**
- Create: `.gitignore`
- Create: `README.md`
- Create: `index.html`
- Create: `styles/main.css`
- Create: `src/core/depth.js`
- Create: `src/core/mathRender.js`
- Create: `src/core/canvasUtils.js`
- Create: `src/core/controls.js`
- Create: `tests/assert.js`
- Create: `tests/core.test.js`
- Create: `tests/run.html`

**Interfaces:**
- Consumes: none (foundational layer)
- Produces:
  - `src/core/depth.js`: `DEPTH_TIERS` (`['elementary', 'highschool', 'university']`), `DEPTH_META`, `normalizeDepth(tier)`, `readDepthPreference(storage)`, `writeDepthPreference(tier, storage)`
  - `src/core/mathRender.js`: `formatNumber(value, decimals = 2)`, `renderMath(tex, fallbackText, displayMode = false)`, `mountMath(el, tex, fallbackText, displayMode = false)`
  - `src/core/canvasUtils.js`: `COLORS`, `setupHiDPICanvas(canvas, logicalWidth, logicalHeight)`, `drawArrow(ctx, x1, y1, x2, y2, opts)`, `drawGrid(ctx, w, h, step)`
  - `src/core/controls.js`: `createLabControls({ container, schema, state, depth, onChange })`, `renderTelemetry(container, items)`, `renderPresets(container, presets, state, onSelect)`
  - `tests/assert.js`: `assertEqual`, `assertNear`, `assertTrue`, `runSuite(name, tests)`

- [ ] **Step 1: Write `tests/assert.js` and failing `tests/core.test.js`**

```js
// tests/core.test.js
import { runSuite, assertEqual, assertTrue } from './assert.js';
import { DEPTH_TIERS, normalizeDepth, readDepthPreference, writeDepthPreference } from '../src/core/depth.js';
import { formatNumber, renderMath } from '../src/core/mathRender.js';

runSuite('Core Utilities', [
  ['DEPTH_TIERS has 3 ordered levels', () => {
    assertEqual(DEPTH_TIERS.join(','), 'elementary,highschool,university');
  }],
  ['normalizeDepth falls back to elementary on invalid value', () => {
    assertEqual(normalizeDepth('phd'), 'elementary');
    assertEqual(normalizeDepth('highschool'), 'highschool');
  }],
  ['depth preference reads/writes mock storage safely', () => {
    const store = new Map();
    const mockStorage = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    };
    writeDepthPreference('university', mockStorage);
    assertEqual(readDepthPreference(mockStorage), 'university');
  }],
  ['formatNumber handles zero, negatives, NaN gracefully', () => {
    assertEqual(formatNumber(3.14159, 2), '3.14');
    assertEqual(formatNumber(-0.0001, 2), '0.00');
    assertEqual(formatNumber(Number.NaN, 2), '—');
  }],
  ['renderMath uses readable fallback when KaTeX is unavailable', () => {
    const html = renderMath('\\tau = r F', 'τ = r · F');
    assertTrue(html.includes('τ = r · F'));
    assertTrue(!html.includes('undefined'));
  }],
]);
```

- [ ] **Step 2: Run `jsc -m tests/core.test.js` to verify it fails**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/core.test.js`
Expected: FAIL because `src/core/depth.js` and `src/core/mathRender.js` do not exist yet.

- [ ] **Step 3: Implement `.gitignore`, `README.md`, `src/core/depth.js`, `src/core/mathRender.js`, `src/core/canvasUtils.js`, `src/core/controls.js`, `index.html`, `styles/main.css`, and `tests/run.html`**

Key behaviors:
- `src/core/depth.js`: exports `DEPTH_TIERS`, `DEPTH_META` (Thai labels: `ประถม (เข้าใจง่าย)`, `มัธยม (สูตรคำนวณ)`, `มหาลัย (เชิงลึก)`, colors, badge descriptions), `normalizeDepth(tier)`, `readDepthPreference(storage)`, `writeDepthPreference(tier, storage)` (wrapped in `try/catch` for restricted storage).
- `src/core/mathRender.js`: `formatNumber(value, decimals)` returns `'—'` for non-finite values and normalizes `-0` to `0`; `renderMath(tex, fallbackText, displayMode)` uses `globalThis.katex?.renderToString` when available, otherwise escapes HTML and wraps `fallbackText` inside `<code class="math-fallback">` so offline mode is clean and readable.
- `src/core/canvasUtils.js`: exports `COLORS` matching spec (`input: '#4f46e5'`, `output: '#ea580c'`, `success: '#059669'`, `accent: '#0284c7'`, `ink: '#0f172a'`, `muted: '#64748b'`), `setupHiDPICanvas`, `drawArrow`, `drawGrid`.
- `src/core/controls.js`: declarative renderer for segmented mode toggles, range sliders with live numeric badge, select pills, presets + mini-challenge status banner, telemetry grid, and 3-tier knowledge panel.
- `index.html`: includes Google Fonts (`IBM Plex Sans Thai`, `JetBrains Mono`), KaTeX v0.16.11 stylesheet + script (with `defer`), header with Hub link `#/` and global 3-tier segmented depth switcher, main `#app` mount point, and `<script type="module" src="./src/main.js"></script>`.
- `styles/main.css`: complete design tokens, scientific-notebook aesthetic, 2-column desktop (`>= 960px`) and single-column mobile layout, custom range sliders, challenge pass/pending banners, and depth-tier badge accents.

- [ ] **Step 4: Run `jsc -m tests/core.test.js` to verify it passes**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/core.test.js`
Expected: PASS (`5/5 passed`).

- [ ] **Step 5: Initialize local git repository & commit Task 1 + spec/plan docs**

```bash
git -C /Users/chequeky/Documents/project_learning init -b main
git -C /Users/chequeky/Documents/project_learning add .gitignore README.md index.html styles src/core tests docs
git -C /Users/chequeky/Documents/project_learning commit -m "chore: scaffold app shell, core utilities, and test harness"
```

---

### Task 2: Gears Physics Engine & Lab Module (`gears`)

**Files:**
- Create: `src/labs/gears/physics.js`
- Create: `src/labs/gears/renderer.js`
- Create: `src/labs/gears/content.js`
- Create: `src/labs/gears/index.js`
- Create: `tests/gears.test.js`

**Interfaces:**
- Consumes: `src/core/canvasUtils.js`, `src/core/mathRender.js`
- Produces:
  - `computeGearTrain({ mode, N1, N2, NIdler, omega1, torque1, efficiency }) -> { mode, ratio, omega1, omegaIdler, omega2, torque1, torque2, powerIn, powerOut, efficiency, pitchVelocityRatio, directionLabel }`
  - `stepGearAngles(angles, result, dt) -> { phi1, phiIdler, phi2 }`
  - `gearsLab` (lab object for registry)

- [ ] **Step 1: Write failing `tests/gears.test.js`**

```js
// tests/gears.test.js
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeGearTrain, stepGearAngles } from '../src/labs/gears/physics.js';

runSuite('Gears Physics', [
  ['2-gear 16->32 halves speed, reverses direction, doubles ideal torque', () => {
    const res = computeGearTrain({ mode: '2-gear', N1: 16, N2: 32, NIdler: 20, omega1: 60, torque1: 10, efficiency: 100 });
    assertNear(res.ratio, 2.0, 1e-6);
    assertNear(res.omega2, -30, 1e-6);
    assertNear(res.torque2, 20, 1e-6);
    assertNear(res.powerIn, res.powerOut, 1e-6);
  }],
  ['3-gear-idler preserves input direction and ratio N2/N1 regardless of NIdler', () => {
    const res = computeGearTrain({ mode: '3-gear-idler', N1: 16, N2: 32, NIdler: 24, omega1: 60, torque1: 10, efficiency: 100 });
    assertNear(res.ratio, 2.0, 1e-6);
    assertNear(res.omega2, 30, 1e-6);
    assertNear(res.omegaIdler, -40, 1e-6);
  }],
  ['efficiency reduces output torque and power linearly without altering speed', () => {
    const res = computeGearTrain({ mode: '2-gear', N1: 10, N2: 40, NIdler: 20, omega1: 100, torque1: 10, efficiency: 80 });
    assertNear(res.omega2, -25, 1e-6);
    assertNear(res.torque2, 32, 1e-6);
    assertNear(res.powerOut, res.powerIn * 0.8, 1e-6);
  }],
  ['zero and negative input speeds produce finite outputs with proper signs', () => {
    const zero = computeGearTrain({ mode: '2-gear', N1: 8, N2: 48, NIdler: 20, omega1: 0, torque1: 10, efficiency: 95 });
    assertEqual(zero.omega2, 0);
    assertTrue(Number.isFinite(zero.powerIn) && Number.isFinite(zero.powerOut));
    const neg = computeGearTrain({ mode: '2-gear', N1: 16, N2: 32, NIdler: 20, omega1: -120, torque1: 10, efficiency: 100 });
    assertNear(neg.omega2, 60, 1e-6);
  }],
  ['stepGearAngles advances phases consistently with meshing ratio', () => {
    const res = computeGearTrain({ mode: '2-gear', N1: 16, N2: 32, NIdler: 20, omega1: 60, torque1: 10, efficiency: 100 });
    const next = stepGearAngles({ phi1: 0, phiIdler: 0, phi2: 0 }, res, 0.25);
    assertNear(next.phi1, Math.PI / 2, 1e-6);
    assertNear(next.phi2, -Math.PI / 4, 1e-6);
  }],
]);
```

- [ ] **Step 2: Run `jsc -m tests/gears.test.js` to verify it fails**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/gears.test.js`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/labs/gears/physics.js`, `renderer.js`, `content.js`, and `index.js`**

Key details:
- `physics.js`: clamps inputs to safe minimums (`N1 >= 8`, `N2 >= 8`, `NIdler >= 8`, `efficiency` in `50..100`), computes `ratio = N2 / N1`, `omegaIdler`, `omega2`, `torque2`, `powerIn = Math.abs(torque1 * omega1 * Math.PI / 30)`, `powerOut = powerIn * (efficiency / 100)`.
- `renderer.js`: draws involute-inspired trapezoidal spur teeth around pitch circles scaled dynamically to fit canvas width, computes exact mesh phase offset (`Math.PI / N2 + ...`) so driver → idler → driven teeth never overlap, renders directional arc arrows and RPM/N labels.
- `content.js`: 3-tier Thai/English explanations + live KaTeX formulas + 4 presets including Challenge ("ตั้งเฟืองให้ได้แรงบิดขาออก $\ge 30\text{ N}\cdot\text{m}$ โดยที่ $\tau_1 = 10\text{ N}\cdot\text{m}$ และหมุนทิศเดียวกับเฟืองต้นกำลัง").

- [ ] **Step 4: Run `jsc -m tests/gears.test.js` to verify it passes**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/gears.test.js`
Expected: PASS (`5/5 passed`).

- [ ] **Step 5: Commit Gears module**

```bash
git -C /Users/chequeky/Documents/project_learning add src/labs/gears tests/gears.test.js
git -C /Users/chequeky/Documents/project_learning commit -m "feat: implement gears physics, meshing renderer, and 3-tier lab content"
```

---

### Task 3: Torque & Levers Physics Engine & Lab Module (`torque`)

**Files:**
- Create: `src/labs/torque/physics.js`
- Create: `src/labs/torque/renderer.js`
- Create: `src/labs/torque/content.js`
- Create: `src/labs/torque/index.js`
- Create: `tests/torque.test.js`

**Interfaces:**
- Consumes: `src/core/canvasUtils.js`, `src/core/mathRender.js`
- Produces:
  - `computeWrenchTorque({ r, F, thetaDeg }) -> { r, F, thetaDeg, thetaRad, torque, rPerp, fPerp }`
  - `computeBalanceBeam({ r1, F1, r2, F2 }) -> { torqueCCW, torqueCW, netTorque, isBalanced }`
  - `stepBeamMotion(state, netTorque, dt) -> { angleRad, angularVel }`
  - `torqueLab`

- [ ] **Step 1: Write failing `tests/torque.test.js`**

```js
// tests/torque.test.js
import { runSuite, assertNear, assertTrue } from './assert.js';
import { computeWrenchTorque, computeBalanceBeam, stepBeamMotion } from '../src/labs/torque/physics.js';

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
  }],
]);
```

- [ ] **Step 2: Run `jsc -m tests/torque.test.js` to verify it fails**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/torque.test.js`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/labs/torque/physics.js`, `renderer.js`, `content.js`, and `index.js`**

Key details:
- `renderer.js`: In `wrench` mode, draws pivot bolt, wrench arm of scaled length `r`, force vector at angle `thetaDeg`, dashed line of action, and highlighted cyan perpendicular lever arm $r_\perp = r \sin\theta$. In `balance` mode, draws fulcrum triangle, tilting beam at `angleRad`, left/right weights/force arrows, and green equilibrium halo when `isBalanced`.
- `content.js`: 3-tier explanations + live formulas + 3 presets including Challenge ("โหมดคานสมดุล: ทางซ้าย $F_1=60\text{ N}, r_1=1.0\text{ m}$ ให้ตั้ง $F_2=20\text{ N}$ แล้วปรับ $r_2$ จนคานสมดุล").

- [ ] **Step 4: Run `jsc -m tests/torque.test.js` to verify it passes**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/torque.test.js`
Expected: PASS (`5/5 passed`).

- [ ] **Step 5: Commit Torque module**

```bash
git -C /Users/chequeky/Documents/project_learning add src/labs/torque tests/torque.test.js
git -C /Users/chequeky/Documents/project_learning commit -m "feat: implement torque and balance beam lab"
```

---

### Task 4: Hydraulics & Pascal's Law Physics Engine & Lab Module (`hydraulics`)

**Files:**
- Create: `src/labs/hydraulics/physics.js`
- Create: `src/labs/hydraulics/renderer.js`
- Create: `src/labs/hydraulics/content.js`
- Create: `src/labs/hydraulics/index.js`
- Create: `tests/hydraulics.test.js`

**Interfaces:**
- Consumes: `src/core/canvasUtils.js`, `src/core/mathRender.js`
- Produces:
  - `FLUIDS` (`water`, `oil`, `glycerin` with `density`, `label`, `color`)
  - `computeHydraulics({ F1, d1, d2, dx1, fluid }) -> { A1, A2, pressurePa, pressureKPa, F2, mechanicalAdvantage, dx2, workIn, workOut, deltaH, hydrostaticDiffPa, fluidInfo }`
  - `hydraulicsLab`

- [ ] **Step 1: Write failing `tests/hydraulics.test.js`**

```js
// tests/hydraulics.test.js
import { runSuite, assertNear, assertTrue } from './assert.js';
import { FLUIDS, computeHydraulics } from '../src/labs/hydraulics/physics.js';

runSuite('Hydraulics Physics', [
  ['doubling d2 quadruples output force F2 and reduces stroke dx2 to 1/4', () => {
    const base = computeHydraulics({ F1: 50, d1: 4, d2: 8, dx1: 8, fluid: 'oil' });
    const doubled = computeHydraulics({ F1: 50, d1: 4, d2: 16, dx1: 8, fluid: 'oil' });
    assertNear(base.mechanicalAdvantage, 4, 1e-6);
    assertNear(doubled.mechanicalAdvantage, 16, 1e-6);
    assertNear(doubled.F2, base.F2 * 4, 1e-6);
    assertNear(doubled.dx2, base.dx2 / 4, 1e-6);
  }],
  ['work conservation W1 == W2 holds across fluids and diameters', () => {
    const res = computeHydraulics({ F1: 80, d1: 2, d2: 20, dx1: 8, fluid: 'glycerin' });
    assertNear(res.F2, 8000, 1e-5);
    assertNear(res.dx2, 0.08, 1e-6);
    assertNear(res.workIn, res.workOut, 1e-9);
  }],
  ['equal diameters d1 == d2 give 1:1 force and stroke', () => {
    const res = computeHydraulics({ F1: 50, d1: 6, d2: 6, dx1: 5, fluid: 'water' });
    assertNear(res.F2, 50, 1e-6);
    assertNear(res.dx2, 5, 1e-6);
  }],
  ['university hydrostatic head comparison uses fluid density and stroke difference', () => {
    const water = computeHydraulics({ F1: 50, d1: 4, d2: 16, dx1: 5, fluid: 'water' });
    const glyc = computeHydraulics({ F1: 50, d1: 4, d2: 16, dx1: 5, fluid: 'glycerin' });
    assertTrue(glyc.hydrostaticDiffPa > water.hydrostaticDiffPa);
    assertNear(water.F2, glyc.F2, 1e-9);
  }],
]);
```

- [ ] **Step 2: Run `jsc -m tests/hydraulics.test.js` to verify it fails**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/hydraulics.test.js`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/labs/hydraulics/physics.js`, `renderer.js`, `content.js`, and `index.js`**

Key details:
- `physics.js`: converts `d1, d2, dx1` (cm) to SI meters internally where needed (`A = Math.PI * (d / 200) ** 2`), computes `pressurePa = F1 / A1`, `F2 = F1 * (d2 / d1) ** 2`, `dx2 = dx1 * (d1 / d2) ** 2`, `workIn = F1 * (dx1 / 100)`, `workOut = F2 * (dx2 / 100)`, `deltaH = (dx1 + dx2) / 100`, `hydrostaticDiffPa = rho * 9.81 * deltaH`.
- `renderer.js`: draws U-tube cylinders scaled proportionally to `d1` and `d2`, animated stroke push cycle (smoothly oscillating or holding pushed state), fluid level shift, dial pressure gauge, and input/output force vectors.
- `content.js`: 3-tier explanations + live formulas + 3 presets including Challenge ("ออกแรงกด $F_1 = 50\text{ N}$ แล้วยกแรง $F_2 \ge 800\text{ N}$ ได้").

- [ ] **Step 4: Run `jsc -m tests/hydraulics.test.js` to verify it passes**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/hydraulics.test.js`
Expected: PASS (`4/4 passed`).

- [ ] **Step 5: Commit Hydraulics module**

```bash
git -C /Users/chequeky/Documents/project_learning add src/labs/hydraulics tests/hydraulics.test.js
git -C /Users/chequeky/Documents/project_learning commit -m "feat: implement Pascal's law hydraulics lab"
```

---

### Task 5: Waves & Pendulum Physics Engine & Lab Module (`waves`)

**Files:**
- Create: `src/labs/waves/physics.js`
- Create: `src/labs/waves/renderer.js`
- Create: `src/labs/waves/content.js`
- Create: `src/labs/waves/index.js`
- Create: `tests/waves.test.js`

**Interfaces:**
- Consumes: `src/core/canvasUtils.js`, `src/core/mathRender.js`
- Produces:
  - `GRAVITY_PRESETS` (`earth: 9.81`, `moon: 1.62`, `mars: 3.71`)
  - `computePendulumMetrics({ L, g, theta0Deg, damping }) -> { periodSmall, frequency, omega0, nonlinearPeriodFactor }`
  - `stepPendulumRK4(state, params, dt) -> { theta, omega, totalEnergyNorm }`
  - `computeWaveMetrics({ frequency, amplitude, speed }) -> { wavelength, period, angularFreq, waveNumber, maxParticleSpeed }`
  - `waveDisplacement(params, x, t) -> number`
  - `wavesLab`

- [ ] **Step 1: Write failing `tests/waves.test.js`**

```js
// tests/waves.test.js
import { runSuite, assertNear, assertTrue } from './assert.js';
import {
  computePendulumMetrics,
  stepPendulumRK4,
  computeWaveMetrics,
  waveDisplacement,
} from '../src/labs/waves/physics.js';

runSuite('Waves & Pendulum Physics', [
  ['pendulum period follows 2*pi*sqrt(L/g) for small angles', () => {
    const m = computePendulumMetrics({ L: 0.99396, g: 9.81, theta0Deg: 10, damping: 0 });
    assertNear(m.periodSmall, 2.0, 1e-3);
  }],
  ['undamped RK4 pendulum conserves mechanical energy over 20s', () => {
    const params = { L: 1.5, g: 9.81, damping: 0 };
    const theta0 = (25 * Math.PI) / 180;
    let state = { theta: theta0, omega: 0, totalEnergyNorm: 0 };
    const initialE = 1 - Math.cos(theta0);
    for (let i = 0; i < 2000; i += 1) {
      state = stepPendulumRK4(state, params, 0.01);
    }
    assertNear(state.totalEnergyNorm, initialE, 1e-4);
  }],
  ['damped RK4 pendulum loses energy monotonically', () => {
    const params = { L: 1.5, g: 9.81, damping: 0.3 };
    const theta0 = (30 * Math.PI) / 180;
    let state = { theta: theta0, omega: 0, totalEnergyNorm: 1 - Math.cos(theta0) };
    const initialE = state.totalEnergyNorm;
    for (let i = 0; i < 500; i += 1) {
      state = stepPendulumRK4(state, params, 0.01);
    }
    assertTrue(state.totalEnergyNorm < initialE * 0.5);
  }],
  ['transverse wave wavelength equals v / f and displacement is periodic', () => {
    const params = { frequency: 2.0, amplitude: 40, speed: 120 };
    const wm = computeWaveMetrics(params);
    assertNear(wm.wavelength, 60, 1e-6);
    assertNear(wm.period, 0.5, 1e-6);
    const y0 = waveDisplacement(params, 15, 0.1);
    const yLambda = waveDisplacement(params, 15 + wm.wavelength, 0.1);
    assertNear(y0, yLambda, 1e-6);
  }],
]);
```

- [ ] **Step 2: Run `jsc -m tests/waves.test.js` to verify it fails**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/waves.test.js`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/labs/waves/physics.js`, `renderer.js`, `content.js`, and `index.js`**

Key details:
- `physics.js`: RK4 integrator with sub-stepping (`dt <= 0.01` internal substeps) so zero-damping energy stays accurate even if animation frame delta spikes; `nonlinearPeriodFactor = 1 + (1/16) * theta0Rad^2`.
- `renderer.js`: In `pendulum` mode, draws pivot, string, swinging bob, tangential velocity / restoring arc, and a synchronized scrolling $\theta(t)$ trace at the bottom. In `wave` mode, draws transverse sine wave, wavelength $\lambda$ bracket, amplitude $A$ marker, and 12 highlight beads showing vertical-only SHM particle motion.
- `content.js`: 3-tier explanations + live formulas + 3 presets including Challenge ("โหมดคลื่น: ตั้ง $\lambda = 60\text{ cm}$ เมื่อความเร็ว $v = 120\text{ cm/s}$").

- [ ] **Step 4: Run `jsc -m tests/waves.test.js` to verify it passes**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/waves.test.js`
Expected: PASS (`4/4 passed`).

- [ ] **Step 5: Commit Waves & Pendulum module**

```bash
git -C /Users/chequeky/Documents/project_learning add src/labs/waves tests/waves.test.js
git -C /Users/chequeky/Documents/project_learning commit -m "feat: implement waves and damped pendulum lab"
```

---

### Task 6: Registry, App Shell, Unified Test Suite, Browser E2E Verification & GitHub Push

**Files:**
- Create: `src/labs/registry.js`
- Create: `src/main.js`
- Create: `tests/physics.test.js`
- Modify: `tests/run.html` (if needed so all tests run in browser too)

**Interfaces:**
- Consumes: `src/core/*`, `src/labs/{gears,torque,hydraulics,waves}/index.js`
- Produces:
  - `src/labs/registry.js`: `LABS`, `LAB_CATEGORIES`, `getLabById(id)`, `filterLabsByCategory(category)`
  - `src/main.js`: boots router (`#/` Hub view and `#/lab/:id` Lab view), manages global depth state & animation loop cleanup on route transitions

- [ ] **Step 1: Write `tests/physics.test.js` importing all test suites and check registry invariants**

Include checks verifying every registered lab in `LABS` has unique `id`, `category`, `title`, `presets` (at least 3, including at least 1 `challenge` predicate), and all 3 `depth` explanation keys (`elementary`, `highschool`, `university`).

- [ ] **Step 2: Run `jsc -m tests/physics.test.js` to verify failure before creating `registry.js`**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js`
Expected: FAIL because `src/labs/registry.js` does not exist yet.

- [ ] **Step 3: Implement `src/labs/registry.js` and `src/main.js`**

- `registry.js`: exports `LAB_CATEGORIES` (`all`, `engineering`, `science`), `LABS` array (`[gearsLab, torqueLab, hydraulicsLab, wavesLab]`), `getLabById`, `filterLabsByCategory`.
- `main.js`: handles `hashchange`, mounts Hub grid with category filter + depth-aware summaries, mounts Lab workspace (Play/Pause/Reset controls, challenge pass/pending banner, telemetry strip, presets, dynamic controls, 3-tier knowledge card with KaTeX), cleans up `requestAnimationFrame` on route change, and handles unknown `#/lab/unknown` cleanly by redirecting/rendering a friendly fallback to Hub.

- [ ] **Step 4: Run full headless test suite**

Run: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js`
Expected: PASS across all suites (core, gears, torque, hydraulics, waves, registry).

- [ ] **Step 5: Browser End-to-End Verification**

Start `python3 -m http.server` inside `/Users/chequeky/Documents/project_learning`, open in built-in browser subagent, verify:
- Hub page loads with 4 lab cards and category filters work.
- Global 3-tier depth switcher updates content cleanly.
- Each of the 4 labs renders Canvas + controls + presets + mini-challenge pass state without console errors.
- Mobile/narrow viewport layout does not clip Canvas or overflow horizontally.

- [ ] **Step 6: Final Commit & Push to GitHub**

```bash
git -C /Users/chequeky/Documents/project_learning add src/labs/registry.js src/main.js tests/physics.test.js tests/run.html
git -C /Users/chequeky/Documents/project_learning commit -m "feat: wire lab registry, SPA router, and unified test suite"
git -C /Users/chequeky/Documents/project_learning remote add origin https://github.com/pasawud/project_learing-.git
git -C /Users/chequeky/Documents/project_learning push -u origin main
```
