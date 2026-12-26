// B1564: selling Lapitalu's produce (farm-rules.js B1561, farm-animals-rules.js B1562). Two ways:
// - The market: the made-up Talutoodang stall in the courtyard row of Balti Jaama Turg (the first of its six stalls,
//   balta.js) buys potatoes, vegetables, milk, eggs and wool for cash. Its price is the base price × the season × the
//   farm policy of the party that won the last city election (election-rules.js) × the supply: what every player sold
//   there lately; each sale adds to it, and it fades by half every game day, so a glut lowers the price for everyone
//   and it recovers by itself. The market pays at most dayCap euros per identity and game day, through the purse's
//   earnings (money.earn) with their own caps.
// - The farm stall (talu lett): each plot set has one beside its post. Its holder puts produce on it with a price per
//   unit; other players buy from it, the money going from the buyer's purse to the holder's in one step, even when the
//   holder is offline.
// What can be sold is what the farm gave: the server counts each identity's farm produce (harvests, the animals'
// yield, bought from a farm stall) and a sale takes it from that count, so shop-bought milk is not sold as farm milk.
// Pure rules, so node tests and the server can import them.
import {dayMs,cityEpoch} from './clock.js'
import {sets,fieldX,world} from './farm-rules.js'
import {farmStall} from './market-front.js'

// base: euros per unit; kind: the season column; store: where the client keeps it (the pantry or the stores).
export const produce={
  kartulid:{name:'Kartulid',unit:'kilo',base:2.5,kind:'field',store:'sahver'},
  porgandid:{name:'Porgandid',unit:'kimp',base:2,kind:'field',store:'sahver'},
  kapsas:{name:'Kapsas',unit:'pea',base:3,kind:'field',store:'sahver'},
  tomatid:{name:'Tomatid',unit:'karp',base:3.5,kind:'glass',store:'sahver'},
  kurgid:{name:'Kurgid',unit:'tükk',base:2.5,kind:'glass',store:'sahver'},
  piim:{name:'Piim',unit:'pakk',base:2.5,kind:'animal',store:'sahver'},
  munad:{name:'Munad',unit:'karp',base:3.5,kind:'animal',store:'sahver'},
  vill:{name:'Vill',unit:'kott',base:12,kind:'wool',store:'varud'},
}
export const items=Object.keys(produce)
export const isItem=k=>typeof k==='string'&&Object.hasOwn(produce,k)

// The season (the one the game shows, server/climate.mjs): fresh vegetables are dear in winter and cheap at harvest time.
export const seasonFx={
  winter:{field:1.25,glass:1.4,animal:1.1,wool:1.3},
  spring:{field:1.15,glass:1.1,animal:1,wool:1},
  summer:{field:.9,glass:.8,animal:.95,wool:.85},
  autumn:{field:.8,glass:1,animal:1,wool:1.1},
}
// The farm policy of the party in power (the last election's winner); no result yet: no policy.
export const policies={
  tousk:{f:.9,text:'Tõukside Liit kärpis põllumajandustoetust · −10 %'},
  seapraad:{f:1.25,text:'Seapraadi Erakond: kodumaine toit au sisse · +25 %'},
  kass:{f:1,text:'Vanalinna Kasside Partei: talunikele ei midagi uut'},
  ratas:{f:1.1,text:'Rattarahva Ühendus toetab kohalikku turgu · +10 %'},
}
export const policyOf=party=>policies[party]||{f:1,text:'Põllumajandustoetust pole veel otsustatud'}

// The supply: {n, at} per item, n units sold at the market as of at; it halves every game day.
export const supply={scale:200,floor:.4,half:dayMs}
export const decay=(s,t)=>s&&Number.isFinite(s.n)&&s.n>0?s.n*.5**(Math.max(0,t-s.at)/supply.half):0
export const supplyFx=n=>Math.max(supply.floor,1-Math.max(0,n)/supply.scale)
// One unit's price in euros (to the cent), with sold units already on the market.
export function unitPrice(k,season,party,sold){
  const c=produce[k],f=(seasonFx[season]||seasonFx.summer)[c.kind]
  return Math.round(c.base*f*policyOf(party).f*supplyFx(sold)*100)/100
}
// What n units bring, each a little cheaper than the one before: euros (whole, rounded) and the unit price after.
export function quote(k,n,season,party,sold){
  let sum=0
  for(let j=0;j<n;j++)sum+=unitPrice(k,season,party,sold+j)
  return {euros:Math.round(sum),after:unitPrice(k,season,party,sold+n)}
}
// The most units of n that the market buys for at most left euros (the day's cap).
export function fit(k,n,season,party,sold,left){
  let m=n
  while(m>0&&quote(k,m,season,party,sold).euros>left)m--
  return m
}
// The market pays at most this much per identity and game day.
export const dayCap=150
export const gameDay=now=>Math.floor((now-cityEpoch)/dayMs)
// The price list as the client shows it.
export function priceList(season,party,soldOf){
  return items.map(k=>({k,name:produce[k].name,unit:produce[k].unit,price:unitPrice(k,season,party,soldOf(k)),base:produce[k].base,
    supply:Math.round(soldOf(k))}))
}
export const euro=v=>'€'+(Math.round(v*100)/100).toFixed(2).replace('.',',').replace(/,00$/,'')

