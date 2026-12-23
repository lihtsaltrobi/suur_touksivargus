// B861: an everyday errand for the Industry62 office: take the list from the fridge,
// buy what is on it and bring it back. Pure rules; prices in euros, distances in metres.
import {earn} from './earn.js'
import {frame} from './venues.js'

export const goods={
  milk:{name:'piim',price:2},bread:{name:'leib',price:2},coffee:{name:'kohv',price:6},cheese:{name:'juust',price:4},
  apples:{name:'õunad',price:3},bananas:{name:'banaanid',price:2},pears:{name:'pirnid',price:3},grapes:{name:'viinamarjad',price:4},
}
export const fruitDay={title:'Kolmapäevane puuviljaring',list:{apples:3,bananas:2,pears:2,grapes:1},pay:35}
export const errands=[
  {title:'Piim on otsas',list:{milk:3},pay:20},
  {title:'Hommikusöök kontoris',list:{bread:2,cheese:1,milk:1},pay:25},
  {title:'Kohvinurga varud',list:{coffee:2,milk:2},pay:30},
]
// On Wednesdays, by the date in Estonia, every other errand is the fruit round.
export const wednesday=now=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',weekday:'short'}).format(now)==='Wed'
export const errandFor=(n,now)=>wednesday(now)&&n%2===0?fruitDay:errands[n%errands.length]

// basket: picked up but not paid for. bag: paid for and on the way to the office.
export const begin=(n,now)=>({errand:errandFor(n,now),basket:{},bag:{}})
const add=(to,from)=>{for(const [k,n] of Object.entries(from))to[k]=(to[k]||0)+n;return to}
export const total=list=>Object.values(list).reduce((a,b)=>a+b,0)
export const cost=list=>Object.entries(list).reduce((sum,[k,n])=>sum+goods[k].price*n,0)
export const missing=(list,...have)=>{
  const got=have.reduce(add,{}),left={}
  for(const [k,n] of Object.entries(list))if(n>(got[k]||0))left[k]=n-(got[k]||0)
  return left
}
export const listText=list=>Object.entries(list).map(([k,n])=>n+' × '+goods[k].name).join(', ')
export const most=20
// One go takes everything of this kind that is still missing, otherwise a single piece.
export function pick(e,k){
  const n=missing(e.errand.list,e.bag,e.basket)[k]||1
  if(total(e.basket)+n>most)return 0
  e.basket[k]=(e.basket[k]||0)+n;return n
}
export function pay(e,stats){
  const sum=cost(e.basket)
  if(!sum||stats.money<sum)return false
  stats.money-=sum;add(e.bag,e.basket);e.basket={};return true
}
// Counts only here, with everything on the list in the bag. The office refunds the
// list and pays for the trip; anything extra stays the buyer's own expense.
export function deliver(e,stats){
  if(total(missing(e.errand.list,e.bag)))return 0
  const sum=cost(e.errand.list)+e.errand.pay
  earn(stats,sum,'errand');return sum
}

// The shop by Kupee street: a is its rotation, and its open front faces -z in its own frame.
export const shop={x:-4,z:-176,a:2.17,w:13,d:7}
// B1758: the goods crates by its side wall, in a row 1.3 m apart (rides.js starter); they stood in front of the office.
export const crates=Object.fromEntries([-2.6,-1.3,0,1.3,2.6].map((v,i)=>['crate'+i,frame(shop.x,shop.z,shop.a).world(shop.w/2+1.5,v)]))
export const shelves=Object.keys(goods).map((k,i)=>i<6?{k,x:-5.25+i*2.1,z:2.75,a:0}:{k,x:i===6?-6:6,z:-.4,a:i===6?-Math.PI/2:Math.PI/2})
// Where a customer stands: in front of a shelf, and at the till.
export const spotAt=s=>({x:s.x-Math.sin(s.a)*1.35,z:s.z-Math.cos(s.a)*1.35})
export const till={x:2.6,z:-1.7}
export const tillSpot={x:till.x,z:till.z-1.25}
// Office frame, as in city.js: the fridge on the back wall.
export const fridge={u:-6.3,v:12.6}
