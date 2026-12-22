const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for a TEST project first.');
  process.exit(2);
}

const users = [
  { label: 'admin_id', email: 'admin@test.lumos.local', role: 'admin' },
  { label: 'parent_a', email: 'parent-a@test.lumos.local', role: 'parent' },
  { label: 'parent_b', email: 'parent-b@test.lumos.local', role: 'parent' },
  { label: 'student_a', email: 'student-a@test.lumos.local', role: 'student' },
  { label: 'student_b', email: 'student-b@test.lumos.local', role: 'student' },
  { label: 'demo_id', email: 'demo@test.lumos.local', role: 'demo' },
];

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
};

for (const u of users) {
  const res = await fetch(`${url}/auth/v1/admin/users`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      email: u.email,
      password: `Test-${Math.random().toString(36).slice(2)}-12345`,
      email_confirm: true,
      app_metadata: { role: u.role },
      user_metadata: { name: u.label },
    }),
  });
  const body = await res.json();
  if (!res.ok && body.msg !== 'User already registered') {
    console.error(`failed ${u.label}: ${res.status} ${JSON.stringify(body)}`);
    process.exit(1);
  }
  console.log(`${u.label}=${body.id || '(already exists, look it up in Auth users)'}`);
}
