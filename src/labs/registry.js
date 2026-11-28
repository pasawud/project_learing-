// src/labs/registry.js
// Central catalog of interactive engineering, science, and VEX IQ robotics labs.
// Safe to import in headless JS environments (no top-level window/document access).

import { gearsLab } from './gears/index.js';
import { torqueLab } from './torque/index.js';
import { hydraulicsLab } from './hydraulics/index.js';
import { wavesLab } from './waves/index.js';
import { vexIqDrivetrainLab } from './vex-iq-drivetrain/index.js';
import { vexIqArmLab } from './vex-iq-arm/index.js';
import { vexIqPidLab } from './vex-iq-pid/index.js';

export const LAB_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'all', label: 'ทั้งหมด (All)' }),
  Object.freeze({ id: 'engineering', label: 'วิศวกรรม (Engineering)' }),
  Object.freeze({ id: 'science', label: 'วิทยาศาสตร์ (Science)' }),
  Object.freeze({ id: 'vex-iq', label: 'VEX IQ (Robotics)' }),
]);

export const LABS = Object.freeze([
  gearsLab,
  torqueLab,
  hydraulicsLab,
  wavesLab,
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

export function filterLabsByCategory(category = 'all') {
  if (category === 'engineering' || category === 'science' || category === 'vex-iq') {
    return LABS.filter((lab) => lab.category === category);
  }
  return [...LABS];
}
