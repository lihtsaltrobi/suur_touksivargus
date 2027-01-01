// B1801: the parts of an old Estonian farmstead (about 1870 to 1900) as plain geometry, for any place that wants one (Vargamäe
// now, the Open Air Museum later): log, limestone and board houses under thatch, roundpole and stone fences, wells with a sweep,
// ditches, boardwalks, stacks and small things of the yard. Everything goes into one Sheet of coloured corners, so a whole tile of
// farm is one mesh in the shared painted material (sheetMesh in vargamae-art.js). Pure: no three.js; tests/old-farm-kit.test.mjs.
// Metres; y up; a frame turned by a is what rotation.y=a makes of it.
export const random=seed=>{let s=seed>>>0||1;return ()=>{s=Math.imul(s^s>>>15,s|1);s^=s+Math.imul(s^s>>>7,s|61);return ((s^s>>>14)>>>0)/4294967296}}
const seeded=(x,z)=>random(Math.abs(Math.round(x*13.7)*73856093^Math.round(z*9.1)*19349663)||7)
const linear=new Map()
const toLinear=c=>{let q=linear.get(c);if(!q){q=[c>>16&255,c>>8&255,c&255].map(v=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4});linear.set(c,q)}return q}

export class Sheet{
  constructor(){this.at=[];this.colours=[];this.x=this.y=this.z=0;this.c=1;this.s=0;this.r=random(5)}
  // What follows stands at x,y,z of the world, turned by a.
  frame(x=0,y=0,z=0,a=0){this.x=x;this.y=y;this.z=z;this.c=Math.cos(a);this.s=Math.sin(a);this.r=seeded(x,z);return this}
  put(q,c,k){const [u,v,w]=q;this.at.push(this.x+u*this.c+w*this.s,this.y+v,this.z-u*this.s+w*this.c);this.colours.push(c[0]*k,c[1]*k,c[2]*k)}
  // Three or four corners, anticlockwise seen from outside; k darkens or lightens the colour.
  tri(a,b,d,colour,k=1){const c=toLinear(colour);this.put(a,c,k);this.put(b,c,k);this.put(d,c,k)}
  quad(a,b,d,e,colour,k=1){this.tri(a,b,d,colour,k);this.tri(a,d,e,colour,k)}
  // A box of w×h×d round its middle, turned about its own upright axis (a) and tilted along x (tilt); jag: corners shifted at random.
  box(colour,u,v,w,W,H,D,a=0,tilt=0,k=1,jag=0){
    const c=Math.cos(a),s=Math.sin(a),ct=Math.cos(tilt),st=Math.sin(tilt),q=[]
    for(let i=0;i<8;i++){
      let x=(i&1?.5:-.5)*W,y=(i&2?.5:-.5)*H,z=(i&4?.5:-.5)*D
      if(jag){x+=(this.r()-.5)*jag*W;y+=(this.r()-.5)*jag*H;z+=(this.r()-.5)*jag*D}
      const X=x*ct-y*st,Y=x*st+y*ct;q.push([u+X*c+z*s,v+Y,w-X*s+z*c])
    }
    for(const [e,f,g,h] of faces)this.quad(q[e],q[f],q[g],q[h],colour,k)
  }
  // A round pole from a to b as n flat sides, without its ends (cap closes the one at b).
  pole(colour,a,b,r=.04,n=4,k=1,cap=false){
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,[x,y,z]=d.map(v=>v/l)
    const h=Math.abs(y)>.9?[1,0,0]:[0,1,0],p=norm(cross(h,[x,y,z])),q=cross([x,y,z],p),ring=o=>Array.from({length:n},(_,i)=>{const t=2*Math.PI*i/n,c=Math.cos(t)*r,s=Math.sin(t)*r;return [o[0]+p[0]*c+q[0]*s,o[1]+p[1]*c+q[1]*s,o[2]+p[2]*c+q[2]*s]})
    const A=ring(a),B=ring(b)
    for(let i=0;i<n;i++){const j=(i+1)%n;this.quad(A[i],A[j],B[j],B[i],colour,k*(.92+.16*(i%2)))}
    if(cap)for(let i=1;i<n-1;i++)this.tri(B[0],B[i],B[i+1],colour,k*1.2)
  }
  // A pile turned about the upright: rings [y,r], n sides.
  lathe(colour,u,w,rings,n=9,wobble=0){
    const all=rings.map(([y,r])=>Array.from({length:n},(_,i)=>{const t=2*Math.PI*i/n,q=r*(1+(this.r()-.5)*wobble);return [u+Math.cos(t)*q,y,w+Math.sin(t)*q]}))
    for(let j=1;j<all.length;j++)for(let i=0;i<n;i++){const e=(i+1)%n;this.quad(all[j-1][i],all[j][i],all[j][e],all[j-1][e],colour,.86+.26*this.r())}
    const top=all.at(-1);for(let i=1;i<n-1;i++)this.tri(top[0],top[i+1],top[i],colour,1.05)
  }
  get triangles(){return this.at.length/9}
}
const faces=[[0,1,5,4],[2,6,7,3],[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)}

