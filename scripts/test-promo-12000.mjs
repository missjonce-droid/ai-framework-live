// 12,000th listing promo: honest terms, main directory only.
import { readFileSync } from 'node:fs';
let p=0,f=0; const t=(n,c)=>{c?p++:(f++,console.log('FAIL',n));};
const read=x=>readFileSync(x,'utf8');
const dir=JSON.parse(read('data/directory-index.json'));
const adult=dir.entries.filter(e=>e.category==='Adult / 18+').length;
const main=dir.entries.length-adult;
t('main 11889 adult 101', main===11889 && adult===101);
t('111 to go math', 12000-main===111);
for (const page of ['index.html','advertise/index.html']) {
  const s=read(page);
  t(page+' headline', s.includes('111 TO GO') && s.includes('Listing #12,000 gets Featured free for 30 days.'));
  t(page+' main only adult excluded', s.includes('11,889') && /Adult \/ 18\+.*(separate|excluded)/.test(s));
  t(page+' no guarantee', s.includes('no Verified') || s.includes('No Verified'));
  t(page+' no auto-renewal', s.includes('no auto-renewal') || s.includes('No auto-renewal'));
  t(page+' CTA claim', s.includes('/advertise/#claim') || s.includes('href="#claim"'));
}
const adv=read('advertise/index.html');
t('winner definition', adv.includes('first verified eligible submission') && adv.includes('ordered by verification/publication'));
t('exclusions', adv.includes('Duplicates, removals, Adult / 18+, fake'));
t('case study consent', adv.includes('only with the winner') && adv.includes('actual dated data') && adv.includes('bot/crawler caveat') && adv.includes('Results are not promised'));
t('guide untouched marker', !read('guide/index.html').includes('promo-12000'));
console.log(`promo-12000 ${p}/${p+f}`); process.exit(f?1:0);
