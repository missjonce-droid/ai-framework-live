import fs from 'node:fs';let p=0,f=0;const t=(n,c)=>{c?p++:(f++,console.log('FAIL',n))};
const h=fs.readFileSync(new URL('../reclaim/index.html',import.meta.url),'utf8');
for(const s of ['$29','one-time','No subscription','17 companies','December 30, 2026','privacy.ca.gov/drop','DROP is free','not your authorized agent','not a law firm','14-day refund','mailto:hello@ai-framework.io','California only'])t(s,h.includes(s));
for(const s of ['9.99','19.99','Privacy Ready','guarantee deletion','we send requests for you,'])t('absent '+s,!h.includes(s));
console.log(`datareclaim-kit ${p}/${p+f}`);process.exit(f?1:0);
