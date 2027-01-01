// Builds /top-agents/ — Top 300 AI Agents shortlist from directory data.
// Selection is editorial and deterministic; paid placement never affects
// inclusion or order. Featured/Sponsored entries are labeled from
// data/placements.json. Re-run after directory updates: node scripts/build-top-agents.mjs
// Selection is pinned to data/top-agents.json so pricing/display updates never
// silently reselect tools; set TOP_AGENTS_RESELECT=1 for a deliberate reselection.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const dir = JSON.parse(readFileSync('data/directory-index.json', 'utf8'));
const mainCount = dir.entries.filter(t => t.category !== 'Adult / 18+').length;
const placements = JSON.parse(readFileSync('data/placements.json', 'utf8')).placements || [];
const today = new Date().toISOString().slice(0, 10);
// Pricing verification overlay (display only; never affects selection/order).
const pricingOverlay = {};
for (const b of [1, 2]) {
  const p = `data/top-agents-pricing-batch${b}.json`;
  if (existsSync(p)) Object.assign(pricingOverlay, JSON.parse(readFileSync(p, 'utf8')).entries || {});
}
const badge = {};
for (const p of placements) {
  if ((p.kind === 'featured' || p.kind === 'sponsored') && p.starts_at <= today && today <= p.expires_at)
    badge[p.slug] = p.kind === 'featured' ? '★ Featured' : 'Sponsored';
}

const GROUPS = [
  ['General-purpose & multi-agent', 'Agents that plan and carry out multi-step tasks, and frameworks for building them.',
    /multi-agent|autonomous|general.purpose|agent framework|orchestrat|computer use|browser agent|task agent|ai employee|digital worker/],
  ['Coding & developer agents', 'Agents that write, review, debug, or ship code.',
    /coding|code generation|developer|github|software engineer|programming|pull request|devops|code review/],
  ['Sales & outreach agents', 'Prospecting, lead research, cold outreach, and pipeline follow-up.',
    /sales|outreach|prospect|lead generation|cold email|sdr|pipeline|linkedin outreach|appointment/],
  ['Marketing & content agents', 'Campaigns, SEO, social, ads, and content production.',
    /marketing|seo|social media|advertis|ads\b|campaign|content creation|copywriting|brand/],
  ['Customer support agents', 'Support chat, helpdesk, ticketing, and customer answers.',
    /customer support|helpdesk|support agent|ticket|live chat|customer service|support chatbot/],
  ['Research, data & web agents', 'Web research, scraping, extraction, monitoring, and analysis.',
    /research|scrap|extract|data collection|monitor|analytics|web data|crawler|enrichment/],
  ['Voice & phone agents', 'AI receptionists, call handling, and voice workflows.',
    /voice agent|phone|receptionist|call center|inbound call|outbound call|voice ai|telephony/],
  ['Personal & productivity agents', 'Email, calendar, meetings, notes, and personal assistance.',
    /personal assistant|productivity|inbox|email assistant|calendar|meeting|notes|scheduling|executive assistant/],
  ['Operations & workflow automation', 'Connecting apps and automating business processes end to end.',
    /workflow|automation platform|integration|no-code|zapier|process automation|operations|back.office/],
  ['Business, finance & website agents', 'Finance, admin, HR, legal, real estate, and website management.',
    /finance|invoice|accounting|billing|hr\b|recruit|legal|real estate|website manager|small business|admin/],
];

const agentKw = /\bagent(s|ic)?\b|automation|workflow|autonomous/i;
const pool = dir.entries.filter(t =>
  t.kind === 'tool' &&
  (t.category === 'Automation & Agents' || agentKw.test(`${t.name} ${t.description} ${(t.tags || []).join(' ')}`)) &&
  t.description && t.description.length >= 35 &&
  !/benchmark|documentation|tutorials hub/i.test(t.name) &&
  !t.slug.startsWith('ai-framework'));

function score(t, re) {
  const text = `${t.name} ${t.description} ${(t.tags || []).join(' ')}`.toLowerCase();
  let s = 0;
  if (re.test(text)) s += 10;
  if (t.category === 'Automation & Agents') s += 4;
  if (t.pricing && t.pricing !== 'unknown') s += 3; // pricing known beats unknown
  s += Math.min((t.tags || []).length, 5);
  s += Math.min(t.description.length, 160) / 40;
  return s;
}

// Assign each tool to its best-matching specific group (general is fallback).
const buckets = GROUPS.map(() => []);
for (const t of pool) {
  const text = `${t.name} ${t.description} ${(t.tags || []).join(' ')}`.toLowerCase();
  let best = 0, bestScore = -1;
  GROUPS.forEach(([, , re], i) => {
    if (i === 0) return;
    const s = re.test(text) ? score(t, re) : -1;
    if (s > bestScore) { bestScore = s; best = i; }
  });
  if (bestScore < 0) best = 0;
  buckets[best].push(t);
}

