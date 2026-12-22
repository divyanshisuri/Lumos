export function summariseAttempt(answers, questionsById = {}) {
  const perSection = {};
  const perSkill = {};
  let correct = 0;
  let totalTime = 0;
  for (const a of answers) {
    const q = questionsById[a.question_id] || {};
    const section = q.section || q.subject || 'Practice';
    const skill = q.skill_slug || q.subject || 'general';
    perSection[section] = perSection[section] || { correct: 0, total: 0, seconds: 0 };
    perSkill[skill] = perSkill[skill] || { correct: 0, total: 0 };
    perSection[section].total += 1;
    perSkill[skill].total += 1;
    if (a.is_correct) { correct += 1; perSection[section].correct += 1; perSkill[skill].correct += 1; }
    const secs = Number(a.time_seconds) || 0;
    perSection[section].seconds += secs;
    totalTime += secs;
  }
  const total = answers.length;
  return {
    correct, total,
    accuracy: total ? correct / total : 0,
    perSection, perSkill,
    avgSecondsPerQuestion: total ? totalTime / total : 0,
  };
}

export function weakestSkills(perSkill, limit = 3) {
  return Object.entries(perSkill)
    .map(([skill, s]) => ({ skill, accuracy: s.total ? s.correct / s.total : 0, total: s.total }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total)
    .slice(0, limit);
}

export function nextSteps(weakest, books = []) {
  if (!weakest.length) return ['Keep practising a little each day.', 'Try a mock exam when you feel ready.', 'Water your garden with a short practice session.'];
  return weakest.map((w) => {
    const book = books.find((b) => (b.skill || b.subject || '').toLowerCase() === w.skill.toLowerCase());
    const chapter = book ? ` Start with ${book.title}${book.page ? `, page ${book.page}` : ''}.` : '';
    return `Practise ${w.skill} next — it is your weakest skill right now.${chapter}`;
  }).slice(0, 3);
}

export function progressSeries(statsRows) {
  return [...statsRows]
    .sort((a, b) => String(a.last_active || '').localeCompare(String(b.last_active || '')))
    .map((r) => ({
      date: r.last_active || '',
      xp: r.total_xp || 0,
      streak: r.day_streak || 0,
      accuracy: r.total_answers ? (r.correct_answers || 0) / r.total_answers : 0,
    }));
}

export function parentSummary({ stats, children = [], garden = {} }) {
  return {
    xp: stats?.total_xp || 0,
    streak: stats?.day_streak || 0,
    correct: stats?.correct_answers || 0,
    total: stats?.total_answers || 0,
    accuracy: stats?.total_answers ? (stats.correct_answers || 0) / stats.total_answers : 0,
    children: children.map((c) => ({ nickname: c.nickname, year_level: c.year_level, target_tests: c.target_tests || [], test_date: c.test_date || null })),
    plantsGrown: garden.plantsGrown || stats?.plants_unlocked || 0,
  };
}

export function buildWeeklyEmail({ nickname = 'your child', summary, weakest = [], steps = [] }) {
  const pct = Math.round((summary.accuracy || 0) * 100);
  const subject = `Lumos weekly update for ${nickname}`;
  const body = [
    `Hi,`,
    ``,
    `Here is ${nickname}'s week on Lumos.`,
    ``,
    `Progress: ${summary.correct} of ${summary.total} answers correct (${pct}%). Total XP: ${summary.xp}. Current streak: ${summary.streak} day(s). Plants grown: ${summary.plantsGrown}.`,
    weakest.length ? `Weakest skills: ${weakest.map((w) => w.skill).join(', ')}.` : 'Weakest skills: not enough answers yet this week.',
    ``,
    `Three next steps:`,
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    ``,
    `This email was built as a preview in development and was not sent.`,
  ].join('\n');
  return { subject, body, sent: false };
}
