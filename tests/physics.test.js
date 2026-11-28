// tests/physics.test.js
// Unified headless & browser test runner entry point importing all suites + registry invariants.

import './core.test.js';
import './gears.test.js';
import './torque.test.js';
import './hydraulics.test.js';
import './waves.test.js';
import './vex-iq-specs.test.js';
import './vex-iq-drivetrain.test.js';
import './vex-iq-arm.test.js';
import './vex-iq-pid.test.js';
import './code-library.test.js';

import { runSuite, assertEqual, assertTrue } from './assert.js';
import { parseRoute } from '../src/main.js';
import { DEPTH_TIERS } from '../src/core/depth.js';
import {
  LAB_CATEGORIES,
  LABS,
  getLabById,
  filterLabsByCategory,
} from '../src/labs/registry.js';
import {
  LIBRARY_ENTRIES,
  getLibraryEntriesForLab,
} from '../src/library/catalog.js';

runSuite('Lab Registry Invariants', [
  ['LAB_CATEGORIES defines all, engineering, science, and vex-iq entries', () => {
    assertTrue(Array.isArray(LAB_CATEGORIES), 'LAB_CATEGORIES must be an array');
    const ids = LAB_CATEGORIES.map((c) => c.id);
    assertEqual(ids.join(','), 'all,engineering,science,vex-iq');
    for (const cat of LAB_CATEGORIES) {
      assertTrue(typeof cat.label === 'string' && cat.label.length > 0, `missing label on category ${cat.id}`);
    }
  }],
  ['LABS registers all 7 labs with unique IDs and valid categories', () => {
    assertEqual(LABS.length, 7);
    const ids = LABS.map((lab) => lab.id);
    assertEqual(new Set(ids).size, LABS.length, 'lab IDs must be unique');
    assertEqual(ids.join(','), 'gears,torque,hydraulics,waves,vex-iq-drivetrain,vex-iq-arm,vex-iq-pid');

    const validCategories = new Set(['engineering', 'science', 'vex-iq']);
    for (const lab of LABS) {
      assertTrue(validCategories.has(lab.category), `invalid category on ${lab.id}`);
      assertTrue(typeof lab.title === 'string' && lab.title.length > 0, `missing title on ${lab.id}`);
      assertTrue(typeof lab.subtitle === 'string' && lab.subtitle.length > 0, `missing subtitle on ${lab.id}`);
      assertTrue(Array.isArray(lab.keyVariables) && lab.keyVariables.length > 0, `missing keyVariables on ${lab.id}`);
      assertTrue(lab.defaultState && typeof lab.defaultState === 'object', `missing defaultState on ${lab.id}`);
      assertTrue(lab.defaultAnimState && typeof lab.defaultAnimState === 'object', `missing defaultAnimState on ${lab.id}`);
      assertTrue(Array.isArray(lab.controlsSchema) && lab.controlsSchema.length > 0, `missing controlsSchema on ${lab.id}`);
      assertTrue(typeof lab.stepAnimation === 'function', `missing stepAnimation on ${lab.id}`);
      assertTrue(typeof lab.render === 'function', `missing render on ${lab.id}`);
    }
  }],
  ['getLabById and filterLabsByCategory resolve labs and handle unknown inputs safely', () => {
    assertEqual(getLabById('gears')?.id, 'gears');
    assertEqual(getLabById('waves')?.id, 'waves');
    assertEqual(getLabById('unknown'), null);
    assertEqual(getLabById(''), null);
    assertEqual(getLabById(null), null);

    assertEqual(filterLabsByCategory('all').length, 7);
    assertEqual(filterLabsByCategory('engineering').length, 3);
    assertEqual(filterLabsByCategory('science').length, 1);
    assertEqual(filterLabsByCategory('vex-iq').length, 3);
    assertEqual(filterLabsByCategory('nonexistent').length, 7);
  }],
  ['every lab has >= 3 presets including >= 1 challenge predicate and all 3 depth tiers', () => {
    for (const lab of LABS) {
      assertTrue(lab.summaryByDepth && typeof lab.summaryByDepth === 'object', `missing summaryByDepth on ${lab.id}`);
      for (const tier of DEPTH_TIERS) {
        assertTrue(
          typeof lab.summaryByDepth[tier] === 'string' && lab.summaryByDepth[tier].length > 0,
          `missing summaryByDepth.${tier} on ${lab.id}`,
        );
      }

      assertTrue(Array.isArray(lab.presets) && lab.presets.length >= 3, `${lab.id} must have >= 3 presets`);
      const challengePresets = lab.presets.filter((p) => Boolean(p.isChallenge));
      assertTrue(challengePresets.length >= 1, `${lab.id} must include >= 1 challenge preset`);
      for (const ch of challengePresets) {
        assertTrue(typeof ch.checkChallenge === 'function', `${lab.id} challenge ${ch.id} missing checkChallenge`);
      }

      const state = { ...lab.defaultState };
      const result = lab.compute(state);
      assertTrue(result && typeof result === 'object', `${lab.id}.compute() must return object`);
      assertEqual(typeof lab.getChallengeStatus(state, result, challengePresets[0]), 'boolean');

      for (const tier of DEPTH_TIERS) {
        const knowledge = lab.getKnowledge(state, result, tier);
        assertTrue(knowledge && typeof knowledge.title === 'string' && knowledge.title.length > 0, `${lab.id} missing knowledge title for ${tier}`);
        assertTrue(typeof knowledge.summary === 'string' && knowledge.summary.length > 0, `${lab.id} missing knowledge summary for ${tier}`);
        assertTrue(Array.isArray(knowledge.formulas) && knowledge.formulas.length > 0, `${lab.id} missing formulas for ${tier}`);
        for (const f of knowledge.formulas) {
          assertTrue(f && typeof f === 'object', `${lab.id} (${tier}) formula must be descriptor object`);
          assertTrue(typeof f.label === 'string' && f.label.length > 0, `${lab.id} (${tier}) formula missing label`);
          assertTrue(typeof f.tex === 'string' && f.tex.length > 0, `${lab.id} (${tier}) formula missing tex`);
          assertTrue(typeof f.fallback === 'string' && f.fallback.length > 0, `${lab.id} (${tier}) formula missing fallback`);
        }

        const telemetry = lab.getTelemetry(state, result, tier);
        assertTrue(Array.isArray(telemetry) && telemetry.length > 0, `${lab.id} missing telemetry for ${tier}`);
      }
    }
  }],
  ['parseRoute resolves Hub, Lab, Library catalog, and Library detail routes safely', () => {
    assertEqual(parseRoute('').view, 'hub');
    assertEqual(parseRoute('#').view, 'hub');
    assertEqual(parseRoute('#/').view, 'hub');
    assertEqual(parseRoute('#/lab/gears').view, 'lab');
    assertEqual(parseRoute('#/lab/gears').labId, 'gears');
    assertEqual(parseRoute('#/lab/gears/').view, 'lab');
    assertEqual(parseRoute('#/lab/gears/').labId, 'gears');
    assertEqual(parseRoute('#/library').view, 'library');
    assertEqual(parseRoute('#/library/').view, 'library');
    assertEqual(parseRoute('#/library?q=pid').view, 'library');
    const detail = parseRoute('#/library/ctrl-pid-antiwindup');
    assertEqual(detail.view, 'library-detail');
    assertEqual(detail.entryId, 'ctrl-pid-antiwindup');
    const detailSlash = parseRoute('#/library/ctrl-pid-antiwindup/');
    assertEqual(detailSlash.view, 'library-detail');
    assertEqual(detailSlash.entryId, 'ctrl-pid-antiwindup');
    assertEqual(parseRoute('#/foo').view, 'not-found');
    assertEqual(parseRoute('#/lab/').view, 'not-found');
  }],
  ['library entries cross-link cleanly to valid labs and expose reverse lookup', () => {
    for (const entry of LIBRARY_ENTRIES) {
      if (entry.relatedLabId) {
        assertTrue(Boolean(getLabById(entry.relatedLabId)), `broken relatedLabId "${entry.relatedLabId}" on ${entry.id}`);
      }
    }
    assertEqual(getLibraryEntriesForLab('vex-iq-pid').length, 4);
    assertEqual(getLibraryEntriesForLab('vex-iq-drivetrain').length, 2);
    assertEqual(getLibraryEntriesForLab('gears').length, 1);
    assertEqual(getLibraryEntriesForLab('torque').length, 0);
    assertEqual(getLibraryEntriesForLab(null).length, 0);
  }],
]);
