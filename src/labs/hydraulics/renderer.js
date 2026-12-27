// src/labs/hydraulics/renderer.js
// High-DPI Canvas renderer for Pascal's Law U-tube hydraulic press, pistons,
// fluid column shifts, dial pressure gauge, and force/stroke vectors.
// Safe to import in headless JS environments (no top-level window/document access).

import { COLORS, drawArrow, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';

const TAU = Math.PI * 2;
const FONT_LABEL = '600 12px "IBM Plex Sans Thai Looped", sans-serif';
const FONT_BOLD = '700 12.5px "IBM Plex Sans Thai Looped", sans-serif';
const FONT_SMALL = '600 11px "IBM Plex Sans Thai Looped", sans-serif';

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
  const isNarrow = width < 440;
  ctx.font = isNarrow ? FONT_SMALL : FONT_BOLD;
  const leftText = `P = ${formatNumber(result.pressureKPa, 2)} kPa | ขยายแรง ${formatNumber(result.mechanicalAdvantage, 2)}×`;
  const leftMetrics = ctx.measureText(leftText);
  const availW = Math.max(120, width - 24);
  const leftW = Math.min(Math.floor(availW * 0.56), leftMetrics.width + (isNarrow ? 16 : 24));
  const boxH = isNarrow ? 24 : 28;
  const boxY = 10;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  drawRoundedBox(ctx, 12, boxY, leftW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  drawRoundedBox(ctx, 12, boxY, leftW, boxH, 8);
  ctx.clip();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(leftText, isNarrow ? 18 : 24, boxY + boxH / 2 + 0.5);
  ctx.restore();

  // Right fluid badge
  ctx.font = isNarrow ? '600 10px "IBM Plex Sans Thai Looped", sans-serif' : FONT_SMALL;
  const shortFluidName = result.fluidInfo.label.split(' (')[0];
  const fluidText = width < 480 ? shortFluidName : `${shortFluidName} · ρ = ${result.fluidInfo.density} kg/m³`;
  const fluidMetrics = ctx.measureText(fluidText);
  const rightW = Math.max(48, Math.min(availW - leftW - 8, fluidMetrics.width + (isNarrow ? 22 : 28)));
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
  ctx.arc(rightX + (isNarrow ? 10 : 12), boxY + boxH / 2, isNarrow ? 3.5 : 4.5, 0, TAU);
  ctx.fillStyle = result.fluidInfo.color;
  ctx.fill();

  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.fillText(fluidText, rightX + (isNarrow ? 17 : 22), boxY + boxH / 2 + 0.5);
  ctx.restore();
  ctx.restore();
}

function drawPressureGauge(ctx, cx, cy, radius, pressureKPa, cylFloorY, width) {
  ctx.save();

  // Stem connecting gauge seamlessly into bottom fluid manifold (no 2px gap)
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = Math.max(3, Math.round(radius * 0.11));
  ctx.beginPath();
  ctx.moveTo(cx, cy + radius - 2);
  ctx.lineTo(cx, cylFloorY + 1);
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
  ctx.lineWidth = radius >= 28 ? 4 : 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 5, startAng, startAng + sweepAng * 0.7);
  ctx.strokeStyle = COLORS.accent;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 5, startAng + sweepAng * 0.7, startAng + sweepAng);
  ctx.strokeStyle = COLORS.output;
  ctx.stroke();

  // Tick marks
  const tickCount = 8;
  for (let i = 0; i <= tickCount; i += 1) {
    const t = i / tickCount;
    const ang = startAng + t * sweepAng;
    const rOuter = radius - 3;
    const rInner = i % 2 === 0 ? radius - Math.min(11, radius * 0.32) : radius - Math.min(8, radius * 0.24);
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
  const needleLen = Math.max(8, radius - 9);

  ctx.beginPath();
  ctx.moveTo(cx - 4 * Math.cos(needleAng), cy - 4 * Math.sin(needleAng));
  ctx.lineTo(cx + needleLen * Math.cos(needleAng), cy + needleLen * Math.sin(needleAng));
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2.8, radius * 0.11), 0, TAU);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();

  // Gauge caption & numeric pill
  ctx.font = radius < 26 ? '600 9px "IBM Plex Sans Thai Looped", sans-serif' : FONT_SMALL;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ความดัน P', cx, cy + radius * 0.45);

  const readoutText = `${formatNumber(pressureKPa, 1)} kPa`;
  ctx.font = radius < 26 ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : FONT_BOLD;
  const pillH = radius >= 28 ? 20 : 17;
  const pillGap = radius >= 28 ? 22 : 19;
  const pillW = clampNum(ctx.measureText(readoutText).width + 14, 62, Math.max(68, width * 0.34));
  const pillX = clampNum(cx - pillW / 2, 8, width - pillW - 8);
  const pillY = Math.max(38, cy - radius - pillGap);
  ctx.fillStyle = COLORS.accentSoft;
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 1.2;
  drawRoundedBox(ctx, pillX, pillY, pillW, pillH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  drawRoundedBox(ctx, pillX, pillY, pillW, pillH, 6);
  ctx.clip();
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(readoutText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
  ctx.restore();

  ctx.restore();
}

function drawPistonAndLoad(ctx, {
  cx,
  innerW,
  pistonTopY,
  cylTopY,
  cylH,
  color,
  isOutput,
}) {
  const pistonH = Math.round(clampNum(cylH * 0.08, 9, 14));
  const rodW = clampNum(innerW * 0.24, 5, 16);
  const rodLift = Math.round(clampNum(cylH * 0.14, 12, 26));
  const topClear = Math.round(clampNum(cylH * 0.07, 7, 14));
  const rodTopY = Math.min(pistonTopY - rodLift, cylTopY - topClear);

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
  ctx.fillRect(cx - innerW / 2 + 2, pistonTopY + Math.round(pistonH * 0.3), innerW - 4, Math.max(3, Math.round(pistonH * 0.28)));

  // Top plate / handle
  const capW = isOutput ? clampNum(innerW * 0.85, 24, 96) : clampNum(innerW * 1.15, 22, 56);
  const capH = isOutput
    ? Math.round(clampNum(cylH * 0.06, 7, 12))
    : Math.round(clampNum(cylH * 0.05, 6, 9));
  ctx.fillStyle = color;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  drawRoundedBox(ctx, cx - capW / 2, rodTopY - capH, capW, capH, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  return { rodTopY: rodTopY - capH, pistonH };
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

  const wScale = clampNum(width / 640, 0.48, 1);
  const hScale = clampNum(height / 400, 0.5, 1);
  const x1 = width * 0.25;
  const x2 = width * 0.72;
  const w1 = Math.max(12, result.d1 * 4.8 * wScale);
  const w2 = Math.max(16, result.d2 * 4.8 * wScale);

  const pipeH = Math.round(clampNum(height * 0.065, 16, 26));
  const bottomReserve = Math.round(clampNum(height * 0.1, 26, 40));
  const cylFloorY = height - pipeH - bottomReserve;
  const cylTopY = Math.round(clampNum(height * 0.34, 80, 130));
  const cylH = Math.max(40, cylFloorY - cylTopY);
  const neutralY = cylTopY + cylH * 0.5;
  const pistonH = Math.round(clampNum(cylH * 0.08, 9, 14));

  const sf = clampNum(Number(animState?.strokeFactor ?? 1), 0, 1);
  // Keep both pistons inside cylinder walls across desktop and narrow mobile canvases.
  const maxTravelCm = Math.max(result.dx1, result.dx2, 1);
  const maxTravelPx = Math.max(8, Math.min(neutralY - cylTopY - pistonH, cylFloorY - neutralY - 10));
  const strokePxPerCm = Math.min(4.6 * hScale, maxTravelPx / maxTravelCm);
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

  // Left & right pistons (piston head sits above fluid surface: top = fluidY - pistonH)
  const leftCap = drawPistonAndLoad(ctx, {
    cx: x1,
    innerW: w1,
    pistonTopY: fluidLeftY - pistonH,
    cylTopY,
    cylH,
    color: COLORS.input,
    isOutput: false,
  });
  const rightCap = drawPistonAndLoad(ctx, {
    cx: x2,
    innerW: w2,
    pistonTopY: fluidRightY - pistonH,
    cylTopY,
    cylH,
    color: COLORS.output,
    isOutput: true,
  });

  // Center pressure gauge mounted above connecting pipe
  const gaugeRadius = Math.round(clampNum(Math.min(width, height) * 0.09, 20, 36));
  const gaugeMidX = (x1 + w1 / 2 + x2 - w2 / 2) / 2;
  const gaugeX = width < 480
    ? gaugeMidX
    : clampNum((x1 + x2) / 2 - 12, x1 + w1 / 2 + gaugeRadius + 6, x2 - w2 / 2 - gaugeRadius - 6);
  const pillGap = gaugeRadius >= 28 ? 22 : 19;
  const gaugeY = clampNum(
    cylFloorY - Math.round(gaugeRadius * 2.55),
    40 + gaugeRadius + pillGap,
    cylFloorY - gaugeRadius - 10,
  );
  drawPressureGauge(ctx, gaugeX, gaugeY, gaugeRadius, result.pressureKPa, cylFloorY, width);

  const isNarrow = width < 440;
  // Input force vector F1 pointing downward onto left piston cap
  const f1ArrowLen = clampNum((24 + (result.F1 / 200) * 28) * hScale, 16, 52);
  const f1TipY = clampNum(leftCap.rodTopY - 4, 52, height - 40);
  const f1TailY = Math.max(40, f1TipY - f1ArrowLen);
  drawArrow(ctx, x1, f1TailY, x1, f1TipY, {
    color: COLORS.input,
    lineWidth: isNarrow ? 2.6 : 3.2,
    headLength: isNarrow ? 8 : 10,
  });

  ctx.save();
  ctx.font = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : FONT_BOLD;
  ctx.fillStyle = COLORS.input;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`F₁ = ${formatNumber(result.F1, 0)} N`, x1 + (isNarrow ? 10 : 14), (f1TailY + f1TipY) / 2);
  ctx.restore();

  // Output lifting force vector F2 pointing upward from right piston platform
  const f2ArrowLen = clampNum((24 + Math.log10(1 + result.F2 / 25) * 22) * hScale, 16, 54);
  const f2TailY = clampNum(rightCap.rodTopY - 4, 52, height - 40);
  const f2TipY = Math.max(40, f2TailY - f2ArrowLen);
  drawArrow(ctx, x2, f2TailY, x2, f2TipY, {
    color: COLORS.output,
    lineWidth: isNarrow ? 2.8 : 3.4,
    headLength: isNarrow ? 8 : 11,
  });

  ctx.save();
  ctx.font = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : FONT_BOLD;
  ctx.fillStyle = COLORS.output;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`F₂ = ${formatNumber(result.F2, 1)} N`, x2 - (isNarrow ? 10 : 14), (f2TailY + f2TipY) / 2);
  ctx.restore();

  // Stroke displacement labels positioned clear of cylinder walls and canvas edges
  ctx.save();
  ctx.font = isNarrow ? '600 10px "IBM Plex Sans Thai Looped", sans-serif' : FONT_LABEL;
  ctx.fillStyle = COLORS.input;
  ctx.textBaseline = 'middle';
  const leftLabelY = clampNum(neutralY + dx1Px * 0.5, cylTopY + 8, cylFloorY - 8);
  if (x1 - w1 / 2 - 12 >= 76) {
    ctx.textAlign = 'right';
    ctx.fillText(`Δx₁ = ${formatNumber(result.dx1, 1)} cm`, x1 - w1 / 2 - 10, leftLabelY);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(`Δx₁ = ${formatNumber(result.dx1, 1)} cm`, 8, leftLabelY);
  }

  ctx.fillStyle = COLORS.output;
  const rightLabelY = clampNum(neutralY - dx2Px * 0.5, cylTopY + 8, cylFloorY - 8);
  if (width - (x2 + w2 / 2 + 12) >= 84) {
    ctx.textAlign = 'left';
    ctx.fillText(`Δx₂ = ${formatNumber(result.dx2, 2)} cm`, x2 + w2 / 2 + 10, rightLabelY);
  } else {
    ctx.textAlign = 'right';
    ctx.fillText(`Δx₂ = ${formatNumber(result.dx2, 2)} cm`, width - 8, rightLabelY);
  }

  // Diameter labels safely underneath the U-tube
  const diamY = Math.min(height - 10, cylFloorY + pipeH + Math.round(clampNum(height * 0.045, 12, 18)));
  ctx.font = isNarrow ? '600 10.5px "IBM Plex Sans Thai Looped", sans-serif' : FONT_LABEL;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`d₁ = ${formatNumber(result.d1, 1)} cm`, x1, diamY);
  ctx.fillText(`d₂ = ${formatNumber(result.d2, 1)} cm`, x2, diamY);
  ctx.restore();
}
