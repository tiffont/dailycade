/* Dailycade coach: a guided first round for any game.
   A game hands over a short list of steps; each step shows one line of text (and an optional highlight or
   ghost-finger hint) and waits until the player has actually done the thing. Used on a player's first time
   in a game, and again from How to play. Remembered per game on this device.

   DCCoach.run({
     game:'gambit',                       // used for the "seen" flag and tracking (tut_start, tut_stepN, tut_done, tut_skip)
     steps:[{
       title:'Swipe up to throw',         // big line
       text:'Start low and flick upward.',// small line (optional)
       place:'top'|'bottom',              // where the bubble sits (default top)
       enter(){},                         // run when the step starts (spawn a target, etc.)
       check(){return bool},              // polled every frame: true = done, move on
       target(){return Element|DOMRect},  // optional spotlight ring
       hint:{type:'swipe'|'curve',from(){return{x,y}},to(){return{x,y}},bend:60} | {type:'tap',at(){return{x,y}}},  // optional ghost finger (page coords); curve bends sideways by bend px
       button:'Play',                     // optional: a button that finishes the step (final step)
       final:true,                        // optional: the closing step, in brand green
     }],
     frame(){return Element},             // optional: the game's frame, so the bubble stays inside it
     topGap:92,                           // optional: room above the bubble for the game's own score bar
     replay:false,                        // true when started from How to play
     onFinish(result){}                   // result: 'done' or 'skip'
   });
   DCCoach.seen(game) / DCCoach.markSeen(game) / DCCoach.active()
*/
(()=>{
  const KEY=g=>'dc.coach.'+g;
  const css=`
  .dccoach,.dccoach *{box-sizing:border-box}.dccoach div,.dccoach h3,.dccoach p{float:none;text-transform:none;letter-spacing:normal;text-align:left}
  .dccoach{position:fixed;inset:0;z-index:60;pointer-events:none;font-family:Inter,-apple-system,system-ui,sans-serif}
  .dccoach .dcc-b{display:block!important;position:absolute;left:50%;transform:translateX(-50%);width:min(420px,calc(100vw - 32px));box-sizing:border-box;
    padding:14px 16px 16px;border-radius:16px;background:rgba(255,255,255,.08);color:#fff;pointer-events:auto; /* glass, like the game's hand dock */
    -webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.14);
    animation:dccIn .28s cubic-bezier(.2,.8,.2,1)}
.dccoach .dcc-b.final{background:rgba(157,235,168,.82);color:#0d0d0d;box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.35)} /* the last step: brand green, still glass */
  .dccoach .dcc-b.final p{color:rgba(13,13,13,.75)}
  .dccoach .dcc-b.final .dcc-go button{color:#0d0d0d;border-color:rgba(13,13,13,.45)}.dccoach .dcc-b.final .dcc-go button:hover{border-color:#0d0d0d}
  .dccoach .dcc-b.top{top:calc(env(safe-area-inset-top,0px) + 76px)}
  .dccoach .dcc-b.bottom{bottom:calc(env(safe-area-inset-bottom,0px) + 150px)}
  .dccoach .dcc-b.mid{top:50%;transform:translate(-50%,-50%)}
  @keyframes dccIn{from{opacity:0;translate:0 -8px}to{opacity:1;translate:0 0}}
  .dccoach .dcc-h{display:flex;align-items:flex-start;gap:12px}.dccoach .dcc-h h3{flex:1;min-width:0}
  .dccoach .dcc-f{display:flex;align-items:center;gap:12px;margin-top:12px} /* step dots under the text; Skip (or the last step's button) on the right */
  .dccoach .dcc-dots{display:flex;gap:6px;flex:1}
  .dccoach .dcc-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.2)}
  .dccoach .dcc-dots i.on{background:#9deba8}.dccoach .dcc-dots i.now{background:#fff}
  .dccoach .dcc-skip{flex:none;height:30px;padding:0 12px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:none;color:rgba(255,255,255,.55);font-size:12px;font-weight:600;font-family:inherit;line-height:1;white-space:nowrap;cursor:pointer}
  .dccoach .dcc-skip:hover{color:#fff;border-color:rgba(255,255,255,.55)}
  .dccoach h3{margin:0;font-family:var(--font-wide,"Archivo","Archivo Black",system-ui,sans-serif);font-stretch:125%;font-size:18px;line-height:1.3;font-weight:800;letter-spacing:0} /* the game's wide Archivo */
  .dccoach p{margin:4px 0 0;font-size:16px;line-height:1.4;color:rgba(255,255,255,.72)}
  .dccoach .dcc-ok{display:grid;place-items:center;width:24px;height:24px;margin:0 0 8px;border-radius:50%;background:#9deba8;color:#0d0d0d;animation:dccPop .3s cubic-bezier(.34,1.56,.64,1)} /* done: a check above the title */
  @keyframes dccPop{from{transform:scale(.4);opacity:0}}
  .dccoach .dcc-ok svg{width:14px;height:14px}
  .dccoach .dcc-go{display:flex;justify-content:flex-start}
  .dccoach .dcc-go button{flex:none;height:30px;padding:0 14px;border:1px solid rgba(255,255,255,.4);border-radius:999px;background:none;color:#fff;font-size:12px;font-weight:700;font-family:inherit;line-height:1;white-space:nowrap;cursor:pointer} /* same pill as Skip, in white */
  .dccoach .dcc-go button:hover{border-color:rgba(255,255,255,.7)}
  .dccoach .dcc-ring{position:absolute;border-radius:14px;box-shadow:0 0 0 3px #9deba8,0 0 0 9999px rgba(0,0,0,.35);animation:dccPulse 1.4s ease-in-out infinite;transition:all .2s}
  @keyframes dccPulse{50%{box-shadow:0 0 0 6px rgba(157,235,168,.55),0 0 0 9999px rgba(0,0,0,.35)}}
  .dccoach .dcc-finger{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.9);box-shadow:0 0 0 6px rgba(255,255,255,.25),0 6px 16px rgba(0,0,0,.4);opacity:0}
  .dccoach .dcc-finger.swipe{animation:dccSwipe 1.8s cubic-bezier(.4,0,.2,1) infinite}
  .dccoach .dcc-finger.curve{animation:dccCurve 2s linear infinite}
  @keyframes dccCurve{0%{opacity:0;transform:translate(0,0) scale(.9)}12%{opacity:1;transform:translate(0,0) scale(1)}24%{transform:translate(var(--x1),var(--y1))}36%{transform:translate(var(--x2),var(--y2))}48%{transform:translate(var(--x3),var(--y3))}60%{opacity:1;transform:translate(var(--dx),var(--dy)) scale(.85)}76%,100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.8)}}
  .dccoach .dcc-finger.tap{animation:dccTap 1.3s ease-in-out infinite}
  @keyframes dccSwipe{0%{opacity:0;transform:translate(0,0) scale(.9)}12%{opacity:1;transform:translate(0,0) scale(1)}62%{opacity:1;transform:translate(var(--dx),var(--dy)) scale(.85)}78%,100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.8)}}
  @keyframes dccTap{0%,100%{opacity:.0;transform:scale(1.2)}25%{opacity:1;transform:scale(1)}45%{opacity:1;transform:scale(.8)}70%{opacity:0;transform:scale(1)}}
  @media (prefers-reduced-motion:reduce){.dccoach .dcc-b,.dccoach .dcc-ring{animation:none}.dccoach .dcc-finger.swipe,.dccoach .dcc-finger.tap{animation-duration:3s}}`;
  let live=null;
  const track=(g,n)=>{try{window.DCTrack&&DCTrack(g,n)}catch(e){}};
  const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
  const OK='<span class="dcc-ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  function run(cfg){
    stop();
    if(!document.getElementById('dcCoachCss')){const s=document.createElement('style');s.id='dcCoachCss';s.textContent=css;document.head.append(s)}
    const root=document.createElement('div');root.className='dccoach';root.setAttribute('role','status');root.setAttribute('aria-live','polite');
    const ring=document.createElement('div');ring.className='dcc-ring';ring.hidden=true;
    const finger=document.createElement('div');finger.className='dcc-finger';finger.hidden=true;
    const cb=document.createElement('div');cb.className='dcc-b top';
    root.append(ring,finger,cb);document.body.append(root);
    const steps=cfg.steps,game=cfg.game;let i=-1,raf=0,doneT=0,ended=false;
    const finish=res=>{if(ended)return;ended=true;cancelAnimationFrame(raf);root.remove();live=null;
      markSeen(game);track(game,res==='done'?'tut_done':'tut_skip');try{cfg.onFinish&&cfg.onFinish(res)}catch(e){console.error(e)}};
    const paint=(okNow)=>{const s=steps[i];
      cb.className='dcc-b '+(s.place||'top')+(s.final?' final':'');
      const dots=`<div class="dcc-dots">${steps.map((_,k)=>`<i class="${k<i||(k===i&&okNow)?'on':k===i?'now':''}"></i>`).join('')}</div>`;
      cb.innerHTML=`${okNow?OK:''}<h3>${s.title}</h3>${s.text?`<p>${s.text}</p>`:''}<div class="dcc-f">${s.button?'':dots}${s.button?`<div class="dcc-go"><button type="button">${s.button}</button></div>`:'<button class="dcc-skip" type="button">Skip tutorial</button>'}</div>`;
      const sk=cb.querySelector('.dcc-skip');if(sk)sk.onclick=()=>finish('skip');
      const go=cb.querySelector('.dcc-go button');if(go){go.onclick=()=>next();setTimeout(()=>{try{go.focus()}catch(e){}},50)}};
    // page coordinates to the overlay's own (a game may transform or scale the page, which moves 'fixed' things)
    const L=(x,y)=>{const r=root.getBoundingClientRect(),k=(r.width/(root.offsetWidth||r.width))||1;return{x:(x-r.left)/k,y:(y-r.top)/k,k}};
    const fit=()=>{ // keep the bubble inside the game's own frame (on desktop the game is a narrow column)
      const f=cfg.frame&&cfg.frame(),r=f&&f.getBoundingClientRect?f.getBoundingClientRect():null;if(!r||!r.width)return;
      const a=L(r.left,r.top),w=Math.min(420,r.width/a.k-24);cb.style.width=w+'px';cb.style.left=(a.x+r.width/a.k/2)+'px';
      const pl=(steps[i]||{}).place||'top';if(pl==='top')cb.style.top=(Math.max(0,a.y)+(cfg.topGap||92))+'px';else if(pl==='mid')cb.style.top=(a.y+r.height/a.k/2)+'px'};
    const place=()=>{const s=steps[i];if(!s)return;fit();
      let t=s.target&&s.target(),rad=14;if(t&&t.getBoundingClientRect){const cr=parseFloat(getComputedStyle(t).borderTopLeftRadius)||0;if(cr)rad=cr+6;t=t.getBoundingClientRect()} // the ring follows the highlighted thing's own corners
      if(t&&t.width){ring.hidden=false;const p=6,a=L(t.left,t.top);Object.assign(ring.style,{left:(a.x-p)+'px',top:(a.y-p)+'px',width:(t.width/a.k+2*p)+'px',height:(t.height/a.k+2*p)+'px',borderRadius:rad+'px'})}else ring.hidden=true;
      const h=s.hint;if(h&&!doneT){const p0=h.type==='tap'?h.at():h.from(),a=L(p0.x,p0.y);finger.hidden=false;finger.className='dcc-finger '+h.type;finger.style.left=a.x+'px';finger.style.top=a.y+'px';
        if(h.type!=='tap'){const p1=h.to(),b=L(p1.x,p1.y),dx=b.x-a.x,dy=b.y-a.y;finger.style.setProperty('--dx',dx+'px');finger.style.setProperty('--dy',dy+'px');
          if(h.type==='curve'){const len=Math.hypot(dx,dy)||1,bend=(h.bend||60)/a.k,cx=dx/2-dy/len*bend,cy=dy/2+dx/len*bend; // a bent swipe: points along a curve through a sideways control point
            [.25,.5,.75].forEach((t,n)=>{const u=1-t;finger.style.setProperty('--x'+(n+1),(2*u*t*cx+t*t*dx)+'px');finger.style.setProperty('--y'+(n+1),(2*u*t*cy+t*t*dy)+'px')})}}}else finger.hidden=true};
    const next=()=>{if(ended)return;i++;doneT=0;
      if(i>=steps.length){finish('done');return}
      const s=steps[i];if(i>0)track(game,'tut_step'+i);try{s.enter&&s.enter()}catch(e){console.error(e)}paint(false);place()};
    const loop=()=>{if(ended)return;raf=requestAnimationFrame(loop);const s=steps[i];if(!s)return;
      if(!doneT&&s.check){let ok=false;try{ok=s.check()}catch(e){}if(ok){doneT=performance.now();paint(true);finger.hidden=true;ring.hidden=true}}
      if(doneT&&performance.now()-doneT>900){next();return}
      if(!doneT)place()};
    track(game,cfg.replay?'tut_replay':'tut_start');
    next();raf=requestAnimationFrame(loop);
    live={stop:()=>finish('skip'),root};
    return live;
  }
  function stop(){if(live)live.stop()}
  function seen(g){return ls.get(KEY(g))==='1'}
  function markSeen(g){ls.set(KEY(g),'1')}
  window.DCCoach={run,stop,seen,markSeen,active:()=>!!live};
})();
