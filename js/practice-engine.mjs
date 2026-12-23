export const HINT_COST_XP = 2;

export function difficultyLabel(n) {
  const v = Number(n) || 3;
  return v <= 2 ? 'Easy' : v === 3 ? 'Medium' : 'Hard';
}

export function targetDifficulty(stats) {
  if (!stats || !stats.total) return 2;
  const acc = stats.correct / stats.total;
  if (acc >= 0.85) return 5;
  if (acc >= 0.7) return 4;
  if (acc >= 0.5) return 3;
  if (acc >= 0.3) return 2;
  return 1;
}

export function skillOf(q) {
  return q.skill_slug || q.skill || q._subject || q.subject || 'general';
}

export function orderAdaptive(questions, skillStats = {}) {
  const scored = questions.map((q, i) => {
    const skill = skillOf(q);
    const stats = skillStats[skill] || { correct: 0, total: 0 };
    const acc = stats.total ? stats.correct / stats.total : 0.5;
    const target = targetDifficulty(stats.total ? stats : null);
    const diff = typeof q.difficulty === 'number' ? q.difficulty : ({ Easy: 1, Medium: 3, Hard: 5 }[q.difficulty] || 3);
    return { q, i, weakness: 1 - acc, gap: Math.abs(diff - target) };
  });
  scored.sort((a, b) => (b.weakness - a.weakness) || (a.gap - b.gap) || (a.i - b.i));
  return scored.map((s) => s.q);
}

export function recordMistake(mistakes, questionId, isCorrect) {
  const next = { ...(mistakes || {}) };
  if (!isCorrect) next[questionId] = { streak: 0, needed: 2 };
  else if (next[questionId]) {
    next[questionId] = { streak: (next[questionId].streak || 0) + 1, needed: 2 };
    if (next[questionId].streak >= 2) delete next[questionId];
  }
  return next;
}

export function questionKey(q) {
  return q._id || q.id || q.text || '';
}

export function mistakeQueue(questions, mistakes) {
  const ids = new Set(Object.keys(mistakes || {}));
  return questions.filter((q) => ids.has(questionKey(q)));
}

export function applyHint(xp) {
  return Math.max(0, (Number(xp) || 0) - HINT_COST_XP);
}

export function buildMock(sections, pools) {
  const items = [];
  for (const section of sections) {
    const pool = pools[section.name] || pools[section.subject] || [];
    const count = Math.min(section.question_count || pool.length, pool.length);
    for (let i = 0; i < count; i += 1) items.push({ section: section.name, question: pool[i], flagged: false, answer: null });
  }
  return {
    items,
    index: 0,
    startedAt: Date.now(),
    secondsLeft: sections.reduce((s, x) => s + (Number(x.time_minutes) || 0) * 60, 0),
    finished: false,
  };
}

export function mockScore(mock) {
  let correct = 0;
  const perSection = {};
  for (const item of mock.items) {
    const name = item.section;
    perSection[name] = perSection[name] || { correct: 0, total: 0 };
    perSection[name].total += 1;
    const q = item.question;
    const ok = q && item.answer !== null && item.answer !== undefined && item.answer === q.answer;
    if (ok) { correct += 1; perSection[name].correct += 1; }
  }
  return { correct, total: mock.items.length, perSection };
}

export function serialiseMock(mock) {
  return JSON.stringify({
    index: mock.index, secondsLeft: mock.secondsLeft, finished: mock.finished,
    startedAt: mock.startedAt,
    items: mock.items.map((it) => ({ section: it.section, flagged: it.flagged, answer: it.answer, qid: it.question?._id || it.question?.id || null })),
  });
}

export function gardenAfterCorrect(garden) {
  const g = { waterPct: 0, plantsGrown: 0, specialPlants: 0, wilt: 0, ...(garden || {}) };
  g.waterPct = Math.min(100, g.waterPct + 20);
  if (g.waterPct >= 100) { g.plantsGrown += 1; g.waterPct = 0; g.wilt = 0; }
  return g;
}

export function gardenAfterMock(garden) {
  const g = gardenAfterCorrect(garden);
  return { ...g, specialPlants: (g.specialPlants || 0) + 1 };
}

export function gardenAfterMissedDays(garden, missedDays) {
  const g = { waterPct: 0, plantsGrown: 0, specialPlants: 0, wilt: 0, ...(garden || {}) };
  if (missedDays > 0) g.wilt = Math.min(2, (g.wilt || 0) + missedDays);
  return g;
}

export function streakAfterActivity({ lastActive, today, streak = 0, restDayUsedWeek = null }) {
  if (!lastActive) return { streak: 1, restDayUsedWeek: restDayUsedWeek };
  if (lastActive === today) return { streak: Math.max(1, streak), restDayUsedWeek };
  const dayMs = 86400000;
  const gap = Math.round((new Date(today) - new Date(lastActive)) / dayMs);
  if (gap === 1) return { streak: streak + 1, restDayUsedWeek };
  if (gap === 2) {
    const d = new Date(today + 'T00:00:00Z');
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const week = monday.toISOString().slice(0, 10);
    if (restDayUsedWeek !== week) return { streak: streak + 1, restDayUsedWeek: week };
  }
  return { streak: 1, restDayUsedWeek };
}

export function fromBookLabel(q) {
  if (!q) return '';
  const title = q.book_title || q.bookTitle || '';
  const page = q.book_page || q.bookPage || null;
  if (!title && !page) return '';
  return `From ${title || 'your book'}${page ? `, page ${page}` : ''}`;
}
