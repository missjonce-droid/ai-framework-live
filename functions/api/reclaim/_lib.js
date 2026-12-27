// DataReclaim secure submission backend — shared helpers (preview MVP).
// Files starting with "_" are ignored by Pages routing; this is never a route.
//
// SAFETY GATES (all must pass before anything is stored):
//   1. env.DATARECLAIM_ENABLED === "true"        (default: OFF everywhere)
//   2. env.DB bound (D1)                          (preview binding only in preview)
//   3. env.DATARECLAIM_ENCRYPTION_KEY = base64 of exactly 32 random bytes
//   4. env.DATARECLAIM_ADMIN_TOKEN, >= 32 chars   (admin endpoints only)
// Secrets live only in Cloudflare env vars. Never commit them, never log them.
// This module sends NO email. Submission only records an authorization as
// status "received"; sending is a later, separately reviewed step.

export const AUTH_TEXT_VERSION = 'datareclaim-auth-v1-2026-12-27';
export const MAX_BODY_BYTES = 32768;
export const RETENTION_DAYS = 365;          // hard cap from submission
export const POST_COMPLETION_DAYS = 90;     // erase PII this long after done/revoked
export const SUBMIT_LIMIT_PER_IP_HOUR = 5;
export const SUBMIT_LIMIT_PER_EMAIL_DAY = 3;

const enc = new TextEncoder();
const dec = new TextDecoder();

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign(
      { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' },
      headers),
  });
}

// Returns null when the backend may run, else a Response explaining the gate.
// Deliberately vague to callers: no config details leak.
export function gate(env, { admin = false } = {}) {
  if (!env || env.DATARECLAIM_ENABLED !== 'true') return json({ error: 'DataReclaim sending is not open yet.' }, 503);
  if (!env.DB) return json({ error: 'DataReclaim sending is not open yet.' }, 503);
  if (!validKeyMaterial(env.DATARECLAIM_ENCRYPTION_KEY)) return json({ error: 'DataReclaim sending is not open yet.' }, 503);
  if (admin && !(typeof env.DATARECLAIM_ADMIN_TOKEN === 'string' && env.DATARECLAIM_ADMIN_TOKEN.length >= 32))
    return json({ error: 'Not authorized.' }, 401);
  return null;
}

export function b64ToBytes(s) {
  if (typeof s !== 'string') return null;
  try {
    const bin = atob(s.trim());
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch { return null; }
}
export function bytesToB64(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
export function validKeyMaterial(s) {
  const b = b64ToBytes(s);
  return !!b && b.length === 32;
}

// Key separation: derive an AES-GCM key and an HMAC key from the master key
// with distinct HKDF info labels, so hashes never reuse the encryption key.
async function deriveKeys(env) {
  const master = await crypto.subtle.importKey('raw', b64ToBytes(env.DATARECLAIM_ENCRYPTION_KEY), 'HKDF', false, ['deriveKey']);
  const aes = await crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: enc.encode('datareclaim-v1'), info: enc.encode('aes-gcm-256') },
    master, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const hmac = await crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: enc.encode('datareclaim-v1'), info: enc.encode('hmac-sha256') },
    master, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return { aes, hmac };
}

// Field-level encryption at rest: the whole PII object is one AES-256-GCM
// ciphertext, random 96-bit IV per record, record id as additional data so a
// ciphertext cannot be swapped between rows. Stored as base64(iv || ct).
export async function encryptPII(env, recordId, piiObject) {
  const { aes } = await deriveKeys(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: enc.encode(recordId) }, aes, enc.encode(JSON.stringify(piiObject))));
  const blob = new Uint8Array(iv.length + ct.length);
  blob.set(iv); blob.set(ct, iv.length);
  return bytesToB64(blob);
}
export async function decryptPII(env, recordId, blobB64) {
  const { aes } = await deriveKeys(env);
  const blob = b64ToBytes(blobB64);
  if (!blob || blob.length < 13) throw new Error('bad ciphertext');
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: blob.slice(0, 12), additionalData: enc.encode(recordId) }, aes, blob.slice(12));
  return JSON.parse(dec.decode(pt));
}

