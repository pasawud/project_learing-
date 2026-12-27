// src/labs/vex-iq-drivetrain/renderer.js
// HiDPI Canvas renderer for VEX IQ Drivetrain & Gear Ratio Lab.

import { COLORS, drawArrow, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';

function drawBanner(ctx, width, result) {
  ctx.save();
  const isNarrow = width < 440;
  const statusLabel = result.loadZone === 'overload'
    ? (isNarrow ? 'ค้าง!' : 'เสี่ยงมอเตอร์ค้าง!')
    : result.loadZone === 'heavy'
      ? (isNarrow ? 'โหลดหนัก' : 'โหลดหนัก (ลดเกียร์ได้)')
      : (isNarrow ? 'ปลอดภัย' : 'ภาระมอเตอร์ปลอดภัย');
  const text = isNarrow
    ? `i=${formatNumber(result.ratio, 2)}:1 • ${formatNumber(result.linearSpeedMs, 2)} m/s • ${statusLabel}`
    : `อัตราทด ${formatNumber(result.ratio, 2)} : 1  •  v = ${formatNumber(result.linearSpeedMs, 2)} m/s  •  ${statusLabel}`;
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 12.5px "IBM Plex Sans Thai Looped", sans-serif';
  const boxW = Math.min(width - 24, ctx.measureText(text).width + 20);
  const boxH = isNarrow ? 24 : 28;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = result.loadZone === 'overload'
    ? '#dc2626'
    : result.loadZone === 'heavy'
      ? COLORS.output
      : COLORS.success;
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

function drawSpokedWheel(ctx, cx, cy, radius, angle, accentColor, label) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = Math.max(2, radius * 0.11);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * radius * 0.64, Math.sin(a) * radius * 0.64);
    ctx.stroke();
  }

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3.5, radius * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (label) {
    ctx.save();
    ctx.font = '600 10px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, cx, cy + radius + 4);
    ctx.restore();
  }
}

function drawMiniGear(ctx, cx, cy, teeth, maxRadius, angle, fillColor, strokeColor) {
  const radius = maxRadius * (0.42 + 0.58 * ((teeth - 12) / 48));
  const toothCount = Math.max(8, Math.round(teeth / 2));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < toothCount; i += 1) {
    const a1 = (i / toothCount) * Math.PI * 2;
    const a2 = ((i + 0.45) / toothCount) * Math.PI * 2;
    const a3 = ((i + 0.55) / toothCount) * Math.PI * 2;
    const a4 = ((i + 0.95) / toothCount) * Math.PI * 2;
    const rOut = radius + 3;
    const rIn = radius - 2.5;
    if (i === 0) ctx.moveTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
    ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    ctx.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
    ctx.lineTo(Math.cos(a4) * rIn, Math.sin(a4) * rIn);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = strokeColor;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, radius * 0.25), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLoadGauge(ctx, x, y, w, h, result) {
  ctx.save();
  const pct = Math.min(1.25, Math.max(0, result.loadFraction));
  const fillColor = result.loadZone === 'overload'
    ? '#dc2626'
    : result.loadZone === 'heavy'
      ? COLORS.output
      : COLORS.success;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  const barX = x + 12;
  const barY = y + h - 18;
  const barW = w - 24;
  const barH = 8;

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  const safeMarkX = barX + barW * (0.5 / 1.25);
  const fillW = Math.min(barW, barW * (pct / 1.25));
  if (fillW > 0) {
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 4);
    ctx.fill();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(safeMarkX, barY - 2);
  ctx.lineTo(safeMarkX, barY + barH + 2);
  ctx.stroke();

  const isNarrow = w < 360;
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 10.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const gaugeText = isNarrow
    ? `ภาระ: ${formatNumber(result.loadFraction * 100, 1)}% (แนะนำ ≤ 50%)`
    : `ภาระต่อมอเตอร์: ${formatNumber(result.loadFraction * 100, 1)}% ของ Stall (แนะนำ ≤ 50%)`;
  ctx.fillText(gaugeText, barX, y + 7);
  ctx.restore();
}

