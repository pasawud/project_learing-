// Hand-cranked winch on the home page: a 12-tooth gear drives a 48-tooth gear that lifts a crate.
// Turning it by hand is the site's first lesson, so the numbers shown are the real ratio.
const SMALL = 12;
const BIG = 48;
const RATIO = BIG / SMALL;
const MODULE = 6;
const MAX_TURNS = 8;
const DRUM_R = 20;
const small = { x: 130, y: 250, r: (MODULE * SMALL) / 2 };
const big = { x: 130 + (MODULE * (SMALL + BIG)) / 2, y: 250, r: (MODULE * BIG) / 2 };
const pulley = { x: 540, y: 62, r: 24 };
const CRATE_BOTTOM = 372;
const TAU = Math.PI * 2;

function gearPath(teeth) {
  const r = (MODULE * teeth) / 2;
  const root = r - MODULE * 1.05;
  const tip = r + MODULE * 0.85;
  const pitch = TAU / teeth;
  const pt = (rad, a) => `${(rad * Math.cos(a)).toFixed(2)} ${(rad * Math.sin(a)).toFixed(2)}`;
  const pts = [];
  for (let i = 0; i < teeth; i += 1) {
    const a = i * pitch;
    pts.push(pt(root, a - pitch * 0.3), pt(tip, a - pitch * 0.14), pt(tip, a + pitch * 0.14), pt(root, a + pitch * 0.3));
  }
  return `M${pts.join('L')}Z`;
}

// Outer tangent from the top of the drum to the top of the pulley.
function ropePath() {
  const dx = pulley.x - big.x;
  const dy = pulley.y - big.y;
  const along = Math.atan2(dy, dx);
  const normal = along - Math.acos((DRUM_R - pulley.r) / Math.hypot(dx, dy));
  const p = (c) => `${(c.x + c.r * Math.cos(normal)).toFixed(1)} ${(c.y + c.r * Math.sin(normal)).toFixed(1)}`;
  return `M${p({ ...big, r: DRUM_R })}L${p(pulley)}A${pulley.r} ${pulley.r} 0 0 1 ${pulley.x + pulley.r} ${pulley.y}`;
}

const holes = Array.from({ length: 6 }, (_, i) => {
  const a = (i * TAU) / 6 + 0.5;
  return `<circle cx="${(84 * Math.cos(a)).toFixed(1)}" cy="${(84 * Math.sin(a)).toFixed(1)}" r="27" class="winch-hole"/>`;
}).join('');

export const winchHtml = `
  <figure class="winch">
    <svg viewBox="0 0 640 430" class="winch-svg" data-winch tabindex="0" role="slider"
      aria-label="มือหมุนเครื่องกว้าน ใช้ปุ่มลูกศรเพื่อหมุน" aria-valuemin="0" aria-valuemax="${MAX_TURNS}" aria-valuenow="0">
      <path d="M20 412H620" class="winch-floor"/>
      <path d="M${big.x} ${big.y}L${big.x - 60} 412M${big.x} ${big.y}L${big.x + 60} 412M${small.x} ${small.y}V412" class="winch-frame"/>
      <path d="M620 412V${pulley.y}H${pulley.x}M620 ${pulley.y + 66}L${pulley.x + 6} ${pulley.y}" class="winch-frame"/>
      <g data-big><path d="${gearPath(BIG)}" class="winch-big"/>${holes}</g>
      <circle cx="${big.x}" cy="${big.y}" r="${DRUM_R}" class="winch-drum"/>
      <path d="${ropePath()}" class="winch-rope"/>
      <path data-rope class="winch-rope"/>
      <circle cx="${pulley.x}" cy="${pulley.y}" r="${pulley.r - 2}" class="winch-pulley"/>
      <circle cx="${pulley.x}" cy="${pulley.y}" r="5" class="winch-pin"/>
      <g data-crate>
        <path d="M-32 0L0 -24L32 0" class="winch-rope"/>
        <rect x="-36" y="0" width="72" height="56" class="winch-crate"/>
        <path d="M-36 18H36M-36 38H36" class="winch-crate-line"/>
      </g>
      <g data-small>
        <path d="${gearPath(SMALL)}" class="winch-small"/>
        <path d="M0 0H0V-92" class="winch-arm"/>
        <circle r="11" class="winch-pin"/>
        <circle cy="-92" r="21" class="winch-knob"/>
      </g>
    </svg>
    <figcaption class="winch-read" data-winch-read aria-live="off"></figcaption>
  </figure>
`;