// Keyed hash for lookup / rate-limit buckets. Raw email and raw IP are never stored.
export async function keyedHash(env, label, value) {
  const { hmac } = await deriveKeys(env);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', hmac, enc.encode(label + ':' + value)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function sha256Hex(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Constant-time compare: hash both sides first so length leaks nothing,
// then XOR-accumulate over every byte.
export async function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const [ha, hb] = await Promise.all([sha256Hex(a), sha256Hex(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0;
}
export async function requireAdmin(request, env) {
  const h = request.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  return token.length > 0 && (await constantTimeEqual(token, env.DATARECLAIM_ADMIN_TOKEN || ''));
}

// Same-origin check for browser posts (CSRF-lite alongside JSON content type).
export function originOk(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true; // non-browser client; other gates still apply
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export async function readJsonBody(request) {
  const ct = (request.headers.get('Content-Type') || '').split(';')[0].trim();
  if (ct !== 'application/json') return { error: 'Expected application/json.' };
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_BODY_BYTES) return { error: 'Request too large.' };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { error: 'Request too large.' };
  try { return { body: JSON.parse(text) }; } catch { return { error: 'Invalid JSON.' }; }
}

// ---- Validation / minimization -------------------------------------------
// Allowlist only. Anything not listed is rejected, so SSNs, DOBs, ID numbers,
// passwords etc. have no field to land in. Never add a field without a
// documented need to fulfill a deletion request.
const TOP_FIELDS = ['fullName', 'email', 'zip', 'companies', 'requestTypes',
  'authorizations', 'typedSignature', 'authTextVersion', 'honeypot'];
const COMPANY_FIELDS = ['name', 'contactEmail', 'website'];
const REQUEST_TYPES = ['delete', 'know', 'opt-out-sale-share', 'correct', 'limit-sensitive'];
const AUTH_KEYS = ['authorizedAgent', 'useOnly', 'mayVerify', 'revocable', 'limitsUnderstood'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Obvious sensitive-data tripwires inside free text.
const SENSITIVE_RE = /\b\d{3}-\d{2}-\d{4}\b|\bssn\b|social security|date of birth|\bdob\b|passport|driver'?s licen[cs]e/i;

function cleanStr(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length > 0 && s.length <= max ? s : null;
}

export function validateSubmission(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { errors: ['Body must be an object.'] };
  for (const k of Object.keys(body)) if (!TOP_FIELDS.includes(k)) errors.push(`Unexpected field: ${k}`);
  if (body.honeypot) errors.push('Rejected.'); // bot trap; UI keeps it empty/hidden

  const fullName = cleanStr(body.fullName, 120);
  if (!fullName || fullName.split(' ').length < 2) errors.push('fullName: first and last name required.');
  const email = cleanStr(body.email, 160);
  if (!email || !EMAIL_RE.test(email)) errors.push('email: valid email required.');
  const zip = cleanStr(body.zip, 10);
  if (!zip || !/^9[0-6]\d{3}(-\d{4})?$/.test(zip)) errors.push('zip: California ZIP required (service is CA-only for now).');

  const companies = [];
  if (!Array.isArray(body.companies) || body.companies.length < 1 || body.companies.length > 25) {
    errors.push('companies: list 1 to 25 companies.');
  } else {
    for (const c of body.companies) {
      if (!c || typeof c !== 'object') { errors.push('companies: each entry must be an object.'); continue; }
      for (const k of Object.keys(c)) if (!COMPANY_FIELDS.includes(k)) errors.push(`companies: unexpected field ${k}`);
      const name = cleanStr(c.name, 160);
      if (!name) { errors.push('companies: each company needs a name.'); continue; }
      const contactEmail = c.contactEmail == null || c.contactEmail === '' ? null : cleanStr(c.contactEmail, 160);
      if (contactEmail !== null && !EMAIL_RE.test(contactEmail)) errors.push(`companies: bad contactEmail for ${name}.`);
      const website = c.website == null || c.website === '' ? null : cleanStr(c.website, 200);
      if (website !== null && !/^https:\/\/[^\s]+\.[^\s]+$/.test(website)) errors.push(`companies: website must be an https URL for ${name}.`);
      companies.push({ name, contactEmail, website });
    }
  }

  const requestTypes = Array.isArray(body.requestTypes) ? [...new Set(body.requestTypes)] : [];
  if (!requestTypes.length || requestTypes.some((t) => !REQUEST_TYPES.includes(t)))
    errors.push(`requestTypes: choose from ${REQUEST_TYPES.join(', ')}.`);

  const auth = body.authorizations || {};
  for (const k of AUTH_KEYS) if (auth[k] !== true) errors.push(`authorizations.${k}: must be accepted.`);
  if (body.authTextVersion !== AUTH_TEXT_VERSION) errors.push('authTextVersion: stale authorization text; reload and re-sign.');

  const typedSignature = cleanStr(body.typedSignature, 120);
  if (!typedSignature || (fullName && typedSignature.toLowerCase() !== fullName.toLowerCase()))
    errors.push('typedSignature: type your full name exactly as entered to sign.');

  const allText = JSON.stringify(body);
  if (SENSITIVE_RE.test(allText)) errors.push('Do not include SSN, date of birth, passport, or license numbers. DataReclaim never needs them.');

  if (errors.length) return { errors };
  return { value: {
    fullName, email: email.toLowerCase(), zip: zip.slice(0, 5), companies, requestTypes,
    typedSignature, authTextVersion: AUTH_TEXT_VERSION,
  } };
}

// ---- Audit + rate limit ----------------------------------------------------
// Audit rows carry NO personal data: actor kind, action, target id, small
// non-PII meta (counts/status). Append-only by code convention; no endpoint
// updates or deletes audit rows.
export async function audit(db, actor, action, targetId, meta = {}) {
  await db.prepare('INSERT INTO reclaim_audit (id, actor, action, target_id, meta_json) VALUES (?,?,?,?,?)')
    .bind(crypto.randomUUID(), actor, action, targetId || null, JSON.stringify(meta)).run();
}

// Fixed-window counter in D1 keyed by a keyed hash (never raw IP/email).
export async function rateLimit(db, bucketHash, limit, windowSeconds) {
  const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds;
  const row = await db.prepare(
    'SELECT count FROM reclaim_rate_limits WHERE bucket_hash = ? AND window_start = ?')
    .bind(bucketHash, windowStart).first();
  if (row && row.count >= limit) return false;
  await db.prepare(
    `INSERT INTO reclaim_rate_limits (bucket_hash, window_start, count) VALUES (?,?,1)
     ON CONFLICT(bucket_hash, window_start) DO UPDATE SET count = count + 1`)
    .bind(bucketHash, windowStart).run();
  return true;
}

export function isoPlusDays(days, from = new Date()) {
  return new Date(from.getTime() + days * 86400000).toISOString();
}
