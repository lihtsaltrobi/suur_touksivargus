import {vehicles} from '../public/motion.js'
import {validTyres} from '../public/tyres.js'
import {validCrush} from '../public/crush-rules.js'
import {validGlass,validLamps} from '../public/glass-rules.js'
import {weapons,drone,grenade as bomb} from '../public/weapons.js'
import {validCraft,validAir,airKey} from '../public/heli-rules.js'
import {validCraft as validOwn} from '../public/autod-rules.js' // B2069
import {validDeck} from '../public/ferry-rules.js'
import {validTow} from '../public/farm-machines-rules.js'
import {validHorse,most as horsesOut} from '../public/riding-rules.js'
import {validSlid} from '../public/shoved-rules.js' // B1996
import {validFell} from '../public/topple-rules.js' // B1997
import {validCrash,MOST as crashes} from '../public/accident-rules.js'
import {validJack,MOST as jacks} from '../public/carjack-rules.js'
import {validTake,MOST as buses} from '../public/bus-take-rules.js'
import {validBoard,MOST as boards} from '../public/board-rules.js'
import {validBroke,MOST as brokenMost} from '../public/breakables-rules.js'
import {validDoor,MOST as doorsMost} from '../public/door-rules.js'
import {validMoved,MOST as movedMost} from '../public/grab-rules.js'
import {validWord,MOST as ferryWords} from '../public/ferry-cars-rules.js' // B2387
import {validRep} from '../public/stats-rules.js'
export {validRep}
import {validWealth,ranking} from '../public/bank-rules.js'
export {validWealth}
import {moves,parry} from '../public/fists.js'
// B907: a parry event names the attacker (to) and the move. It is relayed only
// from a player that attacker hit moments ago, so nobody can stagger others at will.
export const validParry=(v,struck,now)=>!!v&&typeof v==='object'&&Number.isSafeInteger(v.to)&&typeof v.k==='string'&&Object.hasOwn(moves,v.k)&&
  struck?.by===v.to&&now-struck.at>=0&&now-struck.at<parry.after
import {syncedPet} from '../public/pet-rules.js'
// B855: a walked pet, on foot in the city near its owner; the name is cleaned like player names.
export const petOf=(v,q,seated)=>seated?undefined:syncedPet(v,q)
// B882: fallen characters and remembrance candles, in memory for the session.
export {memorialBook} from '../public/cemetery-rules.js'
import {parseId} from '../public/transit.js'
// B979: the bus, trolleybus or tram a rider is in, as line:departure from the shared timetable.
export const validBus=id=>typeof id==='string'&&parseId(id)?id:undefined
import {validStand} from '../public/buswalk-rules.js'
import {isSpecial} from '../public/special-tram.js' // B2014
import {bodyOf} from '../public/transit-kinds-rules.js'
import {known} from '../public/tyre-rules.js' // B2291
// B1362: where a rider stands in that vehicle, clamped to its kind's cabin; lines: {mode, ref, index} of each line.
// B1821: which body it is follows from the line and the departure.
export const standOf=(bus,s,lines)=>{
  if(!bus)return undefined
  const {index,k}=parseId(bus),line=isSpecial(index)?{mode:4,index}:lines[index]
  return line?validStand(s,bodyOf(line,k)):undefined
}
import {cityItem,dropKinds,respawn,dropLife,cityReach,dropReach} from '../public/pickup-rules.js'

// Bound public room snapshots before broadcasting them to other browsers.
export function bounded(value,depth=0){
  if(depth>6)return false
  if(typeof value==='number')return Number.isFinite(value)
  if(typeof value==='string')return value.length<=256
  if(!value||typeof value!=='object')return true
  return Object.entries(value).every(([key,v])=>key.length<96&&!['__proto__','constructor','prototype'].includes(key)&&bounded(v,depth+1))
}
// Player names are drawn by other clients: drop control and format characters (bidi, zero-width), collapse spaces, keep 16 code points.
export const playerName=s=>typeof s==='string'?[...s.replace(/\p{C}/gu,'').replace(/\s+/g,' ').trim()].slice(0,16).join('').trim():''
const point=o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.z)&&Math.max(Math.abs(o.x),Math.abs(o.z))<500000
// Shots and grenades are drawn by every client: fixed-length lists of finite numbers only.
const numbers=(list,n)=>Array.isArray(list)&&list.length===n&&list.every(Number.isFinite)
export const validShots=({trace,traces,grenade,bomb,boom,w,tyre})=>(!trace||numbers(trace,6))&&
  (tyre===undefined||!!tyre&&typeof tyre==='object'&&[0,1,2,3].includes(tyre.wheel)&&Number.isSafeInteger(tyre.to))&&
  (w===undefined||Number.isInteger(w)&&w>=0&&w<weapons.length)&&
  (traces===undefined||!!trace&&Array.isArray(traces)&&traces.length<=8&&traces.every(ray=>numbers(ray,6)))&&
  (!grenade||numbers(grenade,6))&&(!bomb||numbers(bomb,6))&&(!boom||numbers(boom,3))
