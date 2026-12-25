// AI Receipt: paste a tool link/name -> honest verdict from directory + live check.
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const norm=s=>(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
function hostOf(u){try{return new URL(u).hostname.toLowerCase().replace(/^www\./,'')}catch{return ''}}
function blockedHost(h){
  if(!h||h==='localhost'||h.endsWith('.local')||h.endsWith('.internal')||h.endsWith('.lan'))return true;
  if(/^\d+\.\d+\.\d+\.\d+$/.test(h)){const p=h.split('.').map(Number);
    if(p[0]===10||p[0]===127||p[0]===0||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||(p[0]===169&&p[1]===254))return true;}
  if(h.includes(':'))return true;
  return false;
}
async function loadData(origin){
  const cache=caches.default, key=new Request(origin+'/api/receipt-data-v1');
  let hit=await cache.match(key);
  if(hit)return hit.json();
  const [d,g]=await Promise.all([fetch(origin+'/data/directory-index.json'),fetch(origin+'/data/go-map.json')]);
  if(!d.ok||!g.ok)throw new Error('directory unavailable');
  const dir=await d.json(), go=await g.json();
  const slim={count:dir.count,entries:dir.entries.map(e=>({slug:e.slug,name:e.name,description:e.description,category:e.category,pricing:e.pricing,path:e.path,featured:!!e.featured})),go};
  const resp=new Response(JSON.stringify(slim),{headers:{'content-type':'application/json','cache-control':'public, max-age=3600'}});
  await cache.put(key,resp.clone());
  return slim;
}
async function liveCheck(url){
  if(!url)return{checked:false};
  const h=hostOf(url);
  if(blockedHost(h))return{checked:true,alive:false,error:'That address cannot be checked.'};
  try{
    const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),7000);
    const r=await fetch(url,{redirect:'follow',signal:ctl.signal,headers:{'user-agent':'AI-Framework-Receipt/1.0 (+https://ai-framework.io/receipt/)',accept:'text/html,*/*'}});
    clearTimeout(t);
    let title='';
    try{const txt=(await r.text()).slice(0,200000);const m=txt.match(/<title[^>]*>([^<]{1,160})<\/title>/i);if(m)title=m[1].replace(/\s+/g,' ').trim();}catch{}
    return{checked:true,alive:r.status<400,status:r.status,finalUrl:r.url,title};
  }catch(e){return{checked:true,alive:false,error:'Site did not answer in time.'};}
}
export async function onRequestPost({request}){
  let body;try{body=await request.json()}catch{return json({error:'Paste a tool link or name.'},400)}
  const input=String(body.input||'').trim().slice(0,300);
  if(!input)return json({error:'Paste a tool link or name.'},400);
  const origin=new URL(request.url).origin;
  let data;try{data=await loadData(origin)}catch{return json({error:'Directory is unavailable right now. Try again in a minute.'},503)}
  const isUrl=/^(https?:\/\/)?[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(input)&&input.includes('.');
  let targetUrl='',match=null,matchHow='';
  if(isUrl){
    targetUrl=/^https?:\/\//i.test(input)?input:'https://'+input;
    const h=hostOf(targetUrl);
    if(blockedHost(h))return json({error:'That address cannot be checked.'},400);
    const cands=data.entries.filter(e=>data.go[e.slug]&&hostOf(data.go[e.slug])===h);
    if(cands.length){const stem=norm(h.split('.')[0]);
      cands.sort((a,b)=>{const score=e=>{let v=0;try{v+=new URL(data.go[e.slug]).pathname.length}catch{} if(norm(e.name)===stem)v-=100; if(norm(e.slug)===stem)v-=90; return v};return score(a)-score(b)});
      match=cands[0];matchHow='domain matches the official link in our directory';}
    {const stem=norm(h.split('.')[0]);const exact=data.entries.find(e=>norm(e.slug)===stem||norm(e.name)===stem);
     if(exact&&exact!==match){match=exact;matchHow='name matches the tool in our directory';}}
  }else{
    const q=norm(input);
    match=data.entries.find(e=>norm(e.name)===q||norm(e.slug)===q)
      ||data.entries.find(e=>norm(e.name).startsWith(q)&&q.length>=3)
      ||data.entries.find(e=>norm(e.name).includes(q)&&q.length>=4)||null;
    if(match){matchHow='name match in our directory';targetUrl=data.go[match.slug]||'';}
  }
  const officialUrl=match?(data.go[match.slug]||''):'' ;
  const live=await liveCheck(targetUrl||officialUrl);
  const ALIAS={'chatgpt.com':'chat.openai.com','chat.openai.com':'chatgpt.com'};
  const domainMatchesOfficial=!!(match&&targetUrl&&officialUrl&&(hostOf(targetUrl)===hostOf(officialUrl)||ALIAS[hostOf(targetUrl)]===hostOf(officialUrl)));
  let verdict,verdictDetail;
  if(match&&live.alive&&(!isUrl||domainMatchesOfficial)){verdict='Listed + alive';verdictDetail='It is in our directory and the site answered just now. Still confirm the price on the official site before you pay — prices change.';}
  else if(match&&live.alive&&isUrl&&!domainMatchesOfficial){verdict='Careful — different domain';verdictDetail='A tool with this name is listed, but the link you pasted is not the official link we have. Use the official link below instead.';}
  else if(match&&!live.alive){verdict='Listed, but site did not answer';verdictDetail='It is in our directory, but the site did not answer our check just now. Do not pay until it loads for you.';}
  else if(!match&&live.alive){verdict='Not in our directory yet';verdictDetail='The site answered, but we have no listing for it — no checked price, owner, or category on file. Extra caution before paying.';}
  else{verdict='Not listed + did not answer';verdictDetail='We have no listing for it and the site did not answer. Do not pay.';}
  let alternatives=[];
  if(match){
    const rank={free:0,freemium:1,paid:2,unknown:3};
    alternatives=data.entries.filter(e=>e.category===match.category&&e.slug!==match.slug)
      .sort((a,b)=>(rank[a.pricing]??3)-(rank[b.pricing]??3)).slice(0,3)
      .map(e=>({name:e.name,pricing:e.pricing,path:e.path,description:e.description}));
  }
  return json({
    input,verdict,verdictDetail,matchHow:match?matchHow:'',
    tool:match?{name:match.name,category:match.category,pricing:match.pricing,description:match.description,path:match.path,featured:match.featured,officialUrl}:null,
    live,domainMatchesOfficial,
    claimedVerified:'Not shown in our directory data yet — we do not guess this.',
    directoryCount:data.count,alternatives,
    checkedAt:new Date().toISOString()
  });
}
