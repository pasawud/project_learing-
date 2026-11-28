// src/library/catalog.js
// Central reference catalog of 8 Pseudocode + C++17 patterns (Control/PID & Engineering Calculations).
// Safe for headless jsc execution (zero top-level DOM/Canvas references).

import { normalizeDepth } from '../core/depth.js';
import { formatNumber } from '../core/mathRender.js';
import {
  computeArcadeMixing,
  computeArmCodeMath,
  computeCompoundGearMath,
  computeEncoderConversion,
  simulateControlPattern,
} from './simulator.js';
import { renderLibraryCanvas } from './renderer.js';

export const LIBRARY_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'all', label: 'ทั้งหมด (All)' }),
  Object.freeze({ id: 'control', label: 'การควบคุม & PID' }),
  Object.freeze({ id: 'math', label: 'การคำนวณ (Math)' }),
]);

export const LIBRARY_LEVELS = Object.freeze([
  Object.freeze({ id: 'all', label: 'ทุกระดับ' }),
  Object.freeze({ id: 'fundamental', label: 'พื้นฐาน (Fundamental)' }),
  Object.freeze({ id: 'intermediate', label: 'กลาง (Intermediate)' }),
  Object.freeze({ id: 'advanced', label: 'สูง (Advanced)' }),
]);

function controlTelemetry(_params, res) {
  return [
    { label: 'ระยะสุดท้าย', value: `${formatNumber(res.finalXCm, 1)} / ${res.targetCm} cm`, tone: 'input' },
    { label: 'Error สุดท้าย', value: `${formatNumber(res.finalErrorCm, 2)} cm`, tone: Math.abs(res.finalErrorCm) <= 2 ? 'success' : 'output' },
    { label: 'Overshoot', value: `${formatNumber(res.overshootPct, 1)}%`, tone: res.overshootPct <= 5 ? 'success' : 'output' },
    { label: 'เข้าเป้า ±2 cm', value: res.settlingTimeS !== null ? `${formatNumber(res.settlingTimeS, 2)} s` : 'ยังไม่นิ่ง', tone: 'accent' },
  ];
}

