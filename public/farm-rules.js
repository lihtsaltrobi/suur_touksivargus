// B1561: Lapitalu, a made-up small farm with plots to rent on an empty farmyard in Kiili vald, Harju county, about 14 km
// south of Tallinn's centre. Four plot sets (põllulapp) side by side, each three field beds for potatoes, carrots and
// cabbage and two spots on a bench in the glasshouse for tomatoes and cucumbers. Any player may take one free set
// (one per identity); the server keeps the beds (server/farm.mjs), so neighbours see each other's fields. A bed is
// tilled, sown, watered and harvested; growth runs on the city clock whatever you do, watering only sets the yield,
// and a ripe crop waits as long as it must: forgetting never destroys anything. The harvest goes to the pantry (B862
// sahver); selling it is farm-trade-rules.js (B1564). Pure rules, so node tests and the server can import them.
// Later, a farm bought by one player (B1559) plugs in as another entry of `farms` whose sets are granted, not taken.
import {dayMs} from './clock.js'
import {project} from './projection.js'
import {reviveHerd} from './farm-animals-rules.js'

export const minute=dayMs/1440 // one city minute in real ms
const day=1440
// grow: city minutes from sowing to ripe; full: the yield watered all the way; crop: the pantry ingredient.
export const crops={
  kartul:{name:'Kartul',crop:'kartulid',where:'field',grow:2*day,full:8},
  porgand:{name:'Porgand',crop:'porgandid',where:'field',grow:1.5*day,full:8},
  kapsas:{name:'Kapsas',crop:'kapsas',where:'field',grow:2.5*day,full:3},
  tomat:{name:'Tomat',crop:'tomatid',where:'glass',grow:1.5*day,full:6},
  kurk:{name:'Kurk',crop:'kurgid',where:'glass',grow:1.25*day,full:6},
}
// How long one watering keeps the soil wet, in city minutes; the glasshouse keeps it longer.
export const wetFor={field:12*60,glass:16*60}
export const stages=['külvatud','tärkab','kasvab','valmib','valmis']
export const fieldBeds=3,glassBeds=2,beds=fieldBeds+glassBeds
// A set no one has tended for this long is free again for someone else (its beds start over).
export const lapse=30*24*3600e3

// ---- The place. The middle of the farmyard west of Sepamäe tee (ETAK: farmyard), its four tracks round it, the
// nearest house about 40 m away. Local frame: x east, z south (the world's own axes), a=0.
export const site={lon:24.848351,lat:59.312194,name:'Lapitalu',place:'Kiili vald'}
const [mx,mz]=project([site.lon,site.lat])
export const middle={x:mx,z:mz}
export const world=(u,v)=>({x:middle.x+u,z:middle.z+v})
export const local=q=>({x:q.x-middle.x,z:q.z-middle.z})
export const farms={lapitalu:{sets:4,open:true}} // open: any player may take a free set
export const sets=farms.lapitalu.sets
export const reach=30 // the server's check: the player stands this close to the middle
// The glasshouse: x 5…15, z −4…4, doors in both ends; benches along its north and south walls.
export const glass={x0:5,x1:15,z0:-4,z1:4,h:2.4,ridge:3.4,door:1.6}
export const fieldX=i=>-13+4.5*i
// Bed k of set i, in the local frame: centre, size and whether it is in the glasshouse. A glass bed has a stand
// spot in the aisle in front of it.
export function bedAt(i,k){
  if(k<fieldBeds)return {x:fieldX(i),z:-2.4+2.4*k,w:3.2,d:1.6,glass:false}
  const south=i>=2,x=(i%2?11.5:6.5)+(k-fieldBeds)*2,z=south?3.2:-3.2
  return {x,z,w:1.6,d:1.1,glass:true,stand:{x,z:south?1.7:-1.7}}
}
export const postAt=i=>({x:fieldX(i),z:4.2})
export const kindOf=k=>k<fieldBeds?'field':'glass'
export const signAt={x:-16,z:3.5}
// The bed a player at local q stands at, as [set, bed], or null; the post of set i within reach.
export function bedNear(q){
  let best=null,bd=1e9
  for(let i=0;i<sets;i++)for(let k=0;k<beds;k++){
    const b=bedAt(i,k)
    const d=b.glass?Math.hypot(q.x-b.stand.x,q.z-b.stand.z):Math.max(Math.abs(q.x-b.x)-b.w/2,Math.abs(q.z-b.z)-b.d/2,0)
    const r=b.glass?.9:.8
    if(d<=r&&d<bd){bd=d;best=[i,k]}
  }
  return best
}
export function postNear(q){
  for(let i=0;i<sets;i++){const o=postAt(i);if(Math.hypot(q.x-o.x,q.z-o.z)<1.2)return i}
  return -1
}

