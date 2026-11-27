// src/labs/hydraulics/renderer.js
// High-DPI Canvas renderer for Pascal's Law U-tube hydraulic press, pistons,
// fluid column shifts, dial pressure gauge, and force/stroke vectors.
// Safe to import in headless JS environments (no top-level window/document access).

import { COLORS, drawArrow, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';

const TAU = Math.PI * 2;
const FONT_LABEL = '600 12px "IBM Plex Sans Thai", sans-serif';
const FONT_BOLD = '700 12.5px "IBM Plex Sans Thai", sans-serif';
const FONT_SMALL = '600 11px "IBM Plex Sans Thai", sans-serif';

function clampNum(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function drawRoundedBox(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function drawTopBar(ctx, width, result) {
  ctx.save();
  ctx.font = FONT_BOLD;
  const leftText = `P = ${formatNumber(result.pressureKPa, 2)} kPa | ขยายแรง ${formatNumber(result.mechanicalAdvantage, 2)}×`;
  const leftMetrics = ctx.measureText(leftText);
  const leftW = Math.min(width - 210, leftMetrics.width + 24);
  const boxH = 28;
  const boxY = 10;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  drawRoundedBox(ctx, 12, boxY, leftW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(leftText, 24, boxY + boxH / 2 + 0.5);

  // Right fluid badge
  ctx.font = FONT_SMALL;
  const shortFluidName = result.fluidInfo.label.split(' (')[0];
  const fluidText = `${shortFluidName} · ρ = ${result.fluidInfo.density} kg/m³`;
  const fluidMetrics = ctx.measureText(fluidText);
  const rightW = Math.min(width - leftW - 36, fluidMetrics.width + 28);
  const rightX = width - 12 - rightW;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = COLORS.border;
  drawRoundedBox(ctx, rightX, boxY, rightW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  drawRoundedBox(ctx, rightX, boxY, rightW, boxH, 8);
  ctx.clip();

  ctx.beginPath();
  ctx.arc(rightX + 12, boxY + boxH / 2, 4.5, 0, TAU);
  ctx.fillStyle = result.fluidInfo.color;
  ctx.fill();

  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.fillText(fluidText, rightX + 22, boxY + boxH / 2 + 0.5);
  ctx.restore();
  ctx.restore();
}

function drawPressureGauge(ctx, cx, cy, radius, pressureKPa) {
  ctx.save();

  // Stem connecting gauge to bottom fluid manifold
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + radius - 2);
  ctx.lineTo(cx, cy + radius + 54);
  ctx.stroke();

  // Outer bezel
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 4, 0, TAU);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#64748b';
  ctx.stroke();

  // Dial face
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();

  const startAng = Math.PI * 0.75;
  const sweepAng = Math.PI * 1.5;

  // Color arc zones
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 6, startAng, startAng + sweepAng * 0.7);
  ctx.strokeStyle = COLORS.accent;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 6, startAng + sweepAng * 0.7, startAng + sweepAng);
  ctx.strokeStyle = COLORS.output;
  ctx.stroke();

  // Tick marks
  const tickCount = 8;
  for (let i = 0; i <= tickCount; i += 1) {
    const t = i / tickCount;
    const ang = startAng + t * sweepAng;
    const rOuter = radius - 3;
    const rInner = i % 2 === 0 ? radius - 11 : radius - 8;
    ctx.beginPath();
    ctx.moveTo(cx + rInner * Math.cos(ang), cy + rInner * Math.sin(ang));
    ctx.lineTo(cx + rOuter * Math.cos(ang), cy + rOuter * Math.sin(ang));
    ctx.lineWidth = i % 2 === 0 ? 1.6 : 1;
    ctx.strokeStyle = '#475569';
    ctx.stroke();
  }

  // Logarithmic/smooth dial mapping over 0..700 kPa so small and large pressures read clearly
  const norm = clampNum(Math.log10(1 + pressureKPa / 8) / Math.log10(1 + 700 / 8), 0, 1);
  const needleAng = startAng + norm * sweepAng;
  const needleLen = radius - 10;

  ctx.beginPath();
  ctx.moveTo(cx - 5 * Math.cos(needleAng), cy - 5 * Math.sin(needleAng));
  ctx.lineTo(cx + needleLen * Math.cos(needleAng), cy + needleLen * Math.sin(needleAng));
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, TAU);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();

  // Gauge caption & numeric pill
  ctx.font = FONT_SMALL;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ความดัน P', cx, cy + radius * 0.45);

  const readoutText = `${formatNumber(pressureKPa, 1)} kPa`;
  const pillW = Math.max(76, ctx.measureText(readoutText).width + 16);
  const pillY = cy - radius - 22;
  ctx.fillStyle = COLORS.accentSoft;
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 1.2;
  drawRoundedBox(ctx, cx - pillW / 2, pillY, pillW, 20, 6);
  ctx.fill();
  ctx.stroke();

  ctx.font = FONT_BOLD;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(readoutText, cx, pillY + 10.5);

  ctx.restore();
}

