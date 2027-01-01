// B2067: draws the sunken square at Vabaduse väljak, the underpass and its two ways up (vabaduse-rules.js has the shapes and
// what of them is measured), and cuts the holes for them into the ground of the tile. Two meshes: what lies under the sky,
// of granite and concrete, and the passage, which its own lamps light alike by day and night, so it needs no light of the
// scene. Made once with the tile, in steps; nothing here runs in a frame. B2078: the column's side of the square is
// vabaduse-column-art.js, which builds with the same tools.
import {T,group,sign} from './art.js'
import {snowy} from './winter.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {terrain,fineGround} from './streets.js'
import {grounds} from './clearings.js'
import {late,finish} from './build-steps.js'
import * as R from './vabaduse-rules.js'

grounds.push(R.taken)

const X0=560,Z0=575 // the meshes' own middle, so that their numbers stay small
const rgb=hex=>new T.Color(hex).toArray(),noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
const granite=rgb(0x92949a),riser=rgb(0x4f5155),under=rgb(0x74777b),edge=rgb(0xa3a5a8),slab=rgb(0x8d9195),seam=rgb(0x55575a),warm=rgb(0xb8ab92),front=rgb(0x746653),joint=rgb(0x857a68),
  floor=rgb(0x8b8d8d),concrete=rgb(0xb0b1ad),coping=rgb(0xc3c3be),grate=rgb(0x2f2f30),steel=rgb(0xa9adb0),glass=rgb(0x2a3136),frame=rgb(0x3b3f43)
const wall=rgb(0xd9d5c8),dado=rgb(0x6f8791),paved=rgb(0x8f8d88),ceil=rgb(0xc9c8c2),lamp=[1,.98,.9],stone=rgb(0x7d7c79),dark=rgb(0x4f4e4c)

// ---- What the two are painted with ----
let outdoors=null,indoors=null
// B1982: thousands of specks held a console 38 and 59 ms, a stone each: draw may be a function* that rests between them. The same strokes in
// the same order, so the same picture.
export const canvas=(size,draw)=>finish(painting(size,draw))
export function* painting(size,draw){
  if(typeof document==='undefined')return null // (a node test)
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');let n=2067
  const job=draw(g,()=>(n=n*16807%2147483647)/2147483647);if(job?.next)yield* job
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;return map
}
export function* speckle(g,rnd,size,count,soft=.04){for(let i=0;i<count;i++){if(i%32===0&&late())yield;const v=rnd()<.55?0:255;g.fillStyle=`rgba(${v},${v},${v},${soft+rnd()*.07})`;g.fillRect(rnd()*size,rnd()*size,1+rnd()*2,1+rnd()*2)}}
export const stoneOf=(map,snow='roof')=>varied(wetted(snowy(new T.MeshStandardMaterial({vertexColors:true,roughness:.93,map}),snow),'building'),'building')
export const outside=()=>outdoors||finish(outsideSteps())
export function* outsideSteps(){return outdoors||(yield* stoneSteps(512,plaster,m=>outdoors??=m))}
export function* stoneSteps(size,draw,keep){const map=yield* painting(size,draw);if(late())yield;return keep(stoneOf(map))}
function* plaster(g,rnd){ // 4 m
  g.fillStyle='#ececec';g.fillRect(0,0,512,512);yield* speckle(g,rnd,512,9000)
  for(let i=0;i<26;i++){if(late())yield;const x=rnd()*512,y=rnd()*512,r=18+rnd()*60;for(const a of [-512,0,512])for(const b of [-512,0,512]){const s=g.createRadialGradient(x+a,y+b,0,x+a,y+b,r);s.addColorStop(0,'rgba(70,66,58,.07)');s.addColorStop(1,'rgba(70,66,58,0)');g.fillStyle=s;g.fillRect(0,0,512,512)}}
}
function* insideSteps(){
  if(indoors)return indoors
  const map=yield* painting(512,tiled);return indoors??=new T.MeshBasicMaterial({vertexColors:true,map})
}
function* tiled(g,rnd){ // 2 m of tiles 25 cm wide
  g.fillStyle='#cfcdc6';g.fillRect(0,0,512,512)
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=228+Math.floor(rnd()*22);g.fillStyle=`rgb(${v},${v},${v-3})`;g.fillRect(i*64+1.5,j*64+1.5,61,61)}
  yield* speckle(g,rnd,512,1500,.01)
}

