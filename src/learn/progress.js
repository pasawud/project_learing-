// Learner progress kept in this browser only: best quiz score per topic+tier, and solved challenges.
import { DEPTH_TIERS } from '../core/depth.js';
import { TOPIC_ORDER } from './path.js';

const KEY = 'scieng_progress_v1';
export const PASS_SCORE = 2;

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const isRecord = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export function createProgress(storage = defaultStorage()) {
  let data = { quiz: {}, challenge: {} };
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (isRecord(saved)) {
      data = {
        quiz: isRecord(saved.quiz) ? saved.quiz : {},
        challenge: isRecord(saved.challenge) ? saved.challenge : {},
      };
    }
  } catch {
    // Unreadable or blocked storage: start fresh for this visit.
  }

  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // Private mode or full storage: progress lasts for this visit only.
    }
  };

  const score = (topic, tier) => Number(data.quiz[`${topic}:${tier}`]) || 0;
  const passed = (topic, tier) => score(topic, tier) >= PASS_SCORE;

  return {
    score,
    passed,
    recordQuiz(topic, tier, value) {
      if (value <= score(topic, tier)) return;
      data.quiz[`${topic}:${tier}`] = value;
      save();
    },
    solved: (topic) => data.challenge[topic] === true,
    recordChallenge(topic) {
      if (data.challenge[topic]) return;
      data.challenge[topic] = true;
      save();
    },
    passedCount: (tier) => TOPIC_ORDER.filter((t) => passed(t, tier)).length,
    nextTopic: (tier) => TOPIC_ORDER.find((t) => !passed(t, tier)) ?? null,
    isEmpty: () => !TOPIC_ORDER.some((t) => data.challenge[t] || DEPTH_TIERS.some((d) => score(t, d) > 0)),
    reset() {
      data = { quiz: {}, challenge: {} };
      save();
    },
  };
}
