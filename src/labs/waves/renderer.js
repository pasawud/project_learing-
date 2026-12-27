// src/labs/waves/renderer.js
// High-DPI Canvas renderer for Damped Simple Pendulum (+ synchronized scrolling theta(t) trace)
// and Transverse Mechanical Wave (wavelength bracket, amplitude marker, 12 SHM particle beads).
// Safe to import in headless JS environments (no top-level window/document access).

import { COLORS, drawArrow, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';
import { GRAVITY_PRESETS, waveDisplacement } from './physics.js';

const TAU = Math.PI * 2;
const TRACE_WINDOW_SEC = 8.0;
const WAVE_SPAN_CM = 240;
const PARTICLE_COUNT = 12;

function drawRoundedBox(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function drawStatusBanner(ctx, width, text, tone = 'neutral') {
  ctx.save();
  const isNarrow = width < 440;
  ctx.font = isNarrow ? '600 11px "IBM Plex Sans Thai Looped", sans-serif' : '600 12px "IBM Plex Sans Thai Looped", sans-serif';
  const metrics = ctx.measureText(text);
  const boxW = Math.min(width - 24, metrics.width + 24);
  const boxH = isNarrow ? 24 : 26;
  const boxX = 12;
  const boxY = 10;

  ctx.fillStyle = tone === 'accent' ? COLORS.accentSoft : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = tone === 'accent' ? COLORS.accent : COLORS.border;
  ctx.lineWidth = 1;
  drawRoundedBox(ctx, boxX, boxY, boxW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  drawRoundedBox(ctx, boxX, boxY, boxW, boxH, 8);
  ctx.clip();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, boxX + 11, boxY + boxH / 2 + 0.5);
  ctx.restore();
  ctx.restore();
}

function getGravityLabel(g) {
  if (Math.abs(g - GRAVITY_PRESETS.earth) < 0.02) return 'โลก (Earth)';
  if (Math.abs(g - GRAVITY_PRESETS.moon) < 0.02) return 'ดวงจันทร์ (Moon)';
  if (Math.abs(g - GRAVITY_PRESETS.mars) < 0.02) return 'ดาวอังคาร (Mars)';
  return 'กำหนดเอง (Custom)';
}

function renderPendulumMode(ctx, width, height, result, animState) {
  const { L, g, theta0Deg, periodSmall, frequency } = result;
  const theta = Number.isFinite(Number(animState.theta)) ? Number(animState.theta) : result.theta0Rad;
  const omega = Number.isFinite(Number(animState.omega)) ? Number(animState.omega) : 0;
  const currentT = Number.isFinite(Number(animState.t)) ? Number(animState.t) : 0;
  const history = Array.isArray(animState.history) && animState.history.length > 0
    ? animState.history
    : [{ t: currentT, theta }];

  // Partition canvas cleanly: upper pendulum stage + lower synchronized theta(t) trace
  const isNarrow = width < 440;
  const plotH = Math.max(54, Math.min(108, Math.round(height * 0.26)));
  const plotBottomMargin = Math.round(Math.max(8, Math.min(14, height * 0.035)));
  const plotY = height - plotH - plotBottomMargin;
  const plotX = Math.max(38, Math.min(52, Math.round(width * 0.14)));
  const plotW = Math.max(120, width - plotX - 16);

  const pivotX = Math.round(width * 0.5);
  const pivotY = Math.round(Math.max(44, Math.min(58, height * 0.145)));
  const bobRadius = Math.round(Math.max(10, Math.min(15, Math.min(width, height) * 0.042)));
  const maxRopePx = Math.max(24, plotY - pivotY - (bobRadius + 22));
  const minRopePx = Math.min(54, maxRopePx * 0.52);
  const lengthNorm = Math.max(0, Math.min(1, (L - 0.5) / 3.5));
  const ropePx = minRopePx + lengthNorm * (maxRopePx - minRopePx);

  // Ceiling mount bar
  ctx.save();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const mountHalf = Math.min(46, Math.round(width * 0.14));
  ctx.beginPath();
  ctx.moveTo(pivotX - mountHalf, pivotY);
  ctx.lineTo(pivotX + mountHalf, pivotY);
  ctx.stroke();

  // Subtle hatch ticks above mount
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#94a3b8';
  for (let x = pivotX - mountHalf + 8; x <= pivotX + mountHalf - 8; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, pivotY);
    ctx.lineTo(x + 6, pivotY - 7);
    ctx.stroke();
  }
  ctx.restore();

  // Vertical equilibrium reference line
  ctx.save();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(pivotX, Math.min(plotY - 22, pivotY + ropePx + 12));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Bob world coordinates (positive theta swings right of vertical)
  const bobX = pivotX + ropePx * Math.sin(theta);
  const bobY = pivotY + ropePx * Math.cos(theta);

  // Angle arc from vertical down (pi/2) to current string angle (pi/2 - theta)
  const thetaDeg = (theta * 180) / Math.PI;
  const arcR = Math.min(38, ropePx * 0.45);
  if (Math.abs(theta) > 0.015) {
    ctx.save();
    ctx.strokeStyle = COLORS.accent;
    ctx.fillStyle = 'rgba(2, 132, 199, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.arc(pivotX, pivotY, arcR, Math.PI / 2, Math.PI / 2 - theta, theta > 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(pivotX, pivotY, arcR, Math.PI / 2, Math.PI / 2 - theta, theta > 0);
    ctx.stroke();
    ctx.restore();
  }

  // String
  ctx.save();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(bobX, bobY);
  ctx.stroke();
  ctx.restore();

  // Pivot pin
  ctx.save();
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 5.5, 0, TAU);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLORS.paper;
  ctx.stroke();
  ctx.restore();

  // Angle label placed clear of vertical dashed line and string
  ctx.save();
  ctx.font = '700 11.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.accent;
  const labelSide = theta >= 0 ? 1 : -1;
  ctx.textAlign = labelSide > 0 ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  const labelAngle = Math.PI / 2 - theta * 0.5;
  const labelR = arcR + 14;
  const angleLabelX = Math.abs(thetaDeg) < 10
    ? pivotX + 18 * labelSide
    : pivotX + labelR * Math.cos(labelAngle) + 6 * labelSide;
  const angleLabelY = pivotY + labelR * Math.sin(labelAngle);
  ctx.fillText(`θ = ${thetaDeg >= 0 ? '+' : ''}${formatNumber(thetaDeg, 1)}°`, angleLabelX, angleLabelY);
  ctx.restore();

  // Tangential velocity vector v_t = L * omega along (+cos(theta), -sin(theta))
  const vTangential = L * omega;
  const vPx = Math.max(-64, Math.min(64, vTangential * 18));
  if (Math.abs(vPx) > 6) {
    const tx = Math.cos(theta);
    const ty = -Math.sin(theta);
    drawArrow(ctx, bobX, bobY, bobX + vPx * tx, bobY + vPx * ty, {
      color: COLORS.output,
      lineWidth: 2.6,
      headLength: 9,
      label: 'v',
      labelOffset: { x: 0, y: -12 },
    });
  }

  // Swinging bob
  ctx.save();
  const grad = ctx.createRadialGradient(bobX - 4, bobY - 4, 2, bobX, bobY, bobRadius);
  grad.addColorStop(0, '#7d9be0');
  grad.addColorStop(1, COLORS.input);
  ctx.beginPath();
  ctx.arc(bobX, bobY, bobRadius, 0, TAU);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();

  ctx.fillStyle = COLORS.paper;
  ctx.font = '700 11px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('m', bobX, bobY + 0.5);
  ctx.restore();

  // Left-side parameter summary card (clear of central swing area and trace graph)
  ctx.save();
  ctx.font = isNarrow ? '600 10px "IBM Plex Sans Thai Looped", sans-serif' : '600 11.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (isNarrow) {
    ctx.fillText(`L = ${formatNumber(L, 1)} m`, 12, 40);
    ctx.fillText(`g = ${formatNumber(g, 2)} m/s²`, 12, 54);
    ctx.fillText(`T = ${formatNumber(periodSmall, 2)} s`, 12, 68);
  } else {
    ctx.fillText(`L = ${formatNumber(L, 1)} m`, 16, 48);
    ctx.fillText(`g = ${formatNumber(g, 2)} m/s² (${getGravityLabel(g)})`, 16, 66);
    ctx.fillText(`T = ${formatNumber(periodSmall, 2)} s  •  f = ${formatNumber(frequency, 2)} Hz`, 16, 84);
  }
  ctx.restore();

  // Synchronized scrolling theta(t) trace box at bottom
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.2;
  drawRoundedBox(ctx, plotX, plotY, plotW, plotH, 8);
  ctx.fill();
  ctx.stroke();

  // Trace title placed cleanly above the plot box (never colliding with +theta0 or curve)
  ctx.font = '700 11.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('กราฟมุมเทียบเวลา θ(t)', plotX + 4, plotY - 4);

  const midY = plotY + plotH / 2;
  const maxAngleDeg = Math.max(5, theta0Deg);
  const ampPlotPx = plotH * 0.36;

  // Equilibrium zero line & +/- theta0 reference lines
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plotX, midY);
  ctx.lineTo(plotX + plotW, midY);
  ctx.stroke();

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#e2e8f0';
  const topGuideY = midY - (theta0Deg / maxAngleDeg) * ampPlotPx;
  const botGuideY = midY + (theta0Deg / maxAngleDeg) * ampPlotPx;
  ctx.beginPath();
  ctx.moveTo(plotX, topGuideY);
  ctx.lineTo(plotX + plotW, topGuideY);
  ctx.moveTo(plotX, botGuideY);
  ctx.lineTo(plotX + plotW, botGuideY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Y-axis tick labels in the left margin outside the plot box
  ctx.font = '600 10px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`+${formatNumber(theta0Deg, 0)}°`, plotX - 6, topGuideY);
  ctx.fillText('0°', plotX - 6, midY);
  ctx.fillText(`-${formatNumber(theta0Deg, 0)}°`, plotX - 6, botGuideY);

  // Clip waveform inside plot area
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX + 1, plotY + 1, plotW - 2, plotH - 2);
  ctx.clip();

  const tEnd = Math.max(TRACE_WINDOW_SEC, currentT);
  const tStart = tEnd - TRACE_WINDOW_SEC;
  const visiblePoints = history.filter((pt) => pt.t >= tStart - 0.1);

  if (visiblePoints.length >= 2) {
    ctx.strokeStyle = COLORS.input;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    visiblePoints.forEach((pt, idx) => {
      const px = plotX + ((pt.t - tStart) / TRACE_WINDOW_SEC) * plotW;
      const deg = (pt.theta * 180) / Math.PI;
      const py = midY - (deg / maxAngleDeg) * ampPlotPx;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  // Current sample dot on trace
  const headX = plotX + ((currentT - tStart) / TRACE_WINDOW_SEC) * plotW;
  const headY = midY - (thetaDeg / maxAngleDeg) * ampPlotPx;
  ctx.beginPath();
  ctx.arc(headX, headY, 4.2, 0, TAU);
  ctx.fillStyle = COLORS.output;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLORS.paper;
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  drawStatusBanner(
    ctx,
    width,
    `โหมดลูกตุ้ม (Pendulum) • T = ${formatNumber(periodSmall, 2)} s • θ = ${formatNumber(thetaDeg, 1)}°`,
  );
}

function renderWaveMode(ctx, width, height, result, animState) {
  const { frequency, amplitude, speed, wavelength, period } = result;
  const waveTime = Number.isFinite(Number(animState.waveTime)) ? Number(animState.waveTime) : 0;

  const isNarrow = width < 440;
  const plotX = Math.max(34, Math.min(52, Math.round(width * 0.12)));
  const plotW = Math.max(160, width - plotX - (isNarrow ? 16 : 24));
  const axisY = Math.round(height * 0.53);
  const maxAmpPx = Math.max(28, Math.min(82, Math.round(height * 0.19)));
  const ampPx = (amplitude / 80) * maxAmpPx;
  const pxPerCm = plotW / WAVE_SPAN_CM;

  // Axis & subtle vertical scale ticks
  ctx.save();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(plotX, axisY);
  ctx.lineTo(plotX + plotW, axisY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Y-axis amplitude reference label on the left
  ctx.font = '600 10.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`+${formatNumber(amplitude, 0)}`, plotX - 8, axisY - ampPx);
  ctx.fillText('0', plotX - 8, axisY);
  ctx.fillText(`-${formatNumber(amplitude, 0)}`, plotX - 8, axisY + ampPx);

  // Soft translucent fill between wave and equilibrium axis
  ctx.fillStyle = 'rgba(2, 132, 199, 0.09)';
  ctx.beginPath();
  ctx.moveTo(plotX, axisY);
  const stepPx = 2;
  for (let dx = 0; dx <= plotW; dx += stepPx) {
    const xCm = dx / pxPerCm;
    const yCm = waveDisplacement(result, xCm, waveTime);
    const py = axisY - (yCm / 80) * maxAmpPx;
    ctx.lineTo(plotX + dx, py);
  }
  ctx.lineTo(plotX + plotW, axisY);
  ctx.closePath();
  ctx.fill();

  // Main transverse sine wave stroke
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let dx = 0; dx <= plotW; dx += stepPx) {
    const xCm = dx / pxPerCm;
    const yCm = waveDisplacement(result, xCm, waveTime);
    const py = axisY - (yCm / 80) * maxAmpPx;
    if (dx === 0) ctx.moveTo(plotX + dx, py);
    else ctx.lineTo(plotX + dx, py);
  }
  ctx.stroke();
  ctx.restore();

  // 12 highlight beads showing vertical-only SHM particle motion
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const xCm = ((i + 0.5) / PARTICLE_COUNT) * WAVE_SPAN_CM;
    const yCm = waveDisplacement(result, xCm, waveTime);
    const bx = plotX + xCm * pxPerCm;
    const by = axisY - (yCm / 80) * maxAmpPx;
    const isTracer = i === 3 || i === 8;

    ctx.save();
    // Vertical SHM guide track
    ctx.strokeStyle = isTracer ? 'rgba(234, 88, 12, 0.38)' : 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = isTracer ? 1.6 : 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(bx, axisY - ampPx);
    ctx.lineTo(bx, axisY + ampPx);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vertical displacement stem from equilibrium
    ctx.strokeStyle = isTracer ? COLORS.output : COLORS.input;
    ctx.lineWidth = isTracer ? 2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(bx, axisY);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Particle bead
    ctx.beginPath();
    ctx.arc(bx, by, isTracer ? 6.2 : 4.5, 0, TAU);
    ctx.fillStyle = isTracer ? COLORS.output : COLORS.input;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = COLORS.paper;
    ctx.stroke();
    ctx.restore();
  }

  // Wavelength (lambda) bracket above the wave (or centered scale segment when needed)
  const bracketY = Math.max(54, axisY - maxAmpPx - (isNarrow ? 12 : 20));
  const phaseShiftCm = (speed * waveTime) % wavelength;
  let crest1Cm = (0.25 * wavelength + phaseShiftCm) % wavelength;
  if (crest1Cm < 0) crest1Cm += wavelength;
  const crest2Cm = crest1Cm + wavelength;

  let trough1Cm = (0.75 * wavelength + phaseShiftCm) % wavelength;
  if (trough1Cm < 0) trough1Cm += wavelength;
  const trough2Cm = trough1Cm + wavelength;

  ctx.save();
  ctx.strokeStyle = COLORS.input;
  ctx.fillStyle = COLORS.input;
  ctx.lineWidth = 2;
  const bracketFont = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 12px "IBM Plex Sans Thai Looped", sans-serif';

  if (wavelength > WAVE_SPAN_CM) {
    // Only show (> สเกลจอ 240 cm) when wavelength actually exceeds WAVE_SPAN_CM
    const x1 = plotX + 14;
    const x2 = plotX + plotW - 14;
    drawArrow(ctx, x1, bracketY, x2, bracketY, {
      color: COLORS.input,
      lineWidth: 2,
      headLength: 8,
      font: bracketFont,
      label: `λ = ${formatNumber(wavelength, 1)} cm (> สเกลจอ ${WAVE_SPAN_CM} cm)`,
      labelOffset: { x: 0, y: -11 },
    });
  } else if (crest2Cm <= WAVE_SPAN_CM + 1) {
    const x1 = plotX + crest1Cm * pxPerCm;
    const x2 = plotX + crest2Cm * pxPerCm;
    ctx.beginPath();
    ctx.moveTo(x1, bracketY + 6);
    ctx.lineTo(x1, bracketY);
    ctx.lineTo(x2, bracketY);
    ctx.lineTo(x2, bracketY + 6);
    ctx.stroke();

    // Faint vertical drops to the two crests
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, bracketY + 6);
    ctx.lineTo(x1, axisY - ampPx);
    ctx.moveTo(x2, bracketY + 6);
    ctx.lineTo(x2, axisY - ampPx);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = bracketFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`λ = ${formatNumber(wavelength, 1)} cm`, (x1 + x2) / 2, bracketY - 3);
  } else if (trough2Cm <= WAVE_SPAN_CM + 1) {
    // Fall back to two troughs when both fit within [0, WAVE_SPAN_CM]
    const x1 = plotX + trough1Cm * pxPerCm;
    const x2 = plotX + trough2Cm * pxPerCm;
    ctx.beginPath();
    ctx.moveTo(x1, bracketY + 6);
    ctx.lineTo(x1, bracketY);
    ctx.lineTo(x2, bracketY);
    ctx.lineTo(x2, bracketY + 6);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(79, 70, 229, 0.28)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, bracketY + 6);
    ctx.lineTo(x1, axisY + ampPx);
    ctx.moveTo(x2, bracketY + 6);
    ctx.lineTo(x2, axisY + ampPx);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = bracketFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`λ = ${formatNumber(wavelength, 1)} cm`, (x1 + x2) / 2, bracketY - 3);
  } else {
    // When wavelength <= 240 cm but neither two crests nor two troughs fit simultaneously,
    // draw a centered horizontal scale segment of length wavelength * pxPerCm.
    const spanPx = wavelength * pxPerCm;
    const x1 = plotX + (plotW - spanPx) / 2;
    const x2 = x1 + spanPx;
    ctx.beginPath();
    ctx.moveTo(x1, bracketY + 5);
    ctx.lineTo(x1, bracketY - 3);
    ctx.moveTo(x1, bracketY + 1);
    ctx.lineTo(x2, bracketY + 1);
    ctx.moveTo(x2, bracketY + 5);
    ctx.lineTo(x2, bracketY - 3);
    ctx.stroke();

    ctx.font = bracketFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`λ = ${formatNumber(wavelength, 1)} cm`, (x1 + x2) / 2, bracketY - 4);
  }
  ctx.restore();

  // Amplitude A marker at a visible extremum (trough preferred to stay clear of top lambda bracket)
  let bestXCm = WAVE_SPAN_CM * 0.5;
  let bestAbsY = -1;
  let bestYCm = 0;
  for (let x = 20; x <= WAVE_SPAN_CM - 20; x += 2) {
    const yVal = waveDisplacement(result, x, waveTime);
    const absY = Math.abs(yVal);
    // Prefer negative y (trough below axis) when tied, to stay clear of the top wavelength bracket
    const score = absY + (yVal < 0 ? 0.5 : 0);
    if (score > bestAbsY) {
      bestAbsY = score;
      bestXCm = x;
      bestYCm = yVal;
    }
  }
  const markerX = plotX + bestXCm * pxPerCm;
  const markerEndY = axisY - (bestYCm / 80) * maxAmpPx;

  ctx.save();

  ctx.strokeStyle = COLORS.output;
  ctx.fillStyle = COLORS.output;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(markerX, axisY);
  ctx.lineTo(markerX, markerEndY);
  ctx.moveTo(markerX - 5, axisY);
  ctx.lineTo(markerX + 5, axisY);
  ctx.moveTo(markerX - 5, markerEndY);
  ctx.lineTo(markerX + 5, markerEndY);
  ctx.stroke();

  ctx.font = '700 12px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.textAlign = markerX > plotX + plotW - 85 ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  const textOffsetX = markerX > plotX + plotW - 85 ? -8 : 8;
  ctx.fillText(`A = ${formatNumber(amplitude, 0)} cm`, markerX + textOffsetX, (axisY + markerEndY) / 2);
  ctx.restore();

  // Wave propagation direction arrow (bottom right above footer)
  const footerY = height - (isNarrow ? 14 : 22);
  const arrowRightX = width - (isNarrow ? 16 : 30);
  const arrowLeftX = Math.max(plotX + 40, arrowRightX - (isNarrow ? 92 : 124));
  drawArrow(ctx, arrowLeftX, footerY - (isNarrow ? 20 : 26), arrowRightX, footerY - (isNarrow ? 20 : 26), {
    color: COLORS.accent,
    lineWidth: isNarrow ? 2.2 : 2.6,
    headLength: isNarrow ? 7 : 9,
    font: isNarrow ? '600 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 12px "IBM Plex Sans Thai Looped", sans-serif',
    label: `v = ${formatNumber(speed, 0)} cm/s`,
    labelOffset: { x: 0, y: isNarrow ? -10 : -12 },
  });

  // Bottom x-scale & explanatory legend
  ctx.save();
  ctx.font = isNarrow ? '600 10px "IBM Plex Sans Thai Looped", sans-serif' : '600 11.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const footerText = isNarrow
    ? 'จุด = อนุภาคสั่นขึ้น-ลง (SHM) • คลื่นส่งพลังงานไปขวา'
    : 'จุดสีส้ม/น้ำเงิน = อนุภาคตัวกลางสั่นขึ้น-ลง (SHM) • คลื่นส่งผ่านพลังงานไปทางขวา';
  ctx.fillText(footerText, isNarrow ? 12 : 16, footerY);
  ctx.restore();

  drawStatusBanner(
    ctx,
    width,
    `โหมดคลื่น (Wave) • λ = ${formatNumber(wavelength, 1)} cm • f = ${formatNumber(frequency, 1)} Hz • T = ${formatNumber(period, 2)} s`,
    'accent',
  );
}

/**
 * Renders the Waves & Pendulum simulation on a HiDPI Canvas.
 */
export function renderWavesLab(canvas, _state, result, animState = {}) {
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
  drawGrid(ctx, width, height, 32);

  if (result?.mode === 'wave') {
    renderWaveMode(ctx, width, height, result, animState);
  } else {
    renderPendulumMode(ctx, width, height, result, animState);
  }
}
