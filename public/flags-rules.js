// B1535: a foreign state visit on the shared city clock. While the guest is in town (07:00-21:00 of a city day,
// the same for every player because it counts from the server's epoch) the B1476 motorcades fly the guest's flags,
// and city buses, trolleybuses and trams carry two small flags on the front corners of the roof: the guest's on the
// right (door) side and Estonia's on the left (driver) side. Pure rules, so node tests can import them.
import {dayMs,cityEpoch,cityMinutes} from './clock.js'

// [name, kind, colours, ISO code]. kind h: horizontal stripes top down, v: vertical, cross: Nordic cross.
export const estonia=['Eesti','h',['#0072ce','#000000','#ffffff'],'EE']
export const guests=[
  ['Soome','cross',['#ffffff','#003580'],'FI'],['Rootsi','cross',['#006aa7','#fecc00'],'SE'],['Norra','cross',['#ba0c2f','#ffffff','#00205b'],'NO'],
  ['Taani','cross',['#c8102e','#ffffff'],'DK'],['Läti','h',['#9e3039','#ffffff','#9e3039'],'LV'],['Leedu','h',['#fdb913','#006a44','#c1272d'],'LT'],
  ['Saksamaa','h',['#000000','#dd0000','#ffce00'],'DE'],['Prantsusmaa','v',['#002395','#ffffff','#ed2939'],'FR'],['Ukraina','h',['#0057b7','#ffd700'],'UA'],
  ['Poola','h',['#ffffff','#dc143c'],'PL'],['Itaalia','v',['#009246','#ffffff','#ce2b37'],'IT'],['Holland','h',['#ae1c28','#ffffff','#21468b'],'NL'],
]
// Never invited, whatever a future list says (karl.s #20900): Russia and its ally Belarus.
const banned=new Set(['RU','RUS','Venemaa','Russia','Россия','BY','BLR','Valgevene','Belarus'])
export const welcome=flag=>Array.isArray(flag)&&!banned.has(flag[0])&&!banned.has(flag[3])&&flag[0]!==estonia[0]
// One guest from a seed, only ever from the welcome ones.
export function pick(seed,list=guests){
  const ok=list.filter(welcome)
  return ok.length?ok[(Math.imul(seed|0,2654435761)>>>0)%ok.length]:null
}
// City minutes of the day the guest is in town.
export const arrive=7*60,leave=21*60
// The city day a moment falls on, counted from the epoch (noon), each starting at midnight.
export const cityDay=(now,epoch=cityEpoch)=>Math.floor((now-(epoch??cityEpoch))/dayMs+.5)
// Debug and tests may pin the visit: a flag forces that guest, false forces no visit, undefined follows the clock.
export const pinned={guest:undefined}
// The visit at server time now (ms), or null outside it: {guest, day}.
export function visit(now,epoch=cityEpoch){
  if(pinned.guest===false)return null
  const day=cityDay(now,epoch)
  if(pinned.guest!==undefined)return welcome(pinned.guest)?{guest:pinned.guest,day}:null
  const m=cityMinutes(now,epoch)
  if(m<arrive||m>=leave)return null
  const guest=pick(day)
  return guest&&{guest,day}
}
// Where a transit vehicle flies them, in its own frame (front at -z, the doors' side +x): the guest on the right,
// Estonia on the left. Staff base at the front roof corner, 0.5 m long; the flag 30 x 20 cm.
export const staff=.5,flagSize=[.3,.2]
export const mounts=guest=>[{flag:guest,side:1},{flag:estonia,side:-1}]
// How far the cloth stands out and how fast it ripples: limp and drooping at a stop, flat and quick at speed.
// out is filled in place, so the frame loop allocates nothing.
export function flutter(speed,out={}){
  const wind=Math.min(1,Math.max(0,speed||0)/9)
  out.droop=1.15*(1-wind)+.08;out.amp=.012+.03*wind;out.rate=2+9*wind
  return out
}
