// B1813: the railway platforms. Each is one plane, level or evenly sloping over its whole length, RISE over the rail
// heads, with a ramp at its ends and stairs down its back where there is room. The track beside it lies on the same slope
// (a 'yard' line of grades.js), so the height over the rails is the same all along. The server works it out once
// (server/platforms.mjs) for every tile the platform touches, so whoever stands on it, a neighbour's tile or another
// player's, has one height. Pure: heights here are metres above sea; decksOf() turns them into the game's.
import {tracks as lines} from './trains-data.js'

export const RISE=.55 // over the rail head: the low platform of the Estonian lines (EVS, 550 mm)
export const HEAD=.069 // the rail head over the track bed (streets.js rail())
export const DEEP=2.1,EDGE=1.62,STEP=2 // half depth behind the stop, the edge from the track's middle, metres between edge points
export const RAMP=7.4,STAIR={w:2.4,d:1.24,n:3} // 1:12; three treads between the platform and the ground
const NARROW=1.05 // an island between two tracks 4.4 m apart; anything less is no platform
const drop=RISE+HEAD

// How far the platform can run along the stop's heading before the mapped track bends more than 0.7 m away from it (B908).
// want is the mapped platform length; 16 m is the least.
const offTrack=(rails,u,v)=>{
  let best=Infinity
  for(const line of rails)for(let k=1;k<line.length;k++){
    const [m,n]=line[k-1],[p,q]=line[k],dx=p-m,dz=q-n,f=Math.max(0,Math.min(1,((u-m)*dx+(v-n)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(m+f*dx-u,n+f*dz-v))
  }
  return best
}
export function reach(rails,{x,z,a},want){
  const tx=x-3.6*Math.sin(a),tz=z-3.6*Math.cos(a),c=Math.cos(a),s=Math.sin(a)
  for(let L=Math.min(Math.round(want),120);L>16;L-=4){
    let ok=true
    for(let d=-L/2;d<=L/2&&ok;d+=2)ok=offTrack(rails,tx+d*c,tz-d*s)<.7
    if(ok)return L
  }
  return 16
}
export const toWorld=({x,z,a},u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
// B1982: every height asked for near a station goes through all of its platforms, which lie the same way: one turn is kept.
let turned=NaN,cosine=1,sine=0
export const toLocal=({x,z,a},X,Z)=>{if(a!==turned){turned=a;cosine=Math.cos(a);sine=Math.sin(a)}const dx=X-x,dz=Z-z;return [dx*cosine-dz*sine,dx*sine+dz*cosine]}

// Balti jaam in its station frame (balta.js frames.jaam): tracks 3 to 9 and the platforms between them [u0,u1,v0,v1], as
// in OpenStreetMap.
export const jaam={x:157,z:-166,a:.5795}
export const platforms=[[-110,40,-27.5,-21.1],[-110,40,-37.6,-31],[-110,40,-47.1,-40.4],[-110,40,-57,-48.6],[-110,46,-66.2,-58.2],[-74,1,-76,-70]]
// B1391: how much of a platform is left between u0 and u1 when the trains on both sides have their room, or null.
const ways=lines.map(({in:l})=>Array.from({length:l.length/2},(_,i)=>toLocal(jaam,l[i*2],l[i*2+1])))
const trackAt=(l,u)=>{
  for(let i=1;i<l.length;i++){const p=l[i-1],q=l[i],a=p[0],b=p[1],c=q[0],d=q[1];if((a-u)*(c-u)<=0&&a!==c)return b+(d-b)*(u-a)/(c-a)}
}
export function between(u0,u1,v0,v1,room=EDGE){
  const mid=(v0+v1)/2
  for(const l of ways)for(let k=0;k<=4;k++){
    const v=trackAt(l,u0+(u1-u0)*k/4)
    if(v===undefined)continue
    if(v<mid)v0=Math.max(v0,v+room);else v1=Math.min(v1,v-room)
  }
  return v1-v0>2?[v0,v1]:null
}

// The evenly sloping line h+k*u nearest to the heights of the bed: list of [u, height].
export function fit(list){
  const n=list.length,mu=list.reduce((s,q)=>s+q[0],0)/n,mh=list.reduce((s,q)=>s+q[1],0)/n
  let top=0,low=0;for(const [u,h] of list){top+=(u-mu)*(h-mh);low+=(u-mu)**2}
  const k=low>1?top/low:0
  return {k,h:mh-k*mu}
}
// Where the shelter stands along a platform: a quarter of its length past the stop, within the platform.
export const shelterAt=d=>Math.min(d.u1-3.4,Math.max(4.6,(d.u1-d.u0)/4))
// A platform's plan at a stop: its near edge follows the track. rails: the lines round it; free(x,z,r) whether nothing
// (track, street, house) is within r metres of a point. line: {h,k} the bed's height along u.
// far: DEEP behind the stop, or less where another track runs behind the platform (an island between two tracks): then it
// has a safety line on that side too, and ends where there is no room for people between the two. doors: a station house's
// doors {u,v,w} right behind it, each with a flight of its own. B2160: stop.deep instead of DEEP for an island as wide as
// the room between its two tracks, so the trains of both stand at its edges.
export function plan(stop,L,rails,line,free,doors=[]){
  const {x,z,a,deep=DEEP}=stop,n=Math.round(L/STEP),local=rails.map(l=>l.map(([X,Z])=>toLocal(stop,X,Z))),behind=(u,v0)=>{
    let v=deep+EDGE
    for(const l of local)for(let k=1;k<l.length;k++){const n=l[k-1],m=l[k],p=n[0],q=n[1],r=m[0],s=m[1];if((p-u)*(r-u)<=0&&p!==r){const w=q+(s-q)*(u-p)/(r-p);if(w>v0&&w<v)v=w}}
    return v-EDGE
  }
  let near=[],far=[]
  for(let i=0;i<=n;i++){
    // The track beside this point: from 3.6 m before the stop's line up to .7 m either way.
    const u=-L/2+L*i/n;let v=-3.6,best=Infinity
    for(let w=-4.4;w<=-2.8;w+=.05){const d=offTrack(rails,...toWorld(stop,u,w));if(d<best){best=d;v=w}}
    near.push(+(v+EDGE).toFixed(3));far.push(+behind(u,v+.6).toFixed(3))
  }
  let from=n>>1,to=from;while(from>0&&far[from-1]-near[from-1]>=NARROW)from--;while(to<n&&far[to+1]-near[to+1]>=NARROW)to++
  const u0=-L/2+L*from/n,u1=-L/2+L*to/n;near=near.slice(from,to+1);far=far.slice(from,to+1)
  const deck={id:stop.name,x,z,a,u0,u1,h:+(line.h+drop).toFixed(3),k:+line.k.toFixed(5),near,far,ramps:[],stairs:[],sides:far.some(v=>v<deep)?[-1,1]:[-1]}
  const clear=(u0,u1,v0,v1)=>{for(let u=u0;u<=u1+1e-6;u+=Math.min(1,(u1-u0)/2))for(let v=v0;v<=v1+1e-6;v+=(v1-v0)/2)if(!free(...toWorld(stop,u,v)))return false;return true}
  for(const s of [-1,1]){
    // The longest and widest ramp that fits; no ramp steeper than 1:8, else steps down the end.
    const e=s<0?u0:u1,v0=(s<0?near[0]:near.at(-1))+.3,F=(s<0?far[0]:far.at(-1))-(deck.sides[1]?.3:0),m=(v0+F)/2
    const ways=[RAMP,5].flatMap(l=>[[v0,F],[F-2,F],[F-1.5,F],[v0,v0+1.5],[m-.7,m+.7],[m-.6,m+.6],[v0-.2,F+.2]].filter(([a,b])=>a>=v0-.21&&b<=F+.21&&b-a>.9).map(([v,w])=>({u0:Math.min(e,e+s*l),u1:Math.max(e,e+s*l),v0:+v.toFixed(3),v1:+w.toFixed(3),s})))
    const ramp=ways.find(r=>clear(r.u0+(s<0?0:.1),r.u1-(s<0?.1:0),r.v0,r.v1))
    if(ramp){deck.ramps.push(ramp);continue}
    const r={u0:Math.min(e,e+s*STAIR.d),u1:Math.max(e,e+s*STAIR.d),v0:Math.max(v0,F-2),v1:F,su:s,sv:0}
    if(clear(r.u0,r.u1,r.v0,r.v1))deck.stairs.push(r)
  }
  // Stairs down the back: one either side of the shelter (rail.js station()), the nearest free place to a quarter's way.
  const shelter=shelterAt(deck)
  for(const q of doors)deck.stairs.push({u0:q.u-q.w/2,u1:q.u+q.w/2,v0:deep,v1:q.v,su:0,sv:1})
  for(const s of L>=36?[-1,1]:[-1])for(const at of [0,3,-3,6,-6,9,-9,12,-12].map(d=>s*L/4+(s>0?9:0)+d)){
    const r={u0:at-STAIR.w/2,u1:at+STAIR.w/2,v0:deep,v1:deep+STAIR.d,su:0,sv:1}
    if(r.u0<u0+2.2||r.u1>u1-2.2||far.some((v,i)=>v<deep&&u0+(u1-u0)*i/(far.length-1)>r.u0-2&&u0+(u1-u0)*i/(far.length-1)<r.u1+2)||r.u1>shelter-3.6&&r.u0<shelter+3.6||deck.stairs.some(q=>q.sv&&Math.abs((q.u0+q.u1)/2-at)<8))continue
    if(clear(r.u0,r.u1,r.v0+.4,r.v1+.5)){deck.stairs.push(r);break}
  }
  return deck
}
// The platforms of Balti jaam, all on one plane: line is the bed's along the station's u. They end in ramps: towards the
// buffers at the head concourse, and at the far end where the tracks leave room.
export function baltiDecks(line){
  return platforms.map(([u0,u1,v0,v1],i)=>{
    const n=Math.round((u1-u0)/STEP),near=[],far=[]
    let from=0,to=n
    for(let k=0;k<=n;k++){const u=u0+(u1-u0)*k/n,e=between(u,u,v0,v1);if(!e){if(k<n/2)from=k+1;else to=Math.min(to,k-1)}near.push(e?.[0]??v0);far.push(e?.[1]??v1)}
    const step=(u1-u0)/n,d={id:'Balti '+(i+1),...jaam,u0:u0+from*step,u1:u0+to*step,h:line.h+drop,k:line.k,near:near.slice(from,to+1).map(v=>+v.toFixed(3)),far:far.slice(from,to+1).map(v=>+v.toFixed(3)),ramps:[],stairs:[],sides:[-1,1]}
    for(const s of [-1,1]){
      const e=s<0?d.u0:d.u1,q=between(Math.min(e,e+s*RAMP),Math.max(e,e+s*RAMP),v0,v1),v=[(s<0?d.near[0]:d.near.at(-1)),(s<0?d.far[0]:d.far.at(-1))]
      if(!q)continue
      const v0r=Math.max(q[0],v[0])+.3,v1r=Math.min(q[1],v[1])-.3
      if(v1r-v0r>=1.4)d.ramps.push({u0:Math.min(e,e+s*RAMP),u1:Math.max(e,e+s*RAMP),v0:v0r,v1:v1r,s})
    }
    return d
  })
}
// The ground and the tracks beside a platform made even with it: a grades.js line [[x,z,H],[x,z,H]] with the bed's height.
export const ease=26
export function yard(id,frame,line,u0,u1,v0,v1){
  const v=(v0+v1)/2,p=u=>{const [x,z]=toWorld(frame,u,v);return [+x.toFixed(2),+z.toFixed(2),+(line.h+line.k*u).toFixed(3)]}
  return {kind:'yard',id:'yard-'+id,width:+(v1-v0).toFixed(2),blend:ease,line:[p(u0-ease),p(u1+ease)]}
}

// In the game: the decks with their heights over the game's zero.
// Without an elevation grid (datum null) the ground is level at 0 and so is the platform.
export const decksOf=(list,datum)=>(list||[]).map(d=>datum===null?{...d,y:drop,k:0}:{...d,y:d.h-datum})
// B2160: a platform's plane {h,k} along another frame beside it: the two platforms of a halt lie on one, so do their tracks.
export function planeIn(from,line,to){const [u]=toLocal(from,to.x,to.z);return {h:line.h+line.k*u,k:line.k*Math.cos(from.a-to.a)}}
export const topAt=(d,u)=>d.y+d.k*u
export const groundAt=(d,u)=>topAt(d,u)-drop
const along=(d,list,u)=>{const f=Math.max(0,Math.min(1,(u-d.u0)/(d.u1-d.u0)))*(list.length-1),i=Math.min(list.length-2,Math.floor(f));return list[i]+(list[i+1]-list[i])*(f-i)}
export const nearAt=(d,u)=>along(d,d.near,u),farAt=(d,u)=>along(d,d.far,u)
// A ramp's height at u: from the platform's end down to the ground's, with a 2 cm lip.
export function rampAt(d,r,u){
  const e=r.s<0?r.u1:r.u0,f=Math.max(0,Math.min(1,Math.abs(u-e)/(r.u1-r.u0)))
  return topAt(d,u)-(drop-.02)*f
}
// The tread of a flight at (u,v): n of them, each a riser lower than the last.
export function stairAt(d,q,u,v){
  const f=q.sv?(v-q.v0)/(q.v1-q.v0):(q.su>0?u-q.u0:q.u1-u)/(q.u1-q.u0)
  return topAt(d,u)-drop*(1+Math.min(STAIR.n-1,Math.max(0,Math.floor(f*STAIR.n))))/(STAIR.n+1)
}
// The platform, ramp or stair under (x,z) of one deck, or null.
export function standAt(d,x,z){
  // B1982: toLocal() without its pair: this is asked for the ground under everybody about a station.
  if(d.a!==turned){turned=d.a;cosine=Math.cos(d.a);sine=Math.sin(d.a)}
  const dx=x-d.x,dz=z-d.z,u=dx*cosine-dz*sine
  if(u<d.u0-RAMP-1||u>d.u1+RAMP+1)return null
  const v=dx*sine+dz*cosine
  if(u>=d.u0&&u<=d.u1&&v>=nearAt(d,u)&&v<=farAt(d,u))return topAt(d,u)
  for(let i=0;i<d.ramps.length;i++){const r=d.ramps[i];if(u>=r.u0&&u<=r.u1&&v>=r.v0&&v<=r.v1)return rampAt(d,r,u)}
  for(let i=0;i<d.stairs.length;i++){const q=d.stairs[i];if(u>=q.u0&&u<=q.u1&&v>=q.v0&&v<=q.v1)return stairAt(d,q,u,v)}
  return null
}
// Where someone walking by the clock (train-folk.js, transit-folk.js) really is: {x,z,y} on the platform's plane, also in
// the gap to the train's door, and kept on it behind (hold: true, or B1840 a door {x,z} of the train they
// use, which may stand at the far edge); null off its length.
export function walkOn(decks,x,z,hold=false){
  for(const d of decks||[]){
    const [u,v]=toLocal(d,x,z);if(u<d.u0||u>d.u1)continue
    const a=nearAt(d,u),b=farAt(d,u),back=hold&&hold!==true&&toLocal(d,hold.x,hold.z)[1]>(a+b)/2;if(v<a-(back?7:2.2)||v>b+(hold&&!back?7:2.2))continue
    const w=!hold?v:back?Math.max(v,a+.35):Math.min(v,b-.35),q=w===v?[x,z]:toWorld(d,u,w);return {x:q[0],z:q[1],y:topAt(d,u)}
  }
  return null
}
// The highest of a tile's decks under a point, or null (streets.js footing()).
export function deckHeight(decks,x,z){
  let best=null
  if(decks)for(let i=0;i<decks.length;i++){const h=standAt(decks[i],x,z);if(h!=null&&(best==null||h>best))best=h}
  return best
}
