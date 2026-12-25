// AI Tool Battle — tap a winner, real vote counts only.
(function () {
  var root = document.getElementById('af-battle');
  if (!root) return;
  var battles = [
    { id:'chatgpt-vs-claude', cat:'Chat', a:['chatgpt','ChatGPT','Everyday answers, writing, ideas.'], b:['claude','Claude','Long documents, careful writing.'] },
    { id:'midjourney-vs-leonardo', cat:'Images', a:['midjourney','Midjourney','Stylized, cinematic images.'], b:['leonardo','Leonardo AI','Game art and product visuals.'] },
    { id:'runway-vs-capcut', cat:'Video', a:['runway','Runway','AI video editing and generation.'], b:['capcut','CapCut','Fast social video, templates, captions.'] },
    { id:'elevenlabs-vs-canva', cat:'Make money', a:['elevenlabs','ElevenLabs','AI voiceovers people sell.'], b:['canva','Canva','Designs, posts, and products to sell.'] },
    { id:'suno-vs-udio', cat:'Music', a:['suno','Suno','Full songs from a prompt.'], b:['udio','Udio','Songs with more control.'] }
  ];
  var voter = localStorage.getItem('af_battle_voter');
  if (!voter) { voter = (crypto.randomUUID ? crypto.randomUUID() : 'v' + Date.now() + Math.random().toString(36).slice(2)); localStorage.setItem('af_battle_voter', voter); }
  var i = 0, picks = [], counts = null, voted = {};
  try { voted = JSON.parse(localStorage.getItem('af_battle_voted') || '{}'); } catch (e) {}
  var arena = root.querySelector('[data-battle-arena]'), meta = root.querySelector('[data-battle-meta]'), result = root.querySelector('[data-battle-result]');

  function esc(s){ return s.replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function pctLine(b) {
    if (!counts || !counts[b.id] || !counts[b.id].total) return '';
    var c = counts[b.id];
    return '<p style="margin:12px 0 0;color:#2DD4BF;font-weight:700;text-align:center">' +
      esc(b.a[1]) + ' ' + Math.round(100*c[b.a[0]]/c.total) + '% · ' + esc(b.b[1]) + ' ' + Math.round(100*c[b.b[0]]/c.total) + '% · ' + c.total + (c.total===1?' vote':' votes') + '</p>';
  }
  function card(b, t) {
    return '<button type="button" data-pick="' + t[0] + '" data-name="' + esc(t[1]) + '" style="flex:1;min-width:0;text-align:left;background:#04211D;color:#F4F1EA;border:2px solid rgba(20,184,166,.65);border-radius:2px;padding:clamp(14px,4vw,20px);cursor:pointer;font:inherit">' +
      '<span style="display:block;color:#2DD4BF;font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase">' + esc(b.cat) + '</span>' +
      '<span style="display:block;font-size:clamp(18px,5.4vw,26px);font-weight:800;margin:6px 0;line-height:1.05;overflow-wrap:anywhere">' + esc(t[1]) + '</span>' +
      '<span style="display:block;color:#A8A294;font-size:14px;line-height:1.45">' + esc(t[2]) + '</span></button>';
  }
  function render() {
    if (i >= battles.length) { arena.innerHTML=''; meta.textContent='Done'; showResult(); return; }
    var b = battles[i];
    meta.textContent = 'Battle ' + (i+1) + ' of ' + battles.length + ' · Streak: ' + picks.length;
    arena.innerHTML = '<div style="display:flex;gap:12px;align-items:stretch">' + card(b,b.a) +
      '<div style="align-self:center;background:#14B8A6;color:#021512;font-weight:900;letter-spacing:.08em;padding:6px 4px;border-radius:2px">VS</div>' + card(b,b.b) + '</div>' +
      (voted[b.id] ? pctLine(b) : '');
    arena.querySelectorAll('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () { pick(b, btn.getAttribute('data-pick'), btn.getAttribute('data-name')); });
    });
  }
  function pick(b, choice, name) {
    picks.push(name);
    if (!voted[b.id]) {
      voted[b.id] = choice;
      localStorage.setItem('af_battle_voted', JSON.stringify(voted));
      fetch('/api/battle', { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ battle:b.id, choice:choice, voter:voter }) })
        .then(function(r){ return r.json(); })
        .then(function(d){ if (d && d.counts) { counts = d.counts; if (i < battles.length) render(); } })
        .catch(function(){});
    }
    i++; render();
  }
  function showResult() {
    var text = 'My AI Tool Battle picks: ' + picks.join(' · ') + ' — play at ai-framework.io';
    result.hidden = false;
    result.innerHTML = '<b>Your winners:</b> ' + esc(picks.join(' · ')) +
      '<div style="margin-top:12px"><button type="button" data-copy style="background:#14B8A6;color:#021512;border:0;border-radius:2px;padding:12px 18px;font-weight:800;cursor:pointer">Copy my picks to share</button> ' +
      '<button type="button" data-again style="background:transparent;color:#F4F1EA;border:1px solid rgba(244,241,234,.35);border-radius:2px;padding:12px 18px;font-weight:700;cursor:pointer">Play again</button></div>';
    result.querySelector('[data-copy]').addEventListener('click', function(){ if (navigator.clipboard) navigator.clipboard.writeText(text); this.textContent='Copied'; });
    result.querySelector('[data-again]').addEventListener('click', function(){ i=0; picks=[]; result.hidden=true; render(); });
  }
  fetch('/api/battle').then(function(r){ return r.json(); }).then(function(d){ if (d && d.counts) counts=d.counts; render(); }).catch(render);
  render();
})();
