import { readdir, readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const skipDirs = new Set(['.git', 'node_modules', 'out']);
const exts = new Set(['.html', '.js', '.mjs', '.ts', '.css', '.json', '.md', '.sql', '.txt', '.xml']);

const patterns = [
  ['stripe live key', /sk_live_[A-Za-z0-9]+/],
  ['stripe test key in client code', /sk_test_[A-Za-z0-9]+/],
  ['service role key assignment', /SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"][^'"]+['"]/],
  ['hardcoded admin password', /(ADMIN_PW|adminPassword)\s*=\s*['"][^'"]+['"]/],
  ['demo or account password in code', /signInWithPassword\(\{\s*email:[^}]*password\s*:/s],
  ['private key block', /BEGIN (RSA |EC )?PRIVATE KEY/],
  ['aws access key', /AKIA[A-Z0-9]{16}/],
  ['generic password assignment', /(password|passwd|pwd)\s*[:=]\s*['"][^'"]{6,}['"]/i],
  ['bearer token literal', /Bearer\s+[A-Za-z0-9._-]{20,}/],
  ['jwt literal', /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['ai key variable in browser code', /LUMOS_AI_KEY|ANTHROPIC_API_KEY\s*[:=]\s*['"][^'"]+['"]/],
];

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else if (exts.has(extname(entry.name))) out.push(full);
  }
  return out;
}

let hits = 0;
for (const file of await walk(root)) {
  if (file.endsWith('scan-secrets.mjs')) continue;
  const text = await readFile(file, 'utf8').catch(() => '');
  for (const [label, re] of patterns) {
    if (label === 'jwt literal' && file.endsWith('js/supabase.js')) continue;
    if (re.test(text)) {
      hits += 1;
      console.log(`FAIL ${label}: ${file.replace(root, '')}`);
    }
  }
}
if (hits) {
  console.log(`${hits} secret pattern(s) found.`);
  process.exit(1);
}
console.log('secret scan clean (the Supabase anon key in js/supabase.js is allowed)');
