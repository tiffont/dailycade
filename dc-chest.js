/* Dailycade morning chest: the full-screen opening and yesterday's readout.
   DCChest.show({chests, gifts, balance, coin, open, onMarket, demo})
     chests   the unopened chests from token_home ([{date,tokens,base,tier,tierBonus,streak,streakBonus,total,maxTotal,players,topPct,rank}])
     gifts    [[label, tokens]] (welcome / honorary)
     balance  tokens before opening; coin: the token svg
     open()   async: opens the chests on the server, resolves to the new balance (not called in a demo)
   Flow: the chest waits (one tap: it shakes harder and harder) → it bursts open (flash, rays, a fountain of coins, the total counts up,
   the tier is stamped) → the readout slides up: daily total, rank among everyone, where that lands in the tiers, and
   how the tokens add up. The chest is drawn with the games' faceted 3D (dc-mini3d.js). */
(function(){
  if(window.DCChest)return;
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('en-US');
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TIERS=[['top1','Top 1%',1,'#f2c14e'],['top10','Top 10%',10,'#ff8ad8'],['top25','Top 25%',25,'#c49bff'],['top50','Top 50%',50,'#7cc8ff']];
  const css=`
  .dcch{position:fixed;inset:0;z-index:9999;color:#fff;font-family:Inter,-apple-system,system-ui,sans-serif;overflow:hidden;
    background:radial-gradient(120% 80% at 50% 38%,#1d1a2a 0%,#0c0d0d 70%);display:flex;flex-direction:column;align-items:center;-webkit-tap-highlight-color:transparent}
  .dcch *{box-sizing:border-box}
  .dcchbd{display:none}
  @media (min-width:601px){ /* desktop: the readout opens as a modal window over the page */
    .dcchbd{display:block;position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.6);animation:dcchIn .25s ease-out}.dcchbd.out{animation:dcchOut .25s ease-in forwards}
    .dcchf{position:fixed;top:50%;left:50%;z-index:9999;width:440px;height:min(86vh,820px);transform:translate(-50%,-50%);border-radius:16px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08);animation:dcchPop .3s cubic-bezier(.2,.8,.2,1)}
    .dcchf.out{animation:dcchOut .25s ease-in forwards}@keyframes dcchPop{from{opacity:0;transform:translate(-50%,-48%) scale(.98)}}
    .dcchf>.dcch.sh{position:absolute;inset:0;animation:none} /* the frame doesn't scroll, so the title, close button, TV lines and More pill stay put inside it */
    .dcch.sh.done .pt{padding:24px 64px 16px 20px;border-radius:16px 16px 0 0}
    .dcch.sh.done .x{top:16px}
    .dcch.sh.done .win{margin-top:78px}}
  .dcch.in{animation:dcchIn .45s ease-out}@keyframes dcchIn{from{opacity:0}}
  .dcch.out{animation:dcchOut .3s ease-in forwards}@keyframes dcchOut{to{opacity:0}}
  .dcch .tv{position:absolute;inset:0;pointer-events:none;z-index:9;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.22) 0 1px,transparent 1px 3px);animation:dcchFl 4s steps(60) infinite}
  .dcch .tv::after{content:"";position:absolute;inset:0;background:radial-gradient(150% 120% at 50% 30%,transparent 62%,rgba(0,0,0,.55) 100%)}
  @keyframes dcchFl{0%,100%{opacity:1}50%{opacity:.9}}
  .dcch .x{position:absolute;top:calc(env(safe-area-inset-top,0px) + 16px);right:14px;z-index:10;width:37.4px;height:37.4px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;display:grid;place-items:center;cursor:pointer}
  .dcch .x svg{width:18px;height:18px}
  .dcch .hd{position:relative;z-index:3;text-align:center;margin-top:calc(env(safe-area-inset-top,0px) + 64px);transition:transform .6s cubic-bezier(.2,.8,.2,1),opacity .4s}
  .dcch .eb{font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#9deba8}
  .dcch h2{margin:8px 0 0;font-family:"Archivo","Archivo Black",system-ui,sans-serif;font-stretch:125%;font-weight:900;letter-spacing:.01em;font-size:clamp(22px,7vw,30px);line-height:1.05;text-transform:uppercase;padding:0 56px}
  .dcch .sub{margin:8px 0 0;color:rgba(255,255,255,.62);font-size:15px}
  .dcch .stage{position:relative;z-index:2;width:min(360px,92vw);aspect-ratio:1;margin-top:6px;display:grid;place-items:center;transition:transform .7s cubic-bezier(.2,.8,.2,1)}
  .dcch canvas{width:100%;height:100%;display:block;cursor:pointer;position:relative;z-index:2}
  .dcch .rays{position:absolute;inset:-30%;z-index:1;opacity:0;border-radius:50%;
    background:repeating-conic-gradient(from 0deg,rgba(255,240,190,.22) 0 7deg,transparent 7deg 22deg);-webkit-mask:radial-gradient(circle,#000 18%,transparent 62%);mask:radial-gradient(circle,#000 18%,transparent 62%)}
  .dcch .halo{position:absolute;inset:8%;z-index:1;border-radius:50%;opacity:.0;background:radial-gradient(circle,rgba(242,193,78,.55),rgba(255,138,216,.25) 45%,transparent 70%);filter:blur(8px)}
  .dcch.charge1 .halo{opacity:.35}.dcch.charge2 .halo{opacity:.6}
  .dcch.open .rays{opacity:1;animation:dcchSpin 14s linear infinite}.dcch.open .halo{opacity:1;transition:opacity .3s}
  @keyframes dcchSpin{to{transform:rotate(360deg)}}
  .dcch .tap{position:relative;z-index:3;margin-top:2px;font-size:14px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#fff;animation:dcchPulse 1.2s ease-in-out infinite}
  .dcch .pips{display:flex;gap:8px;justify-content:center;margin-top:10px}.dcch .pips i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.18)}.dcch .pips i.on{background:#9deba8}
  @keyframes dcchPulse{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:1;transform:scale(1.06)}}
  .dcch .flash{position:absolute;inset:0;z-index:8;background:#fff;opacity:0;pointer-events:none}
  .dcch .flash.go{animation:dcchFlash .7s ease-out}@keyframes dcchFlash{0%{opacity:.95}100%{opacity:0}}
  .dcch.shake{animation:dcchShake .5s cubic-bezier(.36,.07,.19,.97)}
  @keyframes dcchShake{10%,90%{transform:translate(-2px,1px)}20%,80%{transform:translate(4px,-2px)}30%,50%,70%{transform:translate(-7px,3px)}40%,60%{transform:translate(7px,-3px)}}
  .dcch .coins{position:absolute;inset:0;z-index:6;pointer-events:none}
  .dcch .coins svg{position:absolute;left:0;top:0;width:34px;height:34px;will-change:transform}
  .dcch .nop{margin:0;font-size:15px;line-height:1.45;opacity:.75}
  .dcch .kv.pity span,.dcch .kv.pity b{color:#a9a9b3}
  .dcch .gd{display:block;margin-top:8px;font-size:12.5px;opacity:.6}
  .dcch .kv.gold span,.dcch .kv.gold b{color:#f2c14e}
  .dcch .kv.gold span::before{content:'★ ';}
  .dcch .kv.miss{opacity:.55}.dcch .kv.miss small{display:block;font-size:12px;margin-top:2px;opacity:.85}
  .dcch .lock{display:inline-flex;align-items:center;gap:6px;margin-top:10px;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.12);color:rgba(255,255,255,.85);font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
.dcch .lock svg{width:13px;height:13px}
.dcch .gst{border-radius:12px;padding:14px 16px;background:rgba(242,193,78,.12);box-shadow:inset 0 0 0 1px rgba(242,193,78,.35)}
.dcch .gst b{display:block;font-size:15px;margin-bottom:4px}.dcch .gst p{margin:0;font-size:14px;line-height:1.45;opacity:.8}
.dcch .win{position:absolute;z-index:7;left:0;right:0;text-align:center;pointer-events:none;opacity:0}
  .dcch .win.on{opacity:1}
  .dcch .num{display:inline-flex;align-items:center;gap:10px;font-family:"Archivo Black","Arial Black",Impact,system-ui,sans-serif;font-size:64px;line-height:1;text-shadow:0 6px 30px rgba(242,193,78,.45)}
  .dcch .num svg{width:56px;height:56px}
  .dcch .num.tick{animation:dcchTick .12s ease-out}@keyframes dcchTick{50%{transform:scale(1.07)}}
  .dcch .stamp{display:inline-block;margin-top:12px;padding:6px 14px;border-radius:8px;border:3px solid currentColor;font-family:"Archivo Black","Arial Black",Impact,system-ui,sans-serif;font-size:20px;letter-spacing:.04em;text-transform:uppercase;opacity:0;transform:scale(2.4) rotate(-8deg)}
  .dcch .stamp.on{animation:dcchStamp .42s cubic-bezier(.2,1.4,.4,1) forwards}@keyframes dcchStamp{to{opacity:1;transform:scale(1) rotate(-6deg)}}
  /* the readout */
  .dcch .ro{position:absolute;z-index:5;left:0;right:0;bottom:0;max-height:62%;overflow:auto;padding:22px 20px calc(env(safe-area-inset-bottom,0px) + 20px);
    background:rgba(18,19,19,.82);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);border-radius:20px 20px 0 0;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 -20px 40px rgba(0,0,0,.4);
    transform:translateY(105%);transition:transform .55s cubic-bezier(.2,.8,.2,1)}
  .dcch .ro.on{transform:none}
  .dcch .ro>*{max-width:440px;margin-left:auto;margin-right:auto}
  .dcch .rt{display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#9deba8;margin-bottom:14px}
  .dcch .rt::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.12)}
  .dcch .ln{opacity:0;transform:translateY(6px);transition:opacity .35s,transform .35s}.dcch .ln.on{opacity:1;transform:none}
  .dcch .kv{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:9px 0;font-size:15px;color:rgba(255,255,255,.75)}
  .dcch .kv b{color:#fff;font-size:17px;font-weight:800;font-variant-numeric:tabular-nums;font-family:"JetBrains Mono",ui-monospace,Menlo,monospace}
  .dcch .bar{height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden;margin:2px 0 8px}
  .dcch .bar i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#9deba8,#f2c14e,#ff8ad8,#c49bff,#7cc8ff);transition:width 1s cubic-bezier(.2,.8,.2,1)}
  .dcch .dist{position:relative;display:flex;align-items:flex-end;gap:3px;height:64px;margin:8px 0 4px}
  .dcch .dist i{flex:1;border-radius:3px 3px 0 0;background:var(--c,rgba(255,255,255,.14));opacity:.55;transform-origin:bottom;transform:scaleY(0);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
  .dcch .dist i.me{opacity:1;box-shadow:0 0 0 2px #fff,0 0 18px var(--c)}
  .dcch .dist.on i{transform:none}
  .dcch .you{position:absolute;bottom:72px;transform:translateX(-50%);font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;background:#fff;color:#0d0d0d;padding:3px 7px;border-radius:6px;white-space:nowrap}
  .dcch .you::after{content:"";position:absolute;left:50%;bottom:-4px;margin-left:-4px;border:4px solid transparent;border-bottom:0;border-top-color:#fff}
  .dcch .zones{display:flex;gap:3px;margin:0 0 6px;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:rgba(255,255,255,.5)}
  .dcch .zones span{border-top:2px solid var(--c);padding-top:4px;white-space:nowrap;overflow:visible;min-width:0}
  .dcch .zones span.me{color:#fff}
  .dcch .zones span.pz{border-top-style:dashed}
  .dcch .al{margin-top:10px;border-radius:12px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);padding:4px 14px}
  .dcch .al .kv+.kv{border-top:1px solid rgba(255,255,255,.07)}
  .dcch .al .kv b{display:inline-flex;align-items:center;gap:6px}.dcch .al .kv b svg{width:18px;height:18px}
  .dcch .al .tot{color:#fff;font-weight:800}.dcch .al .tot b{font-size:20px;color:#9deba8}
  .dcch .bt{display:flex;flex-direction:column;gap:16px;margin-top:18px}
  .dcch .bt button{height:54px;border:0;border-radius:10px;font:700 16px/1 Inter,system-ui,sans-serif;cursor:pointer}
  .dcch .bt .p{background:#9deba8;color:#0b2a12;box-shadow:0 4px 0 #4f9a5c}.dcch .bt .p:active{transform:translateY(3px);box-shadow:0 1px 0 #4f9a5c}
  .dcch .bt .g{background:none;color:rgba(255,255,255,.7);height:40px}
  .dcch .bt button{position:relative;display:flex;align-items:center;justify-content:center}
  .dcch .bt button svg{position:absolute;left:18px;top:50%;margin-top:-11px;width:22px;height:22px}
  .dcch .bt .s{background:#2a2a2a;color:#fff;box-shadow:0 4px 0 #1a1a1a}.dcch .bt .s:active{transform:translateY(3px);box-shadow:0 1px 0 #1a1a1a}
  .dcch .err{color:#ff7b7f;text-align:center;font-size:14px;margin-top:10px}
  .dcch.open .hd{opacity:0;transform:translateY(-30px)}
  /* the results: one page that scrolls, the amount and tier on top, the readout under it */
  .dcch.done,.dcch.rv{overflow-y:auto;overscroll-behavior:none}
  .dcch.done .stage,.dcch.done .tap,.dcch.done .hd{display:none}
  .dcch.done .tv,.dcch.done .coins{position:fixed}.dcch.done .x{position:fixed}
  .dcch .pt{display:none}
  .dcch.done .pt,.dcch.rv h2{font-size:1.15rem;line-height:1.05}
  .dcch.done .pt{display:block;position:fixed;top:0;left:0;right:0;z-index:8;flex:none;width:100%;margin:0;padding:calc(env(safe-area-inset-top,0px) + 27px) max(20px,calc(50% - 220px)) 16px;text-align:left;background:rgba(14,14,16,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
  .dcch.done .win{position:relative;top:auto!important;flex:none;width:calc(100% - 40px);max-width:440px;margin-top:calc(env(safe-area-inset-top,0px) + 78px);padding:26px 16px 24px;border-radius:18px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);opacity:1;animation:dcchUp .5s cubic-bezier(.2,.8,.2,1)}
  .dcch.done .ro{position:relative;transform:none;flex:none;width:100%;max-height:none;overflow:visible;margin-top:10px;border-radius:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;animation:dcchUp .55s .1s cubic-bezier(.2,.8,.2,1) both}
  @keyframes dcchUp{from{opacity:0;transform:translateY(40px)}}
  .dcch .pg{display:flex;gap:6px;margin:2px 0 6px}
  .dcch .pg span{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:10px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
  .dcch .pg small{font-size:11px;color:rgba(255,255,255,.55);font-weight:700}.dcch .pg b{font:800 16px/1 "JetBrains Mono",ui-monospace,Menlo,monospace}
  .dcch.rv{overflow-y:auto}.dcch.rv .tv,.dcch.rv .x{position:fixed}
  .dcch.rv .rvh{position:fixed;top:0;left:0;right:0;z-index:8;flex:none;width:100%;padding:calc(env(safe-area-inset-top,0px) + 19px) max(20px,calc(50% - 220px)) 12px;background:rgba(14,14,16,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
  .dcch.rv h2{padding:0;text-align:left}.dcch.rv .eb{text-align:left}
  .dcch.rv .chips{position:relative;z-index:3;flex:none;display:flex;gap:8px;overflow-x:auto;width:100%;max-width:480px;margin-top:calc(env(safe-area-inset-top,0px) + 70px);padding:6px 20px 10px;scrollbar-width:none}
  .dcch.rv .rvh+.ro{margin-top:calc(env(safe-area-inset-top,0px) + 70px)}
  .dcch.rv .chips::-webkit-scrollbar{display:none}
  .dcch.rv .chips button{flex:none;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 12px;border:0;border-radius:10px;background:rgba(255,255,255,.06);color:rgba(255,255,255,.75);font:700 13px/1.1 Inter,system-ui,sans-serif;cursor:pointer}
  .dcch.rv .chips button small{font-size:11.5px;color:#9deba8}
  .dcch.rv .chips button[aria-selected="true"]{background:#fff;color:#0d0d0d}.dcch.rv .chips button[aria-selected="true"] small{color:#2f7a3d}
  .dcch.rv .ro{position:relative;transform:none;flex:none;overflow:visible;width:100%;max-height:none;border-radius:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding-top:10px}
  .dcch .none{color:rgba(255,255,255,.65);font-size:15px;line-height:1.5}
  /* on phones the reopened readout slides up like the site's other sheets, and readouts slide down to close */
  @keyframes dcchSU{from{transform:translateY(100%)}to{transform:none}}@keyframes dcchSD{from{transform:none}to{transform:translateY(100%)}}
  @media (max-width:600px){.dcch.in{animation:dcchSU .34s cubic-bezier(.2,.8,.2,1)}.dcch.out{animation:dcchSD .28s cubic-bezier(.4,0,1,1) forwards}} /* phones: every chest screen slides up to open and down to close */
  @media (max-height:700px){.dcch .hd{margin-top:calc(env(safe-area-inset-top,0px) + 44px)}.dcch h2{font-size:24px}.dcch .num{font-size:52px}}
  @media (prefers-reduced-motion:reduce){.dcch .tv,.dcch .tap,.dcch.open .rays{animation:none}}`;
  let styled=false;const style=()=>{if(styled)return;styled=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);
    // the games' wide heading face (as on their How to play sheets)
    if(!document.querySelector('link[href*="family=Archivo:wdth"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800;125,900&display=swap';document.head.appendChild(l)}};
  // the glass More pill on phones (dc-more.js), for the scrolling results pages
  const more=el=>{const go=()=>window.DCMore&&DCMore.attach&&DCMore.attach(el);if(window.DCMore)go();else{const s=document.createElement('script');s.src='/dc-more.js?v=3';s.onload=go;document.head.appendChild(s)}};
  const less=el=>{try{window.DCMore&&DCMore.detach&&DCMore.detach(el)}catch(e){}};
  const need3d=()=>window.DC3D?Promise.resolve():new Promise(r=>{const s=document.createElement('script');s.src='/dc-mini3d.js';s.onload=r;s.onerror=r;document.head.appendChild(s)});

  // the chest, built like the games' meshes: every surface is a grid of small panels (so it sorts cleanly and shows the
  // wire grid). A hollow violet box with gold bands and a gold lock plate, a lid on a back hinge, and inside a heap of
  // gold with the multicolour tokens on top, shown once the lid lifts.
  const V=[146,104,232],Vd=[104,72,180],Vin=[62,44,110],G=[242,193,78],Gd=[206,150,40];
  const CW=1.3,CH=.62,CD=.84,WT=.07,LH=.3;
  // a grid of quads over the parallelogram a→b (u) and a→d (v); col(u,v) picks each cell's colour
  function grid(a,b,d,nu,nv,col,out){for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const P=(u,v)=>[0,1,2].map(k=>a[k]+(b[k]-a[k])*u+(d[k]-a[k])*v);
      const u0=i/nu,u1=(i+1)/nu,v0=j/nv,v1=(j+1)/nv;out.push({p:[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],c:col((u0+u1)/2,(v0+v1)/2)})}}
  const band=x=>Math.abs(Math.abs(x)-.42)<.06; // the two gold bands, by x
  function chestMesh(lid,empty){const out=[],x=CW/2,z=CD/2,y0=-CH,y1=0,ix=x-WT,iz=z-WT,iy=y0+WT;
    const outer=(X)=>band(X)?G:V;
    // outside walls (counter-clockwise seen from outside)
    grid([-x,y0,z],[x,y0,z],[-x,y1,z],9,4,(u,v)=>{const X=-x+u*CW,Y=y0+v*CH;return Math.abs(X)<.1&&Y>-.24?G:outer(X)},out);        // front, with the lock plate
    grid([x,y0,-z],[-x,y0,-z],[x,y1,-z],9,4,(u)=>outer(x-u*CW),out);                                                            // back
    grid([x,y0,z],[x,y0,-z],[x,y1,z],6,4,()=>V,out);                                                                              // right
    grid([-x,y0,-z],[-x,y0,z],[-x,y1,-z],6,4,()=>V,out);                                                                          // left
    grid([-x,y0,-z],[x,y0,-z],[-x,y0,z],9,6,()=>Vd,out);                                                                         // bottom
    // the rim along the top of the walls
    grid([-x,y1,z],[x,y1,z],[-x,y1,iz],9,1,(u)=>band(-x+u*CW)?Gd:Vd,out);grid([x,y1,-z],[-x,y1,-z],[x,y1,-iz],9,1,(u)=>band(x-u*CW)?Gd:Vd,out);
    grid([x,y1,iz],[x,y1,-iz],[ix,y1,iz],7,1,()=>Vd,out);grid([-x,y1,-iz],[-x,y1,iz],[-ix,y1,-iz],7,1,()=>Vd,out);
    if(lid<-.12){ // the inside (only once it can be seen)
      grid([ix,iy,iz],[-ix,iy,iz],[ix,y1,iz],6,2,()=>Vin,out);grid([-ix,iy,-iz],[ix,iy,-iz],[-ix,y1,-iz],6,2,()=>Vin,out);
      grid([ix,iy,-iz],[ix,iy,iz],[ix,y1,-iz],5,3,()=>Vin,out);grid([-ix,iy,iz],[-ix,iy,-iz],[-ix,y1,iz],5,3,()=>Vin,out);
      if(empty){ // a pity chest (Dec 29): a bare floor with just a few tokens rattling around
        grid([-ix,iy,-iz],[ix,iy,-iz],[-ix,iy,iz],6,4,()=>Vd,out);
        if(empty!=='bare')for(const [cx0,cz0,rx,ry,k] of [[-.2,.12,1.45,.3,.1],[.12,-.08,1.5,-.9,.5],[.26,.16,1.4,1.2,.85]])out.push(...token(cx0,iy+.04,cz0,rx,ry,k))}
      else{
      // a heap of gold: highest in the middle, a little above the rim
      const NU=10,NV=7,hy=(u,v)=>-.2+.27*Math.pow(Math.sin(Math.PI*u),.8)*Math.pow(Math.sin(Math.PI*v),.8);
      for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const P=(a,b)=>[-ix+2*ix*a,hy(a,b),iz-2*iz*b];const a0=i/NU,a1=(i+1)/NU,b0=j/NV,b1=(j+1)/NV;
        out.push({p:[P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)],c:(i+j)%3===0?[255,214,110]:(i*7+j*3)%5===0?Gd:G})}
      // tokens resting on the heap, tipped at different angles
      for(const [cx0,cz0,rx,ry,k] of [[-.28,.1,.5,.4,.05],[.05,-.05,-.3,1.1,.35],[.3,.15,.9,-.6,.6],[-.05,.22,1.2,.2,.8],[.22,-.18,-.2,-1.3,.95]])
        out.push(...token(cx0,hy(.5+cx0/(2*ix),.5-cz0/(2*iz))+.05,cz0,rx,ry,k))}}
    // the lid: built closed, hinge at the back top edge, then turned
    const L=[],lx=x+.01,lz=z+.01,ly0=0,ly1=LH;
    grid([-lx,ly0,lz],[lx,ly0,lz],[-lx,ly1,lz],9,2,(u,v)=>{const X=-lx+u*2*lx;return Math.abs(X)<.11?G:outer(X)},L); // front, lock hasp
    grid([lx,ly0,-lz],[-lx,ly0,-lz],[lx,ly1,-lz],9,2,(u)=>outer(lx-u*2*lx),L);
    grid([lx,ly0,lz],[lx,ly0,-lz],[lx,ly1,lz],6,2,()=>Vd,L);grid([-lx,ly0,-lz],[-lx,ly0,lz],[-lx,ly1,-lz],6,2,()=>Vd,L);
    grid([-lx,ly1,lz],[lx,ly1,lz],[-lx,ly1,-lz],9,6,(u)=>outer(-lx+u*2*lx),L);                                                   // top
    grid([-lx,ly0,-lz],[lx,ly0,-lz],[-lx,ly0,lz],9,6,()=>Vin,L);                                                                 // underside
    const hz=-lz,c=Math.cos(lid),sn=Math.sin(lid);
    for(const f of L)out.push({...f,p:f.p.map(([X,Y,Z])=>{const dz=Z-hz;return [X,Y*c-dz*sn,hz+Y*sn+dz*c]})});
    return out}
  // one token: a short multicolour disc, rotated rx (around x) then ry (around y)
  function token(px,py,pz,rx,ry,k){const out=[],R=.11,T=.022,S=12,GR=[[157,235,168],[242,193,78],[255,138,216],[196,155,255],[124,200,255]];
    const col=GR[Math.floor(k*GR.length)%GR.length],edge=col.map(v=>Math.round(v*.7));
    const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry);
    const T3=([x,y,z])=>{const y1=y*cx-z*sx,z1=y*sx+z*cx;const x2=x*cy+z1*sy,z2=-x*sy+z1*cy;return [px+x2,py+y1,pz+z2]};
    const P=(j,h)=>{const a=j/S*2*Math.PI;return T3([R*Math.cos(a),h,R*Math.sin(a)])};
    const top=[],bot=[];for(let j=0;j<S;j++){top.push(P(S-j,T));bot.push(P(j,-T))}
    out.push({p:top,c:col},{p:bot,c:edge});
    for(let j=0;j<S;j++)out.push({p:[P(j,-T),P(j+1,-T),P(j+1,T),P(j,T)].reverse(),c:edge});
    return out}

  const tierOf=c=>TIERS.find(t=>t[0]===(c&&c.tier));
  const day=c=>new Date((c.date||c.play_date)+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
  const GN={gambit:'Gambit',dropface:'Dropface',slice:'Slice',trace:'Trace',spiral:'Spiral',frames:'Frames',rings:'Rings'};
  // one day's readout lines: daily total, rank, where you landed among everyone, each game, and how the tokens add up
  // Dec 29: a chest for a day with no dailies played holds only a pity amount
  function noneLines(c,gifts,sum,COIN){
    const P=c.players||1,rank=c.rank||P;
    return `<div class="rt">Results from ${esc(day(c))}</div>
      <div class="ln"><div class="kv"><span>Daily total</span><b>0 / ${fmt(c.maxTotal||(c.gamesTotal||4)*100)}</b></div><div class="bar"><i data-w="0"></i></div><small class="gd">0 of ${c.gamesTotal||4} dailies played</small></div>`
      +(c.players?`<div class="ln"><div class="kv"><span>Your rank</span><b>${P>1?'Tied last':'#1'} of ${fmt(P)}</b></div></div>
      <div class="ln">${dist(P,rank,null,{count:c.pityCount||1})}</div>`:'')
      +`<div class="ln al">`+[['Pity tokens',c.pity||c.tokens,'pity'],...(gifts||[])].map(r=>`<div class="kv${r[2]?' '+r[2]:''}"><span>${esc(r[0])}</span><b>+${fmt(r[1])}</b></div>`).join('')
      +`<div class="kv miss"><span>Played today <small>Play any daily for +${fmt(c.baseOffer||10)} and a spot in the ranking</small></span><b>+0</b></div>`
      +`<div class="kv miss"><span>All dailies bonus <small>Play all ${c.gamesTotal||4} dailies for +${fmt(c.completeOffer||25)}</small></span><b>+0</b></div>`
      +`<div class="kv tot"><span>Total</span><b>${COIN}${fmt(sum!=null?sum:c.tokens)}</b></div></div>`}
  const stampOf=c=>{const T=tierOf(c);if(T)return[T[1],T[3]];if(c&&c.none)return['Pity tokens','#a9a9b3'];if(c&&c.gamesTotal!=null&&!c.complete)return['Played','#9deba8'];return['Every daily done','#9deba8']};
  function lines(c,gifts,sum,COIN){if(c&&c.none)return noneLines(c,gifts,sum,COIN);const T=tierOf(c),pct=c.maxTotal?Math.min(100,c.total/c.maxTotal*100):0,P=c.players||1,rank=c.rank||Math.max(1,Math.round((c.topPct||100)/100*P));
    let h=`<div class="rt">Results from ${esc(day(c))}</div>
      <div class="ln"><div class="kv"><span>Daily total</span><b>${fmt(Math.round(c.total*10)/10)} / ${fmt(c.maxTotal)}</b></div><div class="bar"><i data-w="${pct}"></i></div>${c.gamesTotal?`<small class="gd">${c.gamesDone||0} of ${c.gamesTotal} dailies played</small>`:''}</div>`;
    h+=`<div class="ln"><div class="kv"><span>Your rank</span><b>#${fmt(rank)} of ${fmt(P)}</b></div></div>
      <div class="ln">${dist(P,rank,T)}</div>`;
    // since Dec 29: everyone who plays is paid by rank; finishing every daily adds the All-dailies bonus (older chests: base was for finishing them all)
    const newer=c.gamesTotal!=null,offer=c.completeOffer||25;
    const rows=[[newer?'Played today':'Finished every daily',c.base],
      newer&&c.complete?['All dailies bonus',c.completeBonus,'gold']:null,
      T&&c.tierBonus?[T[1]+' bonus',c.tierBonus]:null,c.streakBonus?[c.streak+'-day streak',c.streakBonus]:null,...(gifts||[])];
    h+=`<div class="ln al">`+rows.filter(Boolean).map(r=>`<div class="kv${r[2]?' '+r[2]:''}"><span>${esc(r[0])}</span><b>+${fmt(r[1])}</b></div>`).join('')
      +(newer&&!c.complete?`<div class="kv miss"><span>All dailies bonus <small>Play all ${c.gamesTotal} dailies for +${fmt(offer)}</small></span><b>+0</b></div>`:'')
      +`<div class="kv tot"><span>Total</span><b>${COIN}${fmt(sum!=null?sum:c.tokens)}</b></div></div>`;
    return h}
  const reveal=ro=>{const L=[...ro.querySelectorAll('.ln')];L.forEach((l,i)=>setTimeout(()=>{l.classList.add('on');const b=l.querySelector('.bar i');if(b)b.style.width=b.dataset.w+'%';const d=l.querySelector('.dist');if(d)d.classList.add('on')},350+i*(still?0:220)))};
  // where you landed: every player as a bar, best on the left, coloured by tier; your bar is ringed
  // pity (Dec 29): players who played nothing sit together in a gray Pity zone at the far right, below every ranked player
  function dist(P,rank,T,pity){const N=40;let myPct=(rank-.5)/P*100;if(T)myPct=Math.min(myPct,T[2]*.9); // the tier decides the zone (small days round oddly)
    const pz=pity?Math.min(40,Math.max(15,pity.count/P*100)):0,sc=(100-pz)/100,PC='rgba(150,150,150,.22)';
    if(pity)myPct=100-pz/2;
    const me=Math.min(N-1,Math.floor(myPct/100*N)); // always 40 bars: the same chart however many played
    const col=i=>{const pc=(i+.5)/N*100;if(pc>100-pz)return PC;const t=TIERS.find(t=>pc<=t[2]*sc);return t?t[3]:'rgba(150,150,150,.38)'};
    let bars='';for(let i=0;i<N;i++){const pc=(i+.5)/N*100,inP=pc>100-pz,hgt=inP?7:96-70*Math.pow(Math.min(1,i/((N-1)*sc||1)),.8);bars+=`<i class="${i===me?'me':''}" style="--c:${i===me&&inP?'rgba(190,190,200,.9)':col(i)};height:${hgt}%;transition-delay:${i*18}ms"></i>`}
    const segs=[['Top 1%',1,'#f2c14e'],['Top 10%',10,'#ff8ad8'],['Top 25%',25,'#c49bff'],['Top 50%',50,'#7cc8ff'],['Played',100,'rgba(150,150,150,.45)']].map(s=>[s[0],s[1]*sc,s[2]]);
    if(pity)segs.push(['Pity',100,'rgba(150,150,150,.3)']);let prev=0,z='';
    for(const s of segs){const w=s[1]-prev;if(w>0){const mine=myPct>prev&&myPct<=s[1];z+=`<span class="${mine?'me':''}${s[0]==='Pity'?' pz':''}" style="--c:${s[2]};flex:${w}">${mine||w>=25?s[0]:''}</span>`}prev=s[1]}
    return `<div class="kv" style="padding-bottom:0"><span>Among everyone</span><b>${pity?'Pity zone':T?T[1]:'Top '+Math.max(1,Math.round(myPct))+'%'}</b></div>
      <div class="dist" style="margin-top:28px">${bars}<span class="you" style="left:${(me+.5)/N*100}%">You</span></div><div class="zones">${z}</div>`}
  // past readouts: newest first, a chip per day
  // the latest readout again: the same page as right after the chest opened (title, amount and tier, readout, buttons)
  function history(list,o){style();o=o||{};const COIN=o.coin||'',c=list[0];
    const el=document.createElement('div');el.className='dcch in done sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Daily Chest');
    const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const T=c&&tierOf(c);
    el.innerHTML=`<div class="tv"></div><button class="x" type="button" aria-label="Close">${X}</button><h2 class="pt">Daily Chest</h2>`+(c?
      `<div class="win on"><div class="num"><span>${COIN}</span><span class="n">${fmt(c.tokens)}</span></div><br>${(S=>`<span class="stamp on" style="color:${S[1]}">${esc(S[0])}</span>`)(stampOf(c))}</div>
       <div class="ro on">${lines(c,[],c.tokens,COIN)}<div class="ln bt"><button class="p" type="button" data-m>Go to store</button><button class="s" type="button" data-d>Done</button></div></div>`
      :`<div class="ro on" style="margin-top:calc(env(safe-area-inset-top,0px) + 78px)"><p class="none">No readouts yet. Play a daily challenge and tomorrow morning your first chest shows how you did.</p><div class="ln bt"><button class="s" type="button" data-d>Done</button></div></div>`);
    const bd=document.createElement('div');bd.className='dcchbd';document.body.appendChild(bd); // the dimmed page behind the modal (desktop)
    const desk=matchMedia('(min-width:601px)').matches,fr=desk?document.createElement('div'):null;
    if(fr){fr.className='dcchf';fr.appendChild(el);el.setAttribute('data-morein','');document.body.appendChild(fr)}else document.body.appendChild(el);
    const ro=el.querySelector('.ro');reveal(ro);more(el);
    const close=()=>{less(el);el.classList.add('out');bd.classList.add('out');if(fr)fr.classList.add('out');setTimeout(()=>{(fr||el).remove();bd.remove()},300);removeEventListener('keydown',key)};bd.onclick=()=>close();const key=e=>{if(e.key==='Escape')close()};addEventListener('keydown',key);
    el.querySelector('.x').onclick=close;ro.querySelector('[data-d]').onclick=close;
    const m=ro.querySelector('[data-m]');if(m)m.onclick=()=>{close();o.onMarket&&o.onMarket()};return {close}}
  const LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function show(o){
    style();
    const chests=o.chests||[],gifts=o.gifts||[],one=chests.length===1?chests[0]:null;
    const sum=chests.reduce((a,c)=>a+(c.tokens||0),0)+gifts.reduce((a,g)=>a+(g[1]||0),0);
    const T=one&&tierOf(one);
    const COIN=o.coin||'';
    const el=document.createElement('div');el.className='dcch in';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Your chest');
    const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    el.innerHTML=`<div class="tv"></div><div class="flash"></div><button class="x" type="button" aria-label="Close">${X}</button>
      <div class="hd"><div class="eb">Good morning</div><h2>${chests.length?'Your chest is ready':'A gift for you'}</h2>
        <p class="sub">${one?esc(day(one))+' results are in':chests.length>1?chests.length+' chests waiting for you':'Thanks for playing Dailycade'}</p></div>
      <div class="stage"><div class="rays"></div><div class="halo"></div><canvas aria-label="Tap the chest to open it" role="button" tabindex="0"></canvas></div>
      <div class="tap">Tap to open</div>
      <div class="coins"></div>
      <h2 class="pt">Daily Chest</h2>
      <div class="win"><div class="num"><span>${COIN}</span><span class="n">0</span></div><br>${o.guest?`<span class="lock">${LOCK}Pending</span><br>`:''}${one?(S=>`<span class="stamp" style="color:${S[1]}">${esc(S[0])}</span>`)(stampOf(one)):''}</div>
      <div class="ro" aria-live="polite"></div>`;
    document.body.appendChild(el);
    const cv=el.querySelector('canvas'),cx=cv.getContext('2d'),stage=el.querySelector('.stage');
    let lid=0,lidT=0,glow=false,taps=0,opened=false,t0=performance.now(),raf=0,shakeYaw=0;
    const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);cv.width=r.width*d;cv.height=r.height*d;cx.setTransform(d,0,0,d,0,0)};
    const draw=t=>{raf=requestAnimationFrame(draw);if(!window.DC3D)return;const r=cv.getBoundingClientRect();cx.clearRect(0,0,r.width,r.height);
      lid+=(lidT-lid)*.18;const bob=opened?0:Math.sin((t-t0)/600)*.04;shakeYaw*=.86;
      cx.save();cx.translate(0,bob*r.height*.4);
      DC3D.draw(cx,chestMesh(lid,!!(one&&one.none)),{w:r.width,h:r.height,yaw:-.55+Math.sin((t-t0)/2400)*.12+shakeYaw,pitch:.42,scale:1.25,dist:4,la:.3,lw:.6});cx.restore()};
    need3d().then(()=>{size();raf=requestAnimationFrame(draw)});addEventListener('resize',size);
    const close=()=>{less(el);el.classList.add('out');setTimeout(()=>{cancelAnimationFrame(raf);removeEventListener('resize',size);el.remove();o.onClose&&o.onClose()},300)};
    el.querySelector('.x').onclick=close;
    const keyer=e=>{if(e.key==='Escape')close()};addEventListener('keydown',keyer,{once:true});
    const tapEl=el.querySelector('.tap');
    let newBal=o.balance,openP=null;
    // one tap: the chest shakes harder and harder, then bursts
    const hit=()=>{if(opened||taps)return;taps=1;tapEl.style.visibility='hidden';
      if(o.open&&!o.demo)openP=o.open().then(b=>{newBal=b},e=>{throw e}); // ask the server right away; the show plays while it answers
      const dur=still?0:1500,s0=performance.now();el.classList.add('charge1');
      const rumble=t=>{const k=Math.min(1,(t-s0)/(dur||1));if(k>=1){el.style.transform='';burst();return}
        const a=2+k*k*14;el.style.transform=`translate(${(Math.random()-.5)*a}px,${(Math.random()-.5)*a*.6}px)`;shakeYaw=(Math.random()-.5)*k*.9;lidT=.04+k*.12*Math.abs(Math.sin(t/40));
        if(k>.45)el.classList.add('charge2');requestAnimationFrame(rumble)};requestAnimationFrame(rumble);
      try{navigator.vibrate&&navigator.vibrate([30,60,30,60,40,40,60,30,80])}catch(e){}};
    cv.addEventListener('click',hit);cv.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();hit()}});
    async function burst(){opened=true;
      el.querySelector('.flash').classList.add('go');el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake','open');lidT=-1.95;glow=true;
      try{navigator.vibrate&&navigator.vibrate([40,30,80])}catch(e){}
      fountain(one&&one.none?Math.max(2,sum):Math.min(46,Math.max(18,sum)));
      // the total counts up over the chest
      const win=el.querySelector('.win'),n=win.querySelector('.n'),num=win.querySelector('.num');
      const sr=stage.getBoundingClientRect();win.style.top=(sr.top+sr.height*.06)+'px';
      setTimeout(()=>{win.classList.add('on');const dur=still?0:1100,s0=performance.now();
        const step=t=>{const k=Math.min(1,(t-s0)/(dur||1)),v=Math.round(sum*(1-Math.pow(1-k,3)));if(n.textContent!==String(v)){n.textContent=fmt(v);num.classList.remove('tick');void num.offsetWidth;num.classList.add('tick')}
          if(k<1)requestAnimationFrame(step);else{const s=win.querySelector('.stamp');if(s)s.classList.add('on');setTimeout(readout,700)}};requestAnimationFrame(step)},450);
      if(openP)try{await openP}catch(e){const ro=el.querySelector('.ro');ro.innerHTML='<p class="err">Couldn\'t open it right now. Try again in a moment.</p><div class="bt"><button class="g" type="button">Close</button></div>';ro.classList.add('on');ro.querySelector('button').onclick=close}
    }
    function fountain(N){const box=el.querySelector('.coins'),W=innerWidth,H=innerHeight,sr=stage.getBoundingClientRect(),ox=sr.left+sr.width/2,oy=sr.top+sr.height*.48;const ps=[];
      for(let i=0;i<N;i++){const s=document.createElement('span');s.innerHTML=COIN;const svg=s.firstChild;if(!svg)continue;box.appendChild(svg);
        const a=-Math.PI/2+(Math.random()-.5)*1.5,v=9+Math.random()*9;ps.push({e:svg,x:ox,y:oy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*360,vr:(Math.random()-.5)*20,s:.6+Math.random()*.6,d:i*14})}
      const t0=performance.now();const tick=t=>{let alive=0;for(const p of ps){if(t-t0<p.d){p.e.style.opacity=0;alive++;continue}p.vy+=.42;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;
          if(p.y<H+60){alive++;p.e.style.opacity=1;p.e.style.transform=`translate(${p.x-17}px,${p.y-17}px) rotate(${p.r}deg) scale(${p.s})`}else p.e.remove()}
        if(alive&&!still)requestAnimationFrame(tick);else box.innerHTML=''};requestAnimationFrame(tick)}
    function readout(){el.classList.add('done');el.scrollTop=0;
      const ro=el.querySelector('.ro');
      let h=one?lines(one,gifts,sum,COIN):`<div class="rt">Your chests</div><div class="ln al">`+chests.map(c=>[day(c)+(tierOf(c)?' · '+tierOf(c)[1]:''),c.tokens]).concat(gifts).map(r=>`<div class="kv"><span>${esc(r[0])}</span><b>+${fmt(r[1])}</b></div>`).join('')+`<div class="kv tot"><span>Total</span><b>${COIN}${fmt(sum)}</b></div></div>`;
      if(o.guest){const pend=Math.max(o.pending||0,sum);
        h+=`<div class="ln gst"><b>${pend>sum?fmt(pend)+' tokens are waiting for you':'Keep your tokens'}</b><p>Sign in to keep them and spend them in the store. Tokens wait for you for 7 days. Playing stays free either way.</p></div>`;
        h+=`<div class="ln bt"><button class="p" type="button" data-m>Sign in to keep them</button><button class="s" type="button" data-d>Later</button></div>`}
      else h+=`<div class="ln bt"><button class="p" type="button" data-m>Go to store</button><button class="s" type="button" data-d>Done</button></div>`;
      ro.innerHTML=h;ro.classList.add('on');reveal(ro);more(el);
      ro.querySelector('[data-m]').onclick=()=>{close();o.guest?(o.onSignIn&&o.onSignIn()):(o.onMarket&&o.onMarket())};ro.querySelector('[data-d]').onclick=close;
      setTimeout(()=>ro.querySelector('[data-m]').focus({preventScroll:true}),900)}
    return {close};
  }
  // a small open chest full of tokens, drawn in the games' 3D, for cards (canvas sized by CSS)
  function icon(cv,closed,emptied){ // emptied: an opened chest whose tokens were taken out (Dec 31)
  need3d().then(()=>{if(!window.DC3D||!cv.isConnected)return;const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);cv.width=r.width*d;cv.height=r.height*d;
    const cx=cv.getContext('2d');cx.setTransform(d,0,0,d,0,0);cx.translate(0,r.height*(closed?-.11:.02));DC3D.draw(cx,chestMesh(closed?0:-1.75,!closed&&emptied?'bare':false),{w:r.width,h:r.height,yaw:-.55,pitch:closed?.42:.55,scale:closed?2.15:1.95,dist:4,la:.18,lw:.4})})}
  window.DCChest={show,history,lines,reveal,tierOf,icon,mesh:chestMesh};
})();
