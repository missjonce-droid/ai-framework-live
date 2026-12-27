# DataReclaim secure submission backend — MVP design + preview build

Date: 2026-12-27. Status: **preview branch only, OFF by default, nothing merged,
no production D1 tables created, no email sent, no charging, no real personal
data collected.** Sending to companies is a later, separately reviewed step;
this MVP only records a signed authorization securely.

## Branch / preview
- New branch `datareclaim-secure-backend`, stacked on `datareclaim-paid-first`
  (so the paid-first orange page is included unchanged).
- Cloudflare Pages preview (project `ai-framework-live1`) builds from the
  branch automatically; branch name is 26 chars, under the 28-char truncation
  limit. Expected preview host pattern:
  `datareclaim-secure-backend.ai-framework-live1.pages.dev` — verify in the
  Cloudflare dashboard deployment aliases before sharing (not verified live
  from here; Cloudflare API token is known-broken since Dec 8–9).
- Even on the preview URL the API returns 503 until env is configured (below),
  so the preview cannot collect real data by accident.

## Endpoints (Pages Functions, `functions/api/reclaim/`)
| Route | Who | Does |
|---|---|---|
| `POST /api/reclaim/submit` | public (gated) | Validate + encrypt + store authorization as `received`; returns id + one-time receipt token. Sends nothing. |
| `GET /api/reclaim/requests` | admin Bearer | List metadata only; `?include=pii` decrypts explicitly (audit-logged). `?status=`, `?limit<=100`. |
| `GET /api/reclaim/export?id=` | admin Bearer | Decrypted single record JSON download for packet prep (audit-logged). |
| `POST /api/reclaim/delete` | user receipt token OR admin | Erase PII (ciphertext/hash nulled, tombstone kept). Admin `{purgeExpired:true}` erases all past `retain_until`. |

Status flow: `received → verified → queued → sent → awaiting_reply →
completed | revoked | expired`. This MVP creates only `received`.

## Safety gates (all required before anything is stored)
1. `DATARECLAIM_ENABLED=true` in env (absent/false = 503 everywhere).
2. D1 binding `DB` present (preview must use a **separate preview D1**, never prod).
3. `DATARECLAIM_ENCRYPTION_KEY` = base64 of exactly 32 random bytes.
4. Admin routes also need `DATARECLAIM_ADMIN_TOKEN` ≥ 32 chars.
Secrets live only in Cloudflare env vars — never in repo, chat, or logs.
Generate them in the dashboard / a password manager; nobody pastes them here.

## Data minimization
Allowlist-only fields; unknown fields rejected (no place for SSN/DOB/ID to
land), plus a tripwire rejecting SSN/DOB/passport/license text anywhere.
Collected: full name, email, CA ZIP (5-digit stored), 1–25 companies
(name, optional privacy contact email, optional https website), request types
(`delete/know/opt-out-sale-share/correct/limit-sensitive`), all five
authorization checkboxes, typed signature matching the name, and the exact
authorization text version signed (`datareclaim-auth-v1-2026-12-27`).
Body ≤ 32 KB, JSON only, same-origin check, honeypot field, idempotency key.

## Encryption at rest
- Whole PII object = one AES-256-GCM ciphertext, random 96-bit IV per record,
  record id as additional authenticated data (ciphertext can't move rows).
- Master key in env only; HKDF derives separate AES and HMAC subkeys.
- Lookup/rate-limit keys are HMAC-SHA256 hashes — raw email and raw IP are
  never stored. Receipt token stored only as SHA-256 hash.
- Key rotation plan (before launch): add `key_version` column, re-encrypt on
  read with new key, keep old key env-only until sweep completes. Losing the
  key = data unrecoverable by design; back it up in a password manager.

## Access control / abuse
- Admin: `Authorization: Bearer <token>`, constant-time compare (hash-then-XOR).
- Rate limits in D1 (hashed buckets): 5 submits/IP/hour, 3/email/day → 429.
- Responses `Cache-Control: no-store`, `nosniff`, `Referrer-Policy: no-referrer`.
- Still needed before public launch: Cloudflare Turnstile on the form,
  WAF/rate-limit rule as second layer, admin 2FA'd dashboard access review.

## Audit log
`reclaim_audit`: actor (`user/admin/admin-purge/system`), action, target id,
non-PII meta (counts/status), timestamp. No personal data in any column.
Submitted, listed, listed-with-PII, exported, erased, and purge are logged.
Append-only by code (no update/delete endpoint).

## Retention / deletion
- `retain_until` = submission + 365 days hard cap; admin purge erases past it.
- Policy to finalize with legal: erase PII 90 days after completed/revoked,
  whichever comes first. User can self-erase anytime with receipt token.
- Erasure nulls ciphertext + hashes; tombstone (id/status/dates) + audit remain.

## Schema
`migrations/0005_datareclaim.sql` — in repo branch only, **not applied to
production**. Tables: `reclaim_authorizations`, `reclaim_audit`,
`reclaim_rate_limits`. Validated locally in SQLite.

## Tests (fake data only)
`node --test` — 6/6 pass: disabled-by-default gate, validation rejections,
AES-GCM round-trip + tamper/wrong-id failure, full submit→list→export→erase
flow with no plaintext PII in stored row or audit, idempotency, IP rate
limit 429, retention purge. Migration SQL executed in in-memory SQLite.

## Not built yet / blockers before real sending
1. **Legal/security review** of authorized-agent authorization text, CA
   deletion-agent rules, DROP interaction, privacy policy + terms updates.
2. Preview D1 database + env secrets set by Nicole in Cloudflare dashboard
   (API token broken; dashboard only), then rehearsal with fake data.
3. Identity/permission verification step (`received → verified`) design —
   companies may demand direct consumer confirmation.
4. Actual sending via Resend (`send.ai-framework.io`): per-company packets,
   reply inbox handling, 45-day deadline tracking, follow-ups, proof storage.
   Deliberately no email code in this MVP.
5. Payment gating (Stripe) so only paid plans can submit; currently the
   enable flag is the only switch — do not enable publicly before this.
6. Turnstile + form wiring on `/reclaim/` (page still browser-only today),
   admin UI (API-only now), key-rotation + backup procedure, breach plan.
