// src/labs/vex-iq-pid/renderer.js
// HiDPI Canvas renderer for VEX IQ Autonomous Control: Gyro & PID Lab.

import { COLORS, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';
import { VEX_IQ_LOOP_DT } from '../vex-iq-specs.js';

function drawBanner(ctx, width, result) {
  ctx.save();
  const isNarrow = width < 440;
  const settleStr = result.settlingTimeS !== null
    ? `${formatNumber(result.settlingTimeS, 2)}s`
    : (isNarrow ? 'ไม่นิ่ง' : 'ไม่นิ่งใน 5s');
  const text = isNarrow
    ? `Err:${formatNumber(result.finalErrorCm, 1)}cm • OS:${formatNumber(result.overshootPct, 1)}% • ${settleStr}`
    : `Error: ${formatNumber(result.finalErrorCm, 1)} cm  •  Overshoot: ${formatNumber(result.overshootPct, 1)}%  •  เข้าเป้า: ${settleStr}`;
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 12.5px "IBM Plex Sans Thai Looped", sans-serif';
  const boxW = Math.min(width - 24, ctx.measureText(text).width + 20);
  const boxH = isNarrow ? 24 : 28;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = result.settled && result.overshootPct <= 5 ? COLORS.success : COLORS.output;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(12, 10, boxW, boxH, 8);
  ctx.fill();
  ctx.stroke();
  ctx.clip();

  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 22, 10 + boxH / 2);
  ctx.restore();
}

export function renderVexPid(canvas, _state, result, animState) {
  if (!canvas) return;
  const { ctx, width, height } = setupHiDPICanvas(canvas);
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);

  const isNarrow = width < 440;
  drawGrid(ctx, width, height, isNarrow ? 24 : 32);

  const trace = Array.isArray(result.trace) && result.trace.length > 0
    ? result.trace
    : [{ t: 0, x: 0, u: 0, error: result.targetCm }];
  const playTime = Math.min(5.0, Math.max(0, Number(animState?.playTime) || 0));
  const sampleIdx = Math.min(trace.length - 1, Math.round(playTime / VEX_IQ_LOOP_DT));
  const sample = trace[sampleIdx];

  const maxAxisCm = Math.max(160, Math.ceil(Math.max(result.maxXCm, result.targetCm) / 20) * 20 + 10);
  const padX = isNarrow ? 20 : 34;
  const trackW = width - padX * 2;

  // Top half: VEX IQ Field Strip
  const topH = Math.round(height * (isNarrow ? 0.36 : 0.38));
  const trackY = Math.round(topH * 0.72) + 18;
  const toScreenX = (cm) => padX + (Math.max(0, Math.min(maxAxisCm, cm)) / maxAxisCm) * trackW;

  // Tolerance band around target (±2 cm)
  const targetX = toScreenX(result.targetCm);
  const bandHalfPx = Math.max(3, (2 / maxAxisCm) * trackW);
  ctx.save();
  ctx.fillStyle = 'rgba(5, 150, 105, 0.16)';
  ctx.fillRect(targetX - bandHalfPx, trackY - 26, bandHalfPx * 2, 30);

  // Field track
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(padX, trackY, trackW, 8, 4);
  ctx.fill();
  ctx.stroke();

  // Target flag line
  ctx.strokeStyle = COLORS.success;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(targetX, trackY - 30);
  ctx.lineTo(targetX, trackY + 12);
  ctx.stroke();
  ctx.setLineDash([]);

  const targetLabel = `เป้า ${result.targetCm} cm`;
  ctx.font = '600 10px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.success;
  const labelW = ctx.measureText(targetLabel).width;
  const clampedLabelX = Math.max(labelW / 2 + 8, Math.min(width - labelW / 2 - 8, targetX));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(targetLabel, clampedLabelX, trackY - 31);

  // VEX IQ Robot Sprite at sample.x
  const botX = toScreenX(sample.x);
  const botW = isNarrow ? 26 : 34;
  const botH = isNarrow ? 18 : 22;
  ctx.fillStyle = COLORS.inputSoft;
  ctx.strokeStyle = COLORS.input;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(botX - botW / 2, trackY - botH - 2, botW, botH, 5);
  ctx.fill();
  ctx.stroke();

  // Wheels
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(botX - botW * 0.28, trackY - 2, 4.5, 0, Math.PI * 2);
  ctx.arc(botX + botW * 0.28, trackY - 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Live position + motor power readout
  ctx.font = '600 10px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `t = ${formatNumber(sample.t, 2)} s  •  x = ${formatNumber(sample.x, 1)} cm  •  u = ${formatNumber(sample.u, 0)}%`,
    padX,
    trackY + 12,
  );
  ctx.restore();

  // Bottom half: Step-Response Graph x(t) with title cleanly above plot box
  const plotX = padX + (isNarrow ? 12 : 20);
  const plotW = Math.max(120, width - plotX - padX);
  const plotY = trackY + (isNarrow ? 44 : 54);
  const plotH = Math.max(60, height - plotY - (isNarrow ? 22 : 28));

  const toPlotX = (t) => plotX + (Math.min(5.0, Math.max(0, t)) / 5.0) * plotW;
  const toPlotY = (cm) => plotY + plotH - (Math.max(0, Math.min(maxAxisCm, cm)) / maxAxisCm) * plotH;

  ctx.save();
  ctx.font = '600 10px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('กราฟระยะทาง x(t) เทียบเป้าหมาย', plotX, plotY - 4);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(plotX, plotY, plotW, plotH, 8);
  ctx.fill();
  ctx.stroke();

  // Shaded tolerance band on plot
  const tyTop = toPlotY(result.targetCm + 2);
  const tyBot = toPlotY(Math.max(0, result.targetCm - 2));
  ctx.fillStyle = 'rgba(5, 150, 105, 0.14)';
  ctx.fillRect(plotX + 1, tyTop, plotW - 2, Math.max(2, tyBot - tyTop));

  // Target dashed line
  const ty = toPlotY(result.targetCm);
  ctx.strokeStyle = COLORS.success;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(plotX, ty);
  ctx.lineTo(plotX + plotW, ty);
  ctx.stroke();
  ctx.setLineDash([]);

  // Response curve
  ctx.strokeStyle = COLORS.input;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < trace.length; i += 1) {
    const px = toPlotX(trace[i].t);
    const py = toPlotY(trace[i].x);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Playhead cursor & active point
  const curX = toPlotX(sample.t);
  const curY = toPlotY(sample.x);
  ctx.strokeStyle = 'rgba(234, 88, 12, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(curX, plotY + 2);
  ctx.lineTo(curX, plotY + plotH - 2);
  ctx.stroke();

  ctx.fillStyle = COLORS.output;
  ctx.beginPath();
  ctx.arc(curX, curY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Bottom time axis label
  ctx.font = '600 9.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('เวลา t (0 → 5.0 s)', plotX + plotW / 2, plotY + plotH + 5);
  ctx.restore();

  drawBanner(ctx, width, result);
}
