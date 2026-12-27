// tests/new-labs.test.js
// Physics checks for the electrical, structural, thermal and digital labs.
import { runSuite, assertEqual, assertNear, assertTrue } from './assert.js';
import { computeCircuit } from '../src/labs/circuit/physics.js';
import { computeBeam, momentAt, deflectionAt } from '../src/labs/beam/physics.js';
import { computeHeat } from '../src/labs/heat/physics.js';
import { computeLogic, gateOutput } from '../src/labs/logic/physics.js';

runSuite('Circuit Physics', [
  ['series shares one current and splits voltage', () => {
    const r = computeCircuit({ mode: 'series', V: 12, R1: 20, R2: 40 });
    assertNear(r.Req, 60);
    assertNear(r.I, 0.2);
    assertNear(r.V1 + r.V2, 12);
    assertNear(r.V2 / r.V1, 2);
  }],
  ['parallel shares voltage and splits current', () => {
    const r = computeCircuit({ mode: 'parallel', V: 12, R1: 20, R2: 60 });
    assertNear(r.Req, 15);
    assertNear(r.I, r.I1 + r.I2);
    assertNear(r.V1, 12);
    assertNear(r.V2, 12);
  }],
  ['lamp power always sums to source power', () => {
    for (const mode of ['series', 'parallel']) {
      const r = computeCircuit({ mode, V: 9, R1: 33, R2: 71 });
      assertNear(r.P1 + r.P2, 9 * r.I, 1e-9);
    }
  }],
]);

const BEAM = { material: 'steel', L: 4, h: 20, P: 3000, posPct: 50 };
runSuite('Beam Physics', [
  ['centre load matches PL/4 and PL^3/48EI', () => {
    const r = computeBeam(BEAM);
    assertNear(r.Mmax, (3000 * 4) / 4);
    assertNear(r.deflMax, (3000 * 4 ** 3) / (48 * 200e9 * r.I), 1e-12);
    assertNear(r.RA, 1500);
  }],
  ['reactions balance load and moments for an off-centre load', () => {
    const r = computeBeam({ ...BEAM, posPct: 20 });
    assertNear(r.RA + r.RB, 3000);
    assertNear(r.RB * 4, 3000 * 0.8);
    assertTrue(r.RA > r.RB);
  }],
  ['closed-form max deflection equals the sampled curve maximum', () => {
    for (const posPct of [15, 35, 50, 70, 85]) {
      const r = computeBeam({ ...BEAM, posPct });
      let max = 0;
      for (let i = 0; i <= 4000; i += 1) max = Math.max(max, deflectionAt(r, (i / 4000) * r.L));
      assertNear(max / r.deflMax, 1, 1e-5, `pos ${posPct}`);
    }
  }],
  ['moment diagram is zero at supports and peaks at the load', () => {
    const r = computeBeam({ ...BEAM, posPct: 30 });
    assertNear(momentAt(r, 0), 0);
    assertNear(momentAt(r, 4), 0);
    assertNear(momentAt(r, 1.2), r.Mmax, 1e-9);
  }],
  ['doubling depth makes the beam 8x stiffer and 4x less stressed', () => {
    const a = computeBeam({ ...BEAM, h: 10 });
    const b = computeBeam({ ...BEAM, h: 20 });
    assertNear(a.deflMax / b.deflMax, 8, 1e-9);
    assertNear(a.stress / b.stress, 4, 1e-9);
  }],
]);

const WALL = { wall: 'concrete', thickness: 10, insulation: 0, Tout: 38, Tin: 25 };
runSuite('Heat Physics', [
  ['heat flow equals area times deltaT over total resistance', () => {
    const r = computeHeat(WALL);
    assertNear(r.Rtotal, 0.04 + 0.1 / 1.4 + 0.13);
    assertNear(r.Q, (10 * 13) / r.Rtotal);
  }],
  ['temperature falls through every layer and ends at room temperature', () => {
    const r = computeHeat({ ...WALL, insulation: 5 });
    const t = r.nodes.map((n) => n.T);
    for (let i = 1; i < t.length; i += 1) assertTrue(t[i] < t[i - 1]);
    assertNear(t[0], 38);
    assertNear(t[t.length - 1], 25, 1e-9);
  }],
  ['no temperature difference means no heat flow; reversed sign flows outwards', () => {
    assertNear(computeHeat({ ...WALL, Tout: 25 }).Q, 0);
    assertTrue(computeHeat({ ...WALL, Tout: 15 }).Q < 0);
  }],
]);

runSuite('Logic', [
  ['gates follow their truth tables', () => {
    const table = (g) => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => gateOutput(g, a, b)).join('');
    assertEqual(table('and'), '0001');
    assertEqual(table('or'), '0111');
    assertEqual(table('xor'), '0110');
    assertEqual(table('nand'), '1110');
    assertEqual(table('nor'), '1000');
  }],
  ['ripple adder is correct for all 256 input pairs', () => {
    for (let x = 0; x < 16; x += 1) {
      for (let y = 0; y < 16; y += 1) {
        const r = computeLogic({ mode: 'adder', x, y });
        const value = r.bits.reduce((acc, b) => acc + b.sum * 2 ** b.i, 0) + r.carryOut * 16;
        assertEqual(value, x + y);
      }
    }
  }],
]);
