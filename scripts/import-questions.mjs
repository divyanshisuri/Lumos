import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const apply = process.argv.includes('--apply');
const outDir = join(root, 'scripts', 'out');

const SUBJECTS = {
  'language-conventions': { name: 'Language Conventions', skill: 'language-conventions' },
  numeracy: { name: 'Numeracy', skill: 'numeracy' },
  reading: { name: 'Reading', skill: 'reading' },
  reasoning: { name: 'Reasoning', skill: 'reasoning' },
  science: { name: 'Science', skill: 'science' },
  vocabulary: { name: 'Vocabulary', skill: 'vocabulary' },
  writing: { name: 'Writing', skill: 'writing' },
};

const DIFFICULTY = { easy: 1, medium: 3, hard: 5 };
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function hash(text) {
  return createHash('sha256').update(text).digest('hex');
}

function deterministicUuid(seed) {
  const h = hash(seed);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

async function loadBank() {
  const window = {};
  const ctx = vm.createContext({ window, console });
  const base = await readFile(join(root, 'data', 'questions.js'), 'utf8');
  vm.runInContext(base, ctx);
  const dir = join(root, 'data', 'questions');
  const folders = (await readdir(dir, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  for (const folder of folders) {
    const files = (await readdir(join(dir, folder))).filter((f) => f.endsWith('.js')).sort();
    for (const file of files) {
      const code = await readFile(join(dir, folder, file), 'utf8');
      vm.runInContext(code, ctx, { filename: `${folder}/${file}` });
    }
  }
  return window.QUESTION_BANK || {};
}

function mapQuestions(bank) {
  const rows = [];
  const passages = new Map();
  const warnings = [];
  const errors = [];
  const seen = new Set();

  for (const [folder, meta] of Object.entries(SUBJECTS)) {
    void folder;
    void meta;
  }

  for (const [subjectName, byYear] of Object.entries(bank)) {
    const meta = Object.values(SUBJECTS).find((s) => s.name === subjectName);
    const skill = meta ? meta.skill : subjectName.toLowerCase().replace(/\s+/g, '-');
    for (const [yearLabel, list] of Object.entries(byYear)) {
      if (!Array.isArray(list)) continue;
      list.forEach((q, i) => {
        const at = `${subjectName}/${yearLabel}[${i}]`;
        if (!q || typeof q.text !== 'string' || !q.text.trim()) {
          errors.push(`${at}: missing stem text`);
          return;
        }
        const type = q.type || 'mcq';
        let options = null;
        let correctAnswer = null;
        let answerIndex = null;
        if (type === 'mcq') {
          if (!Array.isArray(q.options) || q.options.length < 2) {
            errors.push(`${at}: mcq needs at least 2 options`);
            return;
          }
          if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length) {
            errors.push(`${at}: answer index out of range`);
            return;
          }
          options = {};
          q.options.forEach((opt, j) => {
            options[LETTERS[j]] = String(opt);
          });
          answerIndex = q.answer;
          correctAnswer = LETTERS[q.answer];
          const texts = q.options.map((o) => String(o).trim().toLowerCase());
          if (new Set(texts).size !== texts.length) warnings.push(`${at}: duplicate options`);
        }
        let passageId = null;
        if (typeof q.passage === 'string' && q.passage.trim()) {
          passageId = deterministicUuid(`passage:${hash(q.passage)}`);
          if (!passages.has(passageId)) {
            passages.set(passageId, { id: passageId, body: q.passage, source: 'book' });
          }
        }
        const importKey = hash(`${subjectName}|${yearLabel}|${type}|${q.text}`).slice(0, 40);
        if (seen.has(importKey)) warnings.push(`${at}: duplicate question in bank (same stem)`);
        seen.add(importKey);
        rows.push({
          subject: subjectName,
          year_level: yearLabel,
          skill_slug: skill,
          question_text: q.text,
          question_type: type,
          options,
          correct_answer: correctAnswer,
          answer_index: answerIndex,
          explanation: q.explain || null,
          hint: q.hint || null,
          difficulty: DIFFICULTY[String(q.difficulty || 'medium').toLowerCase()] ?? 3,
          passage_id: passageId,
          source: 'book',
          status: 'published',
          import_key: importKey,
        });
      });
    }
  }
  return { rows, passages: [...passages.values()], warnings, errors };
}

function summarise(rows) {
  const counts = {};
  for (const r of rows) {
    const k = `${r.subject} / ${r.year_level}`;
    counts[k] = (counts[k] || 0) + 1;
  }
  return counts;
}

async function applyRows(rows, passages) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for --apply.');
    process.exit(2);
  }
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
  const passageById = new Map(passages.map((p) => [p.id, p]));
  let inserted = 0;
  let skipped = 0;
  for (const row of rows) {
    const check = await fetch(
      `${url}/rest/v1/questions?import_key=eq.${row.import_key}&select=id`,
      { headers },
    );
    if (!check.ok) throw new Error(`lookup failed: ${check.status} ${await check.text()}`);
    const existing = await check.json();
    if (existing.length) {
      skipped += 1;
      continue;
    }
    if (row.passage_id && passageById.has(row.passage_id)) {
      const p = passageById.get(row.passage_id);
      const res = await fetch(`${url}/rest/v1/passages`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify(p),
      });
      if (!res.ok) throw new Error(`passage insert failed: ${res.status} ${await res.text()}`);
    }
    const res = await fetch(`${url}/rest/v1/questions`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error(`question insert failed: ${res.status} ${await res.text()}`);
    inserted += 1;
  }
  return { inserted, skipped };
}

const bank = await loadBank();
const { rows, passages, warnings, errors } = mapQuestions(bank);
const counts = summarise(rows);

console.log(`questions mapped: ${rows.length}`);
console.log(`passages deduped: ${passages.length}`);
for (const [k, v] of Object.entries(counts).sort()) console.log(`  ${k}: ${v}`);
console.log(`warnings: ${warnings.length}`);
warnings.slice(0, 20).forEach((w) => console.log(`  warn: ${w}`));
console.log(`errors: ${errors.length}`);
errors.slice(0, 20).forEach((e) => console.log(`  error: ${e}`));

if (errors.length) process.exit(1);

await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, 'questions-import.json'), JSON.stringify({ passages, questions: rows }, null, 2));
console.log(`wrote scripts/out/questions-import.json`);

if (apply) {
  const result = await applyRows(rows, passages);
  console.log(`applied. inserted=${result.inserted} skipped_existing=${result.skipped}`);
} else {
  console.log('dry run only. Re-run with --apply and SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY to insert.');
}
