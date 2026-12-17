// B909: three small businesses with made-up names: a Kalamaja corner shop in the
// retail house at Vabriku 7, the Purksikunn burger bar at Kopli 4 by Balti jaam and
// the Pardiburger kiosk on the north shore of Šnelli tiik. Pure rules: places, menus, buying.
import {shops as names} from './parody-names.js'
import {frame} from './venues.js'
import {price} from './policy.js'

const pond=frame(92.3,67.2,.121) // the fishing jetty (fish-rules.js); -z is the park
// at: the OSM address point (server/addresses), the facade goes on the nearest outer wall
// of the building there; a free-standing pavilion faces `a` where no footprint is mapped.
// heal: health back; boost: seconds of faster sprint; stock: pantry ingredients (bake-rules.js).
export const shops=[
  {id:'kribu',name:names.kribu,kind:'Nurgapood',address:'Vabriku 7, Kalamaja',x:-56.95,z:-418.4,a:-2.1,room:true,
    wall:0x2f7d6d,trim:0xf3e6c4,stripes:[0x2f7d6d,0xf3e6c4],bg:'#1f5a4e',fg:'#ffe9a8',line:'Kõik vajalik nurga peal. Ka kilu.',
    menu:[
      {id:'kilusai',name:'Kiluvõileib',price:3,heal:15},
      {id:'komm',name:'Kommikott "Kribu"',price:1,heal:5},
      {id:'kohv',name:'Nurgakohv',price:2,boost:30},
      {id:'jahu',name:'Jahu',price:2,stock:{jahu:1}},
      {id:'munad',name:'Munad',price:3,stock:{munad:1}},
      {id:'piim',name:'Piim',price:2,stock:{piim:1}},
      {id:'või',name:'Või',price:3,stock:{või:1}},
      {id:'pannkook',name:'Pannkoogikomplekt',price:6,stock:{jahu:1,piim:2,munad:1}},
    ]},
  {id:'purks',name:names.purks,kind:'Burgeribaar',address:'Kopli 4, Balti jaama juures',x:147.97,z:-322.94,a:2.6,room:true,
    wall:0xc8402c,trim:0xffd54a,stripes:[0xffd54a,0xc8402c],bg:'#7d1d14',fg:'#ffd54a',line:'Purks sisse, nälg välja!',
    menu:[
      {id:'purks',name:'Purksiburger',price:7,heal:30},
      {id:'topelt',name:'Topelt-Purks',price:11,heal:50},
      {id:'friikad',name:'Friikad',price:3,heal:10},
      {id:'limps',name:'Rabarberilimps',price:2,boost:20},
    ]},
  {id:'part',name:names.part,kind:'Kiosk',address:'Šnelli tiik',...pond.world(-7,-9),a:Math.PI+.121,room:false,
    wall:0xffcc2e,trim:0x2b6fb3,stripes:[0x2b6fb3,0xffffff],bg:'#2b6fb3',fg:'#ffe14a',line:'Prääks! Värske burger tiigi äärest.',
    menu:[
      {id:'part',name:'Pardiburger',price:8,heal:35},
      {id:'prääks',name:'Prääksfriikad',price:3,heal:12},
      {id:'jäätis',name:'Tiigijäätis',price:2,heal:5,boost:25},
    ]},
]
export const shopOf=id=>shops.find(s=>s.id===id)
export const itemOf=(s,id)=>s?.menu.find(i=>i.id===id)
const MOST=90 // seconds a sprint boost can stack up to, as with drinks (boost.js)
export const boostUntil=(until,now,seconds)=>Math.min(now+MOST*1000,Math.max(until,now)+seconds*1000)
// What an item does, in a few words for the menu button.
export function effect(i){
  const out=[]
  if(i.heal)out.push('+'+i.heal+' elu')
  if(i.boost)out.push(i.boost+' s kiirem')
  if(i.stock)out.push('sahvrisse '+Object.entries(i.stock).map(([k,n])=>n+' × '+k).join(', '))
  return out.join(' · ')
}
// B918: the price under the city policy; groceries for the pantry keep theirs.
export const priceOf=i=>i.stock?i.price:price(i.boost?'drink':'food',i.price)
// Pays and heals in stats; the caller applies boost and stock. Nothing changes without the money.
export function buy(stats,s,id){
  const i=itemOf(s,id)
  if(!i)return {ok:false,text:'Seda siin ei müüda'}
  const cost=priceOf(i)
  if(!(stats.money>=cost))return {ok:false,text:i.name+' maksab €'+cost}
  stats.money-=cost
  const before=stats.health
  if(i.heal)stats.health=Math.min(100,stats.health+i.heal)
  return {ok:true,item:i,healed:stats.health-before,boost:i.boost||0,stock:i.stock||null,text:s.name+' · '+i.name+' · €'+cost+(effect(i)?' · '+effect(i):'')}
}
