// B2255: the market of goods (Kaubaturg): what players gather and take apart, bought by players' businesses from each other, with the city
// always there as the reserve. Pure, for the server (server/goods.mjs), the page (goods.js), the firms' rules and the tests. docs/market.md
// says why these four and what each number is for. Money is whole cents here. Nothing of the smugglers' markets (turg-rules.js) is in it.
//
// Everything about price goes by `quick`, what a unit brings its finder without the market:
//   the city buys   0.70 .. 1.00 of it     players among themselves  1.10 .. 1.45     the city sells  1.50 .. 2.20
// so that going round by way of the city always loses, another player is always the better one of the two, for both, and what a business
// saves by a unit (worth) is no more than the city's cheapest unit costs: only goods from a player make a business cheaper to run.

export const goods={
  kala:{name:'Kala',unit:'ports',many:'portsu',quick:100,scale:60,line:'Kalamehed püüavad, kohvik teeb võileiba',icon:'fish'},
  aed:{name:'Köögivili',unit:'kast',many:'kasti',quick:200,scale:60,line:'Lapitalu kasvatab, kohvik keedab suppi',icon:'food'},
  osa:{name:'Kasutatud autoosad',unit:'osa',many:'osa',quick:300,scale:30,line:'Kapajevi juurest, töökojale',icon:'tools'},
  raud:{name:'Vanametall',unit:'kilo',many:'kilo',quick:44,scale:600,line:'Jäätmefirma hunnikust, laevatehasele',icon:'waste'}
}
export const goodKeys=Object.keys(goods)
export const isGood=g=>typeof g==='string'&&Object.hasOwn(goods,g)
const DAY=864e5
export const R={
  buy:[.7,1],sell:[1.5,2.2],among:[1.1,1.45],worth:1.5, // parts of quick
  fee:.05,        // of a sale between players, from the seller
  half:DAY,       // the city's price forgets half of a push in a day
  lasts:3*DAY,    // an order
  orders:8,       // one player's at a time
  own:300,own_:{raud:900}, // the most of one good in one's own store
  most:900        // units in one act
}
// The businesses that take goods into their own stock: which, how much of it fits, and the line of the firm's book it stands on.
export const firms={
  cafe:{name:'Kohvik',to:'kohvikusse',takes:{kala:60,aed:40},kind:'goods'},
  remont:{name:'Autotöökoda',to:'töökotta',takes:{osa:40},kind:'parts'},
  yard:{name:'Laevatehas',to:'tehasesse',takes:{raud:600},kind:'steel'},
  jaatmed:{name:'Jäätmefirma',to:'hunnikusse',gives:{raud:'metall'},kind:'stuff'}
}
export const mine='mina' // the place of an order that is the player's own, with the purse and the store
export const ownMost=g=>R.own_[g]||R.own
export const takes=(at,g)=>firms[at]?.takes?.[g]||0

// ---- Prices, cents. The city's follow v, -1 (it has plenty) .. 1 (it has little), pushed only by what is traded with the city.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),tidy=v=>Math.round(v*1e6)/1e6
export const fade=(v,ms)=>clamp(v,-1,1)*.5**(Math.max(0,ms)/R.half)
const along=([a,b],v)=>a+(b-a)*(clamp(v,-1,1)+1)/2
export const cityBuys=(g,v=0)=>Math.floor(tidy(goods[g].quick*along(R.buy,v)))
export const citySells=(g,v=0)=>Math.ceil(tidy(goods[g].quick*along(R.sell,v)))
export const lowest=g=>Math.ceil(tidy(goods[g].quick*R.among[0]))
export const highest=g=>Math.floor(tidy(goods[g].quick*R.among[1]))
export const middle=g=>Math.round((lowest(g)+highest(g))/2)
export const levels=g=>[lowest(g),middle(g),highest(g)]
export const priceOk=(g,c)=>Number.isSafeInteger(c)&&c>=lowest(g)&&c<=highest(g)
export const worth=g=>Math.floor(tidy(goods[g].quick*R.worth))
export const fee=cents=>Math.ceil(tidy(cents*R.fee))
// n units with the city, one after another: {cents, v after}. up: somebody buys.
export function withCity(g,v,n,up){
  let cents=0
  for(let i=0;i<n;i++){cents+=up?citySells(g,v):cityBuys(g,v);v=clamp(v+(up?1:-1)/goods[g].scale,-1,1)}
  return {cents,v}
}
// What n units come to right now. rows: what other players have there [[cents, n], …], best first: offers when buying, wishes when selling.
// {players: units from players, paid: cents with them (a sale: after the fee, one fee for each row), city: units, cityCents, cents, v}
export function quote(g,rows,v,n,up){
  let left=n,paid=0
  for(const [c,q] of rows){if(!left)break;const k=Math.min(left,q);paid+=up?k*c:k*c-fee(k*c);left-=k}
  const q=withCity(g,v,left,up)
  return {players:n-left,paid,city:left,cityCents:q.cents,cents:paid+q.cents,v:q.v}
}

// ---- A business and its stock (b.ladu).
// What a café's piece takes, in units (cafe-rules.js bake).
export const dishes={voi:['kala',1],supp:['aed',.5]}
export const stockOf=(b,g)=>b.ladu?.[g]||0
export const roomIn=(b,at,g)=>Math.max(0,Math.floor(takes(at,g)-stockOf(b,g)))
export function putIn(b,g,n){b.ladu={...b.ladu,[g]:stockOf(b,g)+n}}
export function takeOut(b,g,n){const q=stockOf(b,g)-n;b.ladu={...b.ladu};if(q>0)b.ladu[g]=q;else delete b.ladu[g]}
// What the stock saves of a bill of so many cents, in whole units: {n, save}. A unit never saves more than its worth, nor more than the bill.
export function cover(b,g,cents){const n=Math.min(Math.floor(stockOf(b,g)),Math.floor(cents/worth(g)));return {n,save:n*worth(g)}}

export const say=c=>{const s=c<0?'−':'',n=Math.abs(Math.round(c))/100;return s+'€'+(Number.isInteger(n)?n:n.toFixed(2).replace('.',','))}
export const count=(g,n)=>n+' '+(n===1?goods[g].unit:goods[g].many)
// The part of a farm's produce that counts as vegetables: its base price goes into units by value (server/goods.mjs).
export const garden=['kartulid','porgandid','kapsas','tomatid','kurgid']
