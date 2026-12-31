// B901: the inter-town run from the hidden Tamsalu market. Pure rules, free of Three.js and the DOM
// so node tests can run them. Every good, dealer and price here is made up: a light game economy.
import {dayMs} from './clock.js'

// The market stands by the Tapa–Tartu track, 240 m down it from the platform of Tamsalu (rail-stops.js). B2161: until all the
// halts were in the game there was one of its own here.
const track={x:79325.85,z:29548.89,a:2.34579}
const out=(s,side,along)=>({x:+(s.x+side*Math.sin(s.a)+along*Math.cos(s.a)).toFixed(2),z:+(s.z+side*Math.cos(s.a)-along*Math.sin(s.a)).toFixed(2)})
// A rusty garage in the field 26 m from the track, door facing it.
export const market={...out(track,26,-6),a:track.a+Math.PI}
market.door=out(market,3,0)
export const reach=2.4,exact=1

export const goods={
  kanad:{name:'Kummikanad',crate:'kast kummikanu',unit:'kana',base:4,note:'piiksuvad, kui neid kallistada'},
  koogid:{name:'Salapiparkoogid',crate:'kast piparkooke',unit:'kook',base:6,note:'retsept on lukus, lõhn mitte'},
  noobid:{name:'Hõbedased nööbid',crate:'kast nööpe',unit:'nööp',base:9,note:'ei sobi ühegi mantli külge, aga säravad'},
}
export const load=10
// Dealers beside the station in other towns (rail.js stops); side and along are metres from the stop,
// picked clear of OSM footprints and track. want: how much more each pays for each good.
export const towns={
  Tartu:{dealer:'Porgandi-Paul',to:'Porgandi-Paulile',into:'Tartusse',at:'Tartu',side:14,along:-30,limit:50,want:{kanad:1.5,koogid:1.9,noobid:1.25}},
  Narva:{dealer:'Udu-Uuno',to:'Udu-Uunole',into:'Narva',at:'Narva',side:14,along:-30,limit:70,want:{kanad:1.3,koogid:1.35,noobid:1.95}},
  Valga:{dealer:'Piiri-Piret',to:'Piiri-Piretile',into:'Valka',at:'Valga',side:14,along:-30,limit:60,want:{kanad:2.05,koogid:1.4,noobid:1.3}},
}
// Where each dealer stands, from that town's stop.
export const dealerAt=(name,stops)=>{const s=stops.find(s=>s.name===name);return s&&{...out(s,towns[name].side,towns[name].along),a:s.a}}

// Prices drift by up to ±15% from day to day, the same for everyone on the same day.
export const day=now=>Math.floor(now/864e5)
function drift(d,key){
  let h=2166136261
  for(const c of d+':'+key)h=Math.imul(h^c.charCodeAt(0),16777619)
  return .85+((h>>>0)%1000)/1000*.3
}
export const buyPrice=(good,d)=>Math.max(1,Math.round(goods[good].base*drift(d,'Tamsalu:'+good)))
export const sellPrice=(good,town,d)=>Math.max(1,Math.round(goods[good].base*towns[town].want[good]*drift(d,town+':'+good)))
// What the player sees before starting: the whole load's cost, sale and profit, and the time limit.
export function quote(good,town,d,qty=load){
  const cost=buyPrice(good,d)*qty,sale=sellPrice(good,town,d)*qty
  return {good,town,qty,cost,sale,profit:sale-cost,limit:towns[town].limit,dealer:towns[town].dealer}
}
// Game minutes the city clock moves between two server times (clock.js: a day lasts dayMs).
export const minutes=ms=>Math.max(0,ms)*1440/dayMs
export const left=(run,now)=>run.limit-minutes(now-run.start)

export const fresh=()=>({known:false,found:false,run:null,trips:0,earned:0,last:null})
export function revive(o){
  const s=fresh()
  if(!o||typeof o!=='object')return s
  s.known=!!o.known;s.found=!!o.found
  s.trips=Math.max(0,Math.floor(+o.trips)||0);s.earned=Math.floor(+o.earned)||0
  const r=o.run
  if(r&&goods[r.good]&&towns[r.town]&&[r.qty,r.cost,r.sale,r.limit,r.start].every(Number.isFinite))
    s.run={good:r.good,town:r.town,qty:r.qty,cost:r.cost,sale:r.sale,profit:r.sale-r.cost,limit:r.limit,start:r.start}
  if(o.last&&typeof o.last==='object')s.last=o.last
  return s
}
// Kaarel's tip, or standing right at the garage door, makes the market known.
export const knows=s=>s.known||s.found
export const canKnock=(s,d)=>d<(knows(s)?reach:exact)
// Loading a run: one at a time and only with the money for it. Returns the cost to take, or 0.
export function start(s,good,town,now,money){
  if(s.run||!goods[good]||!towns[town])return 0
  const q=quote(good,town,day(now))
  if(money<q.cost)return 0
  const {dealer,...run}=q
  s.run={...run,start:now}
  return q.cost
}
// The sale at the dealer: late loads go for 40% (the goods spoil), a wanted courier gets 25% off on
// top (hot goods). The run ends here, so the money is paid exactly once.
export function settle(run,now,wanted=0){
  const late=left(run,now)<0,hot=wanted>0
  const paid=Math.round(run.sale*(late?.4:1)*(hot?.75:1))
  return {good:run.good,town:run.town,qty:run.qty,cost:run.cost,quoted:run.sale-run.cost,paid,profit:paid-run.cost,late,hot}
}
export function deliver(s,town,now,wanted=0){
  if(!s.run||s.run.town!==town)return null
  const r=settle(s.run,now,wanted)
  s.run=null;s.trips++;s.earned+=r.profit;s.last=r
  return r
}
// B2290: the load is left behind: nothing is paid for it, so a run given up always costs what the crate did.
export function drop(s){
  const r=s.run;if(!r)return null
  s.run=null;s.earned-=r.cost;s.last={good:r.good,town:r.town,qty:r.qty,cost:r.cost,quoted:r.sale-r.cost,paid:0,profit:-r.cost,dropped:true}
  return s.last
}
// The line of the task: what, where, to whom, and how long there is, in the city's own minutes; late is no reason to give up.
export function lineOf(r,now){
  const t=towns[r.town],m=left(r,now)
  return 'Vii '+goods[r.good].crate+' '+t.into+(m>0?', jaama juurde '+t.to+' · '+Math.ceil(m)+' min':' '+t.to+' · hilinenud, saad 40%')
}
export const realText=m=>{const s=Math.max(5,Math.round(m*dayMs/1440/1000/5)*5);return s<60?s+' sekundit':Math.floor(s/60)+' min'+(s%60?' '+s%60+' s':'')}
export const euro=n=>(n<0?'−€':'€')+Math.abs(n)
