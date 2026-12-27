// WebGL stage: renderer, lights, orbit camera and HTML labels around one 3D scene.
import { T, createKit } from './kit.js';

const HOME = { az: 0.45, el: 0.32, zoom: 1 };
const VIEWS = { angle: HOME, front: { az: 0, el: 0.02, zoom: 1 }, top: { az: 0, el: 1.45, zoom: 1 } };
const FOV = 32;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Distance at which every corner of the framed box fits the view. */
export function fitDistance({ center, size }, az, el, aspect) {
  const tanV = Math.tan((FOV * Math.PI) / 360);
  const tanH = tanV * aspect;
  let dist = 1;
  for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
    const [x, y, z] = [sx * size[0], sy * size[1], sz * size[2]];
    const right = x * Math.cos(az) - z * Math.sin(az);
    const back = x * Math.sin(az) + z * Math.cos(az);
    const up = y * Math.cos(el) - back * Math.sin(el);
    const toward = y * Math.sin(el) + back * Math.cos(el);
    dist = Math.max(dist, toward + Math.abs(right) / tanH, toward + Math.abs(up) / tanV);
  }
  return dist * 0.98;
}

export function createStage(host, definition, { onLost } = {}) {
  const canvas = document.createElement('canvas');
  // Throws when WebGL is unavailable; the caller falls back to the 2D picture.
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor('#eaf1ed');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;

  canvas.className = 'stage-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'ภาพ 3 มิติ ใช้ปุ่มลูกศรหมุนดู และปุ่ม + กับ - เพื่อซูม');
  const overlay = document.createElement('div');
  overlay.className = 'stage-labels';
  overlay.setAttribute('aria-hidden', 'true');
  host.append(canvas, overlay);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 0.1, 400);
  scene.add(new T.HemisphereLight('#ffffff', '#b9cbc1', 2.1));
  const sun = new T.DirectionalLight('#fff6e4', 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const kit = createKit();
  scene.add(kit.root);
  const ground = kit.mesh(new T.PlaneGeometry(400, 400), '#d6e4dc', kit.root, [0, -0.01, 0]);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  const update = definition.build(kit);

  const cam = { ...HOME };
  const chips = new Map();
  let frame = { center: [0, 2, 0], size: [8, 4, 4] };
  let last = null;
  let visible = true;
  let lost = false;

  function placeCamera(width, height) {
    camera.aspect = width / height;
    const dist = fitDistance(frame, cam.az, cam.el, camera.aspect) / cam.zoom;
    const [cx, cy, cz] = frame.center;
    camera.position.set(
      cx + dist * Math.cos(cam.el) * Math.sin(cam.az),
      cy + dist * Math.sin(cam.el),
      cz + dist * Math.cos(cam.el) * Math.cos(cam.az),
    );
    camera.lookAt(cx, cy, cz);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const reach = Math.hypot(...frame.size) * 0.62;
    sun.target.position.set(cx, cy, cz);
    sun.position.set(cx - reach * 0.7, cy + reach * 1.7, cz + reach * 1.1);
    const s = sun.shadow.camera;
    if (s.right !== reach) {
      Object.assign(s, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 5 });
      s.updateProjectionMatrix();
    }
  }

  function placeLabels(width, height) {
    for (const [id, chip] of chips) {
      if (!kit.labels.has(id)) {
        chip.el.remove();
        chips.delete(id);
      }
    }
    const taken = [];
    for (const [id, item] of kit.labels) {
      let chip = chips.get(id);
      if (!chip) {
        chip = { el: document.createElement('span') };
        overlay.append(chip.el);
        chips.set(id, chip);
      }
      if (chip.text !== item.text || chip.tone !== item.tone || chip.stageWidth !== width) {
        chip.el.textContent = item.text;
        chip.el.className = `stage-label stage-label--${item.tone}`;
        Object.assign(chip, { text: item.text, tone: item.tone, stageWidth: width, w: chip.el.offsetWidth, h: chip.el.offsetHeight });
      }
      const p = item.pos.clone().project(camera);
      const x = clamp((p.x * 0.5 + 0.5) * width, chip.w / 2 + 4, width - chip.w / 2 - 4);
      const y0 = clamp((0.5 - p.y * 0.5) * height, chip.h / 2 + 4, height - chip.h / 2 - 4);
      const free = (y) => y >= chip.h / 2 + 2 && y <= height - chip.h / 2 - 2
        && taken.every((t) => Math.abs(t.x - x) >= (t.w + chip.w) / 2 + 3 || Math.abs(t.y - y) >= (t.h + chip.h) / 2 + 2);
      let y = y0;
      for (let step = 0; step < 24 && !free(y); step += 1) y = y0 + (step % 2 ? 1 : -1) * (Math.floor(step / 2) + 1) * 9;
      taken.push({ x, y, w: chip.w, h: chip.h });
      chip.el.style.transform = `translate(${(x - chip.w / 2).toFixed(1)}px, ${(y - chip.h / 2).toFixed(1)}px)`;
    }
  }

  function paint() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!last || !visible || lost || !width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    kit.begin();
    frame = update(last);
    kit.end();
    placeCamera(width, height);
    renderer.render(scene, camera);
    placeLabels(width, height);
  }

  function turn(dAz, dEl) {
    cam.az += dAz;
    cam.el = clamp(cam.el + dEl, 0.02, 1.5);
    paint();
  }
  function zoom(factor) {
    cam.zoom = clamp(cam.zoom * factor, 0.6, 4);
    paint();
  }

  const pointers = new Map();
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const before = pointers.size === 2 ? spread() : 0;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    Object.assign(prev, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) turn(-dx * 0.009, dy * 0.007);
    else if (pointers.size === 2 && before > 0) zoom(spread() / before);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (e) => pointers.delete(e.pointerId));
  }
  // A plain wheel keeps scrolling the page; Ctrl/⌘ + wheel (and trackpad pinch) zooms.
  canvas.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.004));
  }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const act = {
      ArrowLeft: () => turn(-0.12, 0), ArrowRight: () => turn(0.12, 0), ArrowUp: () => turn(0, 0.1), ArrowDown: () => turn(0, -0.1),
      '+': () => zoom(1.15), '=': () => zoom(1.15), '-': () => zoom(1 / 1.15),
    }[e.key];
    if (!act || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    act();
  });
  canvas.addEventListener('webglcontextlost', () => {
    if (lost) return;
    lost = true;
    onLost?.();
  });

  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    paint();
  });
  watcher.observe(host);

  return {
    draw(input) {
      last = input;
      paint();
    },
    view(name) {
      Object.assign(cam, VIEWS[name] ?? HOME);
      paint();
    },
    zoom,
    dispose() {
      lost = true;
      watcher.disconnect();
      kit.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      overlay.remove();
    },
  };
}
