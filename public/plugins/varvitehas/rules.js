// B898: Sillamäe värvitehas, an abstract colour-sorting shift. Pure rules, no Three.js or DOM, for the
// node tests. Times are seconds from the round's start.
export const colors=[
  {name:'punane',hex:'#e5483d',color:0xe5483d},
  {name:'sinine',hex:'#2f74d0',color:0x2f74d0},
  {name:'kollane',hex:'#f3c428',color:0xf3c428},
  {name:'roheline',hex:'#2fae5c',color:0x2fae5c},
]
export const sort={seconds:45,first:1,good:10,wrong:-5,cap:30,per:20}
// Items come faster and ride the belt quicker as the shift goes on.
export const gap=t=>Math.max(.55,1.5-t*.022)
export const travel=t=>Math.max(1.7,4.2-t*.055)
// A seeded list of items for one round: when each enters the belt and its colour.
export function deal(seed){
  let s=seed>>>0||1
  const next=()=>(s=Math.imul(s^s>>>15,2246822507)+0x9e3779b9>>>0,s/4294967296)
  const items=[]
  for(let t=sort.first;t<sort.seconds-.5;t+=gap(t))items.push({at:+t.toFixed(3),end:+(t+travel(t)).toFixed(3),c:Math.floor(next()*colors.length),done:null})
  return items
}
export const fresh=(seed,start=0)=>({seed,start,items:deal(seed),score:0,streak:0,best:0,right:0,wrong:0,missed:0,paid:false,over:false})
// Items that reached the belt's end unsorted drop into the reject chute.
export function expire(r,t){
  for(const it of r.items)if(it.done==null&&it.end<=t){it.done='miss';it.t=it.end;r.missed++;r.streak=0}
  if(t>=sort.seconds)r.over=true
  return r
}
// The front item: the oldest one on the belt that nobody has sorted yet.
export const front=(r,t)=>r.items.find(it=>it.done==null&&it.at<=t&&it.end>t)||null
// Sorting the front item into bin k: a right bin scores more with every right one in a row.
export function press(r,k,t){
  expire(r,t)
  if(r.over)return null
  const it=front(r,t)
  if(!it)return null
  const ok=it.c===k
  it.done=ok?'right':'wrong';it.bin=k;it.t=t
  if(ok){r.streak++;r.best=Math.max(r.best,r.streak);r.right++;r.score+=sort.good+Math.min(r.streak-1,10)}
  else{r.streak=0;r.wrong++;r.score=Math.max(0,r.score+sort.wrong)}
  return {ok,item:it}
}
// The pay for a finished round: €1 for every 20 points, at most €30.
export const reward=score=>Math.min(sort.cap,Math.floor(Math.max(0,score)/sort.per))
// Pays once per round, only after it is over; returns the amount to add (0 if paid or still running).
export function settle(r,t){
  expire(r,t)
  if(!r.over||r.paid)return 0
  r.paid=true
  return reward(r.score)
}
// How far along the belt an item is, 0 at the start and 1 at the sorting point.
export const along=(it,t)=>Math.max(0,Math.min(1,(t-it.at)/(it.end-it.at)))
