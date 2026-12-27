import { COLORS, drawGrid, drawText, setupHiDPICanvas } from '../../core/canvasUtils.js';
import { gateOutput } from './physics.js';

const ON = '#f5b700';
const OFF = '#b9c7bf';

function line(ctx, on, pts) {
  ctx.strokeStyle = on ? ON : OFF;
  ctx.lineWidth = on ? 6 : 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function bitDot(ctx, x, y, r, bit) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = bit ? ON : COLORS.paper;
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, String(bit), x, y + 1, { size: r * 1.05, weight: 700 });
}

// Standard distinctive-shape gate symbols, drawn in a unit-height box.
function gateShape(ctx, gate, x, y, s) {
  const inverted = gate === 'nand' || gate === 'nor';
  ctx.beginPath();
  if (gate === 'and' || gate === 'nand') {
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s, y - s);
    ctx.arc(x + s, y, s, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x, y + s);
    ctx.closePath();
  } else {
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x + s * 1.35, y - s, x + s * 2, y);
    ctx.quadraticCurveTo(x + s * 1.35, y + s, x, y + s);
    ctx.quadraticCurveTo(x + s * 0.5, y, x, y - s);
  }
  ctx.fillStyle = COLORS.inputSoft;
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (gate === 'xor') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.22, y - s);
    ctx.quadraticCurveTo(x + s * 0.28, y, x - s * 0.22, y + s);
    ctx.stroke();
  }
  if (inverted) {
    ctx.beginPath();
    ctx.arc(x + s * 2 + 8, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.paper;
    ctx.fill();
    ctx.stroke();
  }
  drawText(ctx, gate.toUpperCase(), x + s * 0.98, y, { size: s * 0.42, weight: 700 });
}

function renderGate(ctx, w, h, r) {
  const small = w < 480;
  const s = Math.min(w * 0.085, h * 0.16);
  const y = h * 0.42;
  const gx = w * 0.23;
  const dot = small ? 14 : 19;
  const ax = w * 0.07;
  const ox = w * 0.55;
  line(ctx, r.a, [[ax, y - s * 0.5], [gx + s * 0.2, y - s * 0.5]]);
  line(ctx, r.b, [[ax, y + s * 0.5], [gx + s * 0.2, y + s * 0.5]]);
  line(ctx, r.out, [[gx + s * 2, y], [ox, y]]);
  gateShape(ctx, r.gate, gx, y, s);
  const spread = Math.max(s * 0.5, dot + 3);
  bitDot(ctx, ax, y - spread, dot, r.a);
  bitDot(ctx, ax, y + spread, dot, r.b);
  bitDot(ctx, ox, y, dot * 1.25, r.out);
  drawText(ctx, 'A', ax, y - spread - dot - 11, { size: 14, weight: 700 });
  drawText(ctx, 'B', ax, y + spread + dot + 12, { size: 14, weight: 700 });
  drawText(ctx, r.out ? 'ไฟติด' : 'ไฟดับ', ox, y + dot * 1.25 + 17, { size: small ? 12 : 15, weight: 700 });

  // Truth table with the live row marked.
  const tx = w * 0.67;
  const tw = w * 0.28;
  const rowH = h * 0.115;
  const ty = y - rowH * 2.5;
  ['A', 'B', 'ออก'].forEach((t, i) => drawText(ctx, t, tx + tw * (i + 0.5) / 3, ty + rowH / 2, { size: small ? 11 : 14, weight: 700 }));
  [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b], n) => {
    const top = ty + rowH * (n + 1);
    if (a === r.a && b === r.b) {
      ctx.fillStyle = '#ffeeb0';
      ctx.fillRect(tx, top, tw, rowH);
    }
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, top);
    ctx.lineTo(tx + tw, top);
    ctx.stroke();
    [a, b, gateOutput(r.gate, a, b)].forEach((v, i) => drawText(ctx, String(v), tx + tw * (i + 0.5) / 3, top + rowH / 2, {
      size: small ? 13 : 16, weight: i === 2 ? 700 : 500,
    }));
  });
}

function renderAdder(ctx, w, h, r) {
  const small = w < 480;
  const cols = 5;
  const x0 = w * 0.17;
  const step = (w * 0.79) / cols;
  const cx = (i) => x0 + step * (cols - 1 - i) + step / 2; // bit 0 on the right
  const box = Math.min(step * 0.62, h * 0.17);
  const dot = small ? 11 : 15;
  const yx = h * 0.17;
  const yy = yx + dot * 2.4;
  const yBox = h * 0.55;
  const yOut = h * 0.83;
  const label = { size: small ? 11 : 14, align: 'left', weight: 700 };

  for (const b of r.bits) {
    const x = cx(b.i);
    line(ctx, b.x, [[x - box * 0.25, yx], [x - box * 0.25, yBox - box / 2]]);
    line(ctx, b.y, [[x + box * 0.25, yy], [x + box * 0.25, yBox - box / 2]]);
    line(ctx, b.sum, [[x, yBox + box / 2], [x, yOut]]);
    if (b.i < 3) line(ctx, b.cout, [[x - box / 2, yBox], [cx(b.i + 1) + box / 2, yBox]]);
    else line(ctx, b.cout, [[x - box / 2, yBox], [cx(4), yBox], [cx(4), yOut]]);
  }
  for (const b of r.bits) {
    const x = cx(b.i);
    ctx.fillStyle = COLORS.inputSoft;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.fillRect(x - box / 2, yBox - box / 2, box, box);
    ctx.strokeRect(x - box / 2, yBox - box / 2, box, box);
    drawText(ctx, '+', x, yBox + 1, { size: box * 0.5, weight: 700 });
    bitDot(ctx, x - box * 0.25, yx, dot, b.x);
    bitDot(ctx, x + box * 0.25, yy, dot, b.y);
    bitDot(ctx, x, yOut, dot * 1.15, b.sum);
    drawText(ctx, `หลัก ${2 ** b.i}`, x, yOut + dot + 15, { size: small ? 10 : 12, weight: 500, color: COLORS.muted });
    if (b.cout) drawText(ctx, small ? '1' : 'ทด 1', x - step / 2, yBox - 14, { size: small ? 9.5 : 12, weight: 700, color: COLORS.output });
  }
  bitDot(ctx, cx(4), yOut, dot * 1.15, r.carryOut);
  drawText(ctx, 'หลัก 16', cx(4), yOut + dot + 15, { size: small ? 10 : 12, weight: 500, color: COLORS.muted });
  drawText(ctx, `X = ${r.x}`, w * 0.03, yx, label);
  drawText(ctx, `Y = ${r.y}`, w * 0.03, yy, label);
  drawText(ctx, `= ${r.total}`, w * 0.03, yOut, { ...label, size: small ? 14 : 20 });
}

export function renderLogic(canvas, state, r) {
  const { ctx, width: w, height: h } = setupHiDPICanvas(canvas);
  if (!ctx) return;
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, w, h);
  drawGrid(ctx, w, h, 32);
  if (r.mode === 'adder') renderAdder(ctx, w, h, r);
  else renderGate(ctx, w, h, r);
}
