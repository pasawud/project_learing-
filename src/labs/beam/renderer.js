import { COLORS, drawArrow, drawText, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber as f } from '../../core/mathRender.js';
import { deflectionAt, momentAt } from './physics.js';

const STEPS = 80;

function support(ctx, x, y, s) {
  ctx.fillStyle = COLORS.muted;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - s, y + s * 1.5);
  ctx.lineTo(x + s, y + s * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - s * 1.6, y + s * 1.5, s * 3.2, 3);
}

export function renderBeam(canvas, state, r) {
  const { ctx, width: w, height: h } = setupHiDPICanvas(canvas);
  if (!ctx) return;
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, w, h);

  const small = w < 480;
  const size = small ? 11 : 13;
  const x0 = w * 0.1;
  const span = w * 0.8;
  const px = (x) => x0 + (x / r.L) * span;
  const beamY = h * 0.36;
  const thick = 5 + r.h * (small ? 0.55 : 0.85);

  // Real sag is millimetres; exaggerate it, but never beyond a readable bend.
  const exaggeration = Math.min(20, (h * 0.13) / Math.max(1e-9, r.deflMax * (span / r.L)));
  const sag = (x) => deflectionAt(r, x) * (span / r.L) * exaggeration;

  support(ctx, px(0), beamY + thick / 2, small ? 9 : 13);
  support(ctx, px(r.L), beamY + thick / 2, small ? 9 : 13);

  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px(0), beamY);
  ctx.lineTo(px(r.L), beamY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  for (let i = 0; i <= STEPS; i += 1) {
    const x = (i / STEPS) * r.L;
    ctx.lineTo(px(x), beamY - thick / 2 + sag(x));
  }
  for (let i = STEPS; i >= 0; i -= 1) {
    const x = (i / STEPS) * r.L;
    ctx.lineTo(px(x), beamY + thick / 2 + sag(x));
  }
  ctx.closePath();
  ctx.fillStyle = r.mat.color;
  ctx.fill();
  ctx.strokeStyle = r.broken ? '#c62828' : r.mat.edge;
  ctx.lineWidth = r.broken ? 3 : 2;
  ctx.stroke();

  const lx = px(r.a);
  const topY = beamY - thick / 2 + sag(r.a);
  if (r.broken) {
    ctx.beginPath();
    [[0, 0], [5, 0.3], [-4, 0.6], [3, 1]].forEach(([dx, t]) => ctx.lineTo(lx + dx, topY + thick * t));
    ctx.stroke();
  }

  drawArrow(ctx, lx, topY - h * 0.17, lx, topY - 2, { color: COLORS.input, lineWidth: 4, headLength: 13 });
  drawText(ctx, `น้ำหนัก ${f(r.P, 0)} N`, lx, topY - h * 0.17 - 11, { size: size + 1, weight: 700, color: COLORS.input });

  const footY = beamY + thick / 2 + (small ? 34 : 44);
  drawText(ctx, `รับ ${f(r.RA, 0)} N`, px(0), footY, { size, weight: 700, color: COLORS.output });
  drawText(ctx, `รับ ${f(r.RB, 0)} N`, px(r.L), footY, { size, weight: 700, color: COLORS.output });
  drawText(ctx, `ภาพขยายการแอ่น ${f(exaggeration, exaggeration < 10 ? 1 : 0)} เท่า`, w / 2, h * 0.05, {
    size: small ? 10 : 12, weight: 500, color: COLORS.muted,
  });

  // Bending-moment diagram: where the beam works hardest.
  const base = h * 0.9;
  const maxH = h * 0.2;
  ctx.beginPath();
  ctx.moveTo(px(0), base);
  ctx.lineTo(px(r.a), base - maxH);
  ctx.lineTo(px(r.L), base);
  ctx.closePath();
  ctx.fillStyle = r.broken ? '#f7d9d6' : COLORS.outputSoft;
  ctx.fill();
  ctx.strokeStyle = r.broken ? '#c62828' : COLORS.output;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, `โมเมนต์ดัดสูงสุด ${f(momentAt(r, r.a), 0)} N·m`, Math.min(w * 0.74, Math.max(w * 0.26, lx)), base - maxH - 11, {
    size, weight: 700, color: r.broken ? '#c62828' : COLORS.output,
  });
  drawText(ctx, 'ยิ่งกราฟสูง คานตรงนั้นยิ่งถูกดัดมาก', w / 2, base + 14, { size: small ? 10 : 12, weight: 500, color: COLORS.muted });
}
