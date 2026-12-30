// Fix #2b tests: email capture wiring, Sponsored rendering rules,
// legacy Featured category retirement, Terms Verified coverage.
import fs from 'node:fs';
import assert from 'node:assert';
import { badgeFor, applyPlacements } from './placements-lib.mjs';
let n=0; const ok=(c,m)=>{assert(c,m);n++;console.log('ok -',m);};
const home=fs.readFileSync('index.html','utf8');
ok(home.includes('id="af-subscribe"')&&home.includes('/api/v1/subscribe'),'homepage email capture wired to subscribe endpoint');
ok(home.includes('name="website"'),'honeypot present');
ok(home.includes('af-subscribe-status')&&home.includes('aria-live'),'confirmation/error status region');
ok(home.includes('utm_source')&&home.includes('"homepage"'),'source tracking');
const dir=fs.readFileSync('directory/index.html','utf8');
const se=fs.readFileSync('static/js/site-enhancements.js','utf8');
for(const [name,s] of [['homepage',home],['directory',dir]]){
  ok(s.includes('sponsored_until')&&s.includes('"Sponsored"'),name+' renders Sponsored badge with expiry');
  ok(s.includes('(b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0)'),name+' pins Sponsored above Featured');
}
ok(se.includes('isSponsored')&&se.includes('"Sponsored"'),'tool page renders Sponsored badge');
const today='2026-12-29';
ok(badgeFor([{slug:'x',kind:'sponsored',starts_at:'2026-12-15',expires_at:'2027-01-14'}],'x','sponsored',today),'sponsored active in window');
ok(!badgeFor([{slug:'x',kind:'sponsored',starts_at:'2026-12-15',expires_at:'2027-01-14'}],'x','sponsored','2027-01-15'),'sponsored drops after expiry');
ok(!badgeFor([{slug:'x',kind:'sponsored',starts_at:'2026-12-15'}],'x','sponsored',today),'sponsored missing expiry = no badge');
const entries=[{slug:'x'}];applyPlacements(entries,[{slug:'x',kind:'sponsored',starts_at:'2026-12-15',expires_at:'2027-01-14'}]);
ok(entries[0].sponsored&&entries[0].sponsored_until==='2027-01-14','exporter syncs sponsored flags');
const idx=JSON.parse(fs.readFileSync('data/directory-index.json','utf8'));
ok(!idx.entries.some(e=>e.category==='Featured'||(e.categories||[]).includes('Featured')),'no entry in legacy Featured category');
const expect={comfyui:'Image Generation','hugging-face':'Development',notebooklm:'Productivity',runway:'Video & Animation',veo:'Video Generation'};
for(const [slug,cat] of Object.entries(expect)) ok(idx.entries.find(e=>e.slug===slug)?.category===cat,slug+' recategorized to '+cat);
ok(!fs.existsSync('category/featured/index.html'),'legacy category shell removed');
ok(fs.readFileSync('_redirects','utf8').includes('/category/featured   /directory/            301'),'301 for /category/featured');
ok(!dir.includes('category/featured'),'directory no longer links legacy category');
const terms=fs.readFileSync('terms/index.html','utf8');
for(const t of ['Verified is $99 for 90 days','owner confirmed','price current','link works','description accurate','support contact real','recheck at day 90',"If we can't verify your page, full refund",'Otherwise refundable within 24 days minus 10%','Paying never buys the badge'])
  ok(terms.includes(t),'terms covers: '+t);
console.log(`\n${n}/${n} pass`);
