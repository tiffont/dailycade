/* Game switcher: the Dailycade button in a game's top bar (#siteBtn) opens a "Dailycade" page in the game's own
   full-page style (like How to play / Leaderboard), listing every live game with today's status, plus a way back
   to the website. Jump straight from game to game without going home first.
   Live games: the homepage's own list (localStorage dc.hidden, written by index.html); new games stay hidden until set live. */
(function(){
  const ALL=[
    ['gambit','Gambit','Throw cards. Combine powers. Survive the fall.','#9deba8'],
    ['dropface','Dropface','Ten levels, three drops. Call where it lands.','#c49bff'],
    ['slice','Slice','Things fly at you. Cut them in half, perfectly.','#ff8ad8'],
    ['trace','Trace','Ten shapes. Stay on the line. Build your pile.','#f2c14e'],
    ['spiral','Spiral','Ten throws, one target. Throw the perfect spiral.','#5fc9f3'],
    ['frames','Frames','One lane, ten pins. Knock them all down.','#ff9f5a'],
    ['rings','Rings','Ten balls, six rings. Make them count.','#3fd4c0']];
  const HERE=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
  const hidden=()=>{try{const h=JSON.parse(localStorage.getItem('dc.hidden')||'null');if(Array.isArray(h))return h}catch(e){}return['spiral','frames','rings']};
  const MARK=()=>{const m=document.querySelector('#siteBtn svg');return m?m.outerHTML:''}; // the Dailycade mark, as the game's own button draws it
  const CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const css=`
  #gamesm.sumv{background:var(--bg);width:min(440px,calc(var(--appw) - 32px));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  @media (max-width:600px){#gamesm.sumv{width:100%;max-width:none;height:100dvh;max-height:100dvh;margin:0;border-radius:0;box-shadow:none}
    #gamesm .shead{padding-top:calc(env(safe-area-inset-top,0px) + 16px)}#gamesm .sbody{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}}
  @media (min-width:600px) and (min-aspect-ratio:4/5){#gamesm.sumv{width:var(--appw);max-width:none;height:var(--apph);max-height:var(--apph);margin:auto;border-radius:16px;box-shadow:none}}
  #gamesm .gsub{margin:0;color:var(--muted,rgba(255,255,255,.6));font-size:.95rem;line-height:1.4}
  #gamesm .glist{display:flex;flex-direction:column;gap:10px}
  #gamesm .grow{display:flex;align-items:center;gap:14px;padding:12px 14px 12px 12px;border-radius:16px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);color:#fff;text-decoration:none;-webkit-tap-highlight-color:transparent;transition:background .15s}
  #gamesm a.grow:hover,#gamesm a.grow:focus-visible{background:rgba(255,255,255,.09)}
  #gamesm a.grow:active{transform:scale(.99)}
  #gamesm .gico{position:relative;flex:none;width:56px;height:56px;border-radius:50%;background:var(--c);overflow:hidden}
  #gamesm .gico img{position:absolute;left:50%;top:6px;width:44px;height:auto;transform:translateX(-50%) rotate(-6deg)}
  #gamesm .gmid{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
  #gamesm .gmid b{font-family:var(--font-wide,inherit);font-stretch:125%;font-weight:800;font-size:1rem;letter-spacing:.01em;text-transform:uppercase}
  #gamesm .gmid span{color:var(--muted,rgba(255,255,255,.6));font-size:.85rem;line-height:1.35}
  #gamesm .gst{flex:none;display:flex;align-items:center;gap:6px;font-size:.8rem;font-weight:700;color:rgba(255,255,255,.75);white-space:nowrap}
  #gamesm .gst.done{color:#9deba8}
  #gamesm .gst svg{width:16px;height:16px}
  #gamesm .ghome{position:relative;display:flex;align-items:center;justify-content:center;gap:10px}
  #gamesm .ghome svg{width:17px;height:22px}`;
  let built=false;
  const go=(url,game)=>{if(game)try{sessionStorage.setItem('dc.crton','1')}catch(e){} // the next game opens with the CRT turning on, as from the homepage
    if(window.DCCrt)DCCrt.off(url);else location.href=url};
  function build(){
    if(built)return document.getElementById('gamesm');built=true;
    const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    const d=document.createElement('dialog');d.className='modal sumv';d.id='gamesm';d.setAttribute('aria-labelledby','gmT');
    d.innerHTML='<div class="shead"><h2 id="gmT" tabindex="-1" autofocus>Dailycade</h2><button class="sbtn" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'
      +'<div class="sbody"><p class="gsub">Jump to another game. Your progress here is saved.</p><div class="glist" id="gmList"></div>'
      +'<button class="drop go2 white ghome" type="button" id="gmHome">'+MARK()+'<span>Back to Dailycade</span></button></div>';
    document.body.appendChild(d);
    // on phones it slides back down when it closes (the X, Escape, tapping outside, picking a game), like the game's other sheets
    {const sheet=matchMedia('(max-width:600px)'),still=matchMedia('(prefers-reduced-motion: reduce)'),real=HTMLDialogElement.prototype.close.bind(d);
      d.close=rv=>{if(!d.open||d.classList.contains('closing'))return;if(!sheet.matches||still.matches)return real(rv);
        d.classList.add('closing');let done=false;const fin=()=>{if(done)return;done=true;d.classList.remove('closing');real(rv)};
        d.addEventListener('animationend',e=>{if(e.target===d)fin()},{once:true});setTimeout(fin,320)};
      d.addEventListener('cancel',e=>{if(sheet.matches&&!still.matches){e.preventDefault();d.close()}})}
    d.querySelector('.sbtn').onclick=()=>d.close();
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
    d.querySelector('#gmHome').onclick=()=>{d.close();go('/')};
    return d;
  }
  function paint(d){
    const hid=hidden(),list=d.querySelector('#gmList');list.innerHTML='';
    ALL.filter(([id])=>id===HERE||!hid.includes(id)).forEach(([id,name,tag,c])=>{
      const here=id===HERE,s=window.DCStreak?DCStreak.get(id):{};
      const el=document.createElement('a');el.className='grow';el.href='/'+id;
      el.addEventListener('click',e=>{e.preventDefault();d.close();if(!here)go('/'+id,true)}); // the game you're in just closes the page
      const status=s.today?(s.score!=null?Number(s.score).toLocaleString('en-US'):'Done')+' today':'';
      el.innerHTML='<span class="gico" style="--c:'+c+'"><img src="handheld-'+id+'.webp" alt="" loading="lazy"></span>'
        +'<span class="gmid"><b>'+name+'</b><span>'+tag+'</span></span>'
        +'<span class="gst'+(s.today?' done':'')+'">'+status+CHEV+'</span>';
      list.appendChild(el);
    });
  }
  function open(){const d=build();paint(d);try{d.showModal()}catch(e){d.setAttribute('open','')}}
  // the Dailycade button in the game's top bar opens the switcher instead of leaving for the website
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#siteBtn');if(!b)return;e.preventDefault();e.stopImmediatePropagation();try{window.SFX&&SFX.click&&SFX.click()}catch(_){}open()},true);
  window.DCSwitch={open};
})();
