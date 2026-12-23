/* Helper — a simple tap guide. Not AI chat: fixed choices that link to the right page. */
(function(){
  if(window.__afHelper)return; window.__afHelper=1;
  var css=document.createElement('style');
  css.textContent=[
   '#afh-btn{position:fixed;right:16px;bottom:16px;z-index:9998;display:flex;align-items:center;gap:9px;background:#0A0A0A;color:#F4F1EA;border:1px solid #C9A25E;border-radius:999px;padding:10px 16px 10px 11px;font:600 14px Satoshi,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.35)}',
   '#afh-btn:hover{border-color:#F4F1EA}',
   '#afh-x{position:fixed;right:14px;bottom:66px;z-index:9998;background:none;border:none;color:#F4F1EA;opacity:.55;font-size:15px;cursor:pointer;padding:4px}',
   '#afh-panel{position:fixed;right:16px;bottom:76px;z-index:9999;width:min(330px,calc(100vw - 32px));background:#0A0A0A;color:#F4F1EA;border:1px solid rgba(201,162,94,.65);border-radius:14px;padding:18px;font-family:Satoshi,system-ui,sans-serif;box-shadow:0 14px 44px rgba(0,0,0,.5)}',
   '#afh-panel h3{margin:0 0 4px;font-size:17px}',
   '#afh-panel p{margin:0 0 14px;font-size:13px;opacity:.72;line-height:1.45}',
   '.afh-opt{display:block;width:100%;text-align:left;background:transparent;color:#F4F1EA;border:1px solid rgba(244,241,234,.32);border-radius:9px;padding:12px 14px;margin:0 0 8px;font:600 14px Satoshi,system-ui,sans-serif;cursor:pointer;text-decoration:none;box-sizing:border-box}',
   '.afh-opt:hover{border-color:#C9A25E}',
   '.afh-back{background:none;border:none;color:#C9A25E;font:600 13px Satoshi,system-ui,sans-serif;cursor:pointer;padding:6px 0 0}'
  ].join('');
  document.head.appendChild(css);

  var disc='<svg width="26" height="26" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#C9A25E" stroke-width="2"/><circle cx="20" cy="20" r="9" fill="none" stroke="#F4F1EA" stroke-width="2"/><circle cx="20" cy="20" r="2.6" fill="#C9A25E"/></svg>';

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
  btn.innerHTML=disc+'<span>Helper</span>';
  var x=document.createElement('button');x.id='afh-x';x.textContent='\u00d7';x.setAttribute('aria-label','Hide Helper');
  var panel=document.createElement('div');panel.id='afh-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Helper guide');

  function render(key){
    var f=flows[key];panel.innerHTML='';
    var h=document.createElement('h3');h.textContent=f.title;panel.appendChild(h);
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
