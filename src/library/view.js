// src/library/view.js
// DOM views for #/library (Searchable Code & Formula Catalog) and #/library/:id (Pattern Detail + Live Simulator).
// Safe to import in headless JS environments (zero top-level window/document access).

import { normalizeDepth } from '../core/depth.js';
import { escapeHtml } from '../core/mathRender.js';
import { createLabControls, renderKnowledgePanel, renderTelemetry } from '../core/controls.js';
import { highlightCode } from './codeHighlight.js';
import {
  LIBRARY_CATEGORIES,
  LIBRARY_LEVELS,
  filterLibraryEntries,
  getLibraryEntryById,
} from './catalog.js';

const LEVEL_LABELS = Object.freeze({
  fundamental: 'พื้นฐาน (Fundamental)',
  intermediate: 'กลาง (Intermediate)',
  advanced: 'สูง (Advanced)',
});

const CATEGORY_LABELS = Object.freeze({
  control: 'การควบคุม & PID',
  math: 'การคำนวณ (Math)',
});

function cloneParams(obj) {
  return obj && typeof obj === 'object' ? { ...obj } : {};
}

function copyText(text, doc) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text, doc));
  }
  return fallbackCopy(text, doc);
}

function fallbackCopy(text, doc) {
  try {
    const ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    doc.execCommand('copy');
    doc.body.removeChild(ta);
  } catch {
    // Ignore clipboard restriction errors in sandboxed frames.
  }
  return Promise.resolve();
}