export const LIBRARY_ENTRIES = Object.freeze([
  // 1. Open-Loop vs Bang-Bang
  {
    id: 'ctrl-open-loop-bangbang',
    category: 'control',
    level: 'fundamental',
    title: 'Open-Loop (Time) vs. Bang-Bang Control',
    subtitle: 'การคุมแบบตั้งเวลาเดินหน้าเทียบกับการเปิด-ปิดตามขอบเขตเซนเซอร์',
    tags: ['Time-based', 'Bang-Bang', 'Open-Loop', 'Deadband', 'Fundamental'],
    relatedLabId: 'vex-iq-pid',
    summaryByDepth: {
      elementary: 'เริ่มต้นรู้จักความต่างระหว่าง "สั่งวิ่งแล้วรอเวลา" กับ "เช็คระยะจริงแล้วสั่งหยุดเมื่อถึงเส้น"',
      highschool: 'เปรียบเทียบ Open-loop Time-based กับ Bang-Bang Feedback ที่มี Deadband ป้องกันมอเตอร์สั่น',
      university: 'วิเคราะห์ Limit Cycle Oscillation ของ Relay/Bang-Bang Controller ภายใต้แรงเฉื่อยและแรงเสียดทาน',
    },
    simulatorKind: 'control',
    defaultSimParams: { mode: 'bang-bang', targetCm: 100, deadbandCm: 2.0, powerPct: 75, frictionLevel: 'normal' },
    controlsSchema: [
      {
        key: 'mode',
        type: 'segmented',
        label: 'แพตเทิร์นที่จำลอง (Pattern Mode)',
        options: [
          { value: 'time', label: 'Time-based (ตั้งเวลา)' },
          { value: 'bang-bang', label: 'Bang-Bang (เช็คระยะ)' },
        ],
      },
      { key: 'targetCm', type: 'range', label: 'ระยะเป้าหมาย (Target)', min: 40, max: 150, step: 10, unit: 'cm', decimals: 0 },
      { key: 'powerPct', type: 'range', label: 'กำลังมอเตอร์ (Power)', min: 30, max: 100, step: 5, unit: '%', decimals: 0, visible: (p) => p.mode === 'bang-bang' },
      { key: 'deadbandCm', type: 'range', label: 'ระยะหยุด Deadband', min: 0.5, max: 10, step: 0.5, unit: 'cm', decimals: 1, visible: (p) => p.mode === 'bang-bang' },
      {
        key: 'frictionLevel',
        type: 'pills',
        label: 'สภาพพื้นสนาม (Friction)',
        options: [
          { value: 'low', label: 'ลื่น (Low)' },
          { value: 'normal', label: 'มาตรฐาน' },
          { value: 'high', label: 'หนืด (High)' },
        ],
      },
    ],
    compute: (params) => simulateControlPattern(params.mode === 'time' ? 'time' : 'bang-bang', params),
    getTelemetry: controlTelemetry,
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'control', params, res),
    getKnowledge(params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'สั่งวิ่งตามเวลา vs. เช็คระยะจริง'
          : tier === 'highschool'
            ? 'โครงสร้าง Open-Loop และ Bang-Bang Deadband'
            : 'เสถียรภาพและ Limit Cycle ของ Bang-Bang Control',
        summary: res.patternId === 'time'
          ? 'Open-loop ใช้เวลาคงที่โดยไม่ดูเซนเซอร์ ถ้าน้ำหนัก แบต หรือพื้นเปลี่ยน ระยะทางจะเพี้ยนทันที'
          : 'Bang-Bang อ่านค่า error = target - current แล้วสั่งกำลังคงที่ (เดินหน้า/ถอยหลัง/หยุด) ตามช่วง Deadband',
        bullets: [
          'จุดที่มักพลาด: ลืมใส่ Deadband (|error| ≤ tol) ทำให้หุ่นเดินหน้า-ถอยหลังสลับกันไม่ยอมหยุด (Chattering)',
          `ความคลาดเคลื่อนปัจจุบัน = ${formatNumber(res.finalErrorCm, 2)} cm (Overshoot ${formatNumber(res.overshootPct, 1)}%)`,
          tier === 'university'
            ? 'ลด Power หรือขยาย Deadband เพื่อตัด Limit Cycle หรือเปลี่ยนไปใช้ Proportional (P) เพื่อลดแรงกระแทก'
            : 'เหมาะกับงานง่ายๆ แต่ถ้าต้องการหยุดแม่นยำควรขยับไปใช้ P หรือ PID',
        ],
        formulas: [
          {
            label: 'กฎตัดสินใจ Bang-Bang (Relay Law)',
            tex: `u = \\begin{cases} +P & e > d \\\\ 0 & |e| \\le d \\\\ -P & e < -d \\end{cases}`,
            fallback: `u = +P if e > d; 0 if |e| <= d; -P if e < -d`,
            displayMode: true,
          },
        ],
        note: 'ลองสลับสภาพพื้นเป็น "ลื่น (Low)" ในโหมด Time vs. Bang-Bang เพื่อดูความแตกต่างของระยะสุดท้าย',
      };
    },
    pseudocode: `# Pattern 1A: Open-Loop Time (ไม่เช็คเซนเซอร์)
FUNCTION driveByTime(seconds, powerPct)
  SET motors = powerPct
  WAIT seconds
  SET motors = 0
ENDFUNCTION

# Pattern 1B: Bang-Bang Control (มี Deadband)
FUNCTION driveBangBang(targetCm, powerPct, deadbandCm)
  REPEAT
    SET error = targetCm - readDistanceCm()
    IF error > deadbandCm THEN
      SET motors = powerPct
    ELIF error < -deadbandCm THEN
      SET motors = -powerPct
    ELSE
      SET motors = 0
    ENDIF
    WAIT 20 ms
  UNTIL ABS(error) <= deadbandCm
ENDFUNCTION`,
    cpp: `// Framework-agnostic C++17 (VEXcode IQ/V5: replace wait/motor hooks)
#include <cmath>

double computeBangBang(double targetCm, double currentCm, double powerPct, double deadbandCm) {
  const double error = targetCm - currentCm;
  if (error > deadbandCm) return powerPct;
  if (error < -deadbandCm) return -powerPct;
  return 0.0;
}

void runBangBangLoop(double targetCm, double powerPct = 75.0, double deadbandCm = 2.0) {
  while (true) {
    const double currentCm = readDistanceCm(); // Encoder / Distance sensor
    const double output = computeBangBang(targetCm, currentCm, powerPct, deadbandCm);
    setDriveMotorsPct(output);
    if (std::fabs(targetCm - currentCm) <= deadbandCm) break;
    sleepMs(20); // VEXcode: wait(20, msec);
  }
  setDriveMotorsPct(0.0);
}`,
  },

  // 2. P & PD Control
  {
    id: 'ctrl-p-pd',
    category: 'control',
    level: 'intermediate',
    title: 'Proportional (P) & PD Control',
    subtitle: 'การชะลอความเร็วตามระยะที่เหลือและใช้เทอม D ช่วยหน่วงเบรก',
    tags: ['P-Control', 'PD-Control', 'Kp', 'Kd', 'Overshoot', 'Damping'],
    relatedLabId: 'vex-iq-pid',
    summaryByDepth: {
      elementary: 'ยิ่งเข้าใกล้เป้าหมายยิ่งลดความเร็วมอเตอร์ลง (P) และใช้เบรกช่วยชะลอเมื่อพุ่งเร็วเกินไป (D)',
      highschool: 'คำนวณ u = Kp·e + Kd·(Δe/Δt) เพื่อลด Overshoot จากแรงเฉื่อยของหุ่นยนต์',
      university: 'วิเคราะห์ Natural Frequency และ Damping Ratio ของ PD Loop เมื่อปรับอัตราส่วน Kd/Kp',
    },
    simulatorKind: 'control',
    defaultSimParams: { mode: 'pd', targetCm: 100, kp: 2.8, kd: 0.35, frictionLevel: 'normal' },
    controlsSchema: [
      {
        key: 'mode',
        type: 'segmented',
        label: 'โหมดควบคุม (P vs PD)',
        options: [
          { value: 'p', label: 'P-Control (ไม่มีเบรก)' },
          { value: 'pd', label: 'PD-Control (มีเทอม D)' },
        ],
      },
      { key: 'targetCm', type: 'range', label: 'ระยะเป้าหมาย (Target)', min: 40, max: 150, step: 10, unit: 'cm', decimals: 0 },
      { key: 'kp', type: 'range', label: 'Kp (ความแรงตามระยะ)', min: 0.2, max: 4.0, step: 0.1, decimals: 1 },
      { key: 'kd', type: 'range', label: 'Kd (ตัวหน่วงเบรก)', min: 0.0, max: 1.5, step: 0.05, decimals: 2, visible: (p) => p.mode === 'pd' },
    ],
    compute: (params) => simulateControlPattern(params.mode === 'p' ? 'p' : 'pd', params),
    getTelemetry: controlTelemetry,
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'control', params, res),
    getKnowledge(params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'ทำไมต้องมีเบรก (D) คู่กับ P'
          : tier === 'highschool'
            ? 'สมการ PD และการจูน Kp / Kd'
            : 'บทบาทของ Derivative Damping ในระบบอันดับ 2',
        summary: 'P-Control อย่างเดียวเมื่อตั้ง Kp สูงจะพุ่งเลยเป้า (Overshoot) แต่การเพิ่ม Kd จะสร้างแรงต้านตามความเร็วเข้าหาเป้า',
        bullets: [
          `ตอนนี้อยู่ในโหมด ${res.patternId.toUpperCase()}: Overshoot = ${formatNumber(res.overshootPct, 1)}%, Error = ${formatNumber(res.finalErrorCm, 2)} cm`,
          'จุดที่มักพลาด: ในรอบแรก (k = 0) อย่าคำนวณ derivative จาก prevError = 0 มิฉะนั้นเกิด Derivative Spike (พุ่งกระตุก)',
          tier === 'university'
            ? 'ต้องตั้ง prevError = initialError ก่อนเข้าลูป และหารด้วย dt ที่สม่ำเสมอ (เช่น 0.02 s)'
            : 'เริ่มจูนโดยปรับ Kp จนเข้าเป้าไว แล้วค่อยเติม Kd จนไม่แกว่งเลยเป้า',
        ],
        formulas: [
          {
            label: 'สมการควบคุม PD (Discrete 20 ms)',
            tex: `u[k] = \\text{clamp}\\!\\left(${formatNumber(params.kp ?? 2.8, 1)}\\,e[k] + ${formatNumber(params.mode === 'p' ? 0 : (params.kd ?? 0.35), 2)}\\,\\frac{e[k] - e[k-1]}{0.02},\\,-100,\\,100\\right)`,
            fallback: `u[k] = clamp(Kp*e[k] + Kd*(e[k]-e[k-1])/0.02, -100, 100)`,
            displayMode: true,
          },
        ],
        note: 'ลองสลับระหว่าง P-Control กับ PD-Control ที่ Kp = 3.6 เพื่อเห็นผลของเบรกเทอม D ทันที',
      };
    },
    pseudocode: `FUNCTION drivePD(targetCm, kp, kd, dt)
  SET prevError = targetCm - readDistanceCm()
  WHILE TRUE
    SET error = targetCm - readDistanceCm()
    SET derivative = (error - prevError) / dt
    SET output = CLAMP(kp * error + kd * derivative, -100, 100)
    SET motors = output
    SET prevError = error
    IF ABS(error) <= 1.5 THEN
      BREAK
    ENDIF
    WAIT dt
  ENDWHILE
  SET motors = 0
ENDFUNCTION`,
    cpp: `#include <algorithm>
#include <cmath>

struct PDController {
  double kp;
  double kd;
  double prevError = 0.0;
  bool initialized = false;

  double step(double targetCm, double currentCm, double dtSec) {
    const double error = targetCm - currentCm;
    const double deriv = initialized ? (error - prevError) / dtSec : 0.0;
    prevError = error;
    initialized = true;
    return std::clamp(kp * error + kd * deriv, -100.0, 100.0);
  }
};`,
  },

  // 3. Full Discrete PID + Anti-Windup
  {
    id: 'ctrl-pid-antiwindup',
    category: 'control',
    level: 'advanced',
    title: 'Discrete PID + Anti-Windup & Deadband',
    subtitle: 'ลูป PID ระดับแข่งขันพร้อมป้องกัน Integral Windup และเงื่อนไขหยุดนิ่ง',
    tags: ['PID', 'Anti-Windup', 'Integral', 'Deadband', 'VEXcode', 'Advanced'],
    relatedLabId: 'vex-iq-pid',
    summaryByDepth: {
      elementary: 'PID รวมข้อดีของ P (เร่ง/ชะลอ), I (ช่วยดันช่วงท้ายเมื่อพื้นหนืด) และ D (เบรกไม่ให้เลยเป้า)',
      highschool: 'เรียนรู้วิธีจำกัดค่า Integral (Anti-Windup) เพื่อไม่ให้หุ่นสะสมแรงเกินจนพุ่งทะลุเป้า',
      university: 'ออกแบบ Conditional Integration, Clamped Accumulator และ Velocity-Gated Exit Deadband สำหรับหุ่นแข่งขัน',
    },
    simulatorKind: 'control',
    defaultSimParams: { mode: 'pid', targetCm: 100, kp: 1.8, ki: 0.6, kd: 0.3, antiWindupCm: 15, deadbandCm: 1.5, frictionLevel: 'high' },
    controlsSchema: [
      { key: 'targetCm', type: 'range', label: 'ระยะเป้าหมาย (Target)', min: 40, max: 150, step: 10, unit: 'cm', decimals: 0 },
      { key: 'kp', type: 'range', label: 'Kp', min: 0.2, max: 4.0, step: 0.1, decimals: 1 },
      { key: 'ki', type: 'range', label: 'Ki', min: 0.0, max: 1.0, step: 0.05, decimals: 2 },
      { key: 'kd', type: 'range', label: 'Kd', min: 0.0, max: 1.5, step: 0.05, decimals: 2 },
      { key: 'antiWindupCm', type: 'range', label: 'ขอบเขตสะสม Integral', min: 5, max: 40, step: 5, unit: 'cm', decimals: 0 },
      {
        key: 'frictionLevel',
        type: 'pills',
        label: 'สภาพพื้นสนาม (Friction)',
        options: [
          { value: 'low', label: 'ลื่น' },
          { value: 'normal', label: 'มาตรฐาน' },
          { value: 'high', label: 'พรมหนืด' },
        ],
      },
    ],
    compute: (params) => simulateControlPattern('pid', params),
    getTelemetry: controlTelemetry,
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'control', params, res),
    getKnowledge(params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'หน้าที่ของ P, I และ D ในหนึ่งประโยค'
          : tier === 'highschool'
            ? 'ทำไมต้องจำกัด I (Anti-Windup)'
            : 'Discrete PID + Conditional Integration & Exit Condition',
        summary: 'ถ้าสะสม Error ช่วงไกลเส้นชัยเข้าไปในเทอม I ตลอดทาง ค่า I จะโตเกินจริง (Windup) ทำให้หุ่นพุ่งเลยเป้าอย่างหนัก',
        bullets: [
          `Conditional Anti-Windup: สะสม I เฉพาะเมื่อ |error| < ${params.antiWindupCm ?? 15} cm และจำกัดเพดาน [-30, +30]`,
          'Exit Deadband: หยุดลูปเมื่อ |error| ≤ 1.5 cm และความเร็วต่ำพอ (หรือครบตัวนับเวลา) ไม่ใช่แค่แตะเส้นแล้วผ่านเลยไป',
          `ผลจำลองปัจจุบัน: Error = ${formatNumber(res.finalErrorCm, 2)} cm, Overshoot = ${formatNumber(res.overshootPct, 1)}%`,
        ],
        formulas: [
          {
            label: 'Discrete PID พร้อม Anti-Windup',
            tex: `u[k] = \\text{clamp}\\!\\left(K_p e[k] + K_i\\,I_{\\text{clamped}}[k] + K_d\\frac{e[k]-e[k-1]}{\\Delta t},\\,-100,\\,100\\right)`,
            fallback: `u[k] = clamp(Kp*e[k] + Ki*I_clamped[k] + Kd*(e[k]-e[k-1])/dt, -100, 100)`,
            displayMode: true,
          },
        ],
        note: 'บนพรมหนืด (High Friction) ลองตั้ง Ki = 0 เทียบกับ Ki = 0.60 เพื่อดูว่า I ช่วยลด Steady-State Error ช่วงท้ายอย่างไร',
      };
    },
    pseudocode: `FUNCTION stepPID(targetCm, currentCm, state, gains, dt)
  SET error = targetCm - currentCm
  IF ABS(error) < gains.antiWindupZone THEN
    SET state.integral = CLAMP(state.integral + error * dt, -30, 30)
  ELSE
    SET state.integral = state.integral * 0.9
  ENDIF
  IF state.initialized THEN
    SET deriv = (error - state.prevError) / dt
  ELSE
    SET deriv = 0
  ENDIF
  SET state.prevError = error
  SET state.initialized = TRUE
  SET raw = gains.kp * error + gains.ki * state.integral + gains.kd * deriv
  RETURN CLAMP(raw, -100, 100)
ENDFUNCTION

FUNCTION shouldExitPID(error, velocityCmPerSec, gains)
  RETURN ABS(error) <= gains.deadbandCm AND ABS(velocityCmPerSec) < 2.0
ENDFUNCTION`,
    cpp: `#include <algorithm>
#include <cmath>

struct PIDConfig {
  double kp = 1.8;
  double ki = 0.6;
  double kd = 0.3;
  double antiWindupZoneCm = 15.0;
  double maxIntegral = 30.0;
  double deadbandCm = 1.5;
};

struct PIDState {
  double integral = 0.0;
  double prevError = 0.0;
  bool initialized = false;
};

double stepPID(double targetCm, double currentCm, PIDState& s, const PIDConfig& c, double dtSec) {
  const double error = targetCm - currentCm;
  if (std::fabs(error) < c.antiWindupZoneCm) {
    s.integral = std::clamp(s.integral + error * dtSec, -c.maxIntegral, c.maxIntegral);
  } else {
    s.integral *= 0.9;
  }
  const double deriv = s.initialized ? (error - s.prevError) / dtSec : 0.0;
  s.prevError = error;
  s.initialized = true;
  return std::clamp(c.kp * error + c.ki * s.integral + c.kd * deriv, -100.0, 100.0);
}

bool shouldExitPID(double errorCm, double velocityCmPerSec, const PIDConfig& c) {
  return std::fabs(errorCm) <= c.deadbandCm && std::fabs(velocityCmPerSec) < 2.0;
}`,
  },

  // 4. Slew Rate + Gyro Heading Hold
  {
    id: 'ctrl-slew-gyro-straight',
    category: 'control',
    level: 'advanced',
    title: 'Slew Rate Limiting & Gyro Heading Hold',
    subtitle: 'การไต่กำลังออกตัวไม่ให้ล้อฟรีคู่กับการคุมหุ่นวิ่งตรงด้วย Gyro',
    tags: ['Slew Rate', 'Gyro', 'Inertial', 'Heading Hold', 'Autonomous', 'Advanced'],
    relatedLabId: 'vex-iq-pid',
    summaryByDepth: {
      elementary: 'ออกตัวค่อยๆ เร่งไม่ให้ล้อหมุนฟรี และใช้ Gyro คอยหักพวงมาลัยคืนเมื่อหุ่นเริ่มเอียง',
      highschool: 'จำกัด Δu ต่อรอบ (Slew Rate) และผสม turn = Kp_gyro · (targetHeading − heading) เข้าซ้าย/ขวา',
      university: 'ผสาน Longitudinal Slew-Limited PD กับ Lateral Yaw Feedback Loop (left = drive + turn, right = drive - turn)',
    },
    simulatorKind: 'control',
    defaultSimParams: { mode: 'slew-gyro', targetCm: 100, slewStepPct: 8, kpGyro: 1.8, driftBiasDeg: 10 },
    controlsSchema: [
      { key: 'targetCm', type: 'range', label: 'ระยะเป้าหมาย (Target)', min: 40, max: 150, step: 10, unit: 'cm', decimals: 0 },
      { key: 'slewStepPct', type: 'range', label: 'Slew Limit ต่อรอบ 20ms', min: 2, max: 50, step: 2, unit: '%/step', decimals: 0 },
      { key: 'kpGyro', type: 'range', label: 'Kp_gyro (แก้ทิศทาง)', min: 0.0, max: 3.0, step: 0.2, decimals: 1 },
      { key: 'driftBiasDeg', type: 'range', label: 'แรงเอียงหุ่น (Drift Bias)', min: -15, max: 15, step: 1, unit: '°/s', decimals: 0 },
    ],
    compute: (params) => simulateControlPattern('slew-gyro', params),
    getTelemetry(_params, res) {
      return [
        { label: 'ระยะสุดท้าย', value: `${formatNumber(res.finalXCm, 1)} / ${res.targetCm} cm`, tone: 'input' },
        { label: 'มุมเอียงท้ายทาง', value: `${formatNumber(res.finalHeadingErrorDeg, 2)}°`, tone: Math.abs(res.finalHeadingErrorDeg) <= 1.5 ? 'success' : 'output' },
        { label: 'เอียงสูงสุดระหว่างวิ่ง', value: `${formatNumber(res.maxHeadingErrorDeg, 2)}°`, tone: 'accent' },
        { label: 'Δu สูงสุด (Slew)', value: `${formatNumber(res.peakStepDeltaPct, 1)}%/step`, tone: 'input' },
      ];
    },
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'control', params, res),
    getKnowledge(params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'ทำไมออกตัวนุ่มนวลและมี Gyro ถึงวิ่งตรง'
          : tier === 'highschool'
            ? 'Slew Rate + สูตรผสมความเร็วซ้ายขวา'
            : 'Coupled Forward Slew Limiting & Yaw Heading Hold',
        summary: 'การสั่ง 0% → 100% ทันทีทำให้ล้อลื่นไถลและตัวเลข Encoder เพี้ยน ส่วนการผสม Turn จาก Gyro จะช่วยดึงหัวหุ่นกลับเข้าแนวเดิมตลอดทาง',
        bullets: [
          `Slew Rate: จำกัดการเปลี่ยนกำลังเดินหน้าให้ไม่เกิน ±${params.slewStepPct ?? 8}% ต่อ 20 ms`,
          'Gyro Mixing: left = clamp(drive + turn, -100, 100), right = clamp(drive - turn, -100, 100)',
          `ผลลัพธ์: มุมเอียงท้ายทาง = ${formatNumber(res.finalHeadingErrorDeg, 2)}° (เทียบกับเส้นประเมื่อปิด Gyro)`,
        ],
        formulas: [
          {
            label: 'Slew Limiter & Gyro Steering',
            tex: `u_{\\text{drive}}[k] = u[k-1] + \\text{clamp}(u_{\\text{raw}} - u[k-1],\\,-S,\\,S),\\quad u_{\\text{turn}} = K_{g}(\\theta_{\\text{ref}} - \\theta)`,
            fallback: `u_drive[k] = u[k-1] + clamp(u_raw - u[k-1], -S, S); u_turn = Kg*(theta_ref - theta)`,
            displayMode: true,
          },
        ],
        note: 'ลองเลื่อน Kp_gyro ลงเป็น 0.0 เพื่อดูมุมเบี้ยวสะสมเทียบกับการเปิด Kp_gyro = 1.8',
      };
    },
    pseudocode: `FUNCTION stepSlewAndGyro(rawDrive, prevDrive, maxSlew, targetHeading, heading, kpGyro)
  SET drive = prevDrive + CLAMP(rawDrive - prevDrive, -maxSlew, maxSlew)
  SET headingError = targetHeading - heading
  SET turn = CLAMP(kpGyro * headingError, -35, 35)
  SET leftPower = CLAMP(drive + turn, -100, 100)
  SET rightPower = CLAMP(drive - turn, -100, 100)
  RETURN (leftPower, rightPower, drive)
ENDFUNCTION`,
    cpp: `#include <algorithm>
#include <utility>

struct DrivePair {
  double leftPct;
  double rightPct;
  double slewedDrive;
};

DrivePair stepSlewGyro(
    double rawDrivePct,
    double prevDrivePct,
    double maxSlewPerStep,
    double targetHeadingDeg,
    double currentHeadingDeg,
    double kpGyro) {
  const double drive = prevDrivePct + std::clamp(rawDrivePct - prevDrivePct, -maxSlewPerStep, maxSlewPerStep);
  const double turn = std::clamp(kpGyro * (targetHeadingDeg - currentHeadingDeg), -35.0, 35.0);
  return {
    std::clamp(drive + turn, -100.0, 100.0),
    std::clamp(drive - turn, -100.0, 100.0),
    drive,
  };
}`,
  },

  // 5. Encoder Ticks / Degrees <-> cm
  {
    id: 'math-encoder-distance',
    category: 'math',
    level: 'fundamental',
    title: 'การแปลง Encoder Ticks / Degrees ↔ ระยะทาง (cm)',
    subtitle: 'สูตรแปลงระยะทางเป้าหมายเป็นองศาหรือ Ticks ของมอเตอร์ตามขนาดล้อและอัตราทด',
    tags: ['Encoder', 'Degrees', 'Ticks', 'Circumference', 'VEX IQ', 'VEX V5'],
    relatedLabId: 'vex-iq-drivetrain',
    summaryByDepth: {
      elementary: 'ล้อหมุนครบ 1 รอบจะไปได้ไกลเท่ากับเส้นรอบวงล้อ ถ้ามีเฟืองทด 1:3 มอเตอร์ต้องหมุน 3 รอบเพื่อให้ล้อหมุน 1 รอบ',
      highschool: 'แปลง targetCm → wheelRevs → motorDegrees = wheelRevs × 360 × gearRatio',
      university: 'คำนวณความละเอียดเชิงเส้น (cm/tick) และผลกระทบของ Gear Ratio ต่อความละเอียดการวัดระยะ',
    },
    simulatorKind: 'encoder',
    defaultSimParams: { wheelCircumferenceMm: 200, gearRatio: 1.0, targetCm: 100, ticksPerRev: 360 },
    controlsSchema: [
      { key: 'targetCm', type: 'range', label: 'ระยะทางเป้าหมาย (Target)', min: 10, max: 300, step: 10, unit: 'cm', decimals: 0 },
      {
        key: 'wheelCircumferenceMm',
        type: 'pills',
        label: 'เส้นรอบวงล้อ (Circumference)',
        options: [
          { value: 200, label: '200mm (IQ)' },
          { value: 250, label: '250mm (IQ)' },
          { value: 220, label: '2.75" V5 (~220mm)' },
          { value: 319, label: '4" V5 (~319mm)' },
        ],
      },
      { key: 'gearRatio', type: 'range', label: 'อัตราทด (Motor / Wheel Ratio)', min: 0.5, max: 5.0, step: 0.5, decimals: 1 },
      {
        key: 'ticksPerRev',
        type: 'pills',
        label: 'ความละเอียด Encoder (Ticks/Rev)',
        options: [
          { value: 360, label: '360° (IQ / Degree)' },
          { value: 900, label: '900 (V5 18:1)' },
          { value: 300, label: '300 (V5 6:1)' },
        ],
      },
    ],
    compute: (params) => computeEncoderConversion(params),
    getTelemetry(_params, res) {
      return [
        { label: 'จำนวนรอบล้อ (Wheel Revs)', value: `${formatNumber(res.wheelRevs, 2)} รอบ`, tone: 'input' },
        { label: 'องศามอเตอร์ (Degrees)', value: `${formatNumber(res.motorDegrees, 0)}°`, tone: 'output' },
        { label: 'Ticks ทั้งหมด', value: `${formatNumber(res.totalTicks, 0)} ticks`, tone: 'accent' },
        { label: 'ความละเอียดต่อ 1 Tick', value: `${formatNumber(res.cmPerTick, 4)} cm/tick`, tone: 'success' },
      ];
    },
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'encoder', params, res),
    getKnowledge(params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'แปลงระยะทางเป็นจำนวนรอบและองศา'
          : tier === 'highschool'
            ? 'สูตรแปลง cm ↔ Motor Degrees'
            : 'ความละเอียดเชิงเส้น (Linear Resolution) ของ Encoder',
        summary: `ล้อเส้นรอบวง ${res.wheelCircumferenceMm} mm (${formatNumber(res.wheelCircumferenceMm / 10, 1)} cm/รอบ) ทด ${formatNumber(res.gearRatio, 1)} เท่า ต้องหมุนมอเตอร์ ${formatNumber(res.motorDegrees, 0)}° เพื่อวิ่ง ${res.targetCm} cm`,
        bullets: [
          'จุดที่มักพลาด: ลืมคูณ gearRatio (N_driven / N_driver) ทำให้หุ่นวิ่งระยะขาดหรือเกินเมื่อใส่ชุดเฟือง',
          `1 รอบล้อ = ${formatNumber(res.wheelCircumferenceMm / 10, 1)} cm → วิ่ง ${res.targetCm} cm ใช้ล้อ ${formatNumber(res.wheelRevs, 2)} รอบ`,
          `ความละเอียด = ${formatNumber(res.cmPerTick, 4)} cm ต่อ 1 tick`,
        ],
        formulas: [
          {
            label: 'องศามอเตอร์ที่ต้องการ (Motor Degrees)',
            tex: `\\theta_{\\text{motor}} = \\frac{${res.targetCm}\\times 10}{${res.wheelCircumferenceMm}} \\cdot 360^\\circ \\cdot ${formatNumber(res.gearRatio, 1)} = ${formatNumber(res.motorDegrees, 0)}^\\circ`,
            fallback: `motorDeg = (${res.targetCm}*10 / ${res.wheelCircumferenceMm}) * 360 * ${formatNumber(res.gearRatio, 1)} = ${formatNumber(res.motorDegrees, 0)}°`,
            displayMode: true,
          },
        ],
        note: 'ในฟังก์ชันจริงควรสร้างเป็น Helper เดียวเพื่อใช้ทั้งขาแปลงเป้าหมาย (cm → deg) และขาอ่านค่า (deg → cm) ใน PID',
      };
    },
    pseudocode: `FUNCTION cmToMotorDegrees(targetCm, wheelCircumferenceMm, gearRatio)
  SET wheelRevs = (targetCm * 10) / wheelCircumferenceMm
  SET motorRevs = wheelRevs * gearRatio
  RETURN motorRevs * 360
ENDFUNCTION

FUNCTION motorDegreesToCm(motorDegrees, wheelCircumferenceMm, gearRatio)
  SET motorRevs = motorDegrees / 360
  SET wheelRevs = motorRevs / gearRatio
  RETURN (wheelRevs * wheelCircumferenceMm) / 10
ENDFUNCTION`,
    cpp: `struct DriveGeometry {
  double wheelCircumferenceMm = 200.0; // VEX IQ 200mm Travel, V5 4" ~ 319.19mm
  double gearRatio = 1.0;              // drivenTeeth / driverTeeth
  double ticksPerRev = 360.0;          // 360 deg, V5 18:1 = 900 ticks
};

double cmToTicks(double targetCm, const DriveGeometry& g) {
  const double wheelRevs = (targetCm * 10.0) / g.wheelCircumferenceMm;
  return wheelRevs * g.gearRatio * g.ticksPerRev;
}

double ticksToCm(double ticks, const DriveGeometry& g) {
  const double wheelRevs = ticks / (g.gearRatio * g.ticksPerRev);
  return (wheelRevs * g.wheelCircumferenceMm) / 10.0;
}`,
  },

  // 6. Compound Gear Ratio & Safe Stall
  {
    id: 'math-gear-ratio-torque',
    category: 'math',
    level: 'intermediate',
    title: 'การคำนวณ Compound Gear Ratio & Stall Margin',
    subtitle: 'สูตรคำนวณอัตราทดหลายชั้น ความเร็วรอบขาออก และขีดจำกัดแรงบิดปลอดภัย',
    tags: ['Gear Ratio', 'Compound', 'Torque', 'RPM', 'Stall Margin'],
    relatedLabId: 'gears',
    summaryByDepth: {
      elementary: 'ต่อเฟืองทดซ้อน 2 ชั้น (Compound) ช่วยคูณแรงบิดให้สูงมากโดยไม่ต้องใช้เฟืองแผ่นใหญ่เกินตัวหุ่น',
      highschool: 'คูณอัตราทดแต่ละคู่ i_total = (N2/N1) × (N4/N3) แล้วหา RPM และ Stall Torque',
      university: 'ออกแบบอัตราทดโดยเผื่อค่าความปลอดภัย ≥ 50% ของ Stall Torque เพื่อเลี่ยงความร้อนสะสมของมอเตอร์',
    },
    simulatorKind: 'gear',
    defaultSimParams: { N1: 12, N2: 36, N3: 12, N4: 60, useTwoStage: true, motorFreeRpm: 120, motorStallNm: 0.41 },
    controlsSchema: [
      {
        key: 'useTwoStage',
        type: 'segmented',
        label: 'จำนวนขั้นทด (Stages)',
        options: [
          { value: false, label: '1 ขั้น (Single)' },
          { value: true, label: '2 ขั้น (Compound)' },
        ],
      },
      { key: 'N1', type: 'range', label: 'ขั้นที่ 1: ขับ N₁', min: 12, max: 60, step: 12, unit: 'T', decimals: 0 },
      { key: 'N2', type: 'range', label: 'ขั้นที่ 1: ตาม N₂', min: 12, max: 84, step: 12, unit: 'T', decimals: 0 },
      { key: 'N3', type: 'range', label: 'ขั้นที่ 2: ขับ N₃', min: 12, max: 60, step: 12, unit: 'T', decimals: 0, visible: (p) => Boolean(p.useTwoStage) },
      { key: 'N4', type: 'range', label: 'ขั้นที่ 2: ตาม N₄', min: 12, max: 84, step: 12, unit: 'T', decimals: 0, visible: (p) => Boolean(p.useTwoStage) },
      {
        key: 'motorFreeRpm',
        type: 'pills',
        label: 'มอเตอร์ (Free RPM)',
        options: [
          { value: 120, label: '120 RPM (IQ)' },
          { value: 100, label: '100 RPM (V5 Red)' },
          { value: 200, label: '200 RPM (V5 Green)' },
          { value: 600, label: '600 RPM (V5 Blue)' },
        ],
      },
    ],
    compute: (params) => {
      const stallByRpm = { 120: 0.41, 100: 2.1, 200: 1.05, 600: 0.35 };
      return computeCompoundGearMath({
        ...params,
        motorStallNm: stallByRpm[params.motorFreeRpm] ?? 0.41,
      });
    },
    getTelemetry(_params, res) {
      return [
        { label: 'อัตราทดรวม (Total Ratio)', value: `${formatNumber(res.totalRatio, 2)} : 1`, tone: 'input' },
        { label: 'ความเร็วขาออก', value: `${formatNumber(res.outputRpm, 1)} RPM`, tone: 'accent' },
        { label: 'Stall Torque รวม', value: `${formatNumber(res.stallTorqueNm, 2)} N·m`, tone: 'output' },
        { label: 'ทอร์กใช้งานแนะนำ (50%)', value: `${formatNumber(res.recommendedSafeTorqueNm, 2)} N·m`, tone: 'success' },
      ];
    },
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'gear', params, res),
    getKnowledge(params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'พลังของเกียร์ซ้อน 2 ชั้น (Compound)'
          : tier === 'highschool'
            ? 'คูณอัตราทดทุกคู่บนเพลาแยก'
            : 'Safety Factor และเพดานกำลังต่อเนื่องของมอเตอร์',
        summary: `อัตราทดรวม i_total = ${formatNumber(res.stage1Ratio, 2)} × ${formatNumber(res.stage2Ratio, 2)} = ${formatNumber(res.totalRatio, 2)} : 1`,
        bullets: [
          'จุดที่มักพลาด: เอาเฟืองตัวที่ 2 กับ 3 มารวมกันผิด — ต้องคูณสัดส่วนเฉพาะคู่ที่ขบกัน แล้วเฟืองที่อยู่บน "เพลาเดียวกัน" หมุนรอบเท่ากัน',
          `ความเร็วขาออก = ${res.motorFreeRpm} / ${formatNumber(res.totalRatio, 2)} = ${formatNumber(res.outputRpm, 1)} RPM`,
          `ออกแบบกลไกให้ใช้แรงบิดจริงไม่เกิน ${formatNumber(res.recommendedSafeTorqueNm, 2)} N·m (50% ของ Stall)`,
        ],
        formulas: [
          {
            label: 'อัตราทดรวมหลายชั้น (Compound Ratio)',
            tex: `i_{\\text{total}} = \\left(\\frac{N_2}{N_1}\\right)\\left(\\frac{N_4}{N_3}\\right) = ${formatNumber(res.totalRatio, 2)},\\quad \\tau_{\\text{safe}} = 0.5\\,\\tau_{\\text{stall}}\\cdot i_{\\text{total}}`,
            fallback: `i_total = (N2/N1)*(N4/N3) = ${formatNumber(res.totalRatio, 2)}; tau_safe = 0.5*tau_stall*i_total`,
            displayMode: true,
          },
        ],
        note: 'หากใช้ในโค้ดขับเคลื่อน อย่าลืมส่ง totalRatio นี้เข้าฟังก์ชันแปลง Encoder ด้วย',
      };
    },
    pseudocode: `FUNCTION calcCompoundGear(n1, n2, n3, n4, motorRpm, motorStallNm)
  SET ratio = (n2 / n1) * (n4 / n3)
  SET outputRpm = motorRpm / ratio
  SET stallTorque = motorStallNm * ratio
  SET safeTorque = stallTorque * 0.5
  RETURN (ratio, outputRpm, safeTorque)
ENDFUNCTION`,
    cpp: `struct GearOutput {
  double totalRatio;
  double outputRpm;
  double stallTorqueNm;
  double safeTorqueNm;
};

GearOutput computeCompoundGear(
    int n1, int n2, int n3, int n4, double motorRpm, double motorStallNm) {
  const double ratio = (static_cast<double>(n2) / n1) * (static_cast<double>(n4) / n3);
  const double stall = motorStallNm * ratio;
  return { ratio, motorRpm / ratio, stall, stall * 0.5 };
}`,
  },

  // 7. Arm Gravity Torque + Rubber Band Assist
  {
    id: 'math-arm-gravity-band',
    category: 'math',
    level: 'intermediate',
    title: 'การคำนวณ Gravity Torque & Rubber Band Assist',
    subtitle: 'สูตรหาทอร์กถ่วงน้ำหนักแขนกลตามมุม θ เพื่อเลือกทดเฟืองและยางรัด',
    tags: ['Arm', 'Torque', 'Gravity', 'Rubber Band', 'Cosine', 'VEX IQ'],
    relatedLabId: 'vex-iq-arm',
    summaryByDepth: {
      elementary: 'เขียนฟังก์ชันเช็คว่าแขนกลยกของไหวหรือไม่ และช่วยคำนวณว่ายางรัดลดภาระมอเตอร์ได้กี่เปอร์เซ็นต์',
      highschool: 'ใช้ฟังก์ชัน cos(θ) คำนวณทอร์กโน้มถ่วงเทียบกับทอร์กที่มอเตอร์จ่ายไหว',
      university: 'สร้างฟังก์ชัน Gravity Feedforward (k_g cos θ) สำหรับเพิ่มเข้า PID ของแขนกลในโค้ดจริง',
    },
    simulatorKind: 'arm',
    defaultSimParams: { armMotors: 1, driverTeeth: 12, drivenTeeth: 36, armPitch: 18, payloadGrams: 450, rubberBands: 4, armAngleDeg: 0 },
    controlsSchema: [
      { key: 'armPitch', type: 'range', label: 'ความยาวแขน (Pitch)', min: 8, max: 20, step: 1, unit: 'Pitch', decimals: 0 },
      { key: 'payloadGrams', type: 'range', label: 'น้ำหนักชิ้นงาน', min: 50, max: 500, step: 25, unit: 'g', decimals: 0 },
      { key: 'rubberBands', type: 'range', label: 'จำนวนยางรัดช่วยยก', min: 0, max: 6, step: 1, unit: 'เส้น', decimals: 0 },
      { key: 'armAngleDeg', type: 'range', label: 'มุมยกแขน θ', min: -20, max: 90, step: 5, unit: '°', decimals: 0 },
    ],
    compute: (params) => computeArmCodeMath(params),
    getTelemetry(_params, res) {
      return [
        { label: 'Gravity Torque', value: `${formatNumber(res.gravityTorqueNm, 2)} N·m`, tone: 'output' },
        { label: 'Rubber Assist', value: `${formatNumber(res.rubberAssistNm, 2)} N·m`, tone: 'accent' },
        { label: 'Net Torque', value: `${formatNumber(res.netRequiredTorqueNm, 2)} N·m`, tone: 'input' },
        { label: 'ภาระมอเตอร์', value: `${formatNumber(res.motorLoadFraction * 100, 1)}%`, tone: res.canHold ? 'success' : 'output' },
      ];
    },
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'arm', params, res),
    getKnowledge(_params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'โค้ดคำนวณแรงแขนกลแบบง่าย'
          : tier === 'highschool'
            ? 'เขียนฟังก์ชัน cos(θ) คำนวณทอร์กแขน'
            : 'Gravity Feedforward (k_g cos θ) สำหรับแขนกล',
        summary: `ทอร์กโน้มถ่วงสูงสุดที่ 0° และลดลงตาม cos θ; ตอนนี้ภาระมอเตอร์หลังหักยางรัดอยู่ที่ ${formatNumber(res.motorLoadFraction * 100, 1)}% (อ้างอิง 1 มอเตอร์ IQ, 12T→36T, i = 3)`,
        bullets: [
          'จุดที่มักพลาด: ฟังก์ชัน std::cos() ใน C++ รับค่ามุมเป็น Radians (ต้องคูณ π / 180 ก่อนเสมอ)',
          'สำหรับแขนกลที่มี PID Position Hold สามารถบวกค่า k_g · cos(θ) เพื่อชดเชยแรงโน้มถ่วงให้แขนไม่ตกเมื่อค้างกลางอากาศ',
        ],
        formulas: [
          {
            label: 'Gravity Torque & Feedforward Term',
            tex: `\\tau_g = \\left(m_p L + m_a\\frac{L}{2}\\right)g\\cos\\theta = ${formatNumber(res.gravityTorqueNm, 2)}\\text{ N}\\cdot\\text{m}`,
            fallback: `tau_g = (m_p*L + m_a*L/2)*g*cos(theta) = ${formatNumber(res.gravityTorqueNm, 2)} N·m`,
            displayMode: true,
          },
        ],
        note: 'กดปุ่มเชื่อมต่อไปยังห้องทดลองแขนกล VEX IQ เพื่อปรับจำนวนมอเตอร์และอัตราทดเฟืองแบบละเอียดได้',
      };
    },
    pseudocode: `FUNCTION calcArmLoadPct(armPitch, payloadKg, angleDeg, ratio, bands)
  SET lengthM = armPitch * 0.0127
  SET armKg = 0.08 + armPitch * 0.008
  SET angleRad = angleDeg * PI / 180
  SET gravityTorque = (payloadKg * lengthM + armKg * lengthM * 0.5) * 9.81 * MAX(0, COS(angleRad))
  SET assistTorque = bands * 0.22 * MAX(0.25, COS((angleDeg - 10) * PI / 180))
  SET motorTorque = ABS(gravityTorque - assistTorque) / ratio
  RETURN (motorTorque / 0.41) * 100
ENDFUNCTION`,
    cpp: `#include <algorithm>
#include <cmath>

double computeArmGravityFeedforwardPct(double kGravityPct, double angleDeg) {
  constexpr double kPi = 3.14159265358979323846;
  const double rad = angleDeg * kPi / 180.0;
  return kGravityPct * std::max(0.0, std::cos(rad));
}

double computeNetArmTorqueNm(
    int armPitch, double payloadKg, double angleDeg, int rubberBands) {
  constexpr double kPi = 3.14159265358979323846;
  const double lengthM = armPitch * 0.0127;
  const double armMassKg = 0.08 + armPitch * 0.008;
  const double grav = (payloadKg * lengthM + armMassKg * lengthM * 0.5)
    * 9.81 * std::max(0.0, std::cos(angleDeg * kPi / 180.0));
  const double band = rubberBands * 0.22
    * std::max(0.25, std::cos((angleDeg - 10.0) * kPi / 180.0));
  return grav - band;
}

double computeArmLoadPct(
    int armPitch, double payloadKg, double angleDeg,
    double ratio, int rubberBands, double motorStallNm = 0.41) {
  const double netTorque = computeNetArmTorqueNm(armPitch, payloadKg, angleDeg, rubberBands);
  const double motorTorque = std::fabs(netTorque) / std::max(0.1, ratio);
  return (motorTorque / motorStallNm) * 100.0;
}`,
  },

  // 8. Arcade Drive Mixing & Desaturation
  {
    id: 'math-arcade-drive-mixing',
    category: 'math',
    level: 'fundamental',
    title: 'Arcade Drive Mixing, Expo & Desaturation',
    subtitle: 'สูตรผสมค่าจอยสติ๊ก เดินหน้า-เลี้ยว พร้อม Deadband และปรับสเกลไม่ให้เสียความคมเวลาเลี้ยว',
    tags: ['Arcade Drive', 'Deadband', 'Desaturation', 'Joystick', 'Driver Control'],
    relatedLabId: 'vex-iq-drivetrain',
    summaryByDepth: {
      elementary: 'รับค่าคันโยกเดินหน้า (Throttle) กับเลี้ยว (Turn) มาบวก-ลบส่งให้ล้อซ้ายขวา พร้อมตัดสัญญาณรบกวนตอนปล่อยมือ',
      highschool: 'ใช้สมการ left = throttle + turn, right = throttle - turn และหารสเกลเมื่อเกิน 100%',
      university: 'วิเคราะห์ Squared Expo Input Curve และ Proportional Desaturation เพื่อรักษาอัตราส่วนการเลี้ยวเมื่อเร่งเต็มที่',
    },
    simulatorKind: 'arcade',
    defaultSimParams: { throttle: 80, turn: 40, deadband: 5, curveMode: 'linear' },
    controlsSchema: [
      { key: 'throttle', type: 'range', label: 'คันโยกเดินหน้า/ถอย (Throttle)', min: -100, max: 100, step: 5, unit: '%', decimals: 0 },
      { key: 'turn', type: 'range', label: 'คันโยกเลี้ยว (Turn)', min: -100, max: 100, step: 5, unit: '%', decimals: 0 },
      { key: 'deadband', type: 'range', label: 'Deadband กันจอยค้าง', min: 0, max: 15, step: 1, unit: '%', decimals: 0 },
      {
        key: 'curveMode',
        type: 'segmented',
        label: 'กราฟความไวจอย (Stick Curve)',
        options: [
          { value: 'linear', label: 'Linear (ตรง)' },
          { value: 'squared', label: 'Squared (นุ่มช่วงต้น)' },
        ],
      },
    ],
    compute: (params) => computeArcadeMixing(params),
    getTelemetry(_params, res) {
      return [
        { label: 'ล้อซ้าย (Left Output)', value: `${formatNumber(res.leftPct, 1)}%`, tone: 'input' },
        { label: 'ล้อขวา (Right Output)', value: `${formatNumber(res.rightPct, 1)}%`, tone: 'output' },
        { label: 'ค่าดิบก่อน Scale', value: `L:${formatNumber(res.rawLeft, 0)} / R:${formatNumber(res.rawRight, 0)}`, tone: 'accent' },
        { label: 'Desaturation', value: res.wasDesaturated ? 'ปรับสเกลแล้ว (รักษาเลี้ยว)' : 'ปกติ (ไม่เกิน 100%)', tone: res.wasDesaturated ? 'output' : 'success' },
      ];
    },
    render: (canvas, params, res) => renderLibraryCanvas(canvas, 'arcade', params, res),
    getKnowledge(_params, res, depth) {
      const tier = normalizeDepth(depth);
      return {
        title: tier === 'elementary'
          ? 'ขับด้วยจอยอันเดียว (Arcade Drive)'
          : tier === 'highschool'
            ? 'Deadband และการผสมซ้าย-ขวา'
            : 'Proportional Desaturation vs. Naive Clamping',
        summary: 'ถ้าดันเดินหน้า 100% พร้อมเลี้ยว 50% ค่าดิบจะเป็น L=150%, R=50% — ถ้าตัดทิ้ง (Clamp) หุ่นจะเลี้ยวช้าลง แต่ถ้าหารสเกลทั้งคู่จะเลี้ยวคมตามสั่ง',
        bullets: [
          `Deadband (${res.deadband}%): ตัดค่าคันโยกเล็กๆ เวลาปล่อยมือไม่ให้มอเตอร์ครางอยู่กับที่`,
          'Squared Curve: ทำให้ช่วงโยกน้อยๆ (0–50%) คุมช้าและละเอียดมาก แต่ยังเร่งเต็ม 100% ได้เมื่อโยกสุด',
          `ตอนนี้: L = ${formatNumber(res.leftPct, 1)}%, R = ${formatNumber(res.rightPct, 1)}%`,
        ],
        formulas: [
          {
            label: 'Proportional Desaturation',
            tex: `s = \\frac{100}{\\max(|L_{\\text{raw}}|,\\,|R_{\\text{raw}}|,\\,100)},\\quad L = s L_{\\text{raw}},\\; R = s R_{\\text{raw}}`,
            fallback: `scale = 100 / max(|L_raw|, |R_raw|, 100); L = scale * L_raw; R = scale * R_raw`,
            displayMode: true,
          },
        ],
        note: 'ลองดัน Throttle = 80% และ Turn = 40% เพื่อดูระบบปรับสเกลจาก 120/40 เป็น 100/33.3 อัตโนมัติ',
      };
    },
    pseudocode: `FUNCTION arcadeMix(throttle, turn, deadband, useSquared)
  IF ABS(throttle) < deadband THEN SET throttle = 0 ENDIF
  IF ABS(turn) < deadband THEN SET turn = 0 ENDIF
  IF useSquared THEN
    SET throttle = SIGN(throttle) * (throttle * throttle) / 100
    SET turn = SIGN(turn) * (turn * turn) / 100
  ENDIF
  SET rawLeft = throttle + turn
  SET rawRight = throttle - turn
  SET maxMag = MAX(ABS(rawLeft), ABS(rawRight), 100)
  SET scale = 100 / maxMag
  RETURN (rawLeft * scale, rawRight * scale)
ENDFUNCTION`,
    cpp: `#include <algorithm>
#include <cmath>

struct TankMotorOutput {
  double leftPct;
  double rightPct;
};

double shapeStick(double val, double deadband, bool squared) {
  if (std::fabs(val) < deadband) return 0.0;
  if (!squared) return val;
  return (val >= 0.0 ? 1.0 : -1.0) * (val * val) / 100.0;
}

TankMotorOutput arcadeMix(double throttle, double turn, double deadband = 5.0, bool squared = false) {
  const double t = shapeStick(throttle, deadband, squared);
  const double r = shapeStick(turn, deadband, squared);
  const double rawL = t + r;
  const double rawR = t - r;
  const double maxMag = std::max({std::fabs(rawL), std::fabs(rawR), 100.0});
  const double scale = 100.0 / maxMag;
  return { rawL * scale, rawR * scale };
}`,
  },
]);

export function getLibraryEntryById(id) {
  if (typeof id !== 'string' || id.length === 0) {
    return null;
  }
  return LIBRARY_ENTRIES.find((entry) => entry.id === id) ?? null;
}

export function filterLibraryEntries({ query = '', category = 'all', level = 'all' } = {}) {
  const q = String(query ?? '').trim().toLowerCase();
  return LIBRARY_ENTRIES.filter((entry) => {
    if (category !== 'all' && entry.category !== category) return false;
    if (level !== 'all' && entry.level !== level) return false;
    if (!q) return true;
    const haystack = [
      entry.title,
      entry.subtitle,
      ...(entry.tags || []),
      entry.summaryByDepth.elementary,
      entry.summaryByDepth.highschool,
      entry.summaryByDepth.university,
      entry.pseudocode,
      entry.cpp,
    ].join('\n').toLowerCase();
    return haystack.includes(q);
  });
}

export function getLibraryEntriesForLab(labId) {
  if (typeof labId !== 'string' || !labId) return [];
  return LIBRARY_ENTRIES.filter((entry) => entry.relatedLabId === labId);
}
