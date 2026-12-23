export const FREE_DAILY_QUESTION_LIMIT = 20;
export const FREE_MOCKS_PER_TEST = 1;

export function entitlementFor(plan) {
  if (plan === 'paid') {
    return { plan: 'paid', dailyQuestionLimit: Infinity, mocksPerTest: Infinity };
  }
  return { plan: 'free', dailyQuestionLimit: FREE_DAILY_QUESTION_LIMIT, mocksPerTest: FREE_MOCKS_PER_TEST };
}

export function canAnswerQuestion(plan, answeredToday) {
  const e = entitlementFor(plan);
  return answeredToday < e.dailyQuestionLimit;
}

export function canStartMock(plan, mocksDoneForTest) {
  const e = entitlementFor(plan);
  return mocksDoneForTest < e.mocksPerTest;
}

export async function hashUnlockCode(code) {
  const data = new TextEncoder().encode(String(code || '').trim().toUpperCase());
  if (globalThis.crypto?.subtle) {
    const buf = await globalThis.crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const { createHash } = await import('node:crypto');
  return createHash('sha256').update(Buffer.from(data)).digest('hex');
}

export function amazonUrlWithTag(url, tag) {
  if (!url) return url;
  if (!tag) return url;
  try {
    const u = new URL(url);
    u.searchParams.set('tag', tag);
    return u.toString();
  } catch {
    return url;
  }
}

export function checkoutPayload({ priceId, userId, email }) {
  if (!priceId) throw new Error('No Stripe price is configured.');
  if (!userId) throw new Error('Log in before subscribing.');
  return {
    priceId,
    userId,
    email: email || null,
    currency: 'AUD',
    mode: 'subscription',
  };
}