// ---- The mesh ----
// at: the mesh's own middle. A tint's fourth number (B2142; or 1-glow[i] of a corner) and a face's own places on the texture, `plain` as a list, are for
// who asks for them: mesh(material,name,4).
export function builder(metres,at=[X0,Z0]){
  const pos=[],nor=[],uv=[],col=[]
  // A flat convex shape of [x,height,z] corners, seen from the side `to` ([x,y,z]) points to.
  const face=(q,to,tint,k=1,shade,plain,glow)=>{
    const [a,b,c]=q,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-9)return
    const turn=nx*to[0]+ny*to[1]+nz*to[2]<0;if(turn)nx=-nx,ny=-ny,nz=-nz
    nx/=l;ny/=l;nz/=l
    const flat=Math.abs(ny)>.7,h=Math.hypot(nx,nz)||1
    const put=(p,i)=>{pos.push(p[0]-at[0],p[1],p[2]-at[1]);nor.push(nx,ny,nz)
      if(Array.isArray(plain))uv.push(plain[i][0]/metres,plain[i][1]/metres);else if(plain)uv.push(.06,.06);else uv.push(flat?p[0]/metres:(p[0]*nz-p[2]*nx)/h/metres,flat?p[2]/metres:p[1]/metres);const f=k*(shade?shade[i]:1);col.push(tint[0]*f,tint[1]*f,tint[2]*f,glow?1-glow[i]:tint[3]??1)}
    for(let i=2;i<q.length;i++){put(q[0],0);if(turn){put(q[i],i);put(q[i-1],i-1)}else{put(q[i-1],i-1);put(q[i],i)}}
  }
  const level=(ring,h,tint,k)=>{if(ring.length>2)face(ring.map(p=>[p[0],typeof h==='function'?h(p[0],p[1]):h,p[1]]),[0,1,0],tint,k)}
  // An upright face from a to b, foot and top at both ends, seen from outside the point `from`.
  const upright=(a,b,lo,hi,from,tint,k=1,shade)=>{
    let nx=b[1]-a[1],nz=a[0]-b[0];if((a[0]-from[0])*nx+(a[1]-from[1])*nz<0)nx=-nx,nz=-nz
    face([[a[0],lo[0],a[1]],[b[0],lo[1],b[1]],[b[0],hi[1],b[1]],[a[0],hi[0],a[1]]],[nx,0,nz],tint,k,shade)
  }
  return {face,level,upright,count:()=>pos.length/9,mesh(material,name,size){return finish(this.meshing(material,name,size))},*meshing(material,name,size=3){
    const g=new T.BufferGeometry(),put=(n,list,size)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(list),size))
    for(const [n,list,k] of [['position',pos,3],['normal',nor,3],['uv',uv,2]]){put(n,list,k);if(late())yield}
    if(size===4)put('color',col,4);else{const three=new Float32Array(col.length/4*3);for(let i=0,k=0;i<col.length;i++)if(i%4<3)three[k++]=col[i];g.setAttribute('color',new T.BufferAttribute(three,3))}
    if(late())yield
    const m=new T.Mesh(g,material);m.name=name;m.userData.tileGeometry=true;return m
  }}
}
export const middle=ring=>{let x=0,z=0;for(const p of ring){x+=p[0];z+=p[1]}return [x/ring.length,z/ring.length]}
// Cuts a ring into courses `wide` metres apart along (dx,dz), a joint `gap` wide between them: put(piece,n), joint(piece).
export function courses(ring,dx,dz,wide,gap,put,between){
  if(ring.length<3)return
  let lo=Infinity,hi=-Infinity;for(const p of ring){const d=p[0]*dx+p[1]*dz;lo=Math.min(lo,d);hi=Math.max(hi,d)}
  for(let n=Math.floor(lo/wide);n*wide<hi;n++){
    const a=n*wide,b=a+wide,cut=(p,q)=>R.clip(R.clip(ring,(x,z)=>x*dx+z*dz-p),(x,z)=>q-x*dx-z*dz)
    const piece=cut(a+gap/2,b-gap/2);if(piece.length)put(piece,n)
    if(gap){const line=cut(b-gap/2,b+gap/2);if(line.length)between(line)}
  }
}
// A slab: its top, and its sides going down by `drop`.
export function plate(B,ring,h,tint,k,drop,side){
  B.level(ring,h,tint,k)
  const m=middle(ring),at=p=>typeof h==='function'?h(p[0],p[1]):h
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])>.01)B.upright(a,b,[at(a)-drop,at(b)-drop],[at(a),at(b)],m,side)}
}

