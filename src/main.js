// src/main.js
// SPA hash router (#/ Hub and #/lab/:id Lab Workspace), global depth switcher, and animation lifecycle.
// Guarded so importing this module in headless jsc has no top-level window/document side effects.

import {
  DEPTH_META,
  normalizeDepth,
  readDepthPreference,
  writeDepthPreference,
} from './core/depth.js';
import { escapeHtml } from './core/mathRender.js';
import {
  createLabControls,
  renderChallengeBanner,
  renderKnowledgePanel,
  renderPresets,
  renderTelemetry,
} from './core/controls.js';
import {
  LAB_CATEGORIES,
  filterLabsByCategory,
  getLabById,
} from './labs/registry.js';
import { mountLibraryCatalog, mountLibraryDetail } from './library/view.js';
import { getLibraryEntriesForLab, getLibraryEntryById } from './library/catalog.js';

const CATEGORY_LABELS = Object.freeze({
  engineering: 'วิศวกรรม (Engineering)',
  science: 'วิทยาศาสตร์ (Science)',
  'vex-iq': 'VEX IQ (Robotics)',
});

function cloneData(value) {
  if (Array.isArray(value)) {
    return value.map((item) => cloneData(item));
  }
  if (value && typeof value === 'object') {
    const copy = {};
    for (const [key, val] of Object.entries(value)) {
      copy[key] = cloneData(val);
    }
    return copy;
  }
  return value;
}

function splitTitle(fullTitle) {
  const match = String(fullTitle ?? '').match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!match) {
    return { primary: String(fullTitle ?? ''), secondary: '' };
  }
  return { primary: match[1].trim(), secondary: match[2].trim() };
}

function getLabIconSvg(labId) {
  switch (labId) {
    case 'gears':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="10.5" cy="16" r="5.5" />
        <circle cx="10.5" cy="16" r="2" fill="currentColor" />
        <circle cx="20" cy="9.5" r="4" stroke="#ea580c" />
        <path d="M10.5 8v2M10.5 22v2M2.5 16h2M16.5 16h2" stroke-linecap="round" />
      </svg>`;
    case 'torque':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 17h20" />
        <path d="M14 17l-3.5 6h7L14 17z" fill="currentColor" fill-opacity="0.16" />
        <path d="M7 8v7M7 15l-2.5-2.5M7 15l2.5-2.5" stroke="#4f46e5" />
        <path d="M21 10v5M21 15l-2-2M21 15l2-2" stroke="#ea580c" />
      </svg>`;
    case 'hydraulics':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 7v14h18V9" />
        <path d="M9 7v10h10V9" />
        <path d="M5 14h4M19 15h4" stroke="#0284c7" />
        <path d="M7 4v5M7 9l-2-2M7 9l2-2" stroke="#4f46e5" />
        <path d="M21 10V5M21 5l-2 2M21 5l2 2" stroke="#ea580c" />
      </svg>`;
    case 'waves':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 15c2.2-6 4.4-6 6.6 0s4.4 6 6.6 0 4.4-6 6.6 0 2.2 3 2.2 0" stroke="#0284c7" />
        <circle cx="9.6" cy="10.5" r="2" fill="#4f46e5" stroke="none" />
        <circle cx="16.2" cy="19.5" r="2" fill="#ea580c" stroke="none" />
      </svg>`;
    case 'vex-iq-drivetrain':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4" y="9" width="20" height="8" rx="3" />
        <circle cx="9" cy="19" r="3.5" stroke="#4f46e5" />
        <circle cx="19" cy="19" r="3.5" stroke="#ea580c" />
        <path d="M12 6l4 0M14 4v4" stroke="#0284c7" />
      </svg>`;
    case 'vex-iq-arm':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 23V8M4 23h8" />
        <path d="M6 15l14-6" stroke="#4f46e5" stroke-width="2.4" />
        <path d="M6 9l8 3" stroke="#ea580c" />
        <rect x="19" y="6" width="5" height="5" rx="1" stroke="#ea580c" />
      </svg>`;
    case 'vex-iq-pid':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 21h20" />
        <path d="M4 10h20" stroke="#059669" stroke-dasharray="3 2" />
        <path d="M4 21c3-11 6-14 10-12 3 1.5 5 1 10 1" stroke="#4f46e5" />
      </svg>`;
    default:
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="14" cy="14" r="8" />
      </svg>`;
  }
}

