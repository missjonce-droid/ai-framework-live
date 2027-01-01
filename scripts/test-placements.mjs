// Fix #2a badge-truth tests: node scripts/test-placements.mjs
import fs from 'node:fs';
import assert from 'node:assert';
import {badgeFor, isClaimed, applyPlacements} from './placements-lib.mjs';

let n = 0;
const ok = (name, cond) => { assert(cond, name); console.log('PASS ', name); n++; };
const TODAY = '2026-12-29';
const checks = {owner_confirmed:'2026-12-20',price_current:'2026-12-20',link_works:'2026-12-20',description_accurate:'2026-12-20',support_contact:'2026-12-20'};
const P = [
  {slug:'a',kind:'featured',starts_at:'2026-12-15',expires_at:'2027-01-14',source:'comp',claimed:false},
  {slug:'b',kind:'featured',starts_at:'2026-11-01',expires_at:'2026-12-01',source:'paid',claimed:true},
  {slug:'c',kind:'featured',starts_at:'2026-12-15',source:'paid',claimed:false},
  {slug:'d',kind:'verified',starts_at:'2026-12-20',expires_at:'2027-03-20',claimed:true,checks:{...checks,support_contact:undefined}},
  {slug:'e',kind:'verified',starts_at:'2026-12-20',expires_at:'2027-03-20',claimed:true,checks},
  {slug:'f',kind:'verified',starts_at:'2026-12-20',expires_at:'2027-03-20',claimed:false,checks},
  {slug:'g',kind:'sponsored',starts_at:'2027-02-01',expires_at:'2027-03-01',claimed:true},
  {slug:'h',kind:'claim',claimed:true},
];
ok('unexpired featured shows', badgeFor(P,'a','featured',TODAY));
ok('expired featured hides', !badgeFor(P,'b','featured',TODAY));
ok('missing expiry hides', !badgeFor(P,'c','featured',TODAY));
ok('verified missing a check hides', !badgeFor(P,'d','verified',TODAY));
ok('verified complete+claimed shows', badgeFor(P,'e','verified',TODAY));
ok('verified unclaimed hides', !badgeFor(P,'f','verified',TODAY));
ok('future sponsored hides', !badgeFor(P,'g','sponsored',TODAY));
ok('claim-only renders no badge', !badgeFor(P,'h','featured',TODAY) && isClaimed(P,'h'));
ok('expiry day itself still shows', badgeFor(P,'a','featured','2027-01-14'));
ok('day after expiry hides', !badgeFor(P,'a','featured','2027-01-15'));

// Exporter preservation: flags synced with expiry, unchecked verified withheld
const entries = ['a','b','d','e','h'].map((slug) => ({slug}));
applyPlacements(entries, P.filter((p) => ['a','b','d','e','h'].includes(p.slug)));
const by = Object.fromEntries(entries.map((e) => [e.slug, e]));
ok('exporter writes featured+expiry', by.a.featured === true && by.a.featured_until === '2027-01-14' && by.a.featured_from === '2026-12-15');
ok('exporter withholds unchecked verified', !by.d.verified);
ok('exporter writes complete verified', by.e.verified === true && by.e.verified_until === '2027-03-20');
ok('exporter writes claimed flag', by.h.claimed === true && by.b.claimed === true);
assert.throws(() => applyPlacements([{slug:'x'}], [{slug:'nope',kind:'featured',starts_at:'2026-01-01',expires_at:'2027-01-01'}]), /not in catalog/);
ok('exporter fails loudly on unknown slug', true);

// Real data: 6 comps, all slugs exist, badges live today, gone after expiry
const real = JSON.parse(fs.readFileSync(new URL('../data/placements.json', import.meta.url), 'utf8')).placements;
const index = JSON.parse(fs.readFileSync(new URL('../data/directory-index.json', import.meta.url), 'utf8'));
const slugs = new Set(index.entries.map((e) => e.slug));
const comps = real.filter((p) => p.kind === 'featured');
ok('placements.json has exactly the 6 comps', comps.length === 6 && comps.every((p) => p.source === 'comp' && p.expires_at === '2027-01-14') && comps.filter((p) => p.claimed).map((p) => p.slug).join() === 'fluxwriter');
ok('all placement slugs exist in directory', real.every((p) => slugs.has(p.slug)));
ok('all 6 badges show on 2026-12-29', comps.every((p) => badgeFor(real, p.slug, 'featured', TODAY)));
ok('all 6 badges drop on 2027-01-15', comps.every((p) => !badgeFor(real, p.slug, 'featured', '2027-01-15')));
ok('nobody verified; fluxwriter+crawlcheck+shirtiya+noviaro claimed in real data', real.every((p) => !badgeFor(real, p.slug, 'verified', TODAY)) && real.filter((p) => isClaimed(real, p.slug)).map((p) => p.slug).join() === 'fluxwriter,crawlcheck,shirtiya,noviaro');
console.log(`\nAll ${n} placement tests passed`);
