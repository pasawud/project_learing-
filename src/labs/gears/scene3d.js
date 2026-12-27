import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, meshAngle } from '../../three/kit.js';

export const hint = 'จุดสีเหลืองช่วยนับรอบ ลองดูจากด้านบน ฟันเฟืองขบกันอยู่ในระนาบเดียว ส่วนเพลาแต่ละอันขนานกัน';

const MODULE = 0.1;
const WIDTH = 0.5;
const radius = (teeth) => (teeth * MODULE) / 2;

export function build(kit) {
  return ({ r, anim, tier }) => {
    const idler = r.mode === '3-gear-idler';
    const [r1, rI, r2] = [radius(r.N1), radius(r.NIdler), radius(r.N2)];
    const xI = r1 + rI;
    const x2 = idler ? xI + rI + r2 : r1 + r2;
    const y = Math.max(r1, r2, idler ? rI : 0) + 0.75;

    const g = kit.part('train', [r.mode, r.N1, r.NIdler, r.N2].join(), (group) => {
      const right = x2 + r2;
      kit.box([right + r1 + 0.8, 0.3, 2.2], PAINT.enamel, [(right - r1) / 2, 0.15, -0.3], group);
      const axle = (x) => {
        kit.box([0.42, y + 0.25, 0.3], PAINT.stone, [x, (y + 0.25) / 2, -0.95], group);
        kit.cyl(0.11, 1.5, PAINT.steel, [x, y, -0.45], group, 'z');
      };
      axle(0);
      axle(x2);
      const a = kit.gear(r.N1, MODULE, WIDTH, PAINT.input, group, [0, y, 0]);
      // Hand crank, so it is clear which gear is being driven.
      const arm = Math.max(0.55, r1 * 0.8);
      kit.cyl(0.1, 0.5, PAINT.steel, [0, 0, 0.45], a, 'z');
      kit.box([arm + 0.2, 0.18, 0.1], PAINT.dark, [arm / 2, 0, 0.68], a);
      kit.cyl(0.11, 0.6, PAINT.yellow, [arm, 0, 1], a, 'z');
      const b = kit.gear(r.N2, MODULE, WIDTH, PAINT.output, group, [x2, y, 0]);
      let mid = null;
      if (idler) {
        axle(xI);
        mid = kit.gear(r.NIdler, MODULE, WIDTH, PAINT.steel, group, [xI, y, 0]);
      }
      return { a, b, mid };
    });

    g.a.rotation.z = anim.phi1;
    if (g.mid) {
      g.mid.rotation.z = meshAngle(anim.phi1, r.N1, r.NIdler);
      g.b.rotation.z = meshAngle(g.mid.rotation.z, r.NIdler, r.N2);
    } else {
      g.b.rotation.z = meshAngle(anim.phi1, r.N1, r.N2);
    }

    const top = y + Math.max(r1, r2, idler ? rI : 0);
    const spin = (id, x, rad, omega, color) => omega && kit.curl(id, [x, y, 0.45], rad + 0.28, Math.sign(omega), color);
    spin('a', 0, r1, r.omega1, PAINT.input);
    spin('b', x2, r2, r.omega2, PAINT.output);
    if (idler) spin('m', xI, rI, r.omegaIdler, PAINT.dark);
    const torque = (t) => (tier === 'elementary' ? '' : `, ${f(t, 1)} N·m`);
    kit.label('a', `เฟืองขับ ${r.N1} ฟัน: ${f(Math.abs(r.omega1), 0)} รอบ/นาที${torque(r.torque1)}`, [-r1 * 0.5, y - r1 - 0.3, 0.9], 'input');
    kit.label('b', `เฟืองตาม ${r.N2} ฟัน: ${f(Math.abs(r.omega2), 1)} รอบ/นาที${torque(r.torque2)}`, [x2, y + r2 + 0.6, 0], 'output');
    if (idler) kit.label('m', `เฟืองกลาง ${r.NIdler} ฟัน`, [xI, y - rI - 0.2, 0.4]);

    const w = Math.max(5, x2 + r1 + r2 + 0.8);
    return { center: [(x2 + r2 - r1) / 2, (top + 0.7) / 2, 0], size: [w, top + 0.7, 2.6] };
  };
}
