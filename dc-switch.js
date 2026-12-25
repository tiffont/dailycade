/* Game switcher: the Dailycade button in a game (#siteBtn, or Dropface's menu logo) opens a "Dailycade" page in the
   game's own full-page style, listing every live game with its streak and today's status, how many dailies are left,
   and a way back to the website. Jump straight from game to game without going home first.
   Live games: the homepage's own list (localStorage dc.hidden, written by index.html).
   Tracking (DCTrack): switch_open, switch_go, switch_home, switch_market. */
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
  const COIN='<svg class="gcoin" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="dccF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9deba8"/><stop offset=".3" stop-color="#f2c14e"/><stop offset=".55" stop-color="#ff8ad8"/><stop offset=".8" stop-color="#c49bff"/><stop offset="1" stop-color="#7cc8ff"/></linearGradient><linearGradient id="dccE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9a5c"/><stop offset=".5" stop-color="#b0567f"/><stop offset="1" stop-color="#4a5fb0"/></linearGradient></defs><g transform="rotate(-14 20 20)"><ellipse cx="23" cy="20" rx="11" ry="16" fill="url(#dccE)"/><rect x="18" y="4" width="5" height="32" fill="url(#dccE)"/><ellipse cx="18" cy="20" rx="11" ry="16" fill="url(#dccF)"/><ellipse cx="18" cy="20" rx="8.6" ry="12.8" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.1"/><g transform="translate(13.6 12.2) scale(.0235 .031)" fill="#141616"><path d="M28.95 444.12L206.04 443.19C233.02 444.18 255.92 427.05 265.19 405.53C269.07 396.51 269.99 388.12 267.81 381.32C267.57 376.88 266.58 372.41 264.75 368.09L234.89 297.42L288.52 297.56C362.05 299.47 395.11 350.9 369.32 409.38C344.85 467.59 269.08 515.32 196.23 511.82L0 511.34Z"/><path d="M170.26 365.08L62.74 365.68L92.29 297.08L141.57 297.22Z"/><path d="M87.93 5.91C25.41 26.28-8.78 93.37 11.54 155.83C31.85 218.28 98.99 252.51 161.57 232.32C224.27 212.08 258.64 144.88 238.28 82.29C217.93 19.71 150.58-14.51 87.93 5.91Z"/></g><ellipse cx="14" cy="12" rx="3" ry="5" fill="rgba(255,255,255,.35)" transform="rotate(-20 14 12)"/></g></svg>';
  const css=`
  #gamesm.sumv{background:var(--bg);width:min(440px,calc(var(--appw) - 32px));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  @media (max-width:600px){#gamesm.sumv{width:100%;max-width:none;height:100dvh;max-height:100dvh;margin:0;border-radius:0;box-shadow:none}
    #gamesm .shead{padding-top:calc(env(safe-area-inset-top,0px) + 16px)}#gamesm .sbody{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}}
  @media (min-width:600px) and (min-aspect-ratio:4/5){#gamesm.sumv{width:var(--appw);max-width:none;height:var(--apph);max-height:var(--apph);margin:auto;border-radius:12px;box-shadow:none}}
  #gamesm .gleft{display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin:0 0 -4px;color:rgba(255,255,255,.7);font-size:.95rem;line-height:1.4}
  #gamesm .gleft b{color:#fff}
  #gamesm .gbar{position:relative;width:100%;height:5.33px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden} /* today's dailies done, as a share of the bar */
  #gamesm .gbar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,#ff8ad8,#c49bff,#7cc8ff,#9deba8,#f2c14e) left/var(--full,100%) 100% no-repeat;border-radius:3px;transition:width .4s ease} /* the daily challenge colors, spread over the whole bar */
  .dcsw-list{display:flex;flex-direction:column;gap:10px}
  .dcsw-row{display:flex;align-items:center;gap:14px;padding:12px 14px 12px 12px;border-radius:12px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);color:#fff;text-decoration:none;-webkit-tap-highlight-color:transparent;transition:background .15s}
  a.dcsw-row:hover,a.dcsw-row:focus-visible{background:rgba(255,255,255,.09)}
  a.dcsw-row:active{transform:scale(.99)}
  .dcsw-ico{position:relative;flex:none;width:45px;height:45px;border-radius:50%;background:var(--c);overflow:hidden}
  .dcsw-ico img{position:absolute;left:50%;top:5px;width:35px;height:auto;transform:translateX(-50%) rotate(-6deg)}
  .dcsw-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
  .dcsw-mid b{display:flex;align-items:center;gap:8px;font-family:var(--font-wide,inherit);font-stretch:125%;font-weight:800;font-size:14px;letter-spacing:.01em;text-transform:uppercase}
  .dcsw-new{padding:2px 7px;border-radius:999px;background:#9deba8;color:#000;font-family:system-ui,sans-serif;font-stretch:100%;font-size:.65rem;font-weight:800;letter-spacing:.04em}
  .dcsw-sub{color:rgba(255,255,255,.6);font-size:.85rem;line-height:1.35}
  .dcsw-stk{display:flex;align-items:center;gap:5px;color:rgba(255,255,255,.6);font-size:.85rem;font-weight:600}
  .dcsw-stk svg{width:15px;height:15px;flex:none}
  .dcsw-stk.hot{color:#ff9f5a}
  .dcsw-st{flex:none;display:flex;align-items:center;gap:6px;font-size:.8rem;font-weight:700;color:rgba(255,255,255,.75);white-space:nowrap}
  .dcsw-st.done{color:rgba(255,255,255,.75)}
  .dcsw-sc{font-size:1.25rem;font-weight:800;letter-spacing:-.01em;font-variant-numeric:tabular-nums;color:#fff} /* today's score */
  .dcsw-st svg{width:16px;height:16px}
  /* compact rows */
  .dcsw-list{gap:8px}
  .dcsw-row{padding:10px 12px 10px 10px;gap:12px}
  .dcsw-ico{width:40px;height:40px}.dcsw-ico img{width:31px;top:4px}
  .dcsw-mid{gap:3px}
  .dcsw-here{padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.14);color:#fff;font-family:system-ui,sans-serif;font-stretch:100%;font-size:.62rem;font-weight:800;letter-spacing:.04em}
  .dcsw-play{flex:none;padding:6px 12px;border-radius:999px;background:#fff;color:#0d0d0d;font-size:.78rem;font-weight:800}
  .dcsw-row.here .dcsw-play{background:rgba(255,255,255,.14);color:#fff}
  /* where else to go: two tiles at the bottom */
  #gamesm .gnav{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #gamesm .gnav.one{grid-template-columns:1fr}
  #gamesm .gtile{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:12px;padding:14px;border-radius:14px;background:#fff;color:#0d0d0d;-webkit-tap-highlight-color:transparent;transition:transform .12s}
  #gamesm .gtile[hidden]{display:none}
  #gamesm .gtile:active{transform:scale(.98)}
  #gamesm .gtile.dark{background:rgba(255,255,255,.06);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
  #gamesm .gtile .gi{width:34px;height:34px;flex:none;display:grid;place-items:center}
  #gamesm .gtile .gi svg{width:22px;height:28px}
  #gamesm .gtile .gi svg.gcoin{width:34px;height:34px}
  #gamesm .gtile span.gt{display:flex;flex-direction:column;gap:2px;min-width:0}
  #gamesm .gtile b{font-weight:800;font-size:.95rem;line-height:1.1}
  #gamesm .gtile small{font-size:.78rem;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #gamesm .gtile:focus-visible{outline:2px solid #9deba8;outline-offset:2px}
  /* Dropface's version: same spacing as the other games' pages, and the list scrolls under a fixed header */
  #gamesm.dfm[open]{display:flex;flex-direction:column;overflow:hidden}
  #gamesm.dfm .x svg{width:20px;height:20px}
  #gamesm.dfm .mhead{flex:none;padding:16px 16px 10px 24px;border-bottom:0}
  @media (max-width:600px){#gamesm.dfm .mhead{padding-top:calc(16px + env(safe-area-inset-top,0px))}}
  #gamesm.dfm .howbody{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:28px;padding:20px 24px calc(24px + env(safe-area-inset-bottom,0px))}
`;
  let styled=false;const style=()=>{if(styled)return;styled=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)};
  const go=(url,game)=>{if(game)try{sessionStorage.setItem('dc.crton','1')}catch(e){} // the next game opens with the CRT turning on, as from the homepage
    if(window.DCCrt)DCCrt.off(url);else location.href=url};

  // one game's row: picture, name (+ New), its streak, today's score
  function row(g,onGo){
    const [id,name,,c]=g,s=st(id),here=id===HERE;
    const el=document.createElement('a');el.className='dcsw-row'+(here?' here':'');el.href='/'+id;
    el.addEventListener('click',e=>{e.preventDefault();onGo(id)});
    const streak=s.cur?(s.cur===1?'1-day streak':s.cur+'-day streak'):s.best?'Best streak '+s.best:'No streak yet'; // every row shows the streak, like the homepage's
    el.innerHTML='<span class="dcsw-ico" style="--c:'+c+'"><img src="handheld-'+id+'.webp" alt="" loading="lazy"></span>'
      +'<span class="dcsw-mid"><b>'+name+(here?'<span class="dcsw-here">PLAYING</span>':NEW.includes(id)&&!tried(id)?'<span class="dcsw-new">NEW</span>':'')+'</b>'
      +'<span class="dcsw-stk'+(s.cur?' hot':'')+'">'+FLAME+'<span>'+streak+'</span></span></span>'
      +(s.today?'<span class="dcsw-st done"><span class="dcsw-sc">'+(s.score!=null?Number(s.score).toLocaleString('en-US'):'Done')+'</span></span>':'<span class="dcsw-play">'+(here?'Keep playing':'Play')+'</span>');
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
    const body='<p class="gleft" id="gmLeft"></p><div class="dcsw-list" id="gmList"></div><nav class="gnav" id="gmNav" aria-label="More of Dailycade"><button class="gtile" type="button" id="gmMkt" hidden><span class="gi">'+COIN+'</span><span class="gt"><b>Market</b><small id="gmBal">Spend your tokens</small></span></button><button class="gtile dark" type="button" id="gmHome"><span class="gi">'+MARK()+'</span><span class="gt"><b>Dailycade</b><small>Home page</small></span></button></nav>';
    if(DF){d.className='modal dfm';d.innerHTML='<div class="mhead"><h2 id="gmT" tabindex="-1" autofocus>Dailycade Games</h2><button class="x" type="button" aria-label="Close">'+X+'</button></div><div class="howbody">'+body+'</div>'}
    else{d.className='modal sumv';d.innerHTML='<div class="shead"><h2 id="gmT" tabindex="-1" autofocus>Dailycade Games</h2><button class="sbtn x" type="button" aria-label="Close">'+X+'</button></div><div class="sbody">'+body+'</div>'}
    document.body.appendChild(d);slideClose(d);
    d.querySelector('.x').onclick=()=>d.close();
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
    d.querySelector('#gmHome').onclick=()=>{track('switch_home');d.close();go('/')};
    d.querySelector('#gmMkt').onclick=()=>{track('switch_market');d.close();try{sessionStorage.setItem('dc.crton','1')}catch(e){}go('/market')};
    return dlg=d;
  }
  function paint(d){
    const L=live(),done=L.filter(([id])=>st(id).today).length,left=L.length-done;
    d.querySelector('#gmLeft').innerHTML=(!done?'<span><b>'+L.length+' daily challenges</b> today</span>':left?'<span><b>'+done+' of '+L.length+'</b> daily challenges done today</span>':'<span><b>All '+L.length+' daily challenges</b> done today</span>') /* what's done, like the bar */
      +'<span class="gbar" role="progressbar" aria-valuemin="0" aria-valuemax="'+L.length+'" aria-valuenow="'+done+'"><i style="width:'+(done/L.length*100)+'%;--full:'+(done?L.length/done*100:100)+'%"></i></span>';
    {const T=window.DCTokens,on=!!(T&&T.on&&T.on()),s=on&&T.state&&T.state(),m=d.querySelector('#gmMkt');m.hidden=!on;d.querySelector('#gmNav').classList.toggle('one',!on);
      d.querySelector('#gmBal').textContent=s&&!s.guest&&s.balance!=null?Number(s.balance).toLocaleString('en-US')+' tokens':'Spend your tokens'}
    const list=d.querySelector('#gmList');list.innerHTML='';
    L.forEach(g=>list.appendChild(row(g,id=>{d.close();if(id===HERE)return;track('switch_go');go('/'+id,true)}))); // the game you're in just closes the page
  }
  function open(){const d=build();paint(d);track('switch_open');try{d.showModal()}catch(e){d.setAttribute('open','')}}
  // the games' own #siteBtn handlers play their click sound and call DCSwitch.open(); Dropface's menu link is caught here
  // (window capture: before the CRT's own link handler)
  window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.hnav a[href="/"]');if(!b||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    e.preventDefault();e.stopImmediatePropagation();open()},true);

  window.DCSwitch={open};
})();
