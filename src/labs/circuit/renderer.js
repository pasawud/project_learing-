import { COLORS, drawGrid, drawText, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber as f } from '../../core/mathRender.js';

const mA = (amps) => `${f(amps * 1000, 0)} mA`;

function wire(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// Dots are spaced evenly along a path and shifted by the charge that has passed.
function chargeDots(ctx, points, charge) {
  const segs = [];
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    segs.push({ x0, y0, x1, y1, len });
    total += len;
  }
  const gap = 26;
  ctx.fillStyle = COLORS.input;
  for (let d = (charge * 260) % gap; d < total; d += gap) {
    let rest = d;
    const seg = segs.find((s) => {
      if (rest <= s.len) return true;
      rest -= s.len;
      return false;
    });
    if (!seg) continue;
    const t = rest / seg.len;
    ctx.beginPath();
    ctx.arc(seg.x0 + (seg.x1 - seg.x0) * t, seg.y0 + (seg.y1 - seg.y0) * t, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function lamp(ctx, x, y, r, power) {
  const glow = Math.min(1, Math.sqrt(power / 4));
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * (1.3 + glow * 1.5));
  halo.addColorStop(0, `rgba(255, 190, 0, ${0.75 * glow})`);
  halo.addColorStop(1, 'rgba(255, 190, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * (1.3 + glow * 1.5), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgb(255, ${Math.round(255 - 38 * glow)}, ${Math.round(255 - 165 * glow)})`;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const k = r * Math.SQRT1_2;
  wire(ctx, [[x - k, y - k], [x + k, y + k]]);
  wire(ctx, [[x - k, y + k], [x + k, y - k]]);
}

export function renderCircuit(canvas, state, r, anim) {
  const { ctx, width: w, height: h } = setupHiDPICanvas(canvas);
  if (!ctx) return;
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, w, h);
  drawGrid(ctx, w, h, 32);

  const small = w < 480;
  const size = small ? 11 : 13;
  const left = w * 0.16;
  const right = w * (r.mode === 'series' ? 0.84 : 0.76);
  const top = h * 0.24;
  const bottom = h * 0.8;
  const mid = (top + bottom) / 2;
  const lampR = small ? 17 : 24;

  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  let lamps;
  if (r.mode === 'series') {
    const loop = [[left, mid], [left, top], [right, top], [right, bottom], [left, bottom], [left, mid]];
    wire(ctx, loop);
    chargeDots(ctx, loop, anim.q1);
    lamps = [
      { x: w * 0.38, y: top, tx: w * 0.38, ty: top + lampR + 16, align: 'center' },
      { x: w * 0.66, y: top, tx: w * 0.66, ty: top + lampR + 16, align: 'center' },
    ];
  } else {
    const inner = w * 0.45;
    const p1 = [[left, mid], [left, top], [inner, top], [inner, bottom], [left, bottom], [left, mid]];
    const p2 = [[inner, top], [right, top], [right, bottom], [inner, bottom]];
    wire(ctx, p1);
    wire(ctx, p2);
    // Shared wires carry both currents, so each stretch gets its own flow.
    chargeDots(ctx, [[left, mid], [left, top], [inner, top]], anim.q1 + anim.q2);
    chargeDots(ctx, [[inner, bottom], [left, bottom], [left, mid]], anim.q1 + anim.q2);
    chargeDots(ctx, [[inner, top], [inner, bottom]], anim.q1);
    chargeDots(ctx, p2, anim.q2);
    lamps = [
      { x: inner, y: mid, tx: inner + lampR + 9, ty: mid, align: 'left' },
      { x: right, y: mid, tx: right + lampR + 9, ty: mid, align: 'left' },
    ];
    // No room beside the lamps on a phone, so label each branch from above.
    if (small) lamps = lamps.map((l) => ({ ...l, tx: l.x, ty: top - 46, align: 'center' }));
  }

  // Battery: long plate is positive.
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(left - 24, mid - 9, 48, 18);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  wire(ctx, [[left - 20, mid - 8], [left + 20, mid - 8]]);
  ctx.lineWidth = 6;
  wire(ctx, [[left - 10, mid + 8], [left + 10, mid + 8]]);
  drawText(ctx, '+', left - 28, mid - 12, { size: 17, color: COLORS.output });
  drawText(ctx, `${f(r.V, 1)} V`, left + (small ? 14 : 28), mid + (small ? 28 : 0), { size: size + 2, align: 'left', weight: 700 });

  const values = [[r.R1, r.V1, r.I1, r.P1], [r.R2, r.V2, r.I2, r.P2]];
  lamps.forEach((l, i) => {
    const [R, V, I, P] = values[i];
    lamp(ctx, l.x, l.y, lampR, P);
    const lines = [`หลอด ${i + 1}: ${f(R, 0)} Ω`, `${f(V, 1)} V, ${mA(I)}`, `ใช้กำลัง ${f(P, 2)} W`];
    const y0 = l.align === 'left' ? l.ty - 17 : l.ty;
    lines.forEach((text, n) => drawText(ctx, text, l.tx, y0 + n * 17, {
      size: small ? 10 : 13, align: l.align, weight: n === 2 ? 700 : 500, color: n === 2 ? COLORS.output : COLORS.ink,
    }));
  });

  drawText(ctx, `กระแสรวม ${mA(r.I)}`, w / 2, h * 0.91, { size: size + 2, weight: 700, color: COLORS.input });
}
