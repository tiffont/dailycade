/* Dailycade on its own site: stands in for the claude.ai artifact database and player identity, backed by Supabase.
   It offers the same calls the games already use (claude.use('db') / claude.use('user')), so the game code stays the same.
   Everything lives in one table, public.docs (col, id, data). Leaderboards and settings are readable by anyone;
   a player can only write their own score row; settings and resets need the admin login (see admin.html). */
(function(){
  /* staging.dailycadegames.com (and Vercel preview links) keep their own data: every collection gets a 'stg_' prefix,
     so testing there never touches the live leaderboards, feedback or settings */
  const H=location.hostname, STG=/^staging\./.test(H)||(/\.vercel\.app$/.test(H)&&H!=='dailycade.vercel.app');
  const P=STG?'stg_':'';
  window.DC_STAGING=STG;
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
  /* the streak pill on every daily summary: it sits under the "<Game> Daily challenge No. N" line, and only there */
  const PILL_CSS='.dcstreak{display:inline-flex;align-self:flex-start;width:max-content;align-items:center;gap:6px;margin-top:10px;padding:4px 12px 4px 9px;border-radius:999px;background:rgba(242,160,40,.16);color:#ffc861;font-size:14px;line-height:20px;font-weight:600;letter-spacing:0;text-transform:none;white-space:nowrap}'+
    '.ssub+.dcstreak{margin-top:-28px}.dcstreak svg{width:16px;height:16px;flex:none}.dcstreak .dcbest{font-weight:500;opacity:.7}';
  const FLAME='<svg viewBox="0 0 24 24" fill="none" stroke="#ffb02e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4 0 7-2.7 7-6.6 0-3.6-2.4-5.9-4.1-8.3-.5 2-1.6 3.2-2.9 3.7.3-3.4-1.1-6.4-4-8.8.2 3.2-1.4 5.4-3 7.6C3.9 11.2 5 13 5 15.4 5 19.3 8 22 12 22z"/></svg>';
  function pill(){
    document.querySelectorAll('#oSub,.ssub').forEach(sub=>{
      const m=/^(\w+) Daily challenge No\./.exec(sub.textContent||''),next=sub.nextElementSibling,has=next&&next.classList.contains('dcstreak');
      const st=m&&DCStreak.get(m[1].toLowerCase());
      if(st&&st.today){const box=sub.closest('dialog'),big=box&&box.querySelector('.sbig strong');if(big){const v=parseInt((big.textContent||'').replace(/[^\d-]/g,''),10);if(isFinite(v))DCStreak.score(m[1].toLowerCase(),v)}}
      if(!st||!st.cur){if(has)next.remove();return}
      const html=FLAME+'<span>'+(st.cur===1?'Streak started':st.cur+'-day streak')+'</span>'+(st.best>st.cur?'<span class="dcbest">· Best '+st.best+'</span>':'');
      if(has){if(next.innerHTML!==html)next.innerHTML=html;return}
      if(!document.getElementById('dcStreakCss')){const c=document.createElement('style');c.id='dcStreakCss';c.textContent=PILL_CSS;document.head.append(c)}
      const el=document.createElement('div');el.className='dcstreak';el.innerHTML=html;sub.after(el)})}
  let pillQ=0;const pillSoon=()=>{if(!pillQ)pillQ=requestAnimationFrame(()=>{pillQ=0;pill()})};
  const streakWatch=()=>{if(/\/(gambit|dropface|slice|trace|spiral|frames|rings)(\.html)?$/.test(location.pathname)||document.getElementById('oSub'))
    new MutationObserver(pillSoon).observe(document.body,{subtree:true,childList:true,characterData:true})};
  if(document.body)streakWatch();else addEventListener('DOMContentLoaded',streakWatch);
  window.DCTrack=(game,name)=>{if(name==='finish_daily')DCStreak.record(game); // streaks count on staging too
    if(STG)return;try{ // staging plays don't count in admin > Activity
    ensureAuth().catch(()=>null).then(()=>sb.rpc('track',{p_game:game,p_name:name})).then(()=>{},()=>{})}catch(e){}};
  window.claude={use:async n=>{
    if(!sb)throw new Error('Database unavailable');
    if(n==='db')return db;
    if(n==='user')return user;
    throw new Error('Not available: '+n);
  }};
})();
