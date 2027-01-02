/* Dailycade on its own site: stands in for the claude.ai artifact database and player identity, backed by Supabase.
   It offers the same calls the games already use (claude.use('db') / claude.use('user')), so the game code stays the same.
   Everything lives in one table, public.docs (col, id, data). Leaderboards and settings are readable by anyone;
   a player can only write their own score row; settings and resets need the admin login (see admin.html). */
/* Sound plays alongside the player's own music (Spotify, podcasts) instead of pausing it, like native phone games.
   'ambient' also means the iPhone's silent switch mutes game sounds. Safari 16.4+; other browsers ignore it. */
try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch(e){}
/* Site-wide: a page or dialog that moves focus to its title (or any element only focused by script, tabindex=-1)
   never draws a focus ring on it. Real controls keep their keyboard ring. */
try{const st=document.createElement('style');st.textContent='[tabindex="-1"]:focus,dialog [autofocus]:not(button):not(a):not(input):focus{outline:none!important}dialog button[aria-label="Close"],dialog button.ghm{width:40px!important;height:40px!important;min-width:0!important;min-height:0!important;flex:none}' /* every modal\'s close button is 40 by 40 */;(document.head||document.documentElement).appendChild(st)}catch(e){}
(function(){
  /* staging.dailycadegames.com (and Vercel preview links) keep their own data: every collection gets a 'stg_' prefix,
     so testing there never touches the live leaderboards, feedback or settings */
  const H=location.hostname, STG=/^staging\./.test(H)||(/\.vercel\.app$/.test(H)&&H!=='dailycade.vercel.app');
  const P=STG?'stg_':'';
  window.DC_STAGING=STG;
  /* staging only: open a game with ?firsttime to play it like a brand-new player on this device.
     Clears that game's saved progress (daily played, bests, hand, achievements, guided round) but keeps sound settings. */
  if(STG&&/[?&#]firsttime\b/.test(location.search+location.hash)){try{
    const g=(location.pathname.match(/\/(gambit|dropface|slice|trace|spiral|frames|rings|snipe)(\.html)?$/)||[])[1];
    if(g){const keep=/(\.sfx|\.music|\.musicVol|\.muted|\.epoch|\.resetAt)$/;
      for(const k of Object.keys(localStorage))if((k.startsWith(g+'.')||k.startsWith(g+'-')||k.startsWith(g+'1.'))&&!keep.test(k))localStorage.removeItem(k);
      localStorage.removeItem('dc.coach.'+g);
      history.replaceState(null,'',location.pathname)}}catch(e){}}
  if(STG){const tag=()=>{if(document.getElementById('dcStg'))return;const t=document.createElement('div');t.id='dcStg';t.textContent='Staging';t.setAttribute('aria-hidden','true');
    t.style.cssText='position:fixed;right:8px;bottom:8px;z-index:2147483647;padding:4px 9px;border-radius:999px;background:#ff8a1f;color:#1a0d02;font:800 11px/1.2 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.4)';
    const br=document.querySelector('.side .brand'); // admin: sits above the logo in the sidebar
    if(br){t.style.position='static';t.style.alignSelf='flex-start';t.style.display='inline-block';t.style.margin='0 0 12px';t.style.boxShadow='none';br.parentNode.insertBefore(t,br)}
    else{if(/^\/(index(\.html)?)?$/.test(location.pathname)){t.style.bottom='auto';t.style.right='auto';t.style.top='4px';t.style.left='6px'} // homepage: top-left
      document.body.appendChild(t)}};document.body?tag():document.addEventListener('DOMContentLoaded',tag);
    // orange favicon and home-screen icon, so a staging tab or saved app can't be mistaken for the real one
    const swap=(sel,attr,v)=>{let l=document.querySelector(sel);if(!l){l=document.createElement('link');l.rel=sel.match(/rel="([^"]+)"/)[1];document.head.appendChild(l)}l.setAttribute(attr,v)};
    try{swap('link[rel="icon"]','href','/favicon-staging.svg');swap('link[rel="apple-touch-icon"]','href','https://dailycadegames.com/apple-touch-icon-staging-v2.png');swap('link[rel="manifest"]','href','/site-staging.webmanifest');
      const tt=document.querySelector('meta[name="apple-mobile-web-app-title"]');if(tt)tt.content='DC Staging'}catch(e){}
    try{const m=document.createElement('meta');m.name='robots';m.content='noindex,nofollow';document.head.appendChild(m)}catch(e){}}
  const SB_URL='https://qtcxlnchxztinnzbuwmd.supabase.co';
  const SB_KEY='sb_publishable_Mh7eThLTfeBTyY_8lRWv3w_OLI7KriP'; // publishable key: safe in the page, the database rules do the guarding
  let sb=null;
  // lock: run auth steps straight away instead of queueing on a browser-wide lock; with several Dailycade tabs open
  // (e.g. a game, the homepage and admin) that lock can stall forever and admin never finishes checking your sign-in
  const noLock=async(name,timeout,fn)=>await fn();
  try{sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,lock:noLock}})}catch(e){console.warn('Dailycade: database unavailable',e)}
  window.DCSB=sb;

  // every visitor gets a quiet anonymous sign-in the first time they need one (to post a score); it's remembered on this device
  let authP=null;
  function ensureAuth(){
    if(authP)return authP;
    authP=(async()=>{
      const {data:{session}}=await sb.auth.getSession();
      if(session&&session.user)return session.user;
      const {data,error}=await sb.auth.signInAnonymously();
      if(error)throw error;
      return data.user;
    })();
    authP.catch(()=>{authP=null});
    return authP;
  }
  sb&&sb.auth.onAuthStateChange(()=>{authP=null}); // a sign-in or sign-out (admin) changes who we are

  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const snap=(id,row)=>({id,exists:!!row,data:()=>row?clone(row.data):undefined});
  const split=path=>{const i=path.lastIndexOf('/');return [P+path.slice(0,i),path.slice(i+1)]};
  const T=()=>sb.from('docs');
  const fail=r=>{if(r.error)throw r.error;return r};

  /* ---- live updates: one realtime channel per collection, plus a slow poll in case realtime drops ---- */
  const watchers={}; // col -> {fns:Set, ch, t}
  function fire(col,now){const w=watchers[col];if(!w)return;clearTimeout(w.t);w.t=setTimeout(()=>{w.last=Date.now();w.fns.forEach(f=>{try{f()}catch(e){}})},now?0:1500+Math.random()*1000)}
  function watch(col,fn){
    let w=watchers[col];
    if(!w){
      w=watchers[col]={fns:new Set(),ch:null,t:0};
      try{w.ch=sb.channel('dc-'+col).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'col=eq.'+col},()=>fire(col)).subscribe(st=>{w.live=st==='SUBSCRIBED'})}catch(e){}
    }
    w.fns.add(fn); fn();
    return ()=>{w.fns.delete(fn)};
  }
  // refresh by polling only when realtime is down (every 30s), otherwise a slow safety refresh every 5 min
  setInterval(()=>{if(document.visibilityState!=='visible')return;const now=Date.now();
    for(const c of Object.keys(watchers)){const w=watchers[c];if(!w.live||now-(w.last||0)>300000)fire(c,true)}},30000);
  // coming back to the tab: refresh if it's been more than a minute
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){const now=Date.now();Object.keys(watchers).forEach(c=>{if(now-(watchers[c].last||0)>60000)fire(c,true)})}});

  /* ---- documents ---- */
  function doc(path){
    const [col,id]=split(path);
    const ref={
      id,
      async get(){const r=fail(await T().select('id,data').eq('col',col).eq('id',id).maybeSingle());return snap(id,r.data)},
      async set(data){await ensureAuth();fail(await T().upsert({col,id,data:clone(data)||{}},{onConflict:'col,id'}));fire(col,true)},
      async update(part){const s=await ref.get();await ref.set(Object.assign({},s.exists?s.data():{},part))},
      async delete(){await ensureAuth();fail(await T().delete().eq('col',col).eq('id',id));fire(col,true)},
      onSnapshot(cb,err){return watch(col,()=>ref.get().then(cb,e=>err&&err(e)))}
    };
    return ref;
  }

  /* ---- collections and simple queries: where(field,'==',v), orderBy(field,'desc'), limit(n) ---- */
  function query(col,q){
    q=q||{w:[],o:null,l:0};
    const run=async()=>{
      const sel=q.f?'id,'+q.f.map(f=>f+':data->'+f).join(','):'id,data';
      let b=T().select(sel).eq('col',col);
      for(const [f,op,v] of q.w){if(op!=='==')throw new Error('Only == filters are supported');b=b.eq('data->>'+f,String(v))}
      if(q.o)b=b.order('data->'+q.o[0],{ascending:q.o[1]!=='desc',nullsFirst:false});
      b=b.limit(q.l||1000);
      const r=fail(await b);
      const docs=(r.data||[]).map(row=>snap(row.id,q.f?{data:Object.fromEntries(q.f.filter(f=>row[f]!==undefined&&row[f]!==null).map(f=>[f,row[f]]))}:row));
      return {docs,size:docs.length,empty:!docs.length,forEach:f=>docs.forEach(f)};
    };
    return {
      where:(f,op,v)=>query(col,{...q,w:[...q.w,[f,op,v]]}),
      orderBy:(f,dir)=>query(col,{...q,o:[f,dir||'asc']}),
      limit:n=>query(col,{...q,l:n}),
      fields:(...f)=>query(col,{...q,f:f.flat().filter(x=>/^[A-Za-z_][A-Za-z0-9_]*$/.test(x))}), // only download these fields
      doc:id=>doc(col.slice(P.length)+'/'+id),
      get:run,
      onSnapshot(cb,err){return watch(col,()=>run().then(cb,e=>err&&err(e)))}
    };
  }

  const db={doc,collection:col=>query(P+col)};
  const user={
    async id(){return (await ensureAuth()).id},
    async profiles(){return {}} // players are anonymous for now: the leaderboard shows their initials
  };
  /* ---- play stats: DCTrack('gambit','start_daily') adds one to today's count (see admin > Stats) ---- */
  /* ---- daily streaks, kept on this device (no accounts yet): finishing a daily on back-to-back days builds the streak.
     One per game, plus '*' for the whole site (any daily counts). Stored as {game:{last:'YYYY-MM-DD',cur,best}}. ---- */
  const SK='dc.streaks',ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const today=()=>ymd(new Date()),yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return ymd(d)};
  const sRead=()=>{try{return JSON.parse(localStorage.getItem(SK)||'{}')||{}}catch(e){return {}}};
  window.DCStreak={
    record(game){try{const all=sRead(),t=today(),y=yesterday();
      for(const k of [game,'*']){const s=all[k]||{cur:0,best:0};if(s.last===t)continue;s.cur=s.last===y?s.cur+1:1;s.best=Math.max(s.best||0,s.cur);s.last=t;all[k]=s}
      localStorage.setItem(SK,JSON.stringify(all))}catch(e){}
      [0,400,1500].forEach(ms=>setTimeout(()=>{try{pill()}catch(e){}},ms))}, // the summary may already be up: look again for its pill and score
    // current streak (0 once a day is missed), best ever, and whether today's daily is already done
    // today's daily score, read off the summary (the biggest number it shows today, since it counts up)
    score(game,v){try{const all=sRead(),s=all[game],t=today();if(!s||s.last!==t||!isFinite(v))return;const old=s.score&&s.score.d===t?s.score.v:-Infinity;if(v<=old)return;s.score={d:t,v};localStorage.setItem(SK,JSON.stringify(all))}catch(e){}},
    get(game){const s=sRead()[game||'*']||{},t=today(),alive=s.last===t||s.last===yesterday();return {cur:alive?s.cur||0:0,best:s.best||0,today:s.last===t,score:s.score&&s.score.d===t?s.score.v:null}}
  };
  /* daily summaries: note today's score for the streaks menu (no label is shown in the game; streaks live on the Dailycade homepage) */
  function pill(){
    document.querySelectorAll('#oSub,.ssub').forEach(sub=>{
      const m=/^(\w+) Daily challenge No\./i.exec(sub.textContent||'');if(!m)return;const g=m[1].toLowerCase(),st=DCStreak.get(g);if(!st.today)return;
      const box=sub.closest('dialog'),big=box&&box.querySelector('.sbig strong');if(!big)return;
      const v=parseInt((big.textContent||'').replace(/[^\d-]/g,''),10);if(isFinite(v))DCStreak.score(g,v)})}
  let pillQ=0;const pillSoon=()=>{if(!pillQ)pillQ=requestAnimationFrame(()=>{pillQ=0;pill()})};
  const streakWatch=()=>{if(/\/(gambit|dropface|slice|trace|spiral|frames|rings|snipe)(\.html)?$/.test(location.pathname)||document.getElementById('oSub'))
    new MutationObserver(pillSoon).observe(document.body,{subtree:true,childList:true,characterData:true})};
  if(document.body)streakWatch();else addEventListener('DOMContentLoaded',streakWatch);
  /* challenge funnel: someone who arrived from a challenge link and then plays (and beats it) that same day */
  const CK=g=>'dc.chal.'+g,cRead=g=>{try{const e=JSON.parse(localStorage.getItem(CK(g))||'null');return e&&e.d===today()?e:null}catch(e){return null}},cSave=(g,e)=>{try{localStorage.setItem(CK(g),JSON.stringify(e))}catch(x){}};
  window.DCChal={arrived(game,score){const v=parseInt(score,10);if(!game||!isFinite(v))return;const e=cRead(game);if(e&&e.s===v)return;cSave(game,{d:today(),s:v})}};
  const chal=(game,name)=>{const e=cRead(game);if(!e)return;
    if(name==='start_daily'&&!e.p){e.p=1;cSave(game,e);window.DCTrack(game,'challenge_played')}
    if(name==='finish_daily'&&!e.b)[2500,5000,9000].forEach(ms=>setTimeout(()=>{const x=cRead(game);if(!x||x.b)return;const sc=DCStreak.get(game).score; // the summary's score settles after its count-up
      if(sc!=null&&sc>x.s){x.b=1;cSave(game,x);window.DCTrack(game,'challenge_beaten')}},ms))};
  window.DCTrack=(game,name)=>{if(name==='finish_daily')DCStreak.record(game); // streaks count on staging too
    if(name==='start_daily'||name==='finish_daily')try{chal(game,name)}catch(e){}
    if(STG)return;try{ // staging plays don't count in admin > Activity
    ensureAuth().catch(()=>null).then(()=>sb.rpc('track',{p_game:game,p_name:name})).then(()=>{},()=>{})}catch(e){}};
  window.claude={use:async n=>{
    if(!sb)throw new Error('Database unavailable');
    if(n==='db')return db;
    if(n==='user')return user;
    throw new Error('Not available: '+n);
  }};
})();
/* player accounts (optional "Save your progress"): every page but admin */
try{if(window.DCSB&&!/\/admin(\.html)?$/.test(location.pathname)){const s=document.createElement('script');s.src='/dc-account.js?v=15';document.head.appendChild(s);const t=document.createElement('script');t.src='/dc-tokens.js?v=49';document.head.appendChild(t)}}catch(e){}
/* house bot: one labeled bot player ("CPU") posts a daily score in each live game through the day when few people have played
   (server job bot_tick). Game leaderboards add a BOT tag; it earns no tokens and never appears on all-time boards. */
