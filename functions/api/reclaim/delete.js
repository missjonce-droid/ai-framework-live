// POST /api/reclaim/delete — erase personal data.
//  User path:  { id, receiptToken }        -> revoke + erase own record
//  Admin path: Bearer token + { id }       -> erase one record
//              Bearer token + { purgeExpired: true } -> erase all past retain_until
// Erasure = pii_ciphertext/email_hash/receipt hash nulled, status kept as a
// tombstone so audit history still makes sense. Audit rows hold no PII.
import { json, gate, originOk, readJsonBody, requireAdmin, constantTimeEqual,
  sha256Hex, audit } from './_lib.js';

async function erase(db, id, actor) {
  await db.prepare(
    `UPDATE reclaim_authorizations
     SET pii_ciphertext = NULL, email_hash = NULL, receipt_token_hash = NULL,
         idempotency_hash = NULL, status = CASE WHEN status = 'completed' THEN status ELSE 'revoked' END,
         erased_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
     WHERE id = ?`).bind(id).run();
  await audit(db, actor, 'authorization.erased', id, {});
}

export async function onRequestPost({ request, env }) {
  const blocked = gate(env);
  if (blocked) return blocked;
  if (!originOk(request)) return json({ error: 'Bad origin.' }, 403);
  const { body, error } = await readJsonBody(request);
  if (error) return json({ error }, 400);
  const db = env.DB;
  const isAdmin = await requireAdmin(request, env);

  if (body && body.purgeExpired === true) {
    if (!isAdmin) return json({ error: 'Not authorized.' }, 401);
    const { results } = await db.prepare(
      `SELECT id FROM reclaim_authorizations
       WHERE pii_ciphertext IS NOT NULL AND retain_until < strftime('%Y-%m-%dT%H:%M:%fZ','now')
       LIMIT 200`).all();
    for (const r of results || []) await erase(db, r.id, 'admin-purge');
    await audit(db, 'admin', 'retention.purge', null, { erased: (results || []).length });
    return json({ ok: true, erased: (results || []).length });
  }

  const id = body && typeof body.id === 'string' ? body.id : '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Bad id.' }, 400);
  const r = await db.prepare(
    'SELECT id, receipt_token_hash, pii_ciphertext FROM reclaim_authorizations WHERE id = ?')
    .bind(id).first();
  if (!r) return json({ error: 'Not found.' }, 404);
  if (!r.pii_ciphertext) return json({ ok: true, alreadyErased: true });

  if (!isAdmin) {
    const token = typeof body.receiptToken === 'string' ? body.receiptToken : '';
    if (!token || !(await constantTimeEqual(await sha256Hex(token), r.receipt_token_hash || '')))
      return json({ error: 'Not authorized.' }, 401);
  }
  await erase(db, id, isAdmin ? 'admin' : 'user');
  return json({ ok: true, erased: true,
    note: 'Personal data erased. Requests already sent to companies cannot be undone.' });
}
