import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, loadPaint } from '../../three/kit.js';
import { VEX_IQ_LOOP_DT } from '../vex-iq-specs.js';
import { addWheel } from '../vex-iq-robot3d.js';

export const hint = 'จุดบนพื้นเว้นช่วงเวลาเท่ากัน จุดห่างแปลว่าวิ่งเร็ว จุดชิดแปลว่ากำลังเบรก ลองดูจากด้านบนจะนับได้ง่าย';

const CM = 0.1;
const WHEEL = 0.36;

export function build(kit) {
  const bot = kit.group();
  // The nose sits at x = 0, which is the distance the simulation reports.
  kit.box([2.2, 0.3, 1.2], PAINT.steel, [-1.1, WHEEL + 0.15, 0], bot);
  kit.box([1.1, 0.55, 0.8], PAINT.enamel, [-1.25, WHEEL + 0.58, 0], bot);
  kit.box([0.6, 0.06, 0.5], PAINT.yellow, [-1.25, WHEEL + 0.88, 0], bot);
  kit.box([0.14, 0.3, 0.5], PAINT.cyan, [-0.07, WHEEL + 0.4, 0], bot);
  const wheels = [-1.8, -0.45].flatMap((x) => [0.78, -0.78].map((z) => addWheel(kit, WHEEL, 0.28, bot, [x, WHEEL, z])));

  return ({ r, anim, tier }) => {
    const now = Math.min(r.trace.length - 1, Math.max(0, Math.round((anim.playTime || 0) / VEX_IQ_LOOP_DT)));
    const sample = r.trace[now];
    const x = sample.x * CM;
    const target = r.targetCm * CM;
    const far = Math.max(target, r.maxXCm * CM) + 1.6;

    kit.part('field', [r.targetCm, f(r.maxXCm, 0)].join(), (g) => {
      kit.box([far + 3, 0.08, 4.2], PAINT.white, [(far - 3) / 2, 0, 0], g);
      for (let i = 0; i * 1 <= far; i += 1) kit.box([0.03, 0.02, i % 5 ? 0.35 : 0.8], PAINT.dark, [i, 0.045, 1.9], g);
      kit.box([0.4, 0.02, 3.8], '#9fdcc0', [target, 0.045, 0], g);
      kit.box([0.07, 0.03, 3.8], PAINT.success, [target, 0.05, 0], g);
      kit.cyl(0.05, 1.9, PAINT.success, [target, 0.95, -1.75], g);
      kit.box([0.75, 0.42, 0.04], PAINT.success, [target + 0.38, 1.68, -1.75], g);
    });
    bot.position.set(x, 0.04, 0);
    for (const w of wheels) w.rotation.z = -x / WHEEL;

    const trail = [];
    for (let i = 0; i <= now; i += 10) trail.push([r.trace[i].x * CM, 0.1, 1.35]);
    kit.dots('trail', trail, 0.075, PAINT.output);

    const push = sample.u / 100;
    if (Math.abs(push) > 0.03) {
      const color = loadPaint(Math.abs(push) * 0.6);
      kit.arrow('u', [x - 1.1, 1.75, 0], [x - 1.1 + push * 1.5, 1.75, 0], push > 0 ? color : PAINT.danger, 0.08);
    }
    kit.label('u', Math.abs(push) <= 0.03 ? 'มอเตอร์หยุด' : push > 0 ? `มอเตอร์ดันไปหน้า ${f(sample.u, 0)}%` : `มอเตอร์เบรกถอยหลัง ${f(-sample.u, 0)}%`, [x - 1.1, 2.35, 0], push < -0.03 ? 'danger' : 'ink');
    const error = sample.error;
    kit.label('err', Math.abs(error) < 0.5 ? 'ถึงเส้นพอดี' : error > 0 ? `เหลืออีก ${f(error, 1)} cm` : `เลยเส้นไป ${f(-error, 1)} cm`, [Math.max(0.4, (x + target) / 2), 0.3, 1.2], error < -2 ? 'danger' : 'input');
    kit.label('target', `เส้นเป้าหมาย ${f(r.targetCm, 0)} cm`, [target, 2.2, -1.75], 'success');
    if (tier !== 'elementary') kit.label('t', `t = ${f(sample.t, 1)} s`, [-2, 0.1, 2]);
    return { center: [(far - 2.6) / 2, 1.1, 0], size: [far + 2.6, 2.6, 3.8] };
  };
}
