import test from 'node:test';
import assert from 'node:assert/strict';
import { summariseAttempt, weakestSkills, nextSteps, progressSeries, parentSummary, buildWeeklyEmail } from '../js/results.mjs';

test('mock summary gives section scores, time per question and weakest skills', () => {
  const qs = {
    q1: { section: 'Reading', skill_slug: 'reading' },
    q2: { section: 'Reading', skill_slug: 'reading' },
    q3: { section: 'Numeracy', skill_slug: 'numeracy' },
  };
  const s = summariseAttempt([
    { question_id: 'q1', is_correct: true, time_seconds: 30 },
    { question_id: 'q2', is_correct: false, time_seconds: 50 },
    { question_id: 'q3', is_correct: false, time_seconds: 40 },
  ], qs);
  assert.equal(s.perSection.Reading.correct, 1);
  assert.equal(s.avgSecondsPerQuestion, 40);
  assert.equal(weakestSkills(s.perSkill)[0].skill, 'numeracy');
  assert.equal(nextSteps(weakestSkills(s.perSkill), [{ skill: 'numeracy', title: 'Numeracy Year 5', page: 12 }])[0].includes('page 12'), true);
});

test('progress series is ordered and email is preview only', () => {
  const rows = progressSeries([{ last_active: '2026-12-22', total_xp: 30, total_answers: 10, correct_answers: 5 }, { last_active: '2026-12-21', total_xp: 10, total_answers: 4, correct_answers: 3 }]);
  assert.equal(rows[0].date, '2026-12-21');
  const summary = parentSummary({ stats: { total_xp: 30, day_streak: 2, correct_answers: 5, total_answers: 10, plants_unlocked: 1 }, children: [{ nickname: 'Alex', year_level: 'Year 5' }] });
  const email = buildWeeklyEmail({ nickname: 'Alex', summary, weakest: [{ skill: 'reading' }], steps: ['Practise reading.'] });
  assert.equal(email.sent, false);
  assert.match(email.body, /not sent/);
  assert.match(email.subject, /Alex/);
});
