// B2066: cars of one's own. Until now the game had none: any parked car may be driven off by anyone (server/rides.mjs).
// A car bought here (the phone's "Autod", public/autod.js) is the player's on the server (server/autod.mjs): it is brought
// to the street by the player, comes back when it is lost or wrecked (a fee), and its ride id starts with 'own-', so
// Kapajev and Jasper never buy it (a bought car must not become a money machine). Anyone may still steal it to drive.
import {cars} from './car-types.js'
import {cars as names} from './parody-names.js'
import {isOwn,isTrial} from './own-id-rules.js'
import {validDeck} from './yacht-rules.js'
import {rows as craftRows} from './craft-types.js'
import {homes} from './luxury-rules.js' // B2074
import {gateOfHouse,baysOf} from './luxury-room.js'

// The cars on sale, cheapest first: their vehicle type (motion.js), price in euros and a line.
// B2127: a row of car-types.js with a price is on sale by itself.
export const catalogue=cars.filter(c=>c.price).sort((a,b)=>a.price-b.price).map(({type,price,line})=>({type,price,line})).map(c=>({...c,name:names[c.type]||c.type}))
export const byType=Object.fromEntries(catalogue.map(c=>[c.type,c]))
// B2069: the helicopters and boats on sale (craft-types.js), owned, brought and sold by the rules of the cars.
export const crafts=craftRows.map(c=>({...c,name:c.make})).sort((a,b)=>a.price-b.price)
export const craftBy=Object.fromEntries(crafts.map(c=>[c.type,c]))
export const kindOf=type=>craftBy[type]?.kind||(Object.hasOwn(byType,type)?'car':'')
// The row of anything on sale, or undefined.
export const goods=type=>Object.hasOwn(craftBy,type)?craftBy[type]:Object.hasOwn(byType,type)?byType[type]:undefined
// Paint as the rides keep it (an integer, server/state.mjs validColor); css() for a swatch.
export const colors=[0xc8102e,0x0072ce,0x1d1d1f,0xf5f5f7,0x8a8d91,0x2e7d32,0xf2a900,0x5b2a86]
export const css=c=>'#'+c.toString(16).padStart(6,'0')
export const most=10 // cars one identity may own
export const mostCrafts=6 // helicopters and boats together
// Euros to bring a car to the street (free, karl #23710: it changes nothing in play), and to get back one that is a wreck
// or sank (the repair and the tow).
export const delivery=0
export const recovery=c=>Math.max(60,Math.round((goods(c.type)?.price||0)*.04))
// B2069: what the shop pays for a thing of one's own: half of what was paid for it, less the repair when it lies as a wreck.
// Never more than the price paid, whatever the table says by then.
export const resale=.5
export const sellFor=(c,wrecked=false)=>Math.max(0,Math.min(c.price,Math.floor(c.price*resale))-(wrecked?recovery(c):0))
// A car of one's own: its ride id. n is the identity's running number of cars.
export const ownId=(who,n)=>'own-'+String(who).replace(/[^a-z0-9]/gi,'').slice(0,10)+'-'+n
export {isOwn} from './own-id-rules.js'
export const validColor=(c,type)=>(craftBy[type]?.paints||colors).includes(c)
// Where the car is brought: a spot the page says, within reach of the player and not under them.
export const reach=40
export function spotOk(p,s){
  if(!s||![s.x,s.z,s.a].every(Number.isFinite)||!p||![p.x,p.z].every(Number.isFinite))return false
  const d=Math.hypot(s.x-p.x,s.z-p.z)
  return d<=reach&&d>=2
}

