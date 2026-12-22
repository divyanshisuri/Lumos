const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const IMPORT_COLUMNS = [
  'source_number', 'subject', 'year_level', 'skill', 'section', 'question_type',
  'question_text', 'passage', 'option_a', 'option_b', 'option_c', 'option_d',
  'correct_answer', 'answer_index', 'explanation', 'hint', 'difficulty',
  'book_title', 'book_page', 'image',
];

export function csvTemplate() {
  const head = IMPORT_COLUMNS.join(',');
  const row = '1,Reading,Year 5,reading,,mcq,"What colour is the kite?",,"Red","Blue","Green","Yellow",A,,The kite is red.,Look at the first line.,2,,12,';
  return `${head}\n${row}\n`;
}

export function jsonTemplate() {
  return JSON.stringify([{
    source_number: 1, subject: 'Reading', year_level: 'Year 5', skill: 'reading',
    section: '', question_type: 'mcq', question_text: 'What colour is the kite?',
    passage: '', options: ['Red', 'Blue', 'Green', 'Yellow'], correct_answer: 'A',
    explanation: 'The kite is red.', hint: 'Look at the first line.', difficulty: 2,
    book_title: '', book_page: null, image: '',
  }], null, 2);
}

export function parseCsv(text, defaults = {}) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      if (row.some((c) => String(c).trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => String(c).trim() !== '')) rows.push(row);
  if (!rows.length) return [];
  const header = rows[0].map((h) => String(h).trim().toLowerCase().replace(/\s+/g, '_'));
  return rows.slice(1).map((cells) => {
    const obj = {};
    header.forEach((h, i) => { obj[h] = cells[i] ?? ''; });
    return normaliseRow(obj, defaults);
  });
}

function asOptions(raw) {
  if (Array.isArray(raw.options)) return raw.options.map(String);
  const opts = ['option_a', 'option_b', 'option_c', 'option_d', 'option_e', 'option_f']
    .map((k) => raw[k]).filter((v) => v !== undefined && String(v).trim() !== '');
  if (opts.length) return opts.map(String);
  if (raw.options && typeof raw.options === 'object') {
    return LETTERS.map((k) => raw.options[k]).filter((v) => v != null).map(String);
  }
  return [];
}

export function normaliseRow(raw, defaults = {}) {
  const options = asOptions(raw);
  let answerIndex = null;
  if (raw.answer_index !== undefined && raw.answer_index !== '' && raw.answer_index !== null) {
    const n = Number(raw.answer_index);
    answerIndex = Number.isInteger(n) ? (n >= 1 ? n - 1 : n) : null;
  }
  const correct = raw.correct_answer ?? raw.answer ?? null;
  if (answerIndex === null && correct !== null && String(correct).trim() !== '') {
    const c = String(correct).trim();
    if (/^[A-Fa-f]$/.test(c)) answerIndex = LETTERS.indexOf(c.toUpperCase());
    else if (/^\d+$/.test(c)) answerIndex = Number(c) - 1;
    else {
      const hit = options.findIndex((o) => o.trim().toLowerCase() === c.toLowerCase());
      answerIndex = hit >= 0 ? hit : null;
    }
  }
  const diffRaw = raw.difficulty;
  const difficulty = typeof diffRaw === 'number' ? diffRaw
    : ({ easy: 1, medium: 3, hard: 5 }[String(diffRaw || 'medium').toLowerCase()] ?? (Number(diffRaw) || 3));
  return {
    source_number: raw.source_number === '' || raw.source_number == null ? null : Number(raw.source_number),
    subject: String(raw.subject || defaults.subject || '').trim(),
    year_level: String(raw.year_level || raw.year || defaults.year_level || '').trim(),
    skill: String(raw.skill || raw.skill_slug || defaults.skill || '').trim(),
    section: String(raw.section || defaults.section || '').trim(),
    question_type: String(raw.question_type || raw.type || (options.length ? 'mcq' : 'text')).trim(),
    question_text: String(raw.question_text || raw.text || raw.stem || '').trim(),
    passage: String(raw.passage || '').trim() || null,
    options,
    answer_index: answerIndex,
    correct_answer: answerIndex !== null && answerIndex >= 0 ? LETTERS[answerIndex] : null,
    explanation: String(raw.explanation || raw.explain || '').trim() || null,
    hint: String(raw.hint || '').trim() || null,
    difficulty,
    book_title: String(raw.book_title || '').trim() || null,
    book_page: raw.book_page === '' || raw.book_page == null ? null : Number(raw.book_page),
    image: String(raw.image || raw.media || '').trim() || null,
    source_text: raw.source_text ? String(raw.source_text) : null,
  };
}

