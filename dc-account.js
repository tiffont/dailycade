/* Dailycade player accounts (optional "Save your progress").
   Every visitor is already a quiet anonymous Supabase user (dc-db.js). An email link attaches the email to that same user
   when the email is new; Google always signs in (Supabase joins it to the account with the same verified email).
   Signing into an existing account merges this device's progress into it.

   What follows the account: every localStorage key that belongs to the site or a game (streaks, today's daily status,
   bests, unlocks, the Gambit hand, sound settings, leaderboard initials, picture). It's stored per site in
   public.player_state (staging and live keep separate copies), and pushed a few seconds after any change.
   The profile (3 initials + an emoji picture) lives in public.profiles.

   DCAccount.open()          the account sheet (sign in, or your profile when signed in)
   DCAccount.user()          the signed-in (non-anonymous) user, or null
   On the homepage a person button is added to the header; it shows your emoji once you've signed in. */
(function(){
  const sb=window.DCSB; if(!sb||window.DCAccount)return;
  const SCOPE=window.DC_STAGING?'staging':'live';
  const LS=window.localStorage;
  // keys that follow the account: the site's own (dc.) and each game's; not admin/tracking/session bits or Supabase's own
  const SYNC=k=>/^(dc\.|gambit|dropface|slice|trace|spiral|frames|rings)/.test(k)&&!/^dc\.(admin|trk|live|boards|hidden|acct|tk)/.test(k);
  const KEEP_ON_SIGNOUT=/(\.sfx|\.music|\.musicVol|\.muted|-muted|\.theme)$/; // sound and theme stay on the device after signing out
  // pictures (Dec 29): 3D objects from the games, pre-rendered to /avatars/<id>.png; stored as 'av:<id>' (old emoji picks fall back to the default)
  const AVATARS=[['slice-apple','Apple'],['slice-donut','Donut'],['slice-cupcake','Cupcake'],['slice-duck','Duck'],['slice-rocket','Rocket'],['slice-crown','Crown'],
    ['slice-dino','Dinosaur'],['slice-octopus','Octopus'],['slice-whale','Whale'],['slice-mushroom','Mushroom'],['slice-icecream','Ice cream'],['slice-pineapple','Pineapple'],
    ['dropface-eyeball','Eyeball'],['dropface-cookie','Cookie'],['dropface-blackhole','Black hole'],['frames-disco','Disco ball'],['frames-lava','Lava ball'],['frames-melon','Watermelon ball'],
    ['frames-planet','Planet ball'],['dailycade-chest','Chest'],['dailycade-chest-open','Open chest']].map(([id,name])=>({v:'av:'+id,id,name,src:'/avatars/'+id+'.png'}));
  const avOf=v=>v&&AVATARS.find(a=>a.v===v)||null;
  // Dec 29: apple, donut and cupcake are free; the rest are bought in the Store (item 'pfp-<id>'); while tokens are off, every picture is free
  const PFP_FREE=['slice-apple','slice-donut','slice-cupcake'];
  const avOwned=a=>PFP_FREE.includes(a.id)||!(window.DCTokens&&DCTokens.on&&DCTokens.on())||DCTokens.owns('pfp-'+a.id);
  const mine=()=>AVATARS.filter(avOwned);
  const STORE_TILE=`<a class="avcta" href="/market#pfp">More pictures in the Store<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`;
  const pic=(v,cls)=>{const a=avOf(v);return a?`<img class="${cls||'dcav'}" src="${a.src}" alt="" draggable="false">`:''};
  const EMOJI=AVATARS.map(a=>a.v);
  const real=u=>!!(u&&!u.is_anonymous);
  let user=null, pulled=false;

  /* ---- saved progress ---- */
  const snapshot=()=>{const o={};for(const k of Object.keys(LS))if(SYNC(k))o[k]=LS.getItem(k);return o};
  const S=Storage.prototype,setI=S.setItem,remI=S.removeItem;
  let pushT=0;
  const pushNow=async()=>{clearTimeout(pushT);if(!real(user)||!pulled)return;
    try{await sb.from('player_state').upsert({uid:user.id,scope:SCOPE,data:snapshot(),updated_at:new Date().toISOString()})}catch(e){}};
  const push=()=>{if(!real(user)||!pulled)return;clearTimeout(pushT);pushT=setTimeout(pushNow,2500)};
  S.setItem=function(k,v){setI.call(this,k,v);if(this===LS&&SYNC(k))push()};
  S.removeItem=function(k){remI.call(this,k);if(this===LS&&SYNC(k))push()};
  addEventListener('pagehide',()=>{if(pushT)pushNow()});

  // bring the account's progress onto this device: numbers keep the higher value (bests, times), anything else takes the account's copy
  async function pull(){
    const {data,error}=await sb.from('player_state').select('data').eq('uid',user.id).eq('scope',SCOPE).maybeSingle();
    if(error)throw error;
    const srv=(data&&data.data)||{};let changed=false;
    for(const [k,v] of Object.entries(srv)){if(!SYNC(k)||typeof v!=='string')continue;const l=LS.getItem(k);let nv=v;
      if(l!=null&&l!==''&&v!==''&&isFinite(+l)&&isFinite(+v))nv=String(Math.max(+l,+v));
      if(l!==nv){setI.call(LS,k,nv);changed=true}}
    pulled=true;await pushNow();
    return changed;
  }
  async function loadProfile(){
    try{const {data}=await sb.from('profiles').select('initials,emoji').eq('uid',user.id).maybeSingle();
      if(data){if(data.emoji)setI.call(LS,'dc.emoji',data.emoji);if(data.initials)setI.call(LS,'dc.initials',data.initials)}
      else await saveProfile()}catch(e){}
  }
  async function saveProfile(){
    if(!real(user))return;
    const ini=(LS.getItem('dc.initials')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3),emo=LS.getItem('dc.emoji')||null;
    try{await sb.from('profiles').upsert({uid:user.id,initials:ini||null,emoji:emo,updated_at:new Date().toISOString()})}catch(e){}
  }

  async function onUser(u,fresh){
    user=u;paintBtn();
    if(!real(u)){pulled=false;return}
    try{
      await loadProfile();
      const changed=await pull();
      // right after signing in, reload once so every game picks up the account's progress (today's dailies, bests, hand)
      if(fresh||sessionStorage.getItem('dc.acct.pending')){sessionStorage.removeItem('dc.acct.pending');if(changed){location.reload();return}}
    }catch(e){console.warn('Dailycade: could not load your saved progress',e)}
    paintBtn();if(dlg&&dlg.open)paint();
  }

  /* ---- signing in ---- */
  const back=()=>location.origin+location.pathname;
  async function current(){const {data:{session}}=await sb.auth.getSession();return session&&session.user}
  async function anonUser(){let u=await current();if(!u){const r=await sb.auth.signInAnonymously();u=r.data&&r.data.user}return u}
  async function google(){
    sessionStorage.setItem('dc.acct.pending','google');
    // always a real Google sign-in: Supabase joins it to the existing account with the same verified email (so an email-link
    // account and Google with that email are one account), or makes a new one; this device's progress is merged in after
    const r=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:back()}});if(r.error)throw r.error;
  }
  // Google's own button (Google Identity Services): the sign-in opens on our page and Google shows "continue to dailycadegames.com"
  // instead of the Supabase address. Google hands back an ID token that Supabase checks (signInWithIdToken). If Google's script
  // can't load (blocked, offline), our own button stays and uses the redirect sign-in above.
  const GCID='789516497571-m6igcrsiue4mplp2v5ueqq9clj6vmhi7.apps.googleusercontent.com';
  let gisP=null;
  const loadGis=()=>gisP||(gisP=new Promise((ok,no)=>{if(window.google&&window.google.accounts&&window.google.accounts.id)return ok();
    const sc=document.createElement('script');sc.src='https://accounts.google.com/gsi/client';sc.async=true;sc.onload=()=>ok();sc.onerror=()=>{gisP=null;no(new Error('gis'))};document.head.appendChild(sc)}));
  const sha256=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
  async function mountGis(box){
    try{await loadGis()}catch(e){return}
    if(!box.isConnected)return;
    const raw=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
    const gid=window.google.accounts.id; // (window.: this file's own google() is the redirect sign-in)
    gid.initialize({client_id:GCID,nonce:await sha256(raw),use_fedcm_for_button:true,itp_support:true,
      callback:async res=>{
        sessionStorage.setItem('dc.acct.pending','google');
        const r=await sb.auth.signInWithIdToken({provider:'google',token:res.credential,nonce:raw});
        if(r.error){sessionStorage.removeItem('dc.acct.pending');err=r.error.message||'Google sign-in failed. Try again.';view='main';paint()}
      }});
    if(!box.isConnected)return;
    const w=Math.max(200,Math.min(400,Math.round(box.getBoundingClientRect().width)||320));
    const slot=document.createElement('div');slot.className='agbtn';box.appendChild(slot);
    gid.renderButton(slot,{type:'standard',theme:isDark()?'filled_black':'outline',size:'large',text:'continue_with',shape:'rectangular',logo_alignment:'center',width:w});
    box.classList.add('gis');
  }
  async function emailLink(email){
    sessionStorage.setItem('dc.acct.pending','email');
    const u=await anonUser();
    if(u&&u.is_anonymous){ // attach the email to this device's player (Supabase emails a confirm link)
      const r=await sb.auth.updateUser({email},{emailRedirectTo:back()});
      if(!r.error)return;
      if(!/already|registered|exists/i.test(r.error.message||''))throw r.error;
    }
    const r=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:back(),shouldCreateUser:true}}); // email already has an account: sign into it
    if(r.error)throw r.error;
  }

  async function signOut(){
    await pushNow();
    try{await sb.auth.signOut()}catch(e){}
    for(const k of Object.keys(LS))if(SYNC(k)&&!KEEP_ON_SIGNOUT.test(k))remI.call(LS,k); // your progress stays on your account, not on this device
    try{remI.call(LS,'dc.tk.cache')}catch(e){} // and so do your tokens
    location.reload();
  }
  async function deleteAccount(){
    const r=await sb.rpc('delete_my_account');if(r.error)throw r.error;
    try{await sb.auth.signOut({scope:'local'})}catch(e){}
    try{remI.call(LS,'dc.tk.cache')}catch(e){}
    for(const k of Object.keys(LS))if(SYNC(k)&&!KEEP_ON_SIGNOUT.test(k))remI.call(LS,k);
    location.reload();
  }

  /* ---- the sheet ---- */
  const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
  const css=`
.dcac{border:0;padding:0;margin:auto;width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 24px);border-radius:12px;background:var(--a-bg);color:var(--a-ink);
  font:15px/1.45 "Plus Jakarta Sans",-apple-system,system-ui,sans-serif;box-shadow:0 24px 60px -12px rgba(0,0,0,.45);overflow:auto;
  --a-bg:#fff;--a-ink:#0d0d0d;--a-muted:#707070;--a-soft:#f4f4f2;--a-line:#e3e3e0}
.dcac.dark{--a-bg:#161616;--a-ink:#f2f2f0;--a-muted:#9a9a97;--a-soft:#222;--a-line:#2e2e2e}
.dcac::backdrop{background:rgba(0,0,0,.55)}
.dcac *{box-sizing:border-box}
.dcac .ah{display:flex;align-items:center;gap:10px;padding:18px 20px 4px}
.dcac h2{margin:0;font-size:19px;font-weight:700}
.dcac .ax{margin-left:auto;width:34px;height:34px;border:0;border-radius:50%;background:var(--a-soft);color:var(--a-ink);cursor:pointer;display:grid;place-items:center}
.dcac .ax svg{width:16px;height:16px}
.dcac .ab{padding:8px 20px 22px;display:flex;flex-direction:column;gap:14px}
.dcac p{margin:0;color:var(--a-muted);font-size:14px}
.dcac .abtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:52px;border:0;border-radius:10px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
.dcac .abtn.g{background:var(--a-soft);color:var(--a-ink);box-shadow:inset 0 0 0 1px var(--a-line)}
.dcac .abtn.g svg{width:20px;height:20px}
.dcac .agis{min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center}.dcac .agis.gis>.abtn{display:none}.dcac .agbtn{display:flex;justify-content:center;width:100%;min-height:44px;color-scheme:light} /* Google's button is an iframe: matching color-scheme keeps its frame transparent instead of a white box in dark mode */
.dcac .agbtn iframe{color-scheme:light;background:transparent!important}
.dcac .abtn.p{background:#9deba8;color:#0b2a12;box-shadow:0 4px 0 #4f9a5c;margin-bottom:4px}
.dcac .abtn.p:active{transform:translateY(3px);box-shadow:0 1px 0 #4f9a5c}
.dcac .abtn[disabled]{opacity:.55;cursor:default}
.dcac .aor{display:flex;align-items:center;gap:12px;color:var(--a-muted);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.dcac .aor::before,.dcac .aor::after{content:"";flex:1;height:1px;background:var(--a-line)}
.dcac input{width:100%;height:48px;padding:0 14px;border:0;border-radius:10px;background:var(--a-soft);color:var(--a-ink);font:inherit;font-size:16px;box-shadow:inset 0 0 0 1px var(--a-line)}
.dcac input:focus{outline:2px solid #9deba8;outline-offset:1px}
.dcac .alab{font-size:13px;font-weight:700;margin:0 0 -6px}
.dcac .aerr{color:#e5484d;font-size:13px;margin:-4px 0 0}
.dcac .aava{display:flex;align-items:center;gap:14px}
.dcac .aava b{display:block;width:64px;height:64px;border-radius:50%;background:var(--a-soft);font-size:34px;line-height:64px;text-align:center;font-weight:400;box-shadow:inset 0 0 0 1px var(--a-line);flex:none;overflow:hidden;color:var(--a-muted)}
.dcac .aava b svg{width:34px;height:34px;margin-top:15px}
.dcac .aava b:has(img){display:grid;place-items:center}
.dcac .aava div{min-width:0}.dcac .aava strong{display:block;font-size:15px}.dcac .aava span{display:block;color:var(--a-muted);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dcac .aemo{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.dcac .aemo img,.dcac .aava img{width:84%;height:84%;object-fit:contain;pointer-events:none}
.dcac .aemo button{aspect-ratio:1;border:0;border-radius:10px;background:var(--a-soft);font-size:22px;line-height:1;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;color:var(--a-muted)}
.dcac .aemo button svg{width:22px;height:22px}
.dcac .aemo button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #9deba8}
.dcac .aini{text-transform:uppercase;letter-spacing:.3em;font-weight:800;max-width:140px}
.dcac .arow{display:flex;gap:10px}
.dcac .alink{border:0;background:none;color:var(--a-muted);font:inherit;font-size:14px;cursor:pointer;padding:6px 0;text-decoration:underline;text-underline-offset:3px;align-self:center}
.dcac .alink.red{color:#e5484d}
.dcac .abtn.red{background:#e5484d;color:#fff}`;
  const PERSON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>';
  let dlg=null, view='main', sentTo='', err='';
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const G='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  function paint(){
    if(!dlg)return;dlg.classList.toggle('dark',isDark());
    let body='',title='Save your progress';
    if(real(user)&&view==='delete'){title='Delete your account?';
      body=`<p>This removes your sign-in, your saved progress and your scores. It can't be undone.</p>
        <button class="abtn red" type="button" data-a="del">Delete my account</button><button class="alink" type="button" data-a="main">Cancel</button>`}
    else if(real(user)){title='Your account';
      const emo=LS.getItem('dc.emoji'),ini=LS.getItem('dc.initials')||'',who=user.email||(user.user_metadata&&user.user_metadata.email)||'';
      body=`<div class="aava"><b>${pic(emo)||PERSON}</b><div><strong>${ini?esc(ini):'Player'}</strong><span>${who?'Signed in as '+esc(who):'Signed in'}</span></div></div>
        <p class="alab">Your picture</p><div class="aemo"><button type="button" data-e="-" aria-pressed="${!avOf(emo)}" aria-label="No picture, use the default">${PERSON}</button>${mine().map(a=>`<button type="button" data-e="${a.v}" aria-pressed="${a.v===emo}" aria-label="${a.name}" title="${a.name}">${pic(a.v)}</button>`).join('')}</div>${mine().length<AVATARS.length?STORE_TILE:''}
        <p class="alab">Leaderboard initials</p><input class="aini" id="dcAcIni" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(ini)}" aria-label="Leaderboard initials">
        <p>Your streaks, scores and unlocks are saved to your account and follow you to any device you sign in on.</p>
        <button class="abtn g" type="button" data-a="out">Sign out</button><button class="alink red" type="button" data-a="delete">Delete account</button>`}
    else if(view==='sent'){title='Check your email';
      body=`<p>We sent a sign-in link to <b>${esc(sentTo)}</b>. Open it on this device to finish. It can take a minute to arrive.</p>
        <button class="alink" type="button" data-a="main">Use a different email</button>`}
    else body=`<p>Sign in to keep your streaks, scores and unlocks on every device. Playing stays free, and you never have to sign in.</p>
        <div class="agis"><button class="abtn g" type="button" data-a="google">${G}<span>Continue with Google</span></button></div>
        <div class="aor">or</div>
        <input type="email" id="dcAcEmail" placeholder="you@email.com" autocomplete="email" inputmode="email" aria-label="Email">
        ${err?`<p class="aerr">${esc(err)}</p>`:''}
        <button class="abtn p" type="button" data-a="email">Email me a sign-in link</button>`;
    dlg.innerHTML=`<div class="ah"><h2 id="dcAcT" tabindex="-1" autofocus>${title}</h2><button class="ax" type="button" aria-label="Close" data-a="close">${X}</button></div><div class="ab">${body}</div>`;
    dlg.setAttribute('aria-labelledby','dcAcT');
    const ini=dlg.querySelector('#dcAcIni');
    if(ini){ini.addEventListener('input',()=>{ini.value=ini.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3)});
      ini.addEventListener('change',()=>{if(ini.value)LS.setItem('dc.initials',ini.value);saveProfile();paint()})}
    const gbox=dlg.querySelector('.agis');if(gbox)mountGis(gbox);
    const em=dlg.querySelector('#dcAcEmail');if(em)em.addEventListener('keydown',e=>{if(e.key==='Enter')dlg.querySelector('[data-a="email"]').click()});
  }
  function ensureDlg(){
    if(dlg)return dlg;
    const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    dlg=document.createElement('dialog');dlg.className='dcac';document.body.appendChild(dlg);
    dlg.addEventListener('click',async e=>{
      if(e.target===dlg){dlg.close();return}
      const b=e.target.closest('[data-a],[data-e]');if(!b)return;
      if(b.dataset.e){if(b.dataset.e==='-')LS.removeItem('dc.emoji');else LS.setItem('dc.emoji',b.dataset.e);saveProfile();paint();paintBtn();return}
      const a=b.dataset.a;
      if(a==='close')return dlg.close();
      if(a==='main'||a==='delete'){view=a;err='';return paint()}
      b.disabled=true;
      try{
        if(a==='google')await google();
        if(a==='email'){const v=(dlg.querySelector('#dcAcEmail').value||'').trim();
          if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){err='Enter a valid email address.';b.disabled=false;return paint()}
          await emailLink(v);sentTo=v;view='sent';err='';paint()}
        if(a==='out')await signOut();
        if(a==='del')await deleteAccount();
      }catch(x){err=(x&&x.message)||'Something went wrong. Try again.';if(a==='del'){view='delete';paint();dlg.querySelector('.ab').insertAdjacentHTML('afterbegin',`<p class="aerr">${esc(err)}</p>`)}else{view='main';paint()}}
    });
    return dlg;
  }
  function open(v){ensureDlg();view=(v==='delete'&&real(user))?'delete':'main';err='';paint();try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}}

  /* ---- the header button (homepage) ---- */
  // the header button's own style is added at load (not with the sheet), so the emoji is the same size before and after the sheet opens
  {const st=document.createElement('style');st.textContent='#dcAcctBtn .emo{display:block;width:30px;height:30px;object-fit:contain}'+'.avcta{display:inline-flex;align-items:center;gap:6px;margin:12px 0 0;padding:9px 14px;border-radius:999px;background:#0d0d0d;color:#fff;font-size:13.5px;font-weight:700;text-decoration:none}.avcta svg{width:15px;height:15px}.dchub.dark .avcta,.dcac.dark .avcta{background:#f2f2f0;color:#0d0d0d}.dchub .avcta{margin:0 18px 16px}.avcta:hover{filter:brightness(1.15)}';document.head.appendChild(st)}
  function paintBtn(){
    const host=document.querySelector('.nav .hicons');if(!host)return;
    let b=document.getElementById('dcAcctBtn');
    if(!b){b=document.createElement('button');b.id='dcAcctBtn';b.type='button';b.className='theme';
      // homepage: the button opens the account menu (tokens, games, dark mode, account) and sits last in the header
      if(window.DCMeMenu){b.setAttribute('aria-haspopup','true');b.setAttribute('aria-expanded','false');b.addEventListener('click',e=>{e.stopPropagation();DCMeMenu.toggle()});host.insertBefore(b,host.querySelector('.hhmenu'))}
      else{b.addEventListener('click',open);host.insertBefore(b,host.firstChild)}}
    const emo=real(user)&&LS.getItem('dc.emoji');
    b.innerHTML=pic(emo,'emo')||PERSON;
    if(window.DCMeMenu){b.setAttribute('aria-label','Menu');b.title='Menu';b.insertAdjacentHTML('beforeend','<i class="medot" hidden></i>');DCMeMenu.paint()}
    else{b.setAttribute('aria-label',real(user)?'Your account':'Save your progress');b.title=real(user)?'Your account':'Save your progress'}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paintBtn);else paintBtn();

  sb.auth.onAuthStateChange((ev,session)=>{const u=session&&session.user;
    if(ev==='INITIAL_SESSION'||ev==='SIGNED_IN'||ev==='USER_UPDATED'){if((u&&u.id)!==(user&&user.id)||real(u)!==real(user))setTimeout(()=>onUser(u,ev!=='INITIAL_SESSION'),0)}
    if(ev==='SIGNED_OUT'){user=null;pulled=false;paintBtn()}});

  // a colour for the initials circle, picked from the player's id so it stays the same on every device;
  // all light enough for dark initials, and different players with the same initials usually differ
  const AVC=['#9deba8','#f2c14e','#ff8ad8','#c49bff','#7cc8ff','#ffa45c','#5fe0c8','#ff9b9e','#b8e986','#ffd36e','#8fb3ff','#e9a6ff'];
  const avColor=id=>{id=String(id||'');let h=2166136261;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,16777619)}return AVC[(h>>>0)%AVC.length]};
  window.DCAccount={open,signOut,user:()=>real(user)?user:null,color:()=>avColor(real(user)&&user.id),repaint:()=>paintBtn(),emojis:EMOJI,avatars:AVATARS,pic,avOf,mine,storeTile:STORE_TILE,saveProfile,
    provider:()=>{const u=real(user)&&user;if(!u)return '';const ids=(u.identities||[]).map(i=>i.provider);return ids.includes('google')?(ids.includes('email')?'Google and email link':'Google'):'Email link'}};
})();