function* square(B,L,street){
  const pit=R.pit,west=R.clip(pit,(x,z)=>R.RAMP[0]-R.across(x,z)),sl=Math.hypot(.09407,.18809),sx=.09407/sl,sz=.18809/sl
  // The broad steps: granite, each with a light edge; the riser is in its own shade, so the steps read from afar too.
  for(let k=1;k<=R.STEPS;k++){
    const from=13.58+(k-.5)*R.RISE,to=from+R.RISE,h=13.58+k*R.RISE
    const ring=R.clip(k<R.STEPS?R.clip(west,(x,z)=>to-R.slope(x,z)):west,(x,z)=>R.slope(x,z)-from);if(!ring.length)continue
    const lip=from+.05*sl
    courses(R.clip(ring,(x,z)=>R.slope(x,z)-lip),sz,-sx,2.4,0,(p,n)=>B.level(p,h,granite,.93+.14*noise(n,k)))
    B.level(R.clip(ring,(x,z)=>lip-R.slope(x,z)),h,edge)
    const m=middle(ring)
    for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])>.01){
      const side=Math.abs(R.across(...a)-R.RAMP[0])+Math.abs(R.across(...b)-R.RAMP[0])<.02 // its end beside the ramp is no riser
      B.upright(a,b,[h-.2,h-.2],[h,h],m,side?granite:riser,side?.86:1)
    }}
    if(late())yield
  }
  // The ramp across: grey slabs.
  const way=R.clip(R.clip(pit,(x,z)=>R.across(x,z)-R.RAMP[0]),(x,z)=>R.RAMP[1]-R.across(x,z)),rampAt=(x,z)=>Math.min(17.27,R.ramp(x,z)),rl=Math.hypot(25.5,32)
  const run=R.clip(way,(x,z)=>R.ramp(x,z)-R.bottom(x,z))
  courses(run,25.5/rl,-32/rl,1.25,.025,(p,n)=>plate(B,p,rampAt,slab,.94+.12*noise(n,3),.3,under),p=>B.level(p,rampAt,seam));yield
  // The deep steps of light concrete, cast in lengths; their fronts are stained dark.
  const east=R.clip(R.clip(pit,(x,z)=>R.across(x,z)-R.RAMP[1]),x=>R.EAST-x),along=[1/Math.hypot(1,.184),-.184/Math.hypot(1,.184)]
  for(let k=0;k<R.TOPS.length;k++){
    let ring=R.clip(east,(x,z)=>R.front(k)-R.ledge(x,z));if(k<R.TOPS.length-1)ring=R.clip(ring,(x,z)=>R.ledge(x,z)-R.front(k+1))
    const h=R.TOPS[k],drop=.42
    courses(ring,...along,4.1,.02,(p,n)=>{
      plate(B,p,h,warm,.92+.16*noise(n,k+7),drop,front)
    },p=>B.level(p,h,joint))
    if(late())yield
  }
  const plain=R.clip(pit,x=>x-R.EAST),stripAt=(x,z)=>Math.min(17.22,R.strip(x,z))
  for(const part of [R.clip(plain,(x,z)=>17.22-R.strip(x,z)),R.clip(plain,(x,z)=>R.strip(x,z)-17.22)])courses(R.clip(part,(x,z)=>R.strip(x,z)-R.bottom(x,z)),0,1,4,.02,(p,n)=>plate(B,p,stripAt,warm,.95+.1*noise(n,1),.4,front),p=>B.level(p,stripAt,joint))
  yield
  // The floor: large slabs, and the grate along the foot of the deep steps.
  const low=R.clip(pit,(x,z)=>z-560),G0=R.FRONT+.25,G1=G0+.16
  B.level(R.clip(R.clip(low,(x,z)=>R.ledge(x,z)-G0),(x,z)=>G1-R.ledge(x,z)),R.bottom,grate)
  for(const part of [R.clip(low,(x,z)=>R.ledge(x,z)-G1),R.clip(low,(x,z)=>G0-R.ledge(x,z))])
    courses(part,1,0,3,.02,(p,n)=>courses(p,0,1,3,.02,(q,m)=>B.level(q,R.bottom,floor,.93+.13*noise(n,m)),q=>B.level(q,R.bottom,seam,1.2)),p=>B.level(p,R.bottom,seam,1.2))
  yield
  // Where the street ends over the first steps.
  for(const [a,b] of [[pit[0],pit[1]],[pit[1],pit[2]]]){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2),P=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]
    for(let k=0;k<n;k++){const p=P(k),q=P(k+1),h=[street(...p)+.03,street(...q)+.03];B.upright(p,q,h.map(v=>v-.4),h,[560,500],riser,1.25)}
  }
  // The walls round it.
  const c=middle(pit)
  for(const [a,b,name] of [[pit[2],pit[3],'east'],[pit[3],pit[4],'south'],[pit[4],pit[0],'west']]){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,P=s=>[a[0]+dx*s,a[1]+dz*s]
    const cuts=[0];for(let s=3;s<len-1;s+=3)cuts.push(s);cuts.push(len)
    const door=name==='south'?R.doorway:null
    if(door){for(const d of door)cuts.push(d);cuts.sort((p,q)=>p-q)}
    for(let i=1;i<cuts.length;i++){
      const s0=cuts[i-1],s1=cuts[i];if(s1-s0<.02)continue
      const p=P(s0),q=P(s1),over=door&&(s0+s1)/2>door[0]&&(s0+s1)/2<door[1],k=.95+.09*noise(i,len)
      parapet(B,p,q,c,over?[R.LOW+HEAD,R.LOW+HEAD]:[13.2,13.2],street,k)
      if(over){const lip=.4,n=out(p,q,c);B.face([[p[0],R.LOW+HEAD,p[1]],[q[0],R.LOW+HEAD,q[1]],[q[0]+n[0]*lip,R.LOW+HEAD,q[1]+n[1]*lip],[p[0]+n[0]*lip,R.LOW+HEAD,p[1]+n[1]*lip]],[0,-1,0],concrete,.6)}
    }
    if(name==='south')for(let s=4;s<33;s+=3){ // the glass front beside the mouth (from the photographs of the place, not measured)
      const p=P(s),q=P(s+2.8),n=out(p,q,c),I=(v,o)=>[v[0]-n[0]*o,v[1]-n[1]*o],y=R.bottom(...p)
      L.upright(I(p,.03),I(q,.03),[y+.12,y+.12],[y+2.5,y+2.5],[p[0]+n[0],p[1]+n[1]],glass,1,[.8,.8,1.5,1.5])
      for(const e of [p,q]){const f=[e[0]-dx*.05,e[1]-dz*.05],g=[e[0]+dx*.05,e[1]+dz*.05];B.upright(I(f,.06),I(g,.06),[y,y],[y+2.6,y+2.6],[p[0]+n[0],p[1]+n[1]],frame)}
      B.upright(I(p,.06),I(q,.06),[y+2.5,y+2.5],[y+2.62,y+2.62],[p[0]+n[0],p[1]+n[1]],frame)
    }
    if(late())yield
  }
  // The handrail by the west wall.
  const rail=z=>[541.62-(z-551.7)*.0088,Math.max(R.slope(541.6,z),13.58)+.98,z]
  for(let z=552.4;z<572;z+=2)bar(B,rail(z),rail(z+2),.05,steel)
  for(let z=552.4;z<573;z+=2){const [x,y]=rail(z);bar(B,[x,y,z],[x,y-1,z],.04,steel)}
}
const HEAD=2.5
export const out=(a,b,from)=>{let nx=b[1]-a[1],nz=a[0]-b[0];const l=Math.hypot(nx,nz);nx/=l;nz/=l;return (a[0]-from[0])*nx+(a[1]-from[1])*nz<0?[-nx,-nz]:[nx,nz]}
// A square bar between two points.
export function bar(B,a,b,w,tint){
  const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),up=l<.01,n=up?[1,0]:[-dz/l,dx/l],r=w/2
  const sides=up?[[1,0],[0,1],[-1,0],[0,-1]]:null
  if(up){for(const [i,s] of sides.entries()){const t=sides[(i+1)%4],P=(q,y)=>[q[0]+(s[0]+0*t[0])*r,y,q[2]+s[1]*r],e=[-s[1]*r,s[0]*r];B.face([[a[0]+s[0]*r-e[0],b[1],a[2]+s[1]*r-e[1]],[a[0]+s[0]*r+e[0],b[1],a[2]+s[1]*r+e[1]],[a[0]+s[0]*r+e[0],a[1],a[2]+s[1]*r+e[1]],[a[0]+s[0]*r-e[0],a[1],a[2]+s[1]*r-e[1]]],[s[0],0,s[1]],tint)}return}
  const P=(q,c,y)=>[q[0]+n[0]*c*r,q[1]+y*r,q[2]+n[1]*c*r]
  B.face([P(a,-1,1),P(b,-1,1),P(b,1,1),P(a,1,1)],[0,1,0],tint)
  B.face([P(a,-1,-1),P(b,-1,-1),P(b,1,-1),P(a,1,-1)],[0,-1,0],tint,.7)
  for(const c of [-1,1])B.face([P(a,c,-1),P(b,c,-1),P(b,c,1),P(a,c,1)],[n[0]*c,0,n[1]*c],tint)
}
const THICK=.35
// A piece of wall from a to b round a hole with its middle on the side of `from`: up from lo to the parapet over the street.
function parapet(B,a,b,from,lo,street,k=1){
  const n=out(a,b,from),far=p=>[p[0]+n[0]*THICK,p[1]+n[1]*THICK],A=far(a),C=far(b),ground=p=>street(p[0]+n[0]*.5,p[1]+n[1]*.5)
  const g=[ground(a),ground(b)],h=g.map(v=>v+R.RIM),l=Math.hypot(b[0]-a[0],b[1]-a[1]),j=Math.min(.012/l,.1),J=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],H=t=>h[0]+(h[1]-h[0])*t,F=t=>lo[0]+(lo[1]-lo[0])*t
  B.upright(J(j),J(1-j),[F(j),F(1-j)],[H(j),H(1-j)],[a[0]+n[0],a[1]+n[1]],concrete,k)
  for(const [p,q] of [[0,j],[1-j,1]])B.upright(J(p),J(q),[F(p),F(q)],[H(p),H(q)],[a[0]+n[0],a[1]+n[1]],seam)
  B.upright(A,C,g.map(v=>v-.6),h,from,concrete,k*.96)
  const o=.03,I=p=>[p[0]-n[0]*o,p[1]-n[1]*o],O=p=>[p[0]+n[0]*(THICK+o),p[1]+n[1]*(THICK+o)]
  B.face([[...I(a)],[...I(b)],[...O(b)],[...O(a)]].map((p,i)=>[p[0],(i===1||i===2?h[1]:h[0])+.06,p[1]]),[0,1,0],coping)
  for(const [f,away] of [[I,[a[0]+n[0],a[1]+n[1]]],[O,from]])B.upright(f(a),f(b),h.map(v=>v-.02),h.map(v=>v+.06),away,coping,.92)
  // Its ends, where it stops.
  for(const [p,q,e] of [[a,b,0],[b,a,1]])B.upright(p,far(p),[g[e]-.6,g[e]-.6],[h[e]+.06,h[e]+.06],q,concrete,.94)
}
function* passage(B,L,street){
  // The ways up under the sky first: steps, landing, parapets.
  const flight=(M,l,tint,rise,lip)=>{
    const r=(l.hb-l.ha)/l.steps,d=l.len/l.steps,P=(s,c)=>[l.a[0]+l.dx*s-l.dz*c,l.a[1]+l.dz*s+l.dx*c],w=l.half
    for(let k=0;k<l.steps;k++){
      const h=l.ha+r*(k+1),s=k*d
      M.level([P(s+.05,-w),P(s+d,-w),P(s+d,w),P(s+.05,w)],h,tint,.94+.1*noise(k,l.len));M.level([P(s,-w),P(s+.05,-w),P(s+.05,w),P(s,w)],h,lip)
      M.upright(P(s,-w),P(s,w),[h-r,h-r],[h,h],P(s+1,0),rise)
    }
  }
  const flat=(M,l,s0,s1,h,to,tint,k)=>{const P=(s,c)=>[l.a[0]+l.dx*s-l.dz*c,l.a[1]+l.dz*s+l.dx*c],q=[[s0,-1],[s1,-1],[s1,1],[s0,1]].map(([s,c])=>{const p=P(s,c*l.half);return [p[0],h(s),p[1]]});M.face(q,to,tint,k,undefined,to[1]<0)}
  for(const l of R.legs){
    const line=s=>l.ha+(l.hb-l.ha)*Math.min(1,Math.max(0,s/l.len)),M=l.open?B:L
    if(l.steps)flight(M,l,l.open?granite:stone,l.open?riser:dark,l.open?edge:[.86,.76,.36])
    const parts=[[-l.before,0],[0,l.len],[l.len,l.len+l.after]].filter(([a,b])=>b-a>.001)
    if(l===R.legs[8]||l===R.legs[9]){ // the slab before its topmost step, down to the street as the game has it there
      const P=(s,c)=>[l.a[0]+l.dx*s-l.dz*c,l.a[1]+l.dz*s+l.dx*c],ring=[P(l.len,-l.half),P(l.len+.8,-l.half),P(l.len+.8,l.half),P(l.len,l.half)]
      const top=(x,z)=>(x-l.a[0])*l.dx+(z-l.a[1])*l.dz<l.len+.4?Math.max(l.hb,street(x,z)+.02):street(x,z)+.03
      plate(B,ring,top,slab,1,.6,under)
    }
    if(l===R.legs[0]){ // it begins at the wall of the square, askew
      const [u,v]=[R.pit[3],R.pit[4]],P=(s,c)=>[l.a[0]+l.dx*s-l.dz*c,l.a[1]+l.dz*s+l.dx*c]
      const ring=R.clip([P(-l.before,-l.half),P(l.len+l.after,-l.half),P(l.len+l.after,l.half),P(-l.before,l.half)],(x,z)=>-((v[0]-u[0])*(z-u[1])-(v[1]-u[1])*(x-u[0])))
      L.level(ring,l.ha,paved);L.face(ring.map(p=>[p[0],l.ha+HEAD,p[1]]),[0,-1,0],ceil,.82,undefined,true)
    }else for(const [a,b] of parts){
      if(!l.steps||a<0||a>=l.len)flat(M,l,a,b,line,[0,1,0],l.open?floor:paved,1)
      if(!l.open)flat(L,l,a,b,s=>line(s)+HEAD,[0,-1,0],ceil,.82)
    }
    // Its lamps: a long light in the ceiling every four metres.
    if(!l.open&&l.len>3)for(let n=Math.max(1,Math.round(l.len/4)),k=0;k<n;k++){
      const s=(k+.5)*l.len/n,P=(u,c)=>{const p=s+u;return [l.a[0]+l.dx*p-l.dz*c,line(p)+HEAD-.03,l.a[1]+l.dz*p+l.dx*c]}
      L.face([P(-.7,-.16),P(.7,-.16),P(.7,.16),P(-.7,.16)],[0,-1,0],lamp,1.25,undefined,true)
      for(const c of [-.16,.16])L.face([P(-.7,c),P(.7,c),P(.7,c).map((v,i)=>i===1?v+.03:v),P(-.7,c).map((v,i)=>i===1?v+.03:v)],[-l.dz*c,0,l.dx*c],lamp,1.05,undefined,true)
    }
    if(late())yield
  }
  const midOf=w=>{const m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],l=Math.hypot(dx,dz)||1;for(const s of [1,-1]){const q=[m[0]-dz/l*s*.3,m[1]+dx/l*s*.3];if(R.look(...q))return q}return m}
  for(const w of R.walls){
    const m=midOf(w)
    if(w.open)parapet(B,w.a,w.b,m,w.floor.map(v=>v-.2),street)
    else{
      const behind=[2*(w.a[0]+w.b[0])/2-m[0],2*(w.a[1]+w.b[1])/2-m[1]],[f0,f1]=w.floor,[c0,c1]=w.ceiling
      L.upright(w.a,w.b,[f0-.05,f1-.05],[f0+.95,f1+.95],behind,dado,1,[.72,.72,.95,.95])
      L.upright(w.a,w.b,[f0+.95,f1+.95],[f0+1.02,f1+1.02],behind,[.93,.93,.9])
      L.upright(w.a,w.b,[f0+1.02,f1+1.02],[c0,c1],behind,wall,1,[.86,.86,1.02,1.02])
    }
    if(late())yield
  }
  // Over the two openings, where the roof ends: a parapet across, down to the ceiling.
  for(const l of R.legs.filter(l=>l===R.legs[6]||l===R.legs[9])){
    const P=c=>[l.a[0]-l.dz*c,l.a[1]+l.dx*c],h=l.ha+HEAD
    parapet(B,P(-l.half),P(l.half),[l.a[0]+l.dx,l.a[1]+l.dz],[h,h],street)
    const q=c=>[l.a[0]-l.dz*c-l.dx*THICK,l.a[1]+l.dx*c-l.dz*THICK]
    B.level([P(-l.half),P(l.half),q(l.half),q(-l.half)],Math.max(h,street(...l.a))+.02,concrete)
  }
}