export function mountLibraryCatalog(appEl, appState, registerDepthHandler) {
  if (!appState.libraryFilter) {
    appState.libraryFilter = { query: '', category: 'all', level: 'all' };
  }
  const filter = appState.libraryFilter;

  const categoryPillsHtml = LIBRARY_CATEGORIES.map((c) => {
    const active = filter.category === c.id;
    return `
      <button type="button" class="filter-pill ${active ? 'is-active' : ''}" data-lib-cat="${escapeHtml(c.id)}" aria-pressed="${active ? 'true' : 'false'}">
        ${escapeHtml(c.label)}
      </button>
    `;
  }).join('');

  const levelPillsHtml = LIBRARY_LEVELS.map((l) => {
    const active = filter.level === l.id;
    return `
      <button type="button" class="filter-pill ${active ? 'is-active' : ''}" data-lib-lvl="${escapeHtml(l.id)}" aria-pressed="${active ? 'true' : 'false'}">
        ${escapeHtml(l.label)}
      </button>
    `;
  }).join('');

  appEl.innerHTML = `
    <div class="page">
    <section class="hub-hero">
      <div class="hub-hero-top">
        <h1>คลังโค้ดและสูตร</h1>
      </div>
      <p>
        โค้ดหุ่นยนต์และสูตรคำนวณที่เอาไปใช้ได้จริง มีทั้ง Pseudocode และ C++17 ทุกบทมีตัวจำลองให้ปรับค่าดูผล
      </p>
      <div class="library-search-row">
        <input
          type="search"
          class="library-search-input"
          data-lib-search
          placeholder="ค้นหา เช่น PID, Encoder, Arcade"
          value="${escapeHtml(filter.query)}"
          aria-label="ค้นหาในคลังโค้ดและสูตร"
        />
        <span class="library-count" data-lib-count></span>
      </div>
    </section>

    <div class="library-filters">
      <div class="hub-filters" role="group" aria-label="หมวดหมู่คลังโค้ด">
        ${categoryPillsHtml}
      </div>
      <div class="hub-filters" role="group" aria-label="ระดับความยาก">
        ${levelPillsHtml}
      </div>
    </div>

    <section class="lab-grid" data-lib-results aria-label="รายการในคลังโค้ด"></section>
    </div>
  `;

  const searchInput = appEl.querySelector('[data-lib-search]');
  const countEl = appEl.querySelector('[data-lib-count]');
  const resultsEl = appEl.querySelector('[data-lib-results]');

  function renderCards() {
    const tier = normalizeDepth(appState.depth);
    const entries = filterLibraryEntries(filter);
    countEl.textContent = `พบ ${entries.length} รายการ`;

    if (entries.length === 0) {
      resultsEl.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p style="margin: 0;">ไม่พบรายการที่ตรงกับ “${escapeHtml(filter.query)}” — ลองล้างคำค้นหรือเลือกหมวด "ทั้งหมด"</p>
        </div>
      `;
      return;
    }

    resultsEl.innerHTML = entries.map((entry) => {
      const levelLabel = LEVEL_LABELS[entry.level] ?? entry.level;
      const catLabel = CATEGORY_LABELS[entry.category] ?? entry.category;
      const summary = entry.summaryByDepth?.[tier] ?? entry.subtitle;
      const tagsHtml = (entry.tags || []).slice(0, 4)
        .map((tag) => `<span class="var-chip">${escapeHtml(tag)}</span>`)
        .join('');

      return `
        <article class="lab-card" data-entry-id="${escapeHtml(entry.id)}">
          <div class="lab-card-head">
            <span class="level-badge level-badge--${escapeHtml(entry.level)}">${escapeHtml(levelLabel)}</span>
            <span class="lab-category-tag lab-category-tag--${escapeHtml(entry.category)}">${escapeHtml(catLabel)}</span>
          </div>
          <div>
            <h2 class="lab-card-title">${escapeHtml(entry.title)}</h2>
            <div class="lab-card-en">${escapeHtml(entry.subtitle)}</div>
          </div>
          <p class="lab-card-summary">${escapeHtml(summary)}</p>
          <div class="lab-card-vars">${tagsHtml}</div>
          <a href="#/library/${encodeURIComponent(entry.id)}" class="btn-primary">
            ดูโค้ดและทดลอง
          </a>
        </article>
      `;
    }).join('');
  }

  const onInput = () => {
    filter.query = searchInput.value;
    renderCards();
  };
  searchInput.addEventListener('input', onInput);

  for (const btn of appEl.querySelectorAll('[data-lib-cat]')) {
    btn.addEventListener('click', () => {
      filter.category = btn.dataset.libCat || 'all';
      for (const b of appEl.querySelectorAll('[data-lib-cat]')) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      renderCards();
    });
  }

  for (const btn of appEl.querySelectorAll('[data-lib-lvl]')) {
    btn.addEventListener('click', () => {
      filter.level = btn.dataset.libLvl || 'all';
      for (const b of appEl.querySelectorAll('[data-lib-lvl]')) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      renderCards();
    });
  }

  registerDepthHandler(() => {
    renderCards();
  });

  renderCards();

  return () => {
    searchInput.removeEventListener('input', onInput);
  };
}

export function mountLibraryDetail(appEl, entryId, appState, registerDepthHandler) {
  const entry = getLibraryEntryById(entryId);
  if (!entry) {
    appEl.innerHTML = `
      <div class="page">
      <section class="empty-state">
        <h1>ไม่พบ “${escapeHtml(entryId)}” ในคลัง</h1>
        <p>ลิงก์อาจพิมพ์ผิด เลือกจากรายการในคลังได้เลย</p>
        <p style="margin-bottom: 0;">
          <a href="#/library" class="btn-primary">กลับคลังโค้ดและสูตร</a>
        </p>
      </section>
      </div>
    `;
    registerDepthHandler(null);
    return () => {};
  }

  const simParams = cloneParams(entry.defaultSimParams);
  let codeViewMode = 'cpp'; // 'pseudocode' | 'cpp' | 'split'
  let copyTimer = null;

  const relatedLabLink = entry.relatedLabId
    ? `<a href="#/lab/${encodeURIComponent(entry.relatedLabId)}" class="btn-secondary">เปิดบทเรียนที่เกี่ยวข้อง</a>`
    : '';

  appEl.innerHTML = `
    <div class="page">
    <div class="lab-header">
      <div class="lab-title-block">
        <a href="#/library" class="lab-back-link">คลังโค้ดและสูตร</a>
        <h1 class="lab-title">${escapeHtml(entry.title)}</h1>
        <p class="library-detail-subtitle">${escapeHtml(entry.subtitle)}</p>
      </div>
      <div class="library-detail-actions">
        ${relatedLabLink}
      </div>
    </div>

    <div class="library-detail-grid">
      <div class="library-code-col">
        <section class="panel-card code-viewer-card">
          <div class="code-viewer-head">
            <div class="segmented-control" role="group" aria-label="เลือกรูปแบบโค้ด">
              <button type="button" class="segmented-btn" data-code-tab="pseudocode">Pseudocode</button>
              <button type="button" class="segmented-btn is-active" data-code-tab="cpp">C++17</button>
              <button type="button" class="segmented-btn code-split-btn" data-code-tab="split">เทียบคู่กัน</button>
            </div>
            <button type="button" class="btn-secondary code-copy-btn" data-copy-code>คัดลอกโค้ด</button>
          </div>
          <div class="code-panes" data-code-panes></div>
        </section>

        <div data-lib-knowledge></div>
      </div>

      <div class="library-sim-col">
        <section class="panel-card canvas-card">
          <div class="panel-title">
            <span>ผลเมื่อรันโค้ดนี้</span>
            <button type="button" class="btn-secondary library-toolbar-btn" data-lib-reset>คืนค่าเริ่มต้น</button>
          </div>
          <div class="canvas-frame">
            <canvas class="lab-canvas" aria-label="กราฟจำลองการทำงานของแพตเทิร์น"></canvas>
          </div>
        </section>

        <section class="panel-card">
          <h2 class="panel-title">ค่าที่โค้ดคำนวณได้</h2>
          <div data-lib-telemetry></div>
        </section>

        <section class="panel-card">
          <h2 class="panel-title">ปรับค่า</h2>
          <div data-lib-controls></div>
        </section>
      </div>
    </div>
    </div>
  `;

  const codePanesEl = appEl.querySelector('[data-code-panes]');
  const copyBtn = appEl.querySelector('[data-copy-code]');
  const knowledgeEl = appEl.querySelector('[data-lib-knowledge]');
  const telemetryEl = appEl.querySelector('[data-lib-telemetry]');
  const controlsEl = appEl.querySelector('[data-lib-controls]');
  const canvas = appEl.querySelector('.lab-canvas');
  const resetBtn = appEl.querySelector('[data-lib-reset]');
  const tabBtns = Array.from(appEl.querySelectorAll('[data-code-tab]'));

  function renderCodePanes() {
    for (const btn of tabBtns) {
      const active = btn.dataset.codeTab === codeViewMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }

    if (codeViewMode === 'split') {
      codePanesEl.className = 'code-panes code-panes--split';
      codePanesEl.innerHTML = `
        <div class="code-pane">
          <div class="code-pane-label">Pseudocode</div>
          <pre class="code-block"><code>${highlightCode(entry.pseudocode, 'pseudocode')}</code></pre>
        </div>
        <div class="code-pane">
          <div class="code-pane-label">C++17</div>
          <pre class="code-block"><code>${highlightCode(entry.cpp, 'cpp')}</code></pre>
        </div>
      `;
    } else {
      const isPseudo = codeViewMode === 'pseudocode';
      codePanesEl.className = 'code-panes';
      codePanesEl.innerHTML = `
        <div class="code-pane">
          <div class="code-pane-label">${isPseudo ? 'Pseudocode' : 'C++17'}</div>
          <pre class="code-block"><code>${highlightCode(isPseudo ? entry.pseudocode : entry.cpp, isPseudo ? 'pseudocode' : 'cpp')}</code></pre>
        </div>
      `;
    }
  }

  function syncSim() {
    const tier = normalizeDepth(appState.depth);
    const result = entry.compute(simParams);
    renderTelemetry(telemetryEl, entry.getTelemetry(simParams, result));
    renderKnowledgePanel(knowledgeEl, entry.getKnowledge(simParams, result, tier), tier);
    entry.render(canvas, simParams, result);
  }

  const controlsController = createLabControls({
    container: controlsEl,
    schema: entry.controlsSchema,
    state: simParams,
    depth: appState.depth,
    onChange() {
      syncSim();
    },
  });

  for (const btn of tabBtns) {
    btn.addEventListener('click', () => {
      codeViewMode = btn.dataset.codeTab || 'cpp';
      renderCodePanes();
    });
  }

  copyBtn.addEventListener('click', () => {
    const source = codeViewMode === 'pseudocode'
      ? entry.pseudocode
      : codeViewMode === 'split'
        ? `/* Pseudocode */\n${entry.pseudocode}\n\n/* C++17 */\n${entry.cpp}`
        : entry.cpp;
    copyText(source, appEl.ownerDocument).then(() => {
      copyBtn.textContent = 'คัดลอกแล้ว';
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyBtn.textContent = 'คัดลอกโค้ด';
      }, 1800);
    });
  });

  resetBtn.addEventListener('click', () => {
    Object.assign(simParams, cloneParams(entry.defaultSimParams));
    controlsController.update(simParams, appState.depth);
    syncSim();
  });

  const onResize = () => {
    const result = entry.compute(simParams);
    entry.render(canvas, simParams, result);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onResize);
  }

  registerDepthHandler(() => {
    controlsController.update(simParams, appState.depth);
    syncSim();
  });

  renderCodePanes();
  syncSim();

  return () => {
    if (copyTimer) clearTimeout(copyTimer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', onResize);
    }
    controlsController.destroy();
  };
}
