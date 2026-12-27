import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT } from '../../three/kit.js';

export const hint = (state) => (state.mode === 'balance'
  ? 'กล่องยิ่งสูงยิ่งหนัก คานเอียงไปฝั่งที่น้ำหนักคูณระยะมากกว่า ไม่ใช่ฝั่งที่หนักกว่าเสมอไป'
  : 'แรงกับประแจอยู่ในระนาบเดียวกัน แต่แรงบิดหมุนรอบแกนนอต ลองหมุนไปดูด้านข้างจะเห็นแกนนี้ชัด');

const SCALE = 1.5;

export function build(kit) {
  const wrench = kit.group();
  const seesaw = kit.group();

  // Bolt on an upright plate, with its axis pointing at the viewer.
  const Y = 2.6;
  kit.box([2.2, 2.2, 0.3], PAINT.enamel, [0, Y, -0.45], wrench);
  kit.box([0.5, Y, 0.3], PAINT.enamel, [0, Y / 2, -0.45], wrench);
  kit.box([2.6, 0.2, 1.6], PAINT.enamel, [0, 0.1, -0.45], wrench);
  kit.cyl(0.2, 1, PAINT.steel, [0, Y, 0.1], wrench, 'z');
  const bolt = kit.cyl(0.36, 0.42, PAINT.yellow, [0, Y, 0.05], wrench, 'z');
  bolt.geometry.dispose();
  bolt.geometry = new bolt.geometry.constructor(0.36, 0.36, 0.42, 6).rotateX(Math.PI / 2);

  const PIVOT = 2;
  const wedge = kit.cyl(0.01, 1, PAINT.enamel, [0, 0, 0], seesaw);
  wedge.geometry.dispose();
  wedge.geometry = new wedge.geometry.constructor(0.12, 0.95, PIVOT - 0.1, 4).rotateY(Math.PI / 4);
  wedge.position.y = (PIVOT - 0.1) / 2;
  const plank = kit.group(seesaw, [0, PIVOT, 0]);
  kit.box([3.2 * 2 * SCALE, 0.16, 0.9], PAINT.wood, [0, 0, 0], plank);
  for (let i = -6; i <= 6; i += 1) kit.box([0.03, 0.02, 0.9], PAINT.dark, [i * 0.5 * SCALE, 0.085, 0], plank);
  const left = kit.box([0.5, 1, 0.7], PAINT.input, [0, 0, 0], plank);
  const right = kit.box([0.5, 1, 0.7], PAINT.output, [0, 0, 0], plank);

  function drawWrench(r, tier) {
    const arm = r.r * SCALE;
    kit.part('arm', r.r, (g) => {
      const head = kit.mesh(new bolt.geometry.constructor(0.62, 0.62, 0.26, 32).rotateX(Math.PI / 2), PAINT.steel, g, [0, Y, 0.1]);
      head.castShadow = true;
      kit.box([arm + 0.15, 0.32, 0.2], PAINT.steel, [arm / 2, Y, 0.1], g);
      kit.cyl(0.16, 0.24, PAINT.steel, [arm + 0.07, Y, 0.1], g, 'z');
    }, wrench);
    const z = 0.35;
    const tip = [arm, Y, z];
    const [ux, uy] = [Math.cos(r.thetaRad), Math.sin(r.thetaRad)];
    const len = 0.6 + r.F * 0.018;
    kit.arrow('F', tip, [arm + ux * len, Y + uy * len, z], PAINT.input, 0.09);
    kit.label('F', `แรง ${f(r.F, 0)} N`, [arm + ux * (len + 0.25), Y + uy * (len + 0.25), z], 'input');
    kit.label('r', `${tier === 'elementary' ? 'ห่างจากนอต' : 'r ='} ${f(r.r, 1)} m`, [arm / 2, Y - 0.45, z]);
    const turn = 0.75 + Math.sqrt(r.torque / 300) * 0.7;
    kit.curl('tau', [0, Y, 0.5], turn, 1, PAINT.output);
    kit.label('tau', `แรงบิด ${f(r.torque, 1)} N·m`, [-0.3, Y + turn + 0.35, 0.5], 'output');
    if (tier !== 'elementary' && Math.abs(r.thetaDeg - 90) > 2) {
      const s = -arm * Math.cos(r.thetaRad);
      const foot = [arm + ux * s, Y + uy * s, z];
      kit.rod('line', [arm + ux * Math.min(0, s), Y + uy * Math.min(0, s), z], [arm + ux * Math.max(len, s), Y + uy * Math.max(len, s), z], PAINT.input, 0.022);
      kit.rod('perp', [0, Y, z], foot, PAINT.cyan, 0.05);
      kit.label('perp', `r⊥ = ${f(r.rPerp, 2)} m`, [foot[0] / 2, (Y + foot[1]) / 2, z]);
    }
    if (tier === 'university') {
      const out = 0.8 + Math.sqrt(r.torque / 300) * 2.4;
      kit.arrow('vec', [0, Y, 0.3], [0, Y, out], PAINT.output, 0.09);
      kit.label('vec', 'เวกเตอร์ τ ตั้งฉากกับทั้ง r และ F', [0, Y - 1.5, out], 'output');
    }
    const top = Math.max(4.5, Y + uy * len + 0.6);
    const reach = Math.max(arm + 1.3, 3.2);
    return { center: [(reach - 1.4) / 2, top / 2, 0.2], size: [reach + 1.4, top, 1.8] };
  }

  function drawSeesaw(r, anim, tier) {
    plank.rotation.z = anim.angleRad;
    const side = (box, dir, dist, force, id, color, tone) => {
      const h = 0.18 + force * 0.017;
      box.scale.y = h;
      box.position.set(dir * dist * SCALE, 0.08 + h / 2, 0);
      const foot = kit.world([dir * dist * SCALE, -0.08, 0.5], plank);
      kit.arrow(id, foot, [foot.x, foot.y - 0.35 - force * 0.008, foot.z], color, 0.06);
      const extra = tier === 'elementary' ? '' : ` × ${f(dist, 1)} m = ${f(force * dist, 0)} N·m`;
      kit.label(id, `${f(force, 0)} N${extra}`, [dir * dist * SCALE, h + 0.35, 0], tone, plank);
    };
    side(left, -1, r.r1, r.F1, 'L', PAINT.input, 'input');
    side(right, 1, r.r2, r.F2, 'R', PAINT.output, 'output');
    kit.label('state', r.isBalanced ? 'สมดุล' : r.netTorque > 0 ? 'เอียงลงทางซ้าย' : 'เอียงลงทางขวา', [0, 0.35, 1], r.isBalanced ? 'success' : 'ink');
    return { center: [0, 2.3, 0], size: [10, 4.6, 2] };
  }

  return ({ r, anim, tier }) => {
    const balance = r.mode === 'balance';
    wrench.visible = !balance;
    seesaw.visible = balance;
    return balance ? drawSeesaw(r, anim, tier) : drawWrench(r, tier);
  };
}
