// Builds /adult/ — Adult / 18+ tools grouped by subcategory with
// filter chips + search. Discreet footer + directory category links only;
// not promoted in homepage hero/main nav by design.
// Re-run after risque import updates: node scripts/build-adult.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const imp = JSON.parse(readFileSync('data/risque-import.json', 'utf8'));
const tools = imp.entries;
const today = new Date().toISOString().slice(0, 10);

const GROUPS = [
  ['companion', 'Companion / Girlfriend', 'AI companions, girlfriends/boyfriends, and virtual partners.', ['Virtual Humans']],
  ['image-video', 'Image / Video', 'Adult image and video generators.', ['Image Generation']],
  ['chat-roleplay', 'Chat / Roleplay', 'Uncensored chat, characters, and roleplay.', ['AI Chatbots / LLMs']],
  ['writing-audio-other', 'Writing / Audio / Other', 'Erotic writing, audio, virtual influencers, games, and directories.', []],
];
const groupOf = t => {
  const cats = t.categories || [];
  for (const [id, , , match] of GROUPS) if (match.some(c => cats.includes(c))) return id;
  return 'writing-audio-other';
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const priceLabel = p => ({ free: 'Free', freemium: 'Freemium', paid: 'Paid' }[p] || 'Pricing not listed');

const grouped = GROUPS.map(([id, name, blurb]) => ({
  id, name, blurb,
  tools: tools.filter(t => groupOf(t) === id).sort((a, b) => a.name.localeCompare(b.name)),
}));
const total = grouped.reduce((n, g) => n + g.tools.length, 0);
if (total !== tools.length) { console.error(`Grouped ${total} of ${tools.length}`); process.exit(1); }

const chips = [`<button class="chip active" data-filter="all" aria-pressed="true">All (${total})</button>`,
  ...grouped.map(g => `<button class="chip" data-filter="${g.id}" aria-pressed="false">${esc(g.name)} (${g.tools.length})</button>`)].join('');

const sections = grouped.map(g => `
<section class="group" id="${g.id}" data-group="${g.id}"><h2>${esc(g.name)} <span class="count">(${g.tools.length})</span></h2>
<p class="blurb">${esc(g.blurb)}</p>
<div class="grid">
${g.tools.map(t => `<article class="card" data-group="${g.id}" data-pricing="${esc(t.pricing)}" data-search="${esc(`${t.name} ${t.description} ${(t.tags || []).join(' ')} ${g.name}`.toLowerCase())}"><h3><a href="/tool/${esc(t.slug)}/">${esc(t.name)}</a> <span class="badge">18+</span></h3><p>${esc(t.description)}</p><p class="meta">${priceLabel(t.pricing)} · ${esc(g.name)}</p></article>`).join('\n')}
</div></section>`).join('\n');

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Adult / 18+ AI Tools by Category | AI Framework</title>
<meta name="description" content="${total} adults-only AI tools across companion, image/video, chat/roleplay, writing/audio. 18+ only. Check pricing, age rules, and content limits before you pay.">
<meta name="rating" content="adult">
<link rel="canonical" href="https://ai-framework.io/adult/">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(900px 520px at 12% -6%,rgba(255,46,136,.30),transparent 62%),radial-gradient(820px 520px at 92% 4%,rgba(230,30,60,.26),transparent 60%),radial-gradient(760px 620px at 50% 108%,rgba(201,162,94,.20),transparent 62%),#0D0509;color:#F4F1EA;font-family:system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.55}
.wrap{max-width:1080px;margin:0 auto;padding:28px 18px 60px}
a{color:#FF8FBF}.eyebrow{color:#FF5FA2;font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase}
h1,h2{font-family:'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:-.01em}
h1{font-size:clamp(36px,7.5vw,58px);font-weight:800;line-height:1.02;margin:10px 0}
h1 em{font-style:normal;background:linear-gradient(92deg,#FF2E88,#FF3B30 52%,#F5C15C);-webkit-background-clip:text;background-clip:text;color:transparent}
h2{font-size:clamp(24px,4vw,32px);font-weight:800;margin:34px 0 4px}
.sub{color:#A8A294;font-size:17px;max-width:720px}
.age{border:1px solid rgba(255,46,136,.65);padding:14px 18px;margin:22px 0;background:linear-gradient(120deg,rgba(255,46,136,.16),rgba(230,30,60,.10) 55%,rgba(245,193,92,.12));box-shadow:0 0 24px rgba(255,46,136,.22)}
.controls{position:sticky;top:0;background:rgba(13,5,9,.92);backdrop-filter:blur(8px);padding:14px 0;z-index:5;border-bottom:1px solid rgba(244,241,234,.18)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.chip{background:#1B0A14;color:#F4F1EA;border:1px solid rgba(255,143,191,.45);padding:8px 14px;border-radius:999px;cursor:pointer;font-size:14px;transition:box-shadow .15s,border-color .15s}.chip:hover{border-color:#FF2E88;box-shadow:0 0 14px rgba(255,46,136,.45)}
.chip.active{background:linear-gradient(92deg,#D1006B,#E61E3C 58%,#C98A1B);color:#FFF;font-weight:800;border-color:transparent;box-shadow:0 0 18px rgba(255,46,136,.55)}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
input[type=search],select{background:#1B0A14;color:#F4F1EA;border:1px solid rgba(244,241,234,.35);padding:10px 12px;font-size:15px}
input[type=search]{flex:1;min-width:200px}
#result-count{color:#A8A294;font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.card{border:1px solid rgba(255,143,191,.28);background:linear-gradient(160deg,#1E0B16,#140812 60%,#1A1206);padding:14px 16px;transition:box-shadow .15s,border-color .15s}.card:hover{border-color:rgba(255,46,136,.75);box-shadow:0 0 20px rgba(255,46,136,.30)}
.card h3{margin:0 0 6px;font-size:17px}.card p{margin:0 0 8px;color:#D8D3C8;font-size:14px}
.meta{color:#A8A294!important;font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.badge{color:#FFF;background:linear-gradient(92deg,#D1006B,#E61E3C);box-shadow:0 0 10px rgba(255,46,136,.5);font-size:11px;font-weight:800;padding:2px 7px;border-radius:2px;vertical-align:middle}
.count{color:#A8A294;font-size:16px}.blurb{color:#A8A294;margin-top:-6px}
.muted{color:#A8A294;font-size:14px}.hidden{display:none!important}
.pass{border:1px solid rgba(255,46,136,.65);background:linear-gradient(135deg,rgba(255,46,136,.18),rgba(230,30,60,.10) 52%,rgba(245,193,92,.14)),#160812;box-shadow:0 0 32px rgba(255,46,136,.28);padding:22px;margin:36px 0}
.pass h2{margin-top:0}.pass ul{margin:10px 0;padding-left:20px;color:#D8D3C8}
.pass .price{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:34px;font-weight:800;background:linear-gradient(92deg,#FF2E88,#FF3B30 55%,#F5C15C);-webkit-background-clip:text;background-clip:text;color:transparent}
.pass form{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.pass input[type=email]{flex:1;min-width:220px;background:#0D0509;color:#F4F1EA;border:1px solid rgba(244,241,234,.35);padding:12px;font-size:15px}
.pass button{background:linear-gradient(92deg,#D1006B,#E61E3C 58%,#C98A1B);color:#FFF;box-shadow:0 0 18px rgba(255,46,136,.5);border:0;padding:12px 20px;font-weight:800;font-size:15px;cursor:pointer}
input:focus,select:focus,button:focus-visible{outline:2px solid #FF2E88;outline-offset:2px}
h2 .count{color:#FF8FBF}
.pass label{flex-basis:100%;color:#A8A294;font-size:14px}
.rate{border:1px solid rgba(245,193,92,.55);background:linear-gradient(135deg,rgba(245,193,92,.14),rgba(255,46,136,.12) 55%,rgba(230,30,60,.10)),#160812;box-shadow:0 0 32px rgba(245,193,92,.20);padding:22px;margin:36px 0}
.rate h2{margin-top:0}.rate .tiers{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin:16px 0}
.rate .tier{border:1px solid rgba(255,143,191,.35);background:rgba(13,5,9,.55);padding:18px}
.rate .tier h3{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:22px;margin:0 0 4px}
.rate .amount{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:34px;font-weight:800;background:linear-gradient(92deg,#FF2E88,#FF3B30 55%,#F5C15C);-webkit-background-clip:text;background-clip:text;color:transparent}
.rate ul{margin:10px 0;padding-left:20px;color:#D8D3C8}.rate .order{display:inline-block;margin-top:8px;background:linear-gradient(92deg,#D1006B,#E61E3C 58%,#C98A1B);color:#FFF;text-decoration:none;box-shadow:0 0 18px rgba(255,46,136,.5);padding:12px 20px;font-weight:800}
.rate .terms{color:#A8A294;font-size:13px}
</style></head><body><main class="wrap">
<p class="eyebrow"><a href="/" style="text-decoration:none">AI Framework</a> · Adult / 18+</p>
<h1>Adult AI tools, <em>after dark.</em></h1>
<p class="sub">${total} adults-only tools sorted by what they do — no endless scroll. Pick a category, search, or filter by pricing. Every tool has its own page.</p>
<div class="age"><strong>18+ adults only.</strong> Listings here are for fictional-adult use. Check each official site for current pricing, age rules, and content limits before paying. Inclusion is not an endorsement.</div>
<div class="controls">
<div class="chips" role="group" aria-label="Filter by subcategory">${chips}</div>
<div class="row"><input type="search" id="q" placeholder="Search adult tools…" aria-label="Search adult tools">
<select id="pricing" aria-label="Filter by pricing"><option value="all">Any pricing</option><option value="free">Free</option><option value="freemium">Freemium</option><option value="paid">Paid</option></select>
<span id="result-count" aria-live="polite">Showing ${total} of ${total}</span></div>
</div>
${sections}
<p class="muted" id="empty" hidden>No tools match. Clear the search or pick another category.</p>
<section class="pass" id="adult-pass"><p class="eyebrow">Coming soon</p><h2>Adult Pass</h2>
<p><span class="price">$9/month</span> <span class="muted">planned — not for sale yet. No checkout and no charge today.</span></p>
<p class="muted">Planned for members: weekly new adult tools, pricing-change checks on listed tools, affiliate deal alerts, and a saved shortlist. Features and price may change before launch; joining the waitlist does not guarantee launch.</p>
<form id="af-adult-pass-waitlist"><input id="af-adult-pass-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" aria-label="Email address">
<input name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
<button type="submit">Join the waitlist</button>
<label><input type="checkbox" id="af-adult-pass-age" required> I confirm I am 18 or older.</label></form>
<p class="muted" id="af-adult-pass-status" role="status" aria-live="polite"></p>
<p class="muted">One email when Adult Pass launches. Your email is used only for that launch notice; unsubscribe anytime. We will not charge you unless you later sign up at checkout and agree to the final terms.</p></section>
<section class="rate" id="adult-advertise"><p class="eyebrow">Advertise here · 18+ vendors</p><h2>Adult sponsored slots</h2>
<p class="muted">Paid placement inside this Adult / 18+ section only — never on the AI Framework homepage. Every paid slot is labeled, so visitors always know what is an ad.</p>
<div class="tiers">
<div class="tier"><h3>Sponsored</h3><p><span class="amount">$99</span> <span class="muted">/ 30 days</span></p>
<ul><li>Top of one subcategory (Companion, Image/Video, Chat/Roleplay, or Writing/Audio/Other)</li><li>Clearly labeled <strong>“Sponsored”</strong></li><li>Link to your official site</li></ul>
<a class="order" href="mailto:hello@ai-framework.io?subject=Adult%20Sponsored%20slot%20%2499%2F30%20days&amp;body=Tool%20name%3A%0AOfficial%20website%3A%0ASubcategory%3A%0APreferred%20start%20date%3A%0APayment%20preference%20(invoice%20%2F%20crypto%20%2F%20adult%20processor)%3A">Order Sponsored — email us</a></div>
<div class="tier"><h3>Featured Adult</h3><p><span class="amount">$49</span> <span class="muted">/ 30 days</span></p>
<ul><li>Highlighted card inside your subcategory</li><li>Clearly labeled <strong>“Featured”</strong></li><li>Link to your official site</li></ul>
<a class="order" href="mailto:hello@ai-framework.io?subject=Featured%20Adult%20slot%20%2449%2F30%20days&amp;body=Tool%20name%3A%0AOfficial%20website%3A%0ASubcategory%3A%0APreferred%20start%20date%3A%0APayment%20preference%20(invoice%20%2F%20crypto%20%2F%20adult%20processor)%3A">Order Featured — email us</a></div>
</div>
<p class="terms"><strong>How ordering works:</strong> email us with your tool, official website, subcategory, and preferred start date. We review every advertiser before accepting payment. Payment is by direct invoice, crypto, or an adult-friendly payment processor — <strong>no Stripe checkout for adult placements</strong>. Placement starts after payment clears and copy is approved.</p>
<p class="terms"><strong>Terms:</strong> Prices in USD for 30 days; taxes may apply where required by law. Ads must be for fictional-adult (18+) products only, with non-explicit copy — no minors or teen-coded content, no non-consensual or deepfake/undressing tools, no misleading claims. We may reject or remove any ad that breaks these rules or the law. Paid placement is labeled Sponsored/Featured, does not buy a Verified badge, ranking, endorsement, traffic, or sales, and does not change editorial listings. Cancel before your start date for a full refund; once live, fees are non-refundable except a pro-rata refund if we remove your ad without cause or fail to run it. Renewal is never automatic — we email you before expiry and only renew with your confirmation and payment.</p>
</section>
<p class="muted">List compiled ${today} from AI Framework directory data. Spot an error or a missing tool? <a href="mailto:hello@ai-framework.io">hello@ai-framework.io</a> · Built one of these? <a href="/advertise/?utm_source=adult&utm_medium=organic#claim">Claim your page free</a>.</p>
</main>
<script>
(function(){
var chips=[].slice.call(document.querySelectorAll('.chip'));
var cards=[].slice.call(document.querySelectorAll('.card'));
var groups=[].slice.call(document.querySelectorAll('.group'));
var q=document.getElementById('q'),pricing=document.getElementById('pricing');
var count=document.getElementById('result-count'),empty=document.getElementById('empty');
var active='all';
function apply(){
 var term=q.value.trim().toLowerCase(),shown=0;
 cards.forEach(function(c){
  var ok=(active==='all'||c.dataset.group===active)
    &&(pricing.value==='all'||c.dataset.pricing===pricing.value)
    &&(!term||c.dataset.search.indexOf(term)!==-1);
  c.classList.toggle('hidden',!ok); if(ok)shown++;
 });
 groups.forEach(function(g){
  var any=[].slice.call(g.querySelectorAll('.card')).some(function(c){return !c.classList.contains('hidden')});
  g.classList.toggle('hidden',!any);
 });
 count.textContent='Showing '+shown+' of '+cards.length;
 empty.hidden=shown!==0;
}
chips.forEach(function(ch){ch.addEventListener('click',function(){
 active=ch.dataset.filter;
 chips.forEach(function(c){var on=c===ch;c.classList.toggle('active',on);c.setAttribute('aria-pressed',on?'true':'false')});
 apply();
})});
q.addEventListener('input',apply);pricing.addEventListener('change',apply);
var wf=document.getElementById('af-adult-pass-waitlist');
if(wf){var wst=document.getElementById('af-adult-pass-status');
wf.addEventListener('submit',function(ev){ev.preventDefault();
if(!document.getElementById('af-adult-pass-age').checked){wst.textContent='Please confirm you are 18 or older.';return;}
var email=wf.email.value.trim(),hp=wf.website.value;
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){wst.textContent='Please enter a valid email address.';return;}
wst.textContent='Joining\u2026';var btn=wf.querySelector('button');btn.disabled=true;
fetch('/api/v1/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:email,source:'adult-pass-waitlist',website:hp})})
.then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d};});})
.then(function(x){btn.disabled=false;if(x.ok&&x.d&&x.d.ok){wst.textContent='You\u2019re on the waitlist. We\u2019ll email you if Adult Pass launches.';wf.reset();}
else{wst.textContent=(x.d&&x.d.error)||'Could not join. Please try again, or email hello@ai-framework.io.';}})
.catch(function(){btn.disabled=false;wst.textContent='Could not join. Please try again, or email hello@ai-framework.io.';});});}
var hash=location.hash.replace('#','');
var match=chips.filter(function(c){return c.dataset.filter===hash})[0];
if(match)match.click();
})();
</script>
</body></html>`;

mkdirSync('adult', { recursive: true });
writeFileSync('adult/index.html', html);
console.log(`adult: ${total} tools`, grouped.map(g => `${g.id}=${g.tools.length}`).join(' '));