// ---- The farm's own count of produce per identity: {item: n}.
export const most=999
export function reviveHave(o){
  const h={}
  if(!o||typeof o!=='object')return h
  for(const k of items)if(Number.isInteger(o[k])&&o[k]>0)h[k]=Math.min(most,o[k])
  return h
}
export function add(h,k,n){
  if(!isItem(k)||!Number.isInteger(n)||n<=0)return false
  h[k]=Math.min(most,(h[k]||0)+n);return true
}
export function takeOut(h,k,n){
  if(!isItem(k)||!Number.isInteger(n)||n<=0||(h[k]||0)<n)return false
  h[k]-=n;if(!h[k])delete h[k];return true
}

// ---- A farm stall's listing: up to stallMost rows {k, n, price}: n units at price whole euros each.
export const stallMost=4,priceMost=50,rowMost=99
export const validPrice=v=>Number.isInteger(v)&&v>=1&&v<=priceMost
export const validCount=n=>Number.isInteger(n)&&n>=1&&n<=rowMost
export function reviveStall(list){
  const out=[]
  if(!Array.isArray(list))return out
  for(const r of list){
    if(out.length>=stallMost)break
    if(!r||!isItem(r.k)||!validCount(r.n)||!validPrice(r.price)||out.some(q=>q.k===r.k))continue
    out.push({k:r.k,n:r.n,price:r.price})
  }
  return out
}
// Puts n units of k on the stall at price (the same item: added to its row, at the new price). Returns an error or ''.
export function put(rows,k,n,price){
  if(!isItem(k))return '?'
  if(!validCount(n))return 'Nii palju ei mahu letile'
  if(!validPrice(price))return 'Hind on €1 kuni €'+priceMost
  const r=rows.find(q=>q.k===k)
  if(r){
    if(r.n+n>rowMost)return 'Nii palju ei mahu letile'
    r.n+=n;r.price=price;return ''
  }
  if(rows.length>=stallMost)return 'Letil on juba '+stallMost+' kaupa'
  rows.push({k,n,price});return ''
}
// Takes n units of k off the stall; returns the row as it was, or null.
export function off(rows,k,n){
  const i=rows.findIndex(q=>q.k===k)
  if(i<0||!Number.isInteger(n)||n<1||rows[i].n<n)return null
  const was={...rows[i]}
  rows[i].n-=n;if(!rows[i].n)rows.splice(i,1)
  return was
}
// A sensible asking price: the market's unit price rounded up to whole euros.
export const askFor=(k,marketPrice)=>Math.max(1,Math.min(priceMost,Math.ceil(marketPrice||produce[k].base)))

// ---- The places. The farm stall of set i: east of its post, between its field beds and the next set's, its counter
// facing north; the customer stands at stallSpot. Lapitalu's local frame (farm-rules.js).
export const stallAt=i=>({x:fieldX(i)+2.25,z:5.1,w:1.1,d:.6})
export const stallSpot=i=>({x:fieldX(i)+2.25,z:4.35})
export function stallNear(q){
  for(let i=0;i<sets;i++){const s=stallSpot(i);if(Math.hypot(q.x-s.x,q.z-s.z)<.8)return i}
  return -1
}
export const stallWorld=i=>{const s=stallSpot(i);return world(s.x,s.z)}
// The market stall: the first of the courtyard stalls at Balti Jaama Turg (market-front.js, drawn by balta.js); the
// seller stands at its counter on the path side, like at Padrunipunker next to it.
export const market={...farmStall.counter,name:'Talutoodang · Balti Jaama Turg'}
export const marketReach=1.6
// How close the server lets a sale or a purchase happen (the prompt's reach plus lag).
export const serverReach=3.5
