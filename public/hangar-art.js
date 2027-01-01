// B2278: draws the airport's maintenance hangar (hangar-rules.js has its measures and where its things stand). Two meshes, made once
// with the tile in steps: the outside with the stone every old wall has, so that it takes snow and rain, and the inside, which takes
// neither. After dark the light of the lamps under the roof is painted into the corners' colours (their fourth number) and comes on
// with the city's lamps, as at the Viru Gate; what stands inside is lit by the nearest of them (hangar.js). Nothing here runs in a frame.
import {T,group,sign,lit} from './art.js'
import {terrain} from './streets.js'
import {late} from './build-steps.js'
import {builder} from './vabaduse-art.js'
import {stoneLooks,uplit} from './viru-gate-art.js'
import {LAMP,ROOM} from './lit-rules.js'
import {hall,annexes,doors,frames,lanes,things,lamps,walls,rising,roofOver,firm,trade} from './hangar-rules.js'

const M=4,rgb=(hex,glow=0)=>[...new T.Color(hex).toArray(),1-glow]
const sea=rgb(0x2a97b6),sea2=rgb(0x268ba9),cobalt=rgb(0x1f3fae),cobalt2=rgb(0x1b3799),white=rgb(0xe9ecec),trim=rgb(0x2a3a44),roof=rgb(0x6c7176),grey=rgb(0xa9aba8),dark=rgb(0x23282d),glass=rgb(0x2c3a44)
const clad=rgb(0xd9dcd9),base=rgb(0x8c9192),steel=rgb(0x9aa3a8),epoxy=rgb(0xaeb4b4),gold=rgb(0xf0c02c),red=rgb(0xb7372c),green=rgb(0x4f8a62),deck=rgb(0xc3c8c8),sky=rgb(0xf4f8fa),wood=rgb(0xa67c4c),blue=rgb(0x2d5f9e),rubber=rgb(0x1b1c1f),lid=rgb(0xc9cdd0)
const noise=(a,b=0)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}

// ---- The lamps' light ---- at a point (height over the floor) of a face that looks along n.
const LEVEL=30,DAY='1.2' // DAY: the lamps burn by day too, and one sees less of it
export function light(x,y,z,nx,ny,nz){
  let sum=0
  for(const [a,b,c] of lamps){const u=a-x,v=b-y,w=c-z,r=u*u+v*v+w*w,k=(u*nx+v*ny+w*nz)/Math.sqrt(r);if(k>0)sum+=k/(r+25)}
  // What the white walls throw back reaches every side.
  return Math.min(.9,.13+sum*LEVEL+(ny<-.5?.1:0))
}
// ---- The tools of both meshes ---- heights are over the floor, `lay` turns them into the world's.
function kit(B,y0,inside){
  const put=(q,to,tint,k=1)=>{
    const l=Math.hypot(...to)||1,n=to.map(v=>v/l)
    B.face(q.map(p=>[p[0],y0+p[1],p[2]]),to,tint,k,undefined,undefined,inside?q.map(p=>light(...p,...n)):undefined)
  }
  // A flat rectangle from the corner o along u and v, in pieces, so that the light on it has corners to lie on.
  const sheet=(o,u,v,n,m,to,tint,k=1)=>{
    const at=(i,j)=>[0,1,2].map(a=>o[a]+u[a]*i/n+v[a]*j/m)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)put([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],to,tint,typeof k==='function'?k(i,j):k)
  }
  // A frame that stands at x, z on the floor, turned by a: p(u, height, v), d(way).
  const frame=(x,z,a=0,y=0)=>{const c=Math.cos(a),s=Math.sin(a);return {p:(u,h,v)=>[x+u*c+v*s,y+h,z-u*s+v*c],d:(u,h,v)=>[u*c+v*s,h,-u*s+v*c]}}
  const box=(F,u,h,v,w,t,d,tint,k=1,feet=false)=>{
    const a=[u-w/2,u+w/2],b=[h-t/2,h+t/2],c=[v-d/2,v+d/2]
    put([F.p(a[0],b[1],c[0]),F.p(a[1],b[1],c[0]),F.p(a[1],b[1],c[1]),F.p(a[0],b[1],c[1])],[0,1,0],tint,k)
    if(feet)put([F.p(a[0],b[0],c[0]),F.p(a[1],b[0],c[0]),F.p(a[1],b[0],c[1]),F.p(a[0],b[0],c[1])],[0,-1,0],tint,k*.7)
    for(const e of [0,1]){
      put([F.p(a[e],b[0],c[0]),F.p(a[e],b[0],c[1]),F.p(a[e],b[1],c[1]),F.p(a[e],b[1],c[0])],F.d(e*2-1,0,0),tint,k*.9)
      put([F.p(a[0],b[0],c[e]),F.p(a[1],b[0],c[e]),F.p(a[1],b[1],c[e]),F.p(a[0],b[1],c[e])],F.d(0,0,e*2-1),tint,k*.84)
    }
  }
  // A round bar from p to q (in the frame), r0 and r1 thick, closed at both ends.
  const pipe=(F,p,q,r0,tint,{r1=r0,n=8,k=1,ends=tint}={})=>{
    const w=[0,1,2].map(i=>q[i]-p[i]),l=Math.hypot(...w),d=w.map(v=>v/l),e=Math.abs(d[1])<.9?[0,1,0]:[1,0,0]
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],u0=cross(d,e),ul=Math.hypot(...u0),u=u0.map(v=>v/ul),v=cross(d,u)
    const way=a=>[0,1,2].map(i=>u[i]*Math.cos(a)+v[i]*Math.sin(a)),on=(o,r,a)=>{const m=way(a);return F.p(...[0,1,2].map(i=>o[i]+m[i]*r))}
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,m=way((a+b)/2);put([on(p,r0,a),on(p,r0,b),on(q,r1,b),on(q,r1,a)],F.d(...m),tint,k*(.86+.14*m[1]))}
    for(const [o,r,s] of [[p,r0,-1],[q,r1,1]])put(Array.from({length:n},(_,i)=>on(o,r,i/n*Math.PI*2)),F.d(...d.map(v=>v*s)),ends,k)
  }
  // A square bar between two points.
  const bar=(F,p,q,w,tint,k=1)=>pipe(F,p,q,w*.7,tint,{n:4,k})
  return {put,sheet,frame,box,pipe,bar}
}

