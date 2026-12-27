// src/labs/torque/renderer.js
// High-DPI Canvas renderer for Wrench Torque (with perpendicular lever arm projection)
// and Balance Beam (with tilting beam, force vectors, and equilibrium halo).
// Safe to import in headless JS environments (no top-level window/document access).

import { COLORS, drawArrow, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';

const TAU = Math.PI * 2;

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

function drawStatusBanner(ctx, width, text, tone = 'neutral') {
  ctx.save();
  const isNarrow = width < 440;
  ctx.font = isNarrow ? '600 11px "IBM Plex Sans Thai Looped", sans-serif' : '600 12.5px "IBM Plex Sans Thai Looped", sans-serif';
  const metrics = ctx.measureText(text);
  const boxW = Math.min(width - 24, metrics.width + 26);
  const boxH = isNarrow ? 24 : 28;
  const boxX = 12;
  const boxY = 10;

  ctx.fillStyle = tone === 'success' ? COLORS.successSoft : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = tone === 'success' ? COLORS.success : COLORS.border;
  ctx.lineWidth = tone === 'success' ? 1.5 : 1;
  drawRoundedBox(ctx, boxX, boxY, boxW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  drawRoundedBox(ctx, boxX, boxY, boxW, boxH, 8);
  ctx.clip();
  ctx.fillStyle = tone === 'success' ? COLORS.success : COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, boxX + 12, boxY + boxH / 2 + 0.5);
  ctx.restore();
  ctx.restore();
}

function drawHexBolt(ctx, cx, cy, radius) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer washer
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.35, 0, TAU);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#94a3b8';
  ctx.stroke();

  // Hexagon bolt head
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    const x = radius * Math.cos(a);
    const y = radius * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#475569';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();

  // Center pin
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, radius * 0.3), 0, TAU);
  ctx.fillStyle = COLORS.output;
  ctx.fill();
  ctx.restore();
}

function drawTorqueArc(ctx, cx, cy, radius, torque, width = 640) {
  if (torque <= 1e-3) return;
  ctx.save();
  ctx.strokeStyle = COLORS.output;
  ctx.fillStyle = COLORS.output;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';

  // Counter-clockwise arc above/left of bolt
  const startAngle = -0.35 * Math.PI;
  const endAngle = -1.15 * Math.PI;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle, true);
  ctx.stroke();

  const tipX = cx + radius * Math.cos(endAngle);
  const tipY = cy + radius * Math.sin(endAngle);
  const tangent = endAngle - Math.PI / 2;
  const headLen = 8;
  const spread = Math.PI / 5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(
    tipX - headLen * Math.cos(tangent - spread),
    tipY - headLen * Math.sin(tangent - spread),
  );
  ctx.lineTo(
    tipX - headLen * Math.cos(tangent + spread),
    tipY - headLen * Math.sin(tangent + spread),
  );
  ctx.closePath();
  ctx.fill();

  const isNarrow = width <= 480;
  ctx.font = isNarrow ? '700 11px "IBM Plex Sans Thai Looped", sans-serif' : '700 12px "IBM Plex Sans Thai Looped", sans-serif';
  const labelText = `τ = ${formatNumber(torque, 1)} N·m`;
  const labelW = ctx.measureText(labelText).width;
  const desiredRightX = cx - radius - 8;

  if (desiredRightX - labelW >= 12) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, desiredRightX, cy);
  } else {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(labelText, 12, Math.max(54, cy - radius - 10));
  }
  ctx.restore();
}

