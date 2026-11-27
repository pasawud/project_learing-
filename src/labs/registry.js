// src/labs/registry.js
// Central catalog of interactive engineering & science labs.
// Safe to import in headless JS environments (no top-level window/document access).

import { gearsLab } from './gears/index.js';
import { torqueLab } from './torque/index.js';
import { hydraulicsLab } from './hydraulics/index.js';
import { wavesLab } from './waves/index.js';

export const LAB_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'all', label: 'ทั้งหมด (All)' }),
  Object.freeze({ id: 'engineering', label: 'วิศวกรรม (Engineering)' }),
  Object.freeze({ id: 'science', label: 'วิทยาศาสตร์ (Science)' }),
]);

export const LABS = Object.freeze([
  gearsLab,
  torqueLab,
  hydraulicsLab,
  wavesLab,
]);

export function getLabById(id) {
  if (typeof id !== 'string' || id.length === 0) {
    return null;
  }
  return LABS.find((lab) => lab.id === id) ?? null;
}

export function filterLabsByCategory(category = 'all') {
  if (category === 'engineering' || category === 'science') {
    return LABS.filter((lab) => lab.category === category);
  }
  return [...LABS];
}
