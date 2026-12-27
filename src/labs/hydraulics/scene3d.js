import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, T } from '../../three/kit.js';

export const hint = 'ส่วนสีเข้มคือของเหลวที่ถูกดันย้ายฝั่ง ปริมาตรเท่ากับที่กดลงไปฝั่งซ้าย ยิ่งท่อขวากว้าง ระดับก็ยิ่งขึ้นน้อย ลองดูจากด้านบนเพื่อเทียบพื้นที่หน้าตัด';

const S = 0.15; // scene units per cm
const BASE = 0.35;
const REST = 2.3;

export function build(kit) {
  const column = (color, opacity) => kit.mat(color, { opacity, depthWrite: false });
  return ({ r, anim, tier }) => {
    const [r1, r2] = [(r.d1 * S) / 2, (r.d2 * S) / 2];
    const x1 = -1.3 - r1;
    const x2 = 0.5 + r2;
    const top2 = Math.max(3.4, REST + r.dx2 * S + 0.6);
    const g = kit.part('press', [r.d1, r.d2, r.dx1, r.fluid].join(), (group) => {
      const fluid = r.fluidInfo;
      kit.box([x2 + r2 - x1 + r1 + 1, 0.2, r2 * 2 + 0.8], PAINT.enamel, [(x2 + r2 + x1 - r1) / 2, 0.1, 0], group);
      const vessel = (x, rad, top) => {
        kit.cyl(rad + 0.06, top - BASE + 0.1, kit.mat('#9fb8c4', { opacity: 0.2, depthWrite: false }), [x, (top + BASE) / 2, 0], group);
        const rim = kit.mesh(new T.TorusGeometry(rad + 0.05, 0.045, 10, 48), PAINT.steel, group, [x, top, 0]);
        rim.rotation.x = Math.PI / 2;
        kit.cyl(rad + 0.1, 0.12, PAINT.steel, [x, BASE - 0.06, 0], group);
      };
      vessel(x1, r1, 3.4);
      vessel(x2, r2, top2);
      kit.cyl(0.13, x2 - r2 - (x1 + r1) + 0.1, fluid.deepColor, [(x1 + r1 + x2 - r2) / 2, BASE + 0.2, 0], group, 'x');
      const unit = (x, rad, material) => kit.cyl(rad, 1, material, [x, 0, 0], group);
      const parts = {
        f1: unit(x1, r1, column(fluid.color, 0.55)),
        f2: unit(x2, r2, column(fluid.color, 0.55)),
        moved1: unit(x1, r1 * 1.01, column('#ffffff', 0.35)),
        moved2: unit(x2, r2 * 0.995, kit.mat(fluid.deepColor)),
        p1: kit.group(group, [x1, 0, 0]),
        p2: kit.group(group, [x2, 0, 0]),
      };
      kit.cyl(r1 * 0.97, 0.18, PAINT.input, [0, 0.09, 0], parts.p1);
      kit.cyl(Math.max(0.05, r1 * 0.3), 1.9, PAINT.steel, [0, 1.1, 0], parts.p1);
      kit.cyl(Math.max(0.28, r1), 0.12, PAINT.input, [0, 2.1, 0], parts.p1);
      kit.cyl(r2 * 0.985, 0.18, PAINT.output, [0, 0.09, 0], parts.p2);
      kit.cyl(r2 * 0.4, top2 - REST + 0.3, PAINT.steel, [0, (top2 - REST + 0.3) / 2 + 0.15, 0], parts.p2);
      kit.box([Math.max(1.3, r2 * 1.7), 0.14, Math.max(1.3, r2 * 1.7)], PAINT.output, [0, top2 - REST + 0.5, 0], parts.p2);
      return parts;
    });
    const load = kit.part('load', [f(r.F2, 0), r.d1, r.d2, r.dx1, r.fluid].join(), (group) => {
      const size = Math.min(2, Math.max(0.35, 0.055 * Math.cbrt(r.F2)));
      kit.box([size, size, size], PAINT.wood, [0, size / 2, 0], group);
      kit.box([size * 1.02, size * 0.12, size * 1.02], PAINT.dark, [0, size / 2, 0], group);
      return { group, size };
    });

    const level1 = REST - r.dx1 * S * anim.strokeFactor;
    const level2 = REST + r.dx2 * S * anim.strokeFactor;
    const fill = (mesh, from, to) => {
      mesh.visible = to - from > 0.004;
      mesh.scale.y = Math.max(0.001, to - from);
      mesh.position.y = (from + to) / 2;
    };
    fill(g.f1, BASE, level1);
    fill(g.f2, BASE, REST);
    fill(g.moved1, level1 + 0.18, REST);
    fill(g.moved2, REST, level2);
    g.p1.position.y = level1;
    g.p2.position.y = level2;
    const deck = level2 + top2 - REST + 0.57;
    load.group.position.set(x2, deck, 0);

    const hand = level1 + 2.16;
    kit.arrow('F1', [x1, hand + 1, 0], [x1, hand, 0], PAINT.input, 0.09);
    kit.label('F1', `กด ${f(r.F1, 0)} N`, [x1, hand + 1.2, 0], 'input');
    kit.label('F2', `ยกได้ ${f(r.F2, 0)} N${tier === 'elementary' ? ` (ราว ${f(r.F2 / 9.81, 0)} kg)` : ''}`, [x2, deck + load.size + 0.35, 0], 'output');
    kit.label('dx1', `ลง ${f(r.dx1, 1)} cm`, [x1 - r1 - 0.2, REST - 0.5, 0]);
    kit.label('dx2', `ขึ้น ${f(r.dx2, 2)} cm`, [x2 + r2 + 0.2, REST + 0.3, 0]);
    if (tier !== 'elementary') kit.label('P', `ความดันเท่ากัน ${f(r.pressureKPa, 1)} kPa`, [(x1 + x2 - r2) / 2 + 0.3, BASE + 0.5, r1 + 0.3], 'success');

    const height = Math.max(5.9, top2 + r.dx2 * S + 0.6 + load.size + 0.7);
    const [lo, hi] = [x1 - r1 - 0.7, x2 + r2 + 0.7];
    return { center: [(lo + hi) / 2, height / 2, 0], size: [hi - lo, height, r2 * 2 + 0.6] };
  };
}