// 30 per group; spillover fills short groups from the strongest leftovers.
const PER = 30;
const chosen = new Set();
const groups = GROUPS.map(([name, blurb, re], i) => {
  const ranked = buckets[i].sort((a, b) => score(b, re) - score(a, re) || a.name.localeCompare(b.name));
  const take = ranked.slice(0, PER);
  take.forEach(t => chosen.add(t.slug));
  return { name, blurb, re, tools: take, leftovers: ranked.slice(PER) };
});
let leftovers = groups.flatMap(g => g.leftovers).sort((a, b) => score(b, /agent/) - score(a, /agent/));
for (const g of groups) {
  while (g.tools.length < PER && leftovers.length) {
    const t = leftovers.shift();
    if (chosen.has(t.slug)) continue;
    chosen.add(t.slug); g.tools.push(t);
  }
}
const total = groups.reduce((n, g) => n + g.tools.length, 0);
if (total !== 300) { console.error(`Expected 300, got ${total}`); process.exit(1); }
// Alphabetical inside groups: shortlist, not a quality ranking.
groups.forEach(g => g.tools.sort((a, b) => a.name.localeCompare(b.name)));

// Pin the published selection. Directory growth alone must not swap tools in
// or out during a pricing/display regeneration (that would orphan pricing
// verification). TOP_AGENTS_RESELECT=1 deliberately reruns selection above.
let compiledDate = today;
if (process.env.TOP_AGENTS_RESELECT !== '1' && existsSync('data/top-agents.json')) {
  const pinned = JSON.parse(readFileSync('data/top-agents.json', 'utf8'));
  const bySlug = new Map(dir.entries.map(t => [t.slug, t]));
  if (!Array.isArray(pinned.groups) || pinned.groups.length !== groups.length)
    throw new Error('Pinned Top 300 selection: expected 10 groups');
  const pinnedSlugs = pinned.groups.flatMap(g => g.tools || []);
  if (pinnedSlugs.length !== 300 || new Set(pinnedSlugs).size !== 300)
    throw new Error('Pinned Top 300 selection: expected 300 unique tools');
  pinned.groups.forEach((g, i) => {
    if (g.name !== groups[i].name || !Array.isArray(g.tools) || g.tools.length !== PER)
      throw new Error(`Pinned Top 300 selection: group ${i + 1} mismatch`);
    groups[i].tools = g.tools.map(slug => {
      const tool = bySlug.get(slug);
      if (!tool) throw new Error(`Pinned Top 300 selection: ${slug} missing from directory`);
      return tool;
    });
  });
  chosen.clear();
  pinnedSlugs.forEach(slug => chosen.add(slug));
  if (pinned.compiled) compiledDate = pinned.compiled;
}
const pricingChecked = [...chosen].map(slug => pricingOverlay[slug]).filter(Boolean);
const pricingVerified = pricingChecked.filter(e => e.status === 'verified').length;
const pricingUnverifiable = pricingChecked.length - pricingVerified;
const pricingDate = pricingChecked.map(e => e.last_verified).filter(Boolean).sort().at(-1);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const priceLabel = p => ({ free: 'Free', freemium: 'Freemium', paid: 'Paid', unknown: 'Pricing not listed' }[p] || 'Pricing not listed');
const featuredCount = [...chosen].filter(s => badge[s]).length;

const sections = groups.map((g, i) => `
<section id="g${i + 1}"><h2>${i + 1}. ${esc(g.name)} <span class="count">(${g.tools.length})</span></h2>
<p class="blurb">${esc(g.blurb)}</p>
<div class="grid">
${g.tools.map(t => `<article class="card"><h3><a href="/tool/${esc(t.slug)}/">${esc(t.name)}</a>${badge[t.slug] ? ` <span class="badge">${badge[t.slug]}</span>` : ''}</h3><p>${esc(t.description)}</p><p class="meta">${priceLabel(pricingOverlay[t.slug]?.pricing || t.pricing)}${pricingOverlay[t.slug]?.status === 'verified' ? ` · pricing verified ${pricingOverlay[t.slug].last_verified}` : pricingOverlay[t.slug] ? ' · pricing unverifiable ' + pricingOverlay[t.slug].last_verified : ''} · ${esc(t.category)}</p></article>`).join('\n')}
</div></section>`).join('\n');

