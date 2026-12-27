// Shared 3D parts for the VEX IQ scenes.
import { PAINT } from '../three/kit.js';

/** A spoked wheel in the xy plane. Returns the group to spin around z. */
export function addWheel(kit, radius, width, parent, pos) {
  const g = kit.group(parent, pos);
  kit.cyl(radius, width, PAINT.rubber, [0, 0, 0], g, 'z');
  kit.cyl(radius * 0.72, width * 1.04, PAINT.white, [0, 0, 0], g, 'z');
  for (let i = 0; i < 3; i += 1) {
    const spoke = kit.box([radius * 1.4, radius * 0.16, width * 1.1], PAINT.cyan, [0, 0, 0], g);
    spoke.rotation.z = (i * Math.PI) / 3;
  }
  kit.cyl(radius * 0.2, width * 1.25, PAINT.dark, [0, 0, 0], g, 'z');
  kit.cyl(radius * 0.09, width * 1.12, PAINT.yellow, [radius * 0.84, 0, 0], g, 'z');
  return g;
}