// ---- What stands in the way ----
export const solidOf=(a,b,n,deep,h,more={})=>{
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2+n[0]*deep/2,z=(a[1]+b[1])/2+n[1]*deep/2,t=-Math.atan2(b[1]-a[1],b[0]-a[0]),r=(l+deep)/2
  return {x,z,w:l,d:deep,h:h-R.datum,a:t,c:Math.cos(t),s:Math.sin(t),minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,...more}
}
// {solids, lids}: the walls with their parapets, those of the passage up to its ceiling, and its ceiling, which only the
// camera and the rain ask for (a head is stopped by headroom()). street(x,z): metres above the sea.
export function obstacles(street){
  const solids=[],lids=[],pit=R.pit,c=middle(pit)
  const row=(a,b,from,base,gap)=>{
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),cuts=[0,len];for(let s=6;s<len-2;s+=6)cuts.push(s)
    if(gap)cuts.push(...gap)
    cuts.sort((p,q)=>p-q)
    const P=s=>[a[0]+(b[0]-a[0])*s/len,a[1]+(b[1]-a[1])*s/len],n=out(a,b,from)
    for(let i=1;i<cuts.length;i++){
      const s0=cuts[i-1],s1=cuts[i],mid=P((s0+s1)/2);if(s1-s0<.05)continue
      const over=base??(gap&&(s0+s1)/2>gap[0]&&(s0+s1)/2<gap[1]?R.LOW+HEAD:null)
      const q=solidOf(P(s0),P(s1),n,THICK,street(mid[0]+n[0]*.5,mid[1]+n[1]*.5)+R.RIM+.06,over!==null&&over!==undefined?{base:over-R.datum}:{})
      solids.push(q);if(q.base!==undefined)lids.push(q)
    }
  }
  row(pit[2],pit[3],c);row(pit[4],pit[0],c)
  row(pit[3],pit[4],c,null,R.doorway)
  for(const w of R.walls){
    const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],l=Math.hypot(dx,dz)||1,mx=(w.a[0]+w.b[0])/2,mz=(w.a[1]+w.b[1])/2,s=R.look(mx-dz/l*.3,mz+dx/l*.3)?1:-1,n=[dz/l*s,-dx/l*s]
    solids.push(solidOf(w.a,w.b,n,w.open?THICK:.5,w.open?street(mx+n[0]*.5,mz+n[1]*.5)+R.RIM+.06:Math.min(...w.ceiling)))
  }
  for(const l of [R.legs[6],R.legs[9]]){const P=c=>[l.a[0]-l.dz*c,l.a[1]+l.dx*c];row(P(-l.half),P(l.half),[l.a[0]+l.dx,l.a[1]+l.dz],l.ha+HEAD)}
  for(const l of R.legs)if(!l.open){
    const from=-l.before,to=l.len+l.after,n=Math.max(1,Math.ceil((to-from)/2)),P=s=>[l.a[0]+l.dx*s,l.a[1]+l.dz*s]
    for(let k=0;k<n;k++){
      const s0=from+(to-from)*k/n,s1=from+(to-from)*(k+1)/n,low=Math.min(R.ceilingOf(l,s0),R.ceilingOf(l,s1)),a=P(s0),b=P(s1)
      const side=[-l.dz,l.dx],w=l.half+.3
      lids.push(solidOf([a[0]-side[0]*w,a[1]-side[1]*w],[b[0]-side[0]*w,b[1]-side[1]*w],side,2*w,low+.25,{base:low-R.datum}))
    }
  }
  return {solids,lids}
}

