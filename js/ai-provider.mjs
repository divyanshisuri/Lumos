const LETTERS = ['A', 'B', 'C', 'D'];

export const MONTHLY_CAP_AUD = 50;

export function validateGenerationParams(params) {
  const errors = [];
  if (!params.subject) errors.push('subject is required');
  if (!params.year_level) errors.push('year_level is required');
  const count = Number(params.count);
  if (!Number.isInteger(count) || count < 1 || count > 20) errors.push('count must be between 1 and 20');
  const difficulty = Number(params.difficulty);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5) errors.push('difficulty must be 1 to 5');
  return errors;
}

export function buildQuestionPrompt(params) {
  const style = (params.style_examples || []).slice(0, 3).join('\n');
  return [
    'Write original practice questions. Do not rewrite, copy, or closely paraphrase any existing question, published test, or the style examples.',
    `Subject: ${params.subject}. Exam: ${params.exam || 'General'}. Section: ${params.section || 'General'}. Year: ${params.year_level}. Skill: ${params.skill || params.subject}. Difficulty (1-5): ${params.difficulty}. Count: ${params.count}.`,
    params.passage ? `Use this passage written by the content owner:\n${params.passage}` : 'Do not invent a long passage unless the question needs a short one.',
    style ? `Style examples from the owner's books, for tone only:\n${style}` : '',
    'Return strict JSON only: an array of objects with keys question_text, options (array of 4 strings), correct_answer (A-D), hint, explanation. No markdown fences.',
  ].filter(Boolean).join('\n');
}

export function buildFactPrompt(params) {
  return [
    'Write original garden fun facts for Australian school students. Each fact must be checkable and include a source link.',
    `Skill: ${params.skill || 'general'}. Count: ${params.count}.`,
    'Return strict JSON only: an array of objects with keys body and source_link. No markdown fences.',
  ].join('\n');
}

export function parseStrictJson(text) {
  const cleaned = String(text || '').trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  const data = JSON.parse(cleaned);
  if (!Array.isArray(data)) throw new Error('Provider did not return a JSON array.');
  return data;
}

export async function generateWithRetry(provider, params, kind = 'questions') {
  const prompt = kind === 'facts' ? buildFactPrompt(params) : buildQuestionPrompt(params);
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw = await provider.generate(prompt, params);
      const items = parseStrictJson(raw);
      return { items, attempts: attempt + 1 };
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`Generation failed after one retry: ${lastError?.message || 'bad JSON'}`);
}

export function wordOverlap(a, b) {
  const setA = new Set(String(a || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean));
  const setB = new Set(String(b || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean));
  if (!setA.size || !setB.size) return 0;
  let hit = 0;
  setA.forEach((w) => { if (setB.has(w)) hit += 1; });
  return hit / (setA.size + setB.size - hit);
}

export function recomputeMaths(stem) {
  const m = String(stem || '').match(/(-?\d+(?:\.\d+)?)\s*([+\-×x*÷/])\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const a = Number(m[1]); const b = Number(m[3]);
  const op = m[2];
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '×' || op === 'x' || op === '*') return a * b;
  if (op === '÷' || op === '/') return b === 0 ? null : a / b;
  return null;
}

export function readingLevelOk(text, yearLevel) {
  const sentences = String(text || '').split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  if (!sentences.length) return true;
  const avg = sentences.reduce((s, x) => s + x.split(/\s+/).length, 0) / sentences.length;
  const year = Number(String(yearLevel || '').match(/\d+/)?.[0] || 5);
  return avg <= (year <= 3 ? 14 : year <= 5 ? 18 : 24);
}

