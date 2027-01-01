import fs from 'node:fs'; import assert from 'node:assert';
const page = fs.readFileSync('adult/index.html', 'utf8');
const imp = JSON.parse(fs.readFileSync('data/risque-import.json', 'utf8'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Logo + identity kept
ok(page.includes('/static/images/logo-disc.svg') && page.includes('alt="AI Framework logo"'), 'logo kept');
ok(!/organiz/i.test(page), 'no organized wording');
ok(page.includes('Bricolage+Grotesque'), 'fun display font headings');
ok(page.includes('linear-gradient(92deg,#FF2E88,#FF3B30') && page.includes('#F5C15C'), 'spicy magenta/red/gold gradient retained');
ok(page.includes('rel="canonical" href="https://ai-framework.io/adult/"'), 'canonical');
ok(page.includes('name="rating" content="adult"'), 'adult rating meta');

// Disclosure separated + readable, boilerplate not repeated on cards
ok(page.includes('Disclosure — read before you click'), 'disclosure heading');
for (const s of ['18+ adults only', 'Affiliate links:', 'labeled “Affiliate link”', 'Paid slots', 'Not an endorsement', 'Check before you pay'])
  ok(page.includes(s), `disclosure line: ${s}`);
ok((page.match(/Listed for fictional-adult use/g) || []).length === 0, 'card boilerplate removed');
ok((page.match(/18\+ adults only\./g) || []).length === 1, 'age line only in disclosure, not on cards');

// Six simple categories, capability counts overlap (not a partition)
const expect = { chat: 29, girlfriend: 32, image: 43, video: 32, voice: 10, writing: 7 };
for (const [id, count] of Object.entries(expect)) {
  ok(page.includes(`data-filter="${id}"`), `tile ${id}`);
  const inCards = (page.match(new RegExp(`data-cats="[^"]*\\b${id}\\b`, 'g')) || []).length;
  ok(inCards === count, `${id} cards ${inCards} == ${count}`);
}
ok(page.includes('A tool can be in more than one category'), 'overlap explained');
ok(!page.includes('data-filter="companion"') && !page.includes('Writing / Audio / Other'), 'old categories gone');
ok(page.includes("legacy={companion:'girlfriend'"), 'legacy hash mapping');

// Grid, search, pricing
ok(page.includes('id="q"') && page.includes('type="search"'), 'search');
ok(page.includes('id="pricing"'), 'pricing filter');
ok(page.includes('id="result-count"'), 'result count');
const cards = (page.match(/class="card"/g) || []).length;
ok(cards === imp.entries.length, `cards ${cards} == ${imp.entries.length}`);
for (const e of imp.entries) ok(page.includes(`/tool/${e.slug}/`), `link ${e.slug}`);
ok(page.includes('/tool/joi-ai/') && page.includes('101 tools'), 'JOI AI listed, 101 total');

// Money paths clear up top
for (const s of ['Affiliate partners', 'Sponsored — $99 / 30 days', 'Adult Pass — $9/month', 'href="#affiliate"', 'href="#adult-advertise"', 'href="#adult-pass"'])
  ok(page.includes(s), `money path: ${s}`);

// Affiliate section
ok(page.includes('id="affiliate"'), 'affiliate section');
ok(page.includes('mailto:hello@ai-framework.io?subject=Adult%20affiliate'), 'affiliate mailto');
ok(page.includes('No traffic or sales guarantees'), 'affiliate no guarantees');

// Advertise / sponsored
ok(page.includes('id="adult-advertise"') && page.includes('Advertise here'), 'rate card section');
ok(page.includes('$99') && page.includes('Top of one category: Chat, Girlfriend, Image, Video, Voice, or Writing'), 'sponsored $99 tier');
ok(page.includes('$49') && page.includes('Featured Adult') && page.includes('Highlighted card'), 'featured $49 tier');
ok(page.includes('mailto:hello@ai-framework.io?subject=Adult%20Sponsored'), 'sponsored mailto order');
ok(page.includes('mailto:hello@ai-framework.io?subject=Featured%20Adult'), 'featured mailto order');
ok(page.includes('direct invoice, crypto, or an adult-friendly payment processor'), 'direct payment methods');
ok(page.includes('no Stripe checkout for adult placements'), 'no stripe for adult ads');
ok(page.includes('does not buy a Verified badge'), 'no verified badge terms');
ok(page.includes('Cancel before your start date for a full refund'), 'refund terms');
ok(page.includes('Renewal is never automatic'), 'no auto renewal');
for (const s of ['How ordering works', 'Rules', 'Refunds &amp; renewal']) ok(page.includes(s), `terms block: ${s}`);

// Adult Pass
ok(page.includes('id="adult-pass"') && page.includes('$9/month'), 'adult pass section');
ok(page.includes('not for sale yet') && page.includes('No checkout and no charge today'), 'honest coming soon');
ok(page.includes("source:'adult-pass-waitlist'"), 'waitlist source tagged');
ok(page.includes('af-adult-pass-age'), '18+ confirmation');
ok(page.includes(String.raw`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), 'email regex escapes intact');
ok(!/buy\.stripe\.com/.test(page), 'no stripe checkout on adult page');

// Site integration unchanged
ok(fs.readFileSync('sitemap-pages.xml', 'utf8').includes('https://ai-framework.io/adult/'), 'sitemap');
const home = fs.readFileSync('index.html', 'utf8');
ok((home.match(/href="\/adult\//g) || []).length === 1 && home.indexOf('href="/adult/"') > home.indexOf('<footer'), 'only discreet homepage footer link, no hero/nav promotion');
const dir = fs.readFileSync('directory/index.html', 'utf8');
ok(dir.includes('<a href="/adult/">Adult / 18+</a>') && !dir.includes('Adult / 18+ (101)'), 'directory footer only, adult separate from main directory');
console.log(`adult ${n}/${n}`);