// ---- Outside ----
function* outside(B,y0){
  const K=kit(B,y0),{x0,x1,z0,z1,eave,ridge,mid}=hall,W=[-1,0,0],low=-1.2
  const wall=(a,b,lo,hi,to,tint,k=1)=>K.put([[a[0],lo,a[1]],[b[0],lo,b[1]],[b[0],typeof hi==='number'?hi:hi[1],b[1]],[a[0],typeof hi==='number'?hi:hi[0],a[1]]],to,tint,k)
  // The front over the doors, in panels 1.2 m wide, each a little its own shade; the gable's line above.
  const head=z=>{for(const q of doors)if(z>q.z0&&z<q.z1)return Math.abs(z-q.mid)<q.slot?q.tail:q.h;return null},cuts=new Set([z0,z1,mid])
  for(const q of doors)for(const v of [q.z0,q.z1,q.mid-q.slot,q.mid+q.slot])cuts.add(v)
  const marks=[...cuts].sort((a,b)=>a-b)
  for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i],n=Math.max(1,Math.round((b-a)/2.4)),h=head((a+b)/2)
    for(let k=0;k<n;k++){
      const p=a+(b-a)*k/n,q=a+(b-a)*(k+1)/n;if(late())yield
      // The middle frame is a door that stays shut: cobalt cloth up to the height of the slots.
      const from=h??(a>=doors[0].z1&&b<=doors[1].z0?doors[0].tail:low)
      wall([x0,p],[x0,q],from,[roofOver(p),roofOver(q)],W,(Math.round(p/2.4)&1)?sea:sea2,.97+.06*noise(p))
    }
  }
  {const [a,b]=frames[1],n=9,top=doors[0].tail,F=K.frame(x0,(a+b)/2)
    for(let k=0;k<n;k++){wall([x0+.12,a],[x0+.12,b],2.4+(top-2.4)*k/n,2.4+(top-2.4)*(k+1)/n,W,k&1?cobalt:cobalt2);K.box(F,.02,2.4+(top-2.4)*k/n,0,.2,.12,b-a,white)}
    wall([x0-.02,a],[x0-.02,b],low,2.4,W,grey);for(let i=0;i<5;i++)K.box(F,.06,3.6,-2.4+i*1.2,.16,.42,.7,glass)
    K.box(F,-.04,1,0,.14,2,1.5,dark)} // the little door at its foot, for who walks
  // White rails between the cloth and the frames, and the cloth itself, folded up under the lintel.
  for(const [a,b] of frames)for(const z of [a,b])if(z!==z0&&z!==z1)K.box(K.frame(x0,z),.1,7.6,0,.5,15.2,.34,white)
  for(const q of doors)for(const [a,b,h] of [[q.z0,q.mid-q.slot,q.h],[q.mid-q.slot,q.mid+q.slot,q.tail],[q.mid+q.slot,q.z1,q.h]])
    for(let i=0;i<4;i++){if(late())yield;K.box(K.frame(x0+.75,(a+b)/2),(i&1)*.14,h+.16+i*.3,0,1.1,.24,b-a-.2,i&1?cobalt2:cobalt,1,true);if(!i)K.box(K.frame(x0+.75,(a+b)/2),0,h+.02,0,1.2,.1,b-a-.2,white,1,true)}
  for(const q of doors)for(const s of [-1,1])K.box(K.frame(x0+.6,q.mid+s*q.slot),0,(q.h+q.tail)/2+.5,0,1.2,q.tail-q.h+1,.24,white,1,true)
  // The other walls, over the lower parts too, and the gable at the back.
  for(let x=x0;x<x1-.1;x+=(x1-x0)/8){if(late())yield;const e=x+(x1-x0)/8;wall([x,z0],[e,z0],8,eave,[0,0,-1],sea,.96+.06*noise(x));wall([x,z1],[e,z1],8,eave,[0,0,1],sea,.96+.06*noise(x,3))}
  for(let i=0;i<12;i++){const a=z0+(z1-z0)*i/12,b=z0+(z1-z0)*(i+1)/12;wall([x1,a],[x1,b],6,[roofOver(a),roofOver(b)],[1,0,0],i&1?sea:sea2)}
  // The roof, its edge and the small square lights in it.
  for(const [a,b] of [[z0-.3,mid],[mid,z1+.3]])for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    if(late())yield
    const xa=x0-.3+(x1-x0+.6)*i/6,xb=x0-.3+(x1-x0+.6)*(i+1)/6,za=a+(b-a)*j/4,zb=a+(b-a)*(j+1)/4
    K.put([[xa,roofOver(za)+.1,za],[xb,roofOver(za)+.1,za],[xb,roofOver(zb)+.1,zb],[xa,roofOver(zb)+.1,zb]],[0,1,a<mid-1?-.07:.07],roof,.95+.1*noise(i,j+a))
  }
  for(const [x,to] of [[x0-.3,-1],[x1+.3,1]])for(const [a,b] of [[z0-.3,mid],[mid,z1+.3]])K.put([[x,roofOver(a)-.5,a],[x,roofOver(b)-.5,b],[x,roofOver(b)+.14,b],[x,roofOver(a)+.14,a]],[to,0,0],trim)
  for(const [z,to] of [[z0-.3,-1],[z1+.3,1]])K.put([[x0-.3,eave-.5,z],[x1+.3,eave-.5,z],[x1+.3,eave+.14,z],[x0-.3,eave+.14,z]],[0,0,to],trim)
  for(const z of [2250,2262,2274,2294,2306,2318])for(const x of [4612,4631,4648]){if(late())yield;K.box(K.frame(x,z),0,roofOver(z)+.22,0,1.6,.3,1.6,white)}
  // The sun's shadow map draws the backs of things: without an inner side it shone through the roof. Hidden between both skins.
  for(const [a,b,s] of [[z0,mid,1],[mid,z1,-1]])K.put([[x0,roofOver(a)-.1,a],[x1,roofOver(a)-.1,a],[x1,roofOver(b)-.1,b],[x0,roofOver(b)-.1,b]],[0,-1,s*.07],dark)
  for(const [z,to] of [[z0+.1,1],[z1-.1,-1]])K.put([[x0,low,z],[x1,low,z],[x1,eave,z],[x0,eave,z]],[0,0,to],dark)
  for(const [a,b] of [[z0,mid],[mid,z1]])K.put([[x1-.1,low,a],[x1-.1,low,b],[x1-.1,roofOver(b)-.1,b],[x1-.1,roofOver(a)-.1,a]],[-1,0,0],dark)
  const inner=(a,b,lo)=>K.put([[x0+.2,lo,a],[x0+.2,lo,b],[x0+.2,roofOver(b)-.1,b],[x0+.2,roofOver(a)-.1,a]],[1,0,0],dark)
  for(const [a,b] of frames)inner(a,b,low)
  for(const q of doors){inner(q.z0,q.mid-q.slot,q.h+.1);inner(q.mid-q.slot,q.mid+q.slot,q.tail+.1);inner(q.mid+q.slot,q.z1,q.h+.1)}
  if(late())yield
  // The lower parts: panels, a flat roof behind a low edge, a row of windows to the north and the east.
  for(const [a,b,c,d,h] of annexes){
    if(late())yield
    const F=K.frame((a+c)/2,(b+d)/2);K.box(F,0,(h+low)/2,0,c-a,h-low,d-b,sea2);K.box(F,0,h+.1,0,c-a+.2,.3,d-b+.2,trim)
    K.box(F,0,h+.28,0,c-a-.6,.1,d-b-.6,roof)
  }
  for(let i=0;i<7;i++)K.box(K.frame(4606+i*9.3,2222),0,annexes[0][4]+1,0,2.2,1.4,2.2,grey)
  return B
}

