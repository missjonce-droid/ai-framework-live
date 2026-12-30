// Local test harness for functions/api/v1/claim.js with an in-memory D1 stub.
// Run: node scripts/test-claim.mjs
import { onRequestPost } from '../functions/api/v1/claim.js';

function makeDB() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        _args: [],
        bind(...args) { this._args = args; return this; },
        async run() {
          if (/^CREATE TABLE/i.test(sql.trim())) return { success: true };
          if (/^INSERT INTO listing_claims/i.test(sql.trim())) {
            const [id, type, tool_name, page_url, website_url, role, email,
              notes, source, utm_source, utm_medium, utm_campaign] = this._args;
            rows.push({
              id, type, tool_name, page_url, website_url, role, email,
              notes, source, utm_source, utm_medium, utm_campaign,
              status: 'new', created_at: new Date().toISOString(),
            });
            return { success: true };
          }
          throw new Error('unexpected SQL: ' + sql);
        },
        async first() {
          if (/COUNT\(\*\)/i.test(sql)) {
            const email = this._args[0];
            const cutoff = Date.now() - 3600_000;
            const n = rows.filter(
              (r) => r.email === email && Date.parse(r.created_at) > cutoff
            ).length;
            return { n };
          }
          throw new Error('unexpected SQL: ' + sql);
        },
      };
    },
  };
}

const valid = {
  type: 'claim',
  tool_name: 'ExampleTool',
  page_url: 'https://ai-framework.io/tool/exampletool/',
  website_url: 'https://exampletool.com',
  role: 'Founder',
  email: 'founder@exampletool.com',
  source: 'tool-page',
  website: '',
};

async function call(body, env) {
  const request = new Request('https://ai-framework.io/api/v1/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const res = await onRequestPost({ request, env });
  return { status: res.status, body: await res.json() };
}

let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
  if (!cond) failures++;
}

// 1. Valid claim stored with reference
{
  const db = makeDB();
  const r = await call(valid, { DB: db });
  check('valid claim ok', r.status === 200 && r.body.ok === true, JSON.stringify(r.body));
  check('reference is 8 uppercase chars', /^[0-9A-F-]{8}$/.test(r.body.reference || '') &&
    r.body.reference === r.body.reference.toUpperCase(), r.body.reference);
  check('row stored', db.rows.length === 1 && db.rows[0].tool_name === 'ExampleTool' &&
    db.rows[0].status === 'new');
}

// 2. Honeypot pretend-success, nothing stored
{
  const db = makeDB();
  const r = await call({ ...valid, website: 'http://spam.example' }, { DB: db });
  check('honeypot ok, no reference', r.status === 200 && r.body.ok === true && !r.body.reference);
  check('honeypot stores nothing', db.rows.length === 0);
}

// 3. Invalid email
{
  const r = await call({ ...valid, email: 'not-an-email' }, { DB: makeDB() });
  check('invalid email 400', r.status === 400 && /valid email/i.test(r.body.error));
}

// 4. Missing tool name
{
  const r = await call({ ...valid, tool_name: '  ' }, { DB: makeDB() });
  check('missing tool 400', r.status === 400 && /tool name/i.test(r.body.error));
}

// 5. Bad website_url
{
  const r = await call({ ...valid, website_url: 'exampletool' }, { DB: makeDB() });
  check('bad website_url 400', r.status === 400 && /website/i.test(r.body.error));
  const r2 = await call({ ...valid, website_url: 'ftp://exampletool.com' }, { DB: makeDB() });
  check('non-http website_url 400', r2.status === 400);
}

// 6. Bad page_url (off-site)
{
  const r = await call({ ...valid, page_url: 'https://evil.example/tool/x/' }, { DB: makeDB() });
  check('off-site page_url 400', r.status === 400 && /Page URL/i.test(r.body.error));
}

// 7. Rate limit: 6th in an hour fails silently, stores nothing extra
{
  const db = makeDB();
  let last;
  for (let i = 0; i < 6; i++) last = await call(valid, { DB: db });
  check('rate limit silent ok', last.status === 200 && last.body.ok === true && !last.body.reference);
  check('rate limit stored exactly 5', db.rows.length === 5, `rows=${db.rows.length}`);
}

// 8. No DB -> 503, never pretend success
{
  const r = await call(valid, {});
  check('no DB 503', r.status === 503 && /temporarily unavailable/i.test(r.body.error));
}

console.log(failures ? `\n${failures} failure(s)` : '\nAll claim tests passed');
process.exit(failures ? 1 : 0);
