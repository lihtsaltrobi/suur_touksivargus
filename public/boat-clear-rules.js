// B2383: what of a boat is how high, and whether it goes under a bridge. A bridge tells its tile what it laid, as it is drawn (span() in
// bridge-strip.js and kaarsild-art.js, kept in t.spans beside t.railings): the underside of its beam, and the walls and piers that go down into the water. A boat is a
// few points and lines with a height. One of them under a beam that hangs lower than it is high stops the boat there, and nothing else does: no
// bridge has a number of its own. Pure: boats.js, the check script and the tests ask here.
import {boats,ride,surface} from './boat-rules.js'

// Metres over the boat's own deck (its y = 0), measured from public/models/ships.glb and own-craft-art.js; tests/boat-bridges.test.mjs measures them again.
// mast, lamp: [x, z, top]. stay: what runs from one end to another, [x, z, y, x, z, y]. cabin: [x half as wide, z from, z to, top].
// crew: whoever stands at the helm, [x, z, top]: nobody's head goes through a beam.
const person=1.85
export const shapes={
  kala:{mast:[[0,-1.6,4.75]],stay:[[0,-3.4,1.1,0,-1.6,4.45],[0,-1.6,4.48,0,.4,3.92]],lamp:[[-.62,1.95,3],[.68,1.85,2.95]],cabin:[[1.02,.4,2.3,2.1],[.54,.28,1.32,2.6]],rail:1.1},
  purje:{mast:[[0,-.8,9.41]],stay:[[0,-3.85,.6,0,-.8,9.2],[0,4,.5,0,-.8,9.2]],cabin:[[.78,-2.6,-.6,1.03]],crew:[[0,0,person]],rail:1.08},
  jaht:{mast:[[0,-1,11.29],[0,-.2,10.98]],stay:[[0,-4.4,.8,0,-1,10.2],[0,4.5,.6,0,-1,11.1]],cabin:[[.8,-2.9,-.4,1.12]],crew:[[0,0,person]],rail:1.26},
  rib:{lamp:[[-.42,1.8,1.84],[0,1.8,1.84],[.42,1.8,1.84]],crew:[[0,0,person]],rail:.64},
  kaater:{lamp:[[-1.03,1.9,1.81],[0,1.9,1.81],[1.03,1.9,1.81]],crew:[[0,0,person]],rail:.92}
}
const words={mast:'Mast',stay:'Mast',lamp:'Kaar',cabin:'Kajut',crew:'Pea',rail:'Paat'}
// Every part as points {x, z, y, part}: a line every half metre, a roof round its edge. Made once.
const made={}
export function parts(type){
  if(made[type])return made[type]
  const s=shapes[type],out=[];if(!s)return made[type]=out
  const put=(part,x,z,y)=>out.push({part,x,z,y})
  for(const k of ['mast','lamp','crew'])for(const [x,z,y] of s[k]||[])put(k,x,z,y)
  const line=(part,x0,z0,y0,x1,z1,y1,step)=>{const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0,y1-y0)/step));for(let k=0;k<=n;k++)put(part,x0+(x1-x0)*k/n,z0+(z1-z0)*k/n,y0+(y1-y0)*k/n)}
  for(const q of s.stay||[])line('stay',...[q[0],q[1],q[2],q[3],q[4],q[5]],.3)
  for(const [w,a,b,y] of s.cabin||[]){for(const x of [-w,w])line('cabin',x,a,y,x,b,y,.7);for(const z of [a,b])line('cabin',-w,z,y,w,z,y,.7)}
  // The gunwale, as the hull lies from above (hull() in boat-rules.js): a long round shape.
  const {length,beam}=boats[type];for(let k=0;k<16;k++){const u=k*Math.PI/8;put('rail',Math.sin(u)*beam/2,-Math.cos(u)*length/2,s.rail)}
  return made[type]=out
}
// How high over the water something at this height over the deck is. The boat rides the swell too: a hand's breadth more.
export const over=y=>y+ride-surface+.05
// The height of the whole boat over the water.
export const height=type=>over(parts(type).reduce((n,q)=>Math.max(n,q.y),0))

