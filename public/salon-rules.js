// B2343: the car salon Neli Ratast and B2344 the helicopter yard Vurr (docs/salon.md): where they stand, what is sold there and what it costs as one has
// chosen it, the test drive, and where what one bought waits. Nothing here buys: the server does (server/msg/autod.mjs, server/salon.mjs). Pure, for both and the tests.
import {byType,craftBy,kindOf,validColor} from './autod-rules.js'
import {kinds as tyres,known} from './tyre-rules.js'
import {isTrial} from './own-id-rules.js'
export {isTrial}

// The halls: the middle of the glass door, a: the way it looks, to the road. One hall in two towns: inside they are the same.
export const name='Autosalong Neli Ratast',room='salong'
export const sites=[
  {id:'tallinn',town:'Tallinn',at:'Tallinnas Paldiski maanteel',x:-1479,z:898,a:.558},
  {id:'tartu',town:'Tartu',at:'Tartus Raatuse tänaval',x:118188,z:114605,a:-2.65}
]
// B2344: the yard of the helicopters, in the open on the airfield's apron: the middle of its row of three, a: the way they are looked at from.
export const heliYard={name:'Kopteriõu Vurr',site:{id:'vurr',kind:'heli',town:'Tallinn',at:'Tallinna lennujaama platsil',x:3823,z:2264,a:Math.PI}}
export const siteBy=Object.fromEntries([...sites,heliYard.site].map(s=>[s.id,s]))
// u along the front, v out of it towards the road.
export const out=(s,u,v)=>({x:s.x+u*Math.cos(s.a)+v*Math.sin(s.a),z:s.z-u*Math.sin(s.a)+v*Math.cos(s.a)})
export const nearest=q=>sites.reduce((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)<=Math.hypot(b.x-q.x,b.z-q.z)?a:b)

// ---- What is sold where. A kind of autod-rules.js kindOf that has a row here is bought only there: in that room, by whoever went in at one of its
// doors, or, where the room is the city, by whoever stands on foot that near. One without a row is still sold in the phone (B2345 adds the boats).
export const sales={
  car:{name,room,sites,reach:30,say:'Autosid müüakse autosalongis Neli Ratast: '+sites.map(s=>s.at).join(' ja '),trial:'Proovisõit algab autosalongist'},
  heli:{name:heliYard.name,room:'city',sites:[heliYard.site],reach:45,say:'Koptereid müüb '+heliYard.name+' '+heliYard.site.at,trial:'Proovilend algab kopteriõuelt'}
}
// At which place somebody is who may buy such a thing now, or null. p.spot: where they last stood on foot in the street, as the server has it.
export function placeOf(kind,p){
  const s=Object.hasOwn(sales,kind)?sales[kind]:null;if(!s||p?.room!==s.room)return null
  const at=s.room==='city'?p.ride||p.heli||p.boat||p.seat||p.dead?null:p:p.spot
  return at&&s.sites.find(q=>Math.hypot(q.x-at.x,q.z-at.z)<=s.reach)||null
}

// ---- The price as chosen: the thing's own and a car's tyres', as at Jasper's (tyre-rules.js); paint is in it.
export const tyrePrice=k=>k?tyres[k].price:0
export const total=(type,tyre='')=>Object.hasOwn(byType,type)?byType[type].price+(known(tyre)?tyrePrice(tyre):0):Object.hasOwn(craftBy,type)?craftBy[type].price:null
export const valid=o=>!!o&&typeof o.type==='string'&&!!sales[kindOf(o.type)]&&validColor(o.color,o.type)&&(o.tyre===undefined||kindOf(o.type)==='car'&&known(o.tyre))

// ---- Where what one bought and what one tries out stand. Before the hall, nose to the road, the first by the door; on the yard's three pads behind
// the row, nose to the open apron. gap: that near and the stand is taken.
const slots={car:{at:[5.6,9.2,12.8,-5.6].map(u=>[u,6.4]),gap:2.9},heli:{at:[0,15,-15].map(u=>[u,-20]),gap:9}}
export const stands=s=>slots[s.kind||'car'].at.map(([u,v])=>({...out(s,u,v),a:s.a+(s.kind?0:Math.PI)}))
// The first stand nothing is on; taken: [{x,z}]. Null when all are.
export const emptyStand=(s,taken)=>stands(s).find(q=>!taken.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<slots[s.kind||'car'].gap))||null
export const freeStand=(s,taken)=>emptyStand(s,taken)||stands(s)[0]

// ---- The test drive: free, two and a half minutes, no further than that many metres from the hall. The car is the salon's all the time.
export const trial={ms:150000,far:900,warn:700,out:6000,start:15000,rest:60000}
// B2344: the test flight: a helicopter is faster and takes a while to start its rotor.
export const flight={ms:180000,far:2500,warn:2000,out:6000,start:15000,rest:60000}
export const trialOf=kind=>kind==='heli'?flight:trial
export const trialKey=id=>(typeof id==='string'&&id.startsWith('proov-k')?'craft:':'ride:')+id
// Why it is over: the words are in plugins/salong/lines.js. home: whether one is back in the hall then.
export const ends={back:true,time:true,far:true,wreck:true,left:true,crime:false,gone:false}
// What a packet may not ask for while its player drives a test car: work, trade, crime with it. It is there to be driven.
export const shut=new Set(['jasper','kilekott','vedu','prygi','lumi','courier','favour','mission','firm','sahk','jaatmed','veod','turg','kohver','deals','cityrun','thief','rob','jlugu'])
// How it stands with one now: why it must end, or ''. t: {until, site}, q: {x,z,wear,stars}, away: ms since the driver was in it.
export function over(t,q,now,away=0){
  const rule=trialOf(siteBy[t.site].kind)
  if(q.stars>0)return 'crime'
  if(q.wear>=3)return 'wreck'
  if(now>=t.until)return 'time'
  if(Math.hypot(q.x-siteBy[t.site].x,q.z-siteBy[t.site].z)>rule.far)return 'far'
  return away>rule.out?'left':''
}