export function parseRoute(hash) {
  const withoutHash = String(hash ?? '').replace(/^#/, '');
  const withoutQuery = withoutHash.split('?')[0];
  const raw = withoutQuery.replace(/\/+$/, '');
  if (!raw) {
    return { view: 'hub' };
  }
  if (raw === '/library') {
    return { view: 'library' };
  }
  const libMatch = raw.match(/^\/library\/([^/]+)$/);
  if (libMatch) {
    let entryId = libMatch[1];
    try {
      entryId = decodeURIComponent(entryId);
    } catch {
      // Keep raw segment if URI decoding fails.
    }
    return { view: 'library-detail', entryId };
  }
  const labMatch = raw.match(/^\/lab\/([^/]+)$/);
  if (labMatch) {
    let labId = labMatch[1];
    try {
      labId = decodeURIComponent(labId);
    } catch {
      // Keep raw segment if URI decoding fails.
    }
    return { view: 'lab', labId };
  }
  return { view: 'not-found', path: raw };
}

export function boot() {
  const appEl = document.getElementById('app');
  if (!appEl) return null;

  const depthButtons = Array.from(document.querySelectorAll('[data-depth-switcher] .depth-btn'));
  const navLinks = Array.from(document.querySelectorAll('[data-primary-nav] .primary-nav-link'));

  const appState = {
    depth: readDepthPreference(),
    hubCategory: 'all',
    libraryFilter: { query: '', category: 'all', level: 'all' },
  };

  let activeTeardown = null;
  let activeDepthHandler = null;

  function syncPrimaryNav(routeView) {
    const isLibrary = routeView === 'library' || routeView === 'library-detail';
    const isLabs = routeView === 'hub' || routeView === 'lab';
    for (const link of navLinks) {
      const target = link.dataset.nav;
      const active = (target === 'library' && isLibrary) || (target === 'labs' && isLabs);
      link.classList.toggle('is-active', active);
      link.setAttribute('aria-current', active ? 'page' : 'false');
    }
  }

  function syncDepthSwitcher() {
    for (const btn of depthButtons) {
      const active = btn.dataset.depth === appState.depth;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function cleanupView() {
    if (typeof activeTeardown === 'function') {
      activeTeardown();
    }
    activeTeardown = null;
    activeDepthHandler = null;
  }

  function renderHub() {
    cleanupView();
    const tier = normalizeDepth(appState.depth);
    const meta = DEPTH_META[tier];
    const labs = filterLabsByCategory(appState.hubCategory);

    const filterButtonsHtml = LAB_CATEGORIES.map((cat) => {
      const active = appState.hubCategory === cat.id;
      return `
        <button
          type="button"
          class="filter-pill ${active ? 'is-active' : ''}"
          data-category="${escapeHtml(cat.id)}"
          aria-pressed="${active ? 'true' : 'false'}"
        >
          ${escapeHtml(cat.label)}
        </button>
      `;
    }).join('');

    const cardsHtml = labs.map((lab) => {
      const { primary, secondary } = splitTitle(lab.title);
      const summary = lab.summaryByDepth?.[tier] ?? lab.subtitle;
      const categoryLabel = CATEGORY_LABELS[lab.category] ?? lab.category;
      const varsHtml = (lab.keyVariables || [])
        .map((v) => `<span class="var-chip">${escapeHtml(v)}</span>`)
        .join('');

      return `
        <article class="lab-card" data-lab-id="${escapeHtml(lab.id)}">
          <div class="lab-card-head">
            <div class="lab-card-icon" aria-hidden="true">${getLabIconSvg(lab.id)}</div>
            <span class="lab-category-tag lab-category-tag--${escapeHtml(lab.category)}">${escapeHtml(categoryLabel)}</span>
          </div>
          <div>
            <h2 class="lab-card-title">${escapeHtml(primary)}</h2>
            ${secondary ? `<div class="lab-card-en">${escapeHtml(secondary)}</div>` : ''}
          </div>
          <p class="lab-card-summary">${escapeHtml(summary)}</p>
          <div class="lab-card-vars">${varsHtml}</div>
          <a href="#/lab/${encodeURIComponent(lab.id)}" class="btn-primary">
            เข้าทดลอง (Open Lab) →
          </a>
        </article>
      `;
    }).join('');

    appEl.innerHTML = `
      <section class="hub-hero">
        <div class="hub-hero-top">
          <h1>ปรับตัวแปร สังเกตผล และเปลี่ยนระดับความลึกได้ทันที</h1>
          <span class="depth-badge depth-badge--${escapeHtml(tier)}">${escapeHtml(meta.label)}</span>
        </div>
        <p>
          ${escapeHtml(meta.description)} — แหล่งรวมห้องทดลองเสมือนด้านวิศวกรรมและวิทยาศาสตร์
          (Adjust, Observe, Switch Depth)
        </p>
      </section>

      <div class="hub-filters" role="group" aria-label="หมวดหมู่ห้องทดลอง">
        ${filterButtonsHtml}
      </div>

      <section class="lab-grid" aria-label="รายการห้องทดลอง">
        ${cardsHtml}
      </section>
    `;

    for (const pill of appEl.querySelectorAll('.filter-pill')) {
      pill.addEventListener('click', () => {
        appState.hubCategory = pill.dataset.category || 'all';
        renderHub();
      });
    }

    activeDepthHandler = () => {
      renderHub();
    };
  }

  function renderUnknownLab(labId) {
    cleanupView();
    appEl.innerHTML = `
      <section class="empty-state">
        <h1 class="lab-title">ไม่พบห้องทดลอง “${escapeHtml(labId)}”</h1>
        <p>
          ไม่พบหัวข้อการทดลองที่ระบุ (Lab not found) — กรุณาเลือกห้องทดลองจากหน้าหลัก
        </p>
        <p style="margin-bottom: 0;">
          <a href="#/" class="btn-primary">← กลับหน้าหลัก (Back to Hub)</a>
        </p>
      </section>
    `;
    activeDepthHandler = null;
  }

  function renderNotFound(path) {
    cleanupView();
    appEl.innerHTML = `
      <section class="empty-state">
        <h1 class="lab-title">ไม่พบหน้าที่ต้องการ “${escapeHtml(path)}”</h1>
        <p>
          เส้นทางที่ระบุไม่ถูกต้องหรือไม่มีอยู่ในระบบ (Page not found) — กรุณาเลือกกลับหน้าหลักหรือไปยังคลังโค้ด &amp; สูตร
        </p>
        <div class="library-detail-actions" style="justify-content: center;">
          <a href="#/" class="btn-primary">← กลับหน้าหลัก (Back to Hub)</a>
          <a href="#/library" class="btn-secondary">ไปยังคลังโค้ด &amp; สูตร (Library) →</a>
        </div>
      </section>
    `;
    activeDepthHandler = null;
  }

  function renderLab(lab) {
    cleanupView();

    const tier = normalizeDepth(appState.depth);
    const meta = DEPTH_META[tier];

    const labState = cloneData(lab.defaultState);
    let animState = cloneData(lab.defaultAnimState);
    let result = lab.compute(labState);
    let activeChallenge = null;
    let isPlaying = true;
    let rafId = null;
    let lastTimestamp = null;

    const relatedEntries = getLibraryEntriesForLab(lab.id);
    const relatedCodeHtml = relatedEntries.length > 0
      ? `
        <section class="panel-card related-code-card">
          <h2 class="panel-title">โค้ด &amp; สูตรที่เกี่ยวข้อง (Related Code)</h2>
          <ul class="related-code-list">
            ${relatedEntries.map((entry) => `
              <li>
                <a href="#/library/${encodeURIComponent(entry.id)}" class="related-code-link">
                  <span class="related-code-title">${escapeHtml(entry.title)}</span>
                  <span class="related-code-sub">${escapeHtml(entry.subtitle)}</span>
                </a>
              </li>
            `).join('')}
          </ul>
        </section>
      `
      : '';

    appEl.innerHTML = `
      <div class="lab-header">
        <div class="lab-title-block">
          <a href="#/" class="lab-back-link">← กลับหน้าหลัก (All Labs)</a>
          <h1 class="lab-title">${escapeHtml(lab.title)}</h1>
          <p class="control-help">${escapeHtml(lab.subtitle)}</p>
        </div>
        <span class="depth-badge depth-badge--${escapeHtml(tier)}" data-lab-depth-badge>${escapeHtml(meta.label)}</span>
      </div>

      <div class="lab-workspace">
        <div class="lab-visual-col">
          <section class="panel-card canvas-card">
            <div class="canvas-frame">
              <canvas class="lab-canvas" aria-label="${escapeHtml(lab.title)}"></canvas>
            </div>
            <div class="sim-toolbar">
              <div class="sim-actions">
                <button type="button" class="btn-primary" data-action="toggle-play">
                  ⏸ พักชั่วคราว (Pause)
                </button>
                <button type="button" class="btn-secondary" data-action="reset">
                  ↺ รีเซ็ต (Reset)
                </button>
              </div>
              <div class="sim-legend" aria-label="คำอธิบายสีตัวแปร">
                <span class="legend-dot" style="color: var(--input)">ขาเข้า (Input)</span>
                <span class="legend-dot" style="color: var(--output)">ขาออก (Output)</span>
                <span class="legend-dot" style="color: var(--accent)">เรขาคณิต / คลื่น</span>
                <span class="legend-dot" style="color: var(--success)">สมดุล / ผ่าน</span>
              </div>
            </div>
          </section>

          <div data-challenge-banner hidden></div>

          <section class="panel-card">
            <h2 class="panel-title">ค่าที่วัดได้จริง (Live Telemetry)</h2>
            <div data-telemetry></div>
          </section>
        </div>

        <div class="lab-side-col">
          <section class="panel-card">
            <h2 class="panel-title">ตัวอย่าง &amp; ภารกิจท้าทาย (Presets &amp; Challenges)</h2>
            <div data-presets></div>
          </section>

          <section class="panel-card">
            <h2 class="panel-title">ปรับค่าตัวแปร (Controls)</h2>
            <div data-controls></div>
          </section>

          <div data-knowledge></div>
          ${relatedCodeHtml}
        </div>
      </div>
    `;

    const canvas = appEl.querySelector('.lab-canvas');
    const togglePlayBtn = appEl.querySelector('[data-action="toggle-play"]');
    const resetBtn = appEl.querySelector('[data-action="reset"]');
    const depthBadgeEl = appEl.querySelector('[data-lab-depth-badge]');
    const challengeEl = appEl.querySelector('[data-challenge-banner]');
    const telemetryEl = appEl.querySelector('[data-telemetry]');
    const presetsEl = appEl.querySelector('[data-presets]');
    const controlsEl = appEl.querySelector('[data-controls]');
    const knowledgeEl = appEl.querySelector('[data-knowledge]');

    function syncPlayButton() {
      togglePlayBtn.textContent = isPlaying ? '⏸ พักชั่วคราว (Pause)' : '▶ เล่นต่อ (Play)';
      togglePlayBtn.setAttribute('aria-pressed', isPlaying ? 'false' : 'true');
    }

    function syncDepthBadge() {
      const currentTier = normalizeDepth(appState.depth);
      const currentMeta = DEPTH_META[currentTier];
      depthBadgeEl.className = `depth-badge depth-badge--${currentTier}`;
      depthBadgeEl.textContent = currentMeta.label;
    }

    function syncPanels() {
      const currentTier = normalizeDepth(appState.depth);
      result = lab.compute(labState);
      animState = lab.stepAnimation(animState, result, 0);

      const isPassed = activeChallenge
        ? lab.getChallengeStatus(labState, result, activeChallenge)
        : false;
      renderChallengeBanner(challengeEl, activeChallenge, isPassed);
      renderTelemetry(telemetryEl, lab.getTelemetry(labState, result, currentTier));
      renderKnowledgePanel(knowledgeEl, lab.getKnowledge(labState, result, currentTier), currentTier);
      renderPresets(presetsEl, lab.presets, labState, handlePresetSelect);
      lab.render(canvas, labState, result, animState);
    }

    function handlePresetSelect(preset) {
      activeChallenge = preset.isChallenge ? preset : null;
      if (preset.params && typeof preset.params === 'object') {
        Object.assign(labState, cloneData(preset.params));
      }
      animState = cloneData(lab.defaultAnimState);
      controlsController.update(labState, appState.depth);
      syncPanels();
    }

    const controlsController = createLabControls({
      container: controlsEl,
      schema: lab.controlsSchema,
      state: labState,
      depth: appState.depth,
      onChange() {
        syncPanels();
      },
    });

    function frame(timestamp) {
      if (!isPlaying) {
        rafId = null;
        return;
      }
      const dt = lastTimestamp === null
        ? 0
        : Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
      lastTimestamp = timestamp;

      animState = lab.stepAnimation(animState, result, dt);
      lab.render(canvas, labState, result, animState);
      rafId = window.requestAnimationFrame(frame);
    }

    function startLoop() {
      if (rafId !== null) return;
      lastTimestamp = null;
      rafId = window.requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = null;
    }

    togglePlayBtn.addEventListener('click', () => {
      isPlaying = !isPlaying;
      syncPlayButton();
      if (isPlaying) {
        startLoop();
      } else {
        stopLoop();
        lab.render(canvas, labState, result, animState);
      }
    });

    resetBtn.addEventListener('click', () => {
      Object.assign(labState, cloneData(lab.defaultState));
      animState = cloneData(lab.defaultAnimState);
      activeChallenge = null;
      controlsController.update(labState, appState.depth);
      syncPanels();
    });

    const onResize = () => {
      lab.render(canvas, labState, result, animState);
    };
    window.addEventListener('resize', onResize);

    activeDepthHandler = () => {
      syncDepthBadge();
      controlsController.update(labState, appState.depth);
      syncPanels();
    };

    syncPlayButton();
    syncPanels();
    startLoop();

    activeTeardown = () => {
      stopLoop();
      window.removeEventListener('resize', onResize);
      controlsController.destroy();
    };
  }

  function navigate(isInitial = false) {
    let pageTitle = 'SciEng Lab — ห้องทดลองวิศวกรรมและวิทยาศาสตร์';
    try {
      const route = parseRoute(window.location.hash);
      syncPrimaryNav(route.view);
      if (route.view === 'library') {
        cleanupView();
        activeTeardown = mountLibraryCatalog(appEl, appState, (handler) => {
          activeDepthHandler = handler;
        });
        pageTitle = 'คลังโค้ด & สูตร — SciEng Lab';
      } else if (route.view === 'library-detail') {
        cleanupView();
        activeTeardown = mountLibraryDetail(appEl, route.entryId, appState, (handler) => {
          activeDepthHandler = handler;
        });
        const entry = getLibraryEntryById(route.entryId);
        pageTitle = entry ? `${entry.title} — คลังโค้ด — SciEng Lab` : 'คลังโค้ด & สูตร — SciEng Lab';
      } else if (route.view === 'lab') {
        const lab = getLabById(route.labId);
        if (lab) {
          renderLab(lab);
          pageTitle = `${lab.title} — SciEng Lab`;
        } else {
          renderUnknownLab(route.labId);
          pageTitle = 'ไม่พบห้องทดลอง — SciEng Lab';
        }
      } else if (route.view === 'not-found') {
        renderNotFound(route.path);
        pageTitle = 'ไม่พบหน้า — SciEng Lab';
      } else {
        renderHub();
      }
    } catch (err) {
      console.error(err);
      cleanupView();
      syncPrimaryNav('not-found');
      appEl.innerHTML = `
        <section class="empty-state">
          <h1 class="lab-title">เกิดข้อผิดพลาดในการแสดงผล</h1>
          <p>ไม่สามารถโหลดหน้านี้ได้ในขณะนี้ — กรุณากลับไปยังหน้าหลักหรือคลังโค้ด</p>
          <div class="library-detail-actions" style="justify-content: center;">
            <a href="#/" class="btn-primary">← กลับหน้าหลัก (Back to Hub)</a>
            <a href="#/library" class="btn-secondary">คลังโค้ด &amp; สูตร (Library) →</a>
          </div>
        </section>
      `;
      pageTitle = 'เกิดข้อผิดพลาด — SciEng Lab';
    }

    document.title = pageTitle;
    if (typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
    if (!isInitial) {
      const h1 = appEl.querySelector('h1');
      if (h1 && typeof h1.focus === 'function') {
        h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: true });
      }
    }
  }

  for (const btn of depthButtons) {
    btn.addEventListener('click', () => {
      const nextDepth = writeDepthPreference(btn.dataset.depth);
      if (nextDepth === appState.depth) return;
      appState.depth = nextDepth;
      syncDepthSwitcher();
      if (typeof activeDepthHandler === 'function') {
        activeDepthHandler(nextDepth);
      }
    });
  }

  const onHashChange = () => navigate(false);
  window.addEventListener('hashchange', onHashChange);
  syncDepthSwitcher();
  navigate(true);

  return {
    destroy() {
      cleanupView();
      window.removeEventListener('hashchange', onHashChange);
    },
  };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => boot(), { once: true });
  } else {
    boot();
  }
}
