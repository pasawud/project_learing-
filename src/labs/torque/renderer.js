// src/labs/torque/renderer.js
// High-DPI Canvas renderer for Wrench Torque (with perpendicular lever arm projection)
// and Balance Beam (with tilting beam, force vectors, and equilibrium halo).
// Safe to import in headless JS environments (no top-level window/document access).

import { COLORS, drawArrow, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';

const TAU = Math.PI * 2;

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
  ctx.font = '600 12.5px "IBM Plex Sans Thai", sans-serif';
  const metrics = ctx.measureText(text);
  const boxW = Math.min(width - 24, metrics.width + 26);
  const boxH = 28;
  const boxX = 12;
  const boxY = 10;

  ctx.fillStyle = tone === 'success' ? COLORS.successSoft : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = tone === 'success' ? COLORS.success : COLORS.border;
  ctx.lineWidth = tone === 'success' ? 1.5 : 1;
  drawRoundedBox(ctx, boxX, boxY, boxW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tone === 'success' ? COLORS.success : COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, boxX + 12, boxY + boxH / 2 + 0.5);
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

function drawTorqueArc(ctx, cx, cy, radius, torque) {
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

  ctx.font = '700 12px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`τ = ${formatNumber(torque, 1)} N·m`, cx - radius - 8, cy);
  ctx.restore();
}

function renderWrenchMode(ctx, width, height, result) {
  const { r, F, thetaDeg, thetaRad, torque, rPerp } = result;
  const px = Math.max(104, Math.min(width * 0.25, 170));
  const py = Math.round(height * 0.54);
  const maxArmPx = Math.max(110, Math.min(width - px - 125, 260));
  const armPx = 42 + ((r - 0.2) / 2.8) * (maxArmPx - 42);
  const ax = px + armPx;
  const ay = py;

  // Wrench handle body behind bolt head
  ctx.save();
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  drawRoundedBox(ctx, px, py - 9, armPx + 14, 18, 9);
  ctx.fill();
  ctx.stroke();

  // Wrench jaw collar around pivot
  ctx.beginPath();
  ctx.arc(px, py, 20, 0, TAU);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Bolt pivot + CCW torque indicator
  drawHexBolt(ctx, px, py, 13);
  drawTorqueArc(ctx, px, py, 32, torque);

  // Lever arm axis reference line & r label
  ctx.save();
  ctx.strokeStyle = COLORS.muted;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax + 54, ay);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = '600 12px "IBM Plex Sans Thai", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`r = ${formatNumber(r, 1)} m`, (px + ax) / 2, py + 16);
  ctx.restore();

  // Force unit vector in canvas coordinates (+x right, -y up)
  const ux = Math.cos(thetaRad);
  const uy = -Math.sin(thetaRad);
  const forcePx = 44 + ((F - 5) / 95) * 68;
  const fx = ax + forcePx * ux;
  const fy = ay + forcePx * uy;

  // Dashed line of action extending both directions through (ax, ay)
  ctx.save();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  const lineSpan = Math.max(armPx + 70, 220);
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
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(qx, qy);
  ctx.stroke();

  // Endpoint marker at foot Q
  ctx.beginPath();
  ctx.arc(qx, qy, 4.2, 0, TAU);
  ctx.fill();

  // Right-angle square marker at Q when r_perp is visibly non-zero
  if (armPx * sinT > 16) {
    const armLen = Math.hypot(qx - px, qy - py) || 1;
    const nx = (px - qx) / armLen;
    const ny = (py - qy) / armLen;
    const tx = cosT >= 0 ? -ux : ux;
    const ty = cosT >= 0 ? -uy : uy;
    const sq = 9;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(qx + nx * sq, qy + ny * sq);
    ctx.lineTo(qx + nx * sq + tx * sq, qy + ny * sq + ty * sq);
    ctx.lineTo(qx + tx * sq, qy + ty * sq);
    ctx.stroke();
  }

  // Label for r_perp kept clear of the r label (py + 16), torque arc, and force vector across 15..165 deg.
  const midX = (px + qx) / 2;
  const midY = (py + qy) / 2;
  ctx.font = '700 12px "IBM Plex Sans Thai", sans-serif';
  if (Math.abs(thetaDeg - 90) <= 18) {
    ctx.textAlign = 'center';
    if (armPx >= 90) {
      ctx.textBaseline = 'bottom';
      ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, midX, Math.min(midY, py) - 20);
    } else {
      ctx.textBaseline = 'top';
      ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, midX, py + 36);
    }
  } else if (thetaDeg < 72) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, midX - 14, Math.max(midY + 12, py + 38));
  } else {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`r⊥ = ${formatNumber(rPerp, 2)} m`, midX - 14, Math.min(midY - 8, py - 24));
  }
  ctx.restore();

  // Angle arc theta between +x reference and force vector
  ctx.save();
  ctx.strokeStyle = COLORS.input;
  ctx.fillStyle = COLORS.input;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ax, ay, 24, 0, -thetaRad, true);
  ctx.stroke();

  const labelAngle = -thetaRad / 2;
  ctx.font = '600 11.5px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `θ = ${formatNumber(thetaDeg, 0)}°`,
    ax + 30 * Math.cos(labelAngle),
    ay + 30 * Math.sin(labelAngle),
  );
  ctx.restore();

  // Force arrow F
  drawArrow(ctx, ax, ay, fx, fy, {
    color: COLORS.input,
    lineWidth: 3.2,
    headLength: 11,
    label: `F = ${formatNumber(F, 0)} N`,
    labelOffset: {
      x: ux >= 0 ? 22 : -22,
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

  const cx = width / 2;
  const groundY = height - 42;
  const fulcrumH = Math.max(88, Math.min(112, Math.round(height * 0.28)));
  const fulcrumHalfBase = 36;
  const pivotY = groundY - fulcrumH;
  const halfBeamPx = Math.max(120, Math.min(width * 0.36, 215));
  const pxPerMeter = halfBeamPx / 3.0;

  // Ground line
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, groundY);
  ctx.lineTo(width - 28, groundY);
  ctx.stroke();
  ctx.restore();

  // Emerald equilibrium halo when balanced
  if (isBalanced) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx, pivotY, 8, cx, pivotY, 92);
    grad.addColorStop(0, 'rgba(5, 150, 105, 0.28)');
    grad.addColorStop(0.65, 'rgba(5, 150, 105, 0.10)');
    grad.addColorStop(1, 'rgba(5, 150, 105, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, pivotY, 92, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = COLORS.success;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cx, pivotY, 44, 0, TAU);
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

  const beamHalfW = halfBeamPx + 14;
  const beamH = 14;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = isBalanced ? COLORS.success : COLORS.ink;
  ctx.lineWidth = 2.2;
  drawRoundedBox(ctx, -beamHalfW, -beamH / 2, beamHalfW * 2, beamH, 6);
  ctx.fill();
  ctx.stroke();

  // Distance graduation ticks at every 0.5 m
  ctx.strokeStyle = '#94a3b8';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '600 10px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let m = -3; m <= 3; m += 0.5) {
    const tx = m * pxPerMeter;
    const isWhole = Math.abs(m - Math.round(m)) < 1e-6;
    ctx.lineWidth = isWhole ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(tx, -beamH / 2);
    ctx.lineTo(tx, -beamH / 2 + (isWhole ? 7 : 4));
    ctx.stroke();
    if (isWhole && m !== 0) {
      ctx.fillText(`${Math.abs(m)}m`, tx, beamH / 2 + 4);
    }
  }

  // Left and right weight blocks sitting on top of the beam
  const drawWeightBlock = (localX, force, strokeColor, fillColor, title) => {
    const size = 20 + ((force - 5) / 95) * 20;
    const topY = -beamH / 2 - size;
    ctx.save();
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    drawRoundedBox(ctx, localX - size / 2, topY, size, size, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = strokeColor;
    ctx.font = '700 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(title, localX, topY - 4);
    ctx.restore();
  };

  const leftLocalX = -r1 * pxPerMeter;
  const rightLocalX = r2 * pxPerMeter;
  drawWeightBlock(leftLocalX, F1, COLORS.input, COLORS.inputSoft, `F₁=${formatNumber(F1, 0)}N`);
  drawWeightBlock(rightLocalX, F2, COLORS.output, COLORS.outputSoft, `F₂=${formatNumber(F2, 0)}N`);

  // Lever arm distance markers along beam underside
  const drawArmMarker = (endX, label, color) => {
    const y = beamH / 2 + 20;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(endX, y);
    ctx.moveTo(endX, y - 4);
    ctx.lineTo(endX, y + 4);
    ctx.stroke();

    ctx.font = '700 11.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, endX / 2, y + 4);
    ctx.restore();
  };

  drawArmMarker(leftLocalX, `r₁ = ${formatNumber(r1, 1)} m`, COLORS.input);
  drawArmMarker(rightLocalX, `r₂ = ${formatNumber(r2, 1)} m`, COLORS.output);
  ctx.restore();

  // Center pivot pin
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, pivotY, 6.5, 0, TAU);
  ctx.fillStyle = isBalanced ? COLORS.success : COLORS.ink;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.paper;
  ctx.stroke();
  ctx.restore();

  // World-vertical gravity force arrows at left & right attachment points
  const cosR = Math.cos(canvasRot);
  const sinR = Math.sin(canvasRot);
  const leftWorldX = cx + leftLocalX * cosR;
  const leftWorldY = pivotY + leftLocalX * sinR;
  const rightWorldX = cx + rightLocalX * cosR;
  const rightWorldY = pivotY + rightLocalX * sinR;

  const arrowLen1 = 26 + ((F1 - 5) / 95) * 44;
  const arrowLen2 = 26 + ((F2 - 5) / 95) * 44;

  drawArrow(ctx, leftWorldX, leftWorldY + 6, leftWorldX, leftWorldY + 6 + arrowLen1, {
    color: COLORS.input,
    lineWidth: 2.6,
    headLength: 9,
  });
  drawArrow(ctx, rightWorldX, rightWorldY + 6, rightWorldX, rightWorldY + 6 + arrowLen2, {
    color: COLORS.output,
    lineWidth: 2.6,
    headLength: 9,
  });

  // Left & right torque readouts near bottom corners
  ctx.save();
  ctx.font = '700 12px "IBM Plex Sans Thai", sans-serif';
  ctx.textBaseline = 'top';

  ctx.fillStyle = COLORS.input;
  ctx.textAlign = 'left';
  ctx.fillText(`ทวนเข็ม (CCW): ${formatNumber(torqueCCW, 1)} N·m`, 16, groundY + 12);

  ctx.fillStyle = COLORS.output;
  ctx.textAlign = 'right';
  ctx.fillText(`ตามเข็ม (CW): ${formatNumber(torqueCW, 1)} N·m`, width - 16, groundY + 12);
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
