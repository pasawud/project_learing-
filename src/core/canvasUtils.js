// src/core/canvasUtils.js
// High-DPI Canvas setup, shared semantic colors, and geometric drawing helpers.
// Safe to import in headless JS environments (no top-level window/document access).

export const COLORS = Object.freeze({
  input: '#4f46e5',
  inputSoft: '#eef2ff',
  output: '#ea580c',
  outputSoft: '#fff7ed',
  success: '#059669',
  successSoft: '#ecfdf5',
  accent: '#0284c7',
  accentSoft: '#f0f9ff',
  ink: '#0f172a',
  muted: '#64748b',
  border: '#e2e8f0',
  grid: '#edf2f7',
  paper: '#ffffff',
  bg: '#f8fafc',
});

export function setupHiDPICanvas(canvas, logicalWidth, logicalHeight) {
  const rawDpr = (typeof globalThis !== 'undefined' && Number(globalThis.devicePixelRatio)) || 1;
  const dpr = Math.min(Math.max(rawDpr, 1), 3);

  const width = Math.max(1, Number(logicalWidth) || canvas.clientWidth || 640);
  const height = Math.max(1, Number(logicalHeight) || canvas.clientHeight || 400);

  const targetW = Math.round(width * dpr);
  const targetH = Math.round(height * dpr);
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { ctx, width, height, dpr };
}

export function drawGrid(ctx, w, h, step = 40, opts = {}) {
  const {
    color = COLORS.grid,
    majorEvery = 0,
    majorColor = '#dde6f0',
    lineWidth = 1,
  } = opts;

  const spacing = Math.max(8, Number(step) || 40);
  ctx.save();
  ctx.lineWidth = lineWidth;

  let index = 0;
  for (let x = 0; x <= w; x += spacing, index += 1) {
    const isMajor = majorEvery > 0 && index % majorEvery === 0;
    ctx.strokeStyle = isMajor ? majorColor : color;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }

  index = 0;
  for (let y = 0; y <= h; y += spacing, index += 1) {
    const isMajor = majorEvery > 0 && index % majorEvery === 0;
    ctx.strokeStyle = isMajor ? majorColor : color;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawArrow(ctx, x1, y1, x2, y2, opts = {}) {
  const {
    color = COLORS.ink,
    lineWidth = 2.5,
    headLength = 10,
    headAngle = Math.PI / 6,
    dashed = false,
    dashPattern = [5, 4],
    label = '',
    labelOffset = { x: 0, y: -10 },
    font = '600 12px "IBM Plex Sans Thai", sans-serif',
  } = opts;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (length < 1e-3) {
    ctx.beginPath();
    ctx.arc(x1, y1, Math.max(2, lineWidth), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const angle = Math.atan2(dy, dx);
  const actualHead = Math.min(headLength, length * 0.45);
  const shaftEndX = x2 - actualHead * Math.cos(angle) * 0.7;
  const shaftEndY = y2 - actualHead * Math.sin(angle) * 0.7;

  if (dashed) {
    ctx.setLineDash(dashPattern);
  }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(shaftEndX, shaftEndY);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - actualHead * Math.cos(angle - headAngle),
    y2 - actualHead * Math.sin(angle - headAngle),
  );
  ctx.lineTo(
    x2 - actualHead * Math.cos(angle + headAngle),
    y2 - actualHead * Math.sin(angle + headAngle),
  );
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const mx = (x1 + x2) / 2 + (labelOffset.x ?? 0);
    const my = (y1 + y2) / 2 + (labelOffset.y ?? -10);
    ctx.fillText(label, mx, my);
  }

  ctx.restore();
}
