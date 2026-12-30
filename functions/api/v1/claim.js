// POST /api/v1/claim — tracked claim / submission form (replaces mailto-only claiming).
// Body: { type: "claim"|"submit", tool_name, page_url?, website_url, role,
//         email, notes?, source?, utm_source?, utm_medium?, utm_campaign?,
//         website? }  (website = honeypot, must be empty)
// Stores in D1 listing_claims, notifies hello@ai-framework.io and confirms to
// the claimant via Resend when configured. Never pretends success without
// storage; never enumerates rate limits.
export async function onRequestPost({ request, env }) {
  const { json, requireDB, validEmail } = await import('../_lib.js');

  let body = null;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: 'Invalid request.' }, 400);
  }
  if (!body || typeof body !== 'object') {
    return json({ error: 'Invalid request.' }, 400);
  }

  // Honeypot: bots fill it, humans don't. Pretend success either way.
  if (body.website) return json({ ok: true });

  const type = body.type === 'submit' ? 'submit' : 'claim';
  const toolName = String(body.tool_name || '').trim();
  const pageUrl = String(body.page_url || '').trim();
  const websiteUrl = String(body.website_url || '').trim();
  const role = String(body.role || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const notes = String(body.notes || '').trim();
  const source = String(body.source || '').trim();
  const utmSource = String(body.utm_source || '').trim();
  const utmMedium = String(body.utm_medium || '').trim();
  const utmCampaign = String(body.utm_campaign || '').trim();

  if (!toolName || toolName.length > 120) {
    return json({ error: 'Please enter your tool name (up to 120 characters).' }, 400);
  }
  if (!validEmail(email)) {
    return json({ error: 'Please enter a valid email address.' }, 400);
  }
  if (!role || role.length > 80) {
    return json({ error: 'Please tell us your role (up to 80 characters).' }, 400);
  }
  let site = null;
  try { site = new URL(websiteUrl); } catch (e) { /* handled below */ }
  if (!site || (site.protocol !== 'http:' && site.protocol !== 'https:')) {
    return json({ error: 'Please enter your tool website as a full http(s) URL.' }, 400);
  }
  if (pageUrl) {
    let page = null;
    try { page = new URL(pageUrl); } catch (e) { /* handled below */ }
    const host = page ? page.hostname.toLowerCase() : '';
    if (!page || (host !== 'ai-framework.io' && host !== 'www.ai-framework.io') ||
        !/^\/tool\/[^/]+\/?$/.test(page.pathname)) {
      return json({ error: 'Page URL must be your ai-framework.io/tool/ page, or left blank.' }, 400);
    }
  }
  if (notes.length > 1000) {
    return json({ error: 'Notes are limited to 1,000 characters.' }, 400);
  }
  if (source.length > 60 || utmSource.length > 60 ||
      utmMedium.length > 60 || utmCampaign.length > 60) {
    return json({ error: 'Invalid tracking parameters.' }, 400);
  }

  const db = requireDB(env);
  if (!db) return json({ error: 'Service temporarily unavailable.' }, 503);

  try {
    await db.prepare(
      `CREATE TABLE IF NOT EXISTS listing_claims (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        tool_name TEXT NOT NULL,
        page_url TEXT,
        website_url TEXT NOT NULL,
        role TEXT NOT NULL,
        email TEXT NOT NULL,
        notes TEXT,
        source TEXT,
        utm_source TEXT,
        utm_medium TEXT,
        utm_campaign TEXT,
        status TEXT DEFAULT 'new',
        created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`
    ).run();

    // Rate limit: max 5 claims per email per hour, fail silently (no enumeration).
    const recent = await db.prepare(
      "SELECT COUNT(*) AS n FROM listing_claims WHERE email = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 hour')"
    ).bind(email).first();
    if (recent && recent.n >= 5) {
      return json({ ok: true });
    }

    const id = crypto.randomUUID();
    const reference = id.slice(0, 8).toUpperCase();
    await db.prepare(
      `INSERT INTO listing_claims
        (id, type, tool_name, page_url, website_url, role, email, notes,
         source, utm_source, utm_medium, utm_campaign)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id, type, toolName, pageUrl || null, websiteUrl, role, email,
      notes || null, source || null, utmSource || null,
      utmMedium || null, utmCampaign || null
    ).run();

    if (env.RESEND_API_KEY) {
      const send = (to, subject, text) => fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'AI Framework <hello@ai-framework.io>',
          to, subject, text,
        }),
      });
      const detail = [
        `Reference: ${reference}`,
        `Type: ${type}`,
        `Tool: ${toolName}`,
        `Page: ${pageUrl || '(not listed / not provided)'}`,
        `Website: ${websiteUrl}`,
        `Role: ${role}`,
        `Email: ${email}`,
        `Source: ${source || '-'}  UTM: ${utmSource || '-'}/${utmMedium || '-'}/${utmCampaign || '-'}`,
        notes ? `Notes: ${notes}` : null,
      ].filter(Boolean).join('\n');
      try {
        await send(
          'hello@ai-framework.io',
          `[${reference}] ${type === 'submit' ? 'Tool submission' : 'Page claim'}: ${toolName}`,
          detail
        );
        await send(
          email,
          `We received your ${type === 'submit' ? 'submission' : 'claim'} — reference ${reference}`,
          `Thanks — we received your ${type === 'submit' ? 'tool submission' : 'page claim'} for ${toolName}.\n\n` +
          `Reference: ${reference}\n\n` +
          `A person reviews every claim. Replying from your company domain speeds up owner confirmation. ` +
          `Claiming is free and stays free; Verified ($99/90 days) is five dated checks, and paying never buys the badge.\n\n` +
          `— AI Framework`
        );
      } catch (e) {
        // Claim is stored; email failure must not lose it or fail the request.
        console.error('claim notification email failed', reference, String(e && e.message || e));
      }
    }

    return json({ ok: true, reference });
  } catch (e) {
    console.error('claim storage failed', String(e && e.message || e));
    return json({ error: 'Could not save. Please try again, or email hello@ai-framework.io.' }, 500);
  }
}
