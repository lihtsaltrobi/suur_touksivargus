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
export function validState(room,v){
  if(!bounded(v)||JSON.stringify(v).length>24000)return false
  if(room==='city')return Object.entries(v).every(([key,o])=>point(o)&&(
    /^crate[0-4]$/.test(key)?Number.isFinite(o.y):
    key.startsWith('ride:')&&typeof o.id==='string'&&key==='ride:'+o.id&&['Car','Bolt','Van','Moto'].includes(o.type)&&
      (o.wear===undefined||[0,1,2,3].includes(o.wear))&&Number.isFinite(o.a)))
  if(room==='home')return Array.isArray(v.items)&&v.items.length<=100&&v.items.every(o=>point(o)&&[0,1,2].includes(o.type))
  if(room==='arena')return (v.scores===undefined||Array.isArray(v.scores)&&v.scores.length===2&&v.scores.every(Number.isSafeInteger))&&
    (v.teams===undefined||v.teams&&Object.values(v.teams).every(t=>t===0||t===1))&&Number.isFinite(v.end)&&
    (v.round===undefined||Number.isSafeInteger(v.round))
  if(room==='horse')return Number.isSafeInteger(v.turn)&&(!v.challenge||v.attempt)&&
    (!v.attempt||point(v.attempt)&&[v.attempt.X,v.attempt.Z,v.attempt.t,v.attempt.by].every(Number.isFinite))&&
    (!v.scores||Object.values(v.scores).every(Number.isSafeInteger))
  return true
}