# VEX IQ Knowledge & Interactive Labs (Fundamental → Advanced) — Design Specification

**Date:** 2026-11-28  
**Project:** SciEng Lab (`/Users/chequeky/Documents/project_learning`)  
**Repository:** `https://github.com/pasawud/project_learing-`  
**Scope:** Phase 1 of Robotics expansion — dedicated **`VEX IQ`** category (`vex-iq`) with 3 progressive interactive labs (Fundamental → Intermediate → Advanced). (`VEX V5` is explicitly deferred to a separate follow-up phase.)

---

## 1. Intent & Why

VEX IQ learners (elementary through high school/mentor level) need more than static part lists: they need to **build mechanical intuition** about why a `12T → 36T` reduction helps a robot climb a ramp, why a long plastic arm stalls without rubber-band counterbalance, and why time-based autonomous code drifts compared to discrete PID feedback.

Integrating a dedicated **`VEX IQ (Robotics)`** category into the existing **SciEng Lab** hub lets learners explore authentic VEX IQ hardware specs (`12T–60T` gears, `200mm / 250mm` travel wheels, Smart Motor `120 RPM / 0.41 N·m`, `12.7 mm` beam pitch, `20 ms` VEXcode IQ brain loop) inside the exact same "Adjust, Observe, Switch Depth" experience:
- **ประถม (`elementary`) → Fundamental:** Visual intuition, VEX IQ part familiarity, simple rules of thumb.
- **มัธยม (`highschool`) → Intermediate:** Design math, algebraic torque/speed/ratio equations with live number substitution.
- **มหาลัย (`university`) → Advanced:** Motor load fraction vs. thermal limit, counterbalance mechanics, discrete-time PID & settling-time analysis.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **New Hub Category `vex-iq` (`VEX IQ (Robotics)`):** Added to `LAB_CATEGORIES`, `filterLabsByCategory`, `CATEGORY_LABELS`, Hub card icons, and category tag styling.
2. **Single Source of Truth for VEX IQ Hardware Specs (`src/labs/vex-iq-specs.js`):** Centralize Smart Motor limits, standard gear teeth, wheel dimensions, pitch length, and control loop period with zero duplication across labs.
3. **Three Progressive VEX IQ Labs:**
   - **`vex-iq-drivetrain` *(Fundamental)*:** 2-motor vs. 4-motor drivetrain, VEX IQ gears (`12T–60T`), `200mm` vs. `250mm` wheels, robot mass, and ramp slope.
   - **`vex-iq-arm` *(Intermediate)*:** 1-motor vs. 2-motor beam lift, pitch length, payload mass, gear reduction, arm angle, and VEX IQ rubber-band counterbalance.
   - **`vex-iq-pid` *(Advanced)*:** Time-based vs. P vs. PID closed-loop `20 ms` control toward a target distance under varying floor friction, with live robot drive + step-response plot.
4. **Full Parity with Existing Lab Contract:** Pure headless `physics.js` testable in `jsc -m`, responsive high-DPI Canvas (`640×400` desktop & `4:3` mobile `300×225`), 3-tier Thai/English explanations + KaTeX/Unicode formulas, presets, and verifiable mini-challenges.

### Non-Goals
- VEX V5 hardware (`11W` motors, `100/200/600 RPM` cartridges, pneumatics) — deferred to Phase 2 (`vex-v5`).
- Block/C++/Python code export or live USB/Bluetooth Brain flashing.
- 3D CAD assembly viewer.

### Anti-Goals
- Invented motor/wheel numbers disconnected from real VEX IQ Gen 1/Gen 2 parts.
- Text-only curriculum pages detached from interactive controls.
- Mobile canvas clipping or overlapping labels (`300×225` and `360×270` render tests must pass cleanly).

---

## 3. Architecture & File Layout

```text
src/
├── labs/
│   ├── registry.js                  # Add 'vex-iq' category + 3 VEX IQ labs (total 7 labs)
│   ├── vex-iq-specs.js              # Shared VEX IQ constants (motor, gears, wheels, pitch, loop dt)
│   ├── vex-iq-drivetrain/
│   │   ├── physics.js
│   │   ├── renderer.js
│   │   ├── content.js
│   │   └── index.js
│   ├── vex-iq-arm/
│   │   ├── physics.js
│   │   ├── renderer.js
│   │   ├── content.js
│   │   └── index.js
│   └── vex-iq-pid/
│       ├── physics.js
│       ├── renderer.js
│       ├── content.js
│       └── index.js
├── main.js                          # CATEGORY_LABELS['vex-iq'] + SVG icons for 3 VEX IQ labs
styles/main.css                      # Optional .lab-category-tag--vex-iq visual accent
tests/
├── vex-iq-drivetrain.test.js
├── vex-iq-arm.test.js
├── vex-iq-pid.test.js
└── physics.test.js                  # Import new suites + update registry invariants (7 labs, 4 categories)
```

