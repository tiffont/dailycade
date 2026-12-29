/* Dailycade: "Customize" on a game's home screen (paintbrush icon, next to How to play).
   Spiral has its own (the ball picker). For the other games it's a placeholder until their first
   Store items arrive: a sheet that says what's coming.
   A game with items registers a picker instead (same look as Spiral's):
     DCCustomize.register({label:'Ball',game:'dropface',items:[{id,name,sub,free}],get:()=>id,set:id=>{},draw:(ctx,size,id,now)=>{}})
   Store item ids are game+'-ball-'+id; while tokens are off everything is free, as in Spiral. */
(function(){
  const GAME=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
  const COPY={
    gambit:['Card back','Card backs and table felts are on the way.'],
    dropface:['Ball','New balls for every drop are on the way.'],
    slice:['Blade','New knives and blades are on the way.'],
    trace:['Pen','New pens and ink colors are on the way.'],
    rings:['Rings','New ring styles are on the way.']
  }[GAME];
  if(!COPY)return;
  const DF=GAME==='dropface';
  const BRUSH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.4 3.6a2 2 0 0 1 2.8 2.8l-7.8 7.8-3.6.8.8-3.6z"/><path d="M9.6 14.4c-1.9-.6-3.9.5-4.4 2.4-.3 1.2-.9 2.1-2.2 2.6 2.6 1.6 6.4 1.3 7.7-1.3.5-1 .4-2.1-.1-2.9"/></svg>';
  const X_UNUSED='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // the same look in every game: Spiral's Customize sheet (frosted glass, title, green Done)
  function css(){const s=document.createElement('style');s.textContent=
    '.app.playing #dcCust{display:none}'
   +'dialog.dccu{border:0;padding:0;margin:auto;color:#f2f2f0;border-radius:12px;width:min(420px,calc(100vw - 32px));max-height:calc(100dvh - 48px);overflow:auto;font-family:inherit;'
   +'background:rgba(22,22,22,.5);-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 18px 50px rgba(0,0,0,.5)}'
   +'dialog.dccu::backdrop{background:rgba(0,0,0,.18)}'
   +'@media (max-width:600px){dialog.dccu{margin:auto auto max(16px,env(safe-area-inset-bottom))}}'
   +'.dccu .cuh{padding:24px 24px 0}.dccu .cuh h2{margin:0;font-family:"Archivo","Archivo Black",system-ui,sans-serif;font-stretch:125%;font-weight:900;text-transform:uppercase;font-size:1.15rem;line-height:1.05;letter-spacing:.01em;outline:none}'
   +'.dccu .cub{display:flex;flex-direction:column;gap:28px;padding:20px 24px 24px}'
   +'.dccu .cuempty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:26px 20px;border-radius:12px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}'
   +'.dccu .cuempty i{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.07);margin-bottom:4px}.dccu .cuempty i svg{width:22px;height:22px}'
   +'.dccu .cuempty b{font-size:16px}.dccu .cuempty p{margin:0;font-size:14px;line-height:1.45;opacity:.7;max-width:30ch}'
   +'.dccu .cudone{width:100%;height:60px;border:0;border-radius:6px;background:#9deba8;color:#0b2a12;font-family:inherit;font-weight:600;font-size:1.05rem;line-height:1;cursor:pointer;box-shadow:0 4px 0 #4f9a5c;margin-bottom:4px}'
   +'.dccu .cudone:active{transform:translateY(3px);box-shadow:0 1px 0 #4f9a5c}'
   +'.dccu .culbl{margin:0 0 -18px;font-family:"Archivo","Archivo Black",system-ui,sans-serif;font-stretch:125%;font-weight:900;font-size:calc(.62rem + 2px);letter-spacing:.08em;text-transform:uppercase;opacity:.75}'
   +'.dccu .cupick{display:flex;gap:8px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;padding:2px 0 6px;scrollbar-width:none}.dccu .cupick::-webkit-scrollbar{display:none}'
   +'.dccu .cuo{flex:0 0 116px;scroll-snap-align:start;position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 10px 14px;border:0;border-radius:12px;color:inherit;font:inherit;cursor:pointer;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}'
   +'.dccu .cuo[aria-checked="true"]{background:#16211a;box-shadow:inset 0 0 0 2px #9deba8}'
   +'.dccu .cuo canvas{width:100%;max-width:92px;aspect-ratio:1;display:block}'
   +'.dccu .cuo b{font-family:"Archivo","Archivo Black",system-ui,sans-serif;font-stretch:125%;font-weight:900;text-transform:uppercase;font-size:.72rem;letter-spacing:.03em;margin-top:2px}'
   +'.dccu .cuo small{font-size:.72rem;color:rgba(242,242,240,.6);line-height:1.25;text-align:center}'
   +'.dccu .cuo[aria-disabled="true"]{cursor:default}.dccu .cuo[aria-disabled="true"] b{opacity:.6}.dccu .cuo[aria-disabled="true"] small{color:#f2f2f0;opacity:.6}'
   +'.dccu .cuo[aria-disabled="true"] canvas{filter:grayscale(1) brightness(.75);opacity:.45}'
   +'.dccu .cuo .lk{position:absolute;top:8px;right:8px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.55);color:#fff}.dccu .cuo .lk svg{width:12px;height:12px}';
    document.head.appendChild(s)}

  let dlg=null,REG=null,raf=0;
  const LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const tkOn=()=>!!(window.DCTokens&&DCTokens.on());
  const owns=it=>it.free||!tkOn()||DCTokens.owns(REG.game+'-ball-'+it.id);
  const price=it=>{const st=window.DCTokens&&DCTokens.state(),x=st&&(st.items||[]).find(i=>i.id===REG.game+'-ball-'+it.id);return x?x.price:null};
  function paintPicker(){const box=dlg.querySelector('.cupick');if(!box)return;box.replaceChildren();const cur=REG.get();
    const list=REG.items.filter(owns).concat(REG.items.filter(i=>!owns(i)));
    for(const it of list){const own=owns(it),pr=own?null:price(it),b=document.createElement('button');b.type='button';b.className='cuo';b.setAttribute('role','radio');b.dataset.id=it.id;
      b.setAttribute('aria-checked',String(it.id===cur));if(!own)b.setAttribute('aria-disabled','true');
      b.innerHTML='<canvas></canvas>'+(own?'':'<span class="lk">'+LOCK+'</span>')+'<b>'+it.name+'</b><small>'+(own?it.sub:(pr!=null?pr.toLocaleString('en-US')+' tokens in the store':'In the store'))+'</small>';
      b.onclick=()=>{if(!owns(it)){if(tkOn())DCTokens.openMarket(REG.game);return}REG.set(it.id);box.querySelectorAll('.cuo').forEach(o=>o.setAttribute('aria-checked',String(o.dataset.id===it.id)))};
      box.append(b)}}
  function loop(now){if(!dlg||!dlg.open)return;dlg.querySelectorAll('.cuo canvas').forEach(cv=>{const d=Math.min(2,devicePixelRatio||1),w=cv.clientWidth||80;
      if(cv.width!==Math.round(w*d)){cv.width=Math.round(w*d);cv.height=Math.round(w*d)}const ctx=cv.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,w);
      try{REG.draw(ctx,w,cv.parentNode.dataset.id,now)}catch(e){}});raf=requestAnimationFrame(loop)}
  function sheet(){
    if(dlg){if(REG)paintPicker();return dlg}
    dlg=document.createElement('dialog');dlg.className='dccu';dlg.setAttribute('aria-labelledby','dcCuT');
    const inner=REG?'<p class="culbl">'+REG.label+'</p><div class="cupick" role="radiogroup" aria-label="'+REG.label+'"></div>'
      :'<div class="cuempty"><i>'+BRUSH+'</i><b>Nothing to customize yet</b><p>'+COPY[1]+' Anything you get in the Store will show up here to pick from.</p></div>';
    dlg.innerHTML='<div class="cuh"><h2 id="dcCuT" tabindex="-1" autofocus>Customize</h2></div><div class="cub">'+inner+'<button class="cudone" type="button">Done</button></div>';
    if(REG){paintPicker();addEventListener('dc-tokens',()=>{if(dlg.open)paintPicker()})}
    dlg.querySelector('.cudone').onclick=()=>dlg.close();
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
    document.body.appendChild(dlg);return dlg}

  function add(){
    const nav=document.querySelector(DF?'.hnav':'.nav');if(!nav||document.getElementById('dcCust'))return;
    const like=nav.querySelector('button.icon')||nav.querySelector('button');
    const b=document.createElement('button');b.type='button';b.id='dcCust';b.className=like?like.className:'icon';
    b.setAttribute('aria-label','Customize');b.title='Customize';b.innerHTML=BRUSH;
    const sum=nav.querySelector('#sumIcon');if(sum)nav.insertBefore(b,sum);else nav.appendChild(b); // last of the home icons, as in Spiral
    b.addEventListener('click',()=>{try{const d=sheet();d.showModal();if(REG){cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
      setTimeout(()=>{const sel=d.querySelector('.cuo[aria-checked="true"]');if(sel)sel.scrollIntoView({inline:'center',block:'nearest'})},30)}}catch(e){}});
    css()}
  window.DCCustomize={register(r){REG=r;if(dlg){dlg.remove();dlg=null}}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
})();
