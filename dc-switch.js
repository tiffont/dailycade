/* Game switcher: the Dailycade button in a game (#siteBtn, or Dropface's menu logo) opens a "Dailycade" page in the
   game's own full-page style, listing every live game with its streak and today's status, how many dailies are left,
   and a way back to the website. Jump straight from game to game without going home first.
   Also: "Next up" on the game's summary, pointing at a daily not played yet today.
   Live games: the homepage's own list (localStorage dc.hidden, written by index.html).
   Tracking (DCTrack): switch_open, switch_go, switch_home, nextup_go. */
(function(){
  const ALL=[
    ['gambit','Gambit','Throw cards. Combine powers. Survive the fall.','#9deba8'],
    ['dropface','Dropface','Ten levels, three drops. Call where it lands.','#c49bff'],
    ['slice','Slice','Things fly at you. Cut them in half, perfectly.','#ff8ad8'],
    ['trace','Trace','Ten shapes. Stay on the line. Build your pile.','#f2c14e'],
    ['spiral','Spiral','Ten throws, one target. Throw the perfect spiral.','#5fc9f3'],
    ['frames','Frames','One lane, ten pins. Knock them all down.','#ff9f5a'],
    ['rings','Rings','Ten balls, six rings. Make them count.','#3fd4c0']];
  const NEW=['trace','spiral','frames','rings']; // the newest games: tagged "New" for each player until they've played it
  const tried=id=>{const s=st(id);if((s.best||0)>0||s.today)return true;try{return localStorage.getItem('dc.coach.'+id)==='1'}catch(e){return false}}; // finished a daily, or started a game (the guided round is seen on the first play)
  const HERE=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
  const DF=HERE==='dropface'; // Dropface's pages use their own modal markup
  const hidden=()=>{try{const h=JSON.parse(localStorage.getItem('dc.hidden')||'null');if(Array.isArray(h))return h}catch(e){}return['spiral','frames','rings']};
  const live=()=>{const h=hidden();return ALL.filter(([id])=>id===HERE||!h.includes(id))};
  const st=id=>{try{return window.DCStreak?DCStreak.get(id):{}}catch(e){return{}}};
  const track=n=>{try{window.DCTrack&&DCTrack(HERE,n)}catch(e){}};
  const MARK=()=>'<svg viewBox="0 0 53 69" aria-hidden="true" fill="currentColor"><path d="M4.03865 58.5444L28.7422 58.4145C32.5052 58.5538 35.6995 56.1602 36.9927 53.1536C37.5344 51.894 37.6625 50.7215 37.359 49.7708C37.3251 49.1516 37.1874 48.5274 36.9324 47.9231L32.7664 38.051L40.2475 38.07C50.5051 38.3367 55.1171 45.5211 51.5191 53.6912C48.1059 61.8232 37.5355 68.4919 27.3734 68.0026L0 67.9357L4.03865 58.5444Z"/><path d="M24.7505 47.5023L8.75173 47.5868L12.8741 38.0031L20.749 38.0218L24.7505 47.5023Z"/><path d="M16.5587 0.738192C8.75457 3.285 4.48766 11.6712 7.02349 19.4788C9.55916 27.2863 17.9392 31.5651 25.7505 29.0404C33.5774 26.5107 37.8665 18.1101 35.3257 10.2869C32.785 2.4635 24.3783 -1.8137 16.5587 0.738192Z"/></svg>'; // the Dailycade logo, for Back to Dailycade
  const CHEV='<svg class="gchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const FLAME='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4 0 7-2.7 7-6.6 0-3.6-2.4-5.9-4.1-8.3-.5 2-1.6 3.2-2.9 3.7.3-3.4-1.1-6.4-4-8.8.2 3.2-1.4 5.4-3 7.6C3.9 11.2 5 13 5 15.4 5 19.3 8 22 12 22z"/></svg>';
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const css=`
  #gamesm.sumv{background:var(--bg);width:min(440px,calc(var(--appw) - 32px));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  @media (max-width:600px){#gamesm.sumv{width:100%;max-width:none;height:100dvh;max-height:100dvh;margin:0;border-radius:0;box-shadow:none}
    #gamesm .shead{padding-top:calc(env(safe-area-inset-top,0px) + 16px)}#gamesm .sbody{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}}
  @media (min-width:600px) and (min-aspect-ratio:4/5){#gamesm.sumv{width:var(--appw);max-width:none;height:var(--apph);max-height:var(--apph);margin:auto;border-radius:16px;box-shadow:none}}
  #gamesm .gleft{display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin:0 0 -4px;color:rgba(255,255,255,.7);font-size:.95rem;line-height:1.4}
  #gamesm .gleft b{color:#fff}
  #gamesm .gbar{position:relative;width:100%;height:5.33px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden} /* today's dailies done, as a share of the bar */
  #gamesm .gbar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:#9deba8;border-radius:3px;transition:width .4s ease}
  .dcsw-list{display:flex;flex-direction:column;gap:10px}
  .dcsw-row{display:flex;align-items:center;gap:14px;padding:12px 14px 12px 12px;border-radius:16px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);color:#fff;text-decoration:none;-webkit-tap-highlight-color:transparent;transition:background .15s}
  a.dcsw-row:hover,a.dcsw-row:focus-visible{background:rgba(255,255,255,.09)}
  a.dcsw-row:active{transform:scale(.99)}
  .dcsw-ico{position:relative;flex:none;width:45px;height:45px;border-radius:50%;background:var(--c);overflow:hidden}
  .dcsw-ico img{position:absolute;left:50%;top:5px;width:35px;height:auto;transform:translateX(-50%) rotate(-6deg)}
  .dcsw-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
  .dcsw-mid b{display:flex;align-items:center;gap:8px;font-family:var(--font-wide,inherit);font-stretch:125%;font-weight:800;font-size:1rem;letter-spacing:.01em;text-transform:uppercase}
  .dcsw-new{padding:2px 7px;border-radius:999px;background:#9deba8;color:#000;font-family:system-ui,sans-serif;font-stretch:100%;font-size:.65rem;font-weight:800;letter-spacing:.04em}
  .dcsw-sub{color:rgba(255,255,255,.6);font-size:.85rem;line-height:1.35}
  .dcsw-stk{display:flex;align-items:center;gap:5px;color:rgba(255,255,255,.6);font-size:.85rem;font-weight:600}
  .dcsw-stk svg{width:15px;height:15px;flex:none}
  .dcsw-stk.hot{color:#ff9f5a}
  .dcsw-st{flex:none;display:flex;align-items:center;gap:6px;font-size:.8rem;font-weight:700;color:rgba(255,255,255,.75);white-space:nowrap}
  .dcsw-st.done{color:#9deba8}
  .dcsw-st svg{width:16px;height:16px}
  #gamesm .ghome{position:relative;display:flex;align-items:center;justify-content:center;gap:10px}
  #gamesm .ghome svg{width:17px;height:22px}
  .dcsw-next{display:flex;flex-direction:column;gap:10px;margin-top:4px}
  .dcsw-next h4{margin:0;color:#9deba8;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
  #gamesm.dfm .howbody{display:flex;flex-direction:column;gap:16px}
  #gamesm.dfm .ghome{width:100%}`;
  let styled=false;const style=()=>{if(styled)return;styled=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)};
  const go=(url,game)=>{if(game)try{sessionStorage.setItem('dc.crton','1')}catch(e){} // the next game opens with the CRT turning on, as from the homepage
    if(window.DCCrt)DCCrt.off(url);else location.href=url};

  // one game's row: picture, name (+ New), its streak, today's score
  function row(g,onGo){
    const [id,name,,c]=g,s=st(id);
    const el=document.createElement('a');el.className='dcsw-row';el.href='/'+id;
    el.addEventListener('click',e=>{e.preventDefault();onGo(id)});
    const streak=s.cur?(s.cur===1?'1 day':s.cur+' days')+(s.best>s.cur?' · best '+s.best:''):s.best?'No streak · best '+s.best:'No streak · play first game'; // every row shows the streak, like the homepage's
    el.innerHTML='<span class="dcsw-ico" style="--c:'+c+'"><img src="handheld-'+id+'.webp" alt="" loading="lazy"></span>'
      +'<span class="dcsw-mid"><b>'+name+(NEW.includes(id)&&!tried(id)?'<span class="dcsw-new">NEW</span>':'')+'</b>'
      +'<span class="dcsw-stk'+(s.cur?' hot':'')+'">'+FLAME+'<span>'+streak+'</span></span></span>'
      +'<span class="dcsw-st'+(s.today?' done':'')+'">'+(s.today?(s.score!=null?Number(s.score).toLocaleString('en-US'):'Done')+' today':'')+CHEV+'</span>';
    return el;
  }
  // phones: the page slides back down when it closes, like the game's other sheets
  const slideClose=d=>{const sheet=matchMedia('(max-width:600px)'),still=matchMedia('(prefers-reduced-motion: reduce)'),real=HTMLDialogElement.prototype.close.bind(d);
    d.close=rv=>{if(!d.open||d.classList.contains('closing'))return;if(!sheet.matches||still.matches)return real(rv);
      d.classList.add('closing');let done=false;const fin=()=>{if(done)return;done=true;d.classList.remove('closing');real(rv)};
      d.addEventListener('animationend',e=>{if(e.target===d)fin()},{once:true});setTimeout(fin,320)};
    d.addEventListener('cancel',e=>{if(sheet.matches&&!still.matches){e.preventDefault();d.close()}})};

  let dlg=null;
  function build(){
    if(dlg)return dlg;style();
    const d=document.createElement('dialog');d.id='gamesm';d.setAttribute('aria-labelledby','gmT');
    const body='<p class="gleft" id="gmLeft"></p><div class="dcsw-list" id="gmList"></div><button class="'+(DF?'drop sumprac white':'drop go2 white')+' ghome" type="button" id="gmHome">'+MARK()+'<span>Back to Dailycade</span></button>';
    if(DF){d.className='modal dfm';d.innerHTML='<div class="mhead"><h2 id="gmT" tabindex="-1" autofocus>Games</h2><button class="x" type="button" aria-label="Close">×</button></div><div class="howbody">'+body+'</div>'}
    else{d.className='modal sumv';d.innerHTML='<div class="shead"><h2 id="gmT" tabindex="-1" autofocus>Games</h2><button class="sbtn x" type="button" aria-label="Close">'+X+'</button></div><div class="sbody">'+body+'</div>'}
    document.body.appendChild(d);slideClose(d);
    d.querySelector('.x').onclick=()=>d.close();
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
    d.querySelector('#gmHome').onclick=()=>{track('switch_home');d.close();go('/')};
    return dlg=d;
  }
  function paint(d){
    const L=live(),done=L.filter(([id])=>st(id).today).length,left=L.length-done;
    d.querySelector('#gmLeft').innerHTML=(left?'<span><b>'+left+' of '+L.length+'</b> dailies left today</span>':'<span><b>All '+L.length+' dailies</b> done today</span>')
      +'<span class="gbar" role="progressbar" aria-valuemin="0" aria-valuemax="'+L.length+'" aria-valuenow="'+done+'"><i style="width:'+(done/L.length*100)+'%"></i></span>';
    const list=d.querySelector('#gmList');list.innerHTML='';
    L.forEach(g=>list.appendChild(row(g,id=>{d.close();if(id===HERE)return;track('switch_go');go('/'+id,true)}))); // the game you're in just closes the page
  }
  function open(){const d=build();paint(d);track('switch_open');try{d.showModal()}catch(e){d.setAttribute('open','')}}
  // the Dailycade button opens the switcher instead of leaving for the website (window capture: before the CRT's own link handler)
  window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#siteBtn,.hnav a[href="/"]');if(!b||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    e.preventDefault();e.stopImmediatePropagation();open()},true);

  // "Next up" on the summary: the next live game (in homepage order, after this one) whose daily isn't done today
  function nextUp(){
    const L=live(),i=L.findIndex(([id])=>id===HERE);
    for(let k=1;k<=L.length;k++){const g=L[(i+k)%L.length];if(g[0]!==HERE&&!st(g[0]).today)return g}
    return null;
  }
  function addNext(sum){
    const host=sum.querySelector(DF?'#sumBody':'.sbody');if(!host)return;
    host.querySelectorAll('.dcsw-next').forEach(n=>n.remove());
    const g=nextUp();if(!g)return;style();
    const box=document.createElement('div');box.className='dcsw-next';box.innerHTML='<h4>Next up</h4>';
    box.appendChild(row(g,id=>{track('nextup_go');go('/'+id,true)}));host.appendChild(box);
  }
  const watch=()=>{const sum=document.getElementById(DF?'sumModal':'over');if(!sum)return;
    let was=sum.open;new MutationObserver(()=>{if(sum.open&&!was)setTimeout(()=>addNext(sum),60);was=sum.open}).observe(sum,{attributes:true,attributeFilter:['open']});
    if(DF)new MutationObserver(()=>{if(sum.open&&!sum.querySelector('.dcsw-next'))addNext(sum)}).observe(document.getElementById('sumBody')||sum,{childList:true})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();

  window.DCSwitch={open};
})();
