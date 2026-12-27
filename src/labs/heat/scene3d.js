import { formatNumber as f } from '../../core/mathRender.js';
import { PAINT, T } from '../../three/kit.js';

export const hint = 'ผนังถูกผ่าให้เห็นด้านใน สีบนรอยผ่าคืออุณหภูมิ ชั้นที่สีเปลี่ยนเร็วที่สุดคือชั้นที่กันความร้อนได้ดีที่สุด';

const CM = 0.1;
const [H, D] = [3.2, 3.6];
const AIR = 2.6;
const COLD = new T.Color('#2467d8');
const MILD = new T.Color('#f3e6b3');
const HOT = new T.Color('#dc3a10');

function heatColor(temp, target = new T.Color()) {
  const t = Math.min(1, Math.max(0, (temp - 10) / 35));
  return t < 0.5 ? target.copy(COLD).lerp(MILD, t * 2) : target.copy(MILD).lerp(HOT, t * 2 - 1);
}

export function build(kit) {
  const cut = kit.mat('#ffffff', { vertexColors: true, roughness: 0.9 });
  const sun = kit.ball(0.5, kit.mat('#ffd23e', { emissive: '#ff9d00', emissiveIntensity: 0.7 }), [-2.6, 4, -1.6]);
  let sliced = null;

  function slice(g, x0, x1, t0, t1) {
    const geo = new T.PlaneGeometry(x1 - x0, H, 12, 1);
    const colors = [];
    const c = new T.Color();
    for (let i = 0; i < geo.attributes.position.count; i += 1) {
      const u = geo.attributes.position.getX(i) / (x1 - x0) + 0.5;
      heatColor(t0 + (t1 - t0) * u, c);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.BufferAttribute(new Float32Array(colors), 3));
    kit.mesh(geo, cut, g, [(x0 + x1) / 2, H / 2 + 0.12, D / 2 + 0.012]);
  }

  return ({ r, anim, tier }) => {
    const wall = r.thickness * CM;
    const foam = r.insulation * CM;
    const end = wall + foam;
    const T0 = Object.fromEntries(r.nodes.map((n) => [n.at, n.T]));
    const inner = T0.foamEnd ?? T0.wallEnd;

    // The result object changes only when a control does, not on every frame.
    if (sliced !== r) {
      sliced = r;
      kit.part('house', [r.mat.k, r.thickness, r.insulation, r.Tout, r.Tin].join(), (g) => {
        kit.box([wall, H, D], kit.mat(r.mat.color, { opacity: 0.6 }), [wall / 2, H / 2 + 0.12, 0], g);
        slice(g, 0, wall, T0.outerFace, T0.wallEnd);
        if (foam) {
          kit.box([foam, H, D], kit.mat('#f7b8cf', { opacity: 0.6 }), [wall + foam / 2, H / 2 + 0.12, 0], g);
          slice(g, wall, end, T0.wallEnd, T0.foamEnd);
          kit.box([0.03, H, 0.03], PAINT.dark, [wall, H / 2 + 0.12, D / 2 + 0.02], g);
        }
        kit.box([AIR, 0.12, D], '#8fb39e', [-AIR / 2, 0.06, 0], g);
        kit.box([AIR + end, 0.12, D], PAINT.wood, [(AIR + end) / 2, 0.06, 0], g);
        kit.box([AIR, H, 0.1], PAINT.white, [end + AIR / 2, H / 2 + 0.12, -D / 2 + 0.05], g);
        kit.box([1.3, 0.42, 0.32], '#ffffff', [end + 1.4, 2.7, -D / 2 + 0.26], g);
        kit.box([1.1, 0.05, 0.06], PAINT.cyan, [end + 1.4, 2.54, -D / 2 + 0.44], g);
        kit.box([1, 0.35, 1.5], PAINT.enamel, [end + 1.6, 0.35, -0.4], g);
        kit.box([1, 0.7, 0.25], PAINT.enamel, [end + 1.6, 0.65, -1.15], g);
      });
    }
    sun.visible = r.Tout >= 28;

    const total = AIR * 2 + end;
    const tempAt = (x) => {
      if (x < 0) return r.Tout;
      if (x < wall) return T0.outerFace + ((T0.wallEnd - T0.outerFace) * x) / wall;
      if (x < end) return T0.wallEnd + ((inner - T0.wallEnd) * (x - wall)) / foam;
      return r.Tin;
    };
    if (Math.abs(r.Q) > 0.5) {
      const spots = Array.from({ length: 46 }, (_, i) => {
        const u = (((anim.phase + i * 0.618034) % 1) + 1) % 1;
        return [-AIR + u * total, 0.45 + ((i * 0.7548777) % 1) * (H - 0.6), (((i * 0.5698403) % 1) - 0.5) * (D - 0.5)];
      });
      kit.dots('heat', spots, 0.075, (i) => heatColor(tempAt(spots[i][0])));
      const dir = Math.sign(r.Q);
      const y = 1.7;
      const len = 0.5 + Math.min(1.5, Math.sqrt(Math.abs(r.Q)) * 0.045);
      const from = dir > 0 ? end + 0.15 : -0.15;
      kit.arrow('Q', [from, y, D / 2 - 0.2], [from + dir * len, y, D / 2 - 0.2], PAINT.output, 0.05 + Math.min(0.1, Math.abs(r.Q) / 9000));
      kit.label('Q', `ความร้อน${dir > 0 ? 'เข้าห้อง' : 'ออกจากห้อง'} ${f(Math.abs(r.Q), 0)} W`, [from + (dir * len) / 2, y - 0.45, D / 2], 'output');
    }
    kit.label('out', `นอกบ้าน ${f(r.Tout, 0)}°C`, [-AIR * 0.6, H + 0.1, D / 2], r.Tout > r.Tin ? 'output' : 'input');
    kit.label('in', `ในห้อง ${f(r.Tin, 0)}°C`, [end + AIR * 0.6, H + 0.1, D / 2], r.Tout > r.Tin ? 'input' : 'output');
    kit.label('mat', `${r.mat.label} ${f(r.thickness, 0)} cm${foam ? ` + โฟม ${f(r.insulation, 0)} cm` : ''}`, [end / 2, H + 0.6, 0]);
    if (tier !== 'elementary') {
      kit.label('t0', `${f(T0.outerFace, 1)}°`, [-0.12, 0.9, D / 2]);
      if (foam) kit.label('t1', `${f(T0.wallEnd, 1)}°`, [wall, 0.55, D / 2 + 0.1]);
      kit.label('t2', `${f(inner, 1)}°`, [end + 0.12, 0.9, D / 2]);
    }
    return { center: [end / 2, 2, 0], size: [Math.max(6.6, total), 4, D] };
  };
}
