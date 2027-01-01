// Builds /adult/ — Adult / 18+ tools, simple categories, clear money paths.
// Categories are capabilities: a tool can sit in more than one (e.g. Image + Video),
// so category counts overlap and do not add up to the total. One alphabetical grid.
// Discreet footer + directory category links only; not promoted in homepage hero/nav.
// Re-run after risque import updates: node scripts/build-adult.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const imp = JSON.parse(readFileSync('data/risque-import.json', 'utf8'));
const tools = [...imp.entries].sort((a, b) => a.name.localeCompare(b.name));
const today = new Date().toISOString().slice(0, 10);

const CATS = [
  ['chat', 'Chat', 'Uncensored chat & roleplay'],
  ['girlfriend', 'Girlfriend', 'AI girlfriends, boyfriends & companions'],
  ['image', 'Image', 'Adult image generators'],
  ['video', 'Video', 'Adult video generators'],
  ['voice', 'Voice', 'Voice, audio & calls'],
  ['writing', 'Writing', 'Erotic stories & writing'],
];
const catName = Object.fromEntries(CATS.map(([id, name]) => [id, name]));

const catsOf = t => {
  const c = t.categories || [], tags = t.tags || [], d = (t.description || '').toLowerCase(), out = [];
  if (c.includes('AI Chatbots / LLMs') || tags.includes('roleplay')) out.push('chat');
  if (tags.includes('girlfriend') || c.includes('Virtual Humans')) out.push('girlfriend');
  if (tags.includes('image-generation') || c.includes('Creators & Influencers')) out.push('image');
  if (tags.includes('video-generation')) out.push('video');
  if (c.includes('Audio & Voice') || /voice|audio/.test(d)) out.push('voice');
  if (c.includes('Text & Writing') || tags.includes('erotic-writing')) out.push('writing');
  return out;
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const priceLabel = p => ({ free: 'Free', freemium: 'Freemium', paid: 'Paid' }[p] || 'Pricing not listed');
// Cards show the tool, not the legal boilerplate — that lives once in the disclosure box.
const cleanDesc = d => String(d)
  .replace(/^18\+ adults only\.\s*/i, '')
  .replace(/\s*Listed for fictional-adult use; check the official site for current pricing, age rules, and content limits before paying\.?\s*$/i, '')
  .trim();

const counts = Object.fromEntries(CATS.map(([id]) => [id, tools.filter(t => catsOf(t).includes(id)).length]));
const total = tools.length;

const tiles = [`<button class="tile active" data-filter="all" aria-pressed="true"><strong>All</strong><span>${total} tools</span></button>`,
  ...CATS.map(([id, name, blurb]) => `<button class="tile" data-filter="${id}" aria-pressed="false"><strong>${name}</strong><span>${counts[id]} tools · ${esc(blurb)}</span></button>`)].join('\n');

const cards = tools.map(t => {
  const cats = catsOf(t);
  const labels = cats.length ? cats.map(id => catName[id]).join(' · ') : 'Directory / Other';
  return `<article class="card" data-cats="${cats.join(' ')}" data-pricing="${esc(t.pricing)}" data-search="${esc(`${t.name} ${cleanDesc(t.description)} ${(t.tags || []).join(' ')} ${labels}`.toLowerCase())}"><h3><a href="/tool/${esc(t.slug)}/">${esc(t.name)}</a> <span class="badge">18+</span></h3><p>${esc(cleanDesc(t.description))}</p><p class="meta">${priceLabel(t.pricing)} · ${esc(labels)}</p></article>`;
}).join('\n');

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Adult / 18+ AI Tools — Chat, Girlfriend, Image, Video, Voice, Writing | AI Framework</title>
<meta name="description" content="${total} adults-only AI tools in six simple categories: chat, girlfriend, image, video, voice, writing. 18+ only. Check pricing, age rules, and content limits before you pay.">
<meta name="rating" content="adult">
<link rel="canonical" href="https://ai-framework.io/adult/">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(900px 520px at 12% -6%,rgba(255,46,136,.22),transparent 62%),radial-gradient(820px 520px at 92% 4%,rgba(230,30,60,.18),transparent 60%),#0D0509;color:#F4F1EA;font-family:system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.55}
.wrap{max-width:1080px;margin:0 auto;padding:24px 18px 60px}
a{color:#FF8FBF}
.top{display:flex;align-items:center;gap:12px}
.top img{width:44px;height:44px}
.top .brand{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-weight:800;font-size:20px;color:#F4F1EA;text-decoration:none}
.top .pill{margin-left:auto;border:1px solid rgba(255,46,136,.65);color:#FF8FBF;font-weight:800;font-size:12px;letter-spacing:.14em;padding:5px 10px;border-radius:999px}
h1,h2{font-family:'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:-.01em}
h1{font-size:clamp(36px,7.5vw,56px);font-weight:800;line-height:1.02;margin:22px 0 8px}
h1 em{font-style:normal;background:linear-gradient(92deg,#FF2E88,#FF3B30 52%,#F5C15C);-webkit-background-clip:text;background-clip:text;color:transparent}
h2{font-size:clamp(24px,4vw,32px);font-weight:800;margin:0 0 8px}
.sub{color:#C9C4B8;font-size:17px;max-width:720px;margin:0 0 14px}
.jump{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}.jump a{border:1px solid rgba(245,193,92,.55);color:#F5C15C;text-decoration:none;padding:8px 14px;font-weight:700;font-size:14px}.jump a:hover{border-color:#FF2E88;color:#FF8FBF}
.disclosure{border:1px solid rgba(255,46,136,.55);background:rgba(255,46,136,.07);padding:16px 20px;margin:0 0 26px}
.disclosure h2{font-size:16px;letter-spacing:.06em;text-transform:uppercase;color:#FF8FBF;margin:0 0 10px}
.disclosure ul{margin:0;padding-left:20px;color:#E8E3D8;font-size:15px}
.disclosure li{margin:6px 0}
.money{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:0 0 30px}
.money .path{border:1px solid rgba(245,193,92,.45);background:linear-gradient(160deg,#1E0B16,#140812 60%,#1A1206);padding:18px}
.money .who{color:#F5C15C;font-size:11px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;margin:0 0 6px}
.money h3{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:21px;margin:0 0 6px}
.money p{color:#D8D3C8;font-size:14px;margin:0 0 12px}
.money .cta{display:inline-block;background:linear-gradient(92deg,#D1006B,#E61E3C 58%,#C98A1B);color:#FFF;text-decoration:none;padding:10px 16px;font-weight:800;font-size:14px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 8px}
.tile{text-align:left;background:#1B0A14;color:#F4F1EA;border:1px solid rgba(255,143,191,.4);padding:14px;cursor:pointer;font:inherit}
.tile strong{display:block;font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:19px}
.tile span{color:#A8A294;font-size:12px}
.tile:hover{border-color:#FF2E88}
.tile.active{background:linear-gradient(92deg,#D1006B,#E61E3C 58%,#C98A1B);border-color:transparent;box-shadow:0 0 18px rgba(255,46,136,.45)}
.tile.active span{color:#FFE9F3}
.note{color:#A8A294;font-size:13px;margin:6px 0 0}
.controls{position:sticky;top:0;background:rgba(13,5,9,.94);backdrop-filter:blur(8px);padding:14px 0;z-index:5;border-bottom:1px solid rgba(244,241,234,.18);margin-bottom:18px}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
input[type=search],select{background:#1B0A14;color:#F4F1EA;border:1px solid rgba(244,241,234,.35);padding:10px 12px;font-size:15px}
input[type=search]{flex:1;min-width:200px}
#result-count{color:#A8A294;font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.card{border:1px solid rgba(255,143,191,.25);background:#160812;padding:14px 16px}
.card:hover{border-color:rgba(255,46,136,.7)}
.card h3{margin:0 0 6px;font-size:17px}.card p{margin:0 0 8px;color:#D8D3C8;font-size:14px}
.meta{color:#A8A294!important;font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.badge{color:#FFF;background:linear-gradient(92deg,#D1006B,#E61E3C);font-size:11px;font-weight:800;padding:2px 7px;border-radius:2px;vertical-align:middle}
.muted{color:#A8A294;font-size:14px}.hidden{display:none!important}
section.block{border:1px solid rgba(255,143,191,.35);background:#140812;padding:24px;margin:36px 0}
section.block ul{margin:10px 0;padding-left:20px;color:#D8D3C8}
section.block h3{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:18px;margin:20px 0 6px}
.price{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:34px;font-weight:800;background:linear-gradient(92deg,#FF2E88,#FF3B30 55%,#F5C15C);-webkit-background-clip:text;background-clip:text;color:transparent}
.tiers{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin:16px 0}
.tier{border:1px solid rgba(245,193,92,.45);padding:18px}
.tier h3{margin-top:0}
.order{display:inline-block;margin-top:8px;background:linear-gradient(92deg,#D1006B,#E61E3C 58%,#C98A1B);color:#FFF;text-decoration:none;padding:12px 20px;font-weight:800}
form.wait{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
form.wait input[type=email]{flex:1;min-width:220px;background:#0D0509;color:#F4F1EA;border:1px solid rgba(244,241,234,.35);padding:12px;font-size:15px}
form.wait button{background:linear-gradient(92deg,#D1006B,#E61E3C 58%,#C98A1B);color:#FFF;border:0;padding:12px 20px;font-weight:800;font-size:15px;cursor:pointer}
form.wait label{flex-basis:100%;color:#A8A294;font-size:14px}
input:focus,select:focus,button:focus-visible{outline:2px solid #FF2E88;outline-offset:2px}
footer{color:#A8A294;font-size:14px;margin-top:36px;border-top:1px solid rgba(244,241,234,.15);padding-top:18px}
</style></head><body><main class="wrap">
<header class="top"><a href="/" aria-label="AI Framework home"><img src="/static/images/logo-disc.svg" alt="AI Framework logo" width="44" height="44"></a><a class="brand" href="/">AI Framework</a><span class="pill">ADULT / 18+</span></header>
<h1>Adult AI tools, <em>after dark.</em></h1>
<p class="sub">${total} adults-only tools. Six simple categories. Pick one, search, compare pricing — every tool has its own page.</p>
<nav class="jump" aria-label="On this page"><a href="#browse">Browse tools</a><a href="#affiliate">Affiliate partners</a><a href="#adult-advertise">Advertise — $99 / $49</a><a href="#adult-pass">Adult Pass waitlist</a><a href="#disclosure">Disclosure</a></nav>

<div class="disclosure" id="disclosure" role="note" aria-label="Disclosure">
<h2>Disclosure — read before you click</h2>
<ul>
<li><strong>18+ adults only.</strong> Everything here is for fictional-adult use.</li>
<li><strong>Affiliate links:</strong> when a link earns us a commission, it is labeled “Affiliate link” next to it. You never pay extra.</li>
<li><strong>Paid slots</strong> are always labeled “Sponsored” or “Featured.” Everything else is an unpaid listing.</li>
<li><strong>Not an endorsement.</strong> Inclusion does not mean we recommend a tool.</li>
<li><strong>Check before you pay:</strong> confirm current pricing, age rules, and content limits on the official site.</li>
</ul>
</div>

<div class="money" aria-label="Ways this section makes money">
<div class="path"><p class="who">For tool owners</p><h3>Affiliate partners</h3>
<p>Run an adult AI tool? We join your direct affiliate program, label the link, and send you buyers from this section.</p>
<a class="cta" href="#affiliate">Partner with us</a></div>
<div class="path"><p class="who">For tool owners</p><h3>Sponsored — $99 / 30 days</h3>
<p>Top of your category, clearly labeled “Sponsored.” Featured highlight is $49. Paid by invoice or crypto — never Stripe.</p>
<a class="cta" href="#adult-advertise">See ad slots</a></div>
<div class="path"><p class="who">For members</p><h3>Adult Pass — $9/month</h3>
<p>Coming soon: weekly new tools, pricing-change checks, deal alerts, saved shortlist. Join the waitlist — no charge today.</p>
<a class="cta" href="#adult-pass">Join the waitlist</a></div>
</div>

<nav class="tiles" id="browse" aria-label="Filter by category">
${tiles}
</nav>
<p class="note">A tool can be in more than one category — an image generator that also makes video shows under both.</p>

<div class="controls"><div class="row">
<input type="search" id="q" placeholder="Search adult tools…" aria-label="Search adult tools">
<select id="pricing" aria-label="Filter by pricing"><option value="all">Any pricing</option><option value="free">Free</option><option value="freemium">Freemium</option><option value="paid">Paid</option></select>
<span id="result-count" aria-live="polite">Showing ${total} of ${total}</span>
</div></div>

<div class="grid">
${cards}
</div>
<p class="muted" id="empty" hidden>No tools match. Clear the search or pick another category.</p>

<section class="block" id="affiliate"><h2>Affiliate partners</h2>
<p class="muted">This is how the Adult section earns first: direct affiliate deals with the tools listed here — no network taking a cut in the middle.</p>
<ul>
<li>We link to your official site with a clearly labeled affiliate link.</li>
<li>You set the commission and payout terms; we agree them in writing before any link goes live.</li>
<li>No traffic or sales guarantees — you pay only on the results your program defines.</li>
<li>Adult placements never run through Stripe.</li>
</ul>
<h3>Adult affiliate path — vendor-stated rates</h3>
<p class="muted">Why people look here: adult AI vendors often pay recurring lifetime commissions, far above mainstream software. Examples of vendor-stated rates we checked in December 2026 — verify current terms before joining. No income guarantees.</p>
<table><tr><th>Program</th><th>Vendor-stated rate</th><th>Watch out</th></tr>
<tr><td>JOI AI</td><td>Up to 80% lifetime (reported, join-by deadline applied)</td><td>$500 payout minimum</td></tr>
<tr><td>Pixira</td><td>50% founding period, then 40% lifetime</td><td>Approval required; check what products count</td></tr>
<tr><td>Candy AI</td><td>Up to 40% lifetime or per-sale bounty</td><td>Strict terms — read before signing</td></tr>
<tr><td>EroLove</td><td>40% lifetime after processor fees</td><td>$100 payout minimum</td></tr></table>
<p class="muted">Rules that keep you safe: adults only; fictional-adult tools only; no undressing/deepfake tools; disclose affiliate links; never use Stripe for adult sales; keep adult promotion off mainstream pages and social accounts that prohibit it.</p>
<a class="order" href="mailto:hello@ai-framework.io?subject=Adult%20affiliate%20partner%20application&amp;body=Tool%20name%3A%0AOfficial%20website%3A%0AAffiliate%20program%20URL%20or%20terms%3A%0APayout%20method%3A">Apply as an affiliate partner — email us</a>
</section>

<section class="block" id="adult-advertise"><h2>Advertise here</h2>
<p class="muted">Paid placement inside this Adult / 18+ section only — never on the AI Framework homepage. Every paid slot is labeled.</p>
<div class="tiers">
<div class="tier"><h3>Sponsored</h3><p><span class="price">$99</span> <span class="muted">/ 30 days</span></p>
<ul><li>Top of one category: Chat, Girlfriend, Image, Video, Voice, or Writing</li><li>Clearly labeled <strong>“Sponsored”</strong></li><li>Link to your official site</li></ul>
<a class="order" href="mailto:hello@ai-framework.io?subject=Adult%20Sponsored%20slot%20%2499%2F30%20days&amp;body=Tool%20name%3A%0AOfficial%20website%3A%0ACategory%3A%0APreferred%20start%20date%3A%0APayment%20preference%20(invoice%20%2F%20crypto%20%2F%20adult%20processor)%3A">Order Sponsored — email us</a></div>
<div class="tier"><h3>Featured Adult</h3><p><span class="price">$49</span> <span class="muted">/ 30 days</span></p>
<ul><li>Highlighted card inside your category</li><li>Clearly labeled <strong>“Featured”</strong></li><li>Link to your official site</li></ul>
<a class="order" href="mailto:hello@ai-framework.io?subject=Featured%20Adult%20slot%20%2449%2F30%20days&amp;body=Tool%20name%3A%0AOfficial%20website%3A%0ACategory%3A%0APreferred%20start%20date%3A%0APayment%20preference%20(invoice%20%2F%20crypto%20%2F%20adult%20processor)%3A">Order Featured — email us</a></div>
</div>
<h3>How ordering works</h3>
<ul>
<li>Email us your tool, official website, category, and preferred start date.</li>
<li>We review every advertiser before accepting payment.</li>
<li>Payment is by direct invoice, crypto, or an adult-friendly payment processor — <strong>no Stripe checkout for adult placements</strong>.</li>
<li>Your slot starts after payment clears and copy is approved.</li>
</ul>
<h3>Rules</h3>
<ul>
<li>Fictional-adult (18+) products only, with non-explicit copy.</li>
<li>No minors or teen-coded content. No non-consensual or deepfake/undressing tools. No misleading claims.</li>
<li>We may reject or remove any ad that breaks these rules or the law.</li>
<li>Paid placement does not buy a Verified badge, ranking, endorsement, traffic, or sales.</li>
</ul>
<h3>Refunds &amp; renewal</h3>
<ul>
<li>Cancel before your start date for a full refund.</li>
<li>Once live, fees are non-refundable — except a pro-rata refund if we remove your ad without cause or fail to run it.</li>
<li>Renewal is never automatic. We email you before expiry and renew only with your confirmation and payment.</li>
<li>Prices are in USD for 30 days; taxes may apply where required by law.</li>
</ul>
</section>

<section class="block" id="adult-pass"><h2>Adult Pass</h2>
<p><span class="price">$9/month</span> <span class="muted">planned — not for sale yet. No checkout and no charge today.</span></p>
<p class="muted">Planned for members:</p>
<ul>
<li>Weekly new adult tools, added to the right category</li>
<li>Pricing-change checks on listed tools</li>
<li>Affiliate deal alerts</li>
<li>A saved shortlist</li>
</ul>
<p class="muted">Features and price may change before launch. Joining the waitlist does not guarantee launch, and we will not charge you unless you later sign up at checkout and agree to the final terms.</p>
<form class="wait" id="af-adult-pass-waitlist"><input id="af-adult-pass-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" aria-label="Email address">
<input name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
<button type="submit">Join the waitlist</button>
<label><input type="checkbox" id="af-adult-pass-age" required> I confirm I am 18 or older.</label></form>
<p class="muted" id="af-adult-pass-status" role="status" aria-live="polite"></p>
<p class="muted">One email when Adult Pass launches. Your email is used only for that launch notice; unsubscribe anytime.</p>
</section>

<footer>
<p>List compiled ${today} from AI Framework directory data.</p>
<p>Spot an error or a missing tool? <a href="mailto:hello@ai-framework.io">hello@ai-framework.io</a></p>
<p>Built one of these? <a href="/advertise/?utm_source=adult&utm_medium=organic#claim">Claim your page free</a> · <a href="/">AI Framework home</a></p>
</footer>
</main>
<script>
(function(){
var tiles=[].slice.call(document.querySelectorAll('.tile'));
var cards=[].slice.call(document.querySelectorAll('.card'));
var q=document.getElementById('q'),pricing=document.getElementById('pricing');
var count=document.getElementById('result-count'),empty=document.getElementById('empty');
var active='all';
function apply(){
 var term=q.value.trim().toLowerCase(),shown=0;
 cards.forEach(function(c){
  var ok=(active==='all'||(' '+c.dataset.cats+' ').indexOf(' '+active+' ')!==-1)
    &&(pricing.value==='all'||c.dataset.pricing===pricing.value)
    &&(!term||c.dataset.search.indexOf(term)!==-1);
  c.classList.toggle('hidden',!ok); if(ok)shown++;
 });
 count.textContent='Showing '+shown+' of '+cards.length;
 empty.hidden=shown!==0;
}
function select(id){
 var match=tiles.filter(function(t){return t.dataset.filter===id})[0];
 if(!match)return false;
 active=id;
 tiles.forEach(function(t){var on=t===match;t.classList.toggle('active',on);t.setAttribute('aria-pressed',on?'true':'false')});
 apply(); return true;
}
tiles.forEach(function(t){t.addEventListener('click',function(){select(t.dataset.filter)})});
q.addEventListener('input',apply);pricing.addEventListener('change',apply);
var wf=document.getElementById('af-adult-pass-waitlist');
if(wf){var wst=document.getElementById('af-adult-pass-status');
wf.addEventListener('submit',function(ev){ev.preventDefault();
if(!document.getElementById('af-adult-pass-age').checked){wst.textContent='Please confirm you are 18 or older.';return;}
var email=wf.email.value.trim(),hp=wf.website.value;
if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)){wst.textContent='Please enter a valid email address.';return;}
wst.textContent='Joining\\u2026';var btn=wf.querySelector('button');btn.disabled=true;
fetch('/api/v1/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:email,source:'adult-pass-waitlist',website:hp})})
.then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d};});})
.then(function(x){btn.disabled=false;if(x.ok&&x.d&&x.d.ok){wst.textContent='You\\u2019re on the waitlist. We\\u2019ll email you if Adult Pass launches.';wf.reset();}
else{wst.textContent=(x.d&&x.d.error)||'Could not join. Please try again, or email hello@ai-framework.io.';}})
.catch(function(){btn.disabled=false;wst.textContent='Could not join. Please try again, or email hello@ai-framework.io.';});});}
var legacy={companion:'girlfriend','image-video':'image','chat-roleplay':'chat','writing-audio-other':'writing'};
var hash=location.hash.replace('#','');
select(legacy[hash]||hash);
})();
</script>
</body></html>`;

mkdirSync('adult', { recursive: true });
writeFileSync('adult/index.html', html);
console.log(`adult: ${total} tools`, CATS.map(([id]) => `${id}=${counts[id]}`).join(' '));
