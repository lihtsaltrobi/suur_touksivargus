import {weapons,grenade,drone} from './weapons.js'
import {crimes,maxWanted} from './chase.js'
import {mostDebt} from './market-rules.js'
import {maxArmour} from './pickup-rules.js'
import {validFood} from './bite-rules.js'
import {purse,carry} from './purse.js'
import {wakeNote} from './knockout-rules.js'
import {insurance} from './employ.js'
import {appearance} from './appearance.js'
import {inWorld} from './start-rules.js'
import {validDive} from './sub-rules.js'
import {validBerth} from './sub-crew-rules.js'
import {validDeck} from './yacht-rules.js'
// Session resume: a reload of the same tab, above all through the update button, puts the player back where they were.
// sessionStorage, not localStorage: it is per tab, it survives location.reload() and F5, and it is gone once the tab
// closes, so a later visit starts normally. Money is not in it (B1496): the server keeps it per identity (purse.js).
// B1623: the server keeps the gear per identity too (gear.js); a tab resumed from here keeps this snapshot's gear.
const GUNS=weapons.length,KEY='resume',PLAIN=30*60e3,UPDATE=6*3600e3
const real=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi
const count=v=>real(v,0,1e9)?Math.floor(v):null
// Inside a minigame room the snapshot keeps the city return position the engine restores on exit.
export function snapshot({p,stats,w,pitch=.126,selected=0,bus=null,deck=null,dive=null,berth=null},now=Date.now(),update=false){
  const at=w.game&&w.back||p
  return {v:1,bus:w.game?null:bus,deck:w.game?null:deck,dive:w.game?null:dive,berth:w.game?null:berth,t:now,update,x:at.x,y:at.y,z:at.z,a:at.a,pitch,health:stats.health,ammo:stats.ammo,wanted:w.game?0:w.wanted||0,crime:w.game?'':w.crime||'',
    owned:stats.owned,rounds:stats.rounds,grenades:stats.grenades,drone:stats.drone===true,bombs:stats.bombs||0,armour:stats.armour||0,armed:!w.game&&w.fists===false,debt:stats.debt||0,snack:stats.snack||null,selected}
}
// A plain reload resumes within 30 minutes. The update button's reload is honoured for six hours, as long as a tab can
// plausibly wait on a slow reload. Anything else, or any value out of range, is null: the normal join flow.
export function validate(s,now=Date.now()){
  if(!s||typeof s!=='object'||s.v!==1||!real(s.t,0,Infinity))return null
  const age=now-s.t
  if(age< -60e3||age>(s.update===true?UPDATE:PLAIN))return null
  if(!real(s.x,-5e5,5e5)||!real(s.z,-5e5,5e5)||!real(s.y,-100,1000)||!real(s.a,-1e6,1e6)||!real(s.health,0,100))return null
  const ammo=count(s.ammo)
  if(ammo==null||s.money!==undefined&&count(s.money)==null)return null
  const out={x:s.x,y:s.y,z:s.z,a:Math.atan2(Math.sin(s.a),Math.cos(s.a)),pitch:real(s.pitch,-.48,.84)?s.pitch:.126,
    health:Math.round(s.health),ammo,wanted:real(s.wanted,0,maxWanted)?s.wanted:0,update:s.update===true,spawn:false}
  // The arsenal (weapons.js): owned guns with the pistol always kept, their rounds, grenades and the selected gun.
  // Saves from before the arsenal keep only the pistol. Swimming, falls and animations are not saved.
  // B1886: the vest and whether the gun was in the hand; without them a reload took both off, on the server too (gear.js).
  const owned=Array.isArray(s.owned)?[...new Set([0,...s.owned.filter(i=>Number.isInteger(i)&&i>=0&&i<GUNS)])].sort():[0]
  const rounds=Array.from({length:GUNS},(_,i)=>i&&owned.includes(i)&&count(s.rounds?.[i])||0)
  const grenades=Number.isInteger(s.grenades)&&s.grenades>=0&&s.grenades<=grenade.max?s.grenades:0
  out.crime=out.wanted&&Object.values(crimes).includes(s.crime)?s.crime:''
  const bombs=Number.isInteger(s.bombs)&&s.bombs>=0&&s.bombs<=drone.max?s.bombs:0
  const debt=Number.isInteger(s.debt)&&s.debt>0&&s.debt<=mostDebt?s.debt:0
  const armour=Number.isInteger(s.armour)&&s.armour>=0&&s.armour<=maxArmour?s.armour:0
  Object.assign(out,{owned,rounds,grenades,drone:s.drone===true,bombs,armour,armed:s.armed===true,debt,snack:validFood(s.snack)||null,selected:owned.includes(s.selected)?s.selected:0,bus:validBus(s.bus),deck:validDeck(s.deck)||null,dive:validDive(s.dive),berth:validBerth(s.berth)})
  // A save from before B1496 still carries the tab's cash: the purse carries it over once (purse.js legacy).
  if(s.money!==undefined)out.money=count(s.money)
  // A knockout already respawns at once in main.js, so 0 health is a save that raced it: apply the same respawn rules.
  if(out.health<1)Object.assign(out,{health:100,armour:0,armed:false,wanted:0,crime:'',spawn:true})
  return out
}
// B1085: the bus or coach departure a passenger sat in (transit.js vehicleId), their chosen stop,
// the stop they got on at and a pending E, so a reload puts them back on the same trip.
const stop=v=>Number.isInteger(v)&&v>=0&&v<1000
export function validBus(b){
  if(!b||typeof b!=='object'||typeof b.id!=='string'||!/^\d{1,4}:\d{1,10}$/.test(b.id)||!stop(b.boarded))return null
  return {id:b.id,dest:stop(b.dest)?b.dest:null,boarded:b.boarded,off:b.off===true,ticket:b.ticket===true,...typeof b.lead==='number'&&b.lead>0&&b.lead<864e5?{lead:b.lead}:{}}
}
export const encode=s=>JSON.stringify(s)
export function decode(text,now=Date.now()){
  try{return validate(JSON.parse(text),now)}catch{return null}
}