// ---- On the tile ----
export const holds=t=>!!t.plaza&&fineGround(t)&&t.x===600&&t.z===600
export function* sunken(t){
  if(!holds(t))return
  const street=(x,z)=>terrain(t,x,z)+R.datum,B=builder(4),L=builder(2)
  yield* square(B,L,street);yield
  yield* passage(B,L,street);yield
  const g=group(t.g,X0,-R.datum,Z0),open=yield* B.meshing(yield* outsideSteps(),'Vabaduse väljaku trepid');if(late())yield
  const lit=yield* L.meshing(yield* insideSteps(),'Vabaduse väljaku tunnel')
  open.castShadow=open.receiveShadow=true;lit.castShadow=true
  g.add(open,lit);yield
  const {solids,lids}=obstacles(street)
  t.solids.push(...solids);(t.lids??=[]).push(...lids);(t.covers??=[]).push(...lids);if(late())yield
  const words=(text,x,y,z,a,w=2.6)=>{const s=sign(t.g,text,x,y-R.datum,z,w,.34,'#163c78','#ffffff');s.rotation.y=a;return s}
  words('KAARLI PST · ROOSIKRANTSI',547.45,R.LOW+2.95,574.98,Math.PI-.124,3.6)
  for(const [l,w] of [[R.legs[9],2.6],[R.legs[6],2.2]]){if(late())yield;words('VABADUSE VÄLJAK',l.a[0]+l.dx*.05,l.ha+HEAD+.55,l.a[1]+l.dz*.05,Math.atan2(l.dx,l.dz),w)}
}
// Takes the holes out of the tile's ground mesh and lays the rest of the triangles they cut through anew, with the ground's
// own look. The mesh keeps its corners (what paints it goes by their order), only triangles go.
// B1982: in steps, and most of the tile's 18000 triangles lie clear of the holes: they are told by their numbers alone, without lists. It
// took 86 ms of one picture on a console.
export function* openGround(t){
  if(!holds(t))return
  const mesh=t.groundMesh,geo=mesh.geometry,p=geo.attributes.position,index=geo.index.array,left=new index.constructor(index.length),pos=[]
  const span=k=>{const l=R.holes.flat().map(q=>q[k]);return [Math.min(...l)-(k?t.z:t.x),Math.max(...l)-(k?t.z:t.x)]},[x0,x1]=span(0),[z0,z1]=span(1)
  const boxes=R.holes.map(l=>[Math.min(...l.map(q=>q[0])),Math.max(...l.map(q=>q[0])),Math.min(...l.map(q=>q[1])),Math.max(...l.map(q=>q[1]))])
  let n=0
  // Whether the triangle at i stays as it is; else what is left of it is laid anew.
  const cut=(a,b,c)=>{
    const x=[p.getX(a),p.getX(b),p.getX(c)],z=[p.getZ(a),p.getZ(b),p.getZ(c)]
    let rest=[[0,1,2].map(k=>[x[k]+t.x,z[k]+t.z])],hit=false
    // B2423: only the holes the triangle's own box meets: each of the others was cut with it all the same.
    const west=Math.min(x[0],x[1],x[2])+t.x,east=Math.max(x[0],x[1],x[2])+t.x,north=Math.min(z[0],z[1],z[2])+t.z,south=Math.max(z[0],z[1],z[2])+t.z
    for(let h=0;h<R.holes.length;h++)if(boxes[h][0]<=east&&boxes[h][1]>=west&&boxes[h][2]<=south&&boxes[h][3]>=north){const hole=R.holes[h];rest=rest.flatMap(ring=>{const {out,inside}=R.without(ring,hole);if(!inside)return [ring];hit=true;return out})}
    if(!hit)return true
    const ay=p.getY(a),by=p.getY(b),cy=p.getY(c),d=(x[1]-x[0])*(z[2]-z[0])-(x[2]-x[0])*(z[1]-z[0])
    const at=q=>{const u=q[0]-t.x-x[0],v=q[1]-t.z-z[0],f=(u*(z[2]-z[0])-(x[2]-x[0])*v)/d,g=((x[1]-x[0])*v-u*(z[1]-z[0]))/d;return [q[0]-t.x,ay+(by-ay)*f+(cy-ay)*g,q[1]-t.z]}
    for(const ring of rest){const r=R.area(ring)>0?[...ring].reverse():ring,q=r.map(at);for(let k=2;k<q.length;k++)pos.push(...q[0],...q[k-1],...q[k])}
    return false
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    if(clear(p.array,a,b,c,x0,x1,z0,z1)||cut(a,b,c)){left[n]=a;left[n+1]=b;left[n+2]=c;n+=3}
    if(i%96===93&&late())yield
  }
  if(late())yield
  geo.setIndex(new T.BufferAttribute(left.slice(0,n),1))
  rimOf(t,mesh,pos)
}
// Whether a triangle lies wholly beside the box of the holes.
function clear(p,a,b,c,x0,x1,z0,z1){
  const x=p[a*3],u=p[b*3],k=p[c*3]
  if(x<x0&&u<x0&&k<x0||x>x1&&u>x1&&k>x1)return true
  const z=p[a*3+2],v=p[b*3+2],m=p[c*3+2]
  return z<z0&&v<z0&&m<z0||z>z1&&v>z1&&m>z1
}
function rimOf(t,mesh,pos){
  const g=new T.BufferGeometry(),n=pos.length/3,up=new Float32Array(n*3),uv=new Float32Array(n*2)
  for(let k=0;k<n;k++){up[k*3+1]=1;uv[k*2]=(pos[k*3]+150)/300;uv[k*2+1]=1-(pos[k*3+2]+150)/300}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new T.BufferAttribute(up,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).fill(1),3))
  const rim=new T.Mesh(g,t.ground);rim.name='Maapind aukude ümber';rim.receiveShadow=true;rim.renderOrder=1;rim.userData.tileGeometry=true;rim.position.copy(mesh.position);t.g.add(rim)
}
