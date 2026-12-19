// B1627 (docs/architecture-review.md step 8): the damage one player does to another, one set of rules for the page
// (wounds.js, weapons-play.js, melee.js) and the server (server/health.mjs), so the server's numbers are the game's.
// A shot: hitDamage (weapons.js) per bullet or pellet, the head multiplier of its gun. A punch or kick: strikeDamage
// (fists.js), a guard lets guard.share through. A blast: blastDamage (weapons.js) by the distance to its centre, half
// (rounded up) inside a closed vehicle. Then the vest (pickup-rules.js soak) and Kilbinahk (powers-rules.js take).
import {hitDamage,blastDamage} from './weapons.js'
import {strikeDamage,knock} from './fists.js'
import {soak} from './pickup-rules.js'
import {vehicles} from './motion.js'
import {kinds} from './powers-rules.js'
export {hitDamage,blastDamage,strikeDamage}

// A closed vehicle (a car, a van, a bus: one with mass) takes half of a blast; the same test as physics.js enclosed.
export const enclosed=type=>typeof type==='string'&&Object.hasOwn(vehicles,type)&&!!vehicles[type].mass
export const shotHurt=(w,n,head)=>hitDamage(w,n,head===true)
export function blastHurt(d,ride){
  const h=blastDamage(d)
  return h&&enclosed(ride)?Math.ceil(h/2):h
}
// What a hit of amount does to a player with armour (the vest) and tough (Kilbinahk's take, or undefined): the
// health it takes and the armour left. The page's damage() applied exactly this before (soak, then times toughness).
export function taken(amount,armour,tough){
  const s={armour:armour||0},left=soak(s,amount)
  return {dmg:left*(tough??1),armour:s.armour}
}
// Kilbinahk's share of a hit while it is on.
export const shield=kinds.shield.take
// A Nokauthaak that lands: the fallen fighter keeps at most knock.health, never less than 1 (melee.js counterBlow).
export const koHealth=hp=>Math.max(1,Math.min(hp,knock.health))
// The server's mode (env HEALTH_SERVER): 'on' the server keeps health and decides PvP damage and death for pages that
// say they can take it; 'shadow' (the default) it only works it out, compares and logs; 'off' nothing.
export const modes=['on','shadow','off']
export const modeOf=env=>env==='on'||env==='off'?env:'shadow'
