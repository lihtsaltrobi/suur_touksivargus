// B906: things to pick up in the city: seeded city items every client and the
// server agree on, and gear a downed officer drops. Free of the browser for tests.
import {earn} from './earn.js'
export const items={
  cash:{name:'Raha',color:0x72f6ad},
  ammo:{name:'Padrunid',color:0xffca31},
  snack:{name:'Saiake',color:0xf0a35a,heal:25},
  medkit:{name:'Esmaabi',color:0xf4f4f4,heal:60},
  vest:{name:'Kaitsevest',color:0x2d3a4f,armour:50},
  gun1:{name:'Automaat',color:0x30343c,gun:1},
  gun2:{name:'Haavlipüss',color:0x6b4a2e,gun:2}
}
export const slots=8,reach=2.4,respawn=300000,dropLife=120000,maxArmour=100
// A city item may sit up to 30 m from its seeded point after being moved out of a wall.
export const cityReach=30,dropReach=8
// B1006: walking or running over an item takes it. Not from any vehicle, and not when it would be wasted.
export const stepReach=1.35
export const useful=(stats,q)=>{const it=items[q.kind];return it.heal?stats.health<100:it.armour?(stats.armour||0)<maxArmour:true}
export const afoot=(p,other)=>!(p.ride||p.seat||p.carry||p.bus||p.swimming||other)
// A small integer hash, the same in every browser and on the server.
export function seeded(...n){
  let h=2166136261
  for(const v of n){h=Math.imul(h^(v|0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13}
  return (h>>>0)/4294967296
}
const cityKinds=[['cash',.34],['ammo',.24],['snack',.2],['medkit',.1],['vest',.12]]
const choose=(r,list)=>{for(const [k,w] of list){if(r<w)return k;r-=w}return list.at(-1)[0]}
// The seeded items of tile (i,j): about five of eight slots are filled.
export function cityPickups(i,j){
  const out=[]
  for(let k=0;k<slots;k++){
    const r=n=>seeded(i,j,k,n)
    if(r(0)<.35)continue
    const kind=choose(r(3),cityKinds)
    out.push({id:'c'+i+','+j+','+k,kind,x:i*300+(r(1)-.5)*280,z:j*300+(r(2)-.5)*280,cash:kind==='cash'?5+Math.floor(r(4)*26):undefined})
  }
  return out
}
export function cityItem(id){
  const m=typeof id==='string'&&/^c(-?\d{1,4}),(-?\d{1,4}),(\d)$/.exec(id)
  return m?cityPickups(+m[1],+m[2]).find(q=>q.id===id):undefined
}
// What a downed officer leaves: armoured squads carry rifles and vests.
export const dropKinds=['cash','ammo','vest','gun1','gun2']
export function officerLoot(armoured,r1,r2){
  if(r1>(armoured?.75:.55))return null
  return choose(r2,armoured?[['gun1',.3],['vest',.3],['ammo',.25],['gun2',.15]]:[['ammo',.4],['cash',.35],['vest',.15],['gun2',.1]])
}
// Armour takes most of a hit until it is used up.
export function soak(stats,amount){
  const armour=stats.armour||0,stop=Math.min(armour,Math.round(amount*.6))
  stats.armour=armour-stop
  return amount-stop
}
// Applies a picked-up item to the player's stats and returns the toast text.
export function apply(stats,item,selected=0,weapons=[]){
  const it=items[item.kind]
  if(item.kind==='cash'){const n=item.cash||10;earn(stats,n,'pickup');return '+€'+n}
  if(it.heal){stats.health=Math.min(100,stats.health+it.heal);return it.name+' · +'+it.heal+' tervist'}
  if(it.armour){stats.armour=Math.min(maxArmour,(stats.armour||0)+it.armour);return it.name+' · kaitse '+stats.armour}
  const gun=it.gun??selected,pack=Math.ceil((weapons[gun]?.pack||30)/(it.gun?1:2))
  const fresh=it.gun&&!stats.owned.includes(gun)
  if(fresh){stats.owned.push(gun);stats.owned.sort()}
  if(gun)stats.rounds[gun]+=pack;else stats.ammo+=pack
  return (fresh?it.name+' · uus relv':(weapons[gun]?.name||it.name)+' · +'+pack+' padrunit')
}
