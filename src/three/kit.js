// Building blocks shared by the 3D scenes. No DOM access, so scenes can be built in Node tests.
// Labels, arrows, rods and curls are immediate-mode: call them on every update, and any not called disappear.
import * as T from '../../vendor/three/three.min.js';

export { T };

export const PAINT = Object.freeze({
  input: '#2f62d9', output: '#e0561a', success: '#1f9a68', danger: '#c62828', cyan: '#0f8ea3',
  yellow: '#f5b700', enamel: '#1c5a44', steel: '#aebbc2', dark: '#39474d', wood: '#d3a567', white: '#f4f6f5',
  rubber: '#2a3236', stone: '#a9b5af',
});

const UP = new T.Vector3(0, 1, 0);
const vec = (p) => (p.isVector3 ? p : new T.Vector3(...p));

/** Rotation that puts gear B in mesh with gear A, where B lies in direction `alpha` from A. */
export function meshAngle(phiA, teethA, teethB, alpha = 0) {
  return alpha + Math.PI - (Math.PI - (alpha - phiA) * teethA) / teethB;
}

export const loadPaint = (fraction) => (fraction >= 0.75 ? PAINT.danger : fraction >= 0.45 ? PAINT.output : PAINT.success);

export function createKit() {
  const root = new T.Group();
  const materials = new Map();
  const live = new Map();
  const labels = new Map();
  const slots = new Map();

  function mat(color, opts = {}) {
    const key = color + JSON.stringify(opts);
    if (!materials.has(key)) {
      materials.set(key, new T.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.05, transparent: opts.opacity < 1, ...opts }));
    }
    return materials.get(key);
  }

  function mesh(geometry, material, parent = root, pos = [0, 0, 0]) {
    const m = new T.Mesh(geometry, typeof material === 'string' ? mat(material) : material);
    m.position.set(...pos);
    const solid = !m.material.transparent;
    m.castShadow = solid;
    m.receiveShadow = solid;
    parent.add(m);
    return m;
  }

  const box = (size, material, pos, parent) => mesh(new T.BoxGeometry(...size), material, parent, pos);

  function cyl(radius, length, material, pos, parent, axis = 'y') {
    const g = new T.CylinderGeometry(radius, radius, length, 40);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    return mesh(g, material, parent, pos);
  }

  const ball = (radius, material, pos, parent) => mesh(new T.SphereGeometry(radius, 28, 18), material, parent, pos);

  function group(parent = root, pos = [0, 0, 0]) {
    const g = new T.Group();
    g.position.set(...pos);
    parent.add(g);
    return g;
  }

  /** Spur gear in the xy plane; tooth 0 points along +x and carries a yellow mark. */
  function gear(teeth, module, width, material, parent, pos) {
    const g = group(parent, pos);
    const pitchR = (teeth * module) / 2;
    const tip = pitchR + module * 0.95;
    const rootR = pitchR - module * 1.15;
    const step = (Math.PI * 2) / teeth;
    const shape = new T.Shape();
    for (let i = 0; i < teeth; i += 1) {
      [[-0.31, rootR], [-0.225, pitchR], [-0.12, tip], [0.12, tip], [0.225, pitchR], [0.31, rootR]].forEach(([k, r], n) => {
        const a = (i + k) * step;
        shape[i === 0 && n === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
      });
    }
    shape.closePath();
    if (teeth >= 22) {
      const holeR = rootR * 0.2;
      for (let i = 0; i < 5; i += 1) {
        const a = ((i + 0.5) / 5) * Math.PI * 2;
        const hole = new T.Path();
        hole.absarc(Math.cos(a) * rootR * 0.62, Math.sin(a) * rootR * 0.62, holeR, 0, Math.PI * 2, true);
        shape.holes.push(hole);
      }
    }
    const geo = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 16 });
    geo.translate(0, 0, -width / 2);
    mesh(geo, material, g);
    cyl(rootR * 0.27, width * 1.5, PAINT.dark, [0, 0, 0], g, 'z');
    const mark = Math.max(module * 0.6, rootR * 0.09);
    cyl(mark, width * 1.08, PAINT.yellow, [rootR - mark * 1.5, 0, 0], g, 'z');
    return g;
  }

  function release(object) {
    object.traverse((o) => {
      o.geometry?.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    object.removeFromParent();
  }

  /** Rebuilds part of a scene only when `key` changes, and returns what `make(group)` returned. */
  function part(name, key, make, parent = root) {
    const old = slots.get(name);
    if (old?.key === key) return old.value;
    if (old) release(old.group);
    const g = group(parent);
    const value = make(g) ?? g;
    slots.set(name, { key, group: g, value });
    return value;
  }

  function keep(id, make) {
    if (!live.has(id)) live.set(id, { object: make(), used: false });
    const entry = live.get(id);
    entry.used = true;
    entry.object.visible = true;
    return entry.object;
  }

  function world(p, parent) {
    const v = vec(p).clone();
    if (parent) {
      parent.updateWorldMatrix(true, false);
      parent.localToWorld(v);
    }
    return v;
  }

  function stretch(object, a, b, radius) {
    const d = b.clone().sub(a);
    object.position.copy(a);
    object.scale.set(radius, Math.max(1e-4, d.length()), radius);
    object.quaternion.setFromUnitVectors(UP, d.normalize());
  }

  function rod(id, from, to, color, radius = 0.05, parent) {
    const m = keep(`rod:${id}:${color}`, () => {
      const g = new T.CylinderGeometry(1, 1, 1, 14);
      g.translate(0, 0.5, 0);
      return mesh(g, color);
    });
    stretch(m, world(from, parent), world(to, parent), radius);
  }

  function arrow(id, from, to, color, radius = 0.075, parent) {
    const g = keep(`arrow:${id}:${color}`, () => {
      const holder = group();
      const shaft = new T.CylinderGeometry(1, 1, 1, 14);
      shaft.translate(0, 0.5, 0);
      const head = new T.ConeGeometry(1, 1, 20);
      head.translate(0, 0.5, 0);
      mesh(shaft, color, holder);
      mesh(head, color, holder);
      return holder;
    });
    const a = world(from, parent);
    const b = world(to, parent);
    const len = Math.max(1e-3, a.distanceTo(b));
    const head = Math.min(radius * 5, len * 0.55);
    g.position.copy(a);
    g.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
    g.children[0].scale.set(radius, len - head * 0.9, radius);
    g.children[1].position.y = len - head;
    g.children[1].scale.set(radius * 2.4, head, radius * 2.4);
  }

  /** Curved arrow around the z axis; direction +1 is counter-clockwise seen from the front. */
  function curl(id, center, radius, direction, color) {
    const sweep = 1.9;
    const g = keep(`curl:${id}:${color}`, () => {
      const holder = group();
      mesh(new T.TorusGeometry(1, 0.03, 10, 48, sweep), color, holder);
      const head = mesh(new T.ConeGeometry(0.085, 0.24, 20), color, holder);
      head.position.set(Math.cos(sweep), Math.sin(sweep), 0);
      head.rotation.z = sweep;
      return holder;
    });
    g.position.set(...center);
    g.rotation.z = Math.PI / 2 - (direction * sweep) / 2;
    g.scale.set(radius, radius * Math.sign(direction), radius);
  }

  /** tone: ink | input | output | success | danger */
  function label(id, text, pos, tone = 'ink', parent) {
    labels.set(id, { text, tone, pos: world(pos, parent), used: true });
  }

  function dots(id, positions, radius, color) {
    const m = keep(`dots:${id}`, () => {
      const inst = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), mat('#ffffff', { roughness: 0.4 }), 160);
      inst.frustumCulled = false;
      root.add(inst);
      return inst;
    });
    const n = Math.min(160, positions.length);
    const matrix = new T.Matrix4();
    const c = new T.Color();
    m.count = n;
    for (let i = 0; i < n; i += 1) {
      matrix.makeScale(radius, radius, radius).setPosition(...positions[i]);
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, c.set(typeof color === 'function' ? color(i) : color));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  function begin() {
    for (const e of live.values()) e.used = false;
    for (const e of labels.values()) e.used = false;
  }

  function end() {
    for (const e of live.values()) if (!e.used) e.object.visible = false;
    for (const [id, e] of labels) if (!e.used) labels.delete(id);
  }

  function dispose() {
    release(root);
    for (const m of materials.values()) m.dispose();
  }

  return { root, labels, mat, mesh, box, cyl, ball, group, gear, part, rod, arrow, curl, label, dots, world, begin, end, dispose };
}
