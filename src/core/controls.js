// src/core/controls.js
// Declarative UI builders for lab controls, telemetry strips, presets, challenges, and knowledge cards.
// Safe to import in headless JS environments (accesses document only when builder functions are called).

import { normalizeDepth } from './depth.js';
import { escapeHtml, formatNumber, renderMath } from './mathRender.js';

function isControlVisible(item, state, depth) {
  if (typeof item.visible === 'function') {
    return Boolean(item.visible(state, depth));
  }
  return true;
}

function isControlDisabled(item, state, depth) {
  if (typeof item.disabled === 'function') {
    return Boolean(item.disabled(state, depth));
  }
  return Boolean(item.disabled);
}

function formatControlValue(item, value) {
  if (typeof item.format === 'function') {
    return item.format(value);
  }
  const decimals = Number.isInteger(item.decimals) ? item.decimals : 0;
  const formatted = typeof value === 'number' ? formatNumber(value, decimals) : String(value ?? '');
  return item.unit ? `${formatted} ${item.unit}` : formatted;
}

export function createLabControls({ container, schema, state, depth, onChange }) {
  let currentState = state;
  let currentDepth = normalizeDepth(depth);
  const refs = new Map();

  function emitChange(key, value) {
    currentState[key] = value;
    if (typeof onChange === 'function') {
      onChange(key, value, currentState);
    }
    syncUI();
  }

  function build() {
    container.innerHTML = '';
    refs.clear();

    const doc = container.ownerDocument;
    const list = doc.createElement('div');
    list.className = 'controls-list';

    for (const item of schema) {
      const group = doc.createElement('div');
      group.className = `control-group control-group--${item.type || 'range'}`;
      group.dataset.controlKey = item.key;

      if (item.type === 'segmented' || item.type === 'select' || item.type === 'pills') {
        const header = doc.createElement('div');
        header.className = 'control-header';
        const label = doc.createElement('span');
        label.className = 'control-label';
        label.textContent = item.label;
        header.appendChild(label);
        group.appendChild(header);

        const wrap = doc.createElement('div');
        wrap.className = item.type === 'segmented' ? 'segmented-control' : 'pill-select';
        const buttons = [];

        for (const opt of item.options || []) {
          const btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = item.type === 'segmented' ? 'segmented-btn' : 'pill-btn';
          btn.dataset.value = String(opt.value);
          btn.textContent = opt.label;
          btn.addEventListener('click', () => {
            if (isControlDisabled(item, currentState, currentDepth)) return;
            emitChange(item.key, opt.value);
          });
          wrap.appendChild(btn);
          buttons.push({ btn, value: opt.value });
        }

        group.appendChild(wrap);
        if (item.help) {
          const help = doc.createElement('p');
          help.className = 'control-help';
          help.textContent = item.help;
          group.appendChild(help);
        }

        refs.set(item.key, { item, group, buttons });
      } else {
        // Default: range slider
        const header = doc.createElement('div');
        header.className = 'control-header';

        const labelEl = doc.createElement('label');
        labelEl.className = 'control-label';
        const inputId = `ctrl-${item.key}`;
        labelEl.setAttribute('for', inputId);
        labelEl.textContent = item.label;

        const badge = doc.createElement('span');
        badge.className = 'control-value';

        header.appendChild(labelEl);
        header.appendChild(badge);
        group.appendChild(header);

        const input = doc.createElement('input');
        input.id = inputId;
        input.type = 'range';
        input.className = 'control-slider';
        input.min = String(item.min ?? 0);
        input.max = String(item.max ?? 100);
        input.step = String(item.step ?? 1);
        input.value = String(currentState[item.key] ?? item.min ?? 0);

        input.addEventListener('input', () => {
          const numeric = Number(input.value);
          badge.textContent = formatControlValue(item, numeric);
          emitChange(item.key, numeric);
        });

        group.appendChild(input);

        if (item.help || item.lockedNote) {
          const help = doc.createElement('p');
          help.className = 'control-help';
          help.textContent = item.help || '';
          group.appendChild(help);
          refs.set(item.key, { item, group, input, badge, help });
        } else {
          refs.set(item.key, { item, group, input, badge, help: null });
        }
      }

      list.appendChild(group);
    }

    container.appendChild(list);
    syncUI();
  }

  function syncUI() {
    for (const [key, ref] of refs.entries()) {
      const { item, group, input, badge, buttons, help } = ref;
      const visible = isControlVisible(item, currentState, currentDepth);
      const disabled = isControlDisabled(item, currentState, currentDepth);

      group.hidden = !visible;
      group.classList.toggle('is-disabled', disabled);

      if (buttons) {
        for (const entry of buttons) {
          const active = currentState[key] === entry.value;
          entry.btn.classList.toggle('is-active', active);
          entry.btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          entry.btn.disabled = disabled;
        }
      }

      if (input && badge) {
        const val = currentState[key];
        if (Number(input.value) !== Number(val)) {
          input.value = String(val);
        }
        input.disabled = disabled;
        badge.textContent = formatControlValue(item, val);
        if (help && item.lockedNote) {
          help.textContent = disabled ? item.lockedNote : (item.help || '');
        }
      }
    }
  }

  build();

  return {
    update(nextState = currentState, nextDepth = currentDepth) {
      currentState = nextState;
      currentDepth = normalizeDepth(nextDepth);
      syncUI();
    },
    destroy() {
      refs.clear();
      container.innerHTML = '';
    },
  };
}

