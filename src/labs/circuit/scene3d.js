import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, T } from '../../three/kit.js';

export const hint = 'ลูกกลมสีฟ้าคือประจุที่ไหลวนครบรอบ ไม่ได้หายไปในหลอดไฟ ลองดูจากด้านบนจะเห็นเส้นทางเหมือนในแผนผัง';

const WIRE_Y = 0.34;
const GAP = 0.5;
const [LEFT, BACK, FRONT] = [-3.4, -2, 2];

function along(points, charge) {
  const out = [];
  let skip = (((charge * 3) % GAP) + GAP) % GAP;
  for (let i = 1; i < points.length; i += 1) {
    const [[x0, z0], [x1, z1]] = [points[i - 1], points[i]];
    const len = Math.hypot(x1 - x0, z1 - z0);
    let d = skip;
    for (; d < len; d += GAP) out.push([x0 + ((x1 - x0) * d) / len, WIRE_Y + 0.05, z0 + ((z1 - z0) * d) / len]);
    skip = d - len;
  }
  return out;
}

export function build(kit) {
  kit.box([9, 0.24, 5.6], '#31483f', [0.1, 0.12, 0]);

  const battery = kit.group(kit.root, [LEFT, 0.72, 0]);
  kit.cyl(0.42, 1.5, PAINT.dark, [0, 0, 0.15], battery, 'z');
  kit.cyl(0.425, 0.5, PAINT.yellow, [0, 0, -0.65], battery, 'z');
  kit.cyl(0.14, 0.14, PAINT.steel, [0, 0, -0.96], battery, 'z');

  const lamps = [0, 1].map(() => {
    const g = kit.group();
    kit.cyl(0.32, 0.3, PAINT.steel, [0, 0.42, 0], g);
    const glass = new T.MeshStandardMaterial({ color: '#fff7dc', emissive: '#ffb400', roughness: 0.25 });
    const bulb = kit.mesh(new T.SphereGeometry(0.46, 30, 20), glass, g, [0, 0.98, 0]);
    bulb.castShadow = false;
    const halo = kit.mesh(new T.SphereGeometry(1, 24, 16), new T.MeshStandardMaterial({
      color: '#000000', emissive: '#ffc52e', transparent: true, opacity: 0.2, depthWrite: false,
    }), g, [0, 0.98, 0]);
    const light = new T.PointLight('#ffc85a', 0, 9, 1.6);
    light.position.y = 1.2;
    g.add(light);
    return { g, glass, halo, light };
  });

  return ({ r, anim, tier }) => {
    const series = r.mode === 'series';
    const inner = 0.3;
    const right = series ? 3.6 : 3.2;
    const loop = [[LEFT, -0.95], [LEFT, BACK], [right, BACK], [right, FRONT], [LEFT, FRONT], [LEFT, 0.9]];
    const branch = [[inner, BACK], [inner, FRONT]];
    kit.part('wires', r.mode, (g) => {
      const lay = (points) => {
        for (let i = 1; i < points.length; i += 1) {
          const [[x0, z0], [x1, z1]] = [points[i - 1], points[i]];
          const w = 0.09;
          kit.box([Math.abs(x1 - x0) + w, w, Math.abs(z1 - z0) + w], '#c98a4b', [(x0 + x1) / 2, WIRE_Y - 0.05, (z0 + z1) / 2], g);
        }
      };
      lay(loop);
      if (!series) lay(branch);
    });

    const spots = series ? [[-1.2, BACK], [1.8, BACK]] : [[inner, 0], [right, 0]];
    const values = [[r.R1, r.V1, r.I1, r.P1], [r.R2, r.V2, r.I2, r.P2]];
    lamps.forEach((lamp, i) => {
      const [R, V, I, P] = values[i];
      const glow = Math.min(1, Math.sqrt(P / 4));
      lamp.g.position.set(spots[i][0], 0, spots[i][1]);
      lamp.glass.emissiveIntensity = glow * 1.3;
      lamp.halo.scale.setScalar(0.5 + glow * 0.75);
      lamp.halo.material.opacity = 0.05 + glow * 0.2;
      lamp.light.intensity = glow * 22;
      const detail = tier === 'elementary' ? '' : `, ${f(V, 1)} V, ${f(I * 1000, 0)} mA`;
      kit.label(`lamp${i}`, `หลอด ${i + 1}: ${f(R, 0)} Ω${detail}, ${f(P, 2)} W`, [spots[i][0], 1.95, spots[i][1]], 'output');
    });

    const flow = series
      ? along(loop, anim.q1)
      : [
        // Shared wires carry both currents, so each stretch moves at its own speed.
        ...along([[LEFT, -0.95], [LEFT, BACK], [inner, BACK]], anim.q1 + anim.q2),
        ...along([[inner, FRONT], [LEFT, FRONT], [LEFT, 0.9]], anim.q1 + anim.q2),
        ...along(branch, anim.q1),
        ...along([[inner, BACK], [right, BACK], [right, FRONT], [inner, FRONT]], anim.q2),
      ];
    kit.dots('charge', flow, 0.105, '#4f8cff');
    kit.label('V', `แบตเตอรี่ ${f(r.V, 1)} V`, [LEFT, 1.45, 0]);
    kit.label('I', `กระแสรวม ${f(r.I * 1000, 0)} mA`, [-1.4, 0.4, FRONT + 0.35], 'input');
    return { center: [0.1, 0.85, 0], size: [8.8, 2.1, 5.2] };
  };
}
