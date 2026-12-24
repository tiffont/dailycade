/* Dailycade mini 3D: the games' look (shaded wire-grid meshes, flat light from the upper left, lighter grid lines)
   for small turntable previews, such as market items. Same shading as Spiral, Slice and Frames.
   DC3D.draw(ctx, mesh, {w, h, yaw, pitch, dist, scale, alpha, la, tilt})
   Meshes are lists of faces {p:[[x,y,z],...], c:[r,g,b]}. Builders: football, sphere, torus, box, card, blade, pen, bowling. */
(function(){
  const LIGHT=(()=>{const v=[-.35,.9,-.45],l=Math.hypot(...v);return v.map(x=>x/l)})();
  const newell=q=>{let x=0,y=0,z=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];x+=(a[1]-b[1])*(a[2]+b[2]);y+=(a[2]-b[2])*(a[0]+b[0]);z+=(a[0]-b[0])*(a[1]+b[1])}const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
  const shade=(c,k,a)=>'rgba('+Math.min(255,Math.round(c[0]*k))+','+Math.min(255,Math.round(c[1]*k))+','+Math.min(255,Math.round(c[2]*k))+','+a+')';
  function draw(cx,mesh,o){
    const w=o.w,h=o.h,yaw=o.yaw||0,pitch=o.pitch??.35,tilt=o.tilt||0,dist=o.dist||3,F=Math.min(w,h)*(o.scale||1.6),alpha=o.alpha??1,la0=o.la??.5;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),ct=Math.cos(tilt),st=Math.sin(tilt);
    // model: tilt around z, spin around y; camera: pitched down, looking at the origin from +z
    const xf=v=>{let [x,y,z]=v;const x1=x*ct-y*st,y1=x*st+y*ct;x=x1;y=y1;const x2=x*cy+z*sy,z2=-x*sy+z*cy;x=x2;z=z2;
      const y3=y*cp-z*sp,z3=y*sp+z*cp;return [x,y3,z3]};
    const list=[];
    for(const f of mesh){const W=f.p.map(xf);let mz=0;for(const v of W)mz+=v[2];mz/=W.length;
      const N=newell(W);const cam=[0,0,dist];const m=W.reduce((a,v)=>[a[0]+v[0]/W.length,a[1]+v[1]/W.length,a[2]+v[2]/W.length],[0,0,0]);
      if(N[0]*(cam[0]-m[0])+N[1]*(cam[1]-m[1])+N[2]*(cam[2]-m[2])<=0&&!f.two)continue;
      // light is fixed to the view, so the turntable reads like the game's lighting
      const l=Math.max(0,N[0]*LIGHT[0]+N[1]*LIGHT[1]-N[2]*LIGHT[2]),k=.42+.72*l; // the game looks down +z; this view looks down -z
      const P=W.map(v=>{const s=F/(dist-v[2]);return [w/2+v[0]*s,h/2-v[1]*s]});
      list.push({P,z:mz,fill:shade(f.c,k,(f.a??1)*alpha),line:shade(f.c,k+.22,(f.a??1)*alpha*la0)})}
    list.sort((a,b)=>a.z-b.z);cx.lineJoin='round';cx.lineWidth=o.lw||.8;
    for(const f of list){cx.beginPath();f.P.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.closePath();cx.fillStyle=f.fill;cx.fill();cx.strokeStyle=f.line;cx.stroke()}
  }
  // ---- builders ----
  const lathe=(prof,m,col,twist=0)=>{const out=[],n=prof.length-1;
    const P=(i,j)=>{const [r,y]=prof[i],a=(j/m+(i/n)*twist)*2*Math.PI;return [r*Math.cos(a),y,r*Math.sin(a)]};
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=[P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j)];
      out.push({p:prof[i][0]<1e-6?[q[0],q[2],q[3]]:prof[i+1][0]<1e-6?[q[0],q[1],q[2]]:q,c:col(i,j,n,m)})}return out};
  // Spiral's football: same proportions and grid as the game (scaled up so it fills a preview)
  const football=(col,twist=0)=>{const n=18,HL=.14,prof=[];for(let i=0;i<=n;i++){const y=HL-2*HL*i/n;prof.push([.086*Math.pow(Math.max(0,1-(y/(HL*1.005))**2),.72)*5,y*5])}
    return lathe(prof,28,col,twist)};
  const sphere=(col,r=.6,n=16,m=24)=>{const prof=[];for(let i=0;i<=n;i++){const a=Math.PI*i/n;prof.push([Math.sin(a)*r,Math.cos(a)*r])}return lathe(prof,m,col)};
  const torus=(col,R=.55,r=.16,m=36,n=12)=>{const out=[];const P=(i,j)=>{const u=i/m*2*Math.PI,v=j/n*2*Math.PI;return [(R+r*Math.cos(v))*Math.cos(u),r*Math.sin(v),(R+r*Math.cos(v))*Math.sin(u)]};
    for(let i=0;i<m;i++)for(let j=0;j<n;j++)out.push({p:[P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j)],c:col(i,j,m,n)});return out};
  const box=(sx,sy,sz,col,cx=0,cy=0,cz=0)=>{const x=sx/2,y=sy/2,z=sz/2,V=(a,b,c)=>[cx+a*x,cy+b*y,cz+c*z];
    const F=[[V(-1,-1,1),V(1,-1,1),V(1,1,1),V(-1,1,1),'f'],[V(1,-1,-1),V(-1,-1,-1),V(-1,1,-1),V(1,1,-1),'b'],[V(-1,1,1),V(1,1,1),V(1,1,-1),V(-1,1,-1),'t'],
      [V(-1,-1,-1),V(1,-1,-1),V(1,-1,1),V(-1,-1,1),'u'],[V(1,-1,1),V(1,-1,-1),V(1,1,-1),V(1,1,1),'r'],[V(-1,-1,-1),V(-1,-1,1),V(-1,1,1),V(-1,1,-1),'l']];
    return F.map(f=>({p:f.slice(0,4),c:col(f[4])}))};
  // a face split into a grid of quads, so it carries the wire-grid look (and patterns)
  const panel=(w,h,z,gx,gy,col,flip)=>{const out=[];for(let i=0;i<gx;i++)for(let j=0;j<gy;j++){const x0=-w/2+w*i/gx,x1=-w/2+w*(i+1)/gx,y0=-h/2+h*j/gy,y1=-h/2+h*(j+1)/gy;
    const q=flip?[[x1,y0,z],[x0,y0,z],[x0,y1,z],[x1,y1,z]]:[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];out.push({p:q,c:col(i,j,gx,gy)})}return out};
  // Gambit: a playing card, patterned back and front
  const card=(back,front)=>{const w=.9,h=1.3,t=.04;return [...panel(w,h,t/2,9,13,front),...panel(w,h,-t/2,9,13,back,true),...box(w,h,t,()=>[230,230,226]).filter((f,i)=>i>1)]};
  // Slice: a blade with a handle
  const blade=(steel,edge,grip)=>{const out=[];const L=1.5,W=.22,T=.03;
    for(let i=0;i<10;i++){const y0=-.2+L*i/10,y1=-.2+L*(i+1)/10,w0=W*(1-Math.pow(i/10,3)),w1=W*(1-Math.pow((i+1)/10,3));
      out.push({p:[[-w0/2,y0,T],[w0/2,y0,T],[w1/2,y1,T],[-w1/2,y1,T]],c:i%3?steel:edge},{p:[[w0/2,y0,-T],[-w0/2,y0,-T],[-w1/2,y1,-T],[w1/2,y1,-T]],c:i%3?steel:edge},
        {p:[[w0/2,y0,T],[w0/2,y0,-T],[w1/2,y1,-T],[w1/2,y1,T]],c:edge},{p:[[-w0/2,y0,-T],[-w0/2,y0,T],[-w1/2,y1,T],[-w1/2,y1,-T]],c:edge})}
    out.push(...box(.4,.08,.12,()=>edge,0,-.24,0),...box(.14,.55,.14,k=>grip,0,-.56,0));
    return out.map(f=>({...f,p:f.p.map(([x,y,z])=>[x,y-.3,z])}))};
  // Trace: a pen
  const pen=(body,tip)=>{const prof=[[0,.95],[.05,.75],[.13,.55],[.13,-.6],[.11,-.75],[0,-.8]];return lathe(prof,16,(i)=>i<2?tip:i===4?[220,220,215]:body)};
  // Frames: a bowling ball with three finger holes
  const bowling=(col)=>sphere((i,j,n,m)=>(i>=3&&i<=4&&(j===2||j===4))||(i===6&&j===3)?[15,15,18]:col(i,j,n,m),.62,16,24);
  window.DC3D={draw,football,sphere,torus,box,card,blade,pen,bowling,lathe,panel};
})();
