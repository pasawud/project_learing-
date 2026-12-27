// src/library/renderer.js
// HiDPI Canvas renderer for Code & Formula Reference Library dry-run simulations.

import { COLORS, drawGrid, setupHiDPICanvas } from '../core/canvasUtils.js';
import { formatNumber } from '../core/mathRender.js';
import { renderVexArm } from '../labs/vex-iq-arm/renderer.js';

function drawBanner(ctx, width, text, borderColor = COLORS.input) {
  ctx.save();
  const isNarrow = width < 440;
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 12px "IBM Plex Sans Thai Looped", sans-serif';
  const boxW = Math.min(width - 24, ctx.measureText(text).width + 20);
  const boxH = isNarrow ? 24 : 28;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = borderColor;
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

function renderControlCanvas(ctx, width, height, _params, result) {
  const isNarrow = width < 440;
  const trace = Array.isArray(result.trace) && result.trace.length > 0
    ? result.trace
    : [{ t: 0, x: 0, u: 0, headingErrDeg: 0 }];

  const isSlewGyro = result.patternId === 'slew-gyro';
  const padX = isNarrow ? 24 : 36;
  const plotW = Math.max(120, width - padX * 2);

  // Top plot: x(t) vs targetCm
  const topPlotY = isNarrow ? 54 : 62;
  const topPlotH = Math.round((height - topPlotY - (isNarrow ? 34 : 42)) * 0.52);
  const botPlotY = topPlotY + topPlotH + (isNarrow ? 22 : 28);
  const botPlotH = Math.max(46, height - botPlotY - (isNarrow ? 20 : 26));

  const maxAxisCm = Math.max(160, Math.ceil(Math.max(result.maxXCm, result.targetCm) / 20) * 20 + 10);
  const toX = (t) => padX + (Math.min(5.0, Math.max(0, t)) / 5.0) * plotW;
  const toPosY = (cm) => topPlotY + topPlotH - (Math.max(0, Math.min(maxAxisCm, cm)) / maxAxisCm) * topPlotH;

  // Title above top plot
  ctx.save();
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 10.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`ระยะทาง x(t) เทียบเป้า ${result.targetCm} cm`, padX, topPlotY - 4);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(padX, topPlotY, plotW, topPlotH, 8);
  ctx.fill();
  ctx.stroke();

  const ty = toPosY(result.targetCm);
  ctx.strokeStyle = COLORS.success;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(padX, ty);
  ctx.lineTo(padX + plotW, ty);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = COLORS.input;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < trace.length; i += 1) {
    const px = toX(trace[i].t);
    const py = toPosY(trace[i].x);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  // Bottom plot: Heading comparison (slew-gyro) OR Motor Output u(t)
  ctx.save();
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 10.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    isSlewGyro
      ? (isNarrow ? 'มุม Gyro (°): ประ=ปิด, ทึบ=เปิด' : 'มุมเอียง Gyro (°): เส้นประ = ไม่เปิด Gyro, เส้นทึบ = เปิด Gyro')
      : (isNarrow ? 'คำสั่งมอเตอร์ u(t) (%)' : 'คำสั่งกำลังมอเตอร์ u(t) (-100% ถึง +100%)'),
    padX,
    botPlotY - 4,
  );

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(padX, botPlotY, plotW, botPlotH, 8);
  ctx.fill();
  ctx.stroke();

  if (isSlewGyro) {
    const maxDeg = Math.max(
      18,
      result.maxHeadingErrorDeg + 2,
      ...(result.baselineHeadingTrace || []).map((b) => Math.abs(b.headingErrDeg) + 2),
    );
    const toHeadY = (deg) => botPlotY + botPlotH / 2 - (Math.max(-maxDeg, Math.min(maxDeg, deg)) / maxDeg) * (botPlotH * 0.44);

    // Zero heading baseline
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, toHeadY(0));
    ctx.lineTo(padX + plotW, toHeadY(0));
    ctx.stroke();

    if (Array.isArray(result.baselineHeadingTrace) && result.baselineHeadingTrace.length > 0) {
      ctx.strokeStyle = COLORS.muted;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i < result.baselineHeadingTrace.length; i += 1) {
        const px = toX(result.baselineHeadingTrace[i].t);
        const py = toHeadY(result.baselineHeadingTrace[i].headingErrDeg);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = COLORS.success;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    for (let i = 0; i < trace.length; i += 1) {
      const px = toX(trace[i].t);
      const py = toHeadY(trace[i].headingErrDeg);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    const toUY = (u) => botPlotY + botPlotH / 2 - (Math.max(-100, Math.min(100, u)) / 100) * (botPlotH * 0.44);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, toUY(0));
    ctx.lineTo(padX + plotW, toUY(0));
    ctx.stroke();

    ctx.strokeStyle = COLORS.output;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < trace.length; i += 1) {
      const px = toX(trace[i].t);
      const py = toUY(trace[i].u);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('เวลา t (0 → 5.0 s)', padX + plotW / 2, botPlotY + botPlotH + 4);
  ctx.restore();

  const bannerText = isSlewGyro
    ? (isNarrow
      ? `Gyro: ${formatNumber(result.finalHeadingErrorDeg, 1)}° • Slew ≤ ${formatNumber(result.peakStepDeltaPct, 0)}%`
      : `มุมเอียงท้ายทาง: ${formatNumber(result.finalHeadingErrorDeg, 2)}° • อัตราเร่ง Slew สูงสุด ${formatNumber(result.peakStepDeltaPct, 1)}%/step`)
    : (isNarrow
      ? `Err:${formatNumber(result.finalErrorCm, 1)}cm • OS:${formatNumber(result.overshootPct, 1)}%`
      : `Error: ${formatNumber(result.finalErrorCm, 2)} cm  •  Overshoot: ${formatNumber(result.overshootPct, 1)}%  •  โหมด ${result.patternId}`);
  drawBanner(ctx, width, bannerText, result.settled ? COLORS.success : COLORS.output);
}