// B1620: what the server kept for this identity (server/players.mjs), sent once with the who reply: the last spot on
// foot in the city {x,z,a} and the look {look,profile}. Null when neither is usable. main.js decides whether to take it:
// a tab that resumed its own snapshot (newer, and with health, weapons and the bus seat) or a start picked on the
// welcome screen keeps its place, and so does a player who has already walked off the spawn; the look comes only to a
// browser that had none of its own (join.js blank).
export function kept(r){
  if(!r||typeof r!=='object')return null
  const out={}
  if(inWorld(r.x,r.z))out.spot={x:r.x,z:r.z,a:real(r.a,-1e6,1e6)?Math.atan2(Math.sin(r.a),Math.cos(r.a)):0}
  if(Number.isInteger(r.look)&&r.profile&&typeof r.profile==='object')out.look={look:r.look&3,profile:appearance(r.profile,r.look&3)}
  return out.spot||out.look?out:null
}

// Browser side. Tests under ?test start at the spawn unless a page opts in with sessionStorage 'resume-test'.
let settle=null,updating=false,hold=null,landing=null
const store=()=>{try{return sessionStorage}catch{return null}}
const enabled=()=>location.search!=='?test'||store()?.getItem('resume-test')==='1'
function reloaded(){
  const nav=performance.getEntriesByType?.('navigation')[0]
  return !nav||nav.type==='reload'
}
// The saved snapshot, or null. Only a reload of this tab resumes: a link, a typed address or a new tab joins normally.
export function load(){
  try{return enabled()&&reloaded()&&decode(store()?.getItem(KEY))||null}catch{return null}
}
// The update button waits for this before it reloads: leave the room, park the ride, then save.
export async function beforeReload(){
  updating=true
  try{await Promise.race([settle?.(),new Promise(r=>setTimeout(r,2000))])}catch{}
}
// Ground under a far resume can arrive after the player: hold them still until the tile's terrain is in (at most 8 s).
// B1725: a tile builds flat (height 0) when its terrain is late, and the city's datum is the office, so by the sea the
// real ground is metres lower: a player let go before the terrain is in drops onto it and takes fall damage. A tile's
// terrain is known once it is built in (grid) or has come back empty or failed (flat is then the truth).
export const HOLD=8000
export const terrainKnown=t=>!!t&&('grid' in t||!!t.arrived?.has('terrain')&&!t.pending?.terrain)
// Whether to keep holding: `ground` marks a spot whose y is only a placeholder (a start, a wake-up), put on the ground
// on release; a resumed y (a roof, an upper floor) waits for the houses too, up to 2 s, unless it is on the ground.
export function held({age,known,gap,houses,ground}){
  if(age>=HOLD)return false
  if(!known)return true
  return !ground&&gap>.6&&!(houses||age>2000)
}
let placed=-Infinity
// Milliseconds since the player was last let go at a placed spot (fall-rules.js settling).
export const sincePlaced=()=>performance.now()-placed
export function holding(town,p){
  if(!hold)return false
  const t=town.current(p.x,p.z),known=terrainKnown(t)
  if(held({age:performance.now()-hold.at,known,gap:Math.abs(p.y-town.height(p.x,p.z)),houses:!!t?.lod,ground:hold.ground}))return true
  if(hold.ground)p.y=town.height(p.x,p.z,-Infinity)+.09 // the ground itself: a deck within a step is climbed onto by walking
  hold=null;placed=performance.now();return false
}
// B1725: put the player on the ground at x,z once its terrain is known (a wake-up at the hospital).
export function place(){hold={at:performance.now(),ground:true};placed=performance.now()}
// B1452: reaching the ground doesn't mean that all the houses have
// arrived. Recheck new sets of walls while still at the saved spot.
export function checkLanding(town,p,find){
  if(!landing)return
  if(p.room!=='city'||p.ride||p.seat||Math.hypot(p.x-landing.x,p.z-landing.z)>4){
    landing=null;return
  }
  let changed=false
  for(const t of town.tiles.values())if(t.built&&!landing.seen.has(t.solids)){
    landing.seen.add(t.solids);changed=true
  }
  if(!changed)return
  const spot=find(landing.dry)
  if(spot){
    landing.x=spot.x;landing.z=spot.z
    return spot
  }
}
// B1482: a start chosen on the welcome screen (start-map.js) lands the same way, and off the water as well.
export function arrive({x,z,a},p){
  Object.assign(p,{x,z,a,y:.1})
  landing={x,z,dry:true,seen:new WeakSet()};place(p)
}
export function restore(s,{p,stats,w,net,spawn,pitch,weapon,toast}){
  try{
    landing=hold=null
    net.spread=false
    if(!s.spawn)landing={x:s.x,z:s.z,seen:new WeakSet()}
    if(s.spawn){Object.assign(p,spawn);place()}
    else{Object.assign(p,{x:s.x,y:s.y,z:s.z,a:s.a});pitch.set(s.pitch);hold={at:performance.now(),ground:false};placed=performance.now()}
    if(s.money!=null)carry(s.money)
    const note=s.spawn?wakeNote(stats.money,insurance()):''
    if(s.spawn)purse.respawn(insurance()) // B1656, B1697: the fee, none below the starting cash
    Object.assign(stats,{health:s.health,ammo:s.ammo,owned:s.owned,rounds:s.rounds,grenades:s.grenades,drone:s.drone,bombs:s.bombs,armour:s.armour,debt:s.debt,snack:s.snack})
    w.wanted=s.wanted;w.crime=s.crime;w.fists=!s.armed;weapon.set(s.selected)
    toast(s.spawn?'Tagasi Industry62 juures · '+note:'Jätkad sealt, kus pooleli jäi')
  }catch{landing=hold=null;Object.assign(p,spawn)}
}
// Save every 1.5 s, when the tab is hidden and when the page goes away. Riders resume on foot where they were: the
// ride is parked through the normal shared dismount (awaited by the update button, best effort on a plain reload).
// Bus and coach passengers keep their seat instead (bus(), busride.js reseat), and whoever is aboard a yacht their place on it (B2187,
// deck(), yacht-play.js reboard).
export function watch({p,stats,w,pitch,weapon,exit,dismount,bus=()=>null,deck=()=>null,dive=()=>null,berth=()=>null}){
  const save=()=>{try{if(enabled())store()?.setItem(KEY,encode(snapshot({p,stats,w,pitch:pitch.get(),selected:weapon.get(),bus:bus(),deck:deck(),dive:dive(),berth:berth()},Date.now(),updating)))}catch{}}
  const leave=()=>{
    if(!enabled())return
    try{exit()}catch{}
    try{if(p.ride||p.seat)dismount()}catch{}
  }
  settle=async()=>{
    leave()
    for(let i=0;i<30&&p.ride;i++)await new Promise(r=>setTimeout(r,50))
    save()
  }
  setInterval(save,1500)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  addEventListener('pagehide',e=>{if(!e.persisted)leave();save()})
}
