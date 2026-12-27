// Simply supported rectangular beam with one point load (Euler-Bernoulli, self-weight ignored).
export const BEAM_WIDTH_M = 0.1;

export const BEAM_MATERIALS = Object.freeze({
  wood: { label: 'ไม้', E: 10e9, strength: 30e6, color: '#d9a866', edge: '#8a5a22' },
  aluminium: { label: 'อะลูมิเนียม', E: 69e9, strength: 240e6, color: '#cfd8dc', edge: '#5d6f78' },
  steel: { label: 'เหล็ก', E: 200e9, strength: 250e6, color: '#8fa3ad', edge: '#33464f' },
});

export function computeBeam({ material, L, h, P, posPct }) {
  const mat = BEAM_MATERIALS[material] ?? BEAM_MATERIALS.wood;
  const hm = h / 100;
  const a = (L * posPct) / 100;
  const b = L - a;
  const I = (BEAM_WIDTH_M * hm ** 3) / 12;
  const RA = (P * b) / L;
  const RB = (P * a) / L;
  const Mmax = (P * a * b) / L;
  const stress = (Mmax * (hm / 2)) / I;
  // The peak sits in the longer segment, so the closed form uses the shorter one.
  const s = Math.min(a, b);
  const deflMax = (P * s * (L * L - s * s) ** 1.5) / (9 * Math.sqrt(3) * L * mat.E * I);
  const deflLimit = L / 360;
  const safety = mat.strength / stress;
  return {
    material, mat, L, h, P, a, b, I, RA, RB, Mmax, stress, deflMax, deflLimit, safety,
    broken: safety < 1,
    tooSoft: deflMax > deflLimit,
  };
}

export function momentAt(r, x) {
  return x <= r.a ? r.RA * x : r.RB * (r.L - x);
}

export function deflectionAt(r, x) {
  const k = r.P / (6 * r.L * r.mat.E * r.I);
  if (x <= r.a) return k * r.b * x * (r.L ** 2 - r.b ** 2 - x ** 2);
  const z = r.L - x;
  return k * r.a * z * (r.L ** 2 - r.a ** 2 - z ** 2);
}
