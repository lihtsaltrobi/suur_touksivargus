// B1800: the cows, sheep and horses on the meadows and fields of the country, as pure numbers (tests/herd-rules.test.mjs). A herd's
// place, kind and size come from a hash of its tile and the shared land cover, what each animal does from the shared clock, so
// everybody sees the same ones do the same. herds.js draws them. Metres and seconds; an animal looks along (-sin a, -cos a).
import {headingOf} from './facing.js'
import {classAt,MEADOW,FIELD,OPEN} from './landcover-rules.js'

export const TILE=300,HALF=150
export const kinds={
  lehm:{name:'lehmad',least:5,most:11,room:4.2,pace:.75,run:3.6,stride:1.25,wander:2.4,graze:.62,lieDay:.18,lieNight:.5,height:1.35},
  lammas:{name:'lambad',least:8,most:18,room:2.3,pace:.8,run:4.2,stride:.72,wander:1.8,graze:.72,lieDay:.10,lieNight:.85,height:.95},
  hobune:{name:'hobused',least:3,most:7,room:5,pace:1.2,run:6.4,stride:1.4,wander:3.2,graze:.68,lieDay:.02,lieNight:.45,height:1.5}
}
// A fixed number in [0,1) for whole numbers.
export function hash(a,b,k=0,j=0){
  let h=Math.imul(a|0,0x27d4eb2d)^Math.imul(b|0,0x165667b1)^Math.imul(k|0,0x9e3779b1)^Math.imul(j|0,0x5bd1e995)
  h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);h^=h>>>16
  return (h>>>0)/4294967296
}
export const share=.34 // of the tiles that have room for one
export const townHouses=14 // more houses on a tile than this is a village or a town
const good=c=>c===MEADOW||c===FIELD||c===OPEN
// Riding farms, where the horses are for riding: three of a herd are saddled. Real places of the official register (server/places.json.gz) and the
// riding centre at Niitvälja; the herd stands on open land within `about` metres, never in the yard itself.
export const stables=[{name:'Niitvälja',x:-23544,z:16536},{name:'Arma ratsatalu',x:92805,z:-14314},{name:'Kuusekännu ratsatalu',x:68318,z:-1888},{name:'Tori hobusekasvandus',x:5764,z:106656}]
export const about=420
export const stableAt=(tx,tz)=>stables.find(s=>Math.abs(s.x-tx)<about&&Math.abs(s.z-tz)<about)
// Whether a circle of r round x,z is all open farm land: its middle a meadow or a field, no wood, water, yard, bog or park in it.
export function open(cover,x0,z0,x,z,r){
  const mid=classAt(cover,x0,z0,x,z)
  if(mid!==MEADOW&&mid!==FIELD)return false
  for(const k of [.5,1])for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!good(classAt(cover,x0,z0,x+Math.cos(a)*r*k,z+Math.sin(a)*r*k)))return false}
  return true
}
// The herd of the tile about tx,tz or null. cover: its land cover grid; houses: how many stand on it; free(x,z,r): whether no road,
// rail, house, water or built ground comes within r of a place.
export function herdAt(tx,tz,cover,houses,free){
  const i=Math.round(tx/TILE),j=Math.round(tz/TILE)
  const stable=stableAt(tx,tz)
  if(!cover||!stable&&(houses>townHouses||hash(i,j,1)>=share))return null
  const s=stock(i,j,stable)
  for(let t=0;t<(stable?60:tries);t++){
    const [x,z]=trial(i,j,tx,tz,s.r,t)
    if(open(cover,tx-HALF,tz-HALF,x,z,s.r+3)&&free(x,z,s.r+4))return herd(i,j,x,z,s,stable)
  }
  return null
}
const tries=14
function stock(i,j,stable){
  const roll=hash(i,j,2),kind=stable?'hobune':roll<.42?'lehm':roll<.72?'lammas':'hobune',k=kinds[kind]
  const n=k.least+Math.floor(hash(i,j,3)*(k.most-k.least+1))
  return {kind,n,fence:hash(i,j,4)<.62,r:Math.round((k.room*Math.sqrt(n)*.62+5+4*hash(i,j,5))*10)/10}
}
function trial(i,j,tx,tz,r,t){const reach=HALF-r-6;return [tx+(hash(i,j,10,t)*2-1)*reach,tz+(hash(i,j,11,t)*2-1)*reach]}
const herd=(i,j,x,z,{kind,n,fence,r},stable)=>({id:i+':'+j,i,j,x:Math.round(x*10)/10,z:Math.round(z*10)/10,r,kind,n,fence,gate:Math.floor(hash(i,j,6)*sides(r)),saddles:kind!=='hobune'?0:stable?Math.min(3,n):1+(hash(i,j,7)<.4)})
// B2206: the herd a page says stands on tile i,j at x,z, or null when these rules never put one there. The server has no land cover
// or roads at hand, so it cannot tell which of the tile's few places it is; it knows that it is one of them.
export function herdKnown(i,j,x,z){
  if(!Number.isInteger(i)||!Number.isInteger(j)||stableAt(i*TILE,j*TILE)||hash(i,j,1)>=share)return null
  const s=stock(i,j,false)
  for(let t=0;t<tries;t++){const [u,v]=trial(i,j,i*TILE,j*TILE,s.r,t),h=herd(i,j,u,v,s,false);if(h.x===x&&h.z===z)return h}
  return null
}
// ---- The fence: posts on a circle, rails between them, open at the gate.
export const sides=r=>Math.max(8,Math.round(2*Math.PI*r/4.5))
export function panels(h){
  const n=sides(h.r),out=[],at=k=>[h.x+Math.cos(2*Math.PI*k/n)*h.r,h.z+Math.sin(2*Math.PI*k/n)*h.r]
  for(let k=0;k<n;k++)if(k!==h.gate){const [x0,z0]=at(k),[x1,z1]=at(k+1);out.push({x0,z0,x1,z1,x:(x0+x1)/2,z:(z0+z1)/2,len:Math.hypot(x1-x0,z1-z0),a:Math.atan2(x1-x0,z1-z0)})}
  return out
}
export const gateOf=h=>{const a=2*Math.PI*(h.gate+.5)/sides(h.r);return {x:h.x+Math.cos(a)*h.r,z:h.z+Math.sin(a)*h.r,a}}

