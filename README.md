# SciEng Lab — ห้องทดลองวิศวกรรมและวิทยาศาสตร์

Interactive, zero-build engineering and science learning hub built with native ES2022 modules, HTML5 Canvas, and a 3-tier depth system (`ประถม`, `มัธยม`, `มหาลัย`).

## Labs Included

### Engineering & Science
- **Gears (`gears`)** — ระบบเฟืองและอัตราทด (2-gear & 3-gear-idler trains, speed, torque, power & efficiency)
- **Torque & Levers (`torque`)** — แรงบิดและสมดุลคาน (wrench cross-product torque & dynamic balance beam)
- **Fluid Pressure & Hydraulics (`hydraulics`)** — ความดันของไหลและไฮดรอลิก (Pascal's law press, mechanical advantage, work conservation)
- **Waves & Pendulum (`waves`)** — คลื่นและการสั่นพ้อง (damped RK4 pendulum & transverse mechanical wave)

### VEX IQ Robotics (Fundamental → Advanced)
- **VEX IQ Drivetrain (`vex-iq-drivetrain`)** — ชุดขับเคลื่อนและอัตราทด VEX IQ (`12T–60T` gears, `200mm`/`250mm` wheels, 2 vs 4 motors, ramp load)
- **VEX IQ Arm & Rubber Bands (`vex-iq-arm`)** — แขนกลและยางรัดช่วยยก VEX IQ (`12.7 mm` pitch arms, torque & rubber-band counterbalance)
- **VEX IQ Autonomous PID (`vex-iq-pid`)** — ระบบควบคุมอัตโนมัติ VEX IQ (Time-based vs P vs discrete `20 ms` PID under low/normal/high friction)

### Code & Formula Reference Library (`#/library`)
- **Control & PID Patterns** — Open-Loop vs Bang-Bang, P & PD Control, Discrete PID + Anti-Windup & Deadband, Slew Rate Limiting & Gyro Heading Hold (`Pseudocode` & `C++17`)
- **Engineering & Robotics Calculations** — Encoder Ticks/Degrees ↔ Distance, Compound Gear Ratio & Safe Stall Margin, Arm Gravity Torque & Rubber Band Assist, Arcade Drive Mixing & Desaturation (`Pseudocode` & `C++17`)

## Running Locally

Serve the repository over HTTP (required for ES modules):

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/> in your browser.

## Running Unit Tests

Headless unit tests via macOS JavaScriptCore (`jsc -m`):

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/core.test.js
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/physics.test.js
```

Or open `http://localhost:8000/tests/run.html` in a browser.

## Deployment (GitHub Pages)

This project requires no build step (`node`/`npm` not required). Push the `main` branch and enable GitHub Pages from the repository root (`/`).