function renderWrenchMode(ctx, width, height, result) {
  const { r, F, thetaDeg, thetaRad, torque, rPerp } = result;
  const isNarrow = width < 440;
  const scale = clampNum(Math.min(width / 640, height / 400), 0.48, 1);

  const px = Math.round(clampNum(width * 0.25, 86, 170));
  const py = Math.round(height * (isNarrow ? 0.58 : 0.54));
  const rightMargin = isNarrow ? 64 : 125;
  const maxArmPx = Math.max(76, Math.min(width - px - rightMargin, 260));
  const minArmPx = Math.round(clampNum(maxArmPx * 0.18, 28, 42));
  const armPx = minArmPx + ((r - 0.2) / 2.8) * (maxArmPx - minArmPx);
  const ax = px + armPx;
  const ay = py;

  // Wrench handle body behind bolt head
  const handleHalfH = isNarrow ? 7 : 9;
  ctx.save();
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  drawRoundedBox(ctx, px, py - handleHalfH, armPx + 14, handleHalfH * 2, handleHalfH);
  ctx.fill();
  ctx.stroke();

  // Wrench jaw collar around pivot
  ctx.beginPath();
  ctx.arc(px, py, isNarrow ? 16 : 20, 0, TAU);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Bolt pivot + CCW torque indicator
  drawHexBolt(ctx, px, py, isNarrow ? 10.5 : 13);
  drawTorqueArc(ctx, px, py, Math.round(clampNum(height * 0.08, 22, 32)), torque, width);

  // Lever arm axis reference line & r label
  ctx.save();
  ctx.strokeStyle = COLORS.muted;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(Math.min(width - 12, ax + (isNarrow ? 34 : 54)), ay);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = isNarrow ? '600 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 12px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`r = ${formatNumber(r, 1)} m`, (px + ax) / 2, py + (isNarrow ? 13 : 16));
  ctx.restore();

  // Force unit vector in canvas coordinates (+x right, -y up)
  const ux = Math.cos(thetaRad);
  const uy = -Math.sin(thetaRad);
  let forcePx = (44 + ((F - 5) / 95) * 68) * scale;
  if (uy < -1e-4) {
    forcePx = Math.min(forcePx, Math.max(20, (ay - 44) / (-uy)));
  }
  if (ux > 1e-4) {
    forcePx = Math.min(forcePx, Math.max(20, (width - 18 - ax) / ux));
  } else if (ux < -1e-4) {
    forcePx = Math.min(forcePx, Math.max(20, (ax - 18) / (-ux)));
  }
  const fx = ax + forcePx * ux;
  const fy = ay + forcePx * uy;

  // Dashed line of action extending both directions through (ax, ay)
  ctx.save();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  const lineSpan = isNarrow ? Math.min(armPx + 36, 130) : Math.max(armPx + 70, 220);
  ctx.beginPath();
  ctx.moveTo(ax - lineSpan * ux, ay - lineSpan * uy);
  ctx.lineTo(ax + lineSpan * ux, ay + lineSpan * uy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Perpendicular foot Q from pivot (px, py) onto line of action:
  // s = -armPx * cos(theta), Q = A + s * u
  const cosT = Math.cos(thetaRad);
  const sinT = Math.sin(thetaRad);
  const qx = px + armPx * sinT * sinT;
  const qy = py + armPx * sinT * cosT;

  // Highlighted cyan perpendicular lever arm r_perp = r * sin(theta)
  ctx.save();
  ctx.strokeStyle = COLORS.accent;
  ctx.fillStyle = COLORS.accent;
  ctx.lineWidth = isNarrow ? 2.6 : 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(qx, qy);
  ctx.stroke();

  // Endpoint marker at foot Q
  ctx.beginPath();
  ctx.arc(qx, qy, isNarrow ? 3.5 : 4.2, 0, TAU);
  ctx.fill();

  // Right-angle square marker at Q inside the angle between QA and F
  if (armPx * sinT > 16) {
    const armLen = Math.hypot(qx - px, qy - py) || 1;
    const nx = (px - qx) / armLen;
    const ny = (py - qy) / armLen;
    const tx = cosT < 0 ? -ux : ux;
    const ty = cosT < 0 ? -uy : uy;
    const sq = isNarrow ? 7 : 9;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(qx + nx * sq, qy + ny * sq);
    ctx.lineTo(qx + nx * sq + tx * sq, qy + ny * sq + ty * sq);
    ctx.lineTo(qx + tx * sq, qy + ty * sq);
    ctx.stroke();
  }

  // Label for r_perp kept clear of the r label, torque arc, and force vector across 15..165 deg.
  const midX = (px + qx) / 2;
  const midY = (py + qy) / 2;
  ctx.font = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 12px "IBM Plex Sans Thai Looped", sans-serif';
  if (Math.abs(thetaDeg - 90) <= 18) {
    ctx.textAlign = 'center';
    if (armPx >= (isNarrow ? 68 : 90)) {
      ctx.textBaseline = 'bottom';
      ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, midX, Math.min(midY, py) - (isNarrow ? 14 : 20));
    } else {
      ctx.textBaseline = 'top';
      ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, midX, py + (isNarrow ? 28 : 36));
    }
  } else if (thetaDeg < 72) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yLabel = Math.min(height - 14, Math.max(midY + 10, py + (isNarrow ? 28 : 38)));
    ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, Math.max(66, midX - 10), yLabel);
  } else {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yLabel = Math.max(46, Math.min(midY - 8, py - (isNarrow ? 18 : 24)));
    ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, Math.max(66, midX - 10), yLabel);
  }
  ctx.restore();

  // Angle arc theta between +x reference and force vector
  ctx.save();
  ctx.strokeStyle = COLORS.input;
  ctx.fillStyle = COLORS.input;
  ctx.lineWidth = 1.6;
  const thetaArcR = isNarrow ? 18 : 24;
  ctx.beginPath();
  ctx.arc(ax, ay, thetaArcR, 0, -thetaRad, true);
  ctx.stroke();

  const labelAngle = -thetaRad / 2;
  ctx.font = isNarrow ? '600 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 11.5px "IBM Plex Sans Thai Looped", sans-serif';
  const thetaLabelX = ax + (thetaArcR + 6) * Math.cos(labelAngle);
  if (thetaLabelX > width - 48) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`θ = ${formatNumber(thetaDeg, 0)}°`, width - 10, ay + (thetaArcR + 6) * Math.sin(labelAngle));
  } else {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `θ = ${formatNumber(thetaDeg, 0)}°`,
      thetaLabelX,
      ay + (thetaArcR + 6) * Math.sin(labelAngle),
    );
  }
  ctx.restore();

  // Force arrow F
  const forceLabelOffsetX = (ux >= 0 && ax <= width - 85) ? 22 : -22;
  drawArrow(ctx, ax, ay, fx, fy, {
    color: COLORS.input,
    lineWidth: isNarrow ? 2.6 : 3.2,
    headLength: isNarrow ? 8 : 11,
    font: isNarrow ? '600 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '600 12px "IBM Plex Sans Thai Looped", sans-serif',
    label: `F = ${formatNumber(F, 0)} N`,
    labelOffset: {
      x: forceLabelOffsetX,
      y: -12,
    },
  });

  // Application point dot
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, 4.5, 0, TAU);
  ctx.fillStyle = COLORS.input;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLORS.paper;
  ctx.stroke();
  ctx.restore();

  drawStatusBanner(
    ctx,
    width,
    `โหมดประแจ (Wrench) • τ = ${formatNumber(torque, 2)} N·m • r⊥ = ${formatNumber(rPerp, 2)} m`,
  );
}

