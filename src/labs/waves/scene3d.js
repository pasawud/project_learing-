import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, T } from '../../three/kit.js';

export const hint = (state) => (state.mode === 'wave'
  ? 'จับตาลูกบอลสีส้ม มันขึ้นลงอยู่กับที่ ไม่ได้ไหลไปกับคลื่น สิ่งที่เดินทางไปคือพลังงาน'
  : 'ลูกศรสีน้ำเงินคือความเร็ว ยาวสุดตอนผ่านจุดต่ำสุด และหายไปตรงปลายทั้งสองข้าง ลองดูจากด้านบนจะเห็นว่าแกว่งอยู่ในแนวเดียว');

const PIVOT = 4.7;
const SEG = 420;
const LENGTH = 9.6; // 480 cm of water
const CM = 1 / 50;
const [REST, DEPTH] = [2.1, 2.6];

export function build(kit) {
  const stand = kit.group();
  kit.box([2.6, 0.2, 2.2], PAINT.enamel, [0, 0.1, -0.7], stand);
  kit.box([0.3, PIVOT + 0.2, 0.3], PAINT.enamel, [0, (PIVOT + 0.2) / 2, -1.2], stand);
  kit.box([0.24, 0.24, 1.5], PAINT.enamel, [0, PIVOT + 0.12, -0.55], stand);
  const swing = kit.group(stand, [0, PIVOT, 0]);
  const rope = kit.cyl(0.028, 1, PAINT.dark, [0, 0, 0], swing);
  const bob = kit.ball(0.27, PAINT.output, [0, 0, 0], swing);

  const tank = kit.group();
  const xs = Array.from({ length: SEG + 1 }, (_, i) => i / SEG);
  // Two ribbons: the water surface and the cut face at the front.
  const ribbon = (color) => {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
    const index = [];
    for (let i = 0; i < SEG; i += 1) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(index);
    const m = kit.mesh(geo, kit.mat(color, { roughness: 0.35, side: T.DoubleSide }), tank);
    m.frustumCulled = false;
    m.castShadow = false;
    return geo;
  };
  const surface = ribbon('#4aa7d6');
  const face = ribbon('#2c7fb0');
  kit.box([LENGTH + 0.3, 0.16, DEPTH + 0.3], PAINT.enamel, [0, 0.08, 0], tank);
  const float = kit.ball(0.2, PAINT.output, [0, 0, 0], tank);

  function pendulum(r, anim, tier) {
    swing.rotation.z = anim.theta;
    rope.scale.y = r.L;
    rope.position.y = -r.L / 2;
    bob.position.y = -r.L;
    const range = r.theta0Rad;
    kit.part('arc', [r.L, r.theta0Deg].join(), (g) => {
      const arc = kit.mesh(new T.TorusGeometry(r.L, 0.018, 8, 60, range * 2), PAINT.stone, g, [0, PIVOT, 0]);
      arc.rotation.z = -Math.PI / 2 - range;
    }, stand);
    const at = kit.world([0, -r.L, 0.1], swing);
    const v = anim.omega * r.L;
    const len = Math.sign(v) * Math.min(1.8, Math.abs(v) * 0.4);
    if (Math.abs(len) > 0.08) kit.arrow('v', at, [at.x + Math.cos(anim.theta) * len, at.y + Math.sin(anim.theta) * len, at.z], PAINT.input, 0.055);
    kit.label('T', `แกว่งครบรอบใช้ ${f(r.periodSmall, 2)} วินาที`, [0, PIVOT + 0.55, 0], 'output');
    kit.label('L', `เชือกยาว ${f(r.L, 1)} m`, [0.2, -r.L / 2, 0], 'ink', swing);
    if (tier !== 'elementary') kit.label('v', `v = ${f(Math.abs(v), 2)} m/s`, [at.x, at.y - 0.55, 0], 'input');
    const half = Math.max(2.4, r.L * Math.sin(range) + 0.5);
    return { center: [0, 2.7, -0.3], size: [half * 2, 5.4, 1.8] };
  }

  function wave(r, anim, tier) {
    const A = r.amplitude * CM;
    const t = anim.waveTime;
    const yAt = (x) => REST + A * Math.sin(r.waveNumber * x - r.angularFreq * t);
    xs.forEach((u, i) => {
      const x = (u - 0.5) * LENGTH;
      const y = yAt(u * 480);
      surface.attributes.position.setXYZ(i * 2, x, y, -DEPTH / 2);
      surface.attributes.position.setXYZ(i * 2 + 1, x, y, DEPTH / 2);
      face.attributes.position.setXYZ(i * 2, x, y, DEPTH / 2);
      face.attributes.position.setXYZ(i * 2 + 1, x, 0.16, DEPTH / 2);
    });
    for (const geo of [surface, face]) {
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    }
    const y = yAt(240);
    const front = DEPTH / 2 + 0.12;
    float.position.set(0, y, front);
    kit.rod('pole', [0, REST - A, front], [0, REST + A, front], PAINT.yellow, 0.03);
    kit.label('ball', tier === 'elementary' ? 'ลูกบอลขึ้นลงอยู่กับที่' : `A = ${f(r.amplitude, 0)} cm`, [0.3, REST + A + 0.4, front], 'output');
    kit.arrow('go', [LENGTH / 2 - 2, REST + A + 0.95, 0], [LENGTH / 2 - 0.4, REST + A + 0.95, 0], PAINT.input, 0.06);
    kit.label('go', `คลื่นวิ่งไป ${f(r.speed, 0)} cm/s`, [LENGTH / 2 - 1.4, REST + A + 1.3, 0], 'input');
    // Wavelength between the first two crests on screen.
    const phase = (Math.PI / 2 + r.angularFreq * t) / (2 * Math.PI);
    const first = (phase - Math.floor(phase)) * r.wavelength;
    if (first + r.wavelength <= 480 && r.wavelength > 25) {
      const [a, b] = [first, first + r.wavelength].map((x) => x * CM - LENGTH / 2);
      const top = REST + A + 0.12;
      kit.rod('lambda', [a, top, front], [b, top, front], PAINT.dark, 0.03);
      for (const [i, x] of [a, b].entries()) kit.rod(`tick${i}`, [x, top - 0.12, front], [x, top + 0.12, front], PAINT.dark, 0.03);
      kit.label('lambda', `ความยาวคลื่น ${f(r.wavelength, 0)} cm`, [(a + b) / 2, top + 0.3, front]);
    }
    return { center: [0, 2.6, 0], size: [LENGTH + 0.2, 5.2, DEPTH] };
  }

  return ({ state, r, anim, tier }) => {
    const isWave = state.mode === 'wave';
    stand.visible = !isWave;
    tank.visible = isWave;
    return isWave ? wave(r, anim, tier) : pendulum(r, anim, tier);
  };
}
