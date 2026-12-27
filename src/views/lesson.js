// Lesson body and quiz shown under the simulator on a topic page.
import { DEPTH_META, DEPTH_TIERS } from '../core/depth.js';
import { escapeHtml as esc, renderMath } from '../core/mathRender.js';
import { PASS_SCORE } from '../learn/progress.js';

const stepsHtml = (steps) => `
  <ol class="steps">
    ${steps.map(([text, tex, fallback]) => `
      <li><p>${esc(text)}</p>${tex ? `<div class="step-math">${renderMath(tex, fallback, true)}</div>` : ''}</li>
    `).join('')}
  </ol>`;

export function renderLesson(el, lesson, tier) {
  const part = lesson[tier];
  const worked = part.example
    ? `<section class="worked"><h3>ตัวอย่างคำนวณ</h3><p class="worked-q">${esc(part.example.q)}</p>${stepsHtml(part.example.steps)}</section>`
    : part.derive
      ? `<section class="worked"><h3>${esc(part.derive.title)}</h3>${stepsHtml(part.derive.steps)}</section>`
      : '';
  el.innerHTML = `
    <h2>อ่านให้เข้าใจ</h2>
    ${part.body.map((p) => `<p>${esc(p)}</p>`).join('')}
    <p class="try"><strong>ลองกับเครื่องด้านบน</strong> ${esc(part.try ?? lesson.highschool.try)}</p>
    ${worked}
    <div class="myth">
      <h3>เรื่องที่มักเข้าใจผิด</h3>
      <p class="myth-wrong"><s>${esc(lesson.myth[0])}</s></p>
      <p>${esc(lesson.myth[1])}</p>
    </div>
    <h3>เจอได้ที่ไหนในชีวิตจริง</h3>
    <ul>${lesson.uses.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>
  `;
}

export function mountQuiz(el, { topicId, lesson, tier, progress, setDepth, nextLab }) {
  const quiz = lesson[tier].quiz;
  const answers = quiz.map(() => null);
  const higher = DEPTH_TIERS[DEPTH_TIERS.indexOf(tier) + 1];
  const best = progress.score(topicId, tier);

  el.innerHTML = `
    <div class="quiz-head">
      <h2 tabindex="-1">ทดสอบความเข้าใจ ระดับ${esc(DEPTH_META[tier].label)}</h2>
      <p>${best ? `คะแนนดีที่สุดของคุณ ${best}/${quiz.length}` : `ตอบถูก ${PASS_SCORE} จาก ${quiz.length} ข้อถือว่าผ่าน`}</p>
    </div>
    <div class="quiz-list">
    ${quiz.map(([q, options], i) => `
      <fieldset class="question" data-q="${i}">
        <legend>${i + 1}. ${esc(q)}</legend>
        <div class="options">
          ${options.map((o, n) => `<button type="button" class="option" data-option="${n}">${esc(o)}</button>`).join('')}
        </div>
        <p class="why" role="status"></p>
      </fieldset>
    `).join('')}
    </div>
    <div class="quiz-result" role="status"></div>
  `;

  function finish() {
    const score = answers.filter((a, i) => a === quiz[i][2]).length;
    progress.recordQuiz(topicId, tier, score);
    const pass = score >= PASS_SCORE;
    const nextLink = nextLab ? `<a class="${higher ? 'btn-secondary' : 'btn-primary'}" href="#/lab/${encodeURIComponent(nextLab.id)}">ไปหัวข้อถัดไป</a>` : '<a class="btn-secondary" href="#/">กลับไปดูเส้นทางการเรียน</a>';
    const result = el.querySelector('.quiz-result');
    result.classList.add(pass ? 'is-pass' : 'is-retry');
    result.innerHTML = `
      <p><strong>ได้ ${score} จาก ${quiz.length}</strong> ${pass ? `ผ่านระดับ${esc(DEPTH_META[tier].label)}แล้ว` : 'ลองปรับเครื่องจำลองดูอีกครั้ง แล้วกลับมาทำใหม่ได้เลย'}</p>
      <div class="quiz-actions">
        ${pass && higher ? `<button type="button" class="btn-primary" data-higher>เรียนหัวข้อนี้ต่อในระดับ${esc(DEPTH_META[higher].label)}</button>` : ''}
        ${pass ? nextLink : ''}
        <button type="button" class="${pass ? 'btn-secondary' : 'btn-primary'}" data-again>ทำใหม่</button>
      </div>`;
    result.querySelector('[data-higher]')?.addEventListener('click', () => {
      setDepth(higher);
      const heading = document.querySelector('[data-lesson] h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
    result.querySelector('[data-again]').addEventListener('click', () => {
      mountQuiz(el, { topicId, lesson, tier, progress, setDepth, nextLab });
      el.querySelector('h2').focus();
    });
  }

  for (const fieldset of el.querySelectorAll('.question')) {
    const i = Number(fieldset.dataset.q);
    const [, , correct, why] = quiz[i];
    const buttons = [...fieldset.querySelectorAll('.option')];
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        if (answers[i] !== null) return;
        answers[i] = Number(btn.dataset.option);
        const right = answers[i] === correct;
        btn.classList.add(right ? 'is-right' : 'is-wrong');
        buttons[correct].classList.add('is-right');
        // aria-disabled keeps keyboard focus on the chosen answer.
        for (const b of buttons) b.setAttribute('aria-disabled', 'true');
        fieldset.querySelector('.why').textContent = `${right ? 'ถูกต้อง' : `ยังไม่ใช่ คำตอบคือ “${quiz[i][1][correct]}”`} ${why}`;
        if (answers.every((a) => a !== null)) finish();
      });
    }
  }
}
