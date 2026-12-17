// B864: the community garden "Aed" in Toompark. Pure rules for the plots kept per player
// name: seedlings bought at the garden stand grow in game time while watered, a dry plant
// waits, fertiliser doubles the speed for the rest of one stage, ripe crops go to the pantry.
import {dayMs} from './clock.js'

export const minute=dayMs/1440 // one game minute in real ms (1.875 s)
// grow: game minutes from seedling to ripe while watered; crop/yield: what a harvest puts in the pantry.
export const plants={
  maasikas:{name:'Maasikas',crop:'maasikad',yield:2,grow:90,price:2},
  rabarber:{name:'Rabarber',crop:'rabarber',yield:2,grow:120,price:3},
  sõstrapõõsas:{name:'Sõstrapõõsas',crop:'sõstrad',yield:2,grow:150,price:5},
  viinamari:{name:'Viinamari',crop:'viinamarjad',yield:2,grow:180,price:6},
  õunapuu:{name:'Õunapuu',crop:'õunad',yield:3,grow:240,price:8},
}
export const stages=['istik','kasvab','õitseb','valmis']
export const feedPrice=1,beds=6,most=99
// One watering lasts this long; after it the plant is dry and stops growing.
export const wetFor=60
// The most a plant catches up in one step, e.g. after days away (watering already ends sooner).
export const away=6*60
export const fresh=()=>({plots:Array(beds).fill(null),seeds:{},feed:0})
const count=n=>Number.isInteger(n)&&n>0?Math.min(n,most):0
const num=Number.isFinite
// Clean copy of a saved garden: unknown plants and bad numbers are dropped.
export function revive(o){
  const s=fresh()
  if(!o||typeof o!=='object')return s
  for(const [k,n] of Object.entries(o.seeds||{}))if(Object.hasOwn(plants,k)&&count(n))s.seeds[k]=count(n)
  s.feed=count(o.feed)
  ;(Array.isArray(o.plots)?o.plots:[]).slice(0,beds).forEach((q,i)=>{
    if(q&&Object.hasOwn(plants,q.k)&&num(q.g)&&num(q.at)&&num(q.wet))
      s.plots[i]={k:q.k,g:Math.max(0,Math.min(q.g,plants[q.k].grow)),at:q.at,wet:q.wet,fed:Number.isInteger(q.fed)?q.fed:-1}
  })
  return s
}
export const stageOf=q=>q?Math.min(3,Math.floor(q.g/plants[q.k].grow*3+1e-9)):-1
export const ripe=q=>stageOf(q)===3
export const dry=(q,now)=>!!q&&now>=q.wet
// Grows the plant up to now: only while wet, at double speed in the fed stage, capped by away.
export function step(q,now){
  if(!q)return q
  const grow=plants[q.k].grow,end=Math.min(now,q.wet,q.at+away*minute)
  let t=q.at
  while(t<end&&q.g<grow){
    const s=stageOf(q),edge=Math.min(grow,(s+1)*grow/3),rate=q.fed===s?2:1,need=(edge-q.g)/rate*minute
    if(end-t<need){q.g+=(end-t)/minute*rate;t=end}else{q.g=edge;t+=need}
  }
  q.at=Math.max(q.at,now);return q
}
export const stepAll=(s,now)=>{s.plots.forEach(q=>step(q,now));return s}
// Share of the way to ripe, 0…1, for the HUD.
export const share=q=>q?Math.min(1,q.g/plants[q.k].grow):0
export function buy(s,stats,k){
  const price=k==='väetis'?feedPrice:plants[k]?.price
  if(!price||stats.money<price||(k==='väetis'?s.feed:s.seeds[k]||0)>=most)return false
  stats.money-=price
  if(k==='väetis')s.feed++;else s.seeds[k]=(s.seeds[k]||0)+1
  return true
}
// A new seedling comes watered.
export function plant(s,i,k,now){
  if(s.plots[i]!==null||!s.seeds[k])return false
  if(!--s.seeds[k])delete s.seeds[k]
  s.plots[i]={k,g:0,at:now,wet:now+wetFor*minute,fed:-1};return true
}
export function water(s,i,now){
  const q=step(s.plots[i],now)
  if(!q||ripe(q))return false
  q.wet=now+wetFor*minute;return true
}
// Once per stage: the rest of that stage grows twice as fast.
export function feed(s,i,now){
  const q=step(s.plots[i],now)
  if(!q||!s.feed||ripe(q)||q.fed===stageOf(q))return false
  s.feed--;q.fed=stageOf(q);return true
}
// A ripe plant gives its crop and grows again from the second stage (trees and bushes stay).
export function harvest(s,i,now){
  const q=step(s.plots[i],now)
  if(!q||!ripe(q))return null
  const {crop,yield:n,grow}=plants[q.k]
  q.g=grow/3;q.fed=-1;return {crop,n}
}
export function clear(s,i){const was=s.plots[i];s.plots[i]=null;return !!was}
// Beds in the garden's own frame, two rows of three, and the seedling stand beside them.
export const bedAt=i=>({x:(i%3-1)*3.4,z:(Math.floor(i/3)-.5)*3.8})
export const stand={x:-6.4,z:0}
export const garden={x:96,z:190,a:0,place:'Toompark'}
export const near=(q,o,r)=>Math.hypot(q.x-o.x,q.z-o.z)<r
// The bed a player at local position q stands at, or -1.
export function bedNear(q){
  for(let i=0;i<beds;i++)if(near(q,bedAt(i),1.7))return i
  return -1
}