// ---- What a bridge laid. A piece of it between two stations a and b: {x,z}, the way across {nx,nz} (one metre of it is one of the offsets below), and there
// on each side k (0: along n, 1: against it) its edge e, and i, where the underside is level; y: the underside there, lip: at the very edge.
// wall: it goes down to the ground.
export function span(a,b,{e,i=e,y,lip=y,wall=false}){
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2
  let r=0;for(const [p,k] of [[a,0],[b,2]])for(const j of [0,1]){const s=(j?-1:1)*e[k+j];r=Math.max(r,Math.hypot(p.x+p.nx*s-x,p.z+p.nz*s-z))}
  return {x,z,r,ax:a.x,az:a.z,anx:a.nx,anz:a.nz,bx:b.x,bz:b.z,bnx:b.nx,bnz:b.nz,e,i,y,lip,wall}
}
const mix=(a,b,f)=>a+(b-a)*f
// The sums of every picture go through this one array: a number handed to a function or back from it would each be a thing for the collector, thousands in a
// picture under a bridge. 0, 1: a point x,z; 2: the underside there; 3: the lowest of a list.
const at=new Float64Array(4)
// The height of a piece's underside over the point in `at`, into at[2]; false where it does not reach. -Infinity: it stands on the ground.
function reaches(q){
  const x=at[0],z=at[1],ux=q.bx-q.ax,uz=q.bz-q.az
  // How far past each station's own line across, towards the other.
  let da=(x-q.ax)*-q.anz+(z-q.az)*q.anx,db=(x-q.bx)*q.bnz-(z-q.bz)*q.bnx
  if(ux*-q.anz+uz*q.anx<0)da=-da
  if(ux*-q.bnz+uz*q.bnx<0)db=-db
  if(da<0||db<0||da+db<1e-6)return false
  const f=da/(da+db),nx=mix(q.anx,q.bnx,f),nz=mix(q.anz,q.bnz,f),o=((x-mix(q.ax,q.bx,f))*nx+(z-mix(q.az,q.bz,f))*nz)/(nx*nx+nz*nz||1)
  const e=q.e,i=q.i,y=q.y,lip=q.lip,e0=mix(e[0],e[2],f),e1=-mix(e[1],e[3],f)
  if(o>e0||o<e1)return false
  const i0=mix(i[0],i[2],f),i1=-mix(i[1],i[3],f),y0=mix(y[0],y[2],f),y1=mix(y[1],y[3],f)
  if(o>i0)at[2]=q.wall?mix(lip[0],lip[2],f):mix(y0,mix(lip[0],lip[2],f),(o-i0)/(e0-i0))
  else if(o<i1)at[2]=q.wall?mix(lip[1],lip[3],f):mix(y1,mix(lip[1],lip[3],f),(o-i1)/(e1-i1))
  else at[2]=q.wall?-Infinity:mix(y1,y0,i0-i1<1e-6?.5:(o-i1)/(i0-i1))
  return true
}
// The lowest underside over the point in `at` of the first n pieces, into at[3]; false under the open sky.
function least(spans,n){
  let on=false;at[3]=Infinity
  for(let k=0;k<n;k++){const q=spans[k],dx=at[0]-q.x,dz=at[1]-q.z;if(dx*dx+dz*dz<=q.r*q.r&&reaches(q)){on=true;if(at[2]<at[3])at[3]=at[2]}}
  return on
}
// The same for whoever asks now and then. NaN: the piece does not reach there; Infinity: open sky.
export function underside(q,x,z){at[0]=x;at[1]=z;return reaches(q)?at[2]:NaN}
export function lowest(spans,x,z,n=spans.length){at[0]=x;at[1]=z;least(spans,n);return at[3]}
// Whether the hull, a long pill seen from above, touches a box {x,z,w,d,c,s} (props-rules.js).
function touches(b,x,z,sin,cos,h,r){
  const X=x-b.x,Z=z-b.z
  // Its middle line in the box's own frame.
  const lx=-sin*h,lz=-cos*h,px=X*b.c-Z*b.s,pz=X*b.s+Z*b.c,dx=lx*b.c-lz*b.s,dz=lx*b.s+lz*b.c,w=b.w/2,d=b.d/2
  // The distance of a point of the line to the box falls and rises once along it: halve it in.
  let a=-1,c=1,best=Infinity
  for(let k=0;k<18;k++){
    const m=a+(c-a)/3,n=c-(c-a)/3,mu=Math.max(0,Math.abs(px+dx*m)-w),mv=Math.max(0,Math.abs(pz+dz*m)-d),nu=Math.max(0,Math.abs(px+dx*n)-w),nv=Math.max(0,Math.abs(pz+dz*n)-d),M=mu*mu+mv*mv,N=nu*nu+nv*nv
    if(M<=N){c=n;best=M}else{a=m;best=N}
  }
  return best<r*r
}
// A place: {spans, piers, n, m}: what of the bridges lies near, its first n and m entries; level: the water's height there. What stops a boat of this type at x,z facing a, as
// {part, y: the underside it meets} in `met`, or null: it goes through. An answer is met itself: nothing is made.
const met={part:'',y:0,x:0,z:0}
export function stopped(type,x,z,a,level,near){
  const sin=Math.sin(a),cos=Math.cos(a),list=parts(type)
  for(let k=0;k<near.n;k++){
    const q=near.spans[k],dx=x-q.x,dz=z-q.z,far=q.r+boats[type].length/2+.5
    if(dx*dx+dz*dz>far*far)continue
    for(let j=0;j<list.length;j++){
      const o=list[j];at[0]=x+o.x*cos+o.z*sin;at[1]=z-o.x*sin+o.z*cos
      if(reaches(q)&&at[2]<level+over(o.y)){met.part=at[2]===-Infinity?'pier':o.part;met.y=at[2];met.x=at[0];met.z=at[1];return met}
    }
  }
  const {length,beam}=boats[type]
  for(let k=0;k<near.m;k++){
    const b=near.piers[k];if(b.base>level+.3||b.h<level+.1)continue
    const dx=x-b.x,dz=z-b.z,far=length/2+(b.w+b.d)/2;if(dx*dx+dz*dz>far*far)continue
    if(touches(b,x,z,sin,cos,(length-beam)/2,beam/2)){met.part='pier';met.y=level;met.x=b.x;met.z=b.z;return met}
  }
  return null
}
// What one is told. free: how much room there is from the water to the underside (m).
export const told=(part,free)=>part==='pier'?'Vastu silla tuge':words[part]+(part==='crew'?' läheks vastu silda':' ei mahu silla alt läbi')+' · ruumi on '+Math.max(0,free).toFixed(1).replace('.',',')+' m'

