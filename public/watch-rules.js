// B2103: what the books of what one has seen have in common, birds (birds-rules.js) and beasts (beasts-rules.js) alike: who is about
// when, how a place's animals share its ground, how shy they are, and when one counts as seen. Pure, for the page, the server and the tests.
import {project} from './projection.js'

export const all=['spring','summer','autumn','winter'],warm=['spring','summer'],mild=['spring','summer','autumn']
// at: [kind, longitude, latitude, how far round it they move].
export const placed=at=>at.map(([kind,lon,lat,r],i)=>{const [x,z]=project([lon,lat]);return {id:kind+i,i,kind,x,z,r}})
// B2321: the birds or beasts of the trails (hike-list.js), each at a number of its own that no new place before it moves: the sightings are kept by id.
export const onTrails=(files,what)=>files.flatMap((f,k)=>placed(f[what]||[]).map((q,n)=>{const i=1000+20*k+n,from=f[what][n][4];return {...q,i,id:q.kind+i,trail:f.id,...from!=null&&{from:from*Math.PI/180}}}))
// Whether a kind with these hours and seasons is about at now {h, season} (nowAt of fish-rules.js).
export function isAbout(k,now){
  const [a,b]=k.hours
  return k.seasons.includes(now.season)&&(a<b?now.h>=a&&now.h<b:now.h>=a||now.h<b)
}
export const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
export const many=(k,q)=>{const [a,b]=k.n;return a+Math.floor(noise(q.i*3.7+1)*(b-a+1))}
// A spot of the i-th one of place q in slot n; fits(x,z) says whether it may stand there (water for a swimmer). Its place's middle when none does.
export function spot(q,i,n,fits){
  for(let k=0;k<5;k++){
    const a=noise(q.i*17.3+i*5.1+n*1.37+k*.61)*Math.PI*2,r=q.r*Math.sqrt(noise(q.i*7.9+i*2.3+n*2.11+k*.37)),x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r
    if(!fits||fits(x,z))return {x,z}
  }
  return {x:q.x+Math.cos(i*2.4)*Math.min(q.r,1.2),z:q.z+Math.sin(i*2.4)*Math.min(q.r,1.2)}
}
// From spot to spot, one a slot of so many seconds: {from, to, d, u: seconds into the slot, n}. mem: an object of the animal's own that keeps
// its last spots, so that fits is asked once a spot. own(n): a spot of its own instead of one of chance (a seal's stone), or null.
export function between(q,i,t,slot,fits,mem,own){
  const at=t+i*4.7,n=Math.floor(at/slot),make=m=>own?.(m)||spot(q,i,m,fits),get=m=>!mem?make(m):mem[m&1]?.m===m?mem[m&1].at:(mem[m&1]={m,at:make(m)}).at,from=get(n),to=get(n+1)
  return {from,to,d:Math.hypot(to.x-from.x,to.z-from.z),u:at-n*slot,n}
}
// ---- Shyness. d: metres to who comes, pace: metres a second, vehicle: they sit in or on one, lit: its lights are on in the dark.
export const fright=(k,d,pace=0,vehicle=false,lit=false)=>d<k.shy*(vehicle?lit?3.5:2.5:pace>3.2?2:pace<1?.7:1)
// ---- Looking. It counts when it is held near the middle of the binoculars for `hold` seconds.
export const look={hold:1.6,far:420,middle:.055,least:.0022}
// How well it sits in the glasses, 0 or 1: v from the eye to it, f the way one looks (unit), size: its length in metres.
export function inGlass(v,f,size){
  const d=Math.hypot(v.x,v.y,v.z)
  if(d>look.far||d<1||size/d<look.least)return false
  const c=(v.x*f.x+v.y*f.y+v.z*f.z)/d
  return c>0&&Math.acos(Math.min(1,c))<Math.max(look.middle,size/d*.7)
}
// How far from the middle of its place one may stand to have seen it: what the server checks.
export const reach=q=>look.far+q.r+30
