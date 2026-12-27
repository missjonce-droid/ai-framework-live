// GET /api/reclaim/requests — admin list. Metadata only by default;
// ?include=pii decrypts (explicit, audit-logged). Bearer admin token required.
import { json, gate, requireAdmin, decryptPII, audit } from './_lib.js';

const STATUSES = ['received', 'verified', 'queued', 'sent', 'awaiting_reply', 'completed', 'revoked', 'expired'];

export async function onRequestGet({ request, env }) {
  const blocked = gate(env, { admin: true });
  if (blocked) return blocked;
  if (!(await requireAdmin(request, env))) return json({ error: 'Not authorized.' }, 401);

  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  if (status && !STATUSES.includes(status)) return json({ error: 'Bad status.' }, 400);
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 50) || 50, 1), 100);
  const includePII = url.searchParams.get('include') === 'pii';

  const sql = `SELECT id, status, company_count, request_types_json, auth_text_version,
                      created_at, retain_until, completed_at, pii_ciphertext
               FROM reclaim_authorizations
               ${status ? 'WHERE status = ?' : ''}
               ORDER BY created_at DESC LIMIT ?`;
  const stmt = env.DB.prepare(sql);
  const { results } = await (status ? stmt.bind(status, limit) : stmt.bind(limit)).all();

  const rows = [];
  for (const r of results || []) {
    const row = { id: r.id, status: r.status, companyCount: r.company_count,
      requestTypes: JSON.parse(r.request_types_json || '[]'),
      authTextVersion: r.auth_text_version, createdAt: r.created_at,
      retainUntil: r.retain_until, completedAt: r.completed_at,
      piiErased: !r.pii_ciphertext };
    if (includePII && r.pii_ciphertext) row.pii = await decryptPII(env, r.id, r.pii_ciphertext);
    rows.push(row);
  }
  await audit(env.DB, 'admin', includePII ? 'requests.listed_with_pii' : 'requests.listed', null,
    { count: rows.length, status: status || 'any' });
  return json({ ok: true, count: rows.length, requests: rows });
}
