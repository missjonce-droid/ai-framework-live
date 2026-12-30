// Affiliate label regression test.
// Bug: data/affiliate-links.json stores plain URL strings, but the labeler
// required objects with approved:true, so Systeme.io rendered unlabeled.
// Normalization everywhere: string entry = approved affiliate; object
// entry counts only with approved:true; approved:false never labels/flags.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };

// Reference implementation of the shared normalization rule.
const isApproved = (e) => typeof e === 'string' ? e.trim().length > 0
  : !!(e && typeof e === 'object' && e.approved === true);
check('string entry approved', isApproved('https://example.com/?ref=1') === true);
check('empty string not approved', isApproved('  ') === false);
check('object approved:true', isApproved({ url: 'https://x.example', approved: true }) === true);
check('object approved:false never', isApproved({ url: 'https://x.example', approved: false }) === false);
check('object without approved never', isApproved({ url: 'https://x.example' }) === false);
check('missing entry never', isApproved(undefined) === false);

const config = JSON.parse(read('data/affiliate-links.json')).links || {};
check('systeme-io config is string entry', typeof config['systeme-io'] === 'string');
check('systeme-io approved under normalization', isApproved(config['systeme-io']) === true);

for (const p of ['site-enhancements.js', 'static/js/site-enhancements.js']) {
  const s = read(p);
  check(`${p} has isApprovedAffiliate`, s.includes('function isApprovedAffiliate(entry)'));
  check(`${p} no old approved-only gate`, !s.includes("approvedAffiliateLinks[slug].approved !== true"));
  check(`${p} full disclosure text`, s.includes('Affiliate link · We may earn a commission if you buy through this link, at no extra cost to you.'));
  check(`${p} sponsored rel`, s.includes("sponsored nofollow noopener"));
}
const exp = read('scripts/export-directory.mjs');
check('exporter normalized', exp.includes('isApprovedAffiliate(affiliateLinks[r.slug])') && !exp.includes("affiliateLinks[r.slug]?.approved === true"));
check('exporter imports normalized', exp.includes('isApprovedAffiliate(affiliateLinks[e.slug])'));
const gen = read('scripts/generate-redirects.mjs');
check('redirects reads affiliate config', gen.includes('loadAffiliateLinks()') && gen.includes('data/affiliate-links.json'));
check('redirects prefers approved affiliate', gen.includes('approvedAffiliateUrl(affiliateLinks[record.slug])'));
check('redirects approved:false guard', gen.includes('entry.approved === true'));
const css = read('static/css/site-enhancements.css');
check('disclosure 13px conspicuous', /\.framework-affiliate-note\{[^}]*font-size:13px/.test(css));
check('app cache bumped', read('app.html').includes('site-enhancements.js?v=20261230b'));
const goMap = JSON.parse(read('data/go-map.json'));
check('go-map systeme-io is affiliate URL', goMap['systeme-io'] === config['systeme-io']);
const idx = JSON.parse(read('data/directory-index.json'));
const sys = (idx.entries || []).find((e) => e.slug === 'systeme-io');
check('directory-index systeme-io affiliate:true', !!sys && sys.affiliate === true);
console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