const toc = groups.map((g, i) => `<li><a href="#g${i + 1}">${esc(g.name)}</a> (${g.tools.length})</li>`).join('');

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Top 300 AI Agents — all roles, all tasks | AI Framework</title>
<meta name="description" content="300 AI agents and automation tools across 10 roles — coding, sales, marketing, support, research, voice, productivity, operations. Every tool has a page. Check it before you pay.">
<link rel="canonical" href="https://ai-framework.io/top-agents/">
<style>
*{box-sizing:border-box}body{margin:0;background:#0A0A0A;color:#F4F1EA;font-family:system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.55}
.wrap{max-width:1080px;margin:0 auto;padding:28px 18px 60px}
a{color:#C9A25E}.eyebrow{color:#C9A25E;font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase}
h1{font-size:clamp(34px,8vw,56px);line-height:1.02;margin:10px 0}
.sub{color:#A8A294;font-size:17px;max-width:720px}
.box{border:1px solid rgba(244,241,234,.28);border-top:2px solid #C9A25E;padding:20px;margin:26px 0;background:#141311}
.toc{columns:2;max-width:760px}.toc li{margin:5px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.card{border:1px solid rgba(244,241,234,.22);background:#141311;padding:14px 16px}
.card h3{margin:0 0 6px;font-size:17px}.card p{margin:0 0 8px;color:#D8D3C8;font-size:14px}
.meta{color:#A8A294!important;font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.badge{color:#0A0A0A;background:#C9A25E;font-size:11px;font-weight:800;padding:2px 7px;border-radius:2px;vertical-align:middle}
.count{color:#A8A294;font-size:16px}.blurb{color:#A8A294;margin-top:-6px}
.cta{display:inline-block;background:#C9A25E;color:#0A0A0A;font-weight:800;padding:12px 20px;text-decoration:none;text-transform:uppercase;letter-spacing:.06em;margin:6px 8px 6px 0}
.muted{color:#A8A294;font-size:14px}
</style></head><body><main class="wrap">
<p class="eyebrow"><a href="/" style="text-decoration:none">AI Framework</a> · Top 300 AI Agents</p>
<h1>Top 300 AI agents. All roles. All tasks.</h1>
<p class="sub">We indexed ${mainCount.toLocaleString('en-US')} AI tools in the main directory (Adult / 18+ lives separately) so you don't have to. This is the agent shortlist: 300 tools across 10 roles, every one linked to its own page. Find it. Check it before you pay. Claim it free.</p>

<div class="box"><h2>How this list was picked — read this first</h2>
<ul>
<li><strong>Source:</strong> the AI Framework main directory (${mainCount.toLocaleString('en-US')} tools). Pool: every tool in Automation &amp; Agents, plus agent/automation tools in other categories.</li>
<li><strong>Selection:</strong> grouped by role/task, 30 per group. Within a group we preferred tools whose listing is complete — clear description, tags, and known pricing over “pricing not listed.”</li>
<li><strong>Not a ranking:</strong> entries are alphabetical inside each group. “Top 300” means shortlisted, not scored 1–300, and inclusion is not an endorsement.</li>
<li><strong>Paid placement does not buy a spot.</strong> ${featuredCount ? `${featuredCount} entr${featuredCount === 1 ? 'y carries' : 'ies carry'} a ★ Featured badge — that placement is labeled on the card and did not affect selection or order.` : 'No entry on this list currently carries a paid Featured or Sponsored badge.'}</li>
<li><strong>Checked honesty:</strong> selection was compiled ${compiledDate}. Pricing labels were checked against each tool's own site on ${pricingDate}: ${pricingVerified} verified, ${pricingUnverifiable} unverifiable and shown as “pricing not listed.” We have <em>not</em> run our five Verified checks (owner, price, link, description, support) on all 300. Run the free <a href="/checklist/">Check-Before-You-Pay checklist</a> before subscribing to any of them.</li>
</ul></div>

<h2>Jump to a role</h2>
<ol class="toc">${toc}</ol>
${sections}

<div class="box"><h2>Built one of these tools?</h2>
<p>Your page already exists. Claim it free, keep it accurate, and get Verified — five dated checks buyers and AI assistants can read. Paying never buys the badge; the checks must pass.</p>
<a class="cta" href="/advertise/?utm_source=top-agents&utm_medium=organic&utm_campaign=top300#claim">Claim your page free</a>
<a class="cta" href="/guide/?utm_source=top-agents">Get Your AI Tool Found — $49 guide</a>
<p class="muted">Buying instead? Start with the free <a href="/checklist/">5-check checklist</a> before any agent gets your card.</p></div>
<p class="muted">Selection compiled ${compiledDate} from AI Framework directory data; pricing checked ${pricingDate}. Spot an error or a missing agent? <a href="mailto:hello@ai-framework.io">hello@ai-framework.io</a></p>
</main></body></html>`;

mkdirSync('top-agents', { recursive: true });
writeFileSync('top-agents/index.html', html);
writeFileSync('data/top-agents.json', JSON.stringify({
  compiled: compiledDate, pricingChecked: pricingDate, pricingVerified, pricingUnverifiable, total, featuredLabeled: featuredCount,
  criteria: 'Automation & Agents category plus agent/automation keyword pool; 30 per role group; completeness preferred (description, tags, known pricing); alphabetical within group; paid placement excluded from selection/order and labeled.',
  groups: groups.map(g => ({ name: g.name, tools: g.tools.map(t => t.slug) })),
}, null, 1));
console.log(`top-agents: ${total} tools, ${featuredCount} labeled placements, pool ${pool.length}`);
groups.forEach(g => console.log(g.name, g.tools.length));