export const colours={log:0x8a7862,oldLog:0x77705f,board:0x8f8674,stone:0xb9b2a0,field:0x8d8a84,thatch:0x8f8268,moss:0x6c743f,straw:0xb09c6c,pole:0x9b8f7b,dark:0x2c241d,door:0x6b5138,frame:0xd9d2c0,glass:0x2d3b44,
  earth:0x5b4331,sod:0x6f8d46,mud:0x4a3728,hay:0xc2a95a,snow:0xf2f5f8,iron:0x4c4a48,birch:0xe6e1d3}

// ---- Walls. A stretch from [u0,w0] to [u1,w1], its outside to the right of the way there, from y0 up to y1. paint: another colour for its logs or boards.
export function wall(s,[u0,w0],[u1,w1],y0,y1,kind='log',paint=0){
  const l=Math.hypot(u1-u0,w1-w0),x=(u1-u0)/l,z=(w1-w0)/l,nx=-z,nz=x // outside
  const P=(d,y,o)=>[u0+x*d+nx*o,y,w0+z*d+nz*o],face=(a,b,ya,yb,oa,ob,c,k)=>s.quad(P(a,ya,oa),P(b,ya,oa),P(b,yb,ob),P(a,yb,ob),c,k)
  if(kind==='log'){
    // Round logs, their ends crossed over the corners.
    const n=Math.max(2,Math.round((y1-y0)/.26)),h=(y1-y0)/n,over=.24
    for(let i=0;i<n;i++){
      const y=y0+i*h,c=paint||(s.r()<.35?colours.oldLog:colours.log),k=.86+.24*s.r()
      face(-over,l+over,y,y+h*.28,-.02,.09,c,k*.72);face(-over,l+over,y+h*.28,y+h*.72,.09,.09,c,k);face(-over,l+over,y+h*.72,y+h,.09,-.02,c,k*1.12)
      for(const [d,t] of [[-over,-1],[l+over,1]]){const e=[P(d,y+.02,-.12),P(d,y+.02,.08),P(d,y+h-.02,.08),P(d,y+h-.02,-.12)];if(t<0)e.reverse();s.quad(...e,paint||0xb39d7c,k)}
    }
  }else if(kind==='stone'){
    // Limestone in flat courses.
    const n=Math.max(2,Math.round((y1-y0)/.3)),h=(y1-y0)/n
    face(0,l,y0,y1,.02,.02,0x8f897a,.8)
    for(let i=0;i<n;i++)for(let d=0;d<l-.05;){const w=Math.min(l-d,.4+s.r()*.6);face(d+.015,d+w-.015,y0+i*h+.015,y0+(i+1)*h-.015,.06,.06,colours.stone,.82+.3*s.r());d+=w}
  }else if(kind==='field'){
    // Split boulders of many greys in light mortar.
    face(0,l,y0,y1,.02,.02,0xa39c8c,.9)
    const n=Math.max(2,Math.round((y1-y0)/.46)),h=(y1-y0)/n
    for(let i=0;i<n;i++)for(let d=0;d<l-.1;){const w=Math.min(l-d,.45+s.r()*.6),t=s.r(),q=()=>.03+.07*s.r(),y=y0+i*h;s.quad(P(d+q(),y+q(),.07),P(d+w-q(),y+q(),.07),P(d+w-q(),y+h-q(),.07),P(d+q(),y+h-q(),.07),t<.3?0x6f7480:t<.5?0x8c7a70:colours.field,.72+.45*s.r());d+=w}
  }else if(kind==='siding'){
    // Painted boards laid flat.
    const n=Math.max(2,Math.round((y1-y0)/.24)),h=(y1-y0)/n;for(let i=0;i<n;i++)face(0,l,y0+i*h,y0+(i+1)*h,.09,.05,paint||colours.board,.93+.12*s.r())
  }else if(kind==='brick'){
    // Pale silicate brick: its joints as thin dark lines, a brick here and there of another tone.
    face(0,l,y0,y1,.05,.05,paint||0xcfc6b0,1)
    for(let y=y0+.28;y<y1-.05;y+=.28)face(0,l,y,y+.03,.055,.055,paint||0xcfc6b0,.74)
    for(let i=0;i<l*(y1-y0)*.35;i++){const d=s.r()*(l-.55),y=y0+.03+.28*Math.floor(s.r()*((y1-y0)/.28-1));face(d,d+.5,y,y+.22,.056,.056,paint||0xcfc6b0,.86+.22*s.r())}
  }else{
    const n=Math.max(1,Math.round(l/.24)),w=l/n
    face(0,l,y0,y1,0,0,colours.dark,1)
    for(let i=0;i<n;i++)face(i*w+.01,(i+1)*w-.01,y0,y1-.05*s.r(),.05,.05,paint||colours.board,.78+.36*s.r())
  }
}
// What sits in a wall: at d metres along the same stretch, its foot at y.
export function opening(s,[u0,w0],[u1,w1],d,y,kind,top=9){
  const l=Math.hypot(u1-u0,w1-w0),x=(u1-u0)/l,z=(w1-w0)/l,nx=-z,nz=x,a=Math.atan2(-z,x),B=(c,dd,yy,o,W,H,D,k=1,tilt=0)=>s.box(c,u0+x*(d+dd)+nx*o,y+yy,w0+z*(d+dd)+nz*o,W,H,D,a,tilt,k)
  if(kind==='window'){
    B(colours.frame,0,.4,.10,.86,.86,.08);B(colours.glass,0,.4,.13,.7,.7,.06)
    B(colours.frame,0,.4,.15,.05,.7,.05);B(colours.frame,0,.4,.15,.7,.05,.05);return
  }
  if(kind==='hatch'){B(colours.dark,0,.2,.10,.5,.34,.06);return}
  const [W,H]=kind==='gate'?[2.9,2.15]:[1.05,1.75],n=Math.round(W/.21)
  B(colours.dark,0,H/2,.09,W+.1,H+.06,.06)
  for(let i=0;i<n;i++)B(colours.door,(i+.5)*W/n-W/2,H/2,.13,W/n-.02,H,.05,.8+.35*s.r())
  for(const yy of [.3,H-.3])for(const e of kind==='gate'?[-1,1]:[0])B(colours.iron,e*W/4,yy,.165,kind==='gate'?W/2-.2:W-.2,.06,.02)
  const beam=H+.35<top,post=H+(beam?.1:-.2)
  for(const e of [-1,1])B(colours.oldLog,e*(W/2+.09),post/2,.11,.17,post,.14);if(beam)B(colours.oldLog,0,H+.12,.12,W+.5,.2,.18) // B1964: under low eaves the beam stood out of the roof
  B(colours.stone,0,-.12,.55,W*.8,.2,.8)
}
// ---- Roofs over L×D, the walls' top at y. hip: how far the ridge ends stand in from the gables, or [the -u one, the +u one]; 0: a gable there, which the
// house closes. Thatch in rows, thick at the eaves; tone: its colour (old reed is grey).
// How far the thatch reaches over the wall, and how high over the threshold its lower edge hangs there.
export const OVER=.65,eave=({d,h,rise},over=OVER)=>h-over*rise/(d/2)*.8
// B1964: under snow the slopes are one even white with a thick edge, not patches of many greys.
export function thatch(s,L,D,y,high,{over=OVER,hip=D*.42,snow=false,tone:reed=colours.thatch,moss=1}={}){
  const rows=Math.max(5,Math.round(Math.hypot(D/2,high)/.85)),half=[L/2+over,D/2+over],ends=(Array.isArray(hip)?hip:[hip,hip]).map(h=>h?Math.max(.3,L/2-h):L/2+over),foot=y-over*high/(D/2)*.8
  const ring=(t,up)=>{const v=half[0]+(ends[0]-half[0])*t,u=half[0]+(ends[1]-half[0])*t,w=half[1]+(.14-half[1])*t,h=foot+(y+high-foot)*(t-.035*Math.sin(Math.PI*t))+up;return [[-v,h,w],[u,h,w],[u,h,-w],[-v,h,-w]]}
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),tone=(k,i)=>snow?colours.snow:s.r()<((i===2?.20:.05)+(k<2?.05:0))*moss?colours.moss:reed
  for(let k=0;k<rows;k++){
    const low=ring(k/rows,snow&&k?0:.09),top=ring((k+1)/rows,0),under=ring(k/rows,k?-.02:-.24)
    for(let i=0;i<4;i++){
      if(i%2&&!(Array.isArray(hip)?hip[i===3?0:1]:hip))continue // a gable
      const j=(i+1)%4,l=Math.hypot(low[j][0]-low[i][0],low[j][2]-low[i][2]),n=snow?1:Math.max(1,Math.round(l/1.5))
      for(let q=0;q<n;q++){
        const a=mix(low[i],low[j],q/n),b=mix(low[i],low[j],(q+1)/n),c=mix(top[i],top[j],(q+1)/n),d=mix(top[i],top[j],q/n),K=snow?.97+.05*s.r():.84+.3*s.r()
        s.quad(a,b,c,d,tone(k,i),K)
        if(snow&&k)continue
        const e=mix(under[i],under[j],q/n),f=mix(under[i],under[j],(q+1)/n)
        if(snow){const g=mix(e,a,.45),h=mix(f,b,.45);s.quad(e,f,h,g,reed,.6);s.quad(g,h,b,a,colours.snow,.84)}
        else s.quad(e,f,b,a,reed,(k?.5:.66)*K)
      }
    }
  }
  // The dark under the eaves.
  const e=ring(0,-.24);s.quad(e[3],e[2],e[1],e[0],colours.dark,1.2)
  // The ridge: a roll of straw held down by crossed poles.
  const r=y+high;s.pole(snow?colours.snow:colours.straw,[-ends[0]-.15,r,0],[ends[1]+.15,r,0],.22,6)
  for(let u=-ends[0]+.3;u<ends[1];u+=1.05){const j=(s.r()-.5)*.2;for(const e of [-1,1])s.pole(colours.pole,[u+j,r+.38,-e*.18],[u+j,r-.52*high/(D/2)*.9-.02,e*.72],.035,3)}
}
// A gable roof of boards.
export function boards(s,L,D,y,high,{over=.35,snow=false}={}){
  const w=D/2+over,foot=y-over*high/(D/2),l=L/2+over
  // B1964: snow lies whole on the boards, a hand thick at the edges.
  if(snow)for(const e of [-1,1]){
    const P=(u,t,up)=>[u*e,foot+(y+high-foot)*t+up,e*w*(1-t)]
    s.quad(P(-l,0,.1),P(l,0,.1),P(l,1,.1),P(-l,1,.1),colours.snow,1)
    s.quad(P(-l,0,-.07),P(l,0,-.07),P(l,0,.1),P(-l,0,.1),colours.snow,.84)
    s.quad(P(l,0,-.07),P(-l,0,-.07),P(-l,1,-.07),P(l,1,-.07),colours.dark,1.1)
    s.quad(P(l,0,-.07),P(l,1,-.07),P(l,1,.1),P(l,0,.1),colours.snow,.88);s.quad(P(-l,1,-.07),P(-l,0,-.07),P(-l,0,.1),P(-l,1,.1),colours.snow,.88)
  }
  else for(const e of [-1,1])for(let u=-L/2-over;u<L/2+over-.05;u+=.32){
    const a=u+.015,b=u+.305,K=.74+.36*s.r(),q=[[a,foot,e*w],[b,foot,e*w],[b,y+high,0],[a,y+high,0]]
    if(e<0)q.reverse();s.quad(...q,snow?colours.snow:colours.board,K)
    const d=q.map(([x,yy,z])=>[x,yy-.07,z]).reverse();s.quad(...d,colours.dark,1.1)
  }
  if(!snow)s.box(colours.oldLog,0,y+high+.03,0,L+2*over,.1,.24)
  for(const e of [-1,1]){const t=[[e*L/2,y,D/2*e],[e*L/2,y,-D/2*e],[e*L/2,y+high,0]];s.tri(...t,colours.board,.85)}
}
// A house: {l,d,h,rise,roof:'thatch'|'board',walls:{s,e,n,w} of 'log'|'stone'|'board' or [[share,kind],...],open:[[side,along,kind]]}. base: how far
// the stone foot goes down. Sides: s +w, e +u, n -w, w -u. Its frame is its middle at the height of the threshold.
export const corners=(l,d)=>({s:[[-l/2,d/2],[l/2,d/2]],e:[[l/2,d/2],[l/2,-d/2]],n:[[l/2,-d/2],[-l/2,-d/2]],w:[[-l/2,-d/2],[-l/2,d/2]]})
export function house(s,o,base=.6,snow=false){
  const {l,d,h,rise}=o,ends=corners(l,d)
  s.box(colours.field,0,-base/2+.02,0,l+.24,base,d+.24,0,0,.9)
  for(const k of 'senw'){
    const [a,b]=ends[k],w=o.walls?.[k]||o.walls?.all||'log',parts=Array.isArray(w)?w:[[1,w]];let t=0
    for(const [share,kind] of parts){const q=v=>[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v];wall(s,q(t),q(t+share),0,h,kind);t+=share}
  }
  for(const [side,along,kind] of o.open||[])opening(s,...ends[side],along,kind==='window'?.75:kind==='hatch'?1.1:0,kind,h)
  if(o.roof==='board')boards(s,l,d,h,rise,{snow});else thatch(s,l,d,h,rise,{hip:o.hip,snow})
  // A gallery along the front of a storehouse.
  if(o.porch){const w=d/2+1.05;s.box(colours.board,0,.02,d/2+.6,l-.3,.12,1.2);for(let u=-l/2+.4;u<=l/2-.3;u+=(l-.8)/Math.max(2,Math.round(l/2.6)))s.box(colours.oldLog,u,h/2,w,.16,h,.16);s.box(colours.oldLog,0,h-.08,w,l-.2,.18,.18)}
}
// ---- Fences. line: [[x,z],...] in the world, ground(x,z): its height. The roundpole fence: pairs of stakes with long poles laid slanting between them.
export function* along(line,step){
  let left=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b)
    for(let q=left;q<l;q+=step)yield {x:a+(c-a)*q/l,z:b+(d-b)*q/l,dx:(c-a)/l,dz:(d-b)/l}
    left=(left-l)%step;if(left<0)left+=step
  }
}
export function poleFence(s,line,ground,high=1.15){
  s.frame();const spots=[...along(line,1.55)]
  for(const p of spots){
    const y=ground(p.x,p.z),r=s.r
    for(const e of [-1,1])s.pole(colours.pole,[p.x-p.dz*e*.09,y-.2,p.z+p.dx*e*.09],[p.x-p.dz*e*.06+p.dx*.05*(r()-.5),y+high+.12+.18*r(),p.z+p.dx*e*.06],.032,3,.85+.2*r(),true)
    for(let k=0;k<6;k++){
      // Each lies from low behind to high ahead.
      const b=-1.35+k*.26+.1*r(),y0=.02+.1*r()+Math.max(0,k-3)*.05,u=p.x+p.dx*b,w=p.z+p.dz*b,U=u+p.dx*2.7,W=w+p.dz*2.7
      s.pole(colours.pole,[u,ground(u,w)+y0,w],[U,ground(U,W)+Math.min(high+.1,.62+.09*k+.1*r()),W],.034,3,.7+.42*r())
    }
  }
}
export function stoneFence(s,line,ground,high=.85){
  s.frame()
  for(const p of along(line,.52))for(let k=0;k<3;k++)for(const e of k<2?[-1,1]:[0]){
    const r=s.r,x=p.x+(r()-.5)*.14-p.dz*e*.2,z=p.z+(r()-.5)*.14+p.dx*e*.2,q=high/3
    s.box(colours.field,x,ground(x,z)+q*(k+.42),z,.5+.2*r(),q*1.25,.42+.14*r(),r()*3,0,.7+.5*r(),.35)
  }
}
export function stonePile(s,x,z,ground,n=26,wide=1.9){
  s.frame();const r=seeded(x,z)
  for(let i=0;i<n;i++){const t=r()*6.28,d=wide*Math.sqrt(r()),h=(1-d/wide)*.8;s.box(colours.field,x+Math.cos(t)*d,ground(x,z)+h*r()+.12,z+Math.sin(t)*d,.35+.4*r(),.3+.25*r(),.35+.3*r(),r()*3,r()*.5,.7+.5*r(),.4)}
}
// ---- The yard. Each in the frame that was set, feet at 0.
export function well(s,swing=.32){
  for(let k=0;k<4;k++)for(const [u,w,a] of [[0,.55,0],[0,-.55,0],[.55,0,Math.PI/2],[-.55,0,Math.PI/2]])s.box(colours.log,u,.11+k*.21,w,1.36,.2,.14,a,0,.8+.3*s.r())
  s.box(0x16212a,0,.5,0,.96,.02,.96)
  // The forked post, the sweep with a stone at its thick end, the rod and the pail.
  s.pole(colours.oldLog,[-2.6,0,0],[-2.6,3.3,0],.13,6);for(const e of [-1,1])s.pole(colours.oldLog,[-2.6,3,0],[-2.6,3.75,e*.22],.07,4)
  const c=Math.cos(swing),q=Math.sin(swing),P=d=>[-2.6+d*c,3.4+d*q,0];s.pole(colours.pole,P(-2.6),P(2.75),.085,5)
  s.box(colours.field,...P(-2.4),.55,.5,.5,.3,0,.8,.3)
  const tip=P(2.72);s.pole(colours.pole,tip,[.05,1.15,0],.025,3);pail(s,.05,.86,0)
}
export function pail(s,u,v,w,water=true){s.lathe(colours.log,u,w,[[v,.13],[v+.28,.17]],7);if(water)s.box(0x51707e,u,v+.285,w,.2,.01,.2)}
export function wood(s,l=3,h=1.3){for(let y=.12;y<h;y+=.21)for(let u=-l/2;u<l/2;u+=.23){const c=s.r()<.3?colours.birch:0xb08e62;s.box(c,u+.05*s.r(),y,0,.2,.19,.95+.12*s.r(),0,s.r()*.5,.75+.35*s.r())}}
export function cart(s){
  for(const e of [-1,1])for(const u of [-1,.9]){
    for(let i=0;i<10;i++){const a=i*Math.PI/5,b=a+Math.PI/5,R=.46;s.pole(colours.oldLog,[u+Math.cos(a)*R,.5+Math.sin(a)*R,e*.66],[u+Math.cos(b)*R,.5+Math.sin(b)*R,e*.66],.045,4);if(i%2)s.pole(colours.pole,[u,.5,e*.66],[u+Math.cos(a)*R,.5+Math.sin(a)*R,e*.66],.028,3)}
  }
  for(let i=0;i<5;i++)s.box(colours.board,0,.72,-.44+i*.22,2.7,.05,.2,0,0,.8+.3*s.r())
  for(const e of [-1,1]){s.box(colours.board,0,.98,e*.58,2.7,.3,.05,0,0,.9);s.pole(colours.pole,[1.3,.66,e*.42],[3.7,.45,e*.42],.045,4)}
}
export function stack(s,high=3){s.lathe(colours.hay,0,0,[[0,1.2],[high*.3,1.5],[high*.62,1.15],[high*.88,.45],[high,.08]],9,.16);s.pole(colours.pole,[0,high-.2,0],[.05,high+.7,0],.04,4);for(let i=0;i<4;i++){const a=i*1.57+.4;s.pole(colours.pole,[0,high+.1,0],[Math.cos(a)*1.15,high*.5,Math.sin(a)*1.15],.03,3)}}
export function trough(s){s.box(colours.log,0,.3,0,2,.34,.5);s.box(0x51707e,0,.475,0,1.8,.01,.34);for(const e of [-1,1])s.box(colours.oldLog,e*.75,.08,0,.16,.18,.6)}
export function plough(s){s.pole(colours.oldLog,[-1.1,.62,0],[1.2,.5,0],.06,4);for(const e of [-1,1])s.pole(colours.pole,[-1,.25,0],[-1.9,.95,e*.28],.035,4);s.box(colours.iron,-.2,.22,.06,.7,.36,.05,.3,.5);s.pole(colours.oldLog,[-.9,.12,0],[.2,.1,0],.06,4)}
export function bench(s,l=1.8){s.box(colours.board,0,.45,0,l,.08,.34);for(const e of [-1,1])s.box(colours.oldLog,e*(l/2-.25),.21,0,.12,.42,.3)}
// ---- The ground's own. A ditch: a dark cut between two low banks of thrown up earth and sod; its water is laid in by whoever knows how much there is.
export function ditch(s,line,ground,snow=false,wide=.75){
  s.frame();const P=[...along(line,2)],tail=line.at(-1),q=P.at(-1);P.push({...q,x:tail[0],z:tail[1]})
  const cut=[[-wide-1.25,-.03],[-wide-.55,.42],[-wide,.36],[-wide*.72,.05],[wide*.72,.05],[wide,.36],[wide+.55,.42],[wide+1.25,-.03]],c=[colours.sod,colours.earth,colours.earth,colours.mud,colours.earth,colours.earth,colours.sod]
  const at=P.map((p,i)=>cut.map(([o,h],k)=>{const x=p.x-p.dz*o,z=p.z+p.dx*o,w=k&&k<7&&k!==3&&k!==4?.16*(s.r()-.5):0;return [x,ground(x,z)+h+w,z]}))
  for(let i=1;i<at.length;i++)for(let k=0;k<7;k++)s.quad(at[i-1][k],at[i-1][k+1],at[i][k+1],at[i][k],snow&&k!==3?colours.snow:c[k],.8+.36*s.r())
}
// A long low bank of earth under grass; its top w wide, h over the ground.
export function bank(s,line,top,ground,snow=false,wide=.6){
  s.frame();const P=[...along(line,2.5)],tail=line.at(-1);P.push({...P.at(-1),x:tail[0],z:tail[1]})
  const at=P.map(p=>[-wide-1.1,-wide/2,wide/2,wide+1.1].map((o,k)=>{const x=p.x-p.dz*o,z=p.z+p.dx*o;return [x,k===0||k===3?ground(x,z)-.04:Math.max(top(x,z),ground(x,z))+.06*s.r(),z]}))
  for(let i=1;i<at.length;i++)for(let k=0;k<3;k++)s.quad(at[i-1][k],at[i-1][k+1],at[i][k+1],at[i][k],snow?colours.snow:k===1?0x83974f:colours.sod,.82+.3*s.r())
}
// B2321: wide: metres across; lay: its planks across the way or along it; top(x,z): the height of its upper side, else up over the ground; snow: under
// snow, but for a trodden strip.
export function boardwalk(s,line,ground,up=.22,{wide=1.15,lay='across',top=null,snow=false,tone=colours.board}={}){
  s.frame();const high=top||((x,z)=>ground(x,z)+up+.025)
  if(lay==='along'){
    const P=[...along(line,2.4)],tail=line.at(-1),n=Math.max(2,Math.round(wide/.3)),w=wide/n;P.push({...P.at(-1),x:tail[0],z:tail[1]})
    for(let i=1;i<P.length;i++){
      const p=P[i-1],q=P[i],l=Math.hypot(q.x-p.x,q.z-p.z);if(l<.02)continue
      const dx=(q.x-p.x)/l,dz=(q.z-p.z)/l,a=Math.atan2(-dz,dx),y0=high(p.x,p.z),y1=high(q.x,q.z),x=(p.x+q.x)/2,z=(p.z+q.z)/2,tilt=Math.atan2(y1-y0,l)
      for(let k=0;k<n;k++){const o=(k+.5)*w-wide/2;s.box(tone,x-dz*o,(y0+y1)/2-.025,z+dx*o,l-.02,.05,w-.035,a,tilt,.74+.4*s.r());if(snow&&(k===0||k===n-1))s.box(colours.snow,x-dz*o,(y0+y1)/2+.02,z+dx*o,l,.06,w-.03,a,tilt,.97)}
      s.box(colours.oldLog,p.x,y0-.1,p.z,.12,.1,wide+.1,a,0,.8)
    }
  }else for(const p of along(line,.42)){
    const y=high(p.x,p.z),a=Math.atan2(-p.dz,p.dx);s.box(tone,p.x,y-.025,p.z,.36,.05,wide,a,0,.74+.4*s.r())
    if(snow)for(const e of [-1,1]){const o=e*wide*.37;s.box(colours.snow,p.x-p.dz*o,y+.02,p.z+p.dx*o,.44,.06,wide*.26,a,0,.97)}
  }
  for(const p of along(line,3))for(const e of [-1,1]){const o=e*(wide/2-.125),x=p.x-p.dz*o,z=p.z+p.dx*o;s.pole(colours.oldLog,[x,ground(x,z)-.4,z],[x,high(p.x,p.z)-.03,z],.06,4)}
}
// A trodden path: a little over the grass, its edges worn.
export function path(s,line,ground,wide=.7,snow=false,tone=0x7d7055){
  s.frame();const P=[...along(line,1.6)],tail=line.at(-1);P.push({...P.at(-1),x:tail[0],z:tail[1]})
  const at=P.map((p,i)=>[-1,1].map(e=>{const o=e*wide*(i&&i<P.length-1?.75+.5*s.r():.45),x=p.x-p.dz*o,z=p.z+p.dx*o;return [x,ground(x,z)+.03,z]}))
  for(let i=1;i<at.length;i++)s.quad(at[i-1][0],at[i-1][1],at[i][1],at[i][0],snow?0xdfe5ea:tone,.88+.2*s.r())
}
// Rows on a field [x0,z0,x1,z1], along x: potatoes (ridges with tufts) or rye (dense stalks).
export function field(s,[x0,z0,x1,z1],ground,kind,snow=false){
  s.frame();const step=kind==='rye'?.8:.95,L=3
  for(let z=z0+step/2;z<z1;z+=step)for(let x=x0;x<x1-.1;x+=kind==='rye'?1:L){
    const X=Math.min(x1,x+(kind==='rye'?1:L)),y=ground(x,z),Y=ground(X,z),k=.8+.32*s.r()
    const h=kind==='rye'&&!snow?.85+.4*s.r():.2,w=kind==='rye'&&!snow?.34:.42,c=snow?colours.snow:kind==='rye'?0xa39a55:colours.earth
    s.quad([x,y-.05,z+w],[X,Y-.05,z+w],[X,Y+h,z+.05],[x,y+h,z+.05],c,k);s.quad([X,Y-.05,z-w],[x,y-.05,z-w],[x,y+h,z-.05],[X,Y+h,z-.05],c,k*.92)
    if(kind==='rye'&&!snow)s.quad([x,y+h,z+.05],[X,Y+h-.1,z+.05],[X,Y+h-.1,z-.05],[x,y+h,z-.05],0xd6c873,k)
    else if(!snow)for(let q=.4;q<X-x;q+=.75){const u=x+q+.2*s.r();s.box(0x5d8a3a,u,ground(u,z)+.34,z,.42,.32,.4,s.r()*3,0,.75+.5*s.r(),.5)}
  }
}