export function checkGeneratedQuestion(q, existingStems = []) {
  const flags = [];
  const options = Array.isArray(q.options) ? q.options.map(String) : [];
  if (!q.question_text) flags.push('missing_stem');
  if (options.length < 2) flags.push('missing_options');
  const idx = typeof q.answer_index === 'number' ? q.answer_index : LETTERS.indexOf(String(q.correct_answer || '').toUpperCase());
  if (idx < 0 || idx >= options.length) flags.push('answer_not_in_options');
  const lowered = options.map((o) => o.trim().toLowerCase());
  if (new Set(lowered).size !== lowered.length) flags.push('duplicate_options');
  if (!q.hint) flags.push('missing_hint');
  if (!q.explanation) flags.push('missing_explanation');
  const expected = recomputeMaths(q.question_text);
  if (expected !== null && idx >= 0 && options[idx] !== undefined) {
    const given = Number(String(options[idx]).replace(/[^0-9.\-]/g, ''));
    if (!Number.isFinite(given) || Math.abs(given - expected) > 0.001) flags.push('maths_mismatch');
  }
  if (!readingLevelOk(q.question_text, q.year_level)) flags.push('reading_level');
  if ((existingStems || []).some((s) => wordOverlap(s, q.question_text) >= 0.85)) flags.push('near_duplicate');
  return { ...q, options, answer_index: idx, correct_answer: LETTERS[idx] || null, flags };
}

export function checkFact(f) {
  const flags = [];
  if (!f.body) flags.push('missing_body');
  if (!f.source_link || !/^https?:\/\//i.test(f.source_link)) flags.push('missing_source');
  return { ...f, flags };
}

export function estimateCostAud(items, attempts = 1) {
  return Number((items.length * 0.01 * attempts).toFixed(4));
}

export function withinMonthlyCap(spentThisMonthAud, newCostAud, capAud = MONTHLY_CAP_AUD) {
  return (Number(spentThisMonthAud) || 0) + (Number(newCostAud) || 0) <= capAud;
}

export class MockProvider {
  constructor() { this.name = 'mock'; }

  async generate(prompt, params = {}) {
    const count = Math.min(20, Math.max(1, Number(params.count) || 5));
    if (/fun facts/i.test(prompt)) {
      const facts = Array.from({ length: count }, (_, i) => ({
        body: `Garden fact ${i + 1}: Some Australian native bees are solitary and nest in small holes in wood or soil.`,
        source_link: 'https://www.australian.museum/',
      }));
      return JSON.stringify(facts);
    }
    const subject = params.subject || 'Numeracy';
    const items = Array.from({ length: count }, (_, i) => {
      if (subject === 'Numeracy') {
        const a = 12 + i * 3; const b = 8 + i;
        const answer = a + b;
        const opts = [answer, answer + 1, answer - 1, answer + 10];
        return {
          question_text: `What is ${a} + ${b}?`, options: opts.map(String),
          correct_answer: 'A', hint: 'Add the tens first, then the ones.',
          explanation: `${a} + ${b} = ${answer}.`, difficulty: params.difficulty || 3,
        };
      }
      return {
        question_text: `${subject} practice question ${i + 1}: Which sentence uses a describing word?`,
        options: ['The tall tree swayed.', 'Tree is.', 'Run fast now!', 'Where is it?'],
        correct_answer: 'A', hint: 'Look for a word that describes the tree.',
        explanation: '“Tall” describes the tree.', difficulty: params.difficulty || 3,
      };
    });
    return JSON.stringify(items);
  }
}

export class ClaudeProvider {
  constructor({ apiKey, endpoint, model, fetchFn } = {}) {
    this.name = 'claude';
    this.apiKey = apiKey || '';
    this.endpoint = endpoint || 'https://api.anthropic.com/v1/messages';
    this.model = model || 'claude-sonnet-4-5';
    this.fetchFn = fetchFn || ((...args) => fetch(...args));
  }

  async generate(prompt) {
    if (!this.apiKey) throw new Error('No AI provider key configured.');
    const res = await this.fetchFn(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.model, max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Provider returned ${res.status}.`);
    const data = await res.json();
    return (data.content || []).map((c) => c.text || '').join('');
  }
}

export function createProvider(config = {}) {
  if (config.provider === 'claude' && (config.apiKey || config.endpoint)) {
    return new ClaudeProvider(config);
  }
  return new MockProvider();
}