// ---- What an animal does. Its time is cut into spells; at the start of each it walks to the spell's place, then grazes, stands or lies.
export const spell=44
const golden=2.399963
export function place(h,i,s,out){
  const k=kinds[h.kind],a=i*golden+hash(h.i,h.j,20)*7,d=(h.r-2.6)*Math.sqrt((i+.5)/h.n),w=k.wander*hash(h.i^i*31,h.j,21,s),b=hash(h.i^i*31,h.j,22,s)*2*Math.PI
  let x=Math.cos(a)*d+Math.cos(b)*w,z=Math.sin(a)*d+Math.sin(b)*w
  const l=Math.hypot(x,z),most=h.r-1.6;if(l>most){x*=most/l;z*=most/l}
  out.x=h.x+x;out.z=h.z+z;return out
}
// B2206: at night a cow keeps to one place, lying or asleep on its feet, for as many spells as this.
export const rest=12
const settled=(h,night)=>night&&h.kind==='lehm'
export function doing(h,i,s,night){
  const k=kinds[h.kind],u=hash(h.i^i*31,h.j,23,settled(h,night)?Math.floor(s/rest)*rest:s)
  if(night)return u<k.lieNight?'lie':'stand'
  return u<k.lieDay?'lie':u<k.lieDay+k.graze?'graze':'stand'
}
const from={x:0,z:0},to={x:0,z:0},before={x:0,z:0}
const lying=(h,i,s,night)=>{const dark=night(s*spell);return settled(h,dark)||doing(h,i,s,dark)==='lie'}
// Where a spell is spent: one who lies on from the spell before stays where it lay, up to twelve of them.
function spot(h,i,s,night,out){
  let k=s
  while(k%rest&&lying(h,i,k,night)&&lying(h,i,k-1,night))k--
  return place(h,i,k,out)
}
// Fills out {x,z,a,does,way,v} for animal i of herd h at t seconds; night(t): whether it is night then; way: metres walked, for the legs.
export function animal(h,i,t,night,out){
  const k=kinds[h.kind],late=hash(h.i,h.j,24,i)*spell,s=Math.floor((t-late)/spell),u=(t-late)-s*spell
  spot(h,i,s-1,night,from);spot(h,i,s,night,to)
  const dx=to.x-from.x,dz=to.z-from.z,l=Math.hypot(dx,dz)
  if(l>.3)out.a=headingOf(dx,dz)
  else{spot(h,i,s-2,night,before);const bx=from.x-before.x,bz=from.z-before.z;out.a=Math.hypot(bx,bz)>.3?headingOf(bx,bz):hash(h.i,h.j,25,i)*2*Math.PI}
  out.v=0;out.way=0;out.x=to.x;out.z=to.z
  if(l>.05&&u*k.pace<l){const f=u*k.pace/l;out.x=from.x+dx*f;out.z=from.z+dz*f;out.does='walk';out.v=k.pace;out.way=f*l}
  else{
    out.does=doing(h,i,s,night(s*spell))
    // Now and then a grazing one looks up.
    if(out.does==='graze'&&hash(h.i^i,h.j,26,Math.floor(t/7))<.16)out.does='stand'
  }
  return out
}

