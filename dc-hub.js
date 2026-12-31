/* Dailycade account hub: a big sheet with Stats and Settings (homepage). Opened from the account menu.
   DCHub.open('stats' | 'settings')
   Stats: today's reset, dailies played, streaks, tokens, a "today's dailies" card and one card per game
          (dailies, best, average, best rank from the server's my_stats; streaks from this device).
   Settings: leaderboard initials, picture, dark mode; account (email, how you sign in, sign out, delete); help and legal. */
(function(){
  if(window.DCHub)return;
  const sb=window.DCSB, SCOPE=window.DC_STAGING?'staging':'live', LS=localStorage;
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('en-US');
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ARROW='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const CHEV='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>';
  const FLAME='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4 0 7-2.7 7-6.6 0-3.6-2.4-5.9-4.1-8.3-.5 2-1.6 3.2-2.9 3.7.3-3.4-1.1-6.4-4-8.8.2 3.2-1.4 5.4-3 7.6C3.9 11.2 5 13 5 15.4 5 19.3 8 22 12 22z"/></svg>';
  const BLURB={gambit:'Throw cards. Combine powers. Survive the fall.',dropface:'Drop the ball. Hit the slots. Chase the big score.',slice:'Things fly at you. Cut them in half...perfectly.',trace:'Trace the shape as fast and close as you can.'};

  const css=`
.dchub{border:0;padding:0;margin:auto;width:min(980px,calc(100vw - 32px));height:min(720px,calc(100dvh - 32px));border-radius:16px;overflow:hidden;
  background:var(--h-bg);color:var(--h-ink);font:15px/1.45 "Plus Jakarta Sans",-apple-system,system-ui,sans-serif;box-shadow:0 30px 80px -20px rgba(0,0,0,.5);
  --h-bg:#fff;--h-ink:#0d0d0d;--h-muted:#6f6f6c;--h-card:#f4f4f2;--h-line:#e4e4e1;--h-side:#fafaf8}
.dchub.dark{--h-bg:#0e0f0f;--h-ink:#f2f2f0;--h-muted:#9a9a97;--h-card:#1b1c1c;--h-line:#2a2b2b;--h-side:#0a0b0b}
.dchub::backdrop{background:rgba(0,0,0,.55)}
.dchub *{box-sizing:border-box}
.dchub .hw{display:grid;grid-template-columns:240px 1fr;grid-template-rows:auto 1fr;height:100%}
.dchub .hh{grid-column:1;grid-row:1;background:var(--h-side);border-right:1px solid var(--h-line);padding:32px 22px 0}
.dchub .hh h2{margin:0 0 22px;font-family:"Archivo","Archivo Black",system-ui,sans-serif;font-stretch:125%;font-weight:900;text-transform:uppercase;font-size:1.15rem;line-height:1.05;letter-spacing:.01em}
.dchub .hs{grid-column:1;grid-row:2;background:var(--h-side);border-right:1px solid var(--h-line);padding:0 22px 32px;display:flex;flex-direction:column;gap:4px}
.dchub .hs h2{margin:0 0 22px;font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.1;overflow-wrap:anywhere}
.dchub .hs .em{font-size:13px;color:var(--h-muted);margin:6px 0 22px;overflow-wrap:anywhere}
.dchub .hs button{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 12px;border-radius:10px;font-weight:600;color:var(--h-muted)}
.dchub .hs button:hover{color:var(--h-ink)}
.dchub .hs button[aria-current="page"]{color:var(--h-ink);background:rgba(127,127,127,.14)}
.dchub .hm{grid-column:2;grid-row:1/3;overflow:auto;padding:36px 40px 40px;position:relative}
.dchub .hx{position:absolute;top:18px;right:18px;width:34px;height:34px;border:0;border-radius:50%;background:var(--h-card);color:var(--h-ink);display:grid;place-items:center;cursor:pointer;z-index:2}
.dchub .hx svg{width:16px;height:16px}
.dchub h1{margin:0 0 18px;font-size:30px;font-weight:800;letter-spacing:-.02em}
.dchub .lbl{font-family:"Archivo","Archivo Black",system-ui,sans-serif;font-stretch:125%;font-weight:900;font-size:calc(.62rem + 2px);letter-spacing:.08em;text-transform:uppercase;color:var(--h-ink);margin:28px 0 10px}
.dchub .lbl.pl{font-family:inherit;font-stretch:normal;font-weight:700;font-size:12.5px;letter-spacing:0;text-transform:none;color:var(--h-muted);margin:26px 0 8px} /* the Account tab keeps its original labels */ /* like the game sheets' section labels */
@property --hang{syntax:'<angle>';inherits:false;initial-value:0deg}
.dchub .htimer{display:flex;align-items:center;gap:12px;padding:12px 20px 12px 16px;border-radius:14px;color:var(--h-ink);border:3px solid transparent;width:max-content;max-width:100%;box-sizing:border-box;
  background:linear-gradient(var(--h-bg),var(--h-bg)) padding-box,conic-gradient(from var(--hang),#ff8ad8,#c49bff,#7cc8ff,#9deba8,#f2c14e,#ff8ad8) border-box;animation:hRing 3s linear infinite}
@keyframes hRing{to{--hang:360deg}}
.dchub .htimer svg{width:37px;height:37px;flex:none;stroke-width:1.7}
.dchub .htimer span{display:flex;flex-direction:column;line-height:1.1}
.dchub .htimer small{font-size:12px;font-weight:600}
.dchub .htimer time{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
@keyframes hubUp{from{transform:translateY(100%)}to{transform:none}}@keyframes hubDown{from{transform:none}to{transform:translateY(100%)}}
@media (prefers-reduced-motion:reduce){.dchub .htimer,.dchub[open]{animation:none!important}}
.dchub .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:0 0 22px}
.dchub .kpi b{display:block;font-size:40px;font-weight:800;letter-spacing:-.02em;line-height:1.1;font-variant-numeric:tabular-nums}
.dchub .kpi span{font-size:13px;color:var(--h-muted)}
.dchub .today{display:flex;align-items:center;gap:16px;padding:18px;border-radius:14px;background:var(--h-card)}
.dchub .today .k{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--h-muted)}
.dchub .today h3{margin:2px 0;font-size:17px}
.dchub .today p{margin:0;font-size:13.5px;color:var(--h-muted)}
.dchub .today .tx{flex:1;min-width:0}
.dchub .gico{width:48px;height:48px;display:grid;place-items:center;position:relative;flex:none}
.dchub .gico::before{content:"";position:absolute;inset:4px;background:var(--shape);border-radius:var(--blob);transform:rotate(var(--tilt))}
.dchub .gico img{position:relative;height:48px;width:auto}
.dchub .cta{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:999px;background:var(--h-ink);color:var(--h-bg);font-weight:700;font-size:14px;white-space:nowrap;text-decoration:none}
.dchub .cta{line-height:1}
@supports (text-box:trim-both cap alphabetic){.dchub .cta{text-box:trim-both cap alphabetic;padding-top:12px;padding-bottom:12px}.dchub .cta.soft{padding-top:10px;padding-bottom:10px}} /* centre on the capital letters, not the font's line box */.dchub .cta svg{width:14px;height:14px;display:block;flex:none;margin-right:-4px} /* the arrow's drawing sits left in its box: pull the empty right edge in so the padding looks even */ /* text and arrow on one centre line */
.dchub .cta.soft{font-weight:600;padding:8px 14px;font-size:13.5px}
.dchub .ro1{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:flex;align-items:center;gap:12px;padding:16px 18px;border-radius:14px;background:var(--h-card)}
.dchub .ro1:disabled{cursor:default}.dchub .ro1.ph{height:76px;cursor:default}.dchub .ro1:focus-visible{outline:2px solid var(--h-ink);outline-offset:2px}
.dchub .ro1 .rochest{width:48px;height:48px;flex:none} /* same box as the game cards' handhelds, so the text lines up with the game names */
.dchub .ro1 .rot{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.dchub .ro1 b{font-size:16px}.dchub .ro1 small{font-size:13px;color:var(--h-muted)}
.dchub .ro1 .cta{flex:none}
.dchub .ro1+.ro1,.dchub .chl .ro1+.ro1{margin-top:8px}
.dchub .ro1.none,.dchub .ro1.wait{cursor:default}
.dchub .ro1 .cta.vw{font-size:13px;font-weight:700;padding:7px 13px;border-radius:999px;border:1.5px solid currentColor;opacity:.75}
.dchub .ro1 .cta.go{all:unset;cursor:pointer;font-size:14px;font-weight:800;padding:8px 18px;border-radius:999px;background:#9deba8;color:#0d0d0d}
.dchub .chic{position:relative;flex:none;line-height:0}
.dchub .chdot{position:absolute;top:0;right:-2px;width:11px;height:11px;border-radius:50%;background:#9deba8;box-shadow:0 0 0 2.5px var(--h-card)}
.dchub .sub{margin:-4px 0 0;color:var(--h-muted);font-size:14.5px;line-height:1.45}
.dchub .rodays{display:flex;gap:8px;overflow-x:auto;margin:4px -2px 18px;padding:2px;scrollbar-width:none}
.dchub .rodays::-webkit-scrollbar{display:none}
.dchub .rodays button{all:unset;flex:none;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:9px 13px;border-radius:10px;background:var(--h-card);color:var(--h-muted);font-size:13px;font-weight:700;line-height:1.1}
.dchub .rodays button small{font-size:11.5px;color:#2f9a48}
.dchub .rodays button[aria-selected="true"]{background:var(--h-ink);color:var(--h-bg)}
.dchub.dark .rodays button small{color:#9deba8}.dchub.dark .rodays button[aria-selected="true"] small{color:#2f7a3d}
.dchub .rowin{display:flex;flex-direction:column;align-items:center;gap:10px;padding:22px 16px;border-radius:16px;background:var(--h-card);margin-bottom:18px}
.dchub .ronum{display:flex;align-items:center;gap:10px}.dchub .ronum b{font:400 48px/1 "Archivo Black","Arial Black",system-ui,sans-serif}
.dchub .roc svg{width:46px;height:46px;display:block}
.dchub .rostamp{display:inline-block;padding:5px 12px;border-radius:8px;border:3px solid currentColor;font:400 17px/1 "Archivo Black","Arial Black",system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;transform:rotate(-5deg)}
.dchub .rolines .ln{opacity:0;transform:translateY(6px);transition:opacity .35s,transform .35s}.dchub .rolines .ln.on{opacity:1;transform:none}
.dchub .rolines .rt{display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#2f9a48;margin-bottom:8px}
.dchub.dark .rolines .rt{color:#9deba8}
.dchub .rolines .rt::after{content:"";flex:1;height:1px;background:rgba(127,127,127,.25)}
.dchub .rolines .kv{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:9px 0;font-size:15px;color:var(--h-muted)}
.dchub .rolines .kv b{color:var(--h-ink);font-size:16px;font-weight:800;font-variant-numeric:tabular-nums;font-family:"JetBrains Mono",ui-monospace,Menlo,monospace;display:inline-flex;align-items:center;gap:6px}
.dchub .rolines .kv b svg{width:18px;height:18px}
.dchub .rolines .bar{height:8px;border-radius:4px;background:rgba(127,127,127,.18);overflow:hidden;margin:2px 0 8px}
.dchub .rolines .bar i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#9deba8,#f2c14e,#ff8ad8,#c49bff,#7cc8ff);transition:width 1s cubic-bezier(.2,.8,.2,1)}
.dchub .rolines .dist{position:relative;display:flex;align-items:flex-end;gap:3px;height:64px;margin:8px 0 4px}
.dchub .rolines .dist i{flex:1;border-radius:3px 3px 0 0;background:var(--c);opacity:.5;transform-origin:bottom;transform:scaleY(0);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.dchub .rolines .dist i.me{opacity:1;box-shadow:0 0 0 2px var(--h-ink)}
.dchub .rolines .dist.on i{transform:none}
.dchub .rolines .you{position:absolute;bottom:72px;transform:translateX(-50%);font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;background:var(--h-ink);color:var(--h-bg);padding:3px 7px;border-radius:6px;white-space:nowrap}
.dchub .rolines .zones{display:flex;gap:3px;margin:0 0 6px;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--h-muted)}
.dchub .rolines .zones span{border-top:2px solid var(--c);padding-top:4px;white-space:nowrap;min-width:0}.dchub .rolines .zones span.me{color:var(--h-ink)}
.dchub .rolines .al{margin-top:10px;border-radius:12px;background:var(--h-card);padding:4px 14px}
.dchub .rolines .al .kv+.kv{border-top:1px solid rgba(127,127,127,.18)}
.dchub .rolines .al .tot{color:var(--h-ink);font-weight:800}.dchub .rolines .al .tot b{font-size:19px}
.dchub .hgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.dchub .gc{padding:18px;border-radius:14px;background:var(--h-card);display:flex;flex-direction:column;gap:12px}
.dchub .gc .gh{display:flex;align-items:center;gap:12px}
.dchub .gc .gh b{font-size:17px}
.dchub .gc .gh small{font-size:12.5px;color:var(--h-muted);display:flex;align-items:center;gap:4px;margin-top:2px}
.dchub .gc .gh small svg{width:13px;height:13px}
.dchub .gc .gh small.hot{color:#e8890c}
.dchub .gc .gs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding-top:12px;border-top:1px solid var(--h-line)}
.dchub .gc .gs b{display:block;font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}
.dchub .gc .gs span{font-size:12px;color:var(--h-muted)}
.dchub .gc.new p{margin:0;font-size:13.5px;color:var(--h-muted)}
.dchub .gc.new .cta{align-self:flex-start}
.dchub .note{font-size:12.5px;color:var(--h-muted);margin-top:14px}
/* settings */
.dchub .grp{border-radius:14px;background:var(--h-card);overflow:hidden}
.dchub .row{display:flex;align-items:center;gap:14px;padding:14px 18px;min-height:60px}
.dchub .row+.row,.dchub .emos+.row{border-top:1px solid var(--h-line)}
.dchub .row .rt{flex:1;min-width:0}
.dchub .row .rt b{display:block;font-weight:700}
.dchub .row .rt small{display:block;font-size:13px;color:var(--h-muted)}
.dchub .row .ri{width:22px;height:22px;flex:none;color:var(--h-ink)}
.dchub .row .rv{color:var(--h-muted);font-size:14px;text-align:right;overflow-wrap:anywhere}
.dchub .row button.rb{all:unset;cursor:pointer;flex:1;font-weight:700}
.dchub .row button.rb.red{color:#e5484d}
.dchub .row a.rl{display:flex;align-items:center;gap:8px;flex:1;color:inherit;text-decoration:none;font-weight:700}
.dchub .row a.rl svg,.dchub .row button.rl svg{width:14px;height:14px;margin-left:auto;color:var(--h-muted)}
.dchub .row button.rl{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;flex:1;font-weight:700}
.dchub .sw{all:unset;cursor:pointer;width:46px;height:28px;border-radius:999px;background:rgba(127,127,127,.35);position:relative;flex:none;transition:background .2s}
.dchub .sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}
.dchub .sw[aria-checked="true"]{background:#3fae55}
.dchub .sw[aria-checked="true"]::after{transform:translateX(18px)}
.dchub .ini{width:78px;height:40px;border-radius:9px;border:1px solid var(--h-line);background:var(--h-bg);color:var(--h-ink);font:800 17px/1 ui-monospace,Menlo,monospace;letter-spacing:.2em;text-align:center;text-transform:uppercase}
.dchub .emos{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:10px;padding:0 18px 16px}
.dchub .emos button{all:unset;cursor:pointer;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;background:var(--h-bg)}
.dchub .emos button img{width:82%;height:82%;object-fit:contain;pointer-events:none}
.dchub .emos button[aria-pressed="true"]{box-shadow:0 0 0 2px #9deba8}
.dchub .emos button svg{width:22px;height:22px}
.dchub .emos button.eini{background:var(--h-ink);color:var(--h-bg);font-size:13px;font-weight:800;letter-spacing:.02em}
.dchub .saved{font-size:12.5px;color:#3fae55;min-width:44px}
.dchub .guestbox{padding:18px;display:flex;align-items:center;gap:14px}
.dchub .guestbox p{margin:0;flex:1;color:var(--h-muted);font-size:14px}
@media (max-width:720px){
  .dchub{width:100vw;height:100dvh;max-width:100vw;max-height:100dvh;border-radius:0}
  .dchub .hw{display:block;height:100%;overflow-y:auto;overscroll-behavior:contain}
  .dchub .hh{position:sticky;top:0;z-index:2;background:var(--h-bg);border:0;padding:calc(env(safe-area-inset-top,0px) + 24px) 64px 20px 18px}
  .dchub .hh h2{margin:0}
  .dchub .hs{padding:4px 18px 12px;background:none;border-right:0;border-bottom:1px solid var(--h-line);flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px}
  .dchub .hm{overflow:visible;padding:22px 18px calc(env(safe-area-inset-bottom,0px) + 30px)}.dchub .hx{position:fixed;top:calc(env(safe-area-inset-top,0px) + 14px);right:14px;z-index:3}
  .dchub[open]{animation:hubUp .34s cubic-bezier(.2,.8,.2,1)}.dchub[open].closing{animation:hubDown .28s cubic-bezier(.4,0,1,1) forwards}
  .dchub .kpis{grid-template-columns:repeat(2,1fr)}.dchub .kpi b{font-size:32px}
  .dchub .hgrid{grid-template-columns:1fr}
  .dchub .htimer{width:100%}.dchub .htimer span{flex:1;flex-direction:row;align-items:center;justify-content:space-between;gap:12px}.dchub .htimer small{font-size:14px}.dchub .htimer svg{width:28px;height:28px}
}`;
  let dlg=null, tab='stats', timer=null, stats=null, roCache=null, roReq=null;
  const isDark=()=>document.documentElement.dataset.theme==='dark';
  function ensure(){if(dlg)return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    dlg=document.createElement('dialog');dlg.className='dchub';dlg.setAttribute('aria-label','Your stats and settings');document.body.appendChild(dlg);
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});dlg.addEventListener('close',()=>{clearInterval(timer);dlg.classList.remove('closing')});
    // on phones it slides down before it closes (Esc too)
    const shut=HTMLDialogElement.prototype.close.bind(dlg);
    dlg.close=()=>{if(!dlg.open||dlg.classList.contains('closing'))return;if(matchMedia('(max-width:720px)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){dlg.classList.add('closing');setTimeout(shut,270)}else shut()};
    dlg.addEventListener('cancel',e=>{e.preventDefault();dlg.close()});
    if(!document.querySelector('link[href*="family=Archivo:wdth"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800;125,900&display=swap';document.head.appendChild(l)}}
  const who=()=>{const u=window.DCAccount&&DCAccount.user(),md=(u&&u.user_metadata)||{},ini=(LS.getItem('dc.initials')||'').trim().toUpperCase();
    return {u,ini,emo:u&&LS.getItem('dc.emoji'),name:md.full_name||md.name||ini||'Player'}};
  const reset=()=>{const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),s=Math.max(0,Math.floor((m-n)/1000));return Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};

  function shell(){const w=who();
    const hi=w.u?(w.ini||w.name.split(' ')[0]):'there';
    dlg.className='dchub'+(isDark()?' dark':'');
    const T=window.DCTokens,tk=!!(T&&T.on&&T.on());
    dlg.innerHTML=`<div class="hw"><div class="hh"><h2>Settings</h2></div><aside class="hs">
      <button type="button" data-t="settings" ${tab==='settings'?'aria-current="page"':''}>Account</button><button type="button" data-t="stats" ${tab==='stats'?'aria-current="page"':''}>Stats</button>${tk&&w.u?`<button type="button" data-t="chest" ${tab==='chest'?'aria-current="page"':''}>Daily chest</button>`:''}</aside>
      <section class="hm"><div id="hubBody"></div></section></div><button class="hx" type="button" aria-label="Close" data-x>${X}</button>`;
    dlg.querySelector('[data-x]').onclick=()=>dlg.close();
    dlg.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render();if(tab==='stats')loadStats().then(()=>{if(dlg.open&&tab==='stats')render()})}); // fetch the stats when the tab is opened too, not only when the sheet opens on it
  }
  function render(){const T=window.DCTokens;if(tab==='chest'&&!(T&&T.on&&T.on()&&who().u))tab='stats';shell();clearInterval(timer);(tab==='settings'?settings:tab==='chest'?chestTab:statsView)(dlg.querySelector('#hubBody'))}

  /* ---- daily chest (Dec 31): chests waiting to be opened, the latest one, and every past one ---- */
  let chCache=null, chReq=null;
  function chestTab(el){const T=window.DCTokens,st=(T&&T.state&&T.state())||{};
    const TN={top1:'Top 1%',top10:'Top 10%',top25:'Top 25%',top50:'Top 50%'};
    const day=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    const what=c=>c.none?'Pity tokens':c.tier&&TN[c.tier]?TN[c.tier]:c.gamesTotal!=null?(c.gamesDone||0)+' of '+c.gamesTotal+' dailies':'Every daily done';
    const waiting=(st.chests||[]).slice().sort((a,b)=>String(b.date||b.play_date).localeCompare(String(a.date||a.play_date)));
    const gift=(st.welcome>0||st.claimed>0||st.honorary>0);
    const row=(c,i)=>c.waiting?`<div class="ro1 wait"><span class="chic"><canvas class="rochest" data-closed aria-hidden="true"></canvas><i class="chdot" aria-hidden="true"></i></span><span class="rot"><b>${c.gift?'A gift is waiting':'Not opened yet'}</b><small>${c.gift?'Tokens for you':esc(day(c.date))}</small></span><button type="button" class="cta go" data-open-chest>Open</button></div>`
      :`<button type="button" class="ro1" data-i="${i}"><span class="chic"><canvas class="rochest" data-open aria-hidden="true"></canvas></span><span class="rot"><b>${fmt(c.tokens)} tokens</b><small>${esc(day(c.date))} · ${esc(what(c))}</small></span><span class="cta vw">View</span></button>`;
    const draw=list=>{
      // unopened chests sit in the same list, newest first, marked with a green dot and an Open button
      const all=list==null?null:[...waiting.map(c=>({date:c.date||c.play_date,waiting:true})),...(gift&&!waiting.length?[{date:'9999-12-31',waiting:true,gift:true}]:[]),...list].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
      el.innerHTML=`<h1>Daily chest</h1><p class="sub">A chest arrives each morning with tokens for how you did in yesterday's dailies.</p>
        ${all==null?'<p class="lbl">Today\'s</p><div class="ro1 ph" aria-hidden="true"></div>':all.length?`<p class="lbl">Today's</p>${row(all[0],list.indexOf(all[0]))}${all.length>1?`<p class="lbl">Past chests</p><div class="chl">${all.slice(1).map(c=>row(c,list.indexOf(c))).join('')}</div>`:''}`:'<p class="lbl">Today\'s</p><div class="ro1 none"><span class="rot"><b>No chests yet</b><small>Play a daily challenge to get one tomorrow morning</small></span></div>'}`;
      el.querySelectorAll('[data-open-chest]').forEach(b=>b.onclick=()=>{dlg.close();T.openChest()});
      el.querySelectorAll('.ro1[data-i]').forEach(b=>b.onclick=()=>{const c=list[+b.dataset.i];T.loadChest().then(ok=>{if(ok){dlg.close();DCChest.history([c],{coin:T.coin(),onMarket:()=>T.openMarket()})}})});
      T.loadChest&&T.loadChest().then(ok=>{if(!ok||!window.DCChest.icon)return;el.querySelectorAll('canvas[data-closed]').forEach(cv=>DCChest.icon(cv,true));el.querySelectorAll('canvas[data-open]').forEach(cv=>DCChest.icon(cv,false,true))})};
    if(chCache)draw(chCache);else{draw(null);(chReq=chReq||T.readouts(60)).then(l=>{chCache=l;if(dlg.open&&tab==='chest')draw(l)})}
  }

  /* ---- stats ---- */
  async function loadStats(){try{const r=await sb.rpc('my_stats',{p_scope:SCOPE});if(!r.error)stats=r.data||{}}catch(e){}}
  function statsView(el){
    const info=window.dcDailyInfo?dcDailyInfo():[], S=stats||{};
    const played=Object.values(S).reduce((a,g)=>a+(g.games||0),0);
    const act=info.filter(g=>g.streak>0).length, bestSt=Math.max(0,...info.map(g=>g.best||0),(window.DCStreak&&DCStreak.get('*').best)||0);
    const T=window.DCTokens,ton=T&&T.on(),tst=ton&&T.state(),toks=ton&&tst&&!tst.guest?tst.balance:null;
    const next=info.find(g=>!g.done), done=info.filter(g=>g.done).length;
    const ico=g=>`<span class="gico" style="--shape:${g.shape};--blob:${g.blob};--tilt:${g.tilt}">${g.img?`<img src="${esc(g.img)}" alt="">`:''}</span>`;
    const card=g=>{const s=S[g.id];const sk=g.streak?`<small class="hot">${FLAME}${g.streak===1?'1-day streak':g.streak+'-day streak'}</small>`:`<small>${FLAME}${g.best?'Best streak '+g.best:'No streak yet'}</small>`;
      if(!s||!s.games)return `<div class="gc"><div class="gh">${ico(g)}<div><b>${esc(g.name)}</b>${sk}</div></div><div class="gs"><div><b>–</b><span>Dailies</span></div><div><b>–</b><span>Avg score</span></div><div><b>–</b><span>Best rank</span></div></div></div>`; // not played yet: the same card, dashes for now
      return `<div class="gc"><div class="gh">${ico(g)}<div><b>${esc(g.name)}</b>${sk}</div></div><div class="gs"><div><b>${fmt(s.games)}</b><span>${s.games===1?'Daily':'Dailies'}</span></div><div><b>${s.avg!=null?Number(s.avg).toLocaleString('en-US',{maximumFractionDigits:2}):'–'}</b><span>Avg score</span></div><div><b>${s.bestRank?'#'+fmt(s.bestRank):'–'}</b><span>Best rank</span></div></div></div>`};
    el.innerHTML=`<h1>Stats</h1>
      <div class="kpis"><div class="kpi"><b>${fmt(played)}</b><span>Dailies played</span></div><div class="kpi"><b>${act}</b><span>Active streaks</span></div><div class="kpi"><b>${bestSt}</b><span>Best streak</span></div>
      ${toks!=null?`<div class="kpi"><b>${fmt(toks)}</b><span>Tokens</span></div>`:`<div class="kpi"><b>${done}/${info.length}</b><span>Played today</span></div>`}</div>
      <p class="lbl">Your games</p><div class="hgrid">${info.map(card).join('')}</div>
      ${!stats||!who().u?`<p class="note">${stats?'':'Loading your stats… '}${who().u?'':'Sign in to keep your stats on every device.'}</p>`:''}`;
    // the latest chest's readout: tap to open the Daily Chest
    // fetched once per opening and kept, so tab switches and the stats refresh don't make it pop in again
    const fill=list=>{const box=el.querySelector('#hRo');if(!box)return;const c=list[0];
      const TN={top1:'Top 1%',top10:'Top 10%',top25:'Top 25%',top50:'Top 50%'};
      box.innerHTML=`<p class="lbl">Daily Chest</p><button type="button" class="ro1"${c?'':' disabled'}>${c?`<canvas class="rochest" aria-hidden="true"></canvas><span class="rot"><b>${fmt(c.tokens)} tokens</b><small>${esc(new Date(c.date+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}))}${c.tier&&TN[c.tier]?' · '+TN[c.tier]:''}</small></span><span class="cta soft">Open${CHEV}</span>`
        :`<span class="rot"><b>No readout yet</b><small>Play a daily challenge to get a chest tomorrow morning</small></span>`}</button>`;
      const b=box.querySelector('.ro1');if(c)b.onclick=()=>{dlg.close();T.openReadouts()};
      const ic=box.querySelector('.rochest');if(ic&&T.loadChest)T.loadChest().then(ok=>{if(ok&&window.DCChest.icon)DCChest.icon(ic)})};
    if(el.querySelector('#hRo')&&T&&T.readouts){if(roCache)fill(roCache);else{(roReq=roReq||T.readouts()).then(l=>{roCache=l;fill(l)})}}
  }

  /* ---- settings ---- */
  function settings(el){
    const w=who(),A=window.DCAccount,dark=isDark();
    const avs=(A&&(A.mine?A.mine():A.avatars))||[],more=A&&A.avatars&&avs.length<A.avatars.length,cur=A&&A.avOf&&A.avOf(w.emo);
    const PERSON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
    el.innerHTML=`<h1>Account</h1>
      <p class="lbl pl">Preferences</p>
      <div class="grp">
        <div class="row"><div class="rt"><b>Leaderboard initials</b><small>Your 3 letters on game leaderboards.</small></div><span class="saved" id="hIniOk"></span><input class="ini" id="hIni" maxlength="3" value="${esc(w.ini)}" aria-label="Leaderboard initials" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
        ${w.u?`<div class="row"><div class="rt"><b>Profile image</b><small>Shown in your menu.</small></div></div><div class="emos" role="group" aria-label="Your profile image"><button type="button" data-e="-" class="${w.ini?'eini':''}" id="hEIni" aria-label="Your initials" aria-pressed="${!cur}">${w.ini?esc(w.ini):PERSON}</button>${avs.map(a=>`<button type="button" data-e="${a.v}" aria-pressed="${w.emo===a.v}" aria-label="${a.name}" title="${a.name}"><img src="${a.src}" alt="" draggable="false"></button>`).join('')}</div>${more?A.storeTile:''}`:''}
      </div>
      <p class="lbl pl">Account</p>
      <div class="grp">${w.u?`
        <div class="row"><div class="rt"><b>Email</b></div><span class="rv">${esc(w.u.email||'')}</span></div>
        <div class="row"><div class="rt"><b>Signed in with</b></div><span class="rv">${esc(A&&A.provider?A.provider():'')}</span></div>
        <div class="row"><button class="rb" type="button" id="hOut">Sign out</button></div>
        <div class="row"><button class="rb red" type="button" id="hDel">Delete account</button></div>`
        :`<div class="guestbox"><p>You're playing as a guest. Sign in to keep your streaks, scores and tokens on every device.</p><button class="cta" type="button" id="hIn">Save your progress</button></div>`}
      </div>
      <p class="lbl pl">Help and legal</p>
      <div class="grp">
        <div class="row"><button class="rl" type="button" id="hFb">Send feedback${CHEV}</button></div>
        <div class="row"><a class="rl" href="/updates">Updates${CHEV}</a></div>
        <div class="row"><a class="rl" href="/#privacy" id="hPriv">Privacy policy${CHEV}</a></div>
      </div>`;
    const ini=el.querySelector('#hIni'),ok=el.querySelector('#hIniOk');let t=null;
    ini.addEventListener('input',()=>{const v=ini.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3);if(ini.value!==v)ini.value=v;{const eb=el.querySelector('#hEIni');if(eb){eb.classList.toggle('eini',!!v);eb.innerHTML=v?esc(v):PERSON}}clearTimeout(t);
      t=setTimeout(()=>{try{if(v)LS.setItem('dc.initials',v);else LS.removeItem('dc.initials')}catch(e){}A&&A.saveProfile&&A.saveProfile();ok.textContent='Saved';setTimeout(()=>ok.textContent='',1500);window.DCMeMenu&&DCMeMenu.paint()},500)});
    el.querySelectorAll('.emos button').forEach(b=>b.onclick=()=>{const e=b.dataset.e;try{if(e==='-')LS.removeItem('dc.emoji');else LS.setItem('dc.emoji',e)}catch(x){}
      el.querySelectorAll('.emos button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));A&&A.saveProfile&&A.saveProfile();A&&A.repaint&&A.repaint();window.DCMeMenu&&DCMeMenu.paint()});
    const o=el.querySelector('#hOut');if(o)o.onclick=()=>A.signOut();
    const d=el.querySelector('#hDel');if(d)d.onclick=()=>{dlg.close();A.open('delete')};
    const i=el.querySelector('#hIn');if(i)i.onclick=()=>{dlg.close();A&&A.open()};
    el.querySelector('#hFb').onclick=()=>{dlg.close();window.DCFeedback&&DCFeedback.open({game:'site'})};
    el.querySelector('#hPriv').onclick=()=>dlg.close();
  }

  function open(t){ensure();tab=t==='settings'?'settings':t==='chest'?'chest':'stats';roCache=null;roReq=null;chCache=null;chReq=null;render();try{if(!dlg.open)dlg.showModal()}catch(e){dlg.setAttribute('open','')}
    if(tab==='stats')loadStats().then(()=>{if(dlg.open&&tab==='stats')render()})}
  window.DCHub={open};
})();
