# Engineering & Science Interactive Learning Hub — Design Specification

**Date:** 2026-11-27  
**Repository:** `https://github.com/pasawud/project_learing-`  
**Local Workspace:** `/Users/chequeky/Documents/project_learning`  
**Target Audience:** Learners from elementary school (ประถม) through university (มหาลัย)

---

## 1. Intent & Why

Students across age groups struggle when science and engineering are presented only as static textbook formulas or disconnected diagrams. Young learners need visual cause-and-effect ("bigger gear spins slower, pushes harder"), high schoolers need algebraic connections with live numbers, and university students need vector mechanics, power/efficiency trade-offs, and differential models.

This web app is an **interactive, self-exploration knowledge hub** ("แหล่งรวมห้องทดลองเสมือน") where every topic centers on one live, physically accurate simulation paired with a **3-tier depth switcher** (`ประถม / พื้นฐาน`, `มัธยม / คำนวณ`, `มหาลัย / เชิงลึก`). Learners adjust sliders, trigger real-world presets and mini-challenges, and immediately see the physics animation, telemetry, and level-appropriate explanation respond together.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **Four complete interactive v1 labs** covering mechanical engineering and core science:
   - **Gears (`gears`):** Spur gear trains (`2-gear` & `3-gear-idler` modes; coaxial 4-gear compound mode deferred to post-v1), meshing animation, speed ratio, torque multiplication, power, and efficiency.
   - **Torque & Levers (`torque`):** Single-wrench vector torque ($\vec{\tau} = \vec{r} \times \vec{F}$) and two-sided balance beam ($\sum\tau = 0$) with live perpendicular arm projection ($r_\perp = r\sin\theta$).
   - **Fluid Pressure & Hydraulics (`hydraulics`):** Connected Pascal's law hydraulic press with adjustable piston diameters, fluid density, input force, stroke length, pressure gauge, and work-conservation stroke trade-off.
   - **Waves & Pendulum (`waves`):** Dual-mode oscillation & wave lab — Mode A: Simple Pendulum / Damped SHM ($\theta(t)$ phase & time trace, gravity presets); Mode B: Transverse Mechanical Wave ($\lambda = v / f$, particle motion vs. wave propagation).
2. **Unified 3-tier depth system** (`elementary`, `highschool`, `university`) that adapts explanations, formulas, live numerical substitutions, and advanced telemetry on the exact same simulation without forcing page reloads.
3. **Presets & Mini-Challenges** in every lab: at least 3 curated presets per lab including at least 1 verifiable mini-challenge that displays live pass/fail feedback when the learner's parameters meet the target condition.
4. **Extensible hub architecture:** Adding a 5th or 6th lab later requires only adding a module folder under `src/labs/<id>/` and registering it in `src/labs/registry.js`.
5. **Zero-build static deployment:** Works directly on GitHub Pages (`https://pasawud.github.io/project_learing-/`) and locally via `python3 -m http.server` with no Node/npm build step required.
6. **Clean physics/UI separation & automated testing:** Pure physics/math modules decoupled from DOM/Canvas so unit tests run directly via macOS `jsc -m` (ES modules) and UI/Canvas renders are verified in a real browser.

### Non-Goals
- User accounts, login, cloud progress sync, or backend databases.
- 3D WebGL CAD/FEA solvers (crisp 2D high-DPI Canvas/SVG keeps physics readable across all screen sizes).
- Formal graded exams or LMS/SCORM integration.

### Anti-Goals
- Static walls of textbook text where visuals are passive decorations.
- Physics simulations that drift out of tooth mesh, break work/energy conservation, or show misleading vector directions.
- Cluttered CAD-style interfaces that overwhelm elementary students, or oversimplified cartoons with no quantitative depth for university learners.

---

## 3. Constraints & Environment