// ---- One set: its holder (identity, shown name), when last tended, five beds and its animals (B1562,
// farm-animals-rules.js). A bed: null (grass, not tilled), {t:1} (tilled, empty) or a crop {k, sown, wm, from, wet}: wm the
// watered minutes counted so far, from when that count stopped, wet the time the soil dries.
export const freshSet=()=>({who:'',name:'',seen:0,beds:Array(beds).fill(null),animals:[]})
const num=Number.isFinite
export function reviveBed(q,k){
  if(!q||typeof q!=='object')return null
  if(q.k===undefined)return q.t===1?{t:1}:null
  if(!Object.hasOwn(crops,q.k)||crops[q.k].where!==kindOf(k)||![q.sown,q.wm,q.from,q.wet].every(num)||q.wm<0)return null
  const b={k:q.k,sown:q.sown,wm:q.wm,from:q.from,wet:q.wet}
  // B1565: cut, the share the wild boars rooted up; gone, the units a thief took (farm-events-rules.js).
  if(num(q.cut)&&q.cut>0&&q.cut<1)b.cut=q.cut
  if(Number.isInteger(q.gone)&&q.gone>0)b.gone=q.gone
  return b
}
export function reviveSet(o){
  const s=freshSet()
  if(!o||typeof o!=='object')return s
  if(typeof o.who==='string'&&o.who)s.who=o.who.slice(0,80)
  if(s.who&&typeof o.name==='string')s.name=o.name.slice(0,24)
  if(s.who&&num(o.seen))s.seen=o.seen
  const list=Array.isArray(o.beds)?o.beds:[]
  for(let k=0;k<beds;k++)s.beds[k]=reviveBed(list[k],k)
  if(s.who)s.animals=reviveHerd(o.animals)
  return s
}
const growMs=q=>crops[q.k].grow*minute
export const ripeAt=q=>q.sown+growMs(q)
export const progress=(q,now)=>q?.k?Math.max(0,Math.min(1,(now-q.sown)/growMs(q))):0
export const ripe=(q,now)=>!!q?.k&&now>=ripeAt(q)
export const stageOf=(q,now)=>!q?.k?-1:ripe(q,now)?4:Math.min(3,Math.floor(progress(q,now)*4))
export const dry=(q,now)=>!!q?.k&&now>=q.wet
// The share of the growing time the soil was wet, 0…1 (counted up to now, or to ripe).
export function wetShare(q,now){
  if(!q?.k)return 0
  const end=Math.min(now,ripeAt(q),q.wet)
  return Math.max(0,Math.min(1,(q.wm+Math.max(0,end-q.from))/growMs(q)))
}
// What a harvest gives: from 30 % of the full crop when never watered to all of it, at least one. B1565: less what
// the boars rooted up (cut) and what a thief took (gone).
export const yieldOf=(q,now)=>Math.max(1,Math.round(crops[q.k].full*(.3+.7*wetShare(q,now))*(1-(q.cut||0)))-(q.gone||0))

// ---- The actions on a set's beds; each returns true when it did something (harvest: what it gave, or null).
export function till(s,k){
  if(k<0||k>=beds||s.beds[k]!==null)return false
  s.beds[k]={t:1};return true
}
export function sow(s,k,c,now){
  const q=s.beds[k]
  if(!q||q.k||!Object.hasOwn(crops,c)||crops[c].where!==kindOf(k))return false
  s.beds[k]={k:c,sown:now,wm:0,from:now,wet:now};return true
}
// Watering counts the wet time so far, then wets the soil from now on. Not while it is still wet for more than half
// a watering, nor once the crop is ripe.
export function water(s,k,now){
  const q=s.beds[k]
  if(!q?.k||ripe(q,now)||q.wet-now>wetFor[kindOf(k)]*minute/2)return false
  q.wm+=Math.max(0,Math.min(now,ripeAt(q),q.wet)-q.from)
  q.from=now;q.wet=now+wetFor[kindOf(k)]*minute;return true
}
export function harvest(s,k,now){
  const q=s.beds[k]
  if(!ripe(q,now))return null
  const got={k:q.k,crop:crops[q.k].crop,n:yieldOf(q,now)}
  s.beds[k]=null;return got
}
// The next step for a bed, for the one-key prompt: till, sow, water, harvest or wait.
export function next(q,k,now){
  if(q===null)return 'till'
  if(!q.k)return 'sow'
  if(ripe(q,now))return 'harvest'
  return q.wet-now>wetFor[kindOf(k)]*minute/2?'wait':'water'
}

// ---- Holding a set.
export const free=(s,now)=>!s.who||now-s.seen>lapse
export const setOf=(list,who,now)=>who?list.findIndex(s=>s.who===who&&!free(s,now)):-1
export function claim(list,i,who,name,now){
  if(!who||!Number.isInteger(i)||i<0||i>=list.length||!free(list[i],now)||setOf(list,who,now)>=0)return false
  list[i]={...freshSet(),who,name:String(name||'').slice(0,24),seen:now};return true
}
export function release(list,who,now){
  const i=setOf(list,who,now)
  if(i<0)return false
  list[i]=freshSet();return true
}

// ---- Words.
export const verbs={till:'Kaeva üles',sow:'Külva',water:'Kasta',harvest:'Korja saak',wait:'Kasvab'}
export const pct=q=>Math.round(q*100)+' %'
export function status(q,k,now){
  if(q===null)return kindOf(k)==='glass'?'kobestamata peenar':'rohumaa'
  if(!q.k)return kindOf(k)==='glass'?'kobestatud, tühi':'üles kaevatud, tühi'
  const c=crops[q.k]
  const harm=(q.cut?' · sead tuhnisid':'')+(q.gone?' · osa varastati':'') // B1565
  if(ripe(q,now))return c.name+' · valmis · saak '+yieldOf(q,now)+harm
  return c.name+' · '+stages[stageOf(q,now)]+' · '+pct(progress(q,now))+(dry(q,now)?' · kuiv':'')+harm
}
export const label=(k,step)=>step==='till'&&kindOf(k)==='glass'?'Kobesta':verbs[step]