### Shared Hardware Constants (`src/labs/vex-iq-specs.js`)
- `VEX_IQ_MOTOR`: `{ freeSpeedRpm: 120, stallTorqueNm: 0.41, safeLoadFraction: 0.50, warningLoadFraction: 0.75 }`
- `VEX_IQ_GEARS`: `[12, 24, 36, 48, 60]`
- `VEX_IQ_WHEELS`:
  - `'200mm'`: `{ id: '200mm', label: 'ล้อ 200mm Travel', circumferenceMm: 200, diameterMm: 200 / Math.PI, radiusM: 0.1 / Math.PI }`
  - `'250mm'`: `{ id: '250mm', label: 'ล้อ 250mm Travel', circumferenceMm: 250, diameterMm: 250 / Math.PI, radiusM: 0.125 / Math.PI }`
- `VEX_IQ_PITCH_MM`: `12.7` (`0.0127` m per beam hole pitch)
- `VEX_IQ_LOOP_DT`: `0.02` (`20 ms` control loop)
- `GRAVITY_MS2`: `9.81`

---

## 4. Lab Specifications

### 4.1 `vex-iq-drivetrain` — ระบบขับเคลื่อนและอัตราทด VEX IQ *(Fundamental)*
- **Controls:**
  - `driveMotors`: `pills` `[2, 4]` (default `2`)
  - `driverTeeth`: `pills` `[12, 24, 36, 48, 60]` (default `12`)
  - `drivenTeeth`: `pills` `[12, 24, 36, 48, 60]` (default `36`)
  - `wheelType`: `segmented` `['200mm', '250mm']` (default `'200mm'`)
  - `robotMassKg`: `range` `0.8..3.5`, step `0.1` (default `1.5`)
  - `rampDeg`: `range` `0..25`, step `1` (default `0`)
- **Physics (`computeVexDrivetrain(state)`):**
  - `ratio = drivenTeeth / driverTeeth`
  - `wheelRpm = VEX_IQ_MOTOR.freeSpeedRpm / ratio`
  - `linearSpeedMs = (wheelRpm / 60) * (wheel.circumferenceMm / 1000)`
  - `axleStallTorqueNm = driveMotors * VEX_IQ_MOTOR.stallTorqueNm * ratio`
  - `maxPushForceN = axleStallTorqueNm / wheel.radiusM`
  - `rampRad = (rampDeg * Math.PI) / 180`
  - `rollingResistanceN = 0.04 * robotMassKg * 9.81 * Math.cos(rampRad)`
  - `rampGravityForceN = robotMassKg * 9.81 * Math.sin(rampRad)`
  - `requiredForceN = rollingResistanceN + rampGravityForceN`
  - `motorLoadTorqueNm = (requiredForceN * wheel.radiusM) / (driveMotors * ratio)`
  - `loadFraction = motorLoadTorqueNm / VEX_IQ_MOTOR.stallTorqueNm`
  - `canClimb = loadFraction < 0.85` (15% drivetrain friction margin before stall)
  - `loadZone = loadFraction >= 0.75 ? 'overload' : loadFraction >= 0.45 ? 'heavy' : 'safe'`
  - `sprint2mTimeS`: deterministic 2 m flat-or-ramp estimate `accelRampTime + 2.0 / Math.max(0.05, effectiveSpeedMs)` where `effectiveSpeedMs = linearSpeedMs * Math.max(0.15, 1 - loadFraction * 0.7)` and `accelRampTime = 0.25 * (robotMassKg / 1.5) * (1 / Math.max(0.5, driveMotors / 2))`.
- **Renderer:** Side-view VEX IQ chassis tilted at `rampDeg`, rotating driver/driven gears + rolling wheel, push force vs. resistance vectors, and color-coded motor load gauge (`ปลอดภัย <45%` / `โหลดปานกลาง-หนัก 45–75%` / `เสี่ยงค้าง ≥75%`).
- **Presets & Challenge:**
  1. `iq-drive-standard`: `2` motors, `36T→36T`, `200mm`, `1.5 kg`, `0°`
  2. `iq-drive-speed`: `4` motors, `48T→24T`, `250mm`, `1.4 kg`, `0°`
  3. `iq-drive-ramp`: `2` motors, `12T→36T`, `200mm`, `2.0 kg`, `20°`
  4. `iq-drive-challenge` (`isChallenge: true`): Starts at `2` motors, `36T→36T`, `250mm`, `2.5 kg`, `20°`. Goal (Builder Call): Keep `driveMotors === 2`, `wheelType === '250mm'`, `robotMassKg >= 2.5`, `rampDeg >= 20`, and choose a gear reduction (`drivenTeeth > driverTeeth`) so `canClimb === true` and `loadFraction <= 0.35` (no extra minimum-speed floor so learners focus directly on torque reduction).

