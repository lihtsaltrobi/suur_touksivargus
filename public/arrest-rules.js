// B1629 (docs/architecture-review.md step 10): an arrest, one set of rules for the page (police-play.js arrest) and the
// server (server/arrest.mjs), so the bail and what is taken are the same wherever the arrest is worked out.
// Free of the browser for tests.
//
// The game's own rule, as police-play.js always had it:
//   bail      chase.js bail (€30), or all the cash there is when there is less: never below 0.
//   seized    the ammunition: the pistol's rounds (ammo), every gun's rounds, the grenades and the drone's bombs
//             (weapons.js confiscate). The guns, the drone and the vest stay.
//   accepted  only while the player is wanted (level > 0); the arrest ends the chase.
import {bail} from './chase.js'
import {cleanGear,GUNS} from './gear-rules.js'
export {bail}

// The fine taken from cash (whole euros): bail, or what there is.
// B2124: gave: they gave themselves up, which costs half.
export const fineOf=(cash,gave=false)=>Number.isFinite(cash)&&cash>0?Math.min(gave?bail/2:bail,Math.floor(cash)):0
// What an arrest takes from a gear record (gear-rules.js shape): {gear: the record after, took: the kinds that went,
// in the order of gear-rules.js over: 'ammo', 'rounds1'…, 'grenades', 'bombs'}. Null for a record out of shape.
export function seize(g){
  const have=cleanGear(g)
  if(!have)return null
  const took=[]
  if(have.ammo>0)took.push('ammo')
  for(let i=1;i<GUNS;i++)if(have.rounds[i]>0)took.push('rounds'+i)
  for(const k of ['grenades','bombs'])if(have[k]>0)took.push(k)
  return {gear:{...have,ammo:0,rounds:have.rounds.map(()=>0),grenades:0,bombs:0},took}
}
// The whole arrest: lv the server's (or page's) wanted level, cash the purse, gear the record (null when unknown).
// {ok:false, why:'free'} when not wanted; else {ok:true, bail, took (null without a record), gear (the record after)}.
export function plan({lv,cash,gear,gave=false}){
  if(!(lv>0))return {ok:false,why:'free'}
  const s=gear&&!gave?seize(gear):null // B2124: who gives themselves up keeps their things
  return {ok:true,bail:fineOf(cash,gave),took:s?s.took:gave?[]:null,gear:s?s.gear:null}
}
// The differences between what a page did and what the server would do, as kinds: 'accept' (one would arrest, the
// other not), 'bail' (another sum), 'took' (other kinds seized; only when both know). Empty when they agree.
export function differ(page,server){
  if(!!page.ok!==!!server.ok)return ['accept']
  if(!server.ok)return []
  const out=[]
  if(page.bail!==server.bail)out.push('bail')
  if(Array.isArray(page.took)&&Array.isArray(server.took)&&page.took.join()!==server.took.join())out.push('took')
  return out
}
// A page's word on its arrest ({arrest:{seq, bail, took, lv}}), cleaned: what it fined and seized. Null when out of shape.
const kindsOf=new Set(['ammo','grenades','bombs',...Array.from({length:GUNS-1},(_,i)=>'rounds'+(i+1))])
export function cleanClaim(o){
  if(!o||typeof o!=='object'||!Number.isSafeInteger(o.bail)||o.bail<0||o.bail>bail)return null
  const took=Array.isArray(o.took)&&o.took.length<=kindsOf.size&&o.took.every(k=>kindsOf.has(k))?[...o.took]:null
  return {ok:true,bail:o.bail,took}
}
// The server's mode (env ARREST_SERVER): 'on' the server makes the arrest for pages that say they can (who arrest:1);
// 'shadow' (the default) the page arrests as before and the server works out what it would have done and logs the
// difference; 'off' nothing.
export const modeOf=env=>env==='on'||env==='off'?env:'shadow'
