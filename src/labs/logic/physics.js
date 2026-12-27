// Two-input gates and a 4-bit ripple-carry adder.
const GATES = {
  and: (a, b) => a & b,
  or: (a, b) => a | b,
  xor: (a, b) => a ^ b,
  nand: (a, b) => 1 - (a & b),
  nor: (a, b) => 1 - (a | b),
};

export function gateOutput(gate, a, b) {
  return (GATES[gate] ?? GATES.and)(a ? 1 : 0, b ? 1 : 0);
}

export function computeLogic({ mode, gate = 'and', a = 0, b = 0, x = 0, y = 0 }) {
  const bits = [];
  let carry = 0;
  for (let i = 0; i < 4; i += 1) {
    const xi = (x >> i) & 1;
    const yi = (y >> i) & 1;
    const cin = carry;
    const sum = xi ^ yi ^ cin;
    carry = (xi & yi) | (cin & (xi ^ yi));
    bits.push({ i, x: xi, y: yi, cin, sum, cout: carry });
  }
  return {
    mode, gate, a, b, x, y, out: gateOutput(gate, a, b), bits, carryOut: carry, total: x + y,
  };
}

export const toBinary = (n, width = 4) => n.toString(2).padStart(width, '0');