### 4.2 `vex-iq-arm` — แขนกลยกชิ้นงานและยางรัดช่วยยก VEX IQ *(Intermediate)*
- **Controls:**
  - `armMotors`: `pills` `[1, 2]` (default `1`)
  - `driverTeeth`: `pills` `[12, 24, 36]` (default `12`)
  - `drivenTeeth`: `pills` `[36, 48, 60]` (default `36`)
  - `armPitch`: `range` `8..20`, step `1` pitch (default `14`)
  - `payloadGrams`: `range` `50..500`, step `25` g (default `200`)
  - `rubberBands`: `range` `0..6`, step `1` เส้น (default `0`)
  - `armAngleDeg`: `range` `-20..90`, step `5` deg (default `0`)
- **Physics (`computeVexArm(state)`):**
  - `ratio = drivenTeeth / driverTeeth`
  - `armLengthM = armPitch * (VEX_IQ_PITCH_MM / 1000)`
  - `armMassKg = 0.08 + armPitch * 0.008`
  - `payloadKg = payloadGrams / 1000`
  - `cosAngle = Math.max(0, Math.cos((armAngleDeg * Math.PI) / 180))`
  - `gravityTorqueNm = (payloadKg * armLengthM + armMassKg * (armLengthM * 0.5)) * 9.81 * cosAngle`
  - `bandFactor = Math.max(0.25, Math.cos(((armAngleDeg - 10) * Math.PI) / 180))`
  - `rubberAssistNm = rubberBands * 0.22 * bandFactor`
  - `netRequiredTorqueNm = gravityTorqueNm - rubberAssistNm` (positive = gravity pulls down; negative = rubber band lifts up)
  - `motorTorquePerMotorNm = Math.abs(netRequiredTorqueNm) / (armMotors * ratio)`
  - `motorLoadFraction = motorTorquePerMotorNm / VEX_IQ_MOTOR.stallTorqueNm`
  - `canHold = motorLoadFraction < 0.85`
  - `maxArmSpeedDegPerSec = (VEX_IQ_MOTOR.freeSpeedRpm / ratio) * 6` (since `1 RPM = 6 deg/s`)
- **Renderer:** VEX IQ upright tower, perforated beam arm (`armPitch` holes), driver/driven gear pair at pivot, stretched orange rubber band triangle when `rubberBands > 0`, payload block at tip, and torque-balance stacked indicator.
- **Presets & Challenge:**
  1. `iq-arm-standard`: `1` motor, `12T→36T`, `14 pitch`, `200 g`, `0` bands, `0°`
  2. `iq-arm-stall`: `1` motor, `12T→36T`, `18 pitch`, `450 g`, `0` bands, `0°` (`motorLoadFraction > 1.0`, shows stall!)
  3. `iq-arm-assisted`: `1` motor, `12T→36T`, `18 pitch`, `450 g`, `4` bands, `0°`
  4. `iq-arm-challenge` (`isChallenge: true`): Starts at `1` motor, `12T→36T`, `18 pitch`, `450 g`, `0` bands, `0°`. Goal (Builder Call): Keep `armMotors === 1`, `driverTeeth === 12`, `drivenTeeth === 36`, `armPitch >= 18`, `payloadGrams >= 450`, `Math.abs(armAngleDeg) <= 5` and adjust `rubberBands` so `canHold === true`, `motorLoadFraction <= 0.35`, and `netRequiredTorqueNm >= 0` (preventing over-banding past equilibrium so the arm stays controllable when unpowered; `4` or `5` bands pass, `6` bands triggers an over-banded warning).

### 4.3 `vex-iq-pid` — ระบบควบคุมอัตโนมัติ VEX IQ: Gyro & PID *(Advanced)*
- **Controls:**
  - `controlMode`: `segmented` `['time', 'p', 'pid']` (default `'pid'`)
  - `targetCm`: `range` `40..150`, step `10` cm (default `100`)
  - `kp`: `range` `0.2..4.0`, step `0.1` (default `1.8`, visible when `controlMode !== 'time'`)
  - `ki`: `range` `0.0..1.0`, step `0.05` (default `0.60`, visible when `controlMode === 'pid'`)
  - `kd`: `range` `0.0..1.5`, step `0.05` (default `0.30`, visible when `controlMode === 'pid'`)
  - `frictionLevel`: `pills` `['low', 'normal', 'high']` (default `'normal'`)
