// Shared badge-truth predicate. data/placements.json is the single source
// of truth; renderers (homepage, directory, site-enhancements, SSR tool
// function) implement the same rules inline where they cannot import this.
// Rules: badge iff placement unexpired (starts_at <= today <= expires_at,
// UTC YYYY-MM-DD); missing expiry = no badge. Verified additionally
// requires claimed:true and all five checks dated.
export const VERIFIED_CHECKS = [
  'owner_confirmed', 'price_current', 'link_works',
  'description_accurate', 'support_contact',
];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isActivePlacement(p, today) {
  if (!p || !DATE_RE.test(p.starts_at || '') || !DATE_RE.test(p.expires_at || '')) return false;
  return p.starts_at <= today && today <= p.expires_at;
}

export function badgeFor(placements, slug, kind, today) {
  return (placements || []).some((p) => {
    if (!p || p.slug !== slug || p.kind !== kind) return false;
    if (!isActivePlacement(p, today)) return false;
    if (kind === 'verified') {
      if (p.claimed !== true || !p.checks) return false;
      return VERIFIED_CHECKS.every((c) => DATE_RE.test(p.checks[c] || ''));
    }
    return kind === 'featured' || kind === 'sponsored';
  });
}

export function isClaimed(placements, slug) {
  return (placements || []).some((p) => p && p.slug === slug && p.claimed === true);
}

// Sync placement flags into directory entries (exporter). Flags carry
// their expiry so renderers re-check dates at view time; an expired
// placement therefore drops its badge without a re-export. Verified
// flags are only written when checks+claim already pass, so a paid but
// unchecked Verified can never render. Throws on unknown slug.
export function applyPlacements(entries, placements) {
  const bySlug = new Map(entries.map((e) => [e.slug, e]));
  for (const p of placements || []) {
    const entry = bySlug.get(p.slug);
    if (!entry) throw new Error('Placement slug not in catalog: ' + p.slug);
    if (p.claimed === true) entry.claimed = true;
    if (!DATE_RE.test(p.expires_at || '')) continue;
    if (p.kind === 'featured') {
      entry.featured = true;
      entry.featured_from = p.starts_at;
      entry.featured_until = p.expires_at;
    } else if (p.kind === 'sponsored') {
      entry.sponsored = true;
      entry.sponsored_from = p.starts_at;
      entry.sponsored_until = p.expires_at;
    } else if (p.kind === 'verified' && p.claimed === true && p.checks &&
               VERIFIED_CHECKS.every((c) => DATE_RE.test(p.checks[c] || ''))) {
      entry.verified = true;
      entry.verified_from = p.starts_at;
      entry.verified_until = p.expires_at;
      entry.verified_checks = { ...p.checks };
    }
  }
  return entries;
}
