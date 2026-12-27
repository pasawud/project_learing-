import { COLORS, drawText, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber as f } from '../../core/mathRender.js';

export function renderHeat(canvas, state, r, anim) {
  const { ctx, width: w, height: h } = setupHiDPICanvas(canvas);
  if (!ctx) return;
  const small = w < 480;
  const size = small ? 11 : 13;

  // Layer widths are to scale with each other; air films get a fixed strip.
  const perCm = (w * 0.42) / 40;
  const wallW = Math.max(6, r.thickness * perCm);
  const foamW = r.insulation * perCm;
  const x1 = w * 0.36;
  const x2 = x1 + wallW;
  const x3 = x2 + foamW;
  const film = w * 0.07;

  ctx.fillStyle = '#fbe3d3';
  ctx.fillRect(0, 0, x1, h);
  ctx.fillStyle = '#dcebf5';
  ctx.fillRect(x3, 0, w - x3, h);
  ctx.fillStyle = r.mat.color;
  ctx.fillRect(x1, 0, wallW, h);
  if (foamW > 0) {
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(x2, 0, foamW, h);
    ctx.fillStyle = '#e6cf62';
    for (let y = 8; y < h; y += 16) {
      for (let x = x2 + 5; x < x3 - 2; x += 11) ctx.fillRect(x, y + ((x - x2) % 2) * 4, 2.5, 2.5);
    }
  }
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  for (const x of foamW > 0 ? [x1, x2, x3] : [x1, x2]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Heat packets: count and speed both rise with heat flow.
  const count = Math.min(46, Math.round(Math.sqrt(Math.abs(r.Q)) * 1.7));
  ctx.fillStyle = COLORS.output;
  for (let i = 0; i < count; i += 1) {
    const lane = ((i * 0.7549) % 1) * 0.24 + 0.65;
    const t = (((i * 0.5698 + anim.phase) % 1) + 1) % 1;
    ctx.globalAlpha = 0.85 * Math.sin(Math.PI * t);
    ctx.beginPath();
    ctx.arc(w * (0.06 + 0.88 * t), h * lane, small ? 3 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Temperature profile.
  const lo = Math.min(r.Tin, r.Tout) - 3;
  const hi = Math.max(r.Tin, r.Tout) + 3;
  const yT = (T) => h * 0.52 - ((T - lo) / (hi - lo)) * h * 0.32;
  const xs = foamW > 0 ? [x1 - film, x1, x2, x3, x3 + film] : [x1 - film, x1, x2, x2 + film];
  ctx.beginPath();
  ctx.moveTo(0, yT(r.Tout));
  r.nodes.forEach((n, i) => ctx.lineTo(xs[i], yT(n.T)));
  ctx.lineTo(w, yT(r.Tin));
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  r.nodes.slice(1, -1).forEach((n, i) => {
    ctx.beginPath();
    ctx.arc(xs[i + 1], yT(n.T), 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.paper;
    ctx.fill();
    ctx.stroke();
  });

  drawText(ctx, 'นอกบ้าน', w * 0.03, 20, { size, align: 'left', weight: 500 });
  drawText(ctx, `${f(r.Tout, 0)}°C`, w * 0.03, 44, { size: small ? 18 : 24, align: 'left', weight: 700, color: COLORS.output });
  drawText(ctx, 'ในห้อง', w * 0.97, 20, { size, align: 'right', weight: 500 });
  drawText(ctx, `${f(r.Tin, 0)}°C`, w * 0.97, 44, { size: small ? 18 : 24, align: 'right', weight: 700, color: COLORS.input });
  const surface = r.nodes[r.nodes.length - 2].T;
  drawText(ctx, `ผิวผนังด้านใน ${f(surface, 1)}°C`, w * 0.97, h * 0.585, { size, align: 'right', weight: 600 });
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, h * 0.9, w, h * 0.1);
  const dir = r.Q > 0 ? 'ความร้อนไหลเข้า' : r.Q < 0 ? 'ความร้อนไหลออก' : 'ไม่มีความร้อนไหล';
  drawText(ctx, `${dir} ${f(Math.abs(r.Q), 0)} W`, w / 2, h * 0.95, { size: size + 2, weight: 700, color: COLORS.output });
}
