// Topic page: question, simulator, lesson, quiz.
import { renderChallengeBanner, renderKnowledgePanel, renderPresets, renderTelemetry, createLabControls } from '../core/controls.js';
import { escapeHtml as esc } from '../core/mathRender.js';
import { LESSONS, neighbours, unitOf } from '../learn/path.js';
import { getLibraryEntriesForLab } from '../library/catalog.js';
import { mountQuiz, renderLesson } from './lesson.js';
import { splitTitle } from './text.js';

export function mountTopic(appEl, lab, { appState, progress, setDepth, registerDepthHandler }) {
  const lesson = LESSONS[lab.id];
  const { primary, secondary } = splitTitle(lab.title);
  const { prev, next } = neighbours(lab.id);
  const related = getLibraryEntriesForLab(lab.id);

  const labState = structuredClone(lab.defaultState);
  let animState = structuredClone(lab.defaultAnimState);
  let result = lab.compute(labState);
  let activeChallenge = null;
  let isPlaying = !lab.isStatic;
  let rafId = null;
  let lastTimestamp = null;

  appEl.innerHTML = `
    <div class="page">
      <header class="topic-header">
        <p class="crumb"><a href="#/">เส้นทางการเรียน</a> / ${esc(unitOf(lab.id).title)}</p>
        <h1>${esc(primary)}</h1>
        <p class="topic-en" lang="en">${esc(secondary)}</p>
        <p class="hook">${esc(lesson.hook)}</p>
      </header>

      <div class="bench">
        <div class="bench-main">
          <canvas class="lab-canvas" role="img" aria-label="ภาพจำลอง: ${esc(lab.subtitle)}"></canvas>
          <div data-telemetry></div>
          <div class="bench-try">
            <h2>ลองแบบนี้ดู</h2>
            <div data-presets></div>
          </div>
          <div data-challenge-banner hidden></div>
        </div>
        <div class="bench-side">
          <h2>ปรับค่า</h2>
          <div data-controls></div>
          <div class="bench-actions">
            ${lab.isStatic ? '' : '<button type="button" class="btn-secondary" data-action="toggle-play"></button>'}
            <button type="button" class="btn-secondary" data-action="reset">คืนค่าเริ่มต้น</button>
          </div>
        </div>
      </div>

      <div class="study">
        <article class="lesson" data-lesson></article>
        <aside class="study-side">
          <div data-knowledge></div>
          ${related.length ? `
            <section class="related">
              <h2>โค้ดและสูตรที่ใช้เรื่องนี้</h2>
              <ul class="related-code-list">
                ${related.map((e) => `<li><a class="related-code-link" href="#/library/${encodeURIComponent(e.id)}">${esc(e.title)}</a></li>`).join('')}
              </ul>
            </section>` : ''}
        </aside>
      </div>

      <section class="quiz" data-quiz></section>

      <nav class="pager" aria-label="หัวข้ออื่น">
        ${prev ? `<a href="#/lab/${encodeURIComponent(prev.id)}"><span>ก่อนหน้า</span>${esc(splitTitle(prev.title).primary)}</a>` : '<span></span>'}
        ${next ? `<a class="pager-next" href="#/lab/${encodeURIComponent(next.id)}"><span>ถัดไป</span>${esc(splitTitle(next.title).primary)}</a>` : ''}
      </nav>
    </div>
  `;

  const $ = (sel) => appEl.querySelector(sel);
  const canvas = $('.lab-canvas');
  const playBtn = $('[data-action="toggle-play"]');

  const draw = () => lab.render(canvas, labState, result, animState);

  function syncPanels() {
    const tier = appState.depth;
    result = lab.compute(labState);
    animState = lab.stepAnimation(animState, result, 0);
    const solved = Boolean(activeChallenge) && lab.getChallengeStatus(labState, result, activeChallenge);
    if (solved) progress.recordChallenge(lab.id);
    renderChallengeBanner($('[data-challenge-banner]'), activeChallenge, solved);
    renderTelemetry($('[data-telemetry]'), lab.getTelemetry(labState, result, tier));
    renderKnowledgePanel($('[data-knowledge]'), lab.getKnowledge(labState, result, tier), tier);
    renderPresets($('[data-presets]'), lab.presets, labState, selectPreset, { solved: progress.solved(lab.id), activeChallenge });
    draw();
  }

  function syncLesson() {
    renderLesson($('[data-lesson]'), lesson, appState.depth);
    mountQuiz($('[data-quiz]'), { topicId: lab.id, lesson, tier: appState.depth, progress, setDepth, nextLab: next });
  }

  const controls = createLabControls({
    container: $('[data-controls]'),
    schema: lab.controlsSchema,
    state: labState,
    depth: appState.depth,
    onChange: syncPanels,
  });

  function applyState(values) {
    Object.assign(labState, structuredClone(values));
    animState = structuredClone(lab.defaultAnimState);
    controls.update(labState, appState.depth);
    syncPanels();
  }

  function selectPreset(preset) {
    activeChallenge = preset.isChallenge ? preset : null;
    applyState(preset.params ?? {});
  }

  function frame(timestamp) {
    const dt = lastTimestamp === null ? 0 : Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;
    animState = lab.stepAnimation(animState, result, dt);
    draw();
    rafId = requestAnimationFrame(frame);
  }

  function syncPlaying() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    lastTimestamp = null;
    rafId = isPlaying ? requestAnimationFrame(frame) : null;
    if (playBtn) playBtn.textContent = isPlaying ? 'หยุดภาพ' : 'เล่นต่อ';
  }

  playBtn?.addEventListener('click', () => {
    isPlaying = !isPlaying;
    syncPlaying();
  });
  $('[data-action="reset"]').addEventListener('click', () => {
    activeChallenge = null;
    applyState(lab.defaultState);
  });

  window.addEventListener('resize', draw);
  // Canvas text drawn before the web font arrives would otherwise stay in the fallback font.
  document.fonts?.ready.then(() => canvas.isConnected && draw());

  registerDepthHandler(() => {
    controls.update(labState, appState.depth);
    syncPanels();
    syncLesson();
  });

  syncPanels();
  syncLesson();
  syncPlaying();

  return () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', draw);
    controls.destroy();
  };
}
