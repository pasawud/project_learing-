// tests/core.test.js
import { runSuite, assertEqual, assertTrue } from './assert.js';
import { DEPTH_TIERS, normalizeDepth, readDepthPreference, writeDepthPreference } from '../src/core/depth.js';
import { formatNumber, renderMath } from '../src/core/mathRender.js';

runSuite('Core Utilities', [
  ['DEPTH_TIERS has 3 ordered levels', () => {
    assertEqual(DEPTH_TIERS.join(','), 'elementary,highschool,university');
  }],
  ['normalizeDepth falls back to elementary on invalid value', () => {
    assertEqual(normalizeDepth('phd'), 'elementary');
    assertEqual(normalizeDepth('highschool'), 'highschool');
  }],
  ['depth preference reads/writes mock storage safely', () => {
    const store = new Map();
    const mockStorage = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    };
    writeDepthPreference('university', mockStorage);
    assertEqual(readDepthPreference(mockStorage), 'university');
  }],
  ['formatNumber handles zero, negatives, NaN gracefully', () => {
    assertEqual(formatNumber(3.14159, 2), '3.14');
    assertEqual(formatNumber(-0.0001, 2), '0.00');
    assertEqual(formatNumber(Number.NaN, 2), '—');
  }],
  ['renderMath uses readable fallback when KaTeX is unavailable', () => {
    const html = renderMath('\\tau = r F', 'τ = r · F');
    assertTrue(html.includes('τ = r · F'));
    assertTrue(!html.includes('undefined'));
  }],
]);
