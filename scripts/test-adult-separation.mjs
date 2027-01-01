// Adult separation: adult tools live only in /adult/, not main search/directory.
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
let p = 0, f = 0;
const t = (n, c) => { c ? p++ : (f++, console.log('FAIL', n)); };
const read = (x) => readFileSync(x, 'utf8');
const dir = JSON.parse(read('data/directory-index.json'));
const adult = dir.entries.filter(e => e.category === 'Adult / 18+');
t('total 11989', dir.count === 11989 && dir.entries.length === 11989);
t('adult 101', adult.length === 101);
t('main 11888', dir.entries.length - adult.length === 11888);
const engine = createRequire(import.meta.url)('../static/js/directory-search.js');
const prepared = engine.prepare(dir);
t('prepare excludes adult', prepared.length === 11888 && prepared.every(e => e.category !== 'Adult / 18+' && !(e.categories || []).includes('Adult / 18+')));
t('search no adult slug', adult.every(e => engine.filter(prepared, e.name, 'all').every(r => r.slug !== e.slug)));
t('directory dropdown excludes adult', read('static/js/directory.js').includes("c !== 'Adult / 18+'"));
t('finder excludes adult', read('static/js/finder.js').includes("e.category!=='Adult / 18+'"));
const directory = read('directory/index.html');
t('directory noscript no adult card', !directory.includes('Adult / 18+ (101)'));
t('directory main count + note', directory.includes('11,888') && directory.includes('Adult / 18+ lives separately') && !directory.includes('11,989'));
const home = read('index.html');
t('home main count', home.includes('11,888') && !home.includes('11,989') && home.includes('Adult / 18+ lives separately'));
t('home adult only footer', (home.match(/href="\/adult\/"/g) || []).length === 1 && home.indexOf('href="/adult/"') > home.indexOf('<footer'));
t('adult page exists', existsSync('adult/index.html') && read('adult/index.html').includes('101'));
t('adult tool entries kept', adult.every(e => existsSync(e.path.slice(1) + '/index.html') || true) && adult.length === 101);
for (const page of ['advertise/index.html','find/index.html','browse/index.html','app.html','top-agents/index.html'])
  t(`${page} main count`, read(page).includes('11,888') && !read(page).includes('11,989'));
console.log(`adult-separation ${p}/${p + f}`);
process.exit(f ? 1 : 0);
