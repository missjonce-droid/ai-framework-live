// POST /api/reclaim/submit — record a signed authorization. Sends nothing.
// Off unless DATARECLAIM_ENABLED=true + DB + encryption key are configured.
import { json, gate, originOk, readJsonBody, validateSubmission, encryptPII,
  keyedHash, sha256Hex, audit, rateLimit, isoPlusDays, RETENTION_DAYS,
  SUBMIT_LIMIT_PER_IP_HOUR, SUBMIT_LIMIT_PER_EMAIL_DAY } from './_lib.js';

export async function onRequestPost({ request, env }) {
  const blocked = gate(env);
  if (blocked) return blocked;
  if (!originOk(request)) return json({ error: 'Bad origin.' }, 403);

  const { body, error } = await readJsonBody(request);
  if (error) return json({ error }, 400);
  const { value, errors } = validateSubmission(body);
  if (errors) return json({ error: 'Please fix the highlighted items.', details: errors }, 422);

  const db = env.DB;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipBucket = await keyedHash(env, 'ip', ip);
  if (!(await rateLimit(db, ipBucket, SUBMIT_LIMIT_PER_IP_HOUR, 3600)))
    return json({ error: 'Too many submissions. Try again in an hour.' }, 429);
  const emailHash = await keyedHash(env, 'email', value.email);
  if (!(await rateLimit(db, 'email:' + emailHash, SUBMIT_LIMIT_PER_EMAIL_DAY, 86400)))
    return json({ error: 'Too many submissions for this email today.' }, 429);

  // Idempotency: a retried submit with the same key returns the first record.
  const idem = request.headers.get('Idempotency-Key');
  if (idem) {
    if (!/^[A-Za-z0-9-]{8,80}$/.test(idem)) return json({ error: 'Bad Idempotency-Key.' }, 400);
    const prior = await db.prepare('SELECT id, status FROM reclaim_authorizations WHERE idempotency_hash = ?')
      .bind(await sha256Hex(emailHash + ':' + idem)).first();
    if (prior) return json({ ok: true, id: prior.id, status: prior.status, duplicate: true });
  }

  const id = crypto.randomUUID();
  const receiptToken = [...crypto.getRandomValues(new Uint8Array(24))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
  const now = new Date().toISOString();
  const piiCiphertext = await encryptPII(env, id, value);

  await db.prepare(
    `INSERT INTO reclaim_authorizations
     (id, email_hash, pii_ciphertext, status, company_count, request_types_json,
      auth_text_version, receipt_token_hash, idempotency_hash, created_at, retain_until)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(id, emailHash, piiCiphertext, 'received', value.companies.length,
      JSON.stringify(value.requestTypes), value.authTextVersion,
      await sha256Hex(receiptToken),
      idem ? await sha256Hex(emailHash + ':' + idem) : null,
      now, isoPlusDays(RETENTION_DAYS)).run();
  await audit(db, 'user', 'authorization.submitted', id,
    { companyCount: value.companies.length, requestTypes: value.requestTypes });

  // receiptToken is shown once; only its hash is stored. It lets the user
  // revoke/erase later without an account. No email is sent by this endpoint.
  return json({ ok: true, id, status: 'received', receiptToken,
    note: 'Authorization recorded. Nothing has been sent to any company yet.' }, 201);
}
