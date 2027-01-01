// B2378: the lighthouses of Hiiumaa one can go up: a door at the foot, a winding stair round a column inside, a landing under the lantern and the gallery outside. Where
// each stands is island-place.js; here is what carries a foot in them and where one cannot go. Pure. Drawn by lighthouse-art.js, walked by lighthouse.js.
// A tower's own frame: v out of its door, u to the right of who stands before it, both turned by a; an angle q points to (sin q, cos q) of it. Heights over its floor.
import {lights} from './island-place.js'
import {TILE,at,local} from './place-lots.js'

export const STAIR={rise:4.4,column:.36,wall:1.78,near:.74,far:1.38,treads:24,start:.62,land:.42,half:.46}
const S=STAIR,TURN=2*Math.PI
// stairs: steps before the door; hull: how far the wall reaches at the foot; way: the length of the way in from the middle; lamp: the half width of the lantern's house; rim: that of the gallery; square: both as of a square.
const more={
  kopu:{hull:4,way:12.3,lamp:2.05,rim:4.15,square:true,stairs:{run:1.8,drop:1.05,half:1.3}},
  ristna:{hull:3.2,way:3.5,lamp:1.95,rim:3.25},
  tahkuna:{hull:3.6,way:3.9,lamp:1.95,rim:3.3}
}
export const towers=lights.filter(l=>more[l.id]).map(l=>({...l,...more[l.id],a:l.a??0,turns:l.h/S.rise}))
export const towerOf=id=>towers.find(w=>w.id===id)||null
const cell=v=>Math.round(v/TILE)
export const towersAt=(x,z)=>{const l=towers.filter(w=>Math.abs(w.x-x)<TILE/2+w.way+1&&Math.abs(w.z-z)<TILE/2+w.way+1);return l.length?l:null}
export const owner=(t,w)=>cell(w.x)*TILE===t.x&&cell(w.z)*TILE===t.z
export const reach=(w,u,v)=>w.square?Math.max(Math.abs(u),Math.abs(v)):Math.hypot(u,v)
// How far along the stair the direction of u,v lies, 0..1 of a turn from where it begins.
export const along=(u,v)=>{const t=(Math.atan2(u,v)-S.start)/TURN;return t-Math.floor(t)}
// The way out to the gallery leaves the middle of the landing.
export const gate=w=>S.start+TURN*(w.turns+S.land/2)
// The lamp, over the floor, on the column; and where one stands beside it on the landing, looking out of the gate.
export const LAMP_UP=2.35
export const lampOf=(w,base)=>({x:w.x,y:base+w.h+LAMP_UP,z:w.z})
export const besideLamp=w=>{const q=gate(w)-.5;return {...at(w,Math.sin(q)*1.15,Math.cos(q)*1.15),y:w.h,a:w.a+gate(w)+Math.PI}}
// What carries one at u,v, lowest first; way(v): the floor of the way in.
export function heights(w,u,v,out=[]){
  out.length=0;const r=Math.hypot(u,v),R=reach(w,u,v)
  if(r<S.wall){out.push(0);const f=along(u,v);for(let k=0;k+f<=w.turns+S.land;k++)out.push(Math.min(w.h,(k+f)*S.rise))}
  else if(Math.abs(u)<S.half+.3&&v>0&&v<w.way)out.push(0)
  else if(w.stairs&&Math.abs(u)<w.stairs.half&&v>=w.way&&v<w.way+w.stairs.run)out.push(-w.stairs.drop*(v-w.way)/w.stairs.run)
  if(r>1.5&&R<=w.rim+.1)out.push(w.h)
  return out
}
const some=[]
// The floor under feet at y (over the tower's floor), or null where the tower carries nobody. y null: who asks means the ground.
export function carries(w,u,v,y,up=.6){
  if(y==null)return null
  let best=null;for(const h of heights(w,u,v,some))if(h<=y+up&&(best===null||h>best))best=h
  return best
}
const clampTo=(r,a,b)=>Math.max(a,Math.min(b,r))
// Where one that has gone to u,v at height y may stand: [u, v], or null when the tower has no say there.
export function keep(w,u,v,y,out=[0,0]){
  const r=Math.hypot(u,v)||1e-6,R=reach(w,u,v),top=y>w.h-.7
  if(y<-1.5||y>w.h+3.2)return null
  if(top?R>w.rim+1.2:y>.9?r>2.3:!(r<S.wall+.2||Math.abs(u)<1.1&&v>0&&v<w.way-.25))return null
  let d=Infinity;const take=(a,b)=>{const e=Math.hypot(a-u,b-v);if(e<d){d=e;out[0]=a;out[1]=b}}
  // The stair; on the landing one does not step past its end.
  {let q=Math.atan2(u,v);const k=clampTo(r,S.near,S.far);if(top&&y>w.h-.3){const on=along(u,v)-(w.turns-Math.floor(w.turns)),f=on-Math.floor(on);if(f>S.land-.03&&f<.72)q+=(S.land-.03-f)*TURN}take(Math.sin(q)*k,Math.cos(q)*k)}
  // A way through a wall: the door below, the gate to the gallery above.
  const way=(q,to)=>{const s=Math.sin(q),c=Math.cos(q),l=clampTo(u*s+v*c,S.near,to),o=clampTo(u*c-v*s,-S.half,S.half);take(s*l+c*o,c*l-s*o)}
  if(y<=.9)way(0,w.way+1)
  if(top){
    way(gate(w),w.lamp+.6)
    if(r>1.5){
      const a=w.lamp+.32,b=w.rim-.32;if(!w.square){const k=clampTo(r,a,b);take(u/r*k,v/r*k)}
      else if(R<a){if(Math.abs(u)>Math.abs(v))take(Math.sign(u||1)*a,v);else take(u,Math.sign(v||1)*a)}else take(clampTo(u,-b,b),clampTo(v,-b,b))
    }
  }
  return out
}
// Where one is: 'out', 'stair' (also the way in), 'landing' or 'gallery'.
export function where(w,u,v,y){
  const r=Math.hypot(u,v);if(y<-1.5||y>w.h+4)return 'out'
  if(y>w.h-.7)return r<1.62?'landing':reach(w,u,v)<w.rim+.3?'gallery':'out'
  return r<S.wall+.1||y<1.2&&Math.abs(u)<S.half+.15&&v>0&&v<w.way-.6?'stair':'out'
}
// What stops everybody at its foot, [u, v, wide (u), deep (v), top, turn] in its frame: the wall with a gap at the door.
export function walls(w){
  const o=[],gap=S.half+.24
  if(w.id==='kopu'){
    const b=w.hull,e=[11.4,2.7]
    for(const s of [-1,1]){o.push([s*(b+1.85)/2,0,b-1.85,b*2,w.h,0],[s*(e[0]+b)/2,0,e[0]-b,e[1]*2,6,0],[s*(gap+e[1])/2,(e[0]+1.85)/2,e[1]-gap,e[0]-1.85,6,0],[s*(gap+b)/2,(b+1.85)/2,b-gap,b-1.85,w.h,0])}
    o.push([0,-(b+1.85)/2,b*2,b-1.85,w.h,0],[0,-(e[0]+b)/2,e[1]*2,e[0]-b,6,0]);return o
  }
  const n=14,m=(w.hull+1.85)/2
  for(let i=2;i<n-1;i++){const q=i*TURN/n;o.push([Math.sin(q)*m,Math.cos(q)*m,2*w.hull*Math.tan(Math.PI/n)+.05,w.hull-1.85,w.h,q])}
  // The jambs beside the door stand square to it: turned with the wall their corners would reach into the way.
  for(const s of [-1,1])o.push([s*1.3,(w.hull+1.72)/2,1.1,w.hull-1.72,w.h,0])
  return o
}
export {at,local}
// The floor of a tower over the sea: over the highest ground round its foot; Kõpu stands in a slope of its own mound, so there the middle counts.
export function floorOf(w,ground){
  if(w.id==='kopu')return ground(w.x,w.z)+.12
  let y=-Infinity;for(let i=0;i<8;i++){const q=i*TURN/8;y=Math.max(y,ground(w.x+Math.sin(q)*w.hull,w.z+Math.cos(q)*w.hull))}return y+.12
}
// What a tile's towers carry at x,z, over the ground h; y: the height of who asks.
export function towerHeight(t,x,z,y,h,ground){
  if(y==null||y===-Infinity)return h
  for(const w of t.beacons){
    if(Math.abs(w.x-x)>w.way+2||Math.abs(w.z-z)>w.way+2)continue
    const all=t.beaconFloors??={};if(all.of!==t.grid){t.beaconFloors={of:t.grid};return towerHeight(t,x,z,y,h,ground)}
    const base=all[w.id]??=floorOf(w,ground),[u,v]=local(w,x,z),got=carries(w,u,v,y-base);if(got!==null)return v>S.wall&&got<=0?Math.max(h,base+got):base+got
  }
  return h
}
// How far the camera may stand back from one at u,v looking back along du,dv (per metre), so that it neither leaves the stair nor enters the lantern's house.
export function arm(w,u,v,y,du,dv,far=5){
  const top=y>w.h-.7,g=gate(w),s=Math.sin(g),c=Math.cos(g)
  const free=(a,b)=>{const r=Math.hypot(a,b);if(r<S.column+.12)return false;if(r<1.4)return true;if(!top)return Math.abs(a)<.4&&b>0;return reach(w,a,b)>w.lamp+.2||Math.abs(a*c-b*s)<.4&&a*s+b*c>0}
  let d=0;while(d<far&&free(u+du*(d+.1),v+dv*(d+.1)))d+=.1
  return Math.max(.24,d-.05)
}
