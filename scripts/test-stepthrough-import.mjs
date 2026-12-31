// Stepthrough import checks: imported tools present once, linked, attributed.
import fs from 'node:fs';
import assert from 'node:assert';
const imp = JSON.parse(fs.readFileSync('data/stepthrough-import.json', 'utf8'));
const idx = JSON.parse(fs.readFileSync('data/directory-index.json', 'utf8'));
const go = JSON.parse(fs.readFileSync('data/go-map.json', 'utf8'));
let pass = 0;
const ok = (cond, msg) => { assert(cond, msg); pass++; };

ok(imp.license === 'CC BY 4.0', 'license recorded');
ok(imp.count === imp.entries.length, 'import count matches entries');
const slugs = idx.entries.map(e => e.slug);
ok(new Set(slugs).size === slugs.length, 'no duplicate slugs in directory');
ok(idx.count === idx.entries.length, 'directory count matches entries');
for (const e of imp.entries) {
  const found = idx.entries.filter(x => x.slug === e.slug);
  ok(found.length === 1, `${e.slug} present once`);
  ok(found[0].description === e.description && e.description.length > 40, `${e.slug} original description`);
  ok(['free', 'freemium', 'paid', 'unknown'].includes(e.pricing), `${e.slug} pricing label`);
  ok(idx.categories.includes(e.category), `${e.slug} category exists`);
  ok(go[e.slug] === e.website_url, `${e.slug} go link`);
}
for (const name of ['QuillBot', 'Figma', 'Buffer', 'Manychat', 'Capsule CRM', 'Jotform', 'Landbot', 'Fellow', 'Airia', 'DomoAI', 'Renderforest', 'Coefficient']) {
  ok(idx.entries.some(e => e.name === name), `named tool present: ${name}`);
}
for (const f of ['index.html', 'directory/index.html', 'advertise/index.html']) {
  const html = fs.readFileSync(f, 'utf8');
  ok(html.includes('Thanks to our data partners: <a href="https://ynteractive.com/">Stepthrough by Ynteractive</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, adapted)'), `${f} attribution wording/link/license/adapted`);
  ok(!html.includes('Directory data: <a href="https://ynteractive.com/">'), `${f} old attribution wording removed`);
  ok(!html.includes('rel="nofollow" href="https://ynteractive.com/"') && !html.includes('href="https://ynteractive.com/" rel="nofollow"'), `${f} attribution followed`);
  ok(html.includes(idx.count.toLocaleString('en-US')), `${f} count updated`);
}
const sitemap = fs.readFileSync('sitemap-tools-12.xml', 'utf8');
for (const e of imp.entries) ok(sitemap.includes(`/tool/${e.slug}</loc>`), `${e.slug} in sitemap`);
console.log(`test-stepthrough-import: ${pass}/${pass} pass (${imp.entries.length} imported, directory ${idx.count})`);
