// src/labs/vex-iq-arm/renderer.js
// HiDPI Canvas renderer for VEX IQ Arm Lift & Rubber Band Counterbalance Lab.

import { COLORS, drawArrow, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';

function drawBanner(ctx, width, result) {
  ctx.save();
  const isNarrow = width < 440;
  let status = isNarrow ? 'ยกไหว' : 'ยกค้างไหว (Safe)';
  let border = COLORS.success;
  if (!result.canHold) {
    status = isNarrow ? 'ค้าง!' : 'มอเตอร์ค้าง! (Stall)';
    border = '#dc2626';
  } else if (result.isOverBanded) {
    status = isNarrow ? 'ตึงเกิน!' : 'ยางตึงเกิน! แขนดีดขึ้นเอง';
    border = COLORS.output;
  } else if (result.motorLoadFraction > 0.5) {
    status = isNarrow ? 'โหลดหนัก' : 'โหลดหนัก (>50% Stall)';
    border = COLORS.output;
  }

  const text = isNarrow
    ? `τg=${formatNumber(result.gravityTorqueNm, 2)} • ยาง=${formatNumber(result.rubberAssistNm, 2)} • ${status}`
    : `τ_g = ${formatNumber(result.gravityTorqueNm, 2)} N·m  •  ยางช่วย ${formatNumber(result.rubberAssistNm, 2)} N·m  •  ${status}`;
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 12.5px "IBM Plex Sans Thai Looped", sans-serif';
  const boxW = Math.min(width - 24, ctx.measureText(text).width + 20);
  const boxH = isNarrow ? 24 : 28;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = border;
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

function drawGearDisc(ctx, cx, cy, radius, teeth, fillColor, strokeColor, pulse = 0) {
  const visualTeeth = Math.max(8, Math.round(teeth / 2));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pulse * 0.04);

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < visualTeeth; i += 1) {
    const a1 = (i / visualTeeth) * Math.PI * 2;
    const a2 = ((i + 0.45) / visualTeeth) * Math.PI * 2;
    const a3 = ((i + 0.55) / visualTeeth) * Math.PI * 2;
    const a4 = ((i + 0.95) / visualTeeth) * Math.PI * 2;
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
  ctx.arc(0, 0, Math.max(3.5, radius * 0.25), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTorqueGauge(ctx, x, y, w, h, result) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  const barX = x + 12;
  const barY = y + h - 17;
  const barW = w - 24;
  const barH = 8;

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  const pct = Math.min(1.25, Math.max(0, result.motorLoadFraction));
  const fillColor = !result.canHold
    ? '#dc2626'
    : result.isOverBanded || result.motorLoadFraction > 0.5
      ? COLORS.output
      : COLORS.success;

  const fillW = Math.min(barW, barW * (pct / 1.25));
  if (fillW > 0) {
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 4);
    ctx.fill();
  }

  const safeMarkX = barX + barW * (0.5 / 1.25);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(safeMarkX, barY - 2);
  ctx.lineTo(safeMarkX, barY + barH + 2);
  ctx.stroke();

  const isNarrow = w < 380;
  ctx.font = isNarrow ? '600 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 10.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const gaugeText = isNarrow
    ? `ภาระ: ${formatNumber(result.motorLoadFraction * 100, 1)}% (${result.armMotors}M • ยาง ${result.rubberBands})`
    : `ภาระมอเตอร์: ${formatNumber(result.motorLoadFraction * 100, 1)}% (${result.armMotors}M • ${result.driverTeeth}T→${result.drivenTeeth}T • ยาง ${result.rubberBands} เส้น)`;
  ctx.fillText(gaugeText, barX, y + 6);
  ctx.restore();
}

export function renderVexArm(canvas, state, result, animState) {
  if (!canvas) return;
  const { ctx, width, height } = setupHiDPICanvas(canvas);
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);

  const isNarrow = width < 440;
  drawGrid(ctx, width, height, isNarrow ? 24 : 32);

  const gaugeTop = height - 48;
  const groundY = height - (isNarrow ? 58 : 70);
  const towerX = Math.round(width * (isNarrow ? 0.24 : 0.26));
  const pivotY = Math.round(height * (isNarrow ? 0.54 : 0.56));
  const towerTopY = Math.max(46, pivotY - (isNarrow ? 52 : 76));

  // Base platform
  ctx.save();
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(towerX - (isNarrow ? 42 : 56), groundY, isNarrow ? 94 : 132, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Upright VEX IQ tower
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(towerX - 10, towerTopY, 20, groundY - towerTopY, 5);
  ctx.fill();
  ctx.stroke();

  // Tower pitch holes
  ctx.fillStyle = '#94a3b8';
  for (let hy = towerTopY + 10; hy < groundY - 8; hy += 14) {
    ctx.beginPath();
    ctx.arc(towerX, hy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Arm length scaled cleanly so 90 deg clears top banner and -20 deg stays above gauge
  const topClearance = isNarrow ? 58 : 66;
  const maxArmPx = Math.max(64, Math.min(width - towerX - (isNarrow ? 44 : 76), pivotY - topClearance));
  const armPx = Math.max(58, maxArmPx * (0.55 + 0.45 * ((result.armPitch - 8) / 12)));
  const rad = (-result.armAngleDeg * Math.PI) / 180;
  const tipX = towerX + armPx * Math.cos(rad);
  const tipY = pivotY + armPx * Math.sin(rad);

  // Horizontal reference & angle arc
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(towerX, pivotY);
  ctx.lineTo(towerX + armPx * 0.72, pivotY);
  ctx.stroke();
  ctx.setLineDash([]);

  if (Math.abs(result.armAngleDeg) > 0.5) {
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(towerX, pivotY, 32, Math.min(0, rad), Math.max(0, rad));
    ctx.stroke();
    ctx.font = '600 10.5px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${result.armAngleDeg}°`, towerX + 38, pivotY + (rad < 0 ? -12 : 12));
  }
  ctx.restore();

  // Stretched VEX IQ rubber band triangle (from tower top pin to mid-arm pin)
  if (result.rubberBands > 0) {
    const anchorY = towerTopY + 10;
    const armAttachDist = armPx * 0.42;
    const attachX = towerX + armAttachDist * Math.cos(rad);
    const attachY = pivotY + armAttachDist * Math.sin(rad);

    ctx.save();
    ctx.strokeStyle = COLORS.output;
    ctx.lineWidth = Math.min(6, 1.5 + result.rubberBands * 0.7);
    ctx.beginPath();
    ctx.moveTo(towerX, anchorY);
    ctx.lineTo(attachX, attachY);
    ctx.stroke();

    ctx.fillStyle = COLORS.output;
    ctx.beginPath();
    ctx.arc(towerX, anchorY, 3.5, 0, Math.PI * 2);
    ctx.arc(attachX, attachY, 3.5, 0, Math.PI * 2);
    ctx.fill();

    const bandMidX = (towerX + attachX) / 2;
    const bandMidY = (anchorY + attachY) / 2 - 10;
    ctx.font = '600 10px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.fillStyle = COLORS.output;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`ยาง ×${result.rubberBands}`, bandMidX, Math.max(42, bandMidY));
    ctx.restore();
  }

  // Meshing driver/driven gear pair at pivot
  const drivenR = isNarrow ? 15 : 20;
  const driverR = drivenR * (result.driverTeeth / result.drivenTeeth);
  const pulse = animState?.pulsePhase || 0;
  drawGearDisc(
    ctx,
    towerX - drivenR - driverR + 2,
    pivotY + 10,
    driverR,
    result.driverTeeth,
    COLORS.inputSoft,
    COLORS.input,
    pulse,
  );
  drawGearDisc(
    ctx,
    towerX,
    pivotY,
    drivenR,
    result.drivenTeeth,
    COLORS.outputSoft,
    COLORS.output,
    -pulse * (result.driverTeeth / result.drivenTeeth),
  );

  // VEX IQ arm beam with pitch holes
  ctx.save();
  ctx.translate(towerX, pivotY);
  ctx.rotate(rad);

  const beamH = isNarrow ? 12 : 14;
  ctx.fillStyle = '#e6edfb';
  ctx.strokeStyle = COLORS.input;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-8, -beamH / 2, armPx + 14, beamH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  const holeCount = Math.min(result.armPitch, 14);
  for (let i = 1; i < holeCount; i += 1) {
    const hx = (i / holeCount) * armPx;
    ctx.beginPath();
    ctx.arc(hx, 0, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Payload block & downward gravity vector
  const boxSize = isNarrow ? 20 : 26;
  ctx.save();
  ctx.fillStyle = '#fdeee3';
  ctx.strokeStyle = COLORS.output;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(tipX - boxSize / 2, tipY - boxSize / 2, boxSize, boxSize, 5);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 9.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.output;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${result.payloadGrams}g`, tipX, tipY);
  ctx.restore();

  const arrowFloor = Math.min(groundY, gaugeTop - 4);
  const maxArrowDown = Math.max(0, arrowFloor - (tipY + boxSize / 2 + 4));
  const gravArrowLen = Math.min(maxArrowDown, 16 + (result.payloadGrams / 500) * 32);
  if (gravArrowLen >= 12) {
    drawArrow(ctx, tipX, tipY + boxSize / 2 + 4, tipX, tipY + boxSize / 2 + 4 + gravArrowLen, {
      color: COLORS.output,
      lineWidth: 2,
      label: '',
    });
  }

  // Torque gauge bar
  const gaugeW = Math.min(width - 24, isNarrow ? 286 : 410);
  const gaugeX = Math.max(12, (width - gaugeW) / 2);
  drawTorqueGauge(ctx, gaugeX, height - 48, gaugeW, 40, result);

  drawBanner(ctx, width, result);
}
