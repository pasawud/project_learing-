// src/labs/gears/renderer.js
// High-DPI Canvas renderer for meshing spur gear trains with exact pitch-point phase alignment.
// Safe to import in headless JS environments (no top-level window/document access).

import { COLORS, drawGrid, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { formatNumber } from '../../core/mathRender.js';

const TAU = Math.PI * 2;

/**
 * Draws a single spur gear with involute-inspired trapezoidal teeth centered at (cx, cy).
 * Tooth #0 is centered on local angle 0; valleys sit at (k + 0.5) * (2*PI / teeth).
 */
function drawSpurGear(ctx, {
  cx,
  cy,
  teeth,
  modulePx,
  rotationRad,
  strokeColor,
  fillColor,
  hubColor,
}) {
  const pitchR = (modulePx * teeth) / 2;
  const addendum = modulePx * 0.82;
  const dedendum = modulePx * 1.02;
  const outerR = pitchR + addendum;
  const rootR = Math.max(6, pitchR - dedendum);

  const pitchAngle = TAU / teeth;
  const rootHalf = pitchAngle * 0.29;
  const pitchHalf = pitchAngle * 0.23;
  const tipHalf = pitchAngle * 0.14;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotationRad);

  // Gear perimeter path
  ctx.beginPath();
  for (let i = 0; i < teeth; i += 1) {
    const base = i * pitchAngle;
    const aRootStart = base - rootHalf;
    const aPitchStart = base - pitchHalf;
    const aTipStart = base - tipHalf;
    const aTipEnd = base + tipHalf;
    const aPitchEnd = base + pitchHalf;
    const aRootEnd = base + rootHalf;

    const sx = rootR * Math.cos(aRootStart);
    const sy = rootR * Math.sin(aRootStart);
    if (i === 0) {
      ctx.moveTo(sx, sy);
    } else {
      ctx.lineTo(sx, sy);
    }

    ctx.lineTo(pitchR * Math.cos(aPitchStart), pitchR * Math.sin(aPitchStart));
    ctx.lineTo(outerR * Math.cos(aTipStart), outerR * Math.sin(aTipStart));
    ctx.lineTo(outerR * Math.cos(aTipEnd), outerR * Math.sin(aTipEnd));
    ctx.lineTo(pitchR * Math.cos(aPitchEnd), pitchR * Math.sin(aPitchEnd));
    ctx.lineTo(rootR * Math.cos(aRootEnd), rootR * Math.sin(aRootEnd));
  }
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = strokeColor;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Web/spokes cutouts for larger gears so rotation is visually unmistakable
  const hubR = Math.max(7, Math.min(rootR * 0.34, 22));
  const rimInnerR = rootR * 0.78;
  if (rimInnerR - hubR > 10) {
    ctx.save();
    ctx.fillStyle = COLORS.paper;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.4;
    const holeCount = teeth >= 28 ? 6 : 4;
    const holeMidR = (rimInnerR + hubR) * 0.52;
    const holeR = Math.min((rimInnerR - hubR) * 0.34, (holeMidR * Math.PI) / (holeCount * 1.6));
    if (holeR >= 3.5) {
      for (let h = 0; h < holeCount; h += 1) {
        const ha = (h * TAU) / holeCount;
        ctx.beginPath();
        ctx.arc(holeMidR * Math.cos(ha), holeMidR * Math.sin(ha), holeR, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Reference spoke marker at local angle 0 to make angular velocity readable
  ctx.beginPath();
  ctx.moveTo(hubR * 0.7, 0);
  ctx.lineTo(rootR * 0.9, 0);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  // Pitch circle (dashed)
  ctx.beginPath();
  ctx.setLineDash([4, 4]);
  ctx.arc(0, 0, pitchR, 0, TAU);
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = strokeColor;
  ctx.globalAlpha = 0.45;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Center hub & shaft pin
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, TAU);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, hubR * 0.42), 0, TAU);
  ctx.fillStyle = hubColor;
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a curved rotation direction arrow outside the gear's upper arc.
 * Canvas uses +angle clockwise, while positive omega rotates CCW (canvas angle decreases).
 */
function drawDirectionArc(ctx, cx, cy, radius, omega, color) {
  if (Math.abs(omega) < 1e-3) return;

  const isCCW = omega > 0;
  const arcR = radius + 12;
  const startAngle = isCCW ? -0.28 * Math.PI : -0.72 * Math.PI;
  const endAngle = isCCW ? -0.72 * Math.PI : -0.28 * Math.PI;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.arc(cx, cy, arcR, startAngle, endAngle, isCCW);
  ctx.stroke();

  // Tangent direction at endAngle
  const tipX = cx + arcR * Math.cos(endAngle);
  const tipY = cy + arcR * Math.sin(endAngle);
  const tangentAngle = endAngle + (isCCW ? -Math.PI / 2 : Math.PI / 2);
  const headLen = 8;
  const spread = Math.PI / 5;

  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(
    tipX - headLen * Math.cos(tangentAngle - spread),
    tipY - headLen * Math.sin(tangentAngle - spread),
  );
  ctx.lineTo(
    tipX - headLen * Math.cos(tangentAngle + spread),
    tipY - headLen * Math.sin(tangentAngle + spread),
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGearLabel(ctx, { cx, bottomY, title, teeth, omega, torque, color, width = 640, height = 400, compact = false }) {
  ctx.save();
  const isNarrow = width < 440 || compact;
  ctx.textBaseline = 'top';

  ctx.font = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 12px "IBM Plex Sans Thai Looped", sans-serif';
  const line1 = `${title} (${teeth} ฟัน)`;
  ctx.font = isNarrow ? '600 10px "IBM Plex Sans Thai Looped", sans-serif' : '600 11.5px "IBM Plex Sans Thai Looped", sans-serif';
  const rpmSign = omega > 0 ? '+' : '';
  const rpmText = `${rpmSign}${formatNumber(omega, 1)} RPM`;
  const torqueText = Number.isFinite(torque) ? ` • ${formatNumber(torque, 1)} N·m` : '';
  const line2 = `${rpmText}${torqueText}`;

  const halfW = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) / 2;
  const clampedX = Math.max(halfW + 6, Math.min(width - halfW - 6, cx));
  const maxLabelY = height - (isNarrow ? 28 : 34);
  const clampedY = Math.max(40, Math.min(maxLabelY, bottomY));

  ctx.textAlign = 'center';
  ctx.font = isNarrow ? '700 10.5px "IBM Plex Sans Thai Looped", sans-serif' : '700 12px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(line1, clampedX, clampedY);

  ctx.font = isNarrow ? '600 10px "IBM Plex Sans Thai Looped", sans-serif' : '600 11.5px "IBM Plex Sans Thai Looped", sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(line2, clampedX, clampedY + (isNarrow ? 13 : 16));
  ctx.restore();
}

function drawStatusBanner(ctx, width, result) {
  ctx.save();
  const text = `อัตราทด i = ${formatNumber(result.ratio, 2)} : 1  •  ${result.directionLabel}`;
  const isNarrow = width < 440;
  ctx.font = isNarrow ? '600 11px "IBM Plex Sans Thai Looped", sans-serif' : '600 12.5px "IBM Plex Sans Thai Looped", sans-serif';
  const metrics = ctx.measureText(text);
  const boxW = Math.min(width - 24, metrics.width + 24);
  const boxH = isNarrow ? 24 : 28;
  const boxX = 12;
  const boxY = 10;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(boxX, boxY, boxW, boxH, 8);
  } else {
    ctx.rect(boxX, boxY, boxW, boxH);
  }
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(boxX, boxY, boxW, boxH, 8);
  } else {
    ctx.rect(boxX, boxY, boxW, boxH);
  }
  ctx.clip();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, boxX + 12, boxY + boxH / 2 + 0.5);
  ctx.restore();
  ctx.restore();
}

