/* Dailycade reactions: pick an animated sticker to send with "Challenge a friend", and show it to the friend who opens the link.
   - Sending: a tap on #challengeBtn / #sumChallenge / #sumShareBtn (Dropface's daily summary) first opens the picker; picking (or "Send without one") replays that tap,
     and the game's own share code runs as before. DCReact.tag(url) adds &r=<id> to a /c/ challenge link.
   - Receiving: /c/<game>?…&r=<id> forwards to the game with via=challenge&r=&s=&n=&i=; this shows "XYZ challenged you" with the sticker.
   Stickers live in /react/<id>.svg (animated inside the SVG; kept off link previews so it's a surprise). */
(function(){
  const LIST=[['fire','Too hot'],['crown','Bow down'],['mic','Mic drop'],['gg','GG'],['eyes','Your move'],['trophy','Beat that'],
    ['zap','Zing!'],['lolly','Suck it!'],['luck','Good luck'],['sweat','Sweating?'],['bullseye','Bullseye'],['rocket','Catch me']];
  const LABEL=Object.assign({snail:'Too slow'},Object.fromEntries(LIST)); // snail: links sent before it was swapped for the lollipop
  const src=id=>'/react/'+id+'.svg';
  const GAME=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
  const NAMES={gambit:'Gambit',dropface:'Dropface',slice:'Slice',trace:'Trace',spiral:'Spiral',frames:'Frames',rings:'Rings',snipe:'Snipe'};
  let cur=null, pass=false;

  const css=`
  .dcr{position:fixed;margin:auto;padding:0;border:0;background:transparent;color:#fff;max-width:none;max-height:none;overflow:visible;font-family:inherit}
  .dcr::backdrop{background:rgba(0,0,0,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
  .dcr .dcr-c{position:relative;width:min(400px,calc(100vw - 24px));box-sizing:border-box;padding:22px 20px 20px;border-radius:12px;background:rgba(22,22,22,.92);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 20px 60px rgba(0,0,0,.5)}
  .dcr h3{margin:0 44px 4px 0;font-family:"Archivo",system-ui,sans-serif;font-stretch:125%;font-weight:800;font-size:18px;line-height:1.25}
  .dcr p{margin:0;color:rgba(255,255,255,.62);font-size:15px;line-height:1.4}
  .dcr .dcr-x{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:50%;border:0;padding:0;display:grid;place-items:center;background:rgba(255,255,255,.1);color:rgba(255,255,255,.8);cursor:pointer}
  .dcr .dcr-x svg{width:16px;height:16px}
  .dcr .dcr-c:focus{outline:none}.dcr .dcr-x:focus:not(:focus-visible){outline:none}
  .dcr .dcr-g{display:grid;grid-template-columns:repeat(4,1fr);gap:10px 6px;margin:18px 0 14px}
  .dcr .dcr-t{display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 0;border:0;border-radius:14px;background:none;color:rgba(255,255,255,.85);font:inherit;font-size:12px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .dcr .dcr-t img{width:100%;max-width:68px;aspect-ratio:1;display:block;transition:transform .15s}
  .dcr .dcr-t:hover img,.dcr .dcr-t:focus-visible img{transform:scale(1.08)}
  .dcr .dcr-t:active img{transform:scale(.94)}
  .dcr .dcr-skip{display:block;width:100%;padding:12px;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:rgba(255,255,255,.75);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
  .dcr.dcr-in .dcr-c{text-align:center;padding:40px 22px 22px}
  .dcr.dcr-in .dcr-big{width:120px;height:120px;display:block;margin:0 auto 14px;animation:dcrPop .5s cubic-bezier(.3,1.6,.5,1) both}
  .dcr.dcr-in h3{margin:0 0 6px;font-size:20px}
  .dcr.dcr-in .dcr-s{font-family:"Archivo",system-ui,sans-serif;font-stretch:125%;font-weight:900;font-size:53px;line-height:1.05;color:#9deba8;margin:10px 0 12px}
  .dcr.dcr-in .dcr-go{display:block;width:100%;margin:14px 0 4px;padding:16px;border:0;border-radius:8px;background:#fff;color:#111;font:inherit;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 4px 0 #b9b9b9}
  @keyframes dcrPop{from{transform:scale(.3) rotate(-20deg);opacity:0}}
  .dcrp.sumv{background:var(--bg);width:min(440px,calc(var(--appw,100vw) - 32px));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  .dcrp.sumv .sbody{background:transparent}
  @media (max-width:600px){.dcrp.sumv{width:100%;max-width:none;height:100dvh;max-height:100dvh;margin:0;border-radius:0;box-shadow:none}
    .dcrp .shead{padding-top:calc(env(safe-area-inset-top,0px) + 16px)}.dcrp .sbody{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 24px)}}
  @media (min-width:600px) and (min-aspect-ratio:4/5){.dcrp.sumv{width:var(--appw);max-width:none;height:var(--apph);max-height:var(--apph);margin:auto;border-radius:12px;box-shadow:none}}
  @media (max-width:600px){.dcrp.dfm .mhead{padding-top:calc(16px + env(safe-area-inset-top,0px))}}
  .dcrp .dcrp-p{margin:0;color:rgba(255,255,255,.7);font-size:.95rem;line-height:1.45}
  .dcrp .dcr-g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0}
  .dcrp .dcr-t{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px 9px;border:0;border-radius:12px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);transition:background .15s;color:rgba(255,255,255,.85);font:inherit;font-size:12px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .dcrp .dcr-t img{width:100%;max-width:56px;aspect-ratio:1;display:block;transition:transform .15s}
  .dcrp .dcr-t:hover img,.dcrp .dcr-t:focus-visible img{transform:scale(1.08)}
  .dcrp .dcr-t:active img{transform:scale(.94)}
  .dcrp .dcr-t:hover,.dcrp .dcr-t:focus-visible{background:rgba(255,255,255,.09)}
  .dcrp .dcr-skip{position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:60px;margin:0 0 4px;padding:0 16px;border:0;border-radius:6px;background:#2a2c2c;color:rgba(255,255,255,.6);font:inherit;font-size:15px;font-weight:600;cursor:pointer;box-shadow:0 4px 0 #191b1b;transition:transform .08s,box-shadow .08s;-webkit-tap-highlight-color:transparent} /* gray, raised */
  .dcrp .dcr-skip svg{position:absolute;left:18px;top:50%;width:22px;height:22px;margin-top:-11px} /* plane on the left, words centered, like Challenge a friend */
  .dcrp .dcr-skip:active{transform:translateY(3px);box-shadow:0 1px 0 #191b1b}
  .dcrp.dfm[open]{display:flex;flex-direction:column;overflow:hidden}
  .dcrp.dfm .x svg{width:20px;height:20px}
  .dcrp.dfm .mhead{flex:none;padding:16px 16px 10px 24px;border-bottom:0}
  .dcrp.dfm .howbody{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:24px;padding:20px 24px calc(24px + env(safe-area-inset-bottom,0px))}
  .dcr.dcr-in .dcr-fig{position:relative;width:120px;margin:0 auto 14px}
  .dcr.dcr-in .dcr-fig .dcr-big{margin:0}
  .dcr.dcr-in .dcr-bub{position:absolute;right:70%;top:-10px;padding:8px 14px;border-radius:16px;background:#fff;color:#111;font-size:16px;font-weight:800;line-height:1.1;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.35);transform-origin:100% 100%;animation:dcrBub .45s .35s cubic-bezier(.3,1.7,.5,1) both,dcrBob 2.4s 1s ease-in-out infinite}
  .dcr.dcr-in .dcr-bub::after{content:"";position:absolute;right:10px;bottom:-8px;border:9px solid transparent;border-top-color:#fff;border-bottom:0;border-right-width:4px;transform:skewX(20deg)}
  @keyframes dcrBub{from{opacity:0;transform:scale(.2) rotate(12deg)}to{opacity:1;transform:none}}
  @keyframes dcrBob{0%,100%{translate:0 0}50%{translate:0 -3px}}
  @media (prefers-reduced-motion:reduce){.dcr.dcr-in .dcr-bub{animation:none}}
  @media (prefers-reduced-motion:reduce){.dcr.dcr-in .dcr-big{animation:none}}`;
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  {const st=document.createElement('style');st.textContent='#challengeBtn,#sumChallenge,#sumShareBtn{font-size:1.05rem!important;font-weight:600!important}';document.head.appendChild(st)} // Challenge a friend: same text size as Play again and Single player
  let styled=false;const style=()=>{if(styled)return;styled=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)};
  const dlg=(cls,html)=>{style();const d=document.createElement('dialog');d.className='dcr '+cls;d.innerHTML='<div class="dcr-c" tabindex="-1" autofocus>'+html+'</div>'; // the card takes focus on open, so the X isn't ringed
    d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>setTimeout(()=>d.remove(),50));document.body.appendChild(d);return d};

  // ---- sending: the picker ----
  // the picker uses the page's own modal (same header, close button, and slide-up/slide-down on phones)
  const DF=GAME==='dropface';
  const sheetClose=d=>{const sheet=matchMedia('(max-width:600px)'),still=matchMedia('(prefers-reduced-motion: reduce)'),real=HTMLDialogElement.prototype.close.bind(d);
    d.close=rv=>{if(!d.open||d.classList.contains('closing'))return;if(!sheet.matches||still.matches)return real(rv);
      d.classList.add('closing');let done=false;const fin=()=>{if(done)return;done=true;d.classList.remove('closing');real(rv)};
      d.addEventListener('animationend',e=>{if(e.target===d)fin()},{once:true});setTimeout(fin,320)};
    d.addEventListener('cancel',e=>{if(sheet.matches&&!still.matches){e.preventDefault();d.close()}})};
  function open(btn){
    style();
    const body='<p class="dcrp-p">It’s a surprise: your friend sees it when they open your link.</p>'
      +'<div class="dcr-g">'+LIST.map(([id,l])=>'<button class="dcr-t" type="button" data-r="'+id+'"><img src="'+src(id)+'" alt="" width="68" height="68">'+l+'</button>').join('')+'</div>'
      +'<button class="dcr-skip" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14 21 3"/><path d="M21 3l-6.5 18a.55.55 0 0 1-1 0L10 14 3 10.5a.55.55 0 0 1 0-1L21 3z"/></svg><span>Send without one</span></button>';
    const d=document.createElement('dialog');d.setAttribute('aria-labelledby','dcrpT');
    if(DF){d.className='modal dcrp dfm';d.innerHTML='<div class="mhead"><h2 id="dcrpT" tabindex="-1" autofocus>Add a reaction</h2><button class="x" type="button" aria-label="Close">'+X+'</button></div><div class="howbody">'+body+'</div>'}
    else{d.className='modal sumv dcrp';d.innerHTML='<div class="shead"><h2 id="dcrpT" tabindex="-1" autofocus>Add a reaction</h2><button class="sbtn x" type="button" aria-label="Close">'+X+'</button></div><div class="sbody">'+body+'</div>'}
    d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>setTimeout(()=>d.remove(),50));
    document.body.appendChild(d);sheetClose(d);
    const send=r=>{cur=r;d.close();pass=true;try{btn.click()}finally{pass=false}}; // replay the tap: the game shares as usual, with the reaction in the link
    d.querySelectorAll('.dcr-t').forEach(b=>b.onclick=()=>send(b.dataset.r));
    d.querySelector('.dcr-skip').onclick=()=>send(null);
    d.querySelector('.x').onclick=()=>d.close();
    try{d.showModal()}catch(e){d.setAttribute('open','')}
  }
  document.addEventListener('click',e=>{
    if(pass)return;const b=e.target.closest&&e.target.closest('#challengeBtn,#sumChallenge,#sumShareBtn');if(!b||b.disabled)return;
    if(/copied/i.test(b.textContent))return;
    e.preventDefault();e.stopImmediatePropagation();open(b);
  },true);
  const tag=u=>{try{if(!cur||!/\/c\//.test(u))return u;const x=new URL(u,location.href);x.searchParams.set('r',cur);return x.href}catch(e){return u}};

  // ---- receiving: who challenged you, with their sticker ----
  function arrive(){
    let u;try{u=new URL(location.href)}catch(e){return}
    if(u.searchParams.get('via')!=='challenge')return;
    const r=u.searchParams.get('r'),s=u.searchParams.get('s'),n=u.searchParams.get('n'),i=(u.searchParams.get('i')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3);
    try{window.DCChal&&DCChal.arrived(GAME,s)}catch(e){} // remember the score to beat (admin > challenge funnel)
    ['r','s','n','i'].forEach(k=>u.searchParams.delete(k));try{history.replaceState(null,'',u.pathname+(u.search||'')+u.hash)}catch(e){}
    if(!(r&&LABEL[r])&&s==null)return;
    const score=s!=null?(parseInt(s,10)||0).toLocaleString('en-US'):null, name=NAMES[GAME]||'Dailycade';
    const show=()=>{
      const d=dlg('dcr-in','<button class="dcr-x" type="button" aria-label="Close">'+X+'</button>'
        +(r&&LABEL[r]?'<div class="dcr-fig"><img class="dcr-big" src="'+src(r)+'" alt=""><span class="dcr-bub">'+LABEL[r]+'</span></div>':'') // the sticker says its words in a speech bubble
        +'<h3>'+(i?i+' challenged you':'You’ve been challenged')+(score?' to beat':'')+'</h3>' // reads: TLT challenged you to beat / 508 / Slice Daily Challenge No. 22
        +(score?'<div class="dcr-s">'+score+'</div><p>'+name+(n?' Daily Challenge No. '+(parseInt(n,10)||0):'')+'</p>':'')
        +'<button class="dcr-go" type="button">Accept the challenge</button>');
      d.querySelector('.dcr-x').onclick=()=>d.close();d.querySelector('.dcr-go').onclick=()=>d.close();
      try{d.showModal()}catch(e){d.setAttribute('open','')}
    };
    if(document.readyState==='complete')setTimeout(show,500);else addEventListener('load',()=>setTimeout(show,500));
  }
  arrive();

  window.DCReact={tag,open,get cur(){return cur},list:LIST};
})();
