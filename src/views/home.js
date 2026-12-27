// Home page: the winch, the level chooser and the learning path.
import { DEPTH_META, DEPTH_TIERS } from '../core/depth.js';
import { escapeHtml as esc } from '../core/mathRender.js';
import { getLabById } from '../labs/registry.js';
import { TOPIC_ORDER, UNITS } from '../learn/path.js';
import { getLabIconSvg } from './icons.js';
import { splitTitle } from './text.js';
import { mountWinch, winchHtml } from './winch.js';

// The same gear, said three ways: this is what changing level does.
const SAMPLE = {
  elementary: 'เฟืองใหญ่หมุนช้ากว่า แต่มีแรงมากกว่า',
  highschool: 'เฟือง 12 ต่อ 48 ฟัน ช้าลง 4 เท่า แรงบิดเพิ่ม 4 เท่า',
  university: 'τ₂ω₂ = ητ₁ω₁ กำลังไม่เพิ่ม และหายไปกับแรงเสียดทาน',
};

export function mountHome(appEl, { appState, progress, setDepth, registerDepthHandler }) {
  appEl.innerHTML = `
    <section class="hero">
      <div class="hero-inner">
        <div class="hero-text">
          <h1>เรียนวิศวกรรมด้วยมือของคุณเอง</h1>
          <p>หมุน เลื่อน ต่อวงจร แล้วดูว่าเกิดอะไรขึ้น มี ${TOPIC_ORDER.length} หัวข้อ ตั้งแต่กระดานหกถึงหุ่นยนต์ เรียนได้โดยไม่ต้องมีพื้นฐาน</p>
          <a class="btn-primary btn-large" data-continue></a>
        </div>
        ${winchHtml}
      </div>
    </section>

    <section class="levels" aria-labelledby="levels-title">
      <h2 id="levels-title">เลือกระดับที่พอดีกับคุณ</h2>
      <p class="section-lead">ทุกหัวข้อมีครบสามระดับ นี่คือเฟืองตัวเดียวกันที่อธิบายสามแบบ เปลี่ยนระดับได้ทุกเมื่อ</p>
      <div class="level-list">
        ${DEPTH_TIERS.map((tier) => `
          <button type="button" class="level level--${tier}" data-level="${tier}">
            <span class="level-name">${esc(DEPTH_META[tier].label)}</span>
            <span class="level-sample">${esc(SAMPLE[tier])}</span>
            <span class="level-about">${esc(DEPTH_META[tier].description)}</span>
          </button>
        `).join('')}
      </div>
    </section>

    <section class="path" aria-labelledby="path-title">
      <div class="path-head">
        <h2 id="path-title">เส้นทางการเรียน</h2>
        <p data-summary></p>
      </div>
      <div data-units></div>
      <p class="path-foot">
        ความคืบหน้าเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น
        <button type="button" class="link-btn" data-reset>ล้างความคืบหน้า</button>
      </p>
    </section>
  `;

  const continueEl = appEl.querySelector('[data-continue]');
  const summaryEl = appEl.querySelector('[data-summary]');
  const unitsEl = appEl.querySelector('[data-units]');
  const resetEl = appEl.querySelector('[data-reset]');
  const levelBtns = [...appEl.querySelectorAll('[data-level]')];

  function topicRow(id) {
    const lab = getLabById(id);
    const tier = appState.depth;
    const { primary } = splitTitle(lab.title);
    const marks = DEPTH_TIERS.map((t) => {
      const done = progress.passed(id, t);
      return `<span class="mark mark--${t} ${done ? 'is-done' : ''}"><span class="sr-only">${esc(DEPTH_META[t].label)} ${done ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน'}</span></span>`;
    }).join('');
    return `
      <li>
        <a class="topic" href="#/lab/${encodeURIComponent(id)}">
          <span class="topic-icon" aria-hidden="true">${getLabIconSvg(id)}</span>
          <span class="topic-text">
            <span class="topic-title">${esc(primary)}</span>
            <span class="topic-summary">${esc(lab.summaryByDepth[tier])}</span>
          </span>
          <span class="marks">${marks}</span>
        </a>
      </li>`;
  }

  function sync() {
    const tier = appState.depth;
    const nextId = progress.nextTopic(tier);
    const started = !progress.isEmpty();
    const target = getLabById(nextId ?? TOPIC_ORDER[0]);
    continueEl.href = `#/lab/${encodeURIComponent(target.id)}`;
    continueEl.textContent = !nextId ? 'ทบทวนตั้งแต่หัวข้อแรก' : `${started ? 'เรียนต่อ' : 'เริ่มหัวข้อแรก'}: ${splitTitle(target.title).primary}`;
    summaryEl.textContent = `ระดับ${DEPTH_META[tier].label}: ผ่านแล้ว ${progress.passedCount(tier)} จาก ${TOPIC_ORDER.length} หัวข้อ`;
    resetEl.hidden = !started;
    for (const btn of levelBtns) btn.setAttribute('aria-pressed', String(btn.dataset.level === tier));
    unitsEl.innerHTML = UNITS.map((unit) => `
      <section class="unit" aria-labelledby="unit-${unit.id}">
        <div class="unit-head">
          <h3 id="unit-${unit.id}">${esc(unit.title)}</h3>
          <p>${esc(unit.about)}</p>
        </div>
        <ul class="topic-list">${unit.topics.map(topicRow).join('')}</ul>
      </section>
    `).join('');
  }

  for (const btn of levelBtns) btn.addEventListener('click', () => setDepth(btn.dataset.level));
  resetEl.addEventListener('click', () => {
    if (!window.confirm('ล้างคะแนนแบบทดสอบและภารกิจทั้งหมดในเครื่องนี้หรือไม่ การล้างย้อนกลับไม่ได้')) return;
    progress.reset();
    sync();
  });
  registerDepthHandler(sync);
  sync();
  return mountWinch(appEl);
}