// ---- B2206: how deep a cow sleeps on its feet: 0 awake .. 1 like a log, for animal i of herd h at t seconds; night as above. By
// night most of them, by day now and then one, and lightly. Asked a few times a second, not in every picture.
export function sleep(h,i,t,night){
  if(h.kind!=='lehm')return 0
  const late=hash(h.i,h.j,24,i)*spell,s=Math.floor((t-late)/spell),u=t-late-s*spell,dark=night(s*spell)
  if(doing(h,i,s,dark)!=='stand')return 0
  if(!dark){
    if(hash(h.i^i*31,h.j,27,s)<.6)return 0
    return (.12+.23*hash(h.i^i*31,h.j,28,s))*ramp((u-9)/6)*ramp((spell-1-u)/3)
  }
  let k=s;while(k%rest&&night((k-1)*spell))k--
  const b=Math.floor(s/rest),luck=hash(h.i^i*31,h.j,27,b*rest)
  if(luck<.14)return 0 // one keeps watch
  return Math.min(1,(.42+.62*hash(h.i^i*31,h.j,28,b*rest))*(.86+.14*Math.sin(t/11+i*2.1)))*ramp((t-late-k*spell-9)/8)
}
const ramp=v=>Math.max(0,Math.min(1,v))

// ---- Fright: what makes one step aside or run (metres), as animal-fear-rules.js has it for the street animals.
export const scares={walk:2.6,fast:7,car:11,horse:3.2},louds={shot:70,blast:110,horn:26,fight:9}
export const dread={shy:1.6,calm:3.5} // seconds it runs on after a scare; after it stands before going back
// An animal pushed off its place: q {x,z: how far off, vx,vz, until}; what frightens it at fx,fz, its own place at x,z.
export function flee(q,x,z,fx,fz,run,now){
  let dx=x+q.x-fx,dz=z+q.z-fz;const l=Math.hypot(dx,dz)
  if(l<.01){dx=1;dz=0}else{dx/=l;dz/=l}
  q.vx=dx*run;q.vz=dz*run;q.until=now+dread.shy;return q
}
// Moves it on; h: its herd (inside a fence it stays inside). Returns whether it is still off its place.
export function settle(q,h,x,z,now,dt,pace){
  if(now<q.until){q.x+=q.vx*dt;q.z+=q.vz*dt}
  else if(now>q.until+dread.calm){
    const l=Math.hypot(q.x,q.z),step=pace*dt
    if(l<=step){q.x=q.z=q.vx=q.vz=0;return false}
    q.vx=-q.x/l*pace;q.vz=-q.z/l*pace;q.x+=q.vx*dt;q.z+=q.vz*dt
  }else q.vx=q.vz=0
  const most=h.fence?h.r-1.2:h.r+14,ox=x+q.x-h.x,oz=z+q.z-h.z,d=Math.hypot(ox,oz)
  if(d>most){q.x=h.x+ox*most/d-x;q.z=h.z+oz*most/d-z}
  return true
}
