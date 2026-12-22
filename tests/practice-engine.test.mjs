import test from 'node:test';
import assert from 'node:assert/strict';
import {
  orderAdaptive, recordMistake, mistakeQueue, applyHint, HINT_COST_XP,
  buildMock, mockScore, serialiseMock, gardenAfterCorrect, gardenAfterMock,
  gardenAfterMissedDays, streakAfterActivity, fromBookLabel,
} from '../js/practice-engine.mjs';

test('adaptive order puts weakest skill first at target difficulty', () => {
  const qs = [
    { _id: 'a', skill_slug: 'reading', difficulty: 5 },
    { _id: 'b', skill_slug: 'numeracy', difficulty: 1 },
    { _id: 'c', skill_slug: 'numeracy', difficulty: 2 },
  ];
  const out = orderAdaptive(qs, { reading: { correct: 9, total: 10 }, numeracy: { correct: 1, total: 10 } });
  assert.equal(out[0]._id, 'b');
});

test('mistakes return until right twice', () => {
  let m = recordMistake({}, 'q1', false);
  assert.ok(m.q1);
  m = recordMistake(m, 'q1', true);
  assert.ok(m.q1);
  m = recordMistake(m, 'q1', true);
  assert.equal(m.q1, undefined);
  assert.equal(mistakeQueue([{ _id: 'q1' }, { _id: 'q2' }], recordMistake({}, 'q2', false)).length, 1);
});

test('hints cost a little XP and never go negative', () => {
  assert.equal(applyHint(10), 10 - HINT_COST_XP);
  assert.equal(applyHint(1), 0);
});

test('mock keeps section order, autosaves and scores', () => {
  const mk = (id, answer) => ({ _id: id, answer, options: ['x', 'y'], difficulty: 3 });
  const mock = buildMock(
    [{ name: 'Reading', question_count: 2, time_minutes: 40 }, { name: 'Numeracy', question_count: 1, time_minutes: 40 }],
    { Reading: [mk('r1', 0), mk('r2', 1)], Numeracy: [mk('n1', 0)] },
  );
  assert.deepEqual(mock.items.map((i) => i.section), ['Reading', 'Reading', 'Numeracy']);
  assert.equal(mock.secondsLeft, 4800);
  mock.items[0].answer = 0; mock.items[1].answer = 0; mock.items[1].flagged = true;
  const saved = serialiseMock(mock);
  assert.equal(JSON.parse(saved).items[1].flagged, true);
  const score = mockScore(mock);
  assert.equal(score.correct, 1);
  assert.equal(score.perSection.Reading.total, 2);
});

test('garden waters, blooms on mock, wilts but never dies', () => {
  let g = { waterPct: 80, plantsGrown: 0, specialPlants: 0, wilt: 0 };
  g = gardenAfterCorrect(g);
  assert.equal(g.plantsGrown, 1);
  g = gardenAfterMock(g);
  assert.equal(g.specialPlants, 1);
  g = gardenAfterMissedDays(g, 5);
  assert.ok(g.wilt <= 2 && g.plantsGrown === 1);
});

test('one free rest day a week keeps the streak', () => {
  const kept = streakAfterActivity({ lastActive: '2026-12-20', today: '2026-12-22', streak: 5, restDayUsedWeek: null });
  assert.equal(kept.streak, 6);
  const lost = streakAfterActivity({ lastActive: '2026-12-20', today: '2026-12-22', streak: 5, restDayUsedWeek: kept.restDayUsedWeek });
  assert.equal(lost.streak, 1);
});

test('from book label', () => {
  assert.equal(fromBookLabel({ book_title: 'Reading Year 5', book_page: 12 }), 'From Reading Year 5, page 12');
  assert.equal(fromBookLabel({}), '');
});
