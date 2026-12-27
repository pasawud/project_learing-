// Steady 1-D heat flow through a wall with optional foam, including surface air films.
export const WALL_AREA = 10; // m^2
export const FOAM_K = 0.035;
export const AIR_COP = 3;
export const BAHT_PER_KWH = 4.2;

export const WALL_MATERIALS = Object.freeze({
  concrete: { label: 'คอนกรีต', k: 1.4, color: '#c3c9c6' },
  brick: { label: 'อิฐมอญ', k: 0.7, color: '#d99676' },
  aerated: { label: 'อิฐมวลเบา', k: 0.13, color: '#e6e7e1' },
  wood: { label: 'ไม้', k: 0.15, color: '#d9b27c' },
});

const R_OUT = 0.04;
const R_IN = 0.13;

export function computeHeat({ wall, thickness, insulation, Tout, Tin }) {
  const mat = WALL_MATERIALS[wall] ?? WALL_MATERIALS.concrete;
  const Rwall = thickness / 100 / mat.k;
  const Rfoam = insulation / 100 / FOAM_K;
  const Rtotal = R_OUT + Rwall + Rfoam + R_IN;
  const flux = (Tout - Tin) / Rtotal;
  const Q = flux * WALL_AREA;
  const nodes = [{ at: 'out', T: Tout }];
  let T = Tout;
  const drop = (at, R) => { T -= flux * R; nodes.push({ at, T }); };
  drop('outerFace', R_OUT);
  drop('wallEnd', Rwall);
  if (insulation > 0) drop('foamEnd', Rfoam);
  drop('in', R_IN);
  const kwhPerDay = (Math.max(0, Q) * 24) / 1000 / AIR_COP;
  return {
    mat, thickness, insulation, Tout, Tin, Rwall, Rfoam, Rtotal, U: 1 / Rtotal, flux, Q, nodes,
    kwhPerDay, bahtPerMonth: kwhPerDay * 30 * BAHT_PER_KWH,
  };
}

export function stepHeat(anim, result, dt) {
  // Compress the range so weak and strong flows are both visible.
  const speed = Math.sign(result.Q) * Math.sqrt(Math.abs(result.Q)) * 0.012;
  return { phase: anim.phase + speed * dt };
}