// ---- Inside ----
// What stands on the floor, each drawn round its own middle; w, d and h are what hangar-rules.js says it takes.
const draw={
  // Steps on wheels up to a plane's rear door.
  stairs({box,bar},F,{w,d,h}){
    const n=12,top=h-1;for(let i=0;i<n;i++)box(F,0,top*(i+1)/n,d/2-.25-i*(d-1.5)/n,w-.3,.07,.34,steel)
    box(F,0,top+.02,-d/2+.65,w-.2,.1,1.3,steel)
    for(const s of [-1,1]){const u=s*(w/2-.1);bar(F,[u,.35,d/2-.2],[u,top,-d/2+1.3],.1,gold);bar(F,[u,1.3,d/2-.2],[u,h,-d/2+1.3],.05,gold);bar(F,[u,h,-d/2+1.3],[u,h,-d/2+.1],.05,gold)
      for(const v of [-d/2+.1,-d/2+1.3,0,d/2-.3]){const y=v<-.1?top:v<.5?top*.52:.3;bar(F,[u,.2,v],[u,Math.min(h,y+1),v],.06,gold)}
      for(const v of [-d/2+.35,d/2-.45])F.wheel(u,v)}
  },
  // A platform to work on, with a ladder.
  stand({box,bar},F,{w,d,h}){
    const top=h-1.1;box(F,0,top,0,w,.1,d,wood,1,true)
    for(const u of [-w/2+.06,w/2-.06])for(const v of [-d/2+.06,d/2-.06]){bar(F,[u,0,v],[u,h,v],.08,blue);F.wheel(u,v)}
    for(const y of [h,h-.5]){for(const v of [-d/2+.06,d/2-.06])bar(F,[-w/2,y,v],[w/2,y,v],.05,blue);bar(F,[w/2-.06,y,-d/2],[w/2-.06,y,d/2],.05,blue)}
    for(const v of [-d/2+.06,d/2-.06]){bar(F,[-w/2+.1,.3,v],[w/2-.1,top,v],.05,blue);bar(F,[w/2-.1,.3,v],[-w/2+.1,top,v],.05,blue)}
    for(let i=0;i<8;i++)bar(F,[-w/2-.02,.25+i*(top-.2)/8,-.28],[-w/2-.02,.25+i*(top-.2)/8,.28],.04,steel)
    box(F,w*.2,top+.2,0,.5,.3,.34,red);box(F,-w*.12,top+.13,.2,.3,.16,.3,gold)
  },
  // An engine taken off a wing, its cowls on the floor beside it.
  engine({box,pipe,bar},F,{d}){
    pipe(F,[0,1.7,-d/2+.3],[0,1.7,-.3],1.05,lid,{r1:.95,n:14,ends:dark});pipe(F,[0,1.7,-.3],[0,1.7,d/2-.9],.72,steel,{r1:.5,n:12});pipe(F,[0,1.7,d/2-.9],[0,1.7,d/2-.2],.34,dark,{r1:.1,n:10})
    pipe(F,[0,1.7,-d/2+.16],[0,1.7,-d/2+.32],.32,steel,{r1:.34,n:10});for(let i=0;i<7;i++){const a=i*.9;pipe(F,[Math.cos(a)*.74,1.7+Math.sin(a)*.74,-.1+i*.16],[Math.cos(a+.7)*.72,1.7+Math.sin(a+.7)*.72,.5+i*.1],.05,i&1?wood:gold,{n:5})}
    for(const v of [-1.3,1.1]){for(const s of [-1,1]){bar(F,[s*.95,.25,v],[s*.5,1,v],.14,gold);F.wheel(s*.95,v)}bar(F,[-1,.3,v],[1,.3,v],.16,gold)}
    for(const s of [-1,1])bar(F,[s*.95,.3,-1.5],[s*.95,.3,1.3],.14,gold)
  },
  // A lift with scissors, half way up.
  lift({box,bar},F,{w,d,h}){
    const top=h-1.1;box(F,0,.45,0,w,.4,d,gold);for(const u of [-.8,.8])for(const v of [-.5,.5])F.wheel(u,v)
    for(const v of [-d/2+.15,d/2-.15])for(const s of [-1,1])bar(F,[s*1,.6,v],[-s*1,top,v],.09,dark)
    box(F,0,top,0,w,.1,d,steel,1,true);for(const v of [-d/2+.05,d/2-.05])bar(F,[-w/2,h,v],[w/2,h,v],.05,gold);for(const u of [-w/2+.05,w/2-.05]){bar(F,[u,h,-d/2],[u,h,d/2],.05,gold);for(const v of [-d/2+.05,d/2-.05])bar(F,[u,top,v],[u,h,v],.05,gold)}
  },
  bench({box},F,{w,d,h}){
    box(F,0,h-.05,0,w,.1,d,wood);for(const v of [-d/2+.3,0,d/2-.3])box(F,0,h/2-.05,v,w-.2,h-.1,.1,steel)
    box(F,-.1,h+.12,-d*.3,.3,.24,.3,blue);box(F,-.1,h+.06,-d*.05,.5,.12,.3,red);box(F,0,h+.04,d*.15,.36,.08,.7,dark);box(F,-.2,h+.15,d*.36,.2,.3,.2,gold)
    box(F,w/2-.04,h+.95,0,.06,1.2,d,clad);for(let i=0;i<9;i++)box(F,w/2-.1,h+.7+.5*(i%3)/2,-d/2+.4+i*(d-.8)/8,.05,.3+.2*noise(i),.07,[steel,red,dark][i%3])
  },
  chest({box},F,{w,d,h}){
    box(F,0,h/2+.06,0,w,h-.16,d,red);box(F,0,h+.01,0,w,.05,d,dark);const across=w>d
    for(let i=0;i<5;i++)for(const s of [-1,1])if(across)box(F,0,.28+i*.2,s*(d/2+.005),w*.9,.03,.02,steel);else box(F,s*(w/2+.005),.28+i*.2,0,.02,.03,d*.9,steel)
    for(const u of [-w/2+.14,w/2-.14])for(const v of [-d/2+.14,d/2-.14])F.wheel(u,v,.12)
    box(F,.06,h+.08,d*.2,.24,.1,.12,gold)
  },
  rack({box},F,{w,d,h}){
    for(const u of [-w/2+.05,w/2-.05])for(let i=0;i<4;i++)box(F,u,h/2,-d/2+.05+i*(d-.1)/3,.1,h,.1,blue)
    for(let j=0;j<4;j++){box(F,0,.25+j*1.05,0,w,.08,d,gold,1,true)
      for(let i=0;i<5;i++){const n=noise(i+j*7,d);if(n<.2)continue;const t=.3+n*.5;box(F,0,.3+j*1.05+t/2,-d/2+.75+i*1.25,w*.7,t,.95,[wood,lid,steel,blue,clad][(i*3+j)%5])}}
  },
  wheels({pipe},F,{w,d}){for(const [u,h,v] of [[-.35,.3,-d*.3],[-.35,.62,-d*.3],[-.35,.94,-d*.3],[.1,.3,d*.1],[.1,.62,d*.1],[0,.3,d*.38]]){pipe(F,[u,h-.15,v],[u,h+.15,v],.5,rubber,{n:12});pipe(F,[u,h-.16,v],[u,h+.16,v],.26,lid,{n:10})}},
  drums({pipe},F,{d}){for(const [u,v,t] of [[-.3,-d/2+.4,blue],[.35,-d/2+.6,blue],[-.25,.1,green],[.4,.35,red],[-.1,d/2-.45,blue]]){pipe(F,[u,0,v],[u,.92,v],.3,t,{n:12});pipe(F,[u,.44,v],[u,.48,v],.32,dark,{n:12})}},
  desk({box,pipe},F,{w,d,h}){
    box(F,0,h-.05,0,w,.08,d,wood);for(const u of [-w/2+.3,w/2-.3])box(F,u,h/2-.05,0,.5,h-.1,d-.2,steel)
    box(F,.55,h+.24,-.15,.62,.4,.05,dark);box(F,.55,h+.04,-.15,.2,.06,.2,dark);box(F,-.5,h+.01,.1,.42,.03,.3,white);box(F,-.35,h+.03,.02,.42,.03,.3,clad);pipe(F,[-.95,h,.2],[-.95,h+.13,.2],.05,red,{n:8})
  },
  // A hydraulic cart: a box on wheels with gauges and two hoses.
  cart({box,pipe},F,{w,d,h}){
    box(F,-.1,.85,0,w-.5,1,d-.1,gold);box(F,.5,1.42,0,.9,.16,d-.2,dark);for(const u of [-w/2+.5,w/2-.6])for(const v of [-d/2+.1,d/2-.1])F.wheel(u,v,.26)
    for(let i=0;i<3;i++)pipe(F,[-.9+i*.34,1.05,d/2-.06],[-.9+i*.34,1.05,d/2-.02],.13,white,{n:10});pipe(F,[w/2-.4,.4,0],[w/2,.4,0],.05,dark)
    for(const v of [-.3,.3])pipe(F,[-1.1,1.36,v],[-.4,1.44,v],.06,rubber)
  },
  // The tug that pushes the planes in.
  tug({box,pipe,bar},F,{w,d,h}){
    box(F,0,.75,0,w-.1,.7,d-.3,gold);box(F,0,1.14,-.3,w-.4,.1,d-1.4,dark);box(F,0,1.5,1.3,w-.7,.8,1.2,glass);box(F,0,h-.02,1.3,w-.6,.08,1.4,gold)
    for(const s of [-1,1])for(const v of [-1.5,1.5])pipe(F,[s*(w/2-.3),.5,v],[s*(w/2),.5,v],.5,rubber,{n:12,ends:lid})
    box(F,0,.5,-d/2+.12,w-.5,.24,.2,dark);bar(F,[.8,h,1.3],[.8,h+.2,1.3],.12,red)
  },
  bottles({pipe,box},F,{w}){for(let i=0;i<7;i++){const u=-w/2+.25+i*(w-.5)/6;pipe(F,[u,0,0],[u,1.35,0],.14,[green,steel,blue][i%3],{n:8});pipe(F,[u,1.35,0],[u,1.55,0],.1,lid,{r1:.05,n:8})}box(F,0,.95,.2,w,.06,.06,steel)}
}
function* inside(B,y0,lie){
  const K=kit(B,y0,true),{x0,x1,z0,z1,wall,mid}=hall,X0=x0+wall,X1=x1-wall,Z0=z0+wall,Z1=z1-wall
  // The floor lies on the ground as it is: everybody stands on that.
  const nx=28,nz=46,fx=i=>x0-1.9+(X1-x0+1.9)*i/nx,fz=j=>Z0+(Z1-Z0)*j/nz,on=(x,z,up=.045)=>lie(x,z)+up
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    if(late())yield
    const q=[[fx(i),fz(j)],[fx(i+1),fz(j)],[fx(i+1),fz(j+1)],[fx(i),fz(j+1)]].map(([x,z])=>[x,on(x,z),z]),m=(fz(j)+fz(j+1))/2
    K.put(q,[0,1,0],Math.abs(m-mid)<1.9&&i>1?green:epoxy,.97+.06*noise(i,j)) // green: where one may walk
  }
  // Painted on it: each plane's lane, where its nose stops, and a striped edge at the door.
  const strip=(xa,za,xb,zb,w,tint)=>{const l=Math.hypot(xb-xa,zb-za),n=Math.ceil(l/2),u=-(zb-za)/l*w/2,v=(xb-xa)/l*w/2
    for(let i=0;i<n;i++){const p=[xa+(xb-xa)*i/n,za+(zb-za)*i/n],q=[xa+(xb-xa)*(i+1)/n,za+(zb-za)*(i+1)/n];K.put([[p[0]+u,p[1]+v],[q[0]+u,q[1]+v],[q[0]-u,q[1]-v],[p[0]-u,p[1]-v]].map(([x,z])=>[x,on(x,z,.065),z]),[0,1,0],tint)}}
  for(const q of Object.values(lanes)){
    if(late())yield
    strip(x0-.5,q.z,4655,q.z,.24,gold);strip(4617.6,q.z-2,4617.6,q.z+2,.3,gold)
    for(const s of [-1,1])strip(4606,q.z+s*17.9,4655,q.z+s*17.9,.16,red)
  }
  for(const d of doors)for(let z=d.z0+.4;z<d.z1-1;z+=1.6){if(late())yield;strip(x0+1.6,z,x0+1.6,z+.8,.5,gold)}
  // The walls: grey below, white above, posts of steel between; the back one with the office behind glass.
  const side=(o,u,to,l)=>{const n=Math.round(l/4.7);K.sheet([o[0],-.2,o[1]],[u[0]*l,0,u[1]*l],[0,3.2,0],n,1,to,base);K.sheet([o[0],3,o[1]],[u[0]*l,0,u[1]*l],[0,21,0],n,5,to,clad,(i,j)=>.95+.05*noise(i,j))}
  side([X0,Z0],[1,0],[0,0,1],X1-X0);if(late())yield
  side([X0,Z1],[1,0],[0,0,-1],X1-X0);if(late())yield
  side([X1,Z0],[0,1],[-1,0,0],Z1-Z0);if(late())yield
  for(const [a,b] of [[Z0,mid],[mid,Z1]])K.put([[X1,23.8,a],[X1,23.8,b],[X1,roofOver(b)-.2,b],[X1,roofOver(a)-.2,a]],[-1,0,0],clad)
  // The front from within: the frames and what hangs over the doors.
  const top=z=>roofOver(z)-.2,front=(a,b,lo)=>{const n=Math.max(1,Math.round((b-a)/5));for(let i=0;i<n;i++){const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n;K.put([[x0+1.35,lo,p],[x0+1.35,lo,q],[x0+1.35,top(q),q],[x0+1.35,top(p),p]],[1,0,0],clad,.9)}}
  for(const [a,b] of frames){front(Math.max(a,Z0),Math.min(b,Z1),-.2);if(late())yield}
  for(const d of doors){front(d.z0,d.mid-d.slot,d.h+1.3);front(d.mid-d.slot,d.mid+d.slot,d.tail+1.3);front(d.mid+d.slot,d.z1,d.h+1.3);if(late())yield}
  const F0=K.frame(0,0)
  for(const d of doors)for(const [z,s] of [[d.z0,1],[d.z1,-1]])K.put([[x0,-.2,z],[x0+1.35,-.2,z],[x0+1.35,d.h+1.3,z],[x0,d.h+1.3,z]],[0,0,s],clad,.95)
  // Posts along the walls and the trusses they carry, each across the whole hall.
  const rows=[4606,4614.6,4623.2,4631.8,4640.4,4649,4657]
  for(const x of rows){
    for(const [z,s] of [[Z0,1],[Z1,-1]])K.box(F0,x,11.8,z+s*.25,.34,23.8,.5,steel)
    const low=20.4,high=z=>roofOver(z)-.75,n=22,at=i=>Z0+.5+(Z1-Z0-1)*i/n
    for(const [a,b] of [[Z0,mid],[mid,Z1]]){K.bar(F0,[x,high(a),a],[x,high(b),b],.26,steel);K.bar(F0,[x,low,a],[x,low,b],.24,steel)}
    for(let i=0;i<n;i++){if(late())yield;const a=at(i),b=at(i+1);K.bar(F0,i&1?[x,high(a),a]:[x,low,a],i&1?[x,low,b]:[x,high(b),b],.13,steel)}
  }
  // The deck of the roof from below, with bars along it and the small lights in it.
  for(const [a,b,s] of [[Z0,mid,-1],[mid,Z1,1]])for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    if(late())yield
    const xa=X0+(X1-X0)*i/6,xb=X0+(X1-X0)*(i+1)/6,za=a+(b-a)*j/5,zb=a+(b-a)*(j+1)/5,h=z=>roofOver(z)-.35
    K.put([[xa,h(za),za],[xb,h(za),za],[xb,h(zb),zb],[xa,h(zb),zb]],[0,-1,-s*.07],deck,.95+.06*noise(i,j))
  }
  for(let z=Z0+4;z<Z1;z+=5.85){if(late())yield;K.bar(F0,[X0,roofOver(z)-.5,z],[X1,roofOver(z)-.5,z],.14,steel)}
  for(const z of [2250,2262,2274,2294,2306,2318])for(const x of [4612,4631,4648])K.put([[x-.8,roofOver(z)-.42,z-.8],[x+.8,roofOver(z)-.42,z-.8],[x+.8,roofOver(z)-.42,z+.8],[x-.8,roofOver(z)-.42,z+.8]],[0,-1,0],sky)
  // A crane on its rails under the trusses.
  for(const z of [Z0+.9,Z1-.9])K.bar(F0,[X0,19.6,z],[X1,19.6,z],.34,gold)
  for(const x of [4651,4652.4])K.bar(F0,[x,19.9,Z0+.9],[x,19.9,Z1-.9],.5,gold)
  K.box(F0,4651.7,19.3,2294,1.8,.9,1.6,dark);K.pipe(F0,[4651.7,19,2294],[4651.7,15.4,2294],.03,dark,{n:4});K.box(F0,4651.7,15.1,2294,.3,.6,.3,gold)
  // The office: a gallery on the back wall with a stair down to the aisle.
  const O=K.frame(X1,mid);K.box(O,-1.1,3.9,0,2.2,.24,11,steel,1,true);K.box(O,-.06,5.6,0,.12,2.6,10.4,dark)
  for(let i=0;i<=8;i++)K.bar(O,[-2.15,4,-5.4+i*1.35],[-2.15,5.05,-5.4+i*1.35],.05,gold);K.bar(O,[-2.15,5.05,-5.4],[-2.15,5.05,5.4],.06,gold)
  for(const v of [-5.2,5.2])K.bar(O,[-2,0,v],[-2,3.9,v],.16,steel)
  K.box(O,-.06,1.15,-2,.14,2.3,1.1,blue);K.box(O,-.06,1.15,2.4,.14,2.3,1.1,blue)
  // What stands about.
  for(const q of things){
    if(late())yield
    const F=K.frame(q.x,q.z,q.a,on(q.x,q.z,.03));F.wheel=(u,v,r=.16)=>K.pipe(F,[u-.05,r,v],[u+.05,r,v],r,rubber,{n:8})
    draw[q.kind](K,F,q)
  }
  return B
}
let indoors=null
// The lamps' light is in its corners already: the nearest of them (hangar.js) are for who and what comes in.
const inner=()=>{
  if(indoors)return indoors
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});m.onBeforeCompile=s=>{s.fragmentShader='#define NO_NEAR_LAMPS\n'+s.fragmentShader}
  uplit(m,[1,.95,.82],'b2278');const was=m.onBeforeCompile
  m.onBeforeCompile=(s,r)=>{was.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('totalEmissiveRadiance+=litLevel*',`totalEmissiveRadiance+=max(litLevel,${DAY})*`)}
  return indoors=m
}