export function renderVexDrivetrain(canvas, state, result, animState) {
  if (!canvas) return;
  const { ctx, width, height } = setupHiDPICanvas(canvas);
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);

  const isNarrow = width < 440;
  drawGrid(ctx, width, height, isNarrow ? 24 : 32);

  const rampRad = (state.rampDeg * Math.PI) / 180;
  const wheelRadius = (result.wheelType === '250mm' ? 28 : 22) * (isNarrow ? 0.8 : 1);
  const chassisW = isNarrow ? 124 : 168;
  const chassisH = isNarrow ? 34 : 44;

  // Anchor ramp pivot cleanly inside viewport even at 25 deg
  const groundY = height - (isNarrow ? 64 : 78);
  const pivotX = width * 0.16;
  const rampLen = width * 0.68;

  // Draw ramp surface & horizontal baseline
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(pivotX - 18, groundY);
  ctx.lineTo(pivotX + rampLen + 20, groundY);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(pivotX, groundY);
  ctx.rotate(-rampRad);

  // Ramp deck
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-14, 0, rampLen + 28, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Moving tile ticks along ramp
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  const tickStart = -((animState?.scrollOffset || 0) % 48);
  for (let tx = tickStart; tx < rampLen; tx += 48) {
    if (tx >= 0) {
      ctx.beginPath();
      ctx.moveTo(tx, 1);
      ctx.lineTo(tx, 10);
      ctx.stroke();
    }
  }

  // Robot placement near center of ramp
  const robotCenterX = rampLen * 0.48;
  const wheelY = -wheelRadius;
  const wheelOffset = chassisW * 0.34;
  const rearWheelX = robotCenterX - wheelOffset;
  const frontWheelX = robotCenterX + wheelOffset;

  // VEX IQ plastic chassis beam
  const beamY = wheelY - chassisH + wheelRadius * 0.25;
  ctx.fillStyle = '#e6edfb';
  ctx.strokeStyle = COLORS.input;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(robotCenterX - chassisW / 2, beamY, chassisW, chassisH, 8);
  ctx.fill();
  ctx.stroke();

  // VEX IQ pitch holes along chassis beam
  ctx.fillStyle = '#cbd5e1';
  const holeStep = isNarrow ? 14 : 18;
  for (let hx = robotCenterX - chassisW / 2 + 14; hx <= robotCenterX + chassisW / 2 - 14; hx += holeStep) {
    ctx.beginPath();
    ctx.arc(hx, beamY + 12, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gear pair inside drivetrain
  const maxGearR = isNarrow ? 15 : 20;
  const driverX = robotCenterX - (isNarrow ? 22 : 30);
  const drivenX = frontWheelX;
  const gearY = beamY + chassisH * 0.62;
  drawMiniGear(ctx, driverX, gearY, result.driverTeeth, maxGearR, animState?.driverAngle || 0, COLORS.inputSoft, COLORS.input);
  drawMiniGear(ctx, drivenX, wheelY, result.drivenTeeth, maxGearR, animState?.wheelAngle || 0, COLORS.outputSoft, COLORS.output);

  // Wheels
  drawSpokedWheel(ctx, rearWheelX, wheelY, wheelRadius, animState?.wheelAngle || 0, COLORS.input, '');
  drawSpokedWheel(ctx, frontWheelX, wheelY, wheelRadius, animState?.wheelAngle || 0, COLORS.output, '');

  // Force vectors: Drive push (forward, upper row) vs Required resistance (backward, lower row)
  const driveArrowLen = Math.min(isNarrow ? 50 : 84, 24 + result.maxPushForceN * 0.7);
  const reqArrowLen = Math.min(isNarrow ? 50 : 84, 16 + result.requiredForceN * 2.2);
  const forceY = beamY - 10;

  drawArrow(ctx, robotCenterX + 8, forceY, robotCenterX + 8 + driveArrowLen, forceY, {
    color: COLORS.input,
    lineWidth: 2.6,
    label: `F_push ${formatNumber(result.maxPushForceN, 1)} N`,
    labelOffset: { x: isNarrow ? 12 : 16, y: -24 },
  });

  if (result.requiredForceN > 0.2) {
    drawArrow(ctx, robotCenterX - 8, forceY, robotCenterX - 8 - reqArrowLen, forceY, {
      color: COLORS.output,
      lineWidth: 2.2,
      label: `F_req ${formatNumber(result.requiredForceN, 1)} N`,
      labelOffset: { x: isNarrow ? -12 : -16, y: -10 },
    });
  }

  // Robot label centered cleanly above chassis without colliding with force vectors
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 11px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${result.driveMotors}M • ${result.driverTeeth}T→${result.drivenTeeth}T • ${result.wheelType}`,
    robotCenterX,
    beamY + (isNarrow ? 11 : 13),
  );

  ctx.restore();

  // Angle arc label when ramp > 0
  if (state.rampDeg > 0) {
    ctx.save();
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(pivotX, groundY, 34, -rampRad, 0);
    ctx.stroke();
    ctx.font = '600 11px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${state.rampDeg}°`, pivotX + 40, groundY - 4);
    ctx.restore();
  }

  // Load gauge bar at bottom
  const gaugeW = Math.min(width - 24, isNarrow ? 280 : 380);
  const gaugeX = Math.max(12, (width - gaugeW) / 2);
  drawLoadGauge(ctx, gaugeX, height - 48, gaugeW, 40, result);

  drawBanner(ctx, width, result);
}
