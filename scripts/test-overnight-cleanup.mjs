// Overnight cleanup (2026-12-30): counts, anchors, static Money hub, sitemap.
import { readFileSync } from 'node:fs';
let p = 0, f = 0;
const t = (n, c) => { c ? p++ : (f++, console.log('FAIL', n)); };
const read = (x) => readFileSync(x, 'utf8');
const dir = JSON.parse(read('data/directory-index.json'));
t('count source 11989', dir.count === 11989 && dir.entries.length === 11989);
for (const page of ['index.html','directory/index.html','advertise/index.html','receipt/index.html','delete/index.html','find/index.html','terms/index.html','disclosure/index.html','app.html','browse/index.html','top-agents/index.html']) {
  const h = read(page);
  t(`${page} no stale count`, !/11,797|11,976|11,800\+|11,700\+/.test(h));
}
t('checklist floor', read('checklist/index.html').includes('11,800+'));
t('guide floor', read('guide/index.html').includes('11,900+'));
t('top-agents builder dynamic count', read('scripts/build-top-agents.mjs').includes('mainCount.toLocaleString'));
const terms = read('terms/index.html');
t('terms numbering', terms.includes('<h2>14. Governing law</h2>') && terms.includes('<h2>15. Changes') && terms.includes('<h2>16. Contact</h2>') && !terms.includes('<h2>14. Changes'));
const directory = read('directory/index.html');
t('directory no stale date', !directory.includes('November 1, 2026'));
t('directory disclosure link', directory.includes('href="/disclosure/"'));
t('directory adult separate', directory.includes('<a href="/adult/">Adult / 18+</a>') && !directory.includes('Adult / 18+ (101)') && directory.includes('Adult / 18+ lives separately'));
const adult = read('adult/index.html');
for (const s of ['href="#browse"','href="#adult-advertise"','href="#adult-pass"','href="#disclosure"','id="browse"','id="disclosure"'])
  t(`adult jump ${s}`, adult.includes(s));
t('adult jump before cards', adult.indexOf('class="jump"') < adult.indexOf('class="card"'));
t('adult disclosure before cards', adult.indexOf('Disclosure — read before you click') < adult.indexOf('class="card"'));
t('adult builder jump', read('scripts/build-adult.mjs').includes('class="jump"'));
const money = read('money/index.html');
const hubAt = money.indexOf('id="hub"'), scriptAt = money.indexOf('<script>');
t('money hub static before script', hubAt > -1 && hubAt < scriptAt);
for (const s of ['href="#quick-cash"','href="#casino"','href="#disclosure"','id="quick-cash"','id="disclosure"','href="/advertise/#claim"'])
  t(`money ${s}`, money.includes(s));
t('money no adult', !/Adult affiliate|JOI AI|Pixira|EroLove/.test(money));
t('adult rates moved', adult.includes('Adult affiliate path — vendor-stated rates') && adult.includes('JOI AI'));
t('money disclosure static', money.indexOf('Disclosure — read this first') < scriptAt);
t('money no casino outbound', !/(stake\.com|betmgm|draftkings|fanduel)/i.test(money));
const home = read('index.html');
t('home no dead directory anchor', !home.includes('href="/#directory"'));
t('home claim anchor', home.includes('href="/advertise/#claim"'));
t('home money/receipt', home.includes('href="/money/"') && home.includes('href="/receipt/"'));
t('home adult only footer', (home.match(/href="\/adult\/"/g) || []).length === 1 && home.indexOf('href="/adult/"') > home.indexOf('<footer'));
const tool = read('functions/tool/[slug].js');
t('tool adult category home', tool.includes('"Adult / 18+": "/adult/"') && tool.includes('catHref(c)'));
const sm = read('sitemap-pages.xml');
for (const u of ['/adult/','/money/','/receipt/','/checklist/','/find/','/top-agents/'])
  t(`sitemap ${u}`, sm.includes(`https://ai-framework.io${u}`));
t('sitemap no retired featured category', !sm.includes('/category/featured/'));
console.log(`overnight-cleanup ${p}/${p + f}`);
process.exit(f ? 1 : 0);
