// src/core/depth.js
// 3-tier learning depth configuration and safe storage helpers.

export const DEPTH_TIERS = Object.freeze(['elementary', 'highschool', 'university']);

export const DEPTH_STORAGE_KEY = 'scieng_lab_depth';

export const DEPTH_META = Object.freeze({
  elementary: Object.freeze({
    id: 'elementary',
    label: 'ประถม (เข้าใจง่าย)',
    shortLabel: 'ประถม',
    englishLabel: 'Elementary',
    badge: 'เข้าใจง่าย • เปรียบเทียบเห็นภาพ',
    description: 'เน้นการสังเกตเหตุและผลด้วยภาษาเข้าใจง่ายและตัวอย่างใกล้ตัว',
    color: '#059669',
    bg: '#ecfdf5',
    border: '#a7f3d0',
  }),
  highschool: Object.freeze({
    id: 'highschool',
    label: 'มัธยม (สูตรคำนวณ)',
    shortLabel: 'มัธยม',
    englishLabel: 'High School',
    badge: 'สูตรคำนวณ • ตัวเลขจริง',
    description: 'เชื่อมโยงสมการพีชคณิต การแทนค่าจริง และความสัมพันธ์ของตัวแปร',
    color: '#0284c7',
    bg: '#f0f9ff',
    border: '#bae6fd',
  }),
  university: Object.freeze({
    id: 'university',
    label: 'มหาลัย (เชิงลึก)',
    shortLabel: 'มหาลัย',
    englishLabel: 'University',
    badge: 'เชิงลึก • วิเคราะห์กลศาสตร์',
    description: 'วิเคราะห์เวกเตอร์ การอนุรักษ์พลังงาน/กำลัง และแบบจำลองเชิงอนุพันธ์',
    color: '#4f46e5',
    bg: '#eef2ff',
    border: '#c7d2fe',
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