export function renderTelemetry(container, items = []) {
  if (!container) return;
  const html = items.map((item) => {
    const tone = item.tone || 'neutral';
    const unitHtml = item.unit ? ` <span class="telemetry-unit">${escapeHtml(item.unit)}</span>` : '';
    const subHtml = item.subtext ? `<div class="telemetry-sub">${escapeHtml(item.subtext)}</div>` : '';
    return `
      <div class="telemetry-card telemetry-card--${escapeHtml(tone)}">
        <div class="telemetry-label">${escapeHtml(item.label)}</div>
        <div class="telemetry-value">${escapeHtml(String(item.value ?? '—'))}${unitHtml}</div>
        ${subHtml}
      </div>
    `;
  }).join('');

  container.innerHTML = `<div class="telemetry-grid">${html}</div>`;
}

function paramsMatchState(params, state) {
  if (!params || !state) return false;
  const entries = Object.entries(params);
  return entries.length > 0 && entries.every(([key, val]) => state[key] === val);
}

export function renderPresets(container, presets = [], state = {}, onSelect = null, { solved = false, activeChallenge = null } = {}) {
  if (!container) return;
  // The list is rebuilt on every change, so put keyboard focus back where it was.
  const doc = container.ownerDocument;
  const focused = [...container.querySelectorAll('.preset-btn')].indexOf(doc.activeElement);
  container.innerHTML = '';
  const wrap = doc.createElement('div');
  wrap.className = 'preset-list';

  for (const preset of presets) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    const isChallenge = Boolean(preset.isChallenge);
    const isActive = isChallenge ? preset === activeChallenge : !activeChallenge && paramsMatchState(preset.params, state);
    btn.className = [
      'preset-btn',
      isChallenge ? 'preset-btn--challenge' : '',
      isActive ? 'is-active' : '',
    ].filter(Boolean).join(' ');

    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    const tag = isChallenge ? `<span class="preset-tag">${solved ? 'ภารกิจ (ทำสำเร็จแล้ว)' : 'ภารกิจ'}</span>` : '';
    btn.innerHTML = `${tag}<span class="preset-title">${escapeHtml(preset.label)}</span>`;

    if (preset.description) {
      btn.title = preset.description;
    }

    btn.addEventListener('click', () => {
      if (typeof onSelect === 'function') {
        onSelect(preset);
      }
    });

    wrap.appendChild(btn);
  }

  container.appendChild(wrap);
  if (focused >= 0) wrap.children[focused]?.focus({ preventScroll: true });
}

export function renderChallengeBanner(container, challenge, isPassed) {
  if (!container) return;
  if (!challenge) {
    container.innerHTML = '';
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const statusClass = isPassed ? 'challenge-banner--passed' : 'challenge-banner--pending';
  const badgeText = isPassed ? 'ทำภารกิจสำเร็จ' : 'ภารกิจ';
  const text = challenge.targetText || challenge.description || challenge.label;

  container.innerHTML = `
    <div class="challenge-banner ${statusClass}" role="status" aria-live="polite">
      <div class="challenge-body">
        <div class="challenge-title">${escapeHtml(badgeText)}</div>
        <div class="challenge-desc">${escapeHtml(text)}</div>
      </div>
    </div>
  `;
}

export function renderKnowledgePanel(container, content, depth) {
  if (!container || !content) return;
  const tier = normalizeDepth(depth);

  const bulletsHtml = (content.bullets || []).length > 0
    ? `<ul class="knowledge-bullets">${content.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
    : '';

  const formulasHtml = (content.formulas || []).length > 0
    ? `<div class="knowledge-formulas">${content.formulas.map((f) => `
        <div class="formula-row">
          <div class="formula-label">${escapeHtml(f.label)}</div>
          <div class="formula-math">${renderMath(f.tex, f.fallback, Boolean(f.displayMode))}</div>
        </div>
      `).join('')}</div>`
    : '';

  const analogyHtml = content.analogy
    ? `<div class="knowledge-analogy"><strong>เปรียบเทียบให้เห็นภาพ:</strong> ${escapeHtml(content.analogy)}</div>`
    : '';

  const noteHtml = content.note
    ? `<div class="knowledge-note">${escapeHtml(content.note)}</div>`
    : '';

  container.innerHTML = `
    <section class="knowledge-card knowledge-card--${escapeHtml(tier)}">
      <div class="knowledge-head">
        <p class="knowledge-live">จากค่าที่คุณตั้งตอนนี้</p>
        <h3 class="knowledge-title">${escapeHtml(content.title || '')}</h3>
      </div>
      <p class="knowledge-summary">${escapeHtml(content.summary || '')}</p>
      ${analogyHtml}
      ${bulletsHtml}
      ${formulasHtml}
      ${noteHtml}
    </section>
  `;
}
