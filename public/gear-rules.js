// B1623 (B917c, docs/architecture-review.md step 4): a player's gear as one plain record, the same on the page and on
// the server (server/gear.mjs): the guns owned, their rounds, grenades, the drone and its bombs, and the vest.
// The game keeps it in stats (weapons.js arm): stats.ammo holds the pistol's rounds, stats.rounds[i] gun i's.
// Free of the browser for tests.
import {weapons,grenade,drone,buyWeapon,buyRounds,buyGrenade,buyDrone,buyBomb} from './weapons.js'
import {shopOf,buy as shopBuy} from './shop-rules.js'
import {items,apply,maxArmour} from './pickup-rules.js'

export const GUNS=weapons.length
export const fields=['owned','ammo','rounds','grenades','drone','bombs','armour']
// More rounds than anyone can carry: a bound for the record, not a game rule (a pack is 10–60).
export const mostRounds=100000
const count=(v,most)=>Number.isSafeInteger(v)&&v>=0&&v<=most?v:null

// What a new page starts with (main.js arm({ammo:90})).
export const startKit=()=>({owned:[0],ammo:90,rounds:Array(GUNS).fill(0),grenades:0,drone:false,bombs:0,armour:0})
// The gear part of the game's stats, copied.
export const gearOf=stats=>({owned:[...(stats.owned||[0])],ammo:stats.ammo|0,rounds:[...(stats.rounds||[])],grenades:stats.grenades|0,
  drone:stats.drone===true,bombs:stats.bombs|0,armour:stats.armour|0})
// A record as the server keeps it, or null when anything in it is out of shape. The pistol is always owned, rounds
// are kept only for guns owned (the pistol's are in ammo, never in rounds[0]).
export function cleanGear(v){
  if(!v||typeof v!=='object'||Array.isArray(v)||!Array.isArray(v.owned)||v.owned.length>GUNS||!Array.isArray(v.rounds)||v.rounds.length!==GUNS)return null
  if(!v.owned.every(i=>Number.isInteger(i)&&i>=0&&i<GUNS))return null
  const owned=[...new Set([0,...v.owned])].sort((a,b)=>a-b)
  const ammo=count(v.ammo,mostRounds),grenades=count(v.grenades,grenade.max),bombs=count(v.bombs,drone.max),armour=count(v.armour,maxArmour)
  if(ammo==null||grenades==null||bombs==null||armour==null||typeof v.drone!=='boolean')return null
  const rounds=[]
  for(let i=0;i<GUNS;i++){
    const n=count(v.rounds[i],mostRounds)
    if(n==null)return null
    rounds.push(i&&owned.includes(i)?n:0)
  }
  return {owned,ammo,rounds,grenades,drone:v.drone,bombs,armour}
}
export const sameGear=(a,b)=>JSON.stringify(cleanGear(a))===JSON.stringify(cleanGear(b))

// One purchase at a counter, worked out from the game's own rules on a copy of the record, so the page and the server
// agree on the price and on what is handed over:
//   at 'arms'   the gun counters (prompts.js, hud.js arms): item a gun's number (the gun, or its rounds once owned),
//               'grenade', 'drone' or 'bomb', at weapons.js prices;
//   at 'rounds' the R key (weapons-play.js): a pack for an owned gun only;
//   at a shop's id (shop-rules.js, Alma äri): the menu id of a gun, a grenade or a vest, at that menu's price.
// Returns {cost, gear, text, gun?} or {why} (nothing changes). Money is not looked at here: the caller charges cost.
const BIG=1e9
export function purchase(g,at,item){
  const have=cleanGear(g)
  if(!have)return {why:'?'}
  const stats={...have,owned:[...have.owned],rounds:[...have.rounds],money:BIG}
  let ok=false,text='',gun
  if(at==='arms'||at==='rounds'){
    const i=Number.isInteger(item)&&item>=0&&item<GUNS?item:null
    if(at==='rounds'&&(i==null||!have.owned.includes(i)))return {why:'Sul pole seda relva'}
    if(i!=null){ok=have.owned.includes(i)?buyRounds(stats,i):buyWeapon(stats,i);gun=i;text=weapons[i].name+(have.owned.includes(i)?' · +'+weapons[i].pack+' padrunit':' · uus relv')}
    else if(item==='grenade'){ok=buyGrenade(stats);text='Granaat'}
    else if(item==='drone'){ok=buyDrone(stats);text='Droon'}
    else if(item==='bomb'){ok=buyBomb(stats);text='Drooni pomm'}
    else return {why:'?'}
    if(!ok)return {why:'Rohkem ei saa'}
  }else{
    const s=typeof at==='string'&&shopOf(at),i=s&&s.menu.find(x=>x.id===item)
    if(!i||!(i.gun!==undefined||i.grenade||i.armour))return {why:'Seda siin ei müüda'}
    const r=shopBuy(stats,s,item)
    if(!r.ok)return {why:r.text}
    text=r.text;gun=r.gun
  }
  const cost=BIG-stats.money
  if(!Number.isSafeInteger(cost)||cost<=0)return {why:'?'}
  return {cost,gear:cleanGear(stats),text,...gun!==undefined&&{gun}}
}

// What a found pack puts into the gear (pickup-rules.js apply), or null for one that brings no gear (cash, food,
// first aid). sel: the gun in hand, whose rounds an ammo pack fills.
export const gearKinds=new Set(Object.keys(items).filter(k=>k==='ammo'||items[k].armour||items[k].gun))
export function packed(g,item,sel=0){
  const have=cleanGear(g)
  if(!have||!item||!gearKinds.has(item.kind))return null
  const stats={...have,owned:[...have.owned],rounds:[...have.rounds],health:100,money:0}
  apply(stats,item,have.owned.includes(sel)?sel:0,weapons)
  return cleanGear({...stats,ammo:Math.min(stats.ammo,mostRounds),rounds:stats.rounds.map(n=>Math.min(n,mostRounds))})
}

// Where a claimed record goes past what its holder could have: each field over the most it may be (the last record
// the server accepted plus what it handed over since; the game itself only ever lowers them: shots, throws, a vest
// that soaks, an arrest). [{k, claim, most}], empty when nothing is over.
export function over(claim,most){
  const a=cleanGear(claim),b=cleanGear(most),out=[]
  if(!a||!b)return out
  for(const i of a.owned)if(!b.owned.includes(i))out.push({k:'gun',claim:i,most:null})
  if(a.ammo>b.ammo)out.push({k:'ammo',claim:a.ammo,most:b.ammo})
  for(let i=1;i<GUNS;i++)if(a.rounds[i]>b.rounds[i])out.push({k:'rounds'+i,claim:a.rounds[i],most:b.rounds[i]})
  for(const k of ['grenades','bombs','armour'])if(a[k]>b[k])out.push({k,claim:a[k],most:b[k]})
  if(a.drone&&!b.drone)out.push({k:'drone',claim:true,most:false})
  return out
}
// The most a holder may have after both: the higher of each field (two tabs of one identity, a new tab's start).
export function most(a,b){
  const x=cleanGear(a),y=cleanGear(b)
  if(!x||!y)return x||y
  return cleanGear({owned:[...x.owned,...y.owned],ammo:Math.max(x.ammo,y.ammo),rounds:x.rounds.map((n,i)=>Math.max(n,y.rounds[i])),
    grenades:Math.max(x.grenades,y.grenades),drone:x.drone||y.drone,bombs:Math.max(x.bombs,y.bombs),armour:Math.max(x.armour,y.armour)})
}
