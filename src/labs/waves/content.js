// src/labs/waves/content.js
// 3-tier Thai/English explanations, live formulas, telemetry, and presets for Waves & Pendulum lab.
// Safe to import in headless JS environments (no top-level window/document access).

import { normalizeDepth } from '../../core/depth.js';
import { formatNumber } from '../../core/mathRender.js';
import { GRAVITY_PRESETS } from './physics.js';

export const WAVES_PRESETS = [
  {
    id: 'seconds-pendulum',
    label: 'ลูกตุ้มนาฬิกา 1 วินาที (T = 2 s)',
    description: 'ความยาวเชือก L ≈ 0.99 m บนโลก ทำให้คาบแกว่งครบรอบเท่ากับ 2.0 วินาที (แกว่งไป 1 วินาที กลับ 1 วินาที)',
    isChallenge: false,
    params: {
      mode: 'pendulum',
      L: 0.99,
      g: GRAVITY_PRESETS.earth,
      theta0Deg: 15,
      damping: 0,
    },
  },
  {
    id: 'moon-pendulum',
    label: 'แกว่งบนดวงจันทร์ (g = 1.62)',
    description: 'แรงโน้มถ่วงดวงจันทร์น้อยกว่าโลก ~6 เท่า ลูกตุ้มยาวเท่าเดิมจึงแกว่งช้าลงมาก (T เพิ่มขึ้น ~2.46 เท่า)',
    isChallenge: false,
    params: {
      mode: 'pendulum',
      L: 1.5,
      g: GRAVITY_PRESETS.moon,
      theta0Deg: 25,
      damping: 0.02,
    },
  },
  {
    id: 'transverse-wave-base',
    label: 'คลื่นตามขวางพื้นฐาน (1 Hz)',
    description: 'ความถี่ 1.0 Hz ความเร็ว 120 cm/s ได้ความยาวคลื่น 120 cm พร้อมลูกปัดแสดงการสั่นขึ้น-ลงของอนุภาค',
    isChallenge: false,
    params: {
      mode: 'wave',
      frequency: 1.0,
      amplitude: 40,
      speed: 120,
    },
  },
  {
    id: 'waves-challenge',
    label: 'ภารกิจ: ตั้ง λ = 60 cm (v = 120 cm/s)',
    description: 'โหมดคลื่น: ตั้งค่าให้ความยาวคลื่น λ = 60 cm พอดี เมื่อความเร็วคลื่น v = 120 cm/s',
    targetText: 'โหมดคลื่น: ตั้งค่าให้ความยาวคลื่น λ = 60 cm พอดี เมื่อความเร็วคลื่น v = 120 cm/s',
    isChallenge: true,
    params: {
      mode: 'wave',
      frequency: 1.0,
      amplitude: 40,
      speed: 120,
    },
    checkChallenge(state, result) {
      return (
        state?.mode === 'wave' &&
        Math.abs(Number(result?.speed) - 120) < 1e-6 &&
        Math.abs(Number(result?.wavelength) - 60) < 1e-6
      );
    },
  },
];

function gravityTag(g) {
  if (Math.abs(g - GRAVITY_PRESETS.earth) < 0.02) return 'โลก (Earth)';
  if (Math.abs(g - GRAVITY_PRESETS.moon) < 0.02) return 'ดวงจันทร์ (Moon)';
  if (Math.abs(g - GRAVITY_PRESETS.mars) < 0.02) return 'ดาวอังคาร (Mars)';
  return 'ค่ากำหนดเอง';
}

