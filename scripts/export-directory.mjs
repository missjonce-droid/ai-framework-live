// Export a small, independent search index from the current catalog.
// Run after catalog updates: node scripts/export-directory.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {applyPlacements} from './placements-lib.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const generator=fs.readFileSync(path.join(root,'scripts/generate-redirects.mjs'),'utf8');
const extractor=generator.slice(generator.indexOf('function extractArray'),generator.indexOf('// A destination'));
const extract=vm.runInNewContext(extractor+';extractArray',{vm});
const manifest=JSON.parse(fs.readFileSync(path.join(root,'asset-manifest.json'),'utf8'));
const all=extract(fs.readFileSync(path.join(root,manifest.files['main.js'].replace(/^\//,'')),'utf8'));
const records=all.filter(r=>r.status==='active' && !(r.badges||[]).includes('advanced_gated'));
const affiliateLinks=JSON.parse(fs.readFileSync(path.join(root,'data/affiliate-links.json'),'utf8')).links || {};
// Affiliate config normalization: plain URL string = approved affiliate;
// object entry counts only with approved:true (approved:false never flags).
const isApprovedAffiliate=e=>typeof e==='string'?e.trim().length>0:!!(e&&typeof e==='object'&&e.approved===true);
const seen=new Set();
const entries=records.map(r=>{
 if(!/^[a-z0-9-]+$/.test(r.slug)||seen.has(r.slug))throw new Error('Invalid or duplicate slug: '+r.slug);seen.add(r.slug);
 const kind=r.resource_type==='creator'?'creator':r.resource_type==='company'?'company':'tool';
 return {slug:r.slug,name:r.name,description:r.short_description||'',category:r.primary_category||'Other',categories:[r.primary_category,...(r.additional_categories||[])].filter(Boolean),tags:r.tags||[],kind,path:`/${kind}/${r.slug}`,pricing:r.pricing_type||'unknown',affiliate:isApprovedAffiliate(affiliateLinks[r.slug])};
});
// Badge truth: placements.json is the only source; sync flags so a
// catalog export can never silently erase Featured/Sponsored/Verified.
// Legacy editorial 'Featured' category retired (Fix #2b): Featured is a
// paid placement (placements.json), not a category. Recategorize the five
// editorial tools so a catalog export cannot resurrect /category/featured.
const CATEGORY_OVERRIDES={comfyui:'Image Generation','hugging-face':'Development',notebooklm:'Productivity',runway:'Video & Animation',veo:'Video Generation'};
for(const e of entries){const o=CATEGORY_OVERRIDES[e.slug];if(o){e.category=o;e.categories=[o,...e.categories.filter(c=>c!=='Featured'&&c!==o)];}}
// Stepthrough import (CC BY 4.0, attribution in site footer): tools not in
// the app bundle live in data/stepthrough-import.json and merge here so a
// catalog export can never silently erase them. Bundle entries win on slug.
try{
 const imported=[...(JSON.parse(fs.readFileSync(path.join(root,'data/stepthrough-import.json'),'utf8')).entries||[]),...(JSON.parse(fs.readFileSync(path.join(root,'data/submissions-import.json'),'utf8')).entries||[]),...(JSON.parse(fs.readFileSync(path.join(root,'data/risque-import.json'),'utf8')).entries||[]),...(JSON.parse(fs.readFileSync(path.join(root,'data/editorial-import.json'),'utf8')).entries||[])];
 for(const e of imported){
  if(seen.has(e.slug))continue;
  if(!/^[a-z0-9-]+$/.test(e.slug))throw new Error('Invalid import slug: '+e.slug);
  seen.add(e.slug);
  entries.push({slug:e.slug,name:e.name,description:e.description||'',category:e.category||'Other',categories:e.categories||[e.category||'Other'],tags:e.tags||[],kind:'tool',path:`/tool/${e.slug}`,pricing:e.pricing||'unknown',affiliate:isApprovedAffiliate(affiliateLinks[e.slug]),audience:'People working on '+(e.tags||[]).slice(0,3).map(t=>t.replace(/-/g,' ')).join(', ')+'.'});
 }
}catch(err){if(err.code!=='ENOENT')throw err;}
// Preserve enriched fields (audience/comparison/description_status) already
// in the published index; the bundle does not carry them.
try{
 const prior=new Map((JSON.parse(fs.readFileSync(path.join(root,'data/directory-index.json'),'utf8')).entries||[]).map(e=>[e.slug,e]));
 for(const e of entries){const p=prior.get(e.slug);if(!p)continue;for(const k of ['audience','comparison','description_status'])if(p[k]&&!e[k])e[k]=p[k];}
}catch(err){if(err.code!=='ENOENT')throw err;}
const placements=JSON.parse(fs.readFileSync(path.join(root,'data/placements.json'),'utf8')).placements||[];
applyPlacements(entries,placements);
const categories=[...new Set(entries.flatMap(r=>r.categories))].sort();
fs.mkdirSync(path.join(root,'data'),{recursive:true});
fs.writeFileSync(path.join(root,'data/directory-index.json'),JSON.stringify({schemaVersion:1,count:entries.length,categories,entries}));
const indexPath=path.join(root,'index.html');
let html=fs.readFileSync(indexPath,'utf8');
html=html.replace(/(<span data-directory-count>)[\s\S]*?(<\/span>)/g,`$1${entries.length.toLocaleString('en-US')}$2`);
fs.writeFileSync(indexPath,html);
console.log(`Exported ${entries.length} public tools and resources; ${categories.length} categories.`);