// A pilot's drone in a player snapshot: on foot in the city and within radio range.
export function droneOf({room,ride,seat,x,y,z,drone:d}){
  if(room!=='city'||ride||seat||!d||!numbers([d.x,d.y,d.z,d.a],4))return undefined
  if(Math.hypot(d.x-x,d.z-z)>drone.range+12||Math.abs(d.y-y)>150)return undefined
  return {x:d.x,y:d.y,z:d.z,a:d.a}
}
// A blast counts only for a grenade the same player threw before: after the
// fuse, once, and no further than a throw can carry. thrown is that player's list.
export function allowGrenade(thrown,{grenade,bomb:dropped,boom},player,now){
  const fuse=bomb.fuse*1000
  while(thrown.length&&now-thrown[0].at>fuse+4000)thrown.shift()
  if(grenade){
    if(now-(thrown.at(-1)?.at??-Infinity)<bomb.delay*750||Math.hypot(grenade[0]-player.x,grenade[2]-player.z)>6)return false
    thrown.push({at:now,x:grenade[0],z:grenade[2]})
  }
  // A bomb leaves the player's own drone and bursts on impact, so it has no fuse.
  if(dropped){
    const d=player.drone
    if(!d||now-(thrown.at(-1)?.at??-Infinity)<drone.delay*750||Math.hypot(dropped[0]-d.x,dropped[1]-d.y,dropped[2]-d.z)>8)return false
    thrown.push({at:now,x:dropped[0],z:dropped[2],wait:0,reach:36})
  }
  if(boom){
    const i=thrown.findIndex(g=>now-g.at>=(g.wait??fuse*.8)&&Math.hypot(boom[0]-g.x,boom[2]-g.z)<(g.reach??45))
    if(i<0)return false
    thrown.splice(i,1)
  }
  return true
}
export const validColor=c=>Number.isInteger(c)&&c>=0&&c<=0xffffff
export function validState(room,v){
  if(!bounded(v)||JSON.stringify(v).length>24000)return false
  if(room==='city')return Object.keys(v).filter(k=>k.startsWith('horse:')).length<=horsesOut&&Object.keys(v).filter(k=>k.startsWith('crash:')).length<=crashes&&Object.keys(v).filter(k=>k.startsWith('jack:')).length<=jacks&&Object.keys(v).filter(k=>k.startsWith('bus:')).length<=buses&&Object.keys(v).filter(k=>k.startsWith('getin:')).length<=boards&&Object.keys(v).filter(k=>k.startsWith('broke:')).length<=brokenMost&&Object.keys(v).filter(k=>k.startsWith('door:')).length<=doorsMost&&Object.keys(v).filter(k=>k.startsWith('moved:')).length<=movedMost&&Object.keys(v).filter(k=>k.startsWith('fc:')).length<=ferryWords&&Object.entries(v).every(([key,o])=>key.startsWith('fc:')?validWord(key,o):point(o)&&(
    /^crate[0-4]$/.test(key)?Number.isFinite(o.y):
    key==='jar:ootesaal'?Number.isSafeInteger(o.sum)&&o.sum>0&&o.sum<1e7: // B1080: the accordion player's hat
    key==='heli'||key==='heli2'||key==='plane'||key==='plane2'||key==='jetpack'?validCraft(o):
    airKey.test(key)?validAir(o): // B2152
    key.startsWith('craft:')?validOwn(key,o): // B2069: a helicopter or a boat of somebody's own
    key.startsWith('crash:')?validCrash(key,o): // B1193: an accident in the traffic
    key.startsWith('bus:')?validTake(key,o): // B2443: a bus of a line somebody takes or has driven off with
    key.startsWith('jack:')?validJack(key,o): // B2426: a car somebody is being pulled out of
    key.startsWith('getin:')?validBoard(key,o): // B2453: a car somebody is at the door of
    key.startsWith('broke:')?validBroke(key,o): // B1200: a thing of the street that is broken or carried off
    key.startsWith('door:')?validDoor(key,o): // B1160: a door or a gate last opened or shut
    key.startsWith('moved:')?validMoved(key,o): // B1159: where a thing moved by hand came to rest
    key.startsWith('horse:')?validHorse(key,o): // B1800: a horse ridden or left somewhere
    key.startsWith('tow:')?validTow(key,o): // B1563: Lapitalu's trailer and cultivator where they were left // B933, B1395, B1572: the parked helicopters and planes and their pilots
    key.startsWith('ride:')&&typeof o.id==='string'&&key==='ride:'+o.id&&typeof o.type==='string'&&Object.hasOwn(vehicles,o.type)&&
      (o.sank===undefined||Number.isFinite(o.sank))&&(o.turbo===undefined||typeof o.turbo==='boolean')&&(o.taxi===undefined||o.taxi===true)&&(o.police===undefined||o.police===true)&&(o.doors===undefined||o.doors===true)&&(o.mupo===undefined||o.mupo===true)&&(o.crush===undefined||validCrush(o.crush))&&(o.slid===undefined||validSlid(o.slid,o))&&(o.fell===undefined||validFell(o.fell,o))&&(o.glass===undefined||validGlass(o.glass))&&(o.lamps===undefined||validLamps(o.lamps))&&(o.wear===undefined||Number.isFinite(o.wear)&&o.wear>=0&&o.wear<=3)&&(o.tyres===undefined||validTyres(o.tyres))&&(o.color===undefined||validColor(o.color))&&
      (o.rubber===undefined||known(o.rubber))&&(o.fitted===undefined||Number.isFinite(o.fitted))&&(o.song===undefined||Number.isFinite(o.song))&& // B2291
      (o.charge===undefined||Number.isFinite(o.charge)&&o.charge>=0&&o.charge<=1)&&(o.parked===undefined||Number.isFinite(o.parked))&&(o.deck===undefined||validDeck(o.deck))&&Number.isFinite(o.a))) // B1512: on a ferry's deck // B1028: scooter battery
  if(room==='arena')return (v.scores===undefined||Array.isArray(v.scores)&&v.scores.length===2&&v.scores.every(Number.isSafeInteger))&&
    (v.teams===undefined||v.teams&&Object.values(v.teams).every(t=>t===0||t===1))&&Number.isFinite(v.end)&&
    (v.round===undefined||Number.isSafeInteger(v.round))
  if(room==='horse')return Number.isSafeInteger(v.turn)&&(!v.challenge||v.attempt)&&
    (!v.attempt||point(v.attempt)&&[v.attempt.X,v.attempt.Z,v.attempt.t,v.attempt.by].every(Number.isFinite))&&
    (!v.scores||Object.values(v.scores).every(Number.isSafeInteger))
  // B2070: the casino's tables are the server's own (casino-tables.mjs): no page writes that room.
  if(room==='kasiino')return Object.keys(v).length===0
  return true
}
// B906: who took which pickup. The server is single-threaded, so the first
// claim wins; taken ids stay listed until the item respawns (or the drop is
// gone), so a later claim reads "taken" instead of "gone".
export function pickupLedger(){
  const taken=new Map(),drops=new Map()
  let serial=0
  const tidy=now=>{
    for(const [id,until] of taken)if(now>=until)taken.delete(id)
    for(const [id,d] of drops)if(now>=d.until)drops.delete(id)
  }
  return {
    take(id,player,now){
      tidy(now)
      if(taken.has(id))return {error:'taken'}
      const item=drops.get(id)||cityItem(id)
      if(!item)return {error:'gone'}
      if(player.room!=='city'||player.ride||!point(player)||Math.hypot(item.x-player.x,item.z-player.z)>(item.drop?dropReach:cityReach))return {error:'far'}
      drops.delete(id)
      const until=now+(item.drop?dropLife:respawn)
      taken.set(id,until)
      return {item,until}
    },
    // A downed officer's gear, reported by the client whose chase it was.
    drop(d,player,now){
      tidy(now)
      if(!d||!dropKinds.includes(d.kind)||!point(d)||!Number.isFinite(d.y)||player.room!=='city'||Math.hypot(d.x-player.x,d.z-player.z)>80||drops.size>=64)return
      const item={id:'d'+(++serial),kind:d.kind,x:d.x,y:d.y,z:d.z,drop:true,until:now+dropLife}
      drops.set(item.id,item)
      return item
    },
    snapshot(now){tidy(now);return {taken:Object.fromEntries(taken),drops:[...drops.values()]}}
  }
}
// B902: the board of pages from before B2227 (server/rich.mjs has the list now). The latest wealth each player reported. Those online now and those seen within the last hour are ranked;
// older ones and overflow are dropped. B1622: a row is a player identity's (key, e.g. 'id:'+uid, B1368), shown under
// the name it last reported with, so two players called Mari are two rows. Nothing is stored: there are no
// name-keyed rows from before to carry over, the board fills again from the reports after a restart.
export function wealthBoard(keep=3600e3,size=200){
  const rows=new Map()
  const tidy=now=>{
    for(const [key,r] of rows)if(now-r.seen>keep)rows.delete(key)
    while(rows.size>size)rows.delete([...rows.values()].reduce((u,v)=>v.seen<u.seen?v:u).key)
  }
  return {
    report(key,name,o,now){const v=key&&name&&validWealth(o);if(v){rows.set(key,{key,name,...v,seen:now});tidy(now)};return !!v},
    // The top n; online is a set of keys, mine the asking player's key (its row says me: true).
    top(now,online=new Set(),n=10,mine){
      tidy(now)
      return ranking([...rows.values()],n).map(({key,name,cash,bank,at,cheat})=>({name,cash,bank,at,cheat,online:online.has(key),...key===mine&&{me:true}}))
    },
    // The key of the richest row, or undefined.
    leader(now){tidy(now);return ranking([...rows.values()],1)[0]?.key}
  }
}
