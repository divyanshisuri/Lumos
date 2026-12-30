import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGeneratedQuestion } from '../js/ai-provider.mjs';
import { toDbRow } from '../js/importer.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const names = ['Mia', 'Liam', 'Zoe', 'Noah', 'Ava', 'Sam', 'Ruby', 'Leo', 'Ella', 'Max', 'Ivy', 'Jack', 'Lily', 'Oscar', 'Grace', 'Henry'];
const items = ['marbles', 'stickers', 'shells', 'books', 'pencils', 'apples', 'cards', 'buttons', 'seeds', 'coins', 'blocks', 'crayons'];
const shops = ['the market', 'the school fair', 'the bookshop', 'the bakery', 'the craft stall'];

let seed = 42;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
function int(min, max) { return min + Math.floor(rnd() * (max - min + 1)); }
function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function mcq(text, correct, distractors, hint, explain, difficulty) {
  const seen = new Set([String(correct)]);
  const clean = [];
  for (const d of distractors) {
    let v = String(d);
    let n = Number(v.replace(/[^0-9.\-]/g, ''));
    while (seen.has(v)) { n += 2; v = v.includes('$') ? `$${n.toFixed(2)}` : String(n); }
    seen.add(v); clean.push(v);
  }
  const options = shuffle([String(correct), ...clean]);
  return {
    question_text: text, options,
    answer_index: options.indexOf(String(correct)),
    correct_answer: 'ABCD'[options.indexOf(String(correct))],
    hint, explanation: explain, difficulty,
  };
}

const out = [];
function add(subject, year, skill, q) {
  out.push({ subject, year_level: year, skill, ...q });
}

for (const year of ['Year 3', 'Year 5', 'Year 7', 'Year 9']) {
  const big = year === 'Year 3' ? 60 : year === 'Year 5' ? 200 : year === 'Year 7' ? 900 : 4000;
  for (let i = 0; i < 30; i += 1) {
    const name = pick(names); const item = pick(items);
    const a = int(6, big); const b = int(4, Math.max(9, Math.floor(big / 2)));
    add('Numeracy', year, 'numeracy', mcq(
      `${name} has ${a} ${item} and buys ${b} more at ${pick(shops)}. How many ${item} does ${name} have now?`,
      a + b, [a + b + 10, Math.max(0, a + b - 10), a + b + 1],
      'Add the two amounts together.', `${a} + ${b} = ${a + b}.`, 2));
    const c = int(12, big); const d = int(3, Math.max(5, Math.floor(big / 3)));
    add('Numeracy', year, 'numeracy', mcq(
      `${name} had ${c} ${item}. ${name} gives ${d} to a friend. How many ${item} are left?`,
      c - d, [c - d + 5, c - d - 5, c + d],
      'Subtract the amount given away.', `${c} - ${d} = ${c - d}.`, 2));
    const e = int(3, year === 'Year 3' ? 9 : 14); const f = int(3, 12);
    add('Numeracy', year, 'numeracy', mcq(
      `There are ${e} bags with ${f} ${item} in each bag. How many ${item} are there in total?`,
      e * f, [e * f + e, e * f - f, e + f],
      'Multiply the number of bags by the amount in each bag.', `${e} x ${f} = ${e * f}.`, 3));
    const g = int(4, 12); const h = int(3, 9); const total = g * h;
    add('Numeracy', year, 'numeracy', mcq(
      `${total} ${item} are shared equally among ${g} children. How many does each child get?`,
      h, [h + 1, Math.max(1, h - 1), g],
      'Divide the total by the number of children.', `${total} / ${g} = ${h}.`, 3));
    const price = (int(150, 950) / 100).toFixed(2); const qty = int(2, 6);
    const cost = (Number(price) * qty).toFixed(2);
    add('Numeracy', year, 'numeracy', mcq(
      `One notebook costs $${price}. How much do ${qty} notebooks cost?`,
      `$${cost}`, [`$${(Number(cost) + 1).toFixed(2)}`, `$${(Number(cost) - 1).toFixed(2)}`, `$${(Number(price) * (qty + 1)).toFixed(2)}`],
      'Multiply the price by the number of notebooks.', `$${price} x ${qty} = $${cost}.`, 3));
  }
  for (let i = 0; i < 15; i += 1) {
    const start = int(2, 20); const step = int(2, 9);
    const seq = [0, 1, 2, 3].map((k) => start + step * k);
    const next = start + step * 4;
    add('Reasoning', year, 'reasoning', mcq(
      `What number comes next in this pattern? ${seq.join(', ')}, ___`,
      next, [next + step, next - step, next + 1],
      `The pattern adds ${step} each time.`, `${seq[3]} + ${step} = ${next}.`, 2));
    const a1 = int(3, 30); const b1 = int(2, 12);
    add('Reasoning', year, 'reasoning', mcq(
      `A number is doubled and then ${b1} is added. The result is ${a1 * 2 + b1}. What was the starting number?`,
      a1, [a1 + 2, Math.max(1, a1 - 2), a1 * 2],
      'Work backwards: subtract first, then halve.', `(${a1 * 2 + b1} - ${b1}) / 2 = ${a1}.`, 4));
  }
}

const rows = [];
const rejected = [];
for (const q of out) {
  const checked = checkGeneratedQuestion(q, []);
  if (checked.flags.length) { rejected.push({ q: q.question_text, flags: checked.flags }); continue; }
  rows.push(toDbRow({ ...q, question_type: 'mcq' }, {}));
}
await mkdir(join(root, 'scripts', 'out'), { recursive: true });
await writeFile(join(root, 'scripts', 'out', 'original-questions.json'), JSON.stringify(rows, null, 2));
const byKey = {};
rows.forEach((r) => { const k = `${r.subject} / ${r.year_level}`; byKey[k] = (byKey[k] || 0) + 1; });
console.log(`original questions generated: ${rows.length}`);
Object.entries(byKey).sort().forEach(([k, v]) => console.log(`  ${k}: ${v}`));
console.log(`rejected by checks: ${rejected.length}`);
if (rejected.length) console.log(rejected.slice(0, 5));
console.log('wrote scripts/out/original-questions.json (all status draft, source import)');
