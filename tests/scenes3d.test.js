import { LABS } from '../src/labs/registry.js';
import { SCENE_IDS, loadScene } from '../src/three/scenes.js';
import { createKit, meshAngle } from '../src/three/kit.js';
import { fitDistance } from '../src/three/stage.js';
import { DEPTH_TIERS } from '../src/core/depth.js';
import { assertNear, assertTrue, runSuite } from './assert.js';

const scenes = await Promise.all(SCENE_IDS.map(async (id) => [LABS.find((l) => l.id === id), await loadScene(id)]));

/** Every control pushed to each end on its own and together, plus all presets. */
function samples(lab) {
  const out = [lab.defaultState, ...lab.presets.map((p) => ({ ...lab.defaultState, ...p.params }))];
  const ends = (c) => (c.type === 'range' ? [c.min, c.max] : c.options.map((o) => o.value));
  const modes = lab.controlsSchema.find((c) => c.key === 'mode');
  for (const mode of modes ? ends(modes) : [null]) {
    const start = mode ? { ...lab.defaultState, mode } : lab.defaultState;
    const rest = lab.controlsSchema.filter((c) => c !== modes);
    for (const c of rest) for (const v of ends(c)) out.push({ ...start, [c.key]: v });
    for (const pick of [0, -1]) out.push({ ...start, ...Object.fromEntries(rest.map((c) => [c.key, ends(c).at(pick)])) });
  }
  return out;
}

runSuite('3D scenes', [
  ['every scene stays finite and labelled for presets and extreme settings', () => {
    for (const [lab, scene] of scenes) {
      const kit = createKit();
      const update = scene.build(kit);
      for (const state of samples(lab)) {
        const r = lab.compute(state);
        const hint = typeof scene.hint === 'function' ? scene.hint(state) : scene.hint;
        assertTrue(hint.length > 20, `${lab.id} hint`);
        let anim = structuredClone(lab.defaultAnimState);
        for (const tier of DEPTH_TIERS) {
          for (let i = 0; i < 12; i += 1) anim = lab.stepAnimation(anim, r, 0.05);
          kit.begin();
          const frame = update({ state, r, anim, tier });
          kit.end();
          const where = `${lab.id} ${tier} ${JSON.stringify(state)}`;
          assertTrue([...frame.center, ...frame.size].every(Number.isFinite), `frame ${where}`);
          assertTrue(kit.labels.size > 0, `labels ${where}`);
          for (const l of kit.labels.values()) {
            assertTrue(!/NaN|undefined|Infinity/.test(l.text) && l.pos.toArray().every(Number.isFinite), `label "${l.text}" ${where}`);
          }
          kit.root.updateMatrixWorld(true);
          kit.root.traverse((o) => {
            assertTrue(o.matrixWorld.elements.every(Number.isFinite), `transform ${where}`);
            const p = o.geometry?.attributes.position.array;
            if (p) assertTrue(Number.isFinite(p[0]) && Number.isFinite(p[p.length - 1]), `geometry ${where}`);
          });
        }
      }
      kit.dispose();
    }
  }],
  ['meshed gears always put a tooth of one into a gap of the other', () => {
    const frac = (x) => ((x % 1) + 1) % 1;
    for (const [a, b] of [[8, 48], [16, 32], [13, 21]]) {
      for (const alpha of [0, Math.PI / 2, -Math.PI / 2]) {
        for (const phi of [0, 0.3, 2, -7]) {
          const phaseA = ((alpha - phi) * a) / (2 * Math.PI);
          const phaseB = ((alpha + Math.PI - meshAngle(phi, a, b, alpha)) * b) / (2 * Math.PI);
          assertNear(Math.cos(2 * Math.PI * (frac(phaseA + phaseB) - 0.5)), 1, 1e-6);
        }
      }
    }
  }],
  ['driven gears turn opposite to the driver at the tooth ratio', () => {
    assertNear(meshAngle(1, 16, 32) - meshAngle(0, 16, 32), -0.5, 1e-9);
  }],
  ['the camera backs away on narrow screens so the scene still fits', () => {
    const frame = { center: [0, 0, 0], size: [10, 4, 2] };
    assertTrue(fitDistance(frame, 0.5, 0.3, 1) > fitDistance(frame, 0.5, 0.3, 1.6));
  }],
]);