function drawPistonAndLoad(ctx, {
  cx,
  innerW,
  pistonTopY,
  cylTopY,
  color,
  isOutput,
}) {
  const pistonH = 14;
  const rodW = clampNum(innerW * 0.24, 6, 16);
  const rodTopY = Math.min(pistonTopY - 26, cylTopY - 14);

  ctx.save();
  // Piston rod
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - rodW / 2, rodTopY, rodW, pistonTopY - rodTopY);
  ctx.strokeRect(cx - rodW / 2, rodTopY, rodW, pistonTopY - rodTopY);

  // Piston head
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.8;
  drawRoundedBox(ctx, cx - innerW / 2 + 1, pistonTopY, innerW - 2, pistonH, 3);
  ctx.fill();
  ctx.stroke();

  // Seal band
  ctx.fillStyle = color;
  ctx.fillRect(cx - innerW / 2 + 2, pistonTopY + 4, innerW - 4, 4);

  // Top plate / handle
  const capW = isOutput ? clampNum(innerW * 0.85, 34, 96) : clampNum(innerW * 1.15, 28, 56);
  const capH = isOutput ? 12 : 9;
  ctx.fillStyle = color;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  drawRoundedBox(ctx, cx - capW / 2, rodTopY - capH, capW, capH, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  return { rodTopY: rodTopY - capH };
}