// ---- The camera behind a boat: it looks from under the bridge and not from on top of it or out of its concrete. From the eye's middle x,y,z to dx,dz (a unit
// vector) the camera stands d metres off and h higher: how high it may stand there. A piece further off than the camera counts too, less and less, so that nothing jumps
// when the bridge comes up from behind it.
const room=.45,eases=.9
export function lens(near,x,y,z,dx,dz,d,h){
  let best=h;const {spans,n}=near
  if(!n)return best
  const step=.5;at[0]=x;at[1]=z;let was=least(spans,n)
  for(let s=step;s<=d+9;s+=step){
    at[0]=x+dx*s;at[1]=z+dz*s;const on=least(spans,n)
    if(on&&at[3]>-Infinity){const free=at[3]-room-y;best=Math.min(best,s>d?free+(s-d)*eases:free<0?free:free*d/s)}
    // The edge between two steps, to a centimetre: else the camera would go in steps too.
    if(on!==was){
      let a=s-step,b=s;for(let k=0;k<6;k++){const m=(a+b)/2;at[0]=x+dx*m;at[1]=z+dz*m;if(least(spans,n)===was)a=m;else b=m}
      const m=on?b:a;at[0]=x+dx*m;at[1]=z+dz*m;if(least(spans,n)&&at[3]>-Infinity){const free=at[3]-room-y;best=Math.min(best,m>d?free+(m-d)*eases:free<0?free:free*d/Math.max(m,.5))}
    }
    was=on
  }
  return best
}
