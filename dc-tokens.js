/* Dailycade tokens: the morning chest and the market.
   Players who finish every live daily get a daily total; overnight (3:05 AM Eastern) the server ranks everyone's totals
   and fills a chest for each signed-in player. On their first homepage visit the next day they open it, see what they got,
   and can spend tokens in the market (skins such as Spiral's balls). Guests see what they would have earned.
   Everything that changes tokens runs on the server (public.token_home / open_chests / buy_item); this file only shows it.

   DCTokens.ready            promise of the latest state ({on, guest, balance, owned, items, ...}); null if tokens are off
   DCTokens.on()             tokens switched on for this site (admin can switch them off)
   DCTokens.owns(id)         true if the signed-in player owns that market item
   DCTokens.openMarket(game) the market sheet, scrolled to a game
   DCTokens.refresh()        fetch the state again
   window event 'dc-tokens'  fired whenever the state changes (detail = state) */
(function(){
  const sb=window.DCSB; if(!sb||window.DCTokens)return;
  const SCOPE=window.DC_STAGING?'staging':'live';
  const HOME=/^\/(index(\.html)?)?$/.test(location.pathname);
  const LS=window.localStorage;
  const CACHE='dc.tk.cache'; // last state, so games know what's owned before the server answers (the server still decides)
  let st=null; try{st=JSON.parse(LS.getItem(CACHE)||'null')}catch(e){}
  let readyRes; const ready=new Promise(r=>readyRes=r);

  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('en-US');
  const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
  const COIN='<svg class="tkc" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="dccF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9deba8"/><stop offset=".3" stop-color="#f2c14e"/><stop offset=".55" stop-color="#ff8ad8"/><stop offset=".8" stop-color="#c49bff"/><stop offset="1" stop-color="#7cc8ff"/></linearGradient><linearGradient id="dccE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9a5c"/><stop offset=".5" stop-color="#b0567f"/><stop offset="1" stop-color="#4a5fb0"/></linearGradient></defs><g transform="rotate(-14 20 20)"><ellipse cx="23" cy="20" rx="11" ry="16" fill="url(#dccE)"/><rect x="18" y="4" width="5" height="32" fill="url(#dccE)"/><ellipse cx="18" cy="20" rx="11" ry="16" fill="url(#dccF)"/><ellipse cx="18" cy="20" rx="8.6" ry="12.8" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.1"/><g transform="translate(13.6 12.2) scale(.0235 .031)" fill="#141616"><path d="M28.95 444.12L206.04 443.19C233.02 444.18 255.92 427.05 265.19 405.53C269.07 396.51 269.99 388.12 267.81 381.32C267.57 376.88 266.58 372.41 264.75 368.09L234.89 297.42L288.52 297.56C362.05 299.47 395.11 350.9 369.32 409.38C344.85 467.59 269.08 515.32 196.23 511.82L0 511.34Z"/><path d="M170.26 365.08L62.74 365.68L92.29 297.08L141.57 297.22Z"/><path d="M87.93 5.91C25.41 26.28-8.78 93.37 11.54 155.83C31.85 218.28 98.99 252.51 161.57 232.32C224.27 212.08 258.64 144.88 238.28 82.29C217.93 19.71 150.58-14.51 87.93 5.91Z"/></g><ellipse cx="14" cy="12" rx="3" ry="5" fill="rgba(255,255,255,.35)" transform="rotate(-20 14 12)"/></g></svg>';
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const CHEST=`<svg class="tkchest" viewBox="0 0 120 100" aria-hidden="true">
    <ellipse cx="60" cy="94" rx="44" ry="5" fill="rgba(0,0,0,.18)"/>
    <g class="body"><rect x="14" y="46" width="92" height="46" rx="6" fill="#a8652b"/><rect x="14" y="46" width="92" height="10" fill="#8a4f1e"/>
      <rect x="22" y="46" width="8" height="46" fill="#f2b632"/><rect x="90" y="46" width="8" height="46" fill="#f2b632"/>
      <rect x="52" y="52" width="16" height="18" rx="3" fill="#ffd45e" stroke="#d99a16" stroke-width="2"/><circle cx="60" cy="60" r="2.6" fill="#8a4f1e"/></g>
    <g class="glow"><ellipse cx="60" cy="46" rx="40" ry="10" fill="#ffe7a1" opacity="0"/></g>
    <g class="lid"><path d="M14 48V34c0-12 10-20 22-20h48c12 0 22 8 22 20v14z" fill="#bf7634"/>
      <rect x="22" y="16" width="8" height="32" fill="#f2b632"/><rect x="90" y="16" width="8" height="32" fill="#f2b632"/><rect x="14" y="42" width="92" height="6" fill="#8a4f1e"/></g></svg>`;
  const RAR={common:'Common',rare:'Rare',epic:'Epic',legendary:'Legendary'};
  const GAME={spiral:'Spiral',gambit:'Gambit',dropface:'Dropface',slice:'Slice',trace:'Trace',frames:'Frames',rings:'Rings'};
  // little previews for items (Spiral balls drawn as footballs in their colors)
  const BALLCOL={nfl:['#8a4a26','#f4f0e8'],water:['#4696f0','#aadeff'],glass:['#cfe9ff','#ffffff'],fire:['#ff6a1c','#ffd45e'],classic:['#9deba8','#08220e']};
  const ballSvg=k=>{const [a,b]=BALLCOL[k]||BALLCOL.classic;return `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-35 32 32)"><ellipse cx="32" cy="32" rx="26" ry="15" fill="${a}" ${k==='glass'?'fill-opacity=".55" stroke="#9fc6e6" stroke-width="1.5"':''}/>
    <path d="M18 32h28" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/>${[24,28,32,36,40].map(x=>`<path d="M${x} 28.5v7" stroke="${b}" stroke-width="2" stroke-linecap="round"/>`).join('')}
    ${k==='fire'?'<ellipse cx="22" cy="27" rx="6" ry="3" fill="#ffd45e" opacity=".8"/>':''}${k==='water'||k==='glass'?'<ellipse cx="22" cy="26" rx="5" ry="2" fill="#fff" opacity=".7"/>':''}</g></svg>`};
  const preview=it=>it.game==='spiral'&&it.data&&it.data.ball?ballSvg(it.data.ball):COIN;

  const css=`
.dctk{border:0;padding:0;margin:auto;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);border-radius:12px;background:var(--t-bg);color:var(--t-ink);
  font:15px/1.45 "Plus Jakarta Sans",-apple-system,system-ui,sans-serif;box-shadow:0 24px 60px -12px rgba(0,0,0,.45);overflow:auto;
  --t-bg:#fff;--t-ink:#0d0d0d;--t-muted:#707070;--t-soft:#f4f4f2;--t-line:#e3e3e0}
.dctk.dark{--t-bg:#161616;--t-ink:#f2f2f0;--t-muted:#9a9a97;--t-soft:#222;--t-line:#2e2e2e}
.dctk::backdrop{background:rgba(0,0,0,.6)}
.dctk *{box-sizing:border-box}
.dctk .th{display:flex;align-items:center;gap:10px;padding:18px 20px 4px;position:sticky;top:0;background:var(--t-bg);z-index:1}
.dctk h2{margin:0;font-size:19px;font-weight:700}
.dctk .tx{margin-left:auto;width:40px;height:40px;border:0;border-radius:50%;background:var(--t-soft);color:var(--t-ink);cursor:pointer;display:grid;place-items:center;flex:none}
.dctk .tx svg{width:16px;height:16px}
.dctk .tb{padding:8px 20px 22px;display:flex;flex-direction:column;gap:14px}
.dctk p{margin:0;color:var(--t-muted);font-size:14px}
.dctk .tkc{width:1.1em;height:1.1em;vertical-align:-.18em;flex:none}
.dctk .bal{display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:15px;padding:6px 12px;border-radius:999px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line)}
.dctk .tbtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:52px;border:0;border-radius:10px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
.dctk .tbtn.p{background:#9deba8;color:#0b2a12;box-shadow:0 4px 0 #4f9a5c;margin-bottom:4px}
.dctk .tbtn.p:active{transform:translateY(3px);box-shadow:0 1px 0 #4f9a5c}
.dctk .tbtn.g{background:var(--t-soft);color:var(--t-ink);box-shadow:inset 0 0 0 1px var(--t-line)}
.dctk .tbtn[disabled]{opacity:.55;cursor:default}
.dctk .tlink{border:0;background:none;color:var(--t-muted);font:inherit;font-size:14px;cursor:pointer;padding:6px 0;text-decoration:underline;text-underline-offset:3px;align-self:center}
/* chest */
.dctk .stage{display:grid;place-items:center;padding:6px 0 0;position:relative}
.dctk .chestbtn{border:0;background:none;padding:0;cursor:pointer;width:180px;max-width:60%;position:relative}
.dctk .tkchest{width:100%;display:block;overflow:visible}
.dctk .tkchest .lid{transform-origin:14px 48px;transform-box:view-box;transition:transform .5s cubic-bezier(.3,1.6,.5,1)}
.dctk .chestbtn:not(.open) .tkchest{animation:tkwob 2.4s ease-in-out infinite}
.dctk .chestbtn.open .tkchest .lid{transform:translate(0,-16px) rotate(-9deg)}
.dctk .chestbtn.open .tkchest .glow ellipse{opacity:.95;transition:opacity .4s .15s}
@keyframes tkwob{0%,70%,100%{transform:rotate(0)}75%{transform:rotate(-4deg)}80%{transform:rotate(4deg)}85%{transform:rotate(-3deg)}90%{transform:rotate(2deg)}}
.dctk .tap{font-size:13px;color:var(--t-muted);text-align:center;margin-top:2px}
.dctk .burst{position:absolute;left:50%;top:40%;pointer-events:none}
.dctk .burst i{position:absolute;width:18px;height:18px;margin:-9px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe58a,#f2b632 60%,#d99a16);box-shadow:0 0 0 1.5px #d99a16 inset;
  animation:tkfly .9s cubic-bezier(.2,.7,.4,1) forwards;opacity:0}
@keyframes tkfly{0%{transform:translate(0,0) scale(.4);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1);opacity:0}}
.dctk .got{text-align:center;display:none;flex-direction:column;gap:4px}
.dctk .got.on{display:flex;animation:tkpop .45s cubic-bezier(.3,1.5,.5,1)}
@keyframes tkpop{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}
.dctk .big{font-size:44px;font-weight:800;line-height:1.05;display:flex;align-items:center;justify-content:center;gap:10px;color:var(--t-ink)}
.dctk .big .tkc{width:38px;height:38px}
.dctk .why{font-size:15px;color:var(--t-ink);font-weight:600}
.dctk .rows{display:flex;flex-direction:column;border-radius:10px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line);overflow:hidden}
.dctk .rows div{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;font-size:14px}
.dctk .rows div+div{border-top:1px solid var(--t-line)}
.dctk .rows b{display:inline-flex;align-items:center;gap:5px}
.dctk .rows .tot{font-weight:800}
/* market */
.dctk.mk{width:min(560px,calc(100vw - 24px))}
@media (max-width:600px){.dctk.mk{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0}}
.dctk .mg{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--t-muted);margin:6px 0 -4px}
.dctk .tkgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.dctk .it{border-radius:12px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line);padding:12px;display:flex;flex-direction:column;gap:6px;position:relative}
.dctk .it .pv{height:76px;display:grid;place-items:center}.dctk .it .pv svg{width:72px;height:72px}
.dctk .it b{font-size:15px}.dctk .it small{color:var(--t-muted);font-size:12.5px;line-height:1.35;min-height:2.7em}
.dctk .rar{position:absolute;top:10px;left:10px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;padding:2px 7px;border-radius:999px;background:var(--t-bg);box-shadow:inset 0 0 0 1px var(--t-line)}
.dctk .rar.rare{color:#3b82f6}.dctk .rar.epic{color:#a855f7}.dctk .rar.legendary{color:#d99a16}
.dctk .buy{height:40px;border:0;border-radius:9px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;background:#9deba8;color:#0b2a12;box-shadow:0 3px 0 #4f9a5c;margin-top:auto}
.dctk .buy:active{transform:translateY(2px);box-shadow:0 1px 0 #4f9a5c}
.dctk .buy.short{background:var(--t-bg);color:var(--t-muted);box-shadow:inset 0 0 0 1px var(--t-line);cursor:default}
.dctk .buy.own{background:none;color:var(--t-muted);box-shadow:inset 0 0 0 1px var(--t-line);cursor:default}
.dctk .buy.ask{background:#f2b632;color:#3a2600;box-shadow:0 3px 0 #b07a10}
.dctk .note{font-size:13px;color:var(--t-muted);text-align:center}
.dctk .err{color:#e5484d;font-size:13px;text-align:center}
.dctk .guest{border-radius:12px;padding:14px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line);display:flex;flex-direction:column;gap:10px}
/* header pill (homepage) */
#dcTkBtn{width:auto!important;padding:0 10px 0 7px!important;gap:5px;display:inline-flex!important;align-items:center;font-weight:800;font-size:14px;border-radius:999px}
#dcTkBtn .tkc{width:20px;height:20px}
#dcTkBtn.has{animation:tkping 1.6s ease-in-out infinite}
@keyframes tkping{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
@media (max-width:420px){#dcTkBtn{padding:0 6px!important;font-size:13px}}
@media (prefers-reduced-motion:reduce){.dctk *,#dcTkBtn{animation:none!important;transition:none!important}}`;
  let styled=false;
  const style=()=>{if(styled)return;styled=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)};

  function set(v){st=v;try{LS.setItem(CACHE,JSON.stringify(v?{on:v.on,guest:v.guest,balance:v.balance,owned:v.owned}:null))}catch(e){}
    paintBtn();try{dispatchEvent(new CustomEvent('dc-tokens',{detail:v}))}catch(e){}}
  async function refresh(){
    try{const {data,error}=await sb.rpc('token_home',{p_scope:SCOPE});if(error)throw error;set(data||{on:false});}
    catch(e){console.warn('Dailycade tokens:',e&&e.message||e)}
    readyRes(st);return st;
  }

  /* ---- the dialog ---- */
  let dlg=null;
  function sheet(cls){style();if(!dlg){dlg=document.createElement('dialog');document.body.appendChild(dlg);
      dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});}
    dlg.className='dctk '+(cls||'')+(isDark()?' dark':'');return dlg}
  function show(){try{if(!dlg.open)dlg.showModal()}catch(e){dlg.setAttribute('open','')}}
  const head=t=>`<div class="th"><h2>${t}</h2><button class="tx" type="button" aria-label="Close" data-x>${X}</button></div>`;
  const wire=()=>{const x=dlg.querySelector('[data-x]');if(x)x.onclick=()=>dlg.close()};

  // the morning chest (and the one-time welcome / honorary gifts)
  function chestView(){
    const ch=(st&&st.chests)||[], gifts=[];
    if(st&&st.welcome>0)gifts.push(['Welcome gift',st.welcome]);
    if(st&&st.honorary>0)gifts.push([(st.honoraryItems||[]).join(', ')+' (Spiral balls are in the market now)',st.honorary]);
    const sum=ch.reduce((a,c)=>a+(c.tokens||0),0)+gifts.reduce((a,g)=>a+g[1],0);
    const last=ch[ch.length-1];
    const tier=c=>c&&c.tier?'Top '+c.tier.replace('top','')+'%':'Finished every daily';
    const rows=[];
    if(ch.length===1){const c=ch[0];
      rows.push(['Daily total',`${fmt(Math.round(c.total))} / ${fmt(c.maxTotal)}`]);
      rows.push(['Finished every daily',`+${c.base}`]);
      if(c.tierBonus)rows.push([`Top ${String(c.tier).replace('top','')}% of ${fmt(c.players)} players`,`+${c.tierBonus}`]);
      if(c.streakBonus)rows.push([`${c.streak}-day streak`,`+${c.streakBonus}`]);
    }else if(ch.length>1)for(const c of ch)rows.push([new Date(c.date+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})+' · '+tier(c),`+${c.tokens}`]);
    for(const g of gifts)rows.push([g[0],`+${g[1]}`]);
    const title=ch.length?'Your chest is ready':'A gift for you';
    const why=ch.length===1?`${tier(last)} yesterday`:ch.length>1?`${ch.length} chests while you were away`:'Thanks for playing Dailycade';
    sheet('ch').innerHTML=head(title)+`<div class="tb">
      <div class="stage"><button class="chestbtn" type="button" aria-label="Open the chest">${CHEST}</button><div class="burst"></div></div>
      <p class="tap">Tap the chest to open it</p>
      <div class="got"><div class="big">${COIN}+${fmt(sum)}</div><div class="why">${esc(why)}</div></div>
      <div class="rows" hidden>${rows.map(r=>`<div><span>${esc(r[0])}</span><b>${COIN}${esc(r[1])}</b></div>`).join('')}<div class="tot"><span>Your tokens</span><b class="nb">${COIN}…</b></div></div>
      <button class="tbtn p" type="button" data-m hidden>Visit the market</button>
      <button class="tlink" type="button" data-later hidden>Later</button>
      <p class="err" hidden></p></div>`;
    wire();
    const btn=dlg.querySelector('.chestbtn');let opened=false;
    btn.onclick=async()=>{if(opened)return;opened=true;btn.classList.add('open');dlg.querySelector('.tap').hidden=true;
      const bz=dlg.querySelector('.burst');for(let i=0;i<16;i++){const a=Math.PI*(1.05+i/16*.9)+(Math.random()-.5)*.3,r=80+Math.random()*70,e=document.createElement('i');
        e.style.setProperty('--x',Math.cos(a)*r+'px');e.style.setProperty('--y',Math.sin(a)*r+'px');e.style.animationDelay=(i*25)+'ms';bz.appendChild(e)}
      let bal=st&&st.balance;
      if(ch.length){try{const {data,error}=await sb.rpc('open_chests',{p_scope:SCOPE});if(error)throw error;bal=data.balance}
        catch(e){const er=dlg.querySelector('.err');er.hidden=false;er.textContent="Couldn't open it right now. Try again in a moment.";opened=false;btn.classList.remove('open');return}}
      setTimeout(()=>{dlg.querySelector('.got').classList.add('on');const rw=dlg.querySelector('.rows');rw.hidden=false;rw.querySelector('.nb').innerHTML=COIN+fmt(bal);
        dlg.querySelector('[data-m]').hidden=false;dlg.querySelector('[data-later]').hidden=false},380);
      set(Object.assign({},st,{chests:[],welcome:0,honorary:0,balance:bal}));
    };
    dlg.querySelector('[data-m]').onclick=()=>openMarket();
    dlg.querySelector('[data-later]').onclick=()=>dlg.close();
    show();
  }

  // guests: what they would have earned yesterday
  function guestView(){
    const w=st&&st.would;
    sheet('ch').innerHTML=head('Tokens are waiting')+`<div class="tb">
      <div class="stage"><div class="chestbtn" style="cursor:default">${CHEST}</div></div>
      <div class="got on"><div class="big">${COIN}${fmt(w.tokens)}</div><div class="why">You'd have earned ${fmt(w.tokens)} tokens yesterday${w.tier?' (top '+w.tier.replace('top','')+'%)':''}.</div></div>
      <p style="text-align:center">Sign in to keep your tokens and spend them in the market. Playing stays free, and you never have to sign in.</p>
      <button class="tbtn p" type="button" data-s>Save your progress</button><button class="tlink" type="button" data-later>Not now</button></div>`;
    wire();
    dlg.querySelector('[data-s]').onclick=()=>{dlg.close();window.DCAccount&&DCAccount.open()};
    dlg.querySelector('[data-later]').onclick=()=>dlg.close();
    show();
  }

  // the market
  let confirmId='', busy=false, mkErr='', mkGame='';
  function marketView(){
    const items=(st&&st.items)||[], owned=new Set((st&&st.owned)||[]), bal=(st&&st.balance)||0, guest=!st||st.guest;
    const byGame={};for(const it of items)(byGame[it.game]=byGame[it.game]||[]).push(it);
    const card=it=>{const own=owned.has(it.id),short=!guest&&!own&&bal<it.price;
      let b;
      if(own)b=`<span class="buy own">Owned</span>`;
      else if(guest)b=`<button class="buy" type="button" data-sign>${COIN}${fmt(it.price)}</button>`;
      else if(short)b=`<span class="buy short">${COIN}${fmt(it.price)} · ${fmt(it.price-bal)} more</span>`;
      else if(confirmId===it.id)b=`<button class="buy ask" type="button" data-buy="${esc(it.id)}">Buy for ${fmt(it.price)}?</button>`;
      else b=`<button class="buy" type="button" data-pick="${esc(it.id)}">${COIN}${fmt(it.price)}</button>`;
      return `<div class="it" data-game="${esc(it.game)}"><span class="rar ${esc(it.rarity)}">${esc(RAR[it.rarity]||it.rarity)}</span><div class="pv">${preview(it)}</div><b>${esc(it.name)}</b><small>${esc(it.blurb||'')}</small>${b}</div>`};
    sheet('mk').innerHTML=`<div class="th"><h2>Market</h2>${guest?'':`<span class="bal" title="Your tokens">${COIN}${fmt(bal)}</span>`}<button class="tx" type="button" aria-label="Close" data-x style="margin-left:${guest?'auto':'0'}">${X}</button></div>
      <div class="tb">
      ${guest?`<div class="guest"><p>Earn tokens by finishing every daily challenge, then spend them here. Sign in to start collecting.</p><button class="tbtn p" type="button" data-sign>Save your progress</button></div>`
             :`<p>Finish every daily challenge to fill tomorrow's chest. The better your daily total, the more tokens you get.</p>`}
      ${mkErr?`<p class="err">${esc(mkErr)}</p>`:''}
      ${Object.keys(byGame).map(g=>`<p class="mg" id="dcTkG-${esc(g)}">${esc(GAME[g]||g)}</p><div class="tkgrid">${byGame[g].map(card).join('')}</div>`).join('')||'<p class="note">New items are coming soon.</p>'}
      <p class="note">Items are just for fun: daily challenges stay the same for everyone.</p></div>`;
    wire();
    dlg.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>{dlg.close();window.DCAccount&&DCAccount.open()});
    dlg.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{confirmId=b.dataset.pick;mkErr='';marketView()});
    dlg.querySelectorAll('[data-buy]').forEach(b=>b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;b.textContent='Buying…';
      try{const {data,error}=await sb.rpc('buy_item',{p_scope:SCOPE,p_item:b.dataset.buy});if(error)throw error;
        set(Object.assign({},st,{balance:data.balance,owned:[...((st&&st.owned)||[]),data.item]}));confirmId='';mkErr=''}
      catch(e){mkErr=(e&&e.message)||'Something went wrong. Try again.';confirmId=''}
      busy=false;marketView()});
    if(mkGame){const h=dlg.querySelector('#dcTkG-'+CSS.escape(mkGame));if(h)setTimeout(()=>h.scrollIntoView({block:'start'}),30);mkGame=''}
  }
  // the market is its own game-style page (market.html); it switches on like a game
  function openMarket(game){if(/^\/market/.test(location.pathname)){if(game)location.hash=game;return}
    try{sessionStorage.setItem('dc.crton','1')}catch(e){}location.href='/market'+(game?'#'+game:'')}

  /* ---- homepage: a token pill in the header; the chest pops up on the first visit after it's filled ---- */
  function paintBtn(){
    if(!HOME)return;if(window.DCMeMenu){DCMeMenu.paint();return} // the account menu shows tokens instead of a pill
    const host=document.querySelector('.nav .hicons');if(!host)return;
    let b=document.getElementById('dcTkBtn');
    if(!st||!st.on){if(b)b.remove();return}
    style();
    if(!b){b=document.createElement('button');b.id='dcTkBtn';b.type='button';b.className='theme';
      b.addEventListener('click',()=>{if(st&&st.chests&&st.chests.length)chestView();else openMarket()});
      const acct=document.getElementById('dcAcctBtn');host.insertBefore(b,acct||host.firstChild)}
    const has=!!(st.chests&&st.chests.length)||st.welcome>0||st.honorary>0;
    b.classList.toggle('has',has);
    b.innerHTML=COIN+`<span>${st.guest?'':fmt(st.balance)}</span>`;
    const lbl=has?'Your chest is ready':st.guest?'Market':'Your tokens: '+fmt(st.balance)+'. Open the market';
    b.setAttribute('aria-label',lbl);b.title=lbl;
  }
  function autoShow(){
    if(!HOME||!st||!st.on)return;
    if(document.querySelector('dialog[open]'))return; // never on top of another sheet
    if((st.chests&&st.chests.length)||st.welcome>0||st.honorary>0){chestView();return}
    if(st.guest&&st.would&&st.would.tokens>0){const k='dc.tk.seen.'+st.would.date;try{if(sessionStorage.getItem(k)||LS.getItem(k))return;LS.setItem(k,'1')}catch(e){}guestView()}
  }

  window.DCTokens={ready,openChest:()=>{if(st&&!st.guest&&((st.chests&&st.chests.length)||st.welcome>0||st.honorary>0))chestView();else openMarket()},hasChest:()=>!!(st&&st.on&&!st.guest&&((st.chests&&st.chests.length)||st.welcome>0||st.honorary>0)),on:()=>!!(st&&st.on),owns:id=>!!(st&&st.on&&!st.guest&&(st.owned||[]).includes(id)),openMarket,refresh,state:()=>st};

  let lastUid=null,shown=false;
  sb.auth.onAuthStateChange((ev,session)=>{const uid=session&&session.user&&session.user.id;
    if(uid===lastUid)return;lastUid=uid;if(!uid)return;
    setTimeout(async()=>{await refresh();if(!shown&&HOME){shown=true;setTimeout(autoShow,900)}else if(HOME&&st&&!st.guest&&(st.welcome>0||st.honorary>0||(st.chests&&st.chests.length)))autoShow()},0)});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paintBtn);else paintBtn();
})();
