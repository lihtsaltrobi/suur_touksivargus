// B870: robbing another player of cash. Pure rules shared by the browser, the server and the tests.
// Cash (stats.money) lives in the victim's own tab, so the server judges the robbery and
// asks the victim's client to hand it over under an id; the robber is paid only from that answer.
// share of the cash, nothing below least €, reach in metres (+ slack for lag), one robbery
// per victim every `every` ms, the victim's client is asked again every wait ms, tries times.
import {knocked} from './fists.js'
export const rob={share:.2,least:5,range:2,slack:.6,every:600e3,wait:2000,tries:3}
export const most=1e9
// What one robbery takes: 20% of the cash in whole euros, rounded down; nothing under €5.
export function loot(cash){
  const c=Math.floor(Number(cash))
  return Number.isFinite(c)&&c>=rob.least?Math.min(most,Math.floor(c*rob.share)):0
}
const inside=q=>!!(q.ride||q.seat||q.bus||q.heli||q.boat)
// The server's ruling from the two latest snapshots: 'ok' or why not.
export function robbable(robber,victim,now,slack=rob.slack){
  if(!robber||!victim||robber===victim||robber.id===victim.id)return 'invalid'
  if(robber.room!=='city'||victim.room!=='city')return 'invalid'
  if(robber.chill)return 'self-calm'
  if(victim.chill)return 'calm'
  if(victim.away)return 'away'
  if(inside(robber)||robber.carry||robber.swimming)return 'on-foot'
  if(inside(victim))return 'inside'
  if(robber.dead>0||victim.dead>0||robber.health===0||knocked(robber,now))return 'down'
  if(![robber.x,robber.y,robber.z,victim.x,victim.y,victim.z].every(Number.isFinite))return 'invalid'
  if(Math.hypot(victim.x-robber.x,victim.z-robber.z)>rob.range+slack||Math.abs(victim.y-robber.y)>1.2)return 'far'
  return 'ok'
}
// Whom a cooldown belongs to: the name outlives a reconnect, the id is the fallback.
export const victimKey=q=>q.name?'n:'+q.name.toLowerCase():'#'+q.id
// The server's book of robberies: the 10-minute rest per victim and the transfers in flight.
// answer() settles a transfer once; a repeat or a stranger's answer is ignored.
export function robberyLedger(){
  const last=new Map(),pending=new Map()
  let serial=0
  const tidy=now=>{for(const [k,t] of last)if(now-t>=rob.every)last.delete(k)}
  return {
    left(victim,now){tidy(now);const t=last.get(victimKey(victim));return t===undefined?0:rob.every-(now-t)},
    start(robber,victim,now){
      const ruling=robbable(robber,victim,now)
      if(ruling!=='ok')return {error:ruling}
      const left=this.left(victim,now)
      if(left>0)return {error:'rest',left}
      const key=victimKey(victim),id=now.toString(36)+'-'+(++serial)
      last.set(key,now)
      const ask={id,by:robber.id,name:robber.name||''}
      pending.set(id,{ask,on:victim.id,key,at:now,sent:now,tries:1,robber:robber.name||''})
      return {ask}
    },
    answer(on,id,n){
      const t=pending.get(id)
      if(!t||t.on!==on||!Number.isSafeInteger(n)||n<0||n>most)return undefined
      pending.delete(id)
      // An empty pocket costs the victim nothing, so it does not start the rest.
      if(n===0&&last.get(t.key)===t.at)last.delete(t.key)
      return {id,by:t.ask.by,on,n}
    },
    // Transfers whose answer is overdue, to ask again; those out of tries are dropped.
    due(now){
      const out=[]
      for(const [id,t] of pending){
        if(now-t.sent<rob.wait)continue
        if(t.tries>=rob.tries){pending.delete(id);continue}
        t.tries++;t.sent=now;out.push({on:t.on,ask:t.ask})
      }
      return out
    },
    drop(id){pending.delete(id)},
    get pending(){return pending.size}
  }
}
// The victim's side: each id takes money once; asking again gets the same amount back.
export function pocket(keep=32){
  const seen=new Map()
  return (id,stats)=>{
    if(seen.has(id))return {n:seen.get(id),again:true}
    const n=Math.min(loot(stats.money),Math.max(0,Math.floor(stats.money)))
    stats.money-=n;seen.set(id,n)
    if(seen.size>keep)seen.delete(seen.keys().next().value)
    return {n,again:false}
  }
}
