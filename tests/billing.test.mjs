import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAnswerQuestion, canStartMock, hashUnlockCode, amazonUrlWithTag, checkoutPayload,
  FREE_DAILY_QUESTION_LIMIT, FREE_MOCKS_PER_TEST,
} from '../js/billing.mjs';

test('free tier has a daily limit and one mock per test, paid does not', () => {
  assert.equal(canAnswerQuestion('free', FREE_DAILY_QUESTION_LIMIT - 1), true);
  assert.equal(canAnswerQuestion('free', FREE_DAILY_QUESTION_LIMIT), false);
  assert.equal(canAnswerQuestion('paid', 9999), true);
  assert.equal(canStartMock('free', FREE_MOCKS_PER_TEST - 1), true);
  assert.equal(canStartMock('free', FREE_MOCKS_PER_TEST), false);
  assert.equal(canStartMock('paid', 99), true);
});

test('unlock codes are hashed and normalised', async () => {
  const a = await hashUnlockCode('  lumos-123 ');
  const b = await hashUnlockCode('LUMOS-123');
  assert.equal(a, b);
  assert.equal(a.length, 64);
  assert.notEqual(a, 'lumos-123');
});

test('amazon tag only added when configured', () => {
  assert.equal(amazonUrlWithTag('https://www.amazon.com.au/dp/B00', ''), 'https://www.amazon.com.au/dp/B00');
  assert.match(amazonUrlWithTag('https://www.amazon.com.au/dp/B00', 'lumos-22'), /tag=lumos-22/);
});

test('checkout payload is AUD subscription and needs login plus price', () => {
  const p = checkoutPayload({ priceId: 'price_test', userId: 'u1', email: 'a@b.c' });
  assert.equal(p.currency, 'AUD');
  assert.throws(() => checkoutPayload({ priceId: '', userId: 'u1' }), /No Stripe price/);
  assert.throws(() => checkoutPayload({ priceId: 'price_test', userId: '' }), /Log in/);
});
