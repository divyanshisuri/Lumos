import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MockProvider, ClaudeProvider, generateWithRetry, checkGeneratedQuestion,
  checkFact, withinMonthlyCap, validateGenerationParams, buildQuestionPrompt,
} from '../js/ai-provider.mjs';

test('mock generates 10 questions and 5 facts that pass checks', async () => {
  const provider = new MockProvider();
  const q = await generateWithRetry(provider, {
    subject: 'Numeracy', year_level: 'Year 5', difficulty: 3, count: 10,
  });
  assert.equal(q.items.length, 10);
  q.items.map((x) => checkGeneratedQuestion(x, [])).forEach((x) => assert.deepEqual(x.flags, []));
  const f = await generateWithRetry(provider, { skill: 'garden', count: 5 }, 'facts');
  assert.equal(f.items.length, 5);
  f.items.map(checkFact).forEach((x) => assert.deepEqual(x.flags, []));
});

test('bad JSON retries once, then succeeds or fails honestly', async () => {
  let calls = 0;
  const flaky = { generate: async () => { calls += 1; return calls === 1 ? 'not json' : '[{"question_text":"What is 2 + 3?","options":["5","4","6","7"],"correct_answer":"A","hint":"Count up.","explanation":"2 + 3 = 5."}]'; } };
  const out = await generateWithRetry(flaky, { subject: 'Numeracy', year_level: 'Year 3', difficulty: 2, count: 1 });
  assert.equal(out.attempts, 2);
  const alwaysBad = { generate: async () => 'nope' };
  await assert.rejects(() => generateWithRetry(alwaysBad, { subject: 'Numeracy', year_level: 'Year 3', difficulty: 2, count: 1 }), /one retry/);
});

test('checks catch maths mismatch, duplicates and near-duplicates', () => {
  const bad = checkGeneratedQuestion({
    question_text: 'What is 47 + 36?', options: ['73', '73', '84', '93'], correct_answer: 'A', hint: 'h', explanation: 'e',
  }, []);
  assert.ok(bad.flags.includes('maths_mismatch'));
  assert.ok(bad.flags.includes('duplicate_options'));
  const near = checkGeneratedQuestion({
    question_text: 'What is 47 + 36?', options: ['83', '73', '84', '93'], correct_answer: 'A', hint: 'h', explanation: 'e',
  }, ['What is 47 + 36?']);
  assert.ok(near.flags.includes('near_duplicate'));
  assert.ok(!near.flags.includes('maths_mismatch'));
});

test('params capped at 20 and monthly cap enforced; prompt forbids rewriting', () => {
  assert.ok(validateGenerationParams({ subject: 'Reading', year_level: 'Year 5', difficulty: 3, count: 21 }).length);
  assert.equal(validateGenerationParams({ subject: 'Reading', year_level: 'Year 5', difficulty: 3, count: 20 }).length, 0);
  assert.equal(withinMonthlyCap(49, 2, 50), false);
  assert.equal(withinMonthlyCap(49, 1, 50), true);
  assert.match(buildQuestionPrompt({ subject: 'Reading', year_level: 'Year 5', difficulty: 3, count: 2 }), /Do not rewrite/);
});

test('claude provider sends only the admin prompt, no student fields', async () => {
  let seen = null;
  const provider = new ClaudeProvider({
    apiKey: 'test-key',
    fetchFn: async (url, opts) => { seen = { url, body: JSON.parse(opts.body) }; return { ok: true, json: async () => ({ content: [{ text: '[]' }] }) }; },
  });
  await provider.generate('Write original questions about fractions.');
  assert.match(seen.url, /anthropic/);
  assert.equal(JSON.stringify(seen.body).includes('student'), false);
});
