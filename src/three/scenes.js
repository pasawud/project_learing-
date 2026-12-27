// Which labs have a 3D scene. Loaded on demand so 2D visitors never download three.js.
const SCENES = {
  torque: () => import('../labs/torque/scene3d.js'),
  gears: () => import('../labs/gears/scene3d.js'),
  hydraulics: () => import('../labs/hydraulics/scene3d.js'),
  beam: () => import('../labs/beam/scene3d.js'),
  circuit: () => import('../labs/circuit/scene3d.js'),
  heat: () => import('../labs/heat/scene3d.js'),
  waves: () => import('../labs/waves/scene3d.js'),
  'vex-iq-drivetrain': () => import('../labs/vex-iq-drivetrain/scene3d.js'),
  'vex-iq-arm': () => import('../labs/vex-iq-arm/scene3d.js'),
  'vex-iq-pid': () => import('../labs/vex-iq-pid/scene3d.js'),
};

export const SCENE_IDS = Object.freeze(Object.keys(SCENES));
export const has3D = (labId) => Object.hasOwn(SCENES, labId);

/** Resolves to { hint, build(kit) }; hint is text or (state) => text; build returns update({ state, r, anim, tier }) -> { center, size }. */
export const loadScene = (labId) => SCENES[labId]();

const KEY = 'scieng_view_v1';

export function readView() {
  try {
    return localStorage.getItem(KEY) === '2d' ? '2d' : '3d';
  } catch {
    return '3d';
  }
}

export function writeView(view) {
  try {
    localStorage.setItem(KEY, view);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
}
