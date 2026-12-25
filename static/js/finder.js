(function(){
"use strict";
var $=function(id){return document.getElementById(id)};
var entries=[], current=[], shown=30, sortMode="best", price="all", activeTile=null;

var TILES=[
 {label:"Make a cartoon",hint:"Animation, anime, characters",cats:["Video & Animation"],kw:["cartoon","animation","animated","anime","toon","character"]},
 {label:"Make video",hint:"Clips, ads, talking avatars",cats:["Video Generation","Video & Animation"],kw:["video","clip","avatar","reel"]},
 {label:"Make pictures",hint:"Images, art, logos, design",cats:["Image Generation","Image & Design"],kw:["image","picture","art","logo","design"]},
 {label:"Music & voice",hint:"Songs, voiceover, audio",cats:["Music & Audio","Audio & Voice","Speech"],kw:["music","song","voice","audio","speech"]},
 {label:"Writing",hint:"Posts, books, resumes, chat",cats:["Text & Writing","AI Chatbots / LLMs"],kw:["writing","write","resume","chatbot","copy"]},
 {label:"Make money",hint:"Business, marketing, sales",cats:["Money & Careers","Business","Marketing","Sales"],kw:["money","business","marketing","sales","ecommerce"]},
 {label:"Social media",hint:"TikTok, posts, creators",cats:["Social Media","Creators & Influencers"],kw:["social","tiktok","instagram","creator","post"]},
 {label:"Build a website or app",hint:"Sites, apps, code",cats:["Website Builders","App Builders","Coding"],kw:["website","app","code","coding","builder"]},
 {label:"School & learn",hint:"Study, research, homework help",cats:["Education","Research & Learning"],kw:["learn","study","education","research","tutor"]},
 {label:"Photos",hint:"Edit, restore, headshots",cats:["Photography"],kw:["photo","photography","headshot","restore"]},
 {label:"Shopping & deals",hint:"Find products, compare prices",cats:["Shopping & Deals"],kw:["shopping","deals","product","price"]},
 {label:"Security & OSINT",hint:"Cyber, privacy, investigations",cats:["Cybersecurity & OSINT","Security"],kw:["security","osint","privacy","cyber"]}
];

var INTENTS=[
 {match:["cartoon","anime","animated character","animation"],tile:0},
 {match:["video","tiktok video","reel","clip","avatar video"],tile:1},
 {match:["picture","image","logo","art","drawing","illustration"],tile:2},
 {match:["music","song","beat","voice","voiceover","podcast","audio"],tile:3},
 {match:["write","writing","resume","book","blog","essay","email"],tile:4},
 {match:["money","business","sell","sales","marketing","store","shopify","customers"],tile:5},
 {match:["social","instagram","tiktok","followers","post"],tile:6},
 {match:["website","app","code","coding","build a site","landing page"],tile:7},
 {match:["learn","school","study","homework","research","tutor"],tile:8},
 {match:["photo","headshot","picture of me"],tile:9},
 {match:["shopping","deal","buy","product"],tile:10},
 {match:["security","osint","privacy","hack","investigate"],tile:11}
];
var STOP={make:1,create:1,i:1,want:1,need:1,to:1,a:1,an:1,the:1,me:1,my:1,for:1,find:1,tool:1,tools:1,ai:1,help:1,please:1,do:1,how:1,can:1,get:1,with:1,and:1,of:1};
var EXAMPLES=["Make a cartoon","Make a song","Edit my photo","Write a resume","Build a website","Make money online","Grow on TikTok"];

function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function catsOf(e){return e.categories&&e.categories.length?e.categories:[e.category]}
function priceLabel(p){return p==="free"?"Free":p==="freemium"?"Free + paid":p==="paid"?"Paid":p==="open-source"?"Open source":"Pricing not listed"}

function tileEntries(t){
  return entries.filter(function(e){
    var cs=catsOf(e);
    return t.cats.some(function(c){return cs.indexOf(c)>-1});
  });
}

function score(e,tokens,tile){
  var name=(e.name||"").toLowerCase(), desc=(e.description||"").toLowerCase(),
      tags=(e.tags||[]).join(" ").toLowerCase(), cs=catsOf(e).join(" ").toLowerCase(), s=0;
  tokens.forEach(function(t){
    if(name===t)s+=30; else if(name.indexOf(t)>-1)s+=14;
    if(tags.indexOf(t)>-1)s+=8;
    if(cs.indexOf(t)>-1)s+=6;
    if(desc.indexOf(t)>-1)s+=3;
  });
  if(tile){
    var ec=catsOf(e);
    if(tile.cats.some(function(c){return ec.indexOf(c)>-1}))s+=18;
    tile.kw.forEach(function(k){
      if(name.indexOf(k)>-1||tags.indexOf(k)>-1)s+=7;
      else if(desc.indexOf(k)>-1)s+=3;
    });
  }
  return s;
}

function render(){
  var list=current.filter(function(e){return price==="all"||e.pricing===price});
  if(sortMode==="az")list=list.slice().sort(function(a,b){return a.name.localeCompare(b.name)});
  $("count").innerHTML=list.length?("<span>"+list.length.toLocaleString()+"</span> tools"):"No tools match that yet.";
  var box=$("results");
  if(!list.length){
    box.innerHTML='<div class="empty">Try fewer words — like “cartoon”, “music”, or “resume” — or tap a section above.</div>';
    $("more").hidden=true;return;
  }
  box.innerHTML=list.slice(0,shown).map(function(e){
    return '<a class="card" href="'+esc(e.path||("/tool/"+e.slug))+'"><h3>'+esc(e.name)+'</h3><p>'+esc(e.description)+'</p>'+
      '<div class="meta"><span class="tag">'+esc(e.category||catsOf(e)[0]||"Tool")+'</span>'+
      '<span class="tag price">'+esc(priceLabel(e.pricing))+'</span></div></a>';
  }).join("");
  $("more").hidden=shown>=list.length;
  $("more").textContent="Show more ("+(list.length-shown).toLocaleString()+" left)";
}

function show(title,list){
  current=list;shown=30;
  $("resultsTitle").textContent=title;
  render();
  $("resultsTitle").scrollIntoView({behavior:"smooth",block:"start"});
}

function search(q){
  q=(q||"").trim().toLowerCase(); if(!q)return;
  var tile=null;
  for(var i=0;i<INTENTS.length;i++){
    if(INTENTS[i].match.some(function(m){return q.indexOf(m)>-1})){tile=TILES[INTENTS[i].tile];break}
  }
  var tokens=q.split(/[^a-z0-9]+/).filter(function(t){return t&&!STOP[t]});
  if(tile)tokens=tokens.concat(tile.kw);
  tokens=tokens.filter(function(t,i){return tokens.indexOf(t)===i});
  var scored=entries.map(function(e){return{e:e,s:score(e,tokens,tile)}})
    .filter(function(x){return x.s>=10})
    .sort(function(a,b){return b.s-a.s||a.e.name.localeCompare(b.e.name)});
  activeTile=null;markTiles();
  show("“"+q+"”",scored.map(function(x){return x.e}));
}

function markTiles(){
  Array.prototype.forEach.call(document.querySelectorAll(".tile"),function(el,i){
    el.classList.toggle("on",i===activeTile);
  });
}

function buildTiles(){
  $("tiles").innerHTML=TILES.map(function(t,i){
    var n=tileEntries(t).length;
    return '<button class="tile" type="button" data-i="'+i+'"><b>'+esc(t.label)+'</b><span>'+esc(t.hint)+'</span><em>'+n.toLocaleString()+' tools</em></button>';
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll(".tile"),function(el){
    el.addEventListener("click",function(){
      var i=+el.getAttribute("data-i"),t=TILES[i];activeTile=i;markTiles();
      $("q").value="";
      var list=tileEntries(t).map(function(e){return{e:e,s:score(e,t.kw,t)}})
        .sort(function(a,b){return b.s-a.s||a.e.name.localeCompare(b.e.name)})
        .map(function(x){return x.e});
      show(t.label,list);
    });
  });
}

$("examples").innerHTML=EXAMPLES.map(function(x){return '<button class="chip" type="button">'+esc(x)+'</button>'}).join("");
Array.prototype.forEach.call($("examples").children,function(el){
  el.addEventListener("click",function(){$("q").value=el.textContent;search(el.textContent)});
});
$("searchForm").addEventListener("submit",function(ev){ev.preventDefault();search($("q").value)});
var debounce;
$("q").addEventListener("input",function(){
  clearTimeout(debounce);
  var v=$("q").value;
  if(v.trim().length>=3)debounce=setTimeout(function(){search(v)},450);
});
$("more").addEventListener("click",function(){shown+=30;render()});
$("sortBest").addEventListener("click",function(){sortMode="best";$("sortBest").classList.add("on");$("sortAZ").classList.remove("on");render()});
$("sortAZ").addEventListener("click",function(){sortMode="az";$("sortAZ").classList.add("on");$("sortBest").classList.remove("on");render()});
Array.prototype.forEach.call(document.querySelectorAll("#priceBar .chip"),function(el){
  el.addEventListener("click",function(){
    price=el.getAttribute("data-price");
    Array.prototype.forEach.call(document.querySelectorAll("#priceBar .chip"),function(x){x.classList.toggle("on",x===el)});
    shown=30;render();
  });
});

fetch("/data/directory-index.json").then(function(r){return r.json()}).then(function(d){
  entries=d.entries||[];
  buildTiles();
  var params=new URLSearchParams(location.search), q=params.get("q");
  if(q){$("q").value=q;search(q)}
}).catch(function(){
  $("tiles").innerHTML='<p class="note">Directory could not load. <a href="/directory/" style="color:var(--gold2)">Open the full directory</a>.</p>';
});
})();
