// src/core/mathRender.js
// Number formatting and KaTeX math rendering with clean offline HTML/Unicode fallback.

export function formatNumber(value, decimals = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  const digits = Number.isInteger(decimals) && decimals >= 0 ? decimals : 2;
  const fixed = value.toFixed(digits);
  // Normalize '-0' / '-0.00' to positive zero string.
  if (Number(fixed) === 0) {
    return (0).toFixed(digits);
  }
  return fixed;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderMath(tex, fallbackText = '', displayMode = false) {
  const katex = typeof globalThis !== 'undefined' ? globalThis.katex : undefined;
  if (katex && typeof katex.renderToString === 'function') {
    try {
      return katex.renderToString(String(tex ?? ''), {
        displayMode: Boolean(displayMode),
        throwOnError: false,
        strict: false,
      });
    } catch {
      // Fall back to clean Unicode/HTML representation below.
    }
  }

  const text = fallbackText !== undefined && fallbackText !== null && fallbackText !== ''
    ? String(fallbackText)
    : String(tex ?? '');
  const cls = displayMode ? 'math-fallback math-fallback--block' : 'math-fallback';
  return `<code class="${cls}">${escapeHtml(text)}</code>`;
}

export function mountMath(el, tex, fallbackText = '', displayMode = false) {
  if (!el) return;
  el.innerHTML = renderMath(tex, fallbackText, displayMode);
}
