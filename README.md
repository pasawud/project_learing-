# SciEng Lab — ห้องทดลองวิศวกรรมและวิทยาศาสตร์

Interactive, zero-build engineering and science learning hub built with native ES2022 modules, HTML5 Canvas, and a 3-tier depth system (`ประถม`, `มัธยม`, `มหาลัย`).

## Labs Included (v1)

- **Gears (`gears`)** — ระบบเฟืองและอัตราทด (2-gear & 3-gear-idler trains, speed, torque, power & efficiency)
- **Torque & Levers (`torque`)** — แรงบิดและสมดุลคาน (wrench cross-product torque & dynamic balance beam)
- **Fluid Pressure & Hydraulics (`hydraulics`)** — ความดันของไหลและไฮดรอลิก (Pascal's law press, mechanical advantage, work conservation)
- **Waves & Pendulum (`waves`)** — คลื่นและการสั่นพ้อง (damped RK4 pendulum & transverse mechanical wave)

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
