// tests/learn.test.js
// Lesson completeness, path order and progress storage.
import { runSuite, assertEqual, assertTrue } from './assert.js';
import { DEPTH_TIERS } from '../src/core/depth.js';
import { LABS } from '../src/labs/registry.js';
import { LESSONS, TOPIC_ORDER, neighbours, unitOf } from '../src/learn/path.js';
import { createProgress } from '../src/learn/progress.js';

function memoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
}

runSuite('Lessons and Path', [
  ['every lab appears once in the path and has a lesson', () => {
    assertEqual([...TOPIC_ORDER].sort().join(), LABS.map((l) => l.id).sort().join());
    for (const id of TOPIC_ORDER) {
      assertTrue(Boolean(LESSONS[id]), `no lesson for ${id}`);
      assertTrue(Boolean(unitOf(id)), `no unit for ${id}`);
    }
  }],
  ['each lesson has text and a valid three-question quiz at every level', () => {
    for (const id of TOPIC_ORDER) {
      const lesson = LESSONS[id];
      assertTrue(lesson.hook.length > 0 && lesson.uses.length >= 3 && lesson.myth.length === 2, id);
      for (const tier of DEPTH_TIERS) {
        const part = lesson[tier];
        assertTrue(part.body.length >= 2, `${id} ${tier} body`);
        assertEqual(part.quiz.length, 3, `${id} ${tier}`);
        for (const [q, options, answer, why] of part.quiz) {
          assertTrue(q.length > 0 && why.length > 0, `${id} ${tier}`);
          assertEqual(new Set(options).size, options.length, `${id} ${tier} duplicate option`);
          assertTrue(Number.isInteger(answer) && answer >= 0 && answer < options.length, `${id} ${tier} answer`);
        }
      }
      assertTrue(lesson.highschool.example.steps.length > 0, `${id} example`);
      assertTrue(lesson.university.derive.steps.length > 0, `${id} derivation`);
    }
  }],
  ['neighbours stop at both ends of the path', () => {
    assertEqual(neighbours(TOPIC_ORDER[0]).prev, null);
    assertEqual(neighbours(TOPIC_ORDER[0]).next.id, TOPIC_ORDER[1]);
    assertEqual(neighbours(TOPIC_ORDER.at(-1)).next, null);
  }],
]);

runSuite('Progress', [
  ['keeps the best score, survives reload and moves to the next topic', () => {
    const storage = memoryStorage();
    const p = createProgress(storage);
    assertTrue(p.isEmpty());
    p.recordQuiz(TOPIC_ORDER[0], 'elementary', 3);
    p.recordQuiz(TOPIC_ORDER[0], 'elementary', 1);
    const again = createProgress(storage);
    assertEqual(again.score(TOPIC_ORDER[0], 'elementary'), 3);
    assertEqual(again.nextTopic('elementary'), TOPIC_ORDER[1]);
    assertEqual(again.nextTopic('university'), TOPIC_ORDER[0]);
    assertEqual(again.passedCount('elementary'), 1);
  }],
  ['reset clears quizzes and challenges', () => {
    const p = createProgress(memoryStorage());
    p.recordChallenge('gears');
    assertTrue(p.solved('gears') && !p.isEmpty());
    p.reset();
    assertTrue(p.isEmpty());
  }],
  ['damaged or missing storage never throws', () => {
    for (const bad of ['{oops', 'null', '[]', '{"quiz":null}', '7']) {
      const p = createProgress(memoryStorage({ scieng_progress_v1: bad }));
      p.recordQuiz('gears', 'elementary', 2);
      assertTrue(p.passed('gears', 'elementary'), bad);
    }
    createProgress(null).recordQuiz('gears', 'elementary', 2);
  }],
]);