window.DCBot={
  label(el,key){if(!el||el.querySelector('.dcbot'))return;if(!el.textContent.trim()||/^(Someone|Player|Nameless)$/.test(el.textContent))el.textContent='CPU';
    const t=document.createElement('span');t.className='dcbot';t.textContent='BOT';t.title='A house bot: it plays every daily so there is always a score to beat';el.append(t);
    if(!document.getElementById('dcBotCss')){const s=document.createElement('style');s.id='dcBotCss';
      s.textContent='.dcbot{display:inline-block;margin-left:6px;padding:1px 5px;border-radius:4px;font:800 9.5px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.08em;vertical-align:2px;background:rgba(127,127,127,.22);color:inherit;opacity:.85}';
      document.head.appendChild(s)}}};

/* Every way into a game (or the Store) opens it with the tube-TV switch-on (dc-crt.js reads dc.crton): homepage cards, the account menu,
   the Store, Updates posts, any link on any page. Links that already set it (Play game, the game menu) are unaffected. */
document.addEventListener('click',function(e){
  if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a||a.target==='_blank')return;
  let u;try{u=new URL(a.getAttribute('href'),location.href)}catch(err){return}
  if(u.origin!==location.origin||!/^\/(gambit|dropface|slice|trace|spiral|frames|rings|snipe|market)(\.html)?\/?$/.test(u.pathname))return;
  if(u.pathname.replace(/\.html$|\/$/,'')===location.pathname.replace(/\.html$|\/$/,''))return; // same game: no switch-on
  try{sessionStorage.setItem('dc.crton','1')}catch(err){}
},true);