export function mountWinch(root) {
  const svg = root.querySelector('[data-winch]');
  const smallEl = svg.querySelector('[data-small]');
  const bigEl = svg.querySelector('[data-big]');
  const crateEl = svg.querySelector('[data-crate]');
  const ropeEl = svg.querySelector('[data-rope]');
  const readEl = root.querySelector('[data-winch-read]');
  let turns = 0;
  let lastAngle = null;
  let raf = null;
  let touched = false;

  function draw() {
    const deg = turns * 360;
    smallEl.setAttribute('transform', `translate(${small.x} ${small.y}) rotate(${deg})`);
    // Half a tooth of offset puts a gap opposite the small gear's tooth.
    bigEl.setAttribute('transform', `translate(${big.x} ${big.y}) rotate(${-deg / RATIO + 180 / BIG})`);
    const y = CRATE_BOTTOM - 16 - (turns / RATIO) * TAU * DRUM_R;
    crateEl.setAttribute('transform', `translate(${pulley.x + pulley.r} ${y})`);
    ropeEl.setAttribute('d', `M${pulley.x + pulley.r} ${pulley.y}V${y - 24}`);
    svg.setAttribute('aria-valuenow', turns.toFixed(1));
    svg.setAttribute('aria-valuetext', `หมุน ${turns.toFixed(1)} รอบ เฟืองใหญ่ ${(turns / RATIO).toFixed(1)} รอบ`);
    if (!touched) {
      readEl.textContent = 'จับลูกบิดสีเหลืองแล้วหมุนตามเข็มนาฬิกาเพื่อยกกล่อง';
    } else if (turns >= MAX_TURNS) {
      readEl.textContent = `ถึงยอดแล้ว คุณหมุน ${MAX_TURNS} รอบ เฟืองใหญ่หมุนแค่ ${MAX_TURNS / RATIO} รอบ แลกกับแรงบิดที่มากขึ้น ${RATIO} เท่า`;
    } else {
      readEl.textContent = `คุณหมุน ${turns.toFixed(1)} รอบ เฟืองใหญ่หมุน ${(turns / RATIO).toFixed(1)} รอบ`;
    }
  }

  function setTurns(value) {
    turns = Math.min(MAX_TURNS, Math.max(0, value));
    draw();
  }

  function takeOver() {
    touched = true;
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
  }

  function angleOf(event) {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return Math.atan2(p.y - small.y, p.x - small.x);
  }

  // Only the crank captures touches, so the page still scrolls over the rest of the drawing.
  smallEl.addEventListener('pointerdown', (event) => {
    takeOver();
    lastAngle = angleOf(event);
    smallEl.setPointerCapture(event.pointerId);
    event.preventDefault();
    svg.focus({ preventScroll: true });
  });
  smallEl.addEventListener('pointermove', (event) => {
    if (lastAngle === null) return;
    const angle = angleOf(event);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    lastAngle = angle;
    setTurns(turns + delta / TAU);
  });
  const release = () => { lastAngle = null; };
  smallEl.addEventListener('pointerup', release);
  smallEl.addEventListener('pointercancel', release);

  svg.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 0.125, ArrowUp: 0.125, ArrowLeft: -0.125, ArrowDown: -0.125 }[event.key];
    const jump = { Home: 0, End: MAX_TURNS }[event.key];
    if (step === undefined && jump === undefined) return;
    event.preventDefault();
    takeOver();
    setTurns(jump ?? turns + step);
  });

  draw();
  // One demonstration turn shows that the crank moves; any input cancels it.
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let start = null;
    const demo = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 2200);
      setTurns(1.5 * (1 - (1 - t) ** 3));
      raf = t < 1 ? requestAnimationFrame(demo) : null;
    };
    raf = requestAnimationFrame(demo);
  }

  return () => { if (raf !== null) cancelAnimationFrame(raf); };
}