export function getWavesTelemetry(_state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);

  if (result?.mode === 'wave') {
    const items = [
      {
        label: 'ความยาวคลื่น (Wavelength, λ)',
        value: formatNumber(result.wavelength, 1),
        unit: 'cm',
        tone: 'input',
        subtext: `λ = v / f = ${formatNumber(result.speed, 0)} / ${formatNumber(result.frequency, 1)}`,
      },
      {
        label: 'คาบของคลื่น (Period, T)',
        value: formatNumber(result.period, 2),
        unit: 's',
        tone: 'accent',
        subtext: `ความถี่ f = ${formatNumber(result.frequency, 1)} Hz`,
      },
      {
        label: 'ความเร็วคลื่น (Wave Speed, v)',
        value: formatNumber(result.speed, 0),
        unit: 'cm/s',
        tone: 'output',
        subtext: `แอมพลิจูด A = ${formatNumber(result.amplitude, 0)} cm`,
      },
    ];

    if (tier !== 'elementary') {
      items.push({
        label: 'ความถี่เชิงมุม / เลขคลื่น (ω, k)',
        value: `${formatNumber(result.angularFreq, 2)} / ${formatNumber(result.waveNumber, 3)}`,
        tone: 'accent',
        subtext: 'ω (rad/s) และ k = 2π/λ (rad/cm)',
      });
    }

    if (tier === 'university') {
      items.push({
        label: 'ความเร็วอนุภาคสูงสุด (v_y,max)',
        value: formatNumber(result.maxParticleSpeed, 1),
        unit: 'cm/s',
        tone: 'success',
        subtext: 'v_y,max = ω·A (แกว่งในแนวดิ่งเท่านั้น)',
      });
    }

    return items;
  }

  // Pendulum telemetry
  const items = [
    {
      label: 'คาบการแกว่ง (Period, T)',
      value: formatNumber(result.periodSmall, 2),
      unit: 's',
      tone: 'input',
      subtext: 'เวลาครบรอบไป-กลับ 1 รอบ',
    },
    {
      label: 'ความถี่การแกว่ง (Frequency, f)',
      value: formatNumber(result.frequency, 2),
      unit: 'Hz',
      tone: 'accent',
      subtext: 'จำนวนรอบต่อวินาที (1 / T)',
    },
    {
      label: 'แรงโน้มถ่วง (Gravity, g)',
      value: formatNumber(result.g, 2),
      unit: 'm/s²',
      tone: 'output',
      subtext: gravityTag(result.g),
    },
  ];

  if (tier !== 'elementary') {
    items.push({
      label: 'ความถี่เชิงมุมธรรมชาติ (ω₀)',
      value: formatNumber(result.omega0, 2),
      unit: 'rad/s',
      tone: 'accent',
      subtext: `√(g/L) สำหรับ L = ${formatNumber(result.L, 2)} m`,
    });
  }

  if (tier === 'university') {
    items.push({
      label: 'แก้ไม่เชิงเส้น (T_nl / T₀)',
      value: formatNumber(result.nonlinearPeriodFactor, 4),
      tone: 'success',
      subtext: `T_nl = ${formatNumber(result.nonlinearPeriod, 3)} s • ζ = ${formatNumber(result.zeta, 3)}`,
    });
  }

  return items;
}

