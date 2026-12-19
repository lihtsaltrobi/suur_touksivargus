// The city arsenal, kept free of the browser so it can be tested. Minigames use
// the pistol only. Damage is per bullet or pellet; a player has 100 health.
export const weapons=[
  {name:'Püstol',damage:25,delay:.2,range:68,spread:1,heat:1,kick:1,side:.25,drift:.6,keep:.2,back:9,pack:30,packPrice:10,tone:1},
  {name:'Automaat',price:300,damage:12,delay:.1,range:75,spread:1.2,heat:.5,kick:.45,side:.5,climb:.09,keep:.35,back:4,shake:.015,auto:true,pack:60,packPrice:20,tone:1.35},
  {name:'Haavlipüss',price:450,damage:11,delay:.9,range:30,spread:.6,heat:1,kick:2.6,side:.15,keep:.15,back:5,shake:.07,pellets:8,cone:.07,pack:12,packPrice:20,tone:.6},
  {name:'Snaiper',price:900,damage:80,head:100,delay:1.5,range:200,spread:1,hip:.07,heat:1,kick:3,side:.2,drift:1,keep:.1,back:3,shake:.1,fov:14,scope:true,pack:10,packPrice:30,tone:.45}
]
export const grenade={price:40,max:5,radius:7,damage:90,fuse:2.2,delay:.8}
// The drone is bought once with a few bombs, and again only after it was shot
// down. range and ceiling are metres from the pilot and above the ground,
// battery is seconds of flight.
export const drone={price:350,bombs:3,max:5,bombPrice:50,delay:1.2,health:50,range:120,ceiling:35,battery:60}
export {armory} from './service-places.js'

// The pistol's rounds stay in stats.ammo, which the minigames and the HUD share.
export const arm=stats=>Object.assign(stats,{owned:[0],rounds:[0,0,0,0],grenades:0,drone:false,bombs:0})
export const roundsOf=(stats,i)=>i?stats.rounds[i]:stats.ammo
export function addRounds(stats,i,n){if(i)stats.rounds[i]+=n;else stats.ammo+=n}
function pay(stats,price){
  if(stats.money<price)return false
  stats.money-=price
  return true
}
export function buyRounds(stats,i){
  const {pack,packPrice}=weapons[i]
  if(!stats.owned.includes(i)||!pay(stats,packPrice))return false
  addRounds(stats,i,pack)
  return true
}
// A new weapon comes with one pack of rounds.
export function buyWeapon(stats,i){
  if(stats.owned.includes(i)||!pay(stats,weapons[i].price))return false
  stats.owned.push(i);stats.owned.sort()
  addRounds(stats,i,weapons[i].pack)
  return true
}
export function buyGrenade(stats){
  if(stats.grenades>=grenade.max||!pay(stats,grenade.price))return false
  stats.grenades++
  return true
}
export function buyDrone(stats){
  if(stats.drone||!pay(stats,drone.price))return false
  stats.drone=true;stats.bombs=Math.max(stats.bombs,drone.bombs)
  return true
}
export function buyBomb(stats){
  if(!stats.drone||stats.bombs>=drone.max||!pay(stats,drone.bombPrice))return false
  stats.bombs++
  return true
}
export function cycle(stats,selected,step){
  const {owned}=stats,n=owned.length
  return owned[(owned.indexOf(selected)+step+n)%n]
}
// An arrest takes the ammunition; the guns, the drone and the vest stay (B1629: arrest-rules.js seize, the same rule).
export function confiscate(stats){stats.ammo=0;stats.rounds.fill(0);stats.grenades=stats.bombs=0}

// The victim works out the damage from the table, so a message cannot ask for more.
export function hitDamage(index,count,head){
  const g=Number.isInteger(index)&&weapons[index]||weapons[0]
  const n=Number.isInteger(count)?Math.max(1,Math.min(g.pellets||1,count)):1
  return Math.min(100,(head&&g.head||g.damage)*n)
}
export const blastDamage=d=>d<grenade.radius?Math.round(grenade.damage*(1-d/grenade.radius)):0
