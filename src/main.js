// src/main.js
// Hash router, level switcher and page titles. Importing it headless has no side effects.
import { readDepthPreference, writeDepthPreference } from './core/depth.js';
import { escapeHtml } from './core/mathRender.js';
import { getLabById } from './labs/registry.js';
import { createProgress } from './learn/progress.js';
import { getLibraryEntryById } from './library/catalog.js';
import { mountLibraryCatalog, mountLibraryDetail } from './library/view.js';
import { mountHome } from './views/home.js';
import { splitTitle } from './views/text.js';
import { mountTopic } from './views/topic.js';

const SITE = 'SciEng Lab';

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

function messageHtml(title, text) {
  return `
    <div class="page">
      <section class="empty-state">
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(text)}</p>
        <a href="#/" class="btn-primary">ไปที่เส้นทางการเรียน</a>
      </section>
    </div>`;
}

export function boot() {
  const appEl = document.getElementById('app');
  if (!appEl) return null;

  const depthButtons = [...document.querySelectorAll('[data-depth-switcher] [data-depth]')];
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const appState = {
    depth: readDepthPreference(),
    libraryFilter: { query: '', category: 'all', level: 'all' },
  };
  const progress = createProgress();
  let teardown = null;
  let onDepth = null;

  const registerDepthHandler = (handler) => { onDepth = handler; };

  function syncDepthButtons() {
    for (const btn of depthButtons) btn.setAttribute('aria-pressed', String(btn.dataset.depth === appState.depth));
  }

  function setDepth(tier) {
    const nextTier = writeDepthPreference(tier);
    if (nextTier === appState.depth) return;
    appState.depth = nextTier;
    syncDepthButtons();
    onDepth?.();
  }

  const context = { appState, progress, setDepth, registerDepthHandler };

  function cleanup() {
    teardown?.();
    teardown = null;
    onDepth = null;
  }

  // Mounts the view for a route and returns its page title.
  function show(route) {
    if (route.view === 'hub') {
      teardown = mountHome(appEl, context);
      return 'เรียนวิศวกรรมด้วยการลงมือลอง';
    }
    if (route.view === 'library') {
      teardown = mountLibraryCatalog(appEl, appState, registerDepthHandler);
      return 'คลังโค้ดและสูตร';
    }
    if (route.view === 'library-detail') {
      teardown = mountLibraryDetail(appEl, route.entryId, appState, registerDepthHandler);
      return getLibraryEntryById(route.entryId)?.title ?? 'คลังโค้ดและสูตร';
    }
    const lab = route.view === 'lab' ? getLabById(route.labId) : null;
    if (lab) {
      teardown = mountTopic(appEl, lab, context);
      return splitTitle(lab.title).primary;
    }
    appEl.innerHTML = messageHtml('ไม่พบหน้านี้', 'ลิงก์อาจพิมพ์ผิดหรือหัวข้อถูกย้าย เลือกหัวข้อจากเส้นทางการเรียนได้เลย');
    return 'ไม่พบหน้านี้';
  }

  function navigate(isInitial = false) {
    cleanup();
    const route = parseRoute(window.location.hash);
    const section = route.view.startsWith('library') ? 'library' : 'labs';
    for (const link of navLinks) {
      if (link.dataset.nav === section && route.view !== 'not-found') link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    let title;
    try {
      title = show(route);
    } catch (err) {
      console.error(err);
      cleanup();
      appEl.innerHTML = messageHtml('เปิดหน้านี้ไม่สำเร็จ', 'ลองโหลดหน้าใหม่ หรือเลือกหัวข้ออื่น');
      title = 'เปิดหน้านี้ไม่สำเร็จ';
    }
    document.title = `${title} | ${SITE}`;
    if (isInitial) return;
    window.scrollTo(0, 0);
    const h1 = appEl.querySelector('h1');
    h1?.setAttribute('tabindex', '-1');
    h1?.focus({ preventScroll: true });
  }

  for (const btn of depthButtons) btn.addEventListener('click', () => setDepth(btn.dataset.depth));
  // The skip link must not go through the hash router.
  document.querySelector('[data-skip]')?.addEventListener('click', (event) => {
    event.preventDefault();
    appEl.focus();
  });
  const onHashChange = () => navigate();
  window.addEventListener('hashchange', onHashChange);
  syncDepthButtons();
  navigate(true);

  return {
    destroy() {
      cleanup();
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
