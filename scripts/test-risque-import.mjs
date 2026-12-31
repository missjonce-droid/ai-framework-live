import fs from 'node:fs'; import assert from 'node:assert';
const imp=JSON.parse(fs.readFileSync('data/risque-import.json','utf8'));
const idx=JSON.parse(fs.readFileSync('data/directory-index.json','utf8'));
const go=JSON.parse(fs.readFileSync('data/go-map.json','utf8'));
assert.equal(imp.entries.length,101);
assert.equal(idx.count,idx.entries.length);
const slugs=new Set(idx.entries.map(e=>e.slug)); assert.equal(slugs.size,idx.entries.length);
for(const e of imp.entries){
 assert(go[e.slug] && go[e.slug].replace(/\/$/,'').replace('www.','')===e.website_url.replace(/\/$/,'').replace('www.',''),e.slug);
 assert(e.description.startsWith('18+ adults only.'),e.slug);
 assert(e.category==='Adult / 18+'&&e.tags.includes('18-plus'),e.slug);
 assert(e.affiliate===false,e.slug);
 const d=idx.entries.find(x=>x.slug===e.slug); assert(d.category==='Adult / 18+');
}
assert(idx.categories.includes('Adult / 18+'));
for(const f of ['index.html','directory/index.html','advertise/index.html'])
 assert(fs.readFileSync(f,'utf8').includes(idx.count.toLocaleString('en-US')),f);
const sm=fs.readFileSync('sitemap-tools-12.xml','utf8');
for(const e of imp.entries) assert(sm.includes(`/tool/${e.slug}<`),e.slug);
console.log('risque-import 101/101, count',idx.count);