function renderEncoderCanvas(ctx, width, height, _params, result) {
  const isNarrow = width < 440;
  const cx = Math.round(width * 0.28);
  const cy = Math.round(height * 0.54);
  const r = Math.min(isNarrow ? 34 : 52, Math.round(height * 0.2));

  ctx.save();
  // Wheel circle + rotation arc
  ctx.fillStyle = COLORS.inputSoft;
  ctx.strokeStyle = COLORS.input;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const fracRev = result.wheelRevs - Math.floor(result.wheelRevs);
  const endAngle = -Math.PI / 2 + Math.max(0.2, fracRev) * Math.PI * 2;
  ctx.strokeStyle = COLORS.output;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, -Math.PI / 2, endAngle);
  ctx.stroke();

  ctx.font = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 12px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${formatNumber(result.wheelRevs, 2)} รอบ`, cx, cy);

  // Right-side variable breakdown card
  const cardX = Math.round(width * 0.5);
  const cardW = Math.max(120, width - cardX - 18);
  const cardY = isNarrow ? 54 : 78;
  const cardH = Math.min(height - cardY - 22, isNarrow ? 140 : 210);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 10);
  ctx.clip();

  const rows = [
    [isNarrow ? 'รอบล้อ' : 'รอบล้อ (Wheel Revs)', `${formatNumber(result.wheelRevs, 2)}`],
    [isNarrow ? 'รอบมอเตอร์' : 'รอบมอเตอร์ (Motor Revs)', `${formatNumber(result.motorRevs, 2)}`],
    [isNarrow ? 'องศามอเตอร์' : 'องศามอเตอร์ (Degrees)', `${formatNumber(result.motorDegrees, 0)}°`],
    ['Ticks รวม', `${formatNumber(result.totalTicks, 0)}`],
  ];
  const rowGap = cardH / (rows.length + 0.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  rows.forEach(([label, val], idx) => {
    const ry = cardY + rowGap * (idx + 0.7);
    ctx.font = isNarrow ? '500 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '500 11px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(label, cardX + 12, ry - 7);
    ctx.font = isNarrow ? '700 10.5px "JetBrains Mono", monospace' : '700 12.5px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.input;
    ctx.fillText(val, cardX + 12, ry + 8);
  });
  ctx.restore();
  ctx.restore();

  drawBanner(
    ctx,
    width,
    isNarrow
      ? `${result.targetCm}cm = ${formatNumber(result.motorDegrees, 0)}° (${formatNumber(result.totalTicks, 0)} ticks)`
      : `เป้าหมาย ${result.targetCm} cm  →  ${formatNumber(result.motorDegrees, 0)}°  (${formatNumber(result.totalTicks, 0)} ticks)`,
    COLORS.input,
  );
}

function renderGearMathCanvas(ctx, width, height, _params, result) {
  const isNarrow = width < 440;
  const padX = isNarrow ? 18 : 34;
  const cardY = isNarrow ? 54 : 74;
  const cardW = width - padX * 2;
  const cardH = height - cardY - 24;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(padX, cardY, cardW, cardH, 10);
  ctx.fill();
  ctx.stroke();

  const metrics = [
    {
      label: `อัตราทดรวม i = ${formatNumber(result.totalRatio, 2)} : 1`,
      ratio: Math.min(1, result.totalRatio / 15),
      color: COLORS.input,
    },
    {
      label: `ความเร็วขาออก = ${formatNumber(result.outputRpm, 1)} RPM`,
      ratio: Math.min(1, result.outputRpm / 600),
      color: COLORS.accent,
    },
    {
      label: `Stall Torque = ${formatNumber(result.stallTorqueNm, 2)} N·m`,
      ratio: Math.min(1, result.stallTorqueNm / 15),
      color: COLORS.output,
    },
    {
      label: `โหลดแนะนำ (50% Safe) = ${formatNumber(result.recommendedSafeTorqueNm, 2)} N·m`,
      ratio: Math.min(1, result.recommendedSafeTorqueNm / 15),
      color: COLORS.success,
    },
  ];

  const rowH = cardH / (metrics.length + 0.4);
  const barW = cardW - 28;
  metrics.forEach((m, i) => {
    const y = cardY + 14 + i * rowH;
    ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 11.5px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(m.label, padX + 14, y);

    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(padX + 14, y + (isNarrow ? 15 : 18), barW, 8, 4);
    ctx.fill();

    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.roundRect(padX + 14, y + (isNarrow ? 15 : 18), Math.max(8, barW * m.ratio), 8, 4);
    ctx.fill();
  });
  ctx.restore();

  drawBanner(
    ctx,
    width,
    isNarrow
      ? `i=${formatNumber(result.totalRatio, 2)}:1 • ${formatNumber(result.outputRpm, 0)} RPM`
      : `อัตราทดรวม ${formatNumber(result.totalRatio, 2)} : 1  •  ความเร็วขาออก ${formatNumber(result.outputRpm, 1)} RPM`,
    COLORS.input,
  );
}

function renderArcadeCanvas(ctx, width, height, _params, result) {
  const isNarrow = width < 440;
  const cx = Math.round(width * 0.25);
  const cy = Math.round(height * 0.56);
  const joyR = isNarrow ? 38 : 56;

  ctx.save();
  // Joystick pad
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = COLORS.borderStrong;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, joyR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - joyR, cy);
  ctx.lineTo(cx + joyR, cy);
  ctx.moveTo(cx, cy - joyR);
  ctx.lineTo(cx, cy + joyR);
  ctx.stroke();

  const stickX = cx + (result.turn / 100) * (joyR * 0.85);
  const stickY = cy - (result.throttle / 100) * (joyR * 0.85);
  ctx.fillStyle = COLORS.input;
  ctx.beginPath();
  ctx.arc(stickX, stickY, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 11px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('Joystick', cx, cy + joyR + 6);

  // Left & Right motor output bars
  const panelX = Math.round(width * 0.5);
  const panelW = Math.max(120, width - panelX - 20);
  const panelY = isNarrow ? 56 : 80;
  const panelH = Math.min(height - panelY - 24, isNarrow ? 132 : 196);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 10);
  ctx.clip();

  const bars = [
    {
      label: isNarrow ? `ซ้าย (L): ${formatNumber(result.leftPct, 0)}%` : `ล้อซ้าย (Left): ${formatNumber(result.leftPct, 1)}%`,
      val: result.leftPct,
      color: COLORS.input,
    },
    {
      label: isNarrow ? `ขวา (R): ${formatNumber(result.rightPct, 0)}%` : `ล้อขวา (Right): ${formatNumber(result.rightPct, 1)}%`,
      val: result.rightPct,
      color: COLORS.output,
    },
  ];
  const barW = panelW - 24;
  bars.forEach((b, idx) => {
    const by = panelY + 18 + idx * (panelH * 0.45);
    ctx.font = isNarrow ? '600 10px "IBM Plex Sans Thai Looped", sans-serif' : '600 11.5px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(b.label, panelX + 12, by);

    const trackY = by + 18;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(panelX + 12, trackY, barW, 10, 5);
    ctx.fill();

    const midX = panelX + 12 + barW / 2;
    const fillLen = (Math.abs(b.val) / 100) * (barW / 2);
    const fillX = b.val >= 0 ? midX : midX - fillLen;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(fillX, trackY, Math.max(2, fillLen), 10, 5);
    ctx.fill();

    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(midX, trackY - 2);
    ctx.lineTo(midX, trackY + 12);
    ctx.stroke();
  });
  ctx.restore();
  ctx.restore();

  drawBanner(
    ctx,
    width,
    isNarrow
      ? `L:${formatNumber(result.leftPct, 0)}% R:${formatNumber(result.rightPct, 0)}%${result.wasDesaturated ? ' (ปรับสเกล)' : ''}`
      : `Left: ${formatNumber(result.leftPct, 1)}%  •  Right: ${formatNumber(result.rightPct, 1)}%${result.wasDesaturated ? '  (Desaturated)' : ''}`,
    result.wasDesaturated ? COLORS.output : COLORS.success,
  );
}

export function renderLibraryCanvas(canvas, kind, params, result) {
  if (!canvas) return;
  if (kind === 'arm') {
    renderVexArm(canvas, params, result, { pulsePhase: 0 });
    return;
  }

  const { ctx, width, height } = setupHiDPICanvas(canvas);
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);
  drawGrid(ctx, width, height, width < 440 ? 24 : 32);

  if (kind === 'encoder') {
    renderEncoderCanvas(ctx, width, height, params, result);
  } else if (kind === 'gear') {
    renderGearMathCanvas(ctx, width, height, params, result);
  } else if (kind === 'arcade') {
    renderArcadeCanvas(ctx, width, height, params, result);
  } else {
    renderControlCanvas(ctx, width, height, params, result);
  }
}