// By the tile that holds its middle (landmark.js).
export function* hangar(t){
  const X=hall.x0,Z=hall.mid,lowest=terrain(t,4630,Z),ground=rising((x,z)=>terrain(t,x,z)),lie=(x,z)=>ground(x,z)-lowest
  const A=builder(M,[X,Z]),B=builder(M,[X,Z]);yield* outside(A,0);yield* inside(B,0,lie)
  const [,stone]=yield* stoneLooks(),g=group(t.g,X,lowest,Z);g.name='Lennukihooldus'
  for(const [b,m,name] of [[A,stone,'Angaar'],[B,inner(),'Angaari sisemus']]){const mesh=yield* b.meshing(m,name,4);mesh.castShadow=b===A;mesh.receiveShadow=true;g.add(mesh);if(late())yield}
  // The lamps, and the office and the lower parts behind their windows.
  for(const [x,y,z] of lamps){if(late())yield;lit(g,0xfff4dc,LAMP,x-X,y,z-Z,1.9,.16,.8)}
  for(let i=0;i<6;i++)lit(g,0x51636e,ROOM,hall.x1-hall.wall-.14-X,5.6,-4.3+i*1.72,.06,1.9,1.5)
  for(let i=0;i<8;i++){lit(g,0x4b5d69,ROOM,4670.58-X,4.6,2244+i*11.6-Z,.08,1.5,3.4);lit(g,0x4b5d69,ROOM,4607+i*8.3-X,7.4,2214.42-Z,3.2,1.5,.08)}
  lit(g,0x4b5d69,ROOM,-.05,7.4,2225-Z,.1,1.6,9)
  if(late())yield
  const s=(text,x,y,z,w,h,a,bg,fg)=>{const o=sign(g,text,x-X,y,z-Z,w,h,bg,fg);o.rotation.y=a;return o}
  s(firm,X-.12,20.6,2312.5,20,2.9,-Math.PI/2,'#123440','#ffffff');s(trade,X-.12,18.2,2312.5,15,1.2,-Math.PI/2,'#123440','#cfeaf3')
  s('ENNE LENDU LOE TÖÖRIISTAD ÜLE',hall.x1-hall.wall-.06,8,Z,16,1.1,-Math.PI/2,'#1f3fae','#ffffff')
  for(const [n,q] of Object.values(lanes).entries()){
    const o=sign(g,String(n+1),4609-X,lie(4609,q.z-3)+.08,q.z-3-Z,2.4,2.8,'#a9afaf','#8a6a10');o.rotation.set(-Math.PI/2,0,-Math.PI/2) // read on the way in
  }
  for(const q of walls(ground,lowest))(q.low?t.props:t.solids).push(solidOf(q,lowest))
  ;(t.covers??=[]).push(solidOf({x:(X+hall.x1)/2,z:Z,w:hall.x1-X,d:hall.z1-hall.z0,h:lowest+hall.eave},lowest)) // no rain on the floor
}
// One of walls() as shapes.js solid() makes them; the roof is as high as it is over each point.
const solidOf=({x,z,w,d,h,a=0,base,wings,roof},y0)=>({x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a),...base===undefined?{}:{base},...wings?{wings}:{},...roof?{roofAt:(u,v)=>y0+roofOver(v)+.1}:{}})
