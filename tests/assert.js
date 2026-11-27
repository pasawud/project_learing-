// tests/assert.js
// Minimal ES2022 assertion and test runner compatible with jsc -m and browsers.

function logLine(message) {
  if (typeof print === 'function') {
    print(message);
  } else if (typeof console !== 'undefined' && typeof console.log === 'function') {
    console.log(message);
  }
}

function formatValue(val) {
  if (typeof val === 'string') return JSON.stringify(val);
  if (Number.isNaN(val)) return 'NaN';
  return String(val);
}

export function assertEqual(actual, expected, message = '') {
  const bothNaN = Number.isNaN(actual) && Number.isNaN(expected);
  if (actual !== expected && !bothNaN) {
    const detail = `Expected ${formatValue(expected)}, got ${formatValue(actual)}`;
    throw new Error(message ? `${message} (${detail})` : detail);
  }
}

export function assertNear(actual, expected, tolerance = 1e-6, message = '') {
  if (!Number.isFinite(actual) || !Number.isFinite(expected) || Math.abs(actual - expected) > tolerance) {
    const detail = `Expected ${formatValue(actual)} to be within ${tolerance} of ${formatValue(expected)}`;
    throw new Error(message ? `${message} (${detail})` : detail);
  }
}

export function assertTrue(condition, message = '') {
  if (!condition) {
    throw new Error(message || `Expected truthy value, got ${formatValue(condition)}`);
  }
}

export function runSuite(name, tests) {
  let passed = 0;
  let failed = 0;
  const cases = [];

  logLine(`\n=== ${name} ===`);
  for (const [testName, fn] of tests) {
    try {
      fn();
      passed += 1;
      cases.push({ name: testName, ok: true });
      logLine(`  ✓ ${testName}`);
    } catch (err) {
      failed += 1;
      const errMsg = err && err.message ? err.message : String(err);
      cases.push({ name: testName, ok: false, error: errMsg });
      logLine(`  ✗ ${testName}: ${errMsg}`);
    }
  }

  logLine(`${name}: ${passed}/${tests.length} passed`);

  const summary = { name, passed, failed, total: tests.length, cases };
  if (Array.isArray(globalThis.__TEST_RESULTS__)) {
    globalThis.__TEST_RESULTS__.push(summary);
  } else if (failed > 0) {
    throw new Error(`${name}: ${failed} test(s) failed`);
  }

  return summary;
}