- **Physics (`simulateVexPid(state)`):**
  - Discrete **`dt = 0.02 s` (`20 ms`)** simulation over `5.0 s` (`250` steps, indices `0..250`), starting at `x = 0 cm, v = 0 cm/s, integral = 0, prevErr = targetCm`.
  - Friction presets (`drag` in $\text{s}^{-1}$, `coulomb` in $\text{cm/s}^2$): `'low': { drag: 1.8, coulomb: 1.5 }`, `'normal': { drag: 3.2, coulomb: 4.0 }`, `'high': { drag: 4.8, coulomb: 8.0 }`.
  - Plant gain `kDrive = 2.8` ($\text{cm/s}^2$ per % motor command `u` in `[-100, 100]`).
  - **Controller equations at step `k` (`t = k * dt`, `err = targetCm - x`):**
    - `'time'`: open-loop command `u = t < tOpen ? 100 : 0` where `tOpen = Math.max(0.1, targetCm / 85)` (calibrated for `'normal'` friction including coasting, landing within `±0.5 cm` on `'normal'` while overshooting on `'low'` and undershooting on `'high'`).
    - `'p'`: `u = clamp(kp * err, -100, 100)`.
    - `'pid'`: conditional integration anti-windup (`if (Math.abs(err) < 15) integral = clamp(integral + err * dt, -30, 30); else integral *= 0.9;`), `deriv = k === 0 ? 0 : (err - prevErr) / dt`, `u = clamp(kp * err + ki * integral + kd * deriv, -100, 100)`.
  - **Plant step (`driveAccel = kDrive * u`):**
    - If `Math.abs(v) < 0.4 && Math.abs(driveAccel) <= fr.coulomb`: static stiction holds (`v = 0`).
    - Else: `signV = v !== 0 ? Math.sign(v) : Math.sign(driveAccel)`, `a = driveAccel - fr.drag * v - fr.coulomb * signV`, `v += a * dt`, `x += v * dt`.
  - Metrics extracted from `trace`:
    - `finalErrorCm`: `targetCm - finalX`
    - `overshootPct`: `Math.max(0, ((maxX - targetCm) / targetCm) * 100)`
    - `settlingTimeS`: first `t` after which `|targetCm - x(τ)| <= 2.0` for all remaining `τ >= t` (requires final point within `2.0 cm`; otherwise `null`).
    - `settled`: `settlingTimeS !== null`
- **Animation & Renderer:**
  - `defaultAnimState`: `{ playTime: 0 }` advancing `playTime = (playTime + dt) % 5.6` (with `0.6 s` pause at end of 5 s trace so learner sees final resting error).
  - Top panel: VEX IQ tile strip (`0..160 cm`), target line with `±2 cm` green tolerance band, animated VEX IQ robot at `trace[idx].x`, live motor output bar `%`.
  - Bottom panel: Synchronized `x(t)` vs `targetCm` step-response curve with `±2 cm` band and overshoot/settling marker.
- **Presets & Challenge:**
  1. `iq-pid-time-slip`: `time`, `100 cm`, `low` friction (illustrates open-loop overshoot `~180 cm`)
  2. `iq-pid-p-osc`: `p`, `100 cm`, `kp: 4.0`, `normal` friction (illustrates P-control overshoot `~7.5%`)
  3. `iq-pid-tuned`: `pid`, `100 cm`, `kp: 1.8`, `ki: 0.60`, `kd: 0.30`, `normal` friction (settles in `~2.38 s` with `~1.1%` overshoot)
  4. `iq-pid-challenge` (`isChallenge: true`): Starts at `controlMode: 'p'`, `targetCm: 120`, `kp: 3.6`, `ki: 0`, `kd: 0`, `frictionLevel: 'high'`. Goal: Switch/tune `controlMode === 'pid'` with `targetCm >= 120`, `frictionLevel === 'high'` so `Math.abs(finalErrorCm) <= 1.5`, `overshootPct <= 5.0`, and `settlingTimeS !== null && settlingTimeS <= 3.5` (numerically verified solvable, e.g., `kp = 2.6..3.2, ki = 0.80, kd = 0.25..0.35` settles in `~2.98–3.22 s` with `< 1%` overshoot).

---

## 5. Testing & Verification Plan

- Add `tests/vex-iq-drivetrain.test.js`, `tests/vex-iq-arm.test.js`, and `tests/vex-iq-pid.test.js` testing:
  - Exact physics ratios, motor load zones, stall threshold, rubber-band counterbalance, discrete `20 ms` PID trace & anti-windup, and edge/clamp safety.
  - Lab contract, 3-tier Thai/English knowledge cards, challenge pass/fail predicates, and headless mock-canvas render bounds (`640×400` and `300×225` mobile).
- Update `tests/physics.test.js` to import all 3 new VEX IQ test suites and assert `LAB_CATEGORIES` (`all,engineering,science,vex-iq`) and `LABS` (`7` labs).
- Run `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js` and full Browser E2E (`tests/run.html`, Hub `vex-iq` filter, all 3 VEX IQ labs on desktop + `375×812` mobile, `0` console/page errors).
