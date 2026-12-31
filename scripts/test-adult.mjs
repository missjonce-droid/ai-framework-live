import fs from 'node:fs'; import assert from 'node:assert';
const page = fs.readFileSync('adult/index.html', 'utf8');
const imp = JSON.parse(fs.readFileSync('data/risque-import.json', 'utf8'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(page.includes('18+ adults only'), 'age notice');
ok(!/organiz/i.test(page), 'no organized wording');
ok(page.includes('Bricolage+Grotesque') && page.includes("h1,h2{font-family:'Bricolage Grotesque'"), 'fun display font headings');
ok(page.includes('linear-gradient(92deg,#FF2E88,#FF3B30') && page.includes('#F5C15C'), 'spicy magenta/red/gold gradient');
ok(page.includes('box-shadow:0 0 18px rgba(255,46,136,.55)'), 'glow chips');
ok(page.includes('radial-gradient(900px 520px'), 'spicy page glow');
ok(page.includes('rel="canonical" href="https://ai-framework.io/adult/"'), 'canonical');
for (const id of ['companion', 'image-video', 'chat-roleplay', 'writing-audio-other']) {
  ok(page.includes(`data-filter="${id}"`), `chip ${id}`);
  ok(page.includes(`id="${id}"`), `section ${id}`);
}
ok(page.includes('id="q"') && page.includes('type="search"'), 'search');
ok(page.includes('id="pricing"'), 'pricing filter');
ok(page.includes('id="result-count"'), 'result count');
const cards = (page.match(/class="card"/g) || []).length;
ok(cards === imp.entries.length, `cards ${cards} == ${imp.entries.length}`);
for (const e of imp.entries) ok(page.includes(`/tool/${e.slug}/`), `link ${e.slug}`);
const chipCounts = [...page.matchAll(/data-filter="([\w-]+)"[^>]*>[^<]*\((\d+)\)/g)]
  .filter(m => m[1] !== 'all').reduce((s, m) => s + Number(m[2]), 0);
ok(chipCounts === imp.entries.length, `chip counts sum ${chipCounts}`);
ok(fs.readFileSync('sitemap-pages.xml', 'utf8').includes('https://ai-framework.io/adult/'), 'sitemap');
ok(!fs.readFileSync('index.html', 'utf8').includes('/adult/'), 'not promoted on homepage');
ok(page.includes('id="adult-pass"') && page.includes('$9/month'), 'adult pass section');
ok(page.includes('not for sale yet') && page.includes('no charge today'), 'honest coming soon');
ok(page.includes("source:'adult-pass-waitlist'"), 'waitlist source tagged');
ok(page.includes('af-adult-pass-age'), '18+ confirmation');
ok(!/buy\.stripe\.com/.test(page), 'no stripe checkout on adult page');
console.log(`adult ${n}/${n}`);
