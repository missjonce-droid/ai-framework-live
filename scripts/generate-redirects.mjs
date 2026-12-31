#!/usr/bin/env node
/**
 * Generate the site's redirect layer.
 *
 * History: outbound /go/<slug> links used to be static rules in _redirects,
 * but Cloudflare Pages caps static rules at 2,000 total and the catalog is
 * now 11k+ tools. Outbound redirects are served by functions/go/[slug].js
 * reading data/go-map.json. This script regenerates BOTH:
 *   - data/go-map.json  (slug -> destination, affiliate URL preferred)
 *   - _redirects        (hand-written rules + SPA dynamic rules only)
 *
 * Run from the repo root: node scripts/generate-redirects.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), "..");

function extractArray(source, assignmentName) {
  const marker = new RegExp(`const\\s+${assignmentName}\\s*=\\s*\\[`, "g");
  const match = marker.exec(source);
  if (!match) throw new Error(`Could not find array assignment for ${assignmentName}`);
  const start = source.indexOf("[", match.index);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let index = start; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") { quote = char; continue; }
    if (char === "[") depth += 1;
    if (char === "]") {
      depth -= 1;
      if (depth === 0) return { literal: source.slice(start, index + 1), end: index + 1 };
    }
  }
  throw new Error(`Could not find end of array for ${assignmentName}`);
}

function getBundleRecords() {
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, "asset-manifest.json"), "utf8"));
  const bundleRel = String(manifest.js || "static/js/main.js").replace(/^\//, "");
  const source = fs.readFileSync(path.join(rootDir, bundleRel), "utf8");
  const { literal } = extractArray(source, "El");
  return vm.runInNewContext(`(${literal})`, Object.create(null), { timeout: 5000 });
}

// A destination is only usable in a Location header if it is an absolute
// http(s) URL or a root-relative path on this site.
function normalizedDestination(candidate) {
  const cleaned = String(candidate ?? "").trim();
  if (!cleaned) return null;
  if (cleaned.startsWith("/")) return cleaned;
  try {
    const url = new URL(cleaned);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

// Affiliate config normalization: plain URL string = approved affiliate;
// object entry counts only with approved:true (approved:false never
// redirects). Approved affiliate URL is preferred for /go/<slug>.
function approvedAffiliateUrl(entry) {
  if (typeof entry === "string" && entry.trim()) return normalizedDestination(entry);
  if (entry && typeof entry === "object" && entry.approved === true)
    return normalizedDestination(entry.url ?? entry.href ?? "");
  return null;
}
function loadAffiliateLinks() {
  try {
    return JSON.parse(fs.readFileSync(path.join(rootDir, "data/affiliate-links.json"), "utf8")).links || {};
  } catch (err) { if (err.code !== "ENOENT") throw err; return {}; }
}

// Records whose go target must be overridden for safety/correctness,
// independent of the destination they carry in compiled app data.
const destinationOverrides = {
  "the-charley-project": "https://charleyproject.org/",
  "creator-riley-brown": "https://www.tiktok.com/@rileybrown.ai",
  "ai-framework-tutorials": "/tutorials/",
};

function buildGoMap(records, affiliateLinks = {}) {
  const map = {};
  for (const record of records) {
    if (!record || typeof record !== "object") continue;
    if (record.status !== "active") continue;
    if (!record.slug) continue;
    if (record.type_code !== "tool") continue;
    const dest = normalizedDestination(
      destinationOverrides[record.slug] ?? approvedAffiliateUrl(affiliateLinks[record.slug]) ?? record.affiliate_url ?? record.website_url
    );
    if (dest) map[record.slug] = dest;
  }
  return map;
}

const REDIRECTS = `# Cloudflare Pages redirects for AI Framework.
#
# GENERATED FILE - edit scripts/generate-redirects.mjs and re-run
#   node scripts/generate-redirects.mjs
#
# Pages Functions under functions/api handle /api/* directly.
# Static files are served by Pages; these rules provide URL aliases and
# rewrites for paths that do not have a corresponding file.

# Directory index pages use Cloudflare Pages automatic clean-URL routing.
# Do not proxy /tutorials (or any existing directory) to its index.html: the
# automatic index.html -> directory redirect can feed back into that proxy.

# Legacy editorial Featured category retired (Fix #2b): Featured is a paid
# placement now; send the old category URL to the directory featured strip.
/category/featured   /directory/            301
/category/featured/  /directory/            301

# Aliases for the two standalone tools, which ship under shorter filenames.
# /promptlab is served automatically from promptlab.html (no self-rewrite).

# P0 consolidation (Dec 15, 2026): retire stale directory + dead routes
/pricing             /#pricing                     301
/pricing/            /#pricing                     301
/browse              /directory/                   301
/browse/             /directory/                   301
/submit              /advertise/                   301
/contact             /advertise/                   301
/vault               /playbooks/#vault             301
/vault/              /playbooks/#vault             301
/prompt-alchemy      /promptlab                    301
/prompt-alchemy/     /promptlab                    301
/prompt-lab            /promptlab                            302
/prompt-lab/           /promptlab                            302
/prompt-lab.html       /promptlab                            302
/receipt               /receipt.html                         200
/the-receipt           /receipt.html                         200
/the-receipt/          /receipt.html                         200
/the-receipt.html      /receipt.html                         200
/news                  /news.html                            200
# Static client-side route aliases rewrite to app.html, the SPA shell,
# because index.html is a static homepage and carries neither #root nor the
# bundle, so the router cannot start there.
/alternatives          /app.html                             200
/tree                  /app.html                             200

# Outbound links for every resource in the directory, generated from the
# affiliate_url / website_url fields. 302 rather than 301 so a destination
# can be corrected without a cached permanent redirect getting in the way.

# Dynamic routes must follow static routes in Cloudflare Pages.
/alternatives/*        /app.html                             200
`;

function main() {
  const records = getBundleRecords();
  const affiliateLinks = loadAffiliateLinks();
  const map = buildGoMap(records, affiliateLinks);
  // Stepthrough import (CC BY 4.0): outbound links for imported tools not
  // in the app bundle; bundle destinations win on slug collision.
  try {
    const imported = [...(JSON.parse(fs.readFileSync(path.join(rootDir, "data/stepthrough-import.json"), "utf8")).entries || []), ...(JSON.parse(fs.readFileSync(path.join(rootDir, "data/submissions-import.json"), "utf8")).entries || []), ...(JSON.parse(fs.readFileSync(path.join(rootDir, "data/risque-import.json"), "utf8")).entries || []), ...(JSON.parse(fs.readFileSync(path.join(rootDir, "data/editorial-import.json"), "utf8")).entries || [])];
    for (const e of imported) {
      const dest = approvedAffiliateUrl(affiliateLinks[e.slug]) ?? normalizedDestination(e.website_url);
      if (e.slug && dest && !map[e.slug]) map[e.slug] = dest;
    }
  } catch (err) { if (err.code !== "ENOENT") throw err; }
  for (const slug of Object.keys(map)) {
    const aff = approvedAffiliateUrl(affiliateLinks[slug]);
    if (aff && !destinationOverrides[slug]) map[slug] = aff;
  }
  fs.writeFileSync(path.join(rootDir, "data/go-map.json"), JSON.stringify(map) + "\n");
  fs.writeFileSync(path.join(rootDir, "_redirects"), REDIRECTS);
  console.log(`go-map entries: ${Object.keys(map).length}`);
}

main();