export function stemKey(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function validateQuestion(q, seen = new Map()) {
  const flags = [];
  if (!q.question_text) flags.push('missing_stem');
  if (q.question_type === 'mcq') {
    if (q.options.length < 2) flags.push('missing_options');
    if (q.answer_index === null || q.answer_index === undefined) flags.push('missing_answer');
    else if (q.answer_index < 0 || q.answer_index >= q.options.length) flags.push('answer_not_in_options');
    const lowered = q.options.map((o) => o.trim().toLowerCase());
    if (new Set(lowered).size !== lowered.length) flags.push('duplicate_options');
  }
  if (q.image && !/^(https?:|data:|images?\/|\/)/i.test(q.image) && !/\.(png|jpe?g|gif|svg|webp)$/i.test(q.image)) {
    flags.push('missing_image');
  }
  if (q.question_text && /\[image:[^\]]*\]/i.test(q.question_text) && !q.image) flags.push('missing_image');
  const key = stemKey(q.question_text);
  if (key && seen.has(key)) flags.push('duplicate_question');
  if (key) seen.set(key, (seen.get(key) || 0) + 1);
  return flags;
}

export function validateImport(rows) {
  const seen = new Map();
  const numbered = rows.filter((r) => r.source_number !== null && Number.isFinite(r.source_number));
  const numbers = numbered.map((r) => r.source_number);
  const broken = numbered.length > 1 && numbers.some((n, i) => i > 0 && n !== numbers[i - 1] + 1);
  return rows.map((q) => {
    const flags = validateQuestion(q, seen);
    if (broken && q.source_number !== null) flags.push('broken_numbering');
    return { ...q, flags };
  });
}

export function parseJsonTemplate(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : (data.questions || []);
  return list.map((r) => normaliseRow(r));
}

export function parseChapter(text, answerKeyText = '', defaults = {}) {
  const src = String(text || '');
  const keyAnswers = {};
  String(answerKeyText || '').split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*(?:Q\s*)?(\d+)\s*[.):-]?\s*([A-Fa-f])\b/);
    if (m) keyAnswers[Number(m[1])] = LETTERS.indexOf(m[2].toUpperCase());
  });
  const blocks = src.split(/\n(?=\s*(?:Q\s*)?\d+\s*[.)]\s)/g).map((b) => b.trim()).filter(Boolean);
  const rows = [];
  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const head = lines[0].match(/^(?:Q\s*)?(\d+)\s*[.)]\s*(.*)$/);
    if (!head) continue;
    const num = Number(head[1]);
    let stem = head[2];
    const options = [];
    let answerIndex = keyAnswers[num] ?? null;
    let explanation = null;
    let passage = null;
    let image = null;
    for (const line of lines.slice(1)) {
      const opt = line.match(/^([A-Fa-f])\s*[.)]\s*(.+)$/);
      const ans = line.match(/^Answer\s*:\s*([A-Fa-f])\b/i);
      const pas = line.match(/^Passage\s*:\s*(.+)$/i);
      const img = line.match(/^\[image:\s*([^\]]+)\]/i);
      if (opt && options.length < 6) options.push(opt[2].trim());
      else if (ans) answerIndex = LETTERS.indexOf(ans[1].toUpperCase());
      else if (pas) passage = pas[1].trim();
      else if (img) image = img[1].trim();
      else if (/^Explanation\s*:/i.test(line)) explanation = line.replace(/^Explanation\s*:/i, '').trim();
      else stem += `${stem ? ' ' : ''}${line}`;
    }
    const stemImage = stem.match(/\[image:\s*([^\]]+)\]/i);
    if (stemImage && !image) image = stemImage[1].trim();
    rows.push(normaliseRow({
      source_number: num, question_text: stem, options,
      correct_answer: answerIndex !== null && answerIndex !== undefined ? LETTERS[answerIndex] : null,
      explanation, passage, image,
      question_type: options.length ? 'mcq' : 'text', source_text: block,
    }, defaults));
  }
  return rows;
}