export function getWavesKnowledge(_state, result, depth = 'elementary') {
  const tier = normalizeDepth(depth);

  if (result?.mode === 'wave') {
    const fStr = formatNumber(result.frequency, 1);
    const aStr = formatNumber(result.amplitude, 0);
    const vStr = formatNumber(result.speed, 0);
    const lamStr = formatNumber(result.wavelength, 1);
    const tStr = formatNumber(result.period, 2);
    const wStr = formatNumber(result.angularFreq, 2);
    const kStr = formatNumber(result.waveNumber, 3);
    const vyMaxStr = formatNumber(result.maxParticleSpeed, 1);

    if (tier === 'elementary') {
      return {
        title: 'คลื่นพาสัญญาณไปข้างหน้า แต่อนุภาคแค่สั่นขึ้น-ลงอยู่กับที่',
        summary: `สังเกตลูกปัดสีส้ม: มันไม่วิ่งตามคลื่นไปทางขวา แต่กระเพื่อมขึ้น-ลงเป็นเส้นตรง ในขณะที่สันคลื่นเคลื่อนที่ไปด้วยความเร็ว ${vStr} cm/s`,
        analogy: 'เหมือนคนในสนามกีฬาทำ "เม็กซิกันเวฟ": คลื่นคนดูวิ่งวนรอบสนาม แต่ตัวผู้ชมแต่ละคนแค่ลุกขึ้นแล้วนั่งลงที่เก้าอี้เดิม',
        bullets: [
          `ความถี่ f = ${fStr} Hz หมายถึงสั่นครบ ${fStr} รอบใน 1 วินาที`,
          `ความสูงคลื่นจากเส้นกลาง (แอมพลิจูด A) = ${aStr} cm`,
          `ระยะจากยอดคลื่นหนึ่งถึงยอดถัดไป (ความยาวคลื่น λ) = ${lamStr} cm`,
        ],
        formulas: [
          {
            label: 'ความสัมพันธ์ของคลื่นอย่างง่าย',
            tex: `\\lambda = \\frac{v}{f} = \\frac{${vStr}}{${fStr}} = ${lamStr}\\text{ cm}`,
            fallback: `λ = v / f = ${vStr} / ${fStr} = ${lamStr} cm`,
            displayMode: false,
          },
        ],
        note: 'ลองเพิ่มความถี่ f ให้สูงขึ้น แล้วดูว่ายอดคลื่นจะถี่เข้าหากัน (λ สั้นลง) อย่างไร!',
      };
    }

    if (tier === 'highschool') {
      return {
        title: 'คลื่นตามขวาง (Transverse Wave) และสมการอัตราเร็วคลื่น v = fλ',
        summary: 'คลื่นกลตามขวางมีการสั่นของอนุภาคตั้งฉากกับทิศการเคลื่อนที่ของคลื่น ความยาวคลื่น λ แปรผกผันกับความถี่ f เมื่ออัตราเร็วคลื่น v ในตัวกลางคงตัว',
        analogy: 'การสะบัดเชือกตึงด้วยความถี่สูงขึ้นจะสร้างลูกคลื่นที่ถี่และสั้นลง แต่ความเร็วการเดินทางของคลื่นยังคงขึ้นกับความตึงและมวลเชือก',
        bullets: [
          `ความยาวคลื่น λ = v / f = ${vStr} / ${fStr} = ${lamStr} cm`,
          `คาบเวลาของคลื่น T = 1 / f = ${tStr} s`,
          `ความเร็วอนุภาคในแนวดิ่งเปลี่ยนตามเวลาแบบ SHM (สูงสุดที่แนวสมดุล y = 0)`,
        ],
        formulas: [
          {
            label: 'สมการคลื่นพื้นฐาน (Wave Speed Equation)',
            tex: `v = f\\lambda \\implies \\lambda = \\frac{v}{f} = \\frac{${vStr}}{${fStr}} = ${lamStr}\\text{ cm}`,
            fallback: `v = fλ  ⇒  λ = v / f = ${vStr} / ${fStr} = ${lamStr} cm`,
            displayMode: true,
          },
          {
            label: 'คาบและความถี่',
            tex: `T = \\frac{1}{f} = \\frac{1}{${fStr}} = ${tStr}\\text{ s}`,
            fallback: `T = 1 / f = 1 / ${fStr} = ${tStr} s`,
            displayMode: false,
          },
        ],
      };
    }

    // university tier (wave)
    return {
      title: 'สมการคลื่นฮาร์มอนิก 1 มิติ และจลนศาสตร์ของอนุภาคตัวกลาง',
      summary: 'คลื่นฮาร์มอนิกที่เคลื่อนที่ไปทาง +x เป็นคำตอบของสมการคลื่นเชิงอนุพันธ์ ∂²y/∂t² = v² ∂²y/∂x² โดยแยกความเร็วเฟส v = ω/k ออกจากความเร็วอนุภาค v_y = ∂y/∂t',
      analogy: 'การแยกความแตกต่างระหว่าง Phase Velocity (v) กับ Transverse Particle Velocity (v_y) เป็นหัวใจของกลศาสตร์คลื่นและอะคูสติก',
      bullets: [
        `เลขคลื่น k = 2π/λ = ${kStr} rad/cm และความถี่เชิงมุม ω = 2πf = ${wStr} rad/s`,
        `ความเร็วเฟส v = ω / k = ${vStr} cm/s`,
        `ความเร็วอนุภาคสูงสุด |v_y,max| = ωA = ${vyMaxStr} cm/s (เกิดที่ y = 0)`,
      ],
      formulas: [
        {
          label: 'สมการคลื่นและฟังก์ชันการกระจัด y(x, t)',
          tex: `\\frac{\\partial^2 y}{\\partial t^2} = v^2 \\frac{\\partial^2 y}{\\partial x^2}, \\quad y(x,t) = ${aStr}\\sin(${kStr}x - ${wStr}t)\\text{ cm}`,
          fallback: `∂²y/∂t² = v² ∂²y/∂x²,  y(x,t) = ${aStr} sin(${kStr}x − ${wStr}t) cm`,
          displayMode: true,
        },
        {
          label: 'ความเร็วอนุภาคตามขวาง (Transverse Velocity)',
          tex: `v_y = \\frac{\\partial y}{\\partial t} = -\\omega A\\cos(kx - \\omega t), \\quad |v_{y,\\max}| = \\omega A = ${vyMaxStr}\\text{ cm/s}`,
          fallback: `v_y = ∂y/∂t = −ωA cos(kx − ωt),  |v_y,max| = ωA = ${vyMaxStr} cm/s`,
          displayMode: true,
        },
      ],
    };
  }

  // Pendulum explanations
  const lStr = formatNumber(result.L, 2);
  const gStr = formatNumber(result.g, 2);
  const theta0Str = formatNumber(result.theta0Deg, 0);
  const bStr = formatNumber(result.damping, 2);
  const tStr = formatNumber(result.periodSmall, 2);
  const fStr = formatNumber(result.frequency, 2);
  const w0Str = formatNumber(result.omega0, 2);
  const nlFactorStr = formatNumber(result.nonlinearPeriodFactor, 4);
  const tNlStr = formatNumber(result.nonlinearPeriod, 3);
  const zetaStr = formatNumber(result.zeta, 3);

  if (tier === 'elementary') {
    return {
      title: 'เชือกยิ่งยาวยิ่งแกว่งช้า มวลหนัก-เบาไม่ทำให้คาบเปลี่ยน',
      summary: `ลูกตุ้มยาว ${lStr} m บน${gravityTag(result.g)} ใช้เวลาแกว่งครบรอบ ${tStr} วินาที และดูกราฟสีน้ำเงินด้านล่างที่บันทึกการแกว่งแบบสดๆ`,
      analogy: 'เหมือนชิงช้าในสนามเด็กเล่น: ชิงช้าสายยาวแกว่งเนิบช้ากว่าชิงช้าสายสั้น และไม่ว่าคนตัวเล็กหรือตัวใหญ่นั่ง (ที่ความยาวสายเท่ากัน) ก็แกว่งจังหวะเดียวกัน!',
      bullets: [
        `เพิ่มความยาวเชือก L → คาบ T นานขึ้น (แกว่งช้าลง)`,
        `ลดแรงโน้มถ่วง g (เช่น ไปดวงจันทร์) → แรงดึงกลับน้อยลง แกว่งช้าลง`,
        result.damping > 0
          ? `มีความหน่วง (b = ${bStr}) ทำให้ยอดกราฟ θ(t) ค่อยๆ เตี้ยลงจนหยุด`
          : 'ความหน่วง = 0 ทำให้แกว่งสูงเท่าเดิมตลอด (อนุรักษ์พลังงาน)',
      ],
      formulas: [
        {
          label: 'คาบการแกว่งของลูกตุ้มอย่างง่าย',
          tex: `T = 2\\pi\\sqrt{\\frac{L}{g}} = 2\\pi\\sqrt{\\frac{${lStr}}{${gStr}}} = ${tStr}\\text{ s}`,
          fallback: `T = 2π√(L/g) = 2π√(${lStr}/${gStr}) = ${tStr} s`,
          displayMode: false,
        },
      ],
      note: 'สังเกตว่าในสูตรไม่มีมวล m อยู่เลย เพราะแรงโน้มถ่วงดึงมวลมากด้วยแรงมากพอดีกับความเฉื่อยที่เพิ่มขึ้น',
    };
  }

  if (tier === 'highschool') {
    return {
      title: 'การเคลื่อนที่แบบฮาร์มอนิกอย่างง่าย (SHM) ของลูกตุ้มนาฬิกา',
      summary: 'สำหรับมุมแกว่งเล็กๆ แรงดึงกลับตามแนวสัมผัส mg sinθ ≈ mgθ แปรผันตรงกับการกระจัดเชิงมุม ทำให้ลูกตุ้มแกว่งเป็น SHM ที่มีคาบขึ้นกับ L และ g เท่านั้น',
      analogy: 'การแกว่งของลูกตุ้มสลับพลังงานศักย์โน้มถ่วง (สูงสุดที่จุดปลาย ±θ₀) กับพลังงานจลน์ (สูงสุดที่จุดต่ำสุด θ = 0°)',
      bullets: [
        `คาบมุมเล็ก T = 2π√(L/g) = ${tStr} s`,
        `ความถี่ f = 1/T = ${fStr} Hz และความถี่เชิงมุม ω₀ = √(g/L) = ${w0Str} rad/s`,
        `ลูกศรสีส้มที่ลูกตุ้มคือความเร็วตามแนวสัมผัส v = L·ω ซึ่งสูงสุดเมื่อผ่านแนวดิ่ง`,
      ],
      formulas: [
        {
          label: 'คาบและความถี่ของลูกตุ้ม (Simple Pendulum)',
          tex: `T = 2\\pi\\sqrt{\\frac{L}{g}} = 2\\pi\\sqrt{\\frac{${lStr}}{${gStr}}} = ${tStr}\\text{ s}, \\quad f = \\frac{1}{T} = ${fStr}\\text{ Hz}`,
          fallback: `T = 2π√(${lStr}/${gStr}) = ${tStr} s,  f = ${fStr} Hz`,
          displayMode: true,
        },
      ],
    };
  }

  // university tier (pendulum)
  return {
    title: 'สมการเชิงอนุพันธ์ไม่เชิงเส้น ความหน่วง และตัวแก้ RK4',
    summary: 'การจำลองนี้อินทิเกรตสมการไม่เชิงเส้นเต็มรูป θ̈ + bθ̇ + (g/L)sinθ = 0 ด้วยวิธี Runge-Kutta อันดับ 4 (RK4) พร้อมแบ่งขั้นเวลาย่อย (≤ 0.01 s) เพื่อรักษาพลังงานกลเมื่อ b = 0',
    analogy: 'เมื่อมุมเริ่มต้น θ₀ โตขึ้น sinθ < θ ทำให้แรงดึงกลับอ่อนกว่าแบบจำลองเชิงเส้นเล็กน้อย คาบจริง T_nl จึงยาวกว่า T₀ ประมาณ (1 + θ₀²/16)',
    bullets: [
      `มุมปล่อย θ₀ = ${theta0Str}° → ตัวประกอบแก้ไม่เชิงเส้น T_nl / T₀ ≈ 1 + θ₀²/16 = ${nlFactorStr} (T_nl ≈ ${tNlStr} s)`,
      `ความหน่วงหนืด b = ${bStr} s⁻¹ → อัตราส่วนความหน่วง ζ = b / (2ω₀) = ${zetaStr}`,
      `ขอบเขตแอมพลิจูดเชิงเส้นลดแบบเอ็กซ์โพเนนเชียล: θ_env(t) ≈ θ₀ e^{−ζω₀t}`,
    ],
    formulas: [
      {
        label: 'สมการการเคลื่อนที่ไม่เชิงเส้นแบบหน่วง',
        tex: `\\ddot{\\theta} + ${bStr}\\dot{\\theta} + \\frac{${gStr}}{${lStr}}\\sin\\theta = 0, \\quad \\omega_0 = \\sqrt{\\frac{g}{L}} = ${w0Str}\\text{ rad/s}`,
        fallback: `θ'' + ${bStr}θ' + (${gStr}/${lStr})sinθ = 0,  ω₀ = ${w0Str} rad/s`,
        displayMode: true,
      },
      {
        label: 'การแก้คาบไม่เชิงเส้นและขอบเขตความหน่วง',
        tex: `T_{\\text{nl}} \\approx T_0\\left(1 + \\frac{\\theta_0^2}{16}\\right) = ${tStr} \\times ${nlFactorStr} = ${tNlStr}\\text{ s}, \\quad e^{-\\zeta\\omega_0 t}\\;(\\zeta=${zetaStr})`,
        fallback: `T_nl ≈ T₀(1 + θ₀²/16) = ${tNlStr} s,  envelope exp(−ζω₀t), ζ = ${zetaStr}`,
        displayMode: true,
      },
    ],
  };
}
