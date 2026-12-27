// GET /api/reclaim/export?id=<uuid> — admin export of one authorization
// (decrypted PII + signed text version), for preparing a request packet.
// Audit-logged, no-store. Bearer admin token required.
import { json, gate, requireAdmin, decryptPII, audit } from './_lib.js';

export async function onRequestGet({ request, env }) {
  const blocked = gate(env, { admin: true });
  if (blocked) return blocked;
  if (!(await requireAdmin(request, env))) return json({ error: 'Not authorized.' }, 401);

  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Bad id.' }, 400);
  const r = await env.DB.prepare(
    `SELECT id, status, company_count, request_types_json, auth_text_version,
            created_at, retain_until, completed_at, pii_ciphertext
     FROM reclaim_authorizations WHERE id = ?`).bind(id).first();
  if (!r) return json({ error: 'Not found.' }, 404);
  if (!r.pii_ciphertext) return json({ error: 'Personal data already erased for this record.' }, 410);

  const pii = await decryptPII(env, r.id, r.pii_ciphertext);
  await audit(env.DB, 'admin', 'authorization.exported', r.id, { status: r.status });
  return json({ ok: true, exportedAt: new Date().toISOString(),
    record: { id: r.id, status: r.status, createdAt: r.created_at,
      retainUntil: r.retain_until, authTextVersion: r.auth_text_version, pii } },
    200, { 'Content-Disposition': `attachment; filename="datareclaim-${r.id}.json"` });
}
