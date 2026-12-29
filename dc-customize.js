/* Dailycade: "Customize" on a game's home screen (paintbrush icon, next to How to play).
   Spiral has its own (the ball picker). For the other games it's a placeholder until their first
   Store items arrive: a sheet that says what's coming. When a game gets items, give it a real picker like Spiral's. */
(function(){
  const GAME=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
  const COPY={
    gambit:['Card back','Card backs and table felts are on the way.'],
    dropface:['Ball','New balls for every drop are on the way.'],
    slice:['Blade','New knives and blades are on the way.'],
    trace:['Pen','New pens and ink colors are on the way.'],
    frames:['Ball','Bowling balls and lane looks are on the way.'],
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
   +'.dccu .cudone:active{transform:translateY(3px);box-shadow:0 1px 0 #4f9a5c}';
    document.head.appendChild(s)}

  let dlg=null;
  function sheet(){
    if(dlg)return dlg;
    dlg=document.createElement('dialog');dlg.className='dccu';dlg.setAttribute('aria-labelledby','dcCuT');
    dlg.innerHTML='<div class="cuh"><h2 id="dcCuT" tabindex="-1" autofocus>Customize</h2></div><div class="cub"><div class="cuempty"><i>'+BRUSH+'</i><b>Nothing to customize yet</b><p>'+COPY[1]+' Anything you get in the Store will show up here to pick from.</p></div><button class="cudone" type="button">Done</button></div>';
    dlg.querySelector('.cudone').onclick=()=>dlg.close();
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
    document.body.appendChild(dlg);return dlg}

  function add(){
    const nav=document.querySelector(DF?'.hnav':'.nav');if(!nav||document.getElementById('dcCust'))return;
    const like=nav.querySelector('button.icon')||nav.querySelector('button');
    const b=document.createElement('button');b.type='button';b.id='dcCust';b.className=like?like.className:'icon';
    b.setAttribute('aria-label','Customize');b.title='Customize';b.innerHTML=BRUSH;
    const sum=nav.querySelector('#sumIcon');if(sum)nav.insertBefore(b,sum);else nav.appendChild(b); // last of the home icons, as in Spiral
    b.addEventListener('click',()=>{try{sheet().showModal()}catch(e){}});
    css()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
})();
