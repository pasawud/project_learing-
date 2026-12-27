import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, T, loadPaint, meshAngle } from '../../three/kit.js';
import { addWheel } from '../vex-iq-robot3d.js';

export const hint = 'เฟืองตัวล่างอยู่เพลาเดียวกับล้อ มอเตอร์หมุนเฟืองตัวบนให้ไปขับมัน ลองดูด้านหน้าเพื่อเทียบว่าล้อหมุนเร็วหรือช้ากว่ามอเตอร์';

const CM = 0.5; // scene units per cm
const GEAR = 0.127 * CM * 0.82; // real VEX IQ module, trimmed so a 60T gear clears the floor
const HALF = 3.6; // half the wheelbase
const LANE = 9;

export function build(kit) {
  const slope = kit.group();
  const motorPaint = new T.MeshStandardMaterial({ roughness: 0.5 });

  return ({ state, r, anim, tier }) => {
    const wr = (r.wheel.diameterMm / 20) * CM;
    const [ra, rb] = [(r.driverTeeth * GEAR) / 2, (r.drivenTeeth * GEAR) / 2];
    const driveY = wr + ra + rb;
    const angle = (state.rampDeg * Math.PI) / 180;

    const bot = kit.part('bot', [r.wheelType, r.driverTeeth, r.drivenTeeth, r.driveMotors, state.robotMassKg].join(), (g) => {
      kit.box([HALF * 2 + 1, 0.35, 2.6], PAINT.steel, [0, wr, 0], g);
      const cargo = 1.35 * Math.cbrt(state.robotMassKg);
      kit.box([cargo * 1.5, cargo, cargo], PAINT.wood, [0, wr + 0.18 + cargo / 2, 0], g);
      const [wheels, drivers] = [[], []];
      for (const side of [1, -1]) {
        for (const x of [-HALF, HALF]) {
          wheels.push(addWheel(kit, wr, 0.6, g, [x, wr, side * 1.75]));
          kit.cyl(0.1, 1.4, PAINT.dark, [x, wr, side * 1.9], g, 'z');
          if (x > 0 && r.driveMotors === 2) continue;
          wheels.push(kit.gear(r.drivenTeeth, GEAR, 0.24, PAINT.output, g, [x, wr, side * 2.4]));
          drivers.push(kit.gear(r.driverTeeth, GEAR, 0.24, PAINT.input, g, [x, driveY, side * 2.4]));
          kit.cyl(0.1, 1.5, PAINT.dark, [x, driveY, side * 1.8], g, 'z');
          kit.box([0.5, driveY - wr + 0.5, 0.18], PAINT.steel, [x, (driveY + wr) / 2 + 0.1, side * 1.3], g);
          kit.box([0.95, 0.8, 0.9], motorPaint, [x, driveY, side * 0.72], g);
        }
      }
      return { wheels, drivers, top: Math.max(driveY + Math.max(ra, 0.5), wr + 0.18 + cargo) };
    }, slope);
    motorPaint.color.set(loadPaint(r.loadFraction));

    // Rolling to the right, so wheels turn clockwise seen from the front.
    const spin = -anim.wheelAngle;
    for (const w of bot.wheels) w.rotation.z = spin;
    for (const d of bot.drivers) d.rotation.z = meshAngle(spin, r.drivenTeeth, r.driverTeeth, Math.PI / 2);

    const lift = LANE * Math.sin(angle) + 0.1;
    slope.rotation.z = angle;
    slope.position.y = lift;
    kit.part('ramp', state.rampDeg, (g) => {
      kit.box([LANE * 2, 0.1, 6.4], '#93a9a0', [0, -0.05, 0], g);
      if (state.rampDeg > 0) kit.box([0.4, LANE * 2 * Math.sin(angle), 5.6], PAINT.enamel, [LANE - 0.5, -LANE * Math.sin(angle) - 0.08, 0], g).rotation.z = -angle;
    }, slope);
    const stripes = kit.part('stripes', 1, (g) => Array.from({ length: 9 }, () => kit.box([0.16, 0.02, 6.2], PAINT.white, [0, 0.005, 0], g)), slope);
    const pace = 2;
    const shift = (anim.wheelAngle * wr) % pace;
    stripes.forEach((s, i) => { s.position.x = (i - 4) * pace - shift + pace / 2; });

    const mid = kit.world([0, bot.top + 0.5, 0], slope);
    kit.label('load', `มอเตอร์ออกแรง ${f(r.loadFraction * 100, 0)}% ของที่ทำได้`, mid, r.loadZone === 'overload' ? 'danger' : r.loadZone === 'heavy' ? 'output' : 'success');
    kit.label('gearA', `มอเตอร์ ${r.driverTeeth}T หมุน 120 รอบ/นาที`, [-HALF, driveY + ra + 0.3, 2.5], 'input', slope);
    kit.label('gearB', `ล้อ ${r.drivenTeeth}T หมุน ${f(r.wheelRpm, 0)} รอบ/นาที`, [-HALF, 0.15, 2.8], 'output', slope);
    kit.arrow('go', [HALF + 1.6, 1, 0], [HALF + 2.2 + Math.min(1.6, r.linearSpeedMs * 1.2), 1, 0], PAINT.success, 0.1, slope);
    kit.label('go', `${f(r.linearSpeedMs, 2)} m/s`, [HALF + 2.6, 1.6, 0], 'success', slope);
    if (tier !== 'elementary') {
      const c = kit.world([0, wr + 0.7, 3], slope);
      kit.arrow('mg', c, [c.x, c.y - 1.9, c.z], PAINT.dark, 0.08);
      kit.label('mg', `mg = ${f(state.robotMassKg * 9.81, 1)} N`, [c.x, c.y - 2.1, c.z]);
      kit.label('need', `แรงต้านรวม ${f(r.requiredForceN, 1)} N`, [HALF, 0.15, 2.8], 'ink', slope);
    }
    const h = mid.y + 0.6;
    return { center: [0.3, h / 2, 0], size: [13, h, 4.5] };
  };
}
