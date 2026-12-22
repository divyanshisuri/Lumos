import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  parseCsv, parseJsonTemplate, parseChapter, htmlToText,
  validateImport, toDbRow, csvTemplate,
} from '../js/importer.mjs';

function makeCsv20() {
  const head = csvTemplate().split('\n')[0];
  const lines = [head];
  for (let i = 1; i <= 20; i += 1) {
    lines.push(`${i},Reading,Year 5,reading,,mcq,"Question ${i} stem",,"One ${i}","Two ${i}","Three ${i}","Four ${i}",B,,Because ${i}.,Hint ${i}.,2,Sample Book,${10 + i},`);
  }
  return lines.join('\n');
}

test('20-question CSV imports as draft with nothing lost', () => {
  const rows = validateImport(parseCsv(makeCsv20()));
  const mapped = rows;
  assert.equal(mapped.length, 20);
  mapped.forEach((r, i) => {
    const db = toDbRow(r);
    assert.equal(db.status, 'draft');
    assert.equal(db.source, 'import');
    assert.equal(db.question_text, `Question ${i + 1} stem`);
    assert.equal(db.options.B, `Two ${i + 1}`);
    assert.equal(db.book_page, 11 + i);
    assert.equal(db.explanation, `Because ${i + 1}.`);
    assert.deepEqual(r.flags, []);
  });
});

test('flags cover every red-flag kind', () => {
  const rows = validateImport([
    { source_number: 1, question_text: 'A?', question_type: 'mcq', options: ['x', 'x', 'y', 'z'], answer_index: 0, difficulty: 3 },
    { source_number: 3, question_text: 'A?', question_type: 'mcq', options: ['x', 'y'], answer_index: 9, difficulty: 3 },
    { source_number: 4, question_text: 'B? [image: gone.png]', question_type: 'mcq', options: ['x', 'y'], answer_index: null, difficulty: 3 },
  ]);
  const all = rows.flatMap((r) => r.flags);
  for (const f of ['duplicate_options', 'duplicate_question', 'answer_not_in_options', 'missing_answer', 'missing_image', 'broken_numbering']) {
    assert.ok(all.includes(f), `missing flag ${f}: ${all.join(',')}`);
  }
});

test('one real chapter imports beside its source', async () => {
  const html = await readFile(new URL('./fixtures/sample-chapter.html', import.meta.url), 'utf8');
  const rows = validateImport(parseChapter(htmlToText(html), '', { subject: 'Reading', year_level: 'Year 5' }));
  assert.equal(rows.length, 3);
  assert.equal(rows[0].options[1], 'Blue');
  assert.equal(rows[0].answer_index, 1);
  assert.match(rows[0].explanation, /blue/);
  assert.equal(rows[0].source_text.includes('What colour was the boat?'), true);
  assert.ok(rows[1].flags.includes('missing_image') === false);
  assert.equal(rows[1].image, 'river-map.png');
  assert.equal(rows[2].question_type, 'text');
  assert.equal(toDbRow(rows[0]).status, 'draft');
});

test('JSON template parses', () => {
  const rows = parseJsonTemplate('[{"question_text":"Q?","options":["a","b"],"correct_answer":"B","subject":"Reading","year_level":"Year 3"}]');
  assert.equal(rows[0].answer_index, 1);
  assert.equal(rows[0].correct_answer, 'B');
});
