import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, T, loadPaint, meshAngle } from '../../three/kit.js';

export const hint = 'เฟืองใหญ่ติดกับแขนจึงหมุนไปพร้อมกัน ยางรัดดึงแขนขึ้นช่วยมอเตอร์ ลองปรับมุมยกแล้วดูว่าสีของมอเตอร์เปลี่ยนตอนไหน';

const CM = 1 / 3;
const GEAR = 0.127 * CM;
const Y = 4.3;
const POST = [-0.9, Y + 2.1];

export function build(kit) {
  const motorPaint = new T.MeshStandardMaterial({ roughness: 0.5 });
  kit.box([4.6, 0.3, 3], PAINT.enamel, [-0.3, 0.15, 0]);
  for (const z of [-0.55, 0.55]) {
    kit.box([0.42, Y + 0.1, 0.16], PAINT.steel, [0, Y / 2 + 0.15, z]);
    kit.box([0.3, POST[1], 0.16], PAINT.steel, [POST[0], POST[1] / 2 + 0.15, z]);
  }
  kit.cyl(0.08, 2.4, PAINT.dark, [POST[0], POST[1], 0], undefined, 'z');
  kit.cyl(0.09, 2.2, PAINT.dark, [0, Y, 0], undefined, 'z');
  const arm = kit.group(kit.root, [0, Y, 0]);

  return ({ r, tier }) => {
    const len = r.armLengthM * 100 * CM;
    const angle = (r.armAngleDeg * Math.PI) / 180;
    const [ra, rb] = [(r.driverTeeth * GEAR) / 2, (r.drivenTeeth * GEAR) / 2];
    const motorY = Y - ra - rb;

    kit.part('beam', r.armPitch, (g) => {
      kit.box([len + 0.3, 0.34, 0.4], PAINT.yellow, [len / 2, 0, 0], g);
      // One hole per pitch, as on a real VEX IQ beam.
      for (let i = 1; i < r.armPitch; i += 1) kit.cyl(0.085, 0.42, PAINT.dark, [(len * i) / r.armPitch, 0, 0], g, 'z');
      kit.cyl(0.08, 2, PAINT.dark, [1.5, 0.28, 0], g, 'z');
    }, arm);
    const size = 0.155 * Math.cbrt(r.payloadGrams);
    kit.part('payload', [r.payloadGrams, r.armPitch].join(), (g) => {
      kit.box([size, size, size], PAINT.input, [len + 0.15 + size / 2, 0, 0], g);
      for (const z of [-1, 1]) kit.box([size * 0.9, 0.22, 0.08], PAINT.dark, [len + 0.1 + size * 0.4, 0, z * (size / 2 + 0.04)], g);
    }, arm);
    const gears = kit.part('gears', [r.driverTeeth, r.drivenTeeth, r.armMotors].join(), (g) => {
      const motor = (z) => kit.box([0.8, 0.8, 0.75], motorPaint, [0, motorY, z], g);
      motor(0);
      if (r.armMotors === 2) motor(-1.1);
      kit.cyl(0.08, 1.8, PAINT.dark, [0, motorY, 0.3], g, 'z');
      return {
        big: kit.gear(r.drivenTeeth, GEAR, 0.24, PAINT.output, g, [0, Y, 0.85]),
        small: kit.gear(r.driverTeeth, GEAR, 0.24, PAINT.input, g, [0, motorY, 0.85]),
      };
    });
    motorPaint.color.set(loadPaint(r.motorLoadFraction));
    arm.rotation.z = angle;
    gears.big.rotation.z = angle;
    gears.small.rotation.z = meshAngle(angle, r.drivenTeeth, r.driverTeeth, -Math.PI / 2);

    const hook = kit.world([1.5, 0.28, 0], arm);
    for (let i = 0; i < r.rubberBands; i += 1) {
      const z = (i % 2 ? -1 : 1) * (0.72 + Math.floor(i / 2) * 0.13);
      kit.rod(`band${i}`, [POST[0], POST[1], z], [hook.x, hook.y, z], PAINT.danger, 0.04);
    }

    const tip = kit.world([len + 0.15 + size / 2, 0, 0], arm);
    const bottom = tip.y - size / 2;
    kit.arrow('W', [tip.x, bottom, 0], [tip.x, bottom - 0.5 - r.payloadGrams / 700, 0], PAINT.input, 0.07);
    kit.label('W', `ของหนัก ${f(r.payloadGrams, 0)} g`, [tip.x, tip.y + size / 2 + 0.45, 0], 'input');
    kit.label('load', r.isOverBanded
      ? 'ยางมากเกินไป แขนเด้งขึ้น'
      : `มอเตอร์ออกแรง ${f(r.motorLoadFraction * 100, 0)}% ของที่ทำได้`, [-0.4, motorY - 0.75, 1.1], r.isOverBanded || !r.canHold ? 'danger' : r.motorLoadFraction >= 0.45 ? 'output' : 'success');
    if (r.rubberBands) kit.label('band', `ยางช่วยดึง ${r.rubberBands} เส้น${tier === 'elementary' ? '' : ` (${f(r.rubberAssistNm, 2)} N·m)`}`, [POST[0], POST[1] + 0.4, 0]);
    if (tier !== 'elementary') {
      const reach = tip.x;
      if (reach > 0.8) {
        // Horizontal lever arm of the payload: it shrinks as the arm rises.
        kit.rod('reach', [0, Y, 1.15], [reach, Y, 1.15], PAINT.cyan, 0.04);
        kit.rod('drop', [reach, Y, 1.15], [reach, tip.y, 1.15], PAINT.cyan, 0.02);
      }
      kit.label('reach', `แรงบิดจากน้ำหนัก ${f(r.gravityTorqueNm, 2)} N·m`, [Math.max(1.4, reach / 2), Y - 0.5, 1.2], 'output');
    }
    const right = Math.max(4.4, len * Math.cos(angle) + 1.4);
    const h = Math.max(7.3, Y + len * Math.sin(angle) + 1.4);
    return { center: [(right - 2.4) / 2, h / 2, 0], size: [right + 2.4, h, 2.6] };
  };
}
