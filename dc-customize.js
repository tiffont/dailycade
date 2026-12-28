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
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function css(){const s=document.createElement('style');s.textContent=
    '.app.playing #dcCust{display:none}'
   +'.dccu .culbl{margin:0 0 10px;font-family:"Archivo","Archivo Black",system-ui,sans-serif;font-stretch:125%;font-weight:900;font-size:calc(.62rem + 2px);letter-spacing:.08em;text-transform:uppercase;opacity:.75}'
   +'.dccu .cuempty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:26px 20px;border-radius:14px;border:1.5px dashed rgba(255,255,255,.2);background:rgba(255,255,255,.03);margin-bottom:18px}'
   +'.dccu .cuempty i{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.07);margin-bottom:4px}.dccu .cuempty i svg{width:22px;height:22px}'
   +'.dccu .cuempty b{font-size:16px}.dccu .cuempty p{margin:0;font-size:14px;line-height:1.45;opacity:.7;max-width:30ch}';
    document.head.appendChild(s)}

  let dlg=null;
  function sheet(){
    if(dlg)return dlg;
    dlg=document.createElement('dialog');dlg.className=(DF?'modal dfm':'modal sumv')+' dccu';dlg.setAttribute('aria-labelledby','dcCuT');
    const body='<p class="culbl">'+COPY[0]+'</p><div class="cuempty"><i>'+BRUSH+'</i><b>Nothing to customize yet</b><p>'+COPY[1]+' Anything you get in the Store will show up here to pick from.</p></div>'
      +'<button class="'+(DF?'hbtn mint':'drop go2')+'" type="button" data-done>Done</button>';
    dlg.innerHTML=DF?'<div class="mhead"><h2 id="dcCuT" tabindex="-1" autofocus>Customize</h2><button class="x" type="button" aria-label="Close">'+X+'</button></div><div class="howbody">'+body+'</div>'
      :'<div class="shead"><h2 id="dcCuT" tabindex="-1" autofocus>Customize</h2><button class="sbtn x" type="button" aria-label="Close">'+X+'</button></div><div class="sbody">'+body+'</div>';
    dlg.querySelector('.x').onclick=()=>dlg.close();dlg.querySelector('[data-done]').onclick=()=>dlg.close();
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