- **Language:** Primary UI and explanations in **Thai**, paired with standard **English technical terms** (e.g., *Torque*, *Gear Ratio*, *RPM*, *Pascal's Law*, *Wavelength*) in parentheses or labels.
- **Dev Environment:** `node`/`npm` is not installed on this machine; `python3` (3.13), `git`, and `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc` (with `-m` ES module support) are available.
- **Git Setup Constraint:** The parent directory `/Users/chequeky` currently contains an uninitialized `.git` repository. A dedicated `git init` MUST be created inside `/Users/chequeky/Documents/project_learning` before making commits and pushing to `https://github.com/pasawud/project_learing-.git` (which is currently empty).
- **Math Rendering:** KaTeX via jsDelivr CDN (`https://cdn.jsdelivr.net/npm/katex@0.16.11/...`) with a graceful plain-HTML/Unicode fallback if CDN is unreachable or offline.
- **No external runtime framework dependencies:** Vanilla ES2022 Modules (`<script type="module">`), CSS custom properties, and HTML5 Canvas (`devicePixelRatio`-aware).

---

## 4. Approaches Considered & Chosen

| Approach | Summary | Trade-offs | Status |
| :--- | :--- | :--- | :--- |
| **A. Zero-Build Modular ES Modules + Canvas + KaTeX CDN** | Pure static HTML/CSS/JS modules, central lab registry, decoupled pure-JS physics engines, `jsc -m` unit tests. | Manual DOM helper for sliders/telemetry (mitigated via shared `controls.js`); runs immediately on this machine and deploys straight to GitHub Pages with no CI build. | **Selected** |
| **B. React + Vite + TypeScript** | Componentized SPA with TS types and GitHub Actions build pipeline. | Blocked on current machine without installing Node.js/npm first; adds build complexity unnecessary for 4 focused interactive labs. | Rejected |

---

## 5. Architecture & File Layout

```text
/Users/chequeky/Documents/project_learning/
├── index.html                  # App shell, header, depth switcher, KaTeX CDN + fallback
├── README.md                   # Project overview, local run command, test command, GitHub Pages guide
├── .gitignore                  # Ignore .DS_Store, __pycache__, etc.
├── styles/
│   └── main.css                # Design tokens, responsive 2-col layout, depth-tier accents, controls
├── src/
│   ├── main.js                 # Hash router (#/, #/lab/:id), global state (depth tier), hub & lab mounting
│   ├── core/
│   │   ├── depth.js            # Depth tier metadata (elementary, highschool, university) & helpers
│   │   ├── mathRender.js       # KaTeX render wrapper + Unicode fallback + formatNumber helper
│   │   ├── canvasUtils.js      # High-DPI Canvas setup, arrow/vector drawing, grid, colors
│   │   └── controls.js         # Declarative slider/toggle/preset/challenge & telemetry UI builders
│   └── labs/
│       ├── registry.js         # Central catalog of labs (id, title, category, summary, loader)
│       ├── gears/
│       │   ├── physics.js      # Pure gear train calculations (2-gear & 3-gear-idler)
│       │   ├── renderer.js     # Canvas meshing gear teeth generator & real-time rotation
│       │   ├── content.js      # 3-tier explanations, live formulas, presets, mini-challenges
│       │   └── index.js        # Lab definition wiring controls, physics, renderer, content
│       ├── torque/
│       │   ├── physics.js      # Wrench & balance beam torque, perpendicular arm, angular accel
│       │   ├── renderer.js     # Canvas beam/wrench, pivot, force vectors, perpendicular projection
│       │   ├── content.js      # 3-tier explanations, live formulas, presets, mini-challenges
│       │   └── index.js
│       ├── hydraulics/
│       │   ├── physics.js      # Pascal's law press, areas, pressure, F2, stroke delta x2, work
│       │   ├── renderer.js     # Canvas U-tube cylinders, animated fluid/pistons, pressure gauge
│       │   ├── content.js      # 3-tier explanations, live formulas, presets, mini-challenges
│       │   └── index.js
│       └── waves/
│           ├── physics.js      # Mode A: Damped pendulum RK4 step; Mode B: Transverse wave math
│           ├── renderer.js     # Canvas animation + live synchronized waveform/phase graph
│           ├── content.js      # 3-tier explanations, live formulas, presets, mini-challenges
│           └── index.js
├── tests/
│   ├── assert.js               # Minimal ES module assertion helper for jsc
│   ├── physics.test.js         # Unit tests for all 4 physics engines + edge cases
│   └── run.html                # Browser-openable test runner for optional manual check
└── docs/superpowers/
    └── specs/
        └── 2026-11-27-engineering-science-lab-design.md
```

---

## 6. Visual & UX Design

- **Aesthetic:** Clean scientific notebook / interactive atelier — warm off-white canvas (`#f8fafc`), crisp white cards (`#ffffff`) with subtle `1px solid #e2e8f0` borders, deep slate text (`#0f172a`).
- **Semantic Color Coding (consistent across all labs):**
  - Input / Driver force / Primary variable: Indigo (`#4f46e5`)
  - Output / Resulting torque / Secondary variable: Amber-Orange (`#ea580c`)
  - Equilibrium / Challenge Passed / Conservation check: Emerald (`#059669`)
  - Fluid / Wave / Angle geometry: Sky Cyan (`#0284c7`)
- **Global Navigation & Depth Bar (Sticky Top Header):**
  - Left: Brand logo/title (`SciEng Lab — ห้องทดลองวิศวกรรมและวิทยาศาสตร์`) linking to `#/` Hub.
  - Right: Segmented 3-tier Depth Switcher always visible and synced via `localStorage` + reactive event:
    - `ประถม (เข้าใจง่าย)`
    - `มัธยม (สูตรคำนวณ)`
    - `มหาลัย (เชิงลึก)`
- **Hub View (`#/`):**
  - Compact hero introducing the "Adjust, Observe, Switch Depth" philosophy + current depth indicator.
  - Category filter pills: `ทั้งหมด (All)`, `วิศวกรรม (Engineering)`, `วิทยาศาสตร์ (Science)`.
  - Responsive card grid (each card shows SVG/canvas-free crisp icon, Thai + English title, 1-line summary tailored to active depth tier, key interactive variables, and "เข้าทดลอง" button).
- **Lab View (`#/lab/<id>`):**
  - Desktop (`>= 960px`): 2-column layout — Left (60%): Live Canvas simulation (`16:10` or `4:3` responsive, Play/Pause/Reset button bar, Challenge status banner if active) + Live Telemetry strip below canvas; Right (40%): Presets & Mini-Challenges bar + Sliders/Toggles panel + 3-Tier Knowledge Card (auto-updates live formula substitutions as sliders move).
  - Mobile/Tablet (`< 960px`): Stacked vertically with sticky/compact simulation viewport at top so controls remain close to visuals.

---

## 7. Lab Specifications (Physics, Controls, Depth Content, Presets)

### 7.1 Lab 1: Gears (`gears`) — ระบบเฟืองและอัตราทด
- **Modes:**
  - `2-gear` (Driver $N_1$ meshing with Driven $N_2$)
  - `3-gear-idler` (Driver $N_1$ → Idler $N_{\text{idler}}$ → Driven $N_2$, illustrating direction preservation without changing overall ratio $N_2 / N_1$)
- **Controls:**
  - `N1`: Driver teeth, integer `8..48` (default `16`)
  - `N2`: Driven teeth, integer `8..48` (default `32`)
  - `NIdler` (visible in `3-gear-idler` mode): Idler teeth, integer `8..40` (default `20`)
  - `omega1`: Input speed (RPM), `-120..120` step `5` (default `60`)
  - `torque1`: Input torque ($\text{N}\cdot\text{m}$), `1..50` step `1` (default `10`)
  - `efficiency`: Mechanical efficiency $\eta$ (%), `50..100` step `1` (default `95`, locked/hidden in `elementary` tier as 100% ideal or subtly defaulted)
- **Physics (`src/labs/gears/physics.js`):**
  - Pitch radius proportional to teeth: $R_k = m \cdot N_k / 2$ (using module $m$ scaled to canvas fit).
  - Overall gear ratio: $i = N_2 / N_1$.
  - Output speed: $\omega_2 = -\omega_1 / i$ in `2-gear` mode; $\omega_2 = +\omega_1 / i$ in `3-gear-idler` mode; idler speed $\omega_{\text{idler}} = -\omega_1 \cdot (N_1 / N_{\text{idler}})$.
  - Output torque: $\tau_2 = |\tau_1| \cdot i \cdot (\eta / 100)$ (sign aligned with $\omega_2$ direction).
  - Input power $P_1 = |\tau_1 \cdot (\omega_1 \cdot 2\pi / 60)|$, Output power $P_2 = P_1 \cdot (\eta / 100)$.
  - **Mesh phase accuracy:** Tooth angular offset $\phi_2$ calculated strictly from $\phi_1$ and half-tooth phase offset ($\pi / N_2$ when teeth align at pitch point) so teeth visually interlock smoothly without overlap at any teeth count.
- **Depth Content:**
  - *Elementary:* "เฟืองเล็กหมุนเร็ว เฟืองใหญ่หมุนช้าแต่มีแรงบิดมาก" + bicycle gear analogy + direction reversal badge.
  - *High School:* $i = N_2 / N_1 = \omega_1 / \omega_2$, $\tau_2 = \tau_1 \cdot (N_2 / N_1)$ with live substituted values.
  - *University:* Power conservation $P = \tau\omega$, efficiency losses $P_{\text{out}} = \eta P_{\text{in}}$, idler role in spacing/direction without ratio change, pitch circle velocity $v_p = \omega_1 R_1 = \omega_2 R_2$.
- **Presets & Mini-Challenge:**
  1. *ขึ้นเนิน (High Torque):* $N_1=12, N_2=42$, `2-gear`, $\omega_1=60$
  2. *ปั่นเร็ว (Speed Overdrive):* $N_1=40, N_2=16$, `2-gear`, $\omega_1=60$
  3. *เฟืองกลางกลับทิศ (Idler):* $N_1=16, N_{\text{idler}}=20, N_2=32$, `3-gear-idler`
  4. *Challenge:* "ตั้งเฟืองให้ได้แรงบิดขาออก $\ge 30\text{ N}\cdot\text{m}$ โดยที่แรงบิดขาเข้า $= 10\text{ N}\cdot\text{m}$ และหมุนทิศทางเดียวกับเฟืองต้นกำลัง" (requires `3-gear-idler` and $i \cdot \eta/100 \ge 3$).

### 7.2 Lab 2: Torque & Levers (`torque`) — แรงบิดและสมดุลคาน
- **Modes:**
  - `wrench` (Single lever arm with adjustable length $r$, force $F$, angle $\theta$)
  - `balance` (Two-sided seesaw beam with $r_1, F_1$ on left and $r_2, F_2$ on right, dynamic tilt animation)
- **Controls:**
  - In `wrench`: `r` (`0.2..3.0` m, step `0.1`, default `1.5`), `F` (`5..100` N, step `5`, default `40`), `theta` (`15..165` deg, step `5`, default `90`).
  - In `balance`: `r1` (`0.2..3.0` m), `F1` (`5..100` N), `r2` (`0.2..3.0` m), `F2` (`5..100` N).
- **Physics (`src/labs/torque/physics.js`):**
  - Wrench: $\tau = r \cdot F \cdot \sin(\theta_{\text{rad}})$, perpendicular lever arm $r_\perp = r \cdot \sin(\theta_{\text{rad}})$, tangential force component $F_\perp = F \cdot \sin(\theta_{\text{rad}})$.
  - Balance: $\tau_{\text{ccw}} = r_1 F_1$, $\tau_{\text{cw}} = r_2 F_2$, $\tau_{\text{net}} = \tau_{\text{ccw}} - \tau_{\text{cw}}$. Balanced when $|\tau_{\text{net}}| \le 0.5\text{ N}\cdot\text{m}$. Dynamic beam angle $\alpha(t)$ integrates angular velocity with damping clamped to $\pm 22^\circ$ when unbalanced.
- **Depth Content:**
  - *Elementary:* Pushing a door near the hinge vs. the handle; seesaw balance ("น้ำหนักเบานั่งไกล = น้ำหนักมากนั่งใกล้").
  - *High School:* $\tau = F \cdot r \sin\theta$, equilibrium $\sum \tau = 0$ with live values.
  - *University:* Vector cross product $\vec{\tau} = \vec{r} \times \vec{F}$ ($|\vec{\tau}|$ along $\hat{k}$), line of action & moment arm $r_\perp$, rotational dynamics $\tau_{\text{net}} = I \alpha$.
- **Presets & Mini-Challenge:**
  1. *ออกแรงตั้งฉาก ($90^\circ$):* `wrench`, $r=1.5, F=40, \theta=90^\circ$
  2. *ออกแรงเฉียง ($30^\circ$):* `wrench`, $r=1.5, F=40, \theta=30^\circ$ (shows half torque)
  3. *Challenge:* "โหมดคานสมดุล: ทางซ้ายมีแรง $60\text{ N}$ ที่ระยะ $1.0\text{ m}$ ให้ปรับระยะทางขวาเมื่อออกแรงแค่ $20\text{ N}$ จนคานสมดุล" (passes when `balance` mode and $|\tau_{\text{net}}| \le 0.5$ with $F_2 = 20, F_1 = 60, r_1 = 1.0$).

### 7.3 Lab 3: Fluid Pressure & Hydraulics (`hydraulics`) — ความดันของไหลและไฮดรอลิก
- **Controls:**
  - `F1`: Input force (`10..200` N, step `5`, default `50`)
  - `d1`: Small piston diameter (`2..10` cm, step `0.5`, default `4`)
  - `d2`: Large piston diameter (`6..30` cm, step `1`, default `16`)
  - `dx1`: Input stroke pushed down (`1..10` cm, step `0.5`, default `5`)
  - `fluid`: `water` (1000 kg/m³), `oil` (850 kg/m³), `glycerin` (1260 kg/m³)
- **Physics (`src/labs/hydraulics/physics.js`):**
  - Areas: $A_1 = \pi (d_1 / 200)^2$, $A_2 = \pi (d_2 / 200)^2$ ($\text{m}^2$).
  - Pascal pressure: $P = F_1 / A_1$ (Pa & kPa).
  - Output lifting force: $F_2 = P \cdot A_2 = F_1 \cdot (d_2 / d_1)^2$.
  - Mechanical advantage: $\text{MA} = A_2 / A_1 = (d_2 / d_1)^2$.
  - Volume conservation / stroke trade-off: $\Delta x_2 = \Delta x_1 \cdot (A_1 / A_2)$.
  - Work conservation check: $W_1 = F_1 \cdot (\Delta x_1 / 100)$, $W_2 = F_2 \cdot (\Delta x_2 / 100)$ ($W_1 = W_2$ in the ideal incompressible simulation).
  - **Hydrostatic head comparison (Builder Call — University-tier analytical readout):** Core press outputs ($P$, $F_2$, $\Delta x_2$, $W_2$) follow the ideal Pascal model across all tiers so `elementary` and `highschool` formulas match the live numbers cleanly. In the `university` tier, `fluid` ($\rho$) feeds a clearly labeled analytical comparison $\Delta P_h = \rho g \Delta h$ using the post-stroke column height difference $\Delta h = (\Delta x_1 + \Delta x_2)/100\text{ m}$ (plus visual fluid tint across all tiers), demonstrating why hydrostatic head ($\sim 10^2\text{--}10^3\text{ Pa}$) is negligible compared to press working pressure ($\sim 10^4\text{--}10^5\text{ Pa}$).
- **Depth Content:**
  - *Elementary:* "ท่อเล็กกดเบาๆ ยกรถฝั่งท่อใหญ่ได้ แต่ฝั่งใหญ่ขยับขึ้นแค่นิดเดียว" (energy fairness!).
  - *High School:* $P = F_1/A_1 = F_2/A_2$ and $A = \pi r^2$, showing why doubling diameter quadruples force!
  - *University:* Bulk modulus/incompressibility assumption, work conservation $W = \int F\,dx$, and quantitative hydrostatic offset comparison $\Delta P_h = \rho g \Delta h$ vs. working pressure $P$.
- **Presets & Mini-Challenge:**
  1. *แม่แรงยกรถ (Car Lift):* $F_1=80, d_1=2, d_2=20, \Delta x_1=8$ (100x force!)
  2. *เท่ากัน (1:1 Pipe):* $F_1=50, d_1=6, d_2=6, \Delta x_1=5$
  3. *Challenge:* "สร้างแม่แรงที่ออกแรงกด $F_1 = 50\text{ N}$ แล้วยกแรง $F_2 \ge 800\text{ N}$ ได้ (อย่างน้อย 16 เท่า)"

### 7.4 Lab 4: Waves & Pendulum (`waves`) — คลื่นและการสั่นพ้อง
- **Modes:**
  - `pendulum` (Simple / Damped Pendulum + live $\theta(t)$ graph)
  - `wave` (Transverse wave propagation + live particle displacement markers)
- **Controls:**
  - In `pendulum`: `L` (length `0.5..4.0` m, step `0.1`, default `1.5`), `g` (`1.62` Moon, `3.71` Mars, `9.81` Earth, or slider `1.5..20.0`), `theta0` (`5..60` deg, step `5`, default `25`), `damping` (`0..0.5`, step `0.05`, default `0.02`).
  - In `wave`: `frequency` (`0.2..3.0` Hz, step `0.1`, default `1.0`), `amplitude` (`10..80` px/cm-scale, step `5`, default `40`), `speed` (`40..240` cm/s, step `10`, default `120`).
- **Physics (`src/labs/waves/physics.js`):**
  - Pendulum: RK4 step on $\ddot{\theta} = -(\text{damping})\dot{\theta} - (g / L)\sin\theta$; small-angle period $T_{\text{small}} = 2\pi\sqrt{L/g}$, frequency $f = 1/T$. Note: mass independence highlighted visually!
  - Transverse wave: wavelength $\lambda = v / f$, period $T = 1 / f$, angular frequency $\omega = 2\pi f$, wave number $k = 2\pi / \lambda$, displacement $y(x,t) = A\sin(kx - \omega t)$.
- **Depth Content:**
  - *Elementary:* Swinging longer rope = slower swing; waves move energy forward while particles only bob up & down.
  - *High School:* $T = 2\pi\sqrt{L/g}$ (pendulum) and $v = f\lambda$ (waves) with live numbers.
  - *University:* Nonlinear $\sin\theta$ vs small-angle $\theta$ approximation error, exponential damping envelope $e^{-\zeta\omega_0 t}$, wave equation $\frac{\partial^2 y}{\partial t^2} = v^2 \frac{\partial^2 y}{\partial x^2}$.
- **Presets & Mini-Challenge:**
  1. *ลูกตุ้มนาฬิกา 1 วินาที (Half-period = 1s → $T=2\text{ s}$):* `pendulum`, $L \approx 0.99\text{ m}, g=9.81$
  2. *แกว่งบนดวงจันทร์:* `pendulum`, $L=1.5, g=1.62$
  3. *Challenge:* "โหมดคลื่น: ตั้งค่าให้ความยาวคลื่น $\lambda = 60\text{ cm}$ พอดี เมื่อความเร็วคลื่น $v = 120\text{ cm/s}$" (requires $f = 2.0\text{ Hz}$).

---

## 8. Builder-Level Contracts & Testing Plan

- Every `src/labs/<id>/physics.js` module MUST export pure deterministic functions with no `window`, `document`, or `Canvas` references so it runs identically in browsers and in `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m`.
- `tests/physics.test.js` runs directly via `jsc -m tests/physics.test.js` and asserts:
  - Gears: ratio, sign reversals (`2-gear` vs `3-gear-idler`), torque multiplication, power conservation with efficiency, non-zero bounds.
  - Torque: $\theta=90^\circ$ vs $\theta=30^\circ$ exact $\sin\theta$ ratio, balance equilibrium condition, wrench vs balance mode.
  - Hydraulics: diameter doubling quadruples $F_2$, stroke ratio $\Delta x_2 / \Delta x_1 = A_1 / A_2$, work conservation $W_1 \approx W_2$.
  - Waves/Pendulum: $T = 2\pi\sqrt{L/g}$ within tolerance for small angles, RK4 stability over 10s, $\lambda = v/f$.
- Browser verification via `python3 -m http.server` + interactive browser check verifying all 4 labs render, sliders update canvas & formulas, depth switcher updates all tiers, presets/challenges pass, and zero console errors occur.
- Git workflow: initialize local git inside `/Users/chequeky/Documents/project_learning`, verify `.gitignore`, commit clean checkpoints, add `origin https://github.com/pasawud/project_learing-.git`, and push `main`.
