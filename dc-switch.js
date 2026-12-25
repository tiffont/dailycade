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
  const DF=HERE==='dropface',MK=HERE==='market'; // Dropface's pages use their own modal markup
  const hidden=()=>{try{const h=JSON.parse(localStorage.getItem('dc.hidden')||'null');if(Array.isArray(h))return h}catch(e){}return['spiral','frames','rings']};
  const live=()=>{const h=hidden();return ALL.filter(([id])=>id===HERE||!h.includes(id))};
  const st=id=>{try{return window.DCStreak?DCStreak.get(id):{}}catch(e){return{}}};
  const track=n=>{try{window.DCTrack&&DCTrack(HERE,n)}catch(e){}};
  const MARK=()=>'<svg viewBox="0 0 53 69" aria-hidden="true" fill="currentColor"><path d="M4.03865 58.5444L28.7422 58.4145C32.5052 58.5538 35.6995 56.1602 36.9927 53.1536C37.5344 51.894 37.6625 50.7215 37.359 49.7708C37.3251 49.1516 37.1874 48.5274 36.9324 47.9231L32.7664 38.051L40.2475 38.07C50.5051 38.3367 55.1171 45.5211 51.5191 53.6912C48.1059 61.8232 37.5355 68.4919 27.3734 68.0026L0 67.9357L4.03865 58.5444Z"/><path d="M24.7505 47.5023L8.75173 47.5868L12.8741 38.0031L20.749 38.0218L24.7505 47.5023Z"/><path d="M16.5587 0.738192C8.75457 3.285 4.48766 11.6712 7.02349 19.4788C9.55916 27.2863 17.9392 31.5651 25.7505 29.0404C33.5774 26.5107 37.8665 18.1101 35.3257 10.2869C32.785 2.4635 24.3783 -1.8137 16.5587 0.738192Z"/></svg>'; // the Dailycade logo, for Back to Dailycade
  const CHEV='<svg class="gchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const FLAME='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4 0 7-2.7 7-6.6 0-3.6-2.4-5.9-4.1-8.3-.5 2-1.6 3.2-2.9 3.7.3-3.4-1.1-6.4-4-8.8.2 3.2-1.4 5.4-3 7.6C3.9 11.2 5 13 5 15.4 5 19.3 8 22 12 22z"/></svg>';
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const COIN='<svg class="gcoin" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="dccF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9deba8"/><stop offset=".3" stop-color="#f2c14e"/><stop offset=".55" stop-color="#ff8ad8"/><stop offset=".8" stop-color="#c49bff"/><stop offset="1" stop-color="#7cc8ff"/></linearGradient><linearGradient id="dccE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9a5c"/><stop offset=".5" stop-color="#b0567f"/><stop offset="1" stop-color="#4a5fb0"/></linearGradient></defs><g transform="rotate(-14 20 20)"><ellipse cx="23" cy="20" rx="11" ry="16" fill="url(#dccE)"/><rect x="18" y="4" width="5" height="32" fill="url(#dccE)"/><ellipse cx="18" cy="20" rx="11" ry="16" fill="url(#dccF)"/><g transform="translate(6.53 2.93) scale(.956 1.422)" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></g><ellipse cx="14" cy="12" rx="3" ry="5" fill="rgba(255,255,255,.35)" transform="rotate(-20 14 12)"/></g></svg>';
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
  .dcsw-list{gap:10px}
  .dcsw-row{padding:16px 16px 16px 14px;gap:14px}
  .dcsw-ico{width:40px;height:40px}.dcsw-ico img{width:31px;top:4px}
  .dcsw-mid{gap:3px}
  .dcsw-play{flex:none;padding:6px 12px;border-radius:999px;background:#fff;color:#0d0d0d;font-size:.78rem;font-weight:800}
  .dcsw-row.here .dcsw-play{background:rgba(255,255,255,.14);color:#fff}
  /* tokens and the market, like the account menu's card */
  #gamesm .gtok{display:flex;align-items:center;gap:12px;padding:14px;border-radius:12px;background:#f4f4f2;color:#0d0d0d} /* light on the dark page */
  #gamesm .gtok[hidden]{display:none}
  #gamesm .gtok svg.gcoin{width:38px;height:38px;flex:none}
  #gamesm .gtok svg.gbell{width:38px;height:38px;flex:none}
  #gamesm .gtok .gtt{display:flex;flex-direction:column;gap:2px;line-height:1.1;min-width:0}
  #gamesm .gtok .gtn{display:flex;align-items:baseline;gap:6px;color:#4a4f4d;font-size:13px}
  #gamesm .gtok .gtn b{font-weight:800;font-size:28px;letter-spacing:-.02em;color:#0d0d0d;font-variant-numeric:tabular-nums}
  #gamesm .gtok small{font-size:12.5px;color:#666}
  #gamesm .gtok button{all:unset;cursor:pointer;margin-left:auto;flex:none;white-space:nowrap;font-weight:700;font-size:14px;display:inline-flex;align-items:center;gap:4px;padding:7px 12px;border-radius:999px;background:#9deba8;color:#0b2a12}
  #gamesm .gtok button.gold{background:#f2b632;color:#3a2600}
  #gamesm .gtok button svg{width:14px;height:14px}
  #gamesm .gtok button:focus-visible{outline:2px solid #0d0d0d;outline-offset:2px}
  #gamesm .ghome{position:relative;display:flex;align-items:center;justify-content:center;gap:10px}
  #gamesm .ghome svg{width:17px;height:22px}
  /* on the market page, which has none of the games' own sheet styles */
  #gamesm.mk{border:0;padding:0;color:var(--fg);background:var(--bg);border-radius:12px;width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 48px);overflow:auto;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  #gamesm.mk::backdrop{background:rgba(0,0,0,.65)}
  #gamesm.mk .shead{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:16px 16px 10px 24px;background:var(--bg)}
  #gamesm.mk .shead h2{flex:1;min-width:0;margin:0;font:400 1.15rem/1.05 var(--font-display);text-transform:uppercase;letter-spacing:.01em;white-space:nowrap}
  #gamesm.mk .sbtn{flex:none;width:50px;height:50px;border:0;border-radius:50%;background:#1c1c1c;color:var(--fg);display:grid;place-items:center;cursor:pointer;padding:0}
  #gamesm.mk .sbtn svg{width:22px;height:22px}
  #gamesm.mk .sbody{display:flex;flex-direction:column;gap:28px;padding:20px 24px 24px}
  #gamesm.mk .ghome{width:100%;height:60px;border:0;border-radius:6px;background:#fff;color:#0b0b0b;font:600 1.05rem/1 var(--font-body);box-shadow:0 4px 0 #9a9a9a;cursor:pointer}
  #gamesm.mk .ghome:active{transform:translateY(3px);box-shadow:0 1px 0 #9a9a9a}
  @keyframes dcswUp{from{transform:translateY(100%)}to{transform:none}}@keyframes dcswDown{to{transform:translateY(100%)}}
  @media (max-width:600px){#gamesm.mk{width:100%;max-width:none;height:100dvh;max-height:100dvh;margin:0;border-radius:0;box-shadow:none}
    #gamesm.mk .shead{padding-top:calc(env(safe-area-inset-top,0px) + 16px)}#gamesm.mk .sbody{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}
    #gamesm.mk[open]{animation:dcswUp .32s cubic-bezier(.2,.8,.2,1)}#gamesm.mk[open].closing{animation:dcswDown .26s cubic-bezier(.4,0,1,1) forwards}}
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
      +'<span class="dcsw-mid"><b>'+name+(!here&&NEW.includes(id)&&!tried(id)?'<span class="dcsw-new">NEW</span>':'')+'</b>'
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
    const body='<div class="gtok" id="gmTok" hidden></div><p class="gleft" id="gmLeft"></p><div class="dcsw-list" id="gmList"></div><button class="'+(DF?'drop sumprac white':'drop go2 white')+' ghome" type="button" id="gmHome">'+MARK()+'<span>Back to Dailycade</span></button>';
    if(DF){d.className='modal dfm';d.innerHTML='<div class="mhead"><h2 id="gmT" tabindex="-1" autofocus>Dailycade</h2><button class="x" type="button" aria-label="Close">'+X+'</button></div><div class="howbody">'+body+'</div>'}
    else{d.className=MK?'mk':'modal sumv';d.innerHTML='<div class="shead"><h2 id="gmT" tabindex="-1" autofocus>Dailycade</h2><button class="sbtn x" type="button" aria-label="Close">'+X+'</button></div><div class="sbody">'+body+'</div>'}
    document.body.appendChild(d);slideClose(d);
    d.querySelector('.x').onclick=()=>d.close();
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
    d.querySelector('#gmHome').onclick=()=>{track('switch_home');d.close();go('/')};
    d.querySelector('#gmTok').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;d.close();
      if(b.dataset.a==='chest'){window.DCTokens&&DCTokens.openChest();return}
      if(b.dataset.a==='updates'){track('switch_updates');go('/updates');return}track('switch_market');try{sessionStorage.setItem('dc.crton','1')}catch(e){}go('/market')});
    return dlg=d;
  }
  function paint(d){
    const L=live(),done=L.filter(([id])=>st(id).today).length,left=L.length-done;
    d.querySelector('#gmLeft').innerHTML=(!done?'<span><b>'+L.length+' daily challenges</b> today</span>':left?'<span><b>'+done+' of '+L.length+'</b> daily challenges done today</span>':'<span><b>All '+L.length+' daily challenges</b> done today</span>') /* what's done, like the bar */
      +'<span class="gbar" role="progressbar" aria-valuemin="0" aria-valuemax="'+L.length+'" aria-valuenow="'+done+'"><i style="width:'+(done/L.length*100)+'%;--full:'+(done?L.length/done*100:100)+'%"></i></span>';
    {const t=d.querySelector('#gmTok'),ARR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
     if(MK){t.hidden=false;t.innerHTML='<svg class="gbell" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="dcbF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9deba8"/><stop offset=".3" stop-color="#f2c14e"/><stop offset=".55" stop-color="#ff8ad8"/><stop offset=".8" stop-color="#c49bff"/><stop offset="1" stop-color="#7cc8ff"/></linearGradient><linearGradient id="dcbE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9a5c"/><stop offset=".5" stop-color="#b0567f"/><stop offset="1" stop-color="#4a5fb0"/></linearGradient></defs><g transform="rotate(-12 20 21)"><circle cx="22.4" cy="33.4" r="3.2" fill="url(#dcbE)"/><path transform="translate(2.4 .9)" d="M20 6.5c-6.6 0-10.2 5-10.2 11.2 0 6.1-1.6 9.1-4.3 11.6h29c-2.7-2.5-4.3-5.5-4.3-11.6C30.2 11.5 26.6 6.5 20 6.5z" fill="url(#dcbE)"/><ellipse cx="22.4" cy="30.2" rx="14.5" ry="2.9" fill="url(#dcbE)"/><circle cx="21.2" cy="5.6" r="2.4" fill="url(#dcbE)"/><circle cx="20" cy="5.2" r="2.2" fill="url(#dcbF)"/><path d="M20 6.5c-6.6 0-10.2 5-10.2 11.2 0 6.1-1.6 9.1-4.3 11.6h29c-2.7-2.5-4.3-5.5-4.3-11.6C30.2 11.5 26.6 6.5 20 6.5z" fill="url(#dcbF)"/><ellipse cx="20" cy="29.3" rx="14.5" ry="2.4" fill="url(#dcbF)"/><path d="M5.8 29.3c3 1.6 8 2.4 14.2 2.4s11.2-.8 14.2-2.4" fill="none" stroke="rgba(0,0,0,.18)" stroke-width=".9"/><ellipse cx="14.6" cy="13.6" rx="2.4" ry="5.2" fill="rgba(255,255,255,.4)" transform="rotate(18 14.6 13.6)"/></g></svg><span class="gtt"><span class="gtn" style="color:#0d0d0d;font-weight:800;font-size:17px">What\'s new</span><small>Latest news</small></span><button type="button" data-a="updates">See updates'+ARR+'</button>'}
     else{const T=window.DCTokens,on=!!(T&&T.on&&T.on());t.hidden=!on;
      if(on){const s=(T.state&&T.state())||{},chest=!!(T.hasChest&&T.hasChest());
        t.innerHTML=COIN+(s.guest||s.balance==null?'<span class="gtt"><span class="gtn" style="color:#0d0d0d;font-weight:800;font-size:17px">Market</span><small>Earn tokens daily</small></span>'
          :'<span class="gtt"><span class="gtn"><b>'+Number(s.balance||0).toLocaleString('en-US')+'</b>tokens</span>'+(chest?'<small>Your chest is ready</small>':'')+'</span>')
          +(chest?'<button type="button" class="gold" data-a="chest">Open chest'+ARR+'</button>':'<button type="button" data-a="market">Go to market'+ARR+'</button>')}}}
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
