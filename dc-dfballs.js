/* Dailycade: Dropface's Store balls, one set of 3D models for both the Store and the game.
   The game draws them as small pre-rendered sprites (a few turns of rotation), so they look the same as in the Store.
   Needs dc-mini3d.js (window.DC3D). */
(function(){
  const hash=(i,j,k)=>{const v=Math.sin(i*12.9898+j*78.233+k*37.719)*43758.5453;return v-Math.floor(v)};
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  let M=null;
  function meshes(){if(M)return M;const D=window.DC3D;if(!D)return null;
    const S=(col,n=16,m=24)=>D.sphere(col,.55,n,m);
    M={
      classic:{m:S(()=>[157,235,168]),la:.35},
      // steel: bright on top, darker underneath, with a thin reflected horizon
      pinball:{m:S((i,j,n)=>{const t=i/n;return t<.18?[255,255,255]:t<.42?[214,221,229]:Math.abs(t-.5)<.04?[250,252,255]:t<.75?[150,158,168]:[96,104,114]}),la:.2},
      // golden dough with dark chocolate chips scattered over it
      cookie:{m:S((i,j)=>{const h=hash(i,j,6);return h>.86?[70,38,18]:h>.8?[110,62,30]:(i+j)%5===0?[200,146,80]:[222,170,102]}),la:.25},
      // white, faint red veins, a blue iris and a black pupil facing you
      eyeball:{m:S((i,j,n,m)=>{const di=(i-n/2)/n,dj=(j-m/4)/m,d=Math.hypot(di,dj*1.6);
        if(d<.07)return [10,10,12];if(d<.16)return d<.12?[44,110,190]:[70,150,224];if(d<.19)return [30,60,110];
        return hash(i,j,3)>.95?[236,150,150]:[248,246,240]},30,44),la:.15},
      // a soap bubble: clear, with a rainbow sheen and a bright highlight
      bubble:{m:S((i,j,n,m)=>{if(i===3&&j>=m*.18&&j<=m*.3)return [255,255,255];const k=((i/n)+(j/m)*.5)%1;
        return ['#ff8ad8','#c49bff','#7cc8ff','#9deba8','#f2c14e'].map(hex)[Math.floor(k*5)]}),a:.38,la:.7},
      // a dark core inside a bright, tilted ring of light
      blackhole:{m:S(()=>[8,6,14],14,20).concat(D.torus((u,v)=>['#ffb347','#ff8ad8','#c49bff','#ffe1a0'].map(hex)[(u+v)%4],.9,.09,40,8).map(f=>({...f,p:f.p.map(([x,y,z])=>{const c=Math.cos(.45),s=Math.sin(.45);return [x,y*c-z*s,y*s+z*c]})}))),la:.25}
    };return M}
  // sprites: n frames of one full turn, each size×size
  const SP={};
  function sprites(id,size=96,n=18){const k=id+':'+size;if(SP[k])return SP[k];const mm=meshes();if(!mm||!mm[id])return null;const B=mm[id],out=[];
    for(let f=0;f<n;f++){const c=document.createElement('canvas');c.width=c.height=size;const cx=c.getContext('2d');
      window.DC3D.draw(cx,B.m,{w:size,h:size,yaw:id==='eyeball'?Math.sin(f/n*6.283)*.55:f/n*6.283, // the eye looks around instead of turning away
        pitch:.25,dist:3,scale:id==='blackhole'?1.05:1.55,alpha:B.a??1,la:B.la??.4,lw:.7});out.push(c)}
    return SP[k]=out}
  window.DCDFBalls={meshes,sprites};
})();
