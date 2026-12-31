// B2343: the car salon Neli Ratast (docs/salon.md): where its halls stand, what is sold there and what a car costs as one has chosen it, the test
// drive, and where a bought car waits. Nothing here buys: the server does (server/msg/autod.mjs, server/salon.mjs). Pure, for both and the tests.
import {byType,validColor} from './autod-rules.js'
import {kinds as tyres,known} from './tyre-rules.js'
import {isTrial} from './own-id-rules.js'
export {isTrial}

// The halls: the middle of the glass door, a: the way it looks, to the road. One hall in two towns: inside they are the same.
export const name='Autosalong Neli Ratast',room='salong'
export const sites=[
  {id:'tallinn',town:'Tallinn',at:'Tallinnas Paldiski maanteel',x:-1479,z:898,a:.558},
  {id:'tartu',town:'Tartu',at:'Tartus Raatuse tänaval',x:118188,z:114605,a:-2.65}
]
export const siteBy=Object.fromEntries(sites.map(s=>[s.id,s]))
// u along the front, v out of it towards the road.
export const out=(s,u,v)=>({x:s.x+u*Math.cos(s.a)+v*Math.sin(s.a),z:s.z-u*Math.sin(s.a)+v*Math.cos(s.a)})
export const nearest=q=>sites.reduce((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)<=Math.hypot(b.x-q.x,b.z-q.z)?a:b)

// ---- What is sold where. A kind of autod-rules.js kindOf that has a row here is bought only in that room, by whoever went in at one of its doors;
// one without a row still in the phone. B2344 (helicopters) and B2345 (boats) add their rows.
export const sales={car:{room,sites,reach:30,say:'Autosid müüakse autosalongis Neli Ratast: '+sites.map(s=>s.at).join(' ja ')}}
// At which place somebody is who may buy such a thing now, or null. p.spot: where they last stood on foot in the street, as the server has it.
export function placeOf(kind,p){
  const s=sales[kind];if(!s||p?.room!==s.room||!p.spot)return null
  return s.sites.find(q=>Math.hypot(q.x-p.spot.x,q.z-p.spot.z)<=s.reach)||null
}

// ---- The price of a car as chosen: the car's own and the tyres', as at Jasper's (tyre-rules.js); paint is in it.
export const tyrePrice=k=>k?tyres[k].price:0
export const total=(type,tyre='')=>byType[type]?byType[type].price+(known(tyre)?tyrePrice(tyre):0):null
export const valid=o=>!!o&&Object.hasOwn(byType,o.type)&&validColor(o.color,o.type)&&(o.tyre===undefined||known(o.tyre))

// ---- Before the hall: where a bought car and a test car stand, nose to the road. The first is by the door.
const slots=[5.6,9.2,12.8,-5.6].map(u=>[u,6.4])
export const stands=s=>slots.map(([u,v])=>({...out(s,u,v),a:s.a+Math.PI}))
// The first stand nothing is on; taken: [{x,z}].
export const freeStand=(s,taken)=>stands(s).find(q=>!taken.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<2.9))||stands(s)[0]

// ---- The test drive: free, two and a half minutes, no further than that many metres from the hall. The car is the salon's all the time.
export const trial={ms:150000,far:900,warn:700,out:6000,start:15000,rest:60000}
// Why it is over: the words are in plugins/salong/lines.js. home: whether one is back in the hall then.
export const ends={back:true,time:true,far:true,wreck:true,left:true,crime:false,gone:false}
// What a packet may not ask for while its player drives a test car: work, trade, crime with it. It is there to be driven.
export const shut=new Set(['jasper','kilekott','vedu','prygi','lumi','courier','favour','mission','firm','sahk','jaatmed','veod','turg','kohver','deals','cityrun','thief','rob','jlugu'])
// How it stands with one now: why it must end, or ''. t: {until, site}, q: {x,z,wear,stars}, away: ms since the driver was in it.
export function over(t,q,now,away=0){
  if(q.stars>0)return 'crime'
  if(q.wear>=3)return 'wreck'
  if(now>=t.until)return 'time'
  if(Math.hypot(q.x-siteBy[t.site].x,q.z-siteBy[t.site].z)>trial.far)return 'far'
  return away>trial.out?'left':''
}