function drawPitchMarker(ctx, x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, TAU);
  ctx.fillStyle = COLORS.success;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLORS.paper;
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders the complete gear train simulation onto a responsive HiDPI Canvas.
 */
export function renderGearTrain(canvas, state, result, animState = {}) {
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

  const isIdler = result.mode === '3-gear-idler';
  const n1 = result.N1;
  const nIdler = result.NIdler;
  const n2 = result.N2;

  const totalTeethSpan = isIdler ? (n1 + nIdler + n2) : (n1 + n2);
  const maxTeethHeight = isIdler ? Math.max(n1, nIdler, n2) : Math.max(n1, n2);

  const isNarrow = width < 440;
  const padX = isNarrow ? 22 : 36;
  const topReserve = Math.max(48, Math.round(height * 0.155));
  const bottomReserve = Math.max(44, Math.round(height * 0.145));
  const availW = Math.max(120, width - padX * 2);
  const availH = Math.max(80, height - topReserve - bottomReserve);

  // Span includes ~2.2 * module margin horizontally and vertically for teeth & direction arcs
  const mFitX = availW / (totalTeethSpan + 2.2);
  const mFitY = availH / (maxTeethHeight + 2.6);
  const modulePx = Math.max(1.2, Math.min(mFitX, mFitY, 13.5));

  const r1 = (modulePx * n1) / 2;
  const rIdler = (modulePx * nIdler) / 2;
  const r2 = (modulePx * n2) / 2;
  const addendum = modulePx * 0.82;

  const pitchSpan = 2 * r1 + (isIdler ? 2 * rIdler : 0) + 2 * r2;
  const leftPitchX = (width - pitchSpan) / 2;
  const cy = topReserve + availH / 2;

  const x1 = leftPitchX + r1;
  const xIdler = isIdler ? x1 + r1 + rIdler : 0;
  const x2 = isIdler ? xIdler + rIdler + r2 : x1 + r1 + r2;

  // Derive exact meshing rotation angles from master driver phase phi1.
  // Tooth #0 on Driver sits at local angle 0 (pointing right at phi1=0).
  const phi1 = Number.isFinite(Number(animState.phi1)) ? Number(animState.phi1) : 0;
  const rot1 = -phi1;

  if (isIdler) {
    // Idler valley at local PI/nIdler aligns with left contact point (PI) at phi1=0.
    const rotIdler = (Math.PI - Math.PI / nIdler) + (n1 / nIdler) * phi1;
    // Driven gear matches Idler's right contact point parity (tooth if nIdler is even, valley if odd).
    const idlerParityOffset = nIdler % 2 === 0 ? 0 : (Math.PI / n2);
    const rot2 = (Math.PI - idlerParityOffset) - (n1 / n2) * phi1;

    drawSpurGear(ctx, {
      cx: x1,
      cy,
      teeth: n1,
      modulePx,
      rotationRad: rot1,
      strokeColor: COLORS.input,
      fillColor: COLORS.inputSoft,
      hubColor: COLORS.input,
    });
    drawSpurGear(ctx, {
      cx: xIdler,
      cy,
      teeth: nIdler,
      modulePx,
      rotationRad: rotIdler,
      strokeColor: COLORS.accent,
      fillColor: COLORS.accentSoft,
      hubColor: COLORS.accent,
    });
    drawSpurGear(ctx, {
      cx: x2,
      cy,
      teeth: n2,
      modulePx,
      rotationRad: rot2,
      strokeColor: COLORS.output,
      fillColor: COLORS.outputSoft,
      hubColor: COLORS.output,
    });

    drawPitchMarker(ctx, x1 + r1, cy);
    drawPitchMarker(ctx, xIdler + rIdler, cy);

    drawDirectionArc(ctx, x1, cy, r1 + addendum, result.omega1, COLORS.input);
    drawDirectionArc(ctx, xIdler, cy, rIdler + addendum, result.omegaIdler, COLORS.accent);
    drawDirectionArc(ctx, x2, cy, r2 + addendum, result.omega2, COLORS.output);

    const maxBottomY = height - (isNarrow ? 28 : 34);
    let labelTop = Math.min(maxBottomY, cy + Math.max(r1, rIdler, r2) + addendum + 10);
    const adjacentClose = (xIdler - x1) < 125 || (x2 - xIdler) < 125;
    let idlerBottomY = labelTop;

    if (adjacentClose) {
      const idlerArcClear = Math.abs(result.omegaIdler) >= 1e-3 ? 18 : 6;
      const idlerLabelH = isNarrow ? 28 : 34;
      const idlerAboveY = cy - rIdler - addendum - idlerArcClear - idlerLabelH;
      if (idlerAboveY >= 40) {
        idlerBottomY = idlerAboveY;
      } else {
        const staggerStep = isNarrow ? 26 : 32;
        labelTop = Math.min(labelTop, maxBottomY - staggerStep);
        idlerBottomY = labelTop + staggerStep;
      }
    }

    drawGearLabel(ctx, {
      cx: x1,
      bottomY: labelTop,
      title: 'ต้นกำลัง N₁',
      teeth: n1,
      omega: result.omega1,
      torque: result.torque1,
      color: COLORS.input,
      width,
      height,
      compact: adjacentClose,
    });
    drawGearLabel(ctx, {
      cx: xIdler,
      bottomY: idlerBottomY,
      title: 'เฟืองกลาง',
      teeth: nIdler,
      omega: result.omegaIdler,
      torque: null,
      color: COLORS.accent,
      width,
      height,
      compact: adjacentClose,
    });
    drawGearLabel(ctx, {
      cx: x2,
      bottomY: labelTop,
      title: 'เฟืองตาม N₂',
      teeth: n2,
      omega: result.omega2,
      torque: result.torque2,
      color: COLORS.output,
      width,
      height,
      compact: adjacentClose,
    });
  } else {
    // 2-gear mode: Driven valley at local PI/n2 aligns with left contact point (PI) at phi1=0.
    const rot2 = (Math.PI - Math.PI / n2) + (n1 / n2) * phi1;

    drawSpurGear(ctx, {
      cx: x1,
      cy,
      teeth: n1,
      modulePx,
      rotationRad: rot1,
      strokeColor: COLORS.input,
      fillColor: COLORS.inputSoft,
      hubColor: COLORS.input,
    });
    drawSpurGear(ctx, {
      cx: x2,
      cy,
      teeth: n2,
      modulePx,
      rotationRad: rot2,
      strokeColor: COLORS.output,
      fillColor: COLORS.outputSoft,
      hubColor: COLORS.output,
    });

    drawPitchMarker(ctx, x1 + r1, cy);

    drawDirectionArc(ctx, x1, cy, r1 + addendum, result.omega1, COLORS.input);
    drawDirectionArc(ctx, x2, cy, r2 + addendum, result.omega2, COLORS.output);

    const maxBottomY = height - (isNarrow ? 28 : 34);
    const labelTop = Math.min(maxBottomY, cy + Math.max(r1, r2) + addendum + 10);
    const pairClose = (x2 - x1) < 125;
    drawGearLabel(ctx, {
      cx: x1,
      bottomY: labelTop,
      title: 'เฟืองต้นกำลัง N₁',
      teeth: n1,
      omega: result.omega1,
      torque: result.torque1,
      color: COLORS.input,
      width,
      height,
      compact: pairClose,
    });
    drawGearLabel(ctx, {
      cx: x2,
      bottomY: labelTop,
      title: 'เฟืองตาม N₂',
      teeth: n2,
      omega: result.omega2,
      torque: result.torque2,
      color: COLORS.output,
      width,
      height,
      compact: pairClose,
    });
  }

  drawStatusBanner(ctx, width, result);
}
