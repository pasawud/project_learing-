// Two resistive lamps on an ideal battery, wired in series or in parallel.
export function computeCircuit({ mode, V, R1, R2 }) {
  const series = mode === 'series';
  const Req = series ? R1 + R2 : (R1 * R2) / (R1 + R2);
  const I = V / Req;
  const I1 = series ? I : V / R1;
  const I2 = series ? I : V / R2;
  const V1 = I1 * R1;
  const V2 = I2 * R2;
  return {
    mode, V, R1, R2, Req, I, I1, I2, V1, V2, P1: V1 * I1, P2: V2 * I2, P: V * I,
  };
}

// Charge that has passed each branch; the renderer turns it into dot positions.
export function stepCircuit(anim, result, dt) {
  return { q1: anim.q1 + result.I1 * dt, q2: anim.q2 + result.I2 * dt };
}
