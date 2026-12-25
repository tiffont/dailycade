/* Dailycade coach: a guided first round for any game.
   A game hands over a short list of steps; each step shows one line of text (and an optional highlight or
   ghost-finger hint) and waits until the player has actually done the thing. Used on a player's first time
   in a game, and again from How to play. Remembered per game on this device.

   DCCoach.run({
     game:'gambit',                       // used for the "seen" flag and tracking (tut_start, tut_stepN, tut_done, tut_skip)
     steps:[{
       title:'Swipe up to throw',         // big line
       text:'Start low and flick upward.',// small line (optional)
       place:'top'|'mid'|'above'|'bottom',// where the bubble sits (default top; 'above' = just over the target; 'bottom' = foot of the screen)
       enter(){},                         // run when the step starts (spawn a target, etc.)
       check(){return bool},              // polled every frame: true = done, move on
       target(){return Element|DOMRect},  // optional spotlight ring (dims the rest; dim:false to only ring it)
       hint:{type:'swipe'|'curve',from(){return{x,y}},to(){return{x,y}},bend:60} | {type:'tap',at(){return{x,y}}},  // optional ghost finger (page coords); curve bends sideways by bend px; when() limits when it shows
       button:'Play',                     // optional: a button that finishes the step (final step)
       final:true,                        // optional: the closing step, shown with the done check
       buttonClass:'', button2Class:'',   // optional: use the game's own button classes (stacked, full width) instead of the pills; button/button2 may be HTML
       icon:'<svg…>',                     // optional: an icon left of the title (on the final step it replaces the check)
       tuckAfter:2500,                    // optional: this step tucks away sooner (ms)
     }],
     frame(){return Element},             // optional: the game's frame, so the bubble stays inside it
     match(){return Element},             // optional: the bubble takes this element's width and centre (e.g. the score bar)
     topGap:92,                           // optional: room above the bubble for the game's own score bar
     tuckAfter:5000,                      // optional: ms before a tip tucks into a round button at the side (tap it to open)
     eyebrow:'How to play',               // optional: the small line above every title (not on the final step)
     onStep(i){},                         // optional: a step was just done (play a small sound)
     replay:false,                        // true when started from How to play
     onFinish(result){}                   // result: 'done', 'skip', 'alt' (the final step's button2) or 'close' (its X: back to the game's home)
   });
   DCCoach.seen(game) / DCCoach.markSeen(game) / DCCoach.active()
*/
(()=>{
  const KEY=g=>'dc.coach.'+g;
  const css=`
  .dccoach,.dccoach *{box-sizing:border-box}.dccoach div,.dccoach h3,.dccoach p{float:none;text-transform:none;letter-spacing:normal;text-align:left}
  .dccoach{position:fixed;inset:0;z-index:60;pointer-events:none;font-family:Inter,-apple-system,system-ui,sans-serif}
  .dccoach .dcc-b{display:block!important;position:absolute;left:50%;transform:translateX(-50%);width:min(420px,calc(100vw - 32px));box-sizing:border-box;
    padding:20px 20px 24px;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;pointer-events:auto; /* glass, like the game's hand dock */
    -webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.14);
    animation:dccIn .28s cubic-bezier(.2,.8,.2,1)}
.dccoach .dcc-b.top{top:calc(env(safe-area-inset-top,0px) + 76px)}
  .dccoach .dcc-b.bottom{bottom:auto} /* placed from the top, just above the foot of the screen */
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
  .dccoach .dcc-x{position:absolute;top:14px;right:14px;width:30.6px;height:30.6px;border-radius:50%;border:0;padding:0;display:grid;place-items:center;background:rgba(255,255,255,.1);color:rgba(255,255,255,.8);cursor:pointer;pointer-events:auto}
  .dccoach .dcc-x:hover{background:rgba(255,255,255,.18);color:#fff}.dccoach .dcc-x svg{width:16px;height:16px}
  .dccoach .dcc-ok{display:grid;place-items:center;width:24px;height:24px;margin:0 0 8px;border-radius:50%;background:#9deba8;color:#0d0d0d;animation:dccPop .3s cubic-bezier(.34,1.56,.64,1)} /* done: a check above the title */
  @keyframes dccPop{from{transform:scale(.4);opacity:0}}
  .dccoach .dcc-ok svg{width:14px;height:14px}
  .dccoach .dcc-ti{display:flex;flex-direction:row-reverse;align-items:flex-start;gap:12px;margin-bottom:8px}.dccoach .dcc-ti h3{flex:1;min-width:0;margin:0}.dccoach .dcc-ic{flex:none;display:flex}.dccoach .dcc-ic svg{width:46px;height:46px;margin:0 -4px} /* as tall as two lines of the title (18px x 1.3); the glyph has its own inner padding */ /* a step icon left of the title (replaces the done check) */
  .dccoach .dcc-go{display:flex;justify-content:flex-start;gap:8px;flex-wrap:wrap}
  .dccoach .dcc-go.game{flex-direction:column;flex-wrap:nowrap;gap:16px;width:100%;margin-top:4px}.dccoach .dcc-go.game button{margin:0!important} /* 16px between the buttons */ /* the game's own big buttons, stacked */
  .dccoach .dcc-go:not(.game) button{flex:none;height:30px;padding:0 14px;border:1px solid rgba(255,255,255,.4);border-radius:999px;background:none;color:#fff;font-size:12px;font-weight:700;font-family:inherit;line-height:1;white-space:nowrap;cursor:pointer} /* same pill as Skip, in white */
  .dccoach .dcc-go:not(.game) button:hover{border-color:rgba(255,255,255,.7)}
  .dccoach .dcc-go:not(.game) .dcc-alt{border-color:rgba(255,255,255,.18);color:rgba(255,255,255,.75)} /* the second choice, quieter */
  .dccoach .dcc-ring{position:absolute;border-radius:14px;box-shadow:0 0 0 3px #9deba8,0 0 0 9999px rgba(0,0,0,.35);animation:dccPulse 1.4s ease-in-out infinite;transition:all .2s}
  @keyframes dccPulse{50%{box-shadow:0 0 0 6px rgba(157,235,168,.55),0 0 0 9999px rgba(0,0,0,.35)}}
  .dccoach .dcc-ring.nodim{box-shadow:0 0 0 3px #9deba8;animation-name:dccPulse2} /* highlight only: everything else stays usable-looking */
  @keyframes dccPulse2{50%{box-shadow:0 0 0 6px rgba(157,235,168,.55)}}
  .dccoach .dcc-finger{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.9);box-shadow:0 0 0 6px rgba(255,255,255,.25),0 6px 16px rgba(0,0,0,.4);opacity:0}
  .dccoach .dcc-finger.swipe{animation:dccSwipe 1.8s cubic-bezier(.4,0,.2,1) infinite}
  .dccoach .dcc-finger.curve{animation:dccCurve 2s linear infinite}
  @keyframes dccCurve{0%{opacity:0;transform:translate(0,0) scale(.9)}12%{opacity:1;transform:translate(0,0) scale(1)}24%{transform:translate(var(--x1),var(--y1))}36%{transform:translate(var(--x2),var(--y2))}48%{transform:translate(var(--x3),var(--y3))}60%{opacity:1;transform:translate(var(--dx),var(--dy)) scale(.85)}76%,100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.8)}}
  .dccoach .dcc-finger.tap{animation:dccTap 1.3s ease-in-out infinite}
  @keyframes dccSwipe{0%{opacity:0;transform:translate(0,0) scale(.9)}12%{opacity:1;transform:translate(0,0) scale(1)}62%{opacity:1;transform:translate(var(--dx),var(--dy)) scale(.85)}78%,100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.8)}}
  @keyframes dccTap{0%,100%{opacity:.0;transform:scale(1.2)}25%{opacity:1;transform:scale(1)}45%{opacity:1;transform:scale(.8)}70%{opacity:0;transform:scale(1)}}
.dccoach .dcc-mi{display:none}
  .dccoach .dcc-b.mini{width:48px!important;height:48px;padding:0;border-radius:50%;cursor:pointer;animation:none} /* tucked away to the side so the board is clear; tap to open */
  .dccoach .dcc-b.mini>*:not(.dcc-mi){display:none}
  .dccoach .dcc-b.mini .dcc-mi{display:grid;place-items:center;width:100%;height:100%;color:#9deba8} /* the wave in brand green */
  .dccoach .dcc-mi svg{width:24px;height:24px}
  .dccoach .dcc-mi path{transform-box:fill-box;transform-origin:center;animation:dccWave 1s ease-in-out infinite}
  .dccoach .dcc-mi .w1{animation-delay:-.2s}.dccoach .dcc-mi .w2{animation-delay:-.55s}.dccoach .dcc-mi .w3{animation-delay:-.05s}.dccoach .dcc-mi .w4{animation-delay:-.7s}.dccoach .dcc-mi .w5{animation-delay:-.35s}
  @keyframes dccWave{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}
  .dccoach .dcc-b.okmini .dcc-mi path{animation:none}
  .dccoach .dcc-eb{display:block;margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9deba8} /* eyebrow over every title */
  .dccoach .dcc-b.mini.okmini{background:#9deba8;box-shadow:none}.dccoach .dcc-b.okmini .dcc-mi{color:#0d0d0d;animation:dccPop .3s cubic-bezier(.34,1.56,.64,1)}/* a step done while tucked: the button turns into a green check */
  @keyframes dccMini{from{transform:translateX(-50%) scale(.5);opacity:.4}}
    @media (prefers-reduced-motion:reduce){.dccoach .dcc-b.mini,.dccoach .dcc-mi path{animation:none!important}.dccoach .dcc-b,.dccoach .dcc-ring{animation:none}.dccoach .dcc-finger.swipe,.dccoach .dcc-finger.tap{animation-duration:3s}}`;
  let live=null;
  const track=(g,n)=>{try{window.DCTrack&&DCTrack(g,n)}catch(e){}};
  const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
  // icon for the tucked-away tip
  const I=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
  const ICONS={tip:I('<path class="w1" d="M4 10v4"/><path class="w2" d="M8 7v10"/><path class="w3" d="M12 4v16"/><path class="w4" d="M16 7v10"/><path class="w5" d="M20 10v4"/>')}; // the guide's voice: audio bars that move on the tucked-away button
  const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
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
    const finish=res=>{if(ended)return;ended=true;cancelAnimationFrame(raf);clearTimeout(miniT);root.remove();live=null;
      markSeen(game);track(game,res==='skip'?'tut_skip':'tut_done');try{cfg.onFinish&&cfg.onFinish(res)}catch(e){console.error(e)}};
    let mini=false,miniT=0;
    const setMini=on=>{clearTimeout(miniT);mini=!!on&&!(steps[i]||{}).button;cb.classList.toggle('mini',mini);cb.setAttribute('aria-label',mini?'Show tip':'');fit()};
    // tucking away: a copy of the open tip shrinks and slides into the round button's spot, then the button fades in
    const shrink=()=>{if(mini||(steps[i]||{}).button)return;const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
      const a=cb.getBoundingClientRect(),ghost=rm||!cb.animate?null:cb.cloneNode(true);
      setMini(true);if(!ghost)return;const b=cb.getBoundingClientRect(),o=L(a.left,a.top);
      ghost.classList.remove('mini');ghost.removeAttribute('aria-label');Object.assign(ghost.style,{left:o.x+'px',top:o.y+'px',width:(a.width/o.k)+'px',transform:'none',transformOrigin:'0 0',animation:'none',pointerEvents:'none',margin:0,overflow:'hidden'});
      root.append(ghost);const sx=b.width/a.width,sy=b.height/a.height,dx=(b.left-a.left)/o.k,dy=(b.top-a.top)/o.k;
      ghost.animate([{transform:'translate(0,0) scale(1,1)',borderRadius:'16px',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`,borderRadius:`${24/sx}px / ${24/sy}px`,opacity:.25}],{duration:340,easing:'cubic-bezier(.5,0,.3,1)'}).onfinish=()=>ghost.remove();
      cb.animate([{opacity:0,transform:'translateX(-50%) scale(.6)'},{opacity:1,transform:'translateX(-50%) scale(1)'}],{duration:220,delay:260,easing:'cubic-bezier(.34,1.56,.64,1)',fill:'backwards'})};
    // opening back up: the reverse, a copy grows out of the round button into the full tip, which then shows
    const grow=after=>{if(!mini){after&&after();return}const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
      const a=cb.getBoundingClientRect();setMini(false);after&&after();cb.style.animation='none';if(rm||!cb.animate)return; // no entry slide: it would jump
      const b=cb.getBoundingClientRect(),o=L(b.left,b.top),ghost=cb.cloneNode(true);
      Object.assign(ghost.style,{left:o.x+'px',top:o.y+'px',width:(b.width/o.k)+'px',transform:'none',transformOrigin:'0 0',animation:'none',pointerEvents:'none',margin:0,overflow:'hidden'});
      root.append(ghost);const sx=a.width/b.width,sy=a.height/b.height,dx=(a.left-b.left)/o.k,dy=(a.top-b.top)/o.k;
      ghost.animate([{transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`,borderRadius:`${24/sx}px / ${24/sy}px`,opacity:.25},{transform:'translate(0,0) scale(1,1)',borderRadius:'16px',opacity:1}],{duration:320,easing:'cubic-bezier(.3,0,.2,1)'}).onfinish=()=>ghost.remove();
      cb.animate([{opacity:0},{opacity:0}],{duration:320})};
    const tuck=ms=>{clearTimeout(miniT);if(!(steps[i]||{}).button)miniT=setTimeout(shrink,ms)}; // show the tip, then tuck it to the side
    cb.addEventListener('click',e=>{if(e.target.closest('button'))return;if(mini){grow();tuck(3000)}else if(!doneT)shrink()});
    const paint=(okNow)=>{const s=steps[i];
      cb.className='dcc-b '+(s.place||'top')+(s.final?' final':'')+(mini?' mini':'');
      const dots=`<div class="dcc-dots">${steps.map((_,k)=>`<i class="${k<i||(k===i&&okNow)?'on':k===i?'now':''}"></i>`).join('')}</div>`;
      cb.innerHTML=`<span class="dcc-mi">${ICONS.tip}</span>${s.final&&s.buttonClass?'<button class="dcc-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>':''}${okNow||(s.final&&!s.icon)?OK:''}${s.final?'':`<span class="dcc-eb">${cfg.eyebrow||'How to play'}</span>`}${s.icon?`<div class="dcc-ti"><span class="dcc-ic">${s.icon}</span><h3>${s.title}</h3></div>`:`<h3>${s.title}</h3>`}${s.text?`<p>${s.text}</p>`:''}<div class="dcc-f">${s.button?'':dots}${s.button?`<div class="dcc-go${s.buttonClass?' game':''}"><button class="dcc-main ${s.buttonClass||''}" type="button">${s.button}</button>${s.button2?`<button class="dcc-alt ${s.button2Class||''}" type="button">${s.button2}</button>`:''}</div>`:'<button class="dcc-skip" type="button">Skip tutorial</button>'}</div>`;
      const sk=cb.querySelector('.dcc-skip');if(sk)sk.onclick=()=>finish('skip');
      const alt=cb.querySelector('.dcc-alt');if(alt)alt.onclick=()=>finish('alt');
      const cx=cb.querySelector('.dcc-x');if(cx)cx.onclick=()=>finish('close'); // the X on a game-button ending (daily or single player): back to the game's home
      const go=cb.querySelector('.dcc-main');if(go){go.onclick=()=>next();setTimeout(()=>{try{go.focus()}catch(e){}},50)}};
    // page coordinates to the overlay's own (a game may transform or scale the page, which moves 'fixed' things)
    const L=(x,y)=>{const r=root.getBoundingClientRect(),k=(r.width/(root.offsetWidth||r.width))||1;return{x:(x-r.left)/k,y:(y-r.top)/k,k}};
    const fit=()=>{ // keep the bubble inside the game's own frame (on desktop the game is a narrow column)
      const f=cfg.frame&&cfg.frame(),r=f&&f.getBoundingClientRect?f.getBoundingClientRect():null;if(!r||!r.width)return;
      const a=L(r.left,r.top),fw=r.width/a.k,m=cfg.match&&cfg.match(),mr=m&&m.getBoundingClientRect?m.getBoundingClientRect():null;
      let w=Math.min(420,fw-24),cx=a.x+fw/2;if(mr&&mr.width){w=mr.width/a.k;cx=L(mr.left,0).x+w/2} // same width as one of the game's own panels
      cb.style.width=w+'px';cb.style.left=(mini?a.x+fw-12-24:cx)+'px';
      const st=steps[i]||{},pl=st.place||'top';if(pl==='top')cb.style.top=(Math.max(0,a.y)+(cfg.topGap||92))+'px';else if(pl==='mid')cb.style.top=(a.y+r.height/a.k/2)+'px';
      else if(pl==='bottom'){const vb=L(0,Math.min(r.bottom,innerHeight)).y;cb.style.top=(vb-cb.offsetHeight-24)+'px'}
      else if(pl==='above'){let t=st.target&&st.target();if(t&&t.getBoundingClientRect)t=t.getBoundingClientRect();if(t&&t.height){const b=L(t.left,t.top);cb.style.top=(b.y-cb.offsetHeight-34)+'px'}}}; // 'above': just over the highlighted thing
    const place=()=>{const s=steps[i];if(!s)return;fit();
      let t=s.target&&s.target(),rad=14;if(t&&t.getBoundingClientRect){const cr=parseFloat(getComputedStyle(t).borderTopLeftRadius)||0;if(cr)rad=cr+6;t=t.getBoundingClientRect()} // the ring follows the highlighted thing's own corners
      if(t&&t.width){ring.hidden=false;ring.classList.toggle('nodim',s.dim===false);const p=6,a=L(t.left,t.top);Object.assign(ring.style,{left:(a.x-p)+'px',top:(a.y-p)+'px',width:(t.width/a.k+2*p)+'px',height:(t.height/a.k+2*p)+'px',borderRadius:rad+'px'})}else ring.hidden=true;
      const h=s.hint;if(h&&!doneT&&(!h.when||h.when())){ /* when(): show only while it returns true (e.g. while the ball waits to be thrown) */const p0=h.type==='tap'?h.at():h.from(),a=L(p0.x,p0.y);finger.hidden=false;finger.className='dcc-finger '+h.type;finger.style.left=a.x+'px';finger.style.top=a.y+'px';
        if(h.type!=='tap'){const p1=h.to(),b=L(p1.x,p1.y),dx=b.x-a.x,dy=b.y-a.y;finger.style.setProperty('--dx',dx+'px');finger.style.setProperty('--dy',dy+'px');
          if(h.type==='curve'){const len=Math.hypot(dx,dy)||1,bend=(h.bend||60)/a.k,cx=dx/2-dy/len*bend,cy=dy/2+dx/len*bend; // a bent swipe: points along a curve through a sideways control point
            [.25,.5,.75].forEach((t,n)=>{const u=1-t;finger.style.setProperty('--x'+(n+1),(2*u*t*cx+t*t*dx)+'px');finger.style.setProperty('--y'+(n+1),(2*u*t*cy+t*t*dy)+'px')})}}}else finger.hidden=true};
    const next=()=>{if(ended)return;i++;doneT=0;
      if(i>=steps.length){finish('done');return}
      const s=steps[i];if(i>0)track(game,'tut_step'+i);try{s.enter&&s.enter()}catch(e){console.error(e)}
      if(mini)grow(()=>paint(false));else{cb.style.animation='';paint(false)}place();tuck(s.tuckAfter||cfg.tuckAfter||5000)};
    const loop=()=>{if(ended)return;raf=requestAnimationFrame(loop);const s=steps[i];if(!s)return;
      if(!doneT&&s.check){let ok=false;try{ok=s.check()}catch(e){}if(ok){doneT=performance.now();clearTimeout(miniT);if(mini){cb.classList.add('okmini');cb.querySelector('.dcc-mi').innerHTML=CHECK}else{paint(true);fit()}finger.hidden=true;ring.hidden=true;try{cfg.onStep&&cfg.onStep(i)}catch(e){}}}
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
