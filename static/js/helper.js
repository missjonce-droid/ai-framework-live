/* Helper — a simple tap guide. Not AI chat: fixed choices that link to the right page. */
(function(){
  if(window.__afHelper)return; window.__afHelper=1;
  var css=document.createElement('style');
  css.textContent=[
   '#afh-btn{position:fixed;right:16px;bottom:16px;z-index:9998;width:66px;height:66px;display:flex;align-items:center;justify-content:center;background:#0A0A0A;color:#F4F1EA;border:2px solid #C9A25E;border-radius:50%;padding:0;cursor:pointer;box-shadow:0 8px 28px rgba(0,0,0,.45)}',
   '#afh-btn:hover{border-color:#F4F1EA;transform:translateY(-2px)}',
   '.afh-head{display:flex;align-items:center;gap:12px;margin:0 0 6px}',
   '.afh-head h3{margin:0}',
   '#afh-x{position:fixed;right:14px;bottom:88px;z-index:9998;background:none;border:none;color:#F4F1EA;opacity:.55;font-size:15px;cursor:pointer;padding:4px}',
   '#afh-panel{position:fixed;right:16px;bottom:96px;z-index:9999;width:min(330px,calc(100vw - 32px));background:#0A0A0A;color:#F4F1EA;border:1px solid rgba(201,162,94,.65);border-radius:14px;padding:18px;font-family:Satoshi,system-ui,sans-serif;box-shadow:0 14px 44px rgba(0,0,0,.5)}',
   '#afh-panel h3{margin:0 0 4px;font-size:17px}',
   '#afh-panel p{margin:0 0 14px;font-size:13px;opacity:.72;line-height:1.45}',
   '.afh-opt{display:block;width:100%;text-align:left;background:transparent;color:#F4F1EA;border:1px solid rgba(244,241,234,.32);border-radius:9px;padding:12px 14px;margin:0 0 8px;font:600 14px Satoshi,system-ui,sans-serif;cursor:pointer;text-decoration:none;box-sizing:border-box}',
   '.afh-opt:hover{border-color:#C9A25E}',
   '.afh-back{background:none;border:none;color:#C9A25E;font:600 13px Satoshi,system-ui,sans-serif;cursor:pointer;padding:6px 0 0}'
  ].join('');
  document.head.appendChild(css);

  function avatar(size){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0A0A0A"/><path d="M32 6v7" stroke="#C9A25E" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="6" r="3.5" fill="#C9A25E"/><rect x="12" y="15" width="40" height="38" rx="17" fill="#F4F1EA"/><rect x="12" y="15" width="40" height="38" rx="17" fill="none" stroke="#C9A25E" stroke-width="2.5"/><circle cx="24" cy="32" r="3.6" fill="#0A0A0A"/><circle cx="40" cy="32" r="3.6" fill="#0A0A0A"/><circle cx="25.2" cy="30.8" r="1.1" fill="#F4F1EA"/><circle cx="41.2" cy="30.8" r="1.1" fill="#F4F1EA"/><path d="M25 41q7 6 14 0" fill="none" stroke="#0A0A0A" stroke-width="2.6" stroke-linecap="round"/><circle cx="18.5" cy="39" r="2.6" fill="#C9A25E" opacity=".75"/><circle cx="45.5" cy="39" r="2.6" fill="#C9A25E" opacity=".75"/><path d="M10 32h4M50 32h4" stroke="#C9A25E" stroke-width="3" stroke-linecap="round"/></svg>';}

  var flows={
    start:{title:'Hi, I\u2019m Helper.',sub:'A quick guide \u2014 tap what you want to do.',opts:[
      ['Make money','money'],['Find a tool','tool'],['Build a system','build'],['Get my tool listed','listed']]},
    money:{title:'Make money how?',sub:'Pick one. It builds itself.',opts:[
      ['Make content that sells \u2192 Nova','/build-my-framework/?character=nova'],
      ['Flip deals \u2192 Flip','/build-my-framework/?character=flip'],
      ['Save on bills \u2192 Saver','/build-my-framework/?character=saver'],
      ['See Money Lab','/money-lab/']]},
    tool:{title:'What kind of tool?',sub:'11,227 tools, checked pages.',opts:[
      ['Browse all tools','/directory/'],
      ['Automation & agents','/directory/'],
      ['Not sure \u2014 show me featured','/#af-home-featured'],
      ['Free playbooks instead','/playbooks/']]},
    build:{title:'Build what?',sub:'Tap one. One screen, done.',opts:[
      ['Content system \u2192 Nova','/build-my-framework/?character=nova'],
      ['Research \u2192 Recon','/build-my-framework/?character=recon'],
      ['Short video \u2192 Clip','/build-my-framework/?character=clip'],
      ['See all templates','/build-my-framework/']]},
    listed:{title:'Get listed',sub:'Free listing. Claim your page free.',opts:[
      ['List my tool free','/advertise/'],
      ['Claim / get Verified','/advertise/'],
      ['Featured $49 \u00b7 Sponsored $199','/advertise/']]}
  };

  var btn=document.createElement('button');btn.id='afh-btn';btn.setAttribute('aria-label','Open Helper guide');
  btn.innerHTML=avatar(58);btn.title='Helper — tap for a quick guide';
  var x=document.createElement('button');x.id='afh-x';x.textContent='\u00d7';x.setAttribute('aria-label','Hide Helper');
  var panel=document.createElement('div');panel.id='afh-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Helper guide');

  function render(key){
    var f=flows[key];panel.innerHTML='';
    var head=document.createElement('div');head.className='afh-head';head.innerHTML=avatar(46);var h=document.createElement('h3');h.textContent=f.title;head.appendChild(h);panel.appendChild(head);
    var p=document.createElement('p');p.textContent=f.sub;panel.appendChild(p);
    f.opts.forEach(function(o){
      if(o[1].charAt(0)==='/'){var a=document.createElement('a');a.className='afh-opt';a.href=o[1];a.textContent=o[0];panel.appendChild(a);}
      else{var b=document.createElement('button');b.className='afh-opt';b.textContent=o[0];b.onclick=function(){render(o[1]);};panel.appendChild(b);}
    });
    if(key!=='start'){var back=document.createElement('button');back.className='afh-back';back.textContent='\u2190 Start over';back.onclick=function(){render('start');};panel.appendChild(back);}
  }
  btn.onclick=function(){panel.hidden=!panel.hidden;if(!panel.hidden)render('start');};
  x.onclick=function(){btn.remove();x.remove();panel.remove();};
  document.body.appendChild(btn);document.body.appendChild(x);document.body.appendChild(panel);
})();