// ---- B2069: a helicopter or boat of one's own in the city: the shared state's 'craft:<id>', as a car's is 'ride:<id>'. owner is
// the connection of whoever flies or sails it; wear 3 is a wreck (a helicopter that crashed, a boat that sank).
export const craftKey=id=>'craft:'+id
// Where it is brought: the page finds the place (own-place-rules.js), the server lets it be this far from the player.
export const craftReach={heli:220,boat:420,yacht:500}
export const apartOf=type=>craftBy[type]?.kind==='yacht'?38:9 // B2079
export const apart=9 // metres between two of them
export const mostOut=40 // in the city at once, so the shared state stays small (server/state.mjs)
const craftFields=new Set(['id','type','color','x','y','z','a','owner','wear','on'])
export const validCraft=(key,o)=>!!o&&(isOwn(o.id)||isTrial(o.id))&&key===craftKey(o.id)&&o.id.length<60&&Object.hasOwn(craftBy,o.type)&&validColor(o.color,o.type)&&
  [o.x,o.y,o.z,o.a].every(Number.isFinite)&&Math.abs(o.y)<2000&&(o.owner===undefined||Number.isSafeInteger(o.owner))&&
  (o.on===undefined||craftBy[o.type].kind==='heli'&&JSON.stringify(validDeck(o.on))===JSON.stringify(o.on))&&
  (o.wear===undefined||Number.isFinite(o.wear)&&o.wear>=0&&o.wear<=3)&&Object.keys(o).every(k=>craftFields.has(k))
export function craftSpot(p,s,kind){
  if(!s||![s.x,s.y,s.z,s.a].every(Number.isFinite)||Math.abs(s.y)>1000||!p||![p.x,p.z].every(Number.isFinite))return false
  const d=Math.hypot(s.x-p.x,s.z-p.z)
  return d<=craftReach[kind]&&d>=2
}

// ---- B2073: the garage house at Vabaduse väljak (a real car park lies under the square). A garage of one's own is bought in
// "Autod" (2, 6 or 10 bays); an owned car driven to the gate goes into a free bay of it, and in the garage room (plugins/garaaz)
// it is driven out again, to the gate. A car in the garage is in no city: nobody can steal, shove or wreck it there.
export const garages=[{bays:2,price:2500},{bays:6,price:9000},{bays:10,price:18000}]
export const garageOf=bays=>garages.find(g=>g.bays===bays)||null
// A bigger garage costs the difference to the one already owned; a smaller one or the same is not sold.
export const upgradeCost=(have,bays)=>{const g=garageOf(bays);if(!g||bays<=(have||0))return null;return g.price-(garageOf(have)?.price||0)}
// The gate on the street (world metres): a point of the car streets on the west side of Vabaduse väljak, by Kaarli
// puiestee, where the real car park under the square is driven into (found with taxi.js nearest on the loaded tiles).
// A car driven out stands on it.
export const gate={x:494.7,z:479.2,a:0}
// The door for those on foot: on open ground beside the gate, off the street (tests/venues.test.mjs).
export const door={x:502.7,z:479.2}
export const gateReach=9 // metres from the gate a car may be put in from, on the server
export const exitSpot={x:gate.x,z:gate.z,a:gate.a}
export const atGate=(p,reach=gateReach)=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-gate.x,p.z-gate.z)<=reach
// The bays in the garage room: two rows facing a middle lane, 4 m apart (index 0 … 9).
export const bayAt=i=>({x:(Math.floor(i/2)-2)*4,z:i%2?4.5:-4.5,a:i%2?Math.PI:0})
export const freeBay=(bays,taken)=>{for(let i=0;i<bays;i++)if(!taken.includes(i))return i;return -1}

// ---- B2074: a luxury home has a garage of its own (luxury-rules.js: cars, gate). A car stands in the house at the square (bay) or in
// one of the player's homes (place: the home's id, slot: which of its bays), or in none. square: the name of the first in messages.
export const square='garaaz'
export const homeBays=id=>Object.hasOwn(homes,id)?baysOf(homes[id]):0
export const homeSlot=(id,i)=>homes[id]?.cars[i]
const gates=Object.fromEntries(Object.entries(homes).filter(([,h])=>h.cars.length).map(([id,h])=>[id,gateOfHouse(h)]))
export const homeGate=id=>gates[id]
// The home of these whose gate one stands at, or ''.
export const homeGateAt=(p,ids,reach=gateReach)=>ids.find(id=>gates[id]&&!!p&&Math.hypot(p.x-gates[id].x,p.z-gates[id].z)<=reach)||''
// Where a car driven out stands: at the gate, its back to it.
export const exitAt=id=>id&&gates[id]?{x:gates[id].x,z:gates[id].z,a:gates[id].a}:exitSpot