function renderBalanceMode(ctx, width, height, result, animState) {
  const { r1, F1, r2, F2, torqueCCW, torqueCW, netTorque, isBalanced } = result;
  const angleRad = Number.isFinite(Number(animState.angleRad)) ? Number(animState.angleRad) : 0;

  const isNarrow = width < 440;
  const scale = clampNum(Math.min(width / 640, height / 400), 0.48, 1);
  const cx = width / 2;
  const bottomPad = Math.round(clampNum(height * 0.095, 24, 40));
  const groundY = height - bottomPad;
  const fulcrumH = Math.round(clampNum(height * 0.31, 64, 126));
  const fulcrumHalfBase = Math.round(clampNum(width * 0.056, 20, 36));
  const pivotY = groundY - fulcrumH;
  const halfBeamPx = Math.round(clampNum(width * 0.35, 92, 215));
  const pxPerMeter = halfBeamPx / 3.0;

  // Ground line
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(isNarrow ? 16 : 28, groundY);
  ctx.lineTo(width - (isNarrow ? 16 : 28), groundY);
  ctx.stroke();
  ctx.restore();

  // Emerald equilibrium halo when balanced
  if (isBalanced) {
    const haloOuter = Math.round(clampNum(height * 0.23, 48, 92));
    const haloRing = Math.round(haloOuter * 0.48);
    ctx.save();
    const grad = ctx.createRadialGradient(cx, pivotY, 6, cx, pivotY, haloOuter);
    grad.addColorStop(0, 'rgba(5, 150, 105, 0.28)');
    grad.addColorStop(0.65, 'rgba(5, 150, 105, 0.10)');
    grad.addColorStop(1, 'rgba(5, 150, 105, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, pivotY, haloOuter, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = COLORS.success;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cx, pivotY, haloRing, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Fulcrum triangle
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, pivotY);
  ctx.lineTo(cx - fulcrumHalfBase, groundY);
  ctx.lineTo(cx + fulcrumHalfBase, groundY);
  ctx.closePath();
  ctx.fillStyle = isBalanced ? COLORS.successSoft : '#e2e8f0';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = isBalanced ? COLORS.success : '#475569';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Tilted beam (+angleRad is CCW -> canvas rotate by -angleRad)
  const canvasRot = -angleRad;
  ctx.save();
  ctx.translate(cx, pivotY);
  ctx.rotate(canvasRot);

  const beamHalfW = halfBeamPx + (isNarrow ? 10 : 14);
  const beamH = Math.round(clampNum(height * 0.035, 10, 14));
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = isBalanced ? COLORS.success : COLORS.ink;
  ctx.lineWidth = 2.2;
  drawRoundedBox(ctx, -beamHalfW, -beamH / 2, beamHalfW * 2, beamH, 6);
  ctx.fill();
  ctx.stroke();

  // Distance graduation ticks at every 0.5 m
  ctx.strokeStyle = '#94a3b8';
  ctx.fillStyle = COLORS.muted;
  ctx.font = isNarrow ? '600 9px "IBM Plex Sans Thai Looped", sans-serif' : '600 10px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let m = -3; m <= 3; m += 0.5) {
    const tx = m * pxPerMeter;
    const isWhole = Math.abs(m - Math.round(m)) < 1e-6;
    ctx.lineWidth = isWhole ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(tx, -beamH / 2);
    ctx.lineTo(tx, -beamH / 2 + (isWhole ? 6 : 3.5));
    ctx.stroke();
    if (isWhole && m !== 0) {
      ctx.fillText(`${Math.abs(m)}m`, tx, beamH / 2 + 3);
    }
  }

  // Left and right weight blocks sitting on top of the beam
  const drawWeightBlock = (localX, force, strokeColor, fillColor, title) => {
    const size = (20 + ((force - 5) / 95) * 20) * clampNum(scale, 0.55, 1);
    const topY = -beamH / 2 - size;
    ctx.save();
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    drawRoundedBox(ctx, localX - size / 2, topY, size, size, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = strokeColor;
    ctx.font = isNarrow ? '700 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 11px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(title, localX, topY - 3);
    ctx.restore();
  };

  const leftLocalX = -r1 * pxPerMeter;
  const rightLocalX = r2 * pxPerMeter;
  drawWeightBlock(leftLocalX, F1, COLORS.input, COLORS.inputSoft, `F₁=${formatNumber(F1, 0)}N`);
  drawWeightBlock(rightLocalX, F2, COLORS.output, COLORS.outputSoft, `F₂=${formatNumber(F2, 0)}N`);

  // Lever arm distance markers along beam underside
  const drawArmMarker = (endX, label, color) => {
    const y = beamH / 2 + (isNarrow ? 15 : 20);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = isNarrow ? 1.6 : 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(endX, y);
    ctx.moveTo(endX, y - 4);
    ctx.lineTo(endX, y + 4);
    ctx.stroke();

    ctx.font = isNarrow ? '700 9.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 11.5px "IBM Plex Sans Thai Looped", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, endX / 2, y + 3);
    ctx.restore();
  };

  drawArmMarker(leftLocalX, `r₁ = ${formatNumber(r1, 1)} m`, COLORS.input);
  drawArmMarker(rightLocalX, `r₂ = ${formatNumber(r2, 1)} m`, COLORS.output);
  ctx.restore();

  // Center pivot pin
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, pivotY, isNarrow ? 5 : 6.5, 0, TAU);
  ctx.fillStyle = isBalanced ? COLORS.success : COLORS.ink;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.paper;
  ctx.stroke();
  ctx.restore();

  // World-vertical gravity force arrows clamped cleanly above groundY
  const cosR = Math.cos(canvasRot);
  const sinR = Math.sin(canvasRot);
  const leftWorldX = cx + leftLocalX * cosR;
  const leftWorldY = pivotY + leftLocalX * sinR;
  const rightWorldX = cx + rightLocalX * cosR;
  const rightWorldY = pivotY + rightLocalX * sinR;

  const baseArrowLen1 = (26 + ((F1 - 5) / 95) * 44) * scale;
  const baseArrowLen2 = (26 + ((F2 - 5) / 95) * 44) * scale;
  const arrowStartOffset = Math.round(clampNum(beamH * 0.45, 4, 6));
  const arrowFloorY = groundY - Math.round(clampNum(height * 0.03, 6, 12));
  const arrowLen1 = Math.min(baseArrowLen1, Math.max(12, arrowFloorY - (leftWorldY + arrowStartOffset)));
  const arrowLen2 = Math.min(baseArrowLen2, Math.max(12, arrowFloorY - (rightWorldY + arrowStartOffset)));

  drawArrow(ctx, leftWorldX, leftWorldY + arrowStartOffset, leftWorldX, leftWorldY + arrowStartOffset + arrowLen1, {
    color: COLORS.input,
    lineWidth: isNarrow ? 2.2 : 2.6,
    headLength: isNarrow ? 7 : 9,
  });
  drawArrow(ctx, rightWorldX, rightWorldY + arrowStartOffset, rightWorldX, rightWorldY + arrowStartOffset + arrowLen2, {
    color: COLORS.output,
    lineWidth: isNarrow ? 2.2 : 2.6,
    headLength: isNarrow ? 7 : 9,
  });

  // Left & right torque readouts near bottom corners
  ctx.save();
  ctx.font = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 12px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.textBaseline = 'top';
  const readoutY = Math.min(height - 14, groundY + (isNarrow ? 6 : 12));

  ctx.fillStyle = COLORS.input;
  ctx.textAlign = 'left';
  ctx.fillText(
    isNarrow ? `CCW: ${formatNumber(torqueCCW, 1)} N·m` : `ทวนเข็ม (CCW): ${formatNumber(torqueCCW, 1)} N·m`,
    isNarrow ? 12 : 16,
    readoutY,
  );

  ctx.fillStyle = COLORS.output;
  ctx.textAlign = 'right';
  ctx.fillText(
    isNarrow ? `CW: ${formatNumber(torqueCW, 1)} N·m` : `ตามเข็ม (CW): ${formatNumber(torqueCW, 1)} N·m`,
    width - (isNarrow ? 12 : 16),
    readoutY,
  );
  ctx.restore();

  const statusText = isBalanced
    ? `สมดุล (Equilibrium) • |τ_net| = ${formatNumber(Math.abs(netTorque), 2)} ≤ 0.5 N·m`
    : `ไม่สมดุล • τ_net = ${netTorque > 0 ? '+' : ''}${formatNumber(netTorque, 1)} N·m (${netTorque > 0 ? 'เอียงซ้าย' : 'เอียงขวา'})`;
  drawStatusBanner(ctx, width, statusText, isBalanced ? 'success' : 'neutral');
}

/**
 * Renders the torque simulation (wrench or balance beam mode) on a HiDPI Canvas.
 */
export function renderTorqueLab(canvas, state, result, animState = {}) {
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

  if (result?.mode === 'balance') {
    renderBalanceMode(ctx, width, height, result, animState);
  } else {
    renderWrenchMode(ctx, width, height, result);
  }
}
