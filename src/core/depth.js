// src/core/depth.js
// 3-tier learning depth configuration and safe storage helpers.

export const DEPTH_TIERS = Object.freeze(['elementary', 'highschool', 'university']);

export const DEPTH_STORAGE_KEY = 'scieng_lab_depth';

export const DEPTH_META = Object.freeze({
  elementary: Object.freeze({
    id: 'elementary',
    label: 'เริ่มต้น',
    shortLabel: 'เริ่มต้น',
    description: 'ใช้ภาพและตัวอย่างใกล้ตัว ไม่ต้องรู้สูตรมาก่อน',
  }),
  highschool: Object.freeze({
    id: 'highschool',
    label: 'คำนวณ',
    shortLabel: 'คำนวณ',
    description: 'ใช้สูตรพีชคณิตกับตัวเลขจริง ระดับมัธยม',
  }),
  university: Object.freeze({
    id: 'university',
    label: 'เชิงลึก',
    shortLabel: 'เชิงลึก',
    description: 'ที่มาของสมการและข้อจำกัดของแบบจำลอง ระดับมหาวิทยาลัย',
  }),
});

export function normalizeDepth(tier) {
  return DEPTH_TIERS.includes(tier) ? tier : 'elementary';
}

function getDefaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Access to localStorage can throw in restricted browser contexts.
  }
  return null;
}

export function readDepthPreference(storage = null) {
  try {
    const store = storage ?? getDefaultStorage();
    if (!store || typeof store.getItem !== 'function') {
      return 'elementary';
    }
    return normalizeDepth(store.getItem(DEPTH_STORAGE_KEY));
  } catch {
    return 'elementary';
  }
}

export function writeDepthPreference(tier, storage = null) {
  const normalized = normalizeDepth(tier);
  try {
    const store = storage ?? getDefaultStorage();
    if (store && typeof store.setItem === 'function') {
      store.setItem(DEPTH_STORAGE_KEY, normalized);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
  return normalized;
}
