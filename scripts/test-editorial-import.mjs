import fs from 'node:fs'; import assert from 'node:assert';
const imp=JSON.parse(fs.readFileSync('data/editorial-import.json','utf8'));
const idx=JSON.parse(fs.readFileSync('data/directory-index.json','utf8'));
const go=JSON.parse(fs.readFileSync('data/go-map.json','utf8'));
assert.equal(imp.entries.length,imp.count);
assert.equal(idx.count,idx.entries.length);
const slugs=new Set(idx.entries.map(e=>e.slug)); assert.equal(slugs.size,idx.entries.length);
for(const e of imp.entries){
 assert(go[e.slug]===e.website_url,e.slug);
 const d=idx.entries.find(x=>x.slug===e.slug); assert(d,e.slug);
 assert.equal(d.pricing,e.pricing); assert.equal(d.affiliate,false);
}
const u=idx.entries.find(e=>e.slug==='unsloth-creative-studio');
assert(u && u.pricing==='free' && /license/i.test(u.description));
const post=fs.readFileSync('news/unsloth-creative-studio/index.html','utf8');
assert(post.includes('https://www.unsloth.ai/creative'));
assert(/model licenses/i.test(post) && post.includes('/tool/unsloth-creative-studio'));
for(const f of ['index.html','directory/index.html','advertise/index.html'])
 assert(fs.readFileSync(f,'utf8').includes(idx.count.toLocaleString('en-US')),f);
assert(fs.readFileSync('sitemap-tools-12.xml','utf8').includes('/tool/unsloth-creative-studio<'));
assert(fs.readFileSync('sitemap-pages.xml','utf8').includes('/news/unsloth-creative-studio/'));
console.log('editorial-import ok, count',idx.count);
