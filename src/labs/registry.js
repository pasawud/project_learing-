// src/labs/registry.js
// Central catalog of interactive engineering, science, and VEX IQ robotics labs.
// Safe to import in headless JS environments (no top-level window/document access).

import { gearsLab } from './gears/index.js';
import { torqueLab } from './torque/index.js';
import { hydraulicsLab } from './hydraulics/index.js';
import { wavesLab } from './waves/index.js';
import { beamLab } from './beam/index.js';
import { circuitLab } from './circuit/index.js';
import { heatLab } from './heat/index.js';
import { logicLab } from './logic/index.js';
import { vexIqDrivetrainLab } from './vex-iq-drivetrain/index.js';
import { vexIqArmLab } from './vex-iq-arm/index.js';
import { vexIqPidLab } from './vex-iq-pid/index.js';

export const LABS = Object.freeze([
  gearsLab,
  torqueLab,
  hydraulicsLab,
  wavesLab,
  beamLab,
  circuitLab,
  heatLab,
  logicLab,
  vexIqDrivetrainLab,
  vexIqArmLab,
  vexIqPidLab,
]);

export function getLabById(id) {
  if (typeof id !== 'string' || id.length === 0) {
    return null;
  }
  return LABS.find((lab) => lab.id === id) ?? null;
}