function drawUTube(ctx, {
  x1,
  x2,
  w1,
  w2,
  cylTopY,
  cylFloorY,
  pipeH,
  fluidLeftY,
  fluidRightY,
  fluidInfo,
  strokeFactor,
}) {
  const bottomOuterY = cylFloorY + pipeH;
  const leftInnerL = x1 - w1 / 2;
  const leftInnerR = x1 + w1 / 2;
  const rightInnerL = x2 - w2 / 2;
  const rightInnerR = x2 + w2 / 2;

  ctx.save();

  // Background interior of the U-tube
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.moveTo(leftInnerL, cylTopY);
  ctx.lineTo(leftInnerR, cylTopY);
  ctx.lineTo(leftInnerR, cylFloorY);
  ctx.lineTo(rightInnerL, cylFloorY);
  ctx.lineTo(rightInnerL, cylTopY);
  ctx.lineTo(rightInnerR, cylTopY);
  ctx.lineTo(rightInnerR, bottomOuterY);
  ctx.lineTo(leftInnerL, bottomOuterY);
  ctx.closePath();
  ctx.fill();

  // Clip to U-tube interior and fill fluid
  ctx.save();
  ctx.clip();

  ctx.fillStyle = fluidInfo.color;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(leftInnerL, fluidLeftY);
  ctx.lineTo(leftInnerR, fluidLeftY);
  ctx.lineTo(leftInnerR, cylFloorY);
  ctx.lineTo(rightInnerL, cylFloorY);
  ctx.lineTo(rightInnerL, fluidRightY);
  ctx.lineTo(rightInnerR, fluidRightY);
  ctx.lineTo(rightInnerR, bottomOuterY);
  ctx.lineTo(leftInnerL, bottomOuterY);
  ctx.closePath();
  ctx.fill();

  // Meniscus highlights
  ctx.globalAlpha = 1;
  ctx.strokeStyle = fluidInfo.deepColor;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(leftInnerL, fluidLeftY);
  ctx.lineTo(leftInnerR, fluidLeftY);
  ctx.moveTo(rightInnerL, fluidRightY);
  ctx.lineTo(rightInnerR, fluidRightY);
  ctx.stroke();

  // Flow transmission arrow in bottom pipe when stroke is active
  if (strokeFactor > 0.04) {
    const midY = cylFloorY + pipeH / 2;
    drawArrow(ctx, x1 + 26, midY, x2 - 26, midY, {
      color: 'rgba(255, 255, 255, 0.9)',
      lineWidth: 2,
      headLength: 8,
      dashed: true,
      dashPattern: [6, 5],
    });
  }
  ctx.restore();

  // Outer cylinder walls (open at top)
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(leftInnerL, cylTopY);
  ctx.lineTo(leftInnerL, bottomOuterY);
  ctx.lineTo(rightInnerR, bottomOuterY);
  ctx.lineTo(rightInnerR, cylTopY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(leftInnerR, cylTopY);
  ctx.lineTo(leftInnerR, cylFloorY);
  ctx.lineTo(rightInnerL, cylFloorY);
  ctx.lineTo(rightInnerL, cylTopY);
  ctx.stroke();

  ctx.restore();
}

export function renderHydraulicsLab(canvas, _state, result, animState = {}) {
  if (!canvas) return;
  const { ctx, width, height } = setupHiDPICanvas(
    canvas,
    canvas.clientWidth || 640,
    canvas.clientHeight || 400,
  );
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);
  drawGrid(ctx, width, height, 40, { majorEvery: 2 });

  drawTopBar(ctx, width, result);

  const x1 = width * 0.25;
  const x2 = width * 0.73;
  const w1 = Math.max(14, result.d1 * 4.8);
  const w2 = Math.max(18, result.d2 * 4.8);

  const cylTopY = 128;
  const cylFloorY = height - 66; // 334 on 400px canvas
  const pipeH = 26;
  const neutralY = 232;

  const sf = clampNum(Number(animState?.strokeFactor ?? 1), 0, 1);
  // Keep both pistons inside cylinder walls even at extreme d1=10, d2=6, dx1=10.
  const maxTravelCm = Math.max(result.dx1, result.dx2, 1);
  const strokePxPerCm = Math.min(4.6, 74 / maxTravelCm);
  const dx1Px = result.dx1 * strokePxPerCm * sf;
  const dx2Px = result.dx2 * strokePxPerCm * sf;

  const fluidLeftY = neutralY + dx1Px;
  const fluidRightY = neutralY - dx2Px;

  drawUTube(ctx, {
    x1,
    x2,
    w1,
    w2,
    cylTopY,
    cylFloorY,
    pipeH,
    fluidLeftY,
    fluidRightY,
    fluidInfo: result.fluidInfo,
    strokeFactor: sf,
  });

  // Neutral reference dashed lines
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = COLORS.muted;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1 - w1 / 2 - 10, neutralY);
  ctx.lineTo(x1 + w1 / 2 + 6, neutralY);
  ctx.moveTo(x2 - w2 / 2 - 6, neutralY);
  ctx.lineTo(x2 + w2 / 2 + 10, neutralY);
  ctx.stroke();
  ctx.restore();

  // Left & right pistons (piston head sits above fluid surface: top = fluidY - 14)
  const leftCap = drawPistonAndLoad(ctx, {
    cx: x1,
    innerW: w1,
    pistonTopY: fluidLeftY - 14,
    cylTopY,
    color: COLORS.input,
    isOutput: false,
  });
  const rightCap = drawPistonAndLoad(ctx, {
    cx: x2,
    innerW: w2,
    pistonTopY: fluidRightY - 14,
    cylTopY,
    color: COLORS.output,
    isOutput: true,
  });

  // Center pressure gauge mounted above connecting pipe
  const gaugeX = (x1 + x2) / 2 - 12;
  const gaugeY = cylFloorY - 92;
  drawPressureGauge(ctx, gaugeX, gaugeY, 36, result.pressureKPa);

  // Input force vector F1 pointing downward onto left piston cap
  const f1ArrowLen = clampNum(24 + (result.F1 / 200) * 28, 24, 52);
  const f1TipY = clampNum(leftCap.rodTopY - 4, 72, height - 40);
  const f1TailY = Math.max(46, f1TipY - f1ArrowLen);
  drawArrow(ctx, x1, f1TailY, x1, f1TipY, {
    color: COLORS.input,
    lineWidth: 3.2,
    headLength: 10,
  });

  ctx.save();
  ctx.font = FONT_BOLD;
  ctx.fillStyle = COLORS.input;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`F₁ = ${formatNumber(result.F1, 0)} N`, x1 + 14, (f1TailY + f1TipY) / 2);
  ctx.restore();

  // Output lifting force vector F2 pointing upward from right piston platform
  const f2ArrowLen = clampNum(24 + Math.log10(1 + result.F2 / 25) * 22, 24, 54);
  const f2TailY = clampNum(rightCap.rodTopY - 4, 80, height - 40);
  const f2TipY = Math.max(48, f2TailY - f2ArrowLen);
  drawArrow(ctx, x2, f2TailY, x2, f2TipY, {
    color: COLORS.output,
    lineWidth: 3.4,
    headLength: 11,
  });

  ctx.save();
  ctx.font = FONT_BOLD;
  ctx.fillStyle = COLORS.output;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`F₂ = ${formatNumber(result.F2, 1)} N`, x2 - 14, (f2TailY + f2TipY) / 2);
  ctx.restore();

  // Stroke displacement labels positioned strictly outside cylinder walls
  ctx.save();
  ctx.font = FONT_LABEL;
  ctx.fillStyle = COLORS.input;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const leftLabelX = Math.max(82, x1 - w1 / 2 - 12);
  ctx.fillText(`Δx₁ = ${formatNumber(result.dx1, 1)} cm`, leftLabelX, clampNum(neutralY + dx1Px * 0.5, 130, cylFloorY - 10));

  ctx.fillStyle = COLORS.output;
  ctx.textAlign = 'left';
  const rightLabelX = Math.min(width - 96, x2 + w2 / 2 + 12);
  ctx.fillText(`Δx₂ = ${formatNumber(result.dx2, 2)} cm`, rightLabelX, clampNum(neutralY - dx2Px * 0.5, 130, cylFloorY - 10));

  // Diameter labels safely underneath the U-tube
  const diamY = cylFloorY + pipeH + 18;
  ctx.font = FONT_LABEL;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`d₁ = ${formatNumber(result.d1, 1)} cm`, x1, diamY);
  ctx.fillText(`d₂ = ${formatNumber(result.d2, 1)} cm`, x2, diamY);
  ctx.restore();
}
