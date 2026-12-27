import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, T } from '../../three/kit.js';
import { deflectionAt, momentAt } from './physics.js';

export const hint = 'สีบนคานคือความเค้น ฟ้าคือถูกบีบ ส้มแดงคือถูกดึง ลองหมุนดู ผิวบนกับผิวล่างสีเข้มสุด แต่แกนกลางระหว่างสองผิวแทบไม่มีสี';

const X = 1.6; // scene units per metre along the beam
const SECTION = 4; // cross-section drawn larger than the span so its shape is readable
const PIER = 2.2;
const SEG = 28;
const SQUEEZE = new T.Color('#1f57d6');
const PULL = new T.Color('#d8310f');

export function build(kit) {
  const paint = kit.mat('#ffffff', { vertexColors: true, roughness: 0.7 });
  const halves = [0, 1].map(() => {
    const geo = new T.BoxGeometry(1, 1, 1, SEG, 8, 1);
    geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
    const m = kit.mesh(geo, paint);
    m.frustumCulled = false;
    return { geo, base: geo.attributes.position.array.slice() };
  });
  const base = new T.Color();
  const c = new T.Color();
  let shapedFor = null;

  function shape(r, sag) {
    base.set(r.mat.color);
    const height = (r.h / 100) * SECTION;
    halves.forEach(({ geo, base: unit }, side) => {
      const pos = geo.attributes.position;
      const col = geo.attributes.color;
      const [from, to] = side ? [r.a, r.L] : [0, r.a];
      const gap = r.broken ? (side ? 0.05 : -0.05) : 0;
      for (let i = 0; i < pos.count; i += 1) {
        const x = from + (unit[i * 3] + 0.5) * (to - from);
        const v = unit[i * 3 + 1];
        pos.setXYZ(i, (x - r.L / 2) * X + gap, PIER + height * (v + 0.5) - sag(x), unit[i * 3 + 2] * 0.1 * SECTION);
        const used = Math.min(1, ((momentAt(r, x) / r.Mmax) * Math.abs(v) * 2) / Math.max(0.05, r.safety));
        c.copy(base).lerp(v > 0 ? SQUEEZE : PULL, used ** 0.6 * 0.95);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
      geo.computeVertexNormals();
    });
  }

  return ({ r, tier }) => {
    const span = r.L * X;
    const magnify = Math.min(20, 0.75 / Math.max(1e-9, r.deflMax * X));
    const sag = r.broken
      ? (x) => 1.2 * (x <= r.a ? x / r.a : (r.L - x) / r.b)
      : (x) => deflectionAt(r, x) * X * magnify;
    if (shapedFor !== r) shape(r, sag);
    shapedFor = r;

    kit.part('piers', r.L, (g) => {
      for (const s of [-1, 1]) {
        kit.box([0.7, PIER - 0.12, 1.3], PAINT.stone, [s * (span / 2 + 0.1), (PIER - 0.12) / 2, 0], g);
        kit.cyl(0.06, 0.9, PAINT.dark, [(s * span) / 2, PIER - 0.06, 0], g, 'z');
        kit.box([1.6, 0.5, 5], '#8fb39e', [s * (span / 2 + 0.9), 0.25, 0], g);
      }
      kit.box([span + 0.4, 0.06, 5], '#9fc9dc', [0, 0.05, 0], g);
    });

    const height = (r.h / 100) * SECTION;
    const lx = (r.a - r.L / 2) * X;
    const topY = PIER + height - sag(r.a);
    const size = 0.05 * Math.cbrt(r.P);
    const crate = kit.part('crate', r.P, (g) => {
      kit.box([size, size, size], PAINT.input, [0, size / 2, 0], g);
    });
    crate.position.set(lx, topY, 0);
    kit.label('P', `น้ำหนัก ${f(r.P, 0)} N`, [lx, topY + size + 0.35, 0], 'input');

    const up = (s, force) => {
      const x = (s * span) / 2;
      kit.arrow(`R${s}`, [x, 0.7, 0.85], [x, PIER - 0.15, 0.85], PAINT.output, 0.07);
      kit.label(`R${s}`, `เสารับ ${f(force, 0)} N`, [x, 0.45, 0.9], 'output');
    };
    up(-1, r.RA);
    up(1, r.RB);
    if (r.broken) kit.label('state', 'คานหัก', [lx, topY - height - 0.35, 0.3], 'danger');
    else {
      kit.label('state', `แอ่น ${f(r.deflMax * 1000, 2)} mm (ภาพขยาย ${f(magnify, magnify < 10 ? 1 : 0)} เท่า)`, [0, PIER - sag(r.L / 2) - 0.4, 0.2]);
      if (tier !== 'elementary') kit.label('stress', `ความเค้นสูงสุด ${f(r.stress / 1e6, 1)} MPa`, [lx + 0.2, topY + size + 0.85, 0], 'ink');
    }

    const w = Math.max(5.4, span + 1.6);
    const h = PIER + height + size + 0.9;
    return { center: [0, h / 2, 0], size: [w, h, 2] };
  };
}
