import {validLayout} from '../public/plugins/home/layout.js'
import {vehicles} from '../public/motion.js'
import {weapons,grenade as bomb} from '../public/weapons.js'
import {validTable} from '../public/plugins/poker/rules.js'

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
export const validShots=({trace,traces,grenade,boom,w})=>(!trace||numbers(trace,6))&&
  (w===undefined||Number.isInteger(w)&&w>=0&&w<weapons.length)&&
  (traces===undefined||!!trace&&Array.isArray(traces)&&traces.length<=8&&traces.every(ray=>numbers(ray,6)))&&
  (!grenade||numbers(grenade,6))&&(!boom||numbers(boom,3))
// A blast counts only for a grenade the same player threw before: after the
// fuse, once, and no further than a throw can carry. thrown is that player's list.
export function allowGrenade(thrown,{grenade,boom},player,now){
  const fuse=bomb.fuse*1000
  while(thrown.length&&now-thrown[0].at>fuse+4000)thrown.shift()
  if(grenade){
    if(now-(thrown.at(-1)?.at??-Infinity)<bomb.delay*750||Math.hypot(grenade[0]-player.x,grenade[2]-player.z)>6)return false
    thrown.push({at:now,x:grenade[0],z:grenade[2]})
  }
  if(boom){
    const i=thrown.findIndex(g=>now-g.at>=fuse*.8&&Math.hypot(boom[0]-g.x,boom[2]-g.z)<45)
    if(i<0)return false
    thrown.splice(i,1)
  }
  return true
}
export const validColor=c=>Number.isInteger(c)&&c>=0&&c<=0xffffff
export function validState(room,v){
  if(!bounded(v)||JSON.stringify(v).length>24000)return false
  if(room==='city')return Object.entries(v).every(([key,o])=>point(o)&&(
    /^crate[0-4]$/.test(key)?Number.isFinite(o.y):
    key.startsWith('ride:')&&typeof o.id==='string'&&key==='ride:'+o.id&&Object.hasOwn(vehicles,o.type)&&
      (o.sank===undefined||Number.isFinite(o.sank))&&(o.turbo===undefined||typeof o.turbo==='boolean')&&(o.wear===undefined||[0,1,2,3].includes(o.wear))&&(o.color===undefined||validColor(o.color))&&Number.isFinite(o.a)))
  if(room==='home')return validLayout(v)
  if(room==='arena')return (v.scores===undefined||Array.isArray(v.scores)&&v.scores.length===2&&v.scores.every(Number.isSafeInteger))&&
    (v.teams===undefined||v.teams&&Object.values(v.teams).every(t=>t===0||t===1))&&Number.isFinite(v.end)&&
    (v.round===undefined||Number.isSafeInteger(v.round))
  if(room==='horse')return Number.isSafeInteger(v.turn)&&(!v.challenge||v.attempt)&&
    (!v.attempt||point(v.attempt)&&[v.attempt.X,v.attempt.Z,v.attempt.t,v.attempt.by].every(Number.isFinite))&&
    (!v.scores||Object.values(v.scores).every(Number.isSafeInteger))
  // Poker: one table under g, every field whitelisted and typed (rules.js), since the table HUD shows it to everyone seated.
  if(room==='poker')return Object.keys(v).every(k=>k==='g')&&(v.g===undefined||validTable(v.g))
  return true
}