export function htmlToText(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

export function docxXmlToText(xml) {
  return String(xml || '')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

export async function readZipEntries(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a ZIP file.');
  const count = view.getUint16(eocd + 10, true);
  let off = view.getUint32(eocd + 16, true);
  const entries = {};
  for (let n = 0; n < count; n += 1) {
    if (view.getUint32(off, true) !== 0x02014b50) break;
    const method = view.getUint16(off + 10, true);
    const compSize = view.getUint32(off + 20, true);
    const nameLen = view.getUint16(off + 28, true);
    const extraLen = view.getUint16(off + 30, true);
    const commentLen = view.getUint16(off + 32, true);
    const localOff = view.getUint32(off + 42, true);
    const name = new TextDecoder().decode(bytes.slice(off + 46, off + 46 + nameLen));
    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    const start = localOff + 30 + lNameLen + lExtraLen;
    const comp = bytes.slice(start, start + compSize);
    let data;
    if (method === 0) data = comp;
    else if (method === 8) {
      const stream = new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      data = new Uint8Array(await new Response(stream).arrayBuffer());
    } else throw new Error(`Unsupported ZIP compression: ${method}`);
    entries[name] = data;
    off += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export async function extractChapterText(fileName, arrayBuffer) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.docx') || lower.endsWith('.zip')) {
    const entries = await readZipEntries(arrayBuffer);
    const names = Object.keys(entries);
    if (entries['word/document.xml']) {
      return { text: docxXmlToText(new TextDecoder().decode(entries['word/document.xml'])), files: names };
    }
    const textFile = names.find((n) => /\.(txt|html?|csv|json)$/i.test(n));
    if (textFile) {
      const raw = new TextDecoder().decode(entries[textFile]);
      return { text: /\.html?$/i.test(textFile) ? htmlToText(raw) : raw, files: names };
    }
    return { text: '', files: names };
  }
  const raw = new TextDecoder().decode(arrayBuffer);
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return { text: htmlToText(raw), files: [fileName] };
  if (lower.endsWith('.pdf')) {
    const parts = [...raw.matchAll(/\(([^()]*)\)\s*Tj/g)].map((m) => m[1]);
    return { text: parts.join('\n'), files: [fileName], note: 'PDF text was read from text operators only. Check every question beside the source.' };
  }
  return { text: raw, files: [fileName] };
}

export function toDbRow(q, defaults = {}) {
  const options = q.options && q.options.length
    ? Object.fromEntries(q.options.map((o, i) => [LETTERS[i], o])) : null;
  return {
    subject: q.subject || defaults.subject || '',
    year_level: q.year_level || defaults.year_level || '',
    skill_slug: q.skill || defaults.skill || null,
    question_text: q.question_text,
    question_type: q.question_type || 'mcq',
    options,
    correct_answer: q.correct_answer || null,
    answer_index: q.answer_index ?? null,
    explanation: q.explanation || null,
    hint: q.hint || null,
    difficulty: Math.min(5, Math.max(1, Number(q.difficulty) || 3)),
    book_page: q.book_page ?? null,
    media: q.image ? { image: q.image } : null,
    source: 'import',
    status: 'draft',
  };
}
