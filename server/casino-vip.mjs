// B2234: who may be on the casino's VIP floor (docs/casino.md, "Süvameri"). A VIP is who has staked limits.vip.from chips in finished rounds, as the book
// of the casino counts it (casino-chips.mjs staked); what one holds, won or lost has nothing to do with it, and once a VIP one stays one. A VIP may bring one
// friend from among the players in the casino; the friend is let in only while the VIP is there (in the lift's car or below) and a moment after, and only
// watches: a seat is refused by the tables' keeper. A page is never asked about any of this.
import {limits} from '../public/casino-rules.js'
import {isBelow,inVipCar,vipStep} from '../public/plugins/kasiino/plan.js'

const ROOM='kasiino',AWAY=60000
export function vipDesk({staked,viewers}){
  const known=new Set(),guests=new Map() // host -> {uid, id, name, by, seen: when the host was last below, here: when last in the casino}
  const isVip=uid=>!!uid&&(known.has(uid)||staked(uid)>=limits.vip.from&&!!known.add(uid))
  const hostOf=uid=>{for(const [host,g] of guests)if(g.uid===uid)return [host,g];return null}
  const there=p=>p.room===ROOM&&(isBelow(p.x,p.z)||inVipCar(p.x,p.y,p.z))
  function look(host,g,now){for(const [,p] of viewers())if(p.uid===host&&p.room===ROOM){g.here=now;if(there(p))g.seen=now}return now-g.seen<limits.vip.stay}
  const desk={
    isVip,guests,
    // 'vip', 'friend' or ''.
    may(p,now){
      if(!p?.uid)return ''
      if(isVip(p.uid))return 'vip'
      const h=guests.size&&hostOf(p.uid);return h&&look(...h,now)?'friend':''
    },
    // For the page: what the player is here, whom they brought, who brought them.
    word(uid){
      if(isVip(uid)){const g=guests.get(uid);return {vip:'vip',...g&&{friend:{id:g.id,name:g.name}}}}
      const h=hostOf(uid);return h?{vip:'friend',host:h[1].by}:{}
    },
    // id: a player in the casino, 0: nobody any more. told: whose page has to hear of it.
    invite(p,id,now){
      if(!isVip(p.uid))return {ok:false,why:'vip'}
      const old=guests.get(p.uid)
      if(id===0){guests.delete(p.uid);return {ok:true,told:[p.uid,...old?[old.uid]:[]]}}
      let q=null;for(const [,o] of viewers())if(o.id===id&&o.uid&&o.room===ROOM)q=o
      if(p.room!==ROOM||!q||q.uid===p.uid)return {ok:false,why:'away'}
      if(isVip(q.uid))return {ok:false,why:'host'}
      const h=hostOf(q.uid);if(h&&h[0]!==p.uid)return {ok:false,why:'taken'}
      guests.set(p.uid,{uid:q.uid,id:q.id,name:String(q.name||''),by:String(p.name||''),seen:-Infinity,here:now})
      return {ok:true,told:[p.uid,q.uid,...old&&old.uid!==q.uid?[old.uid]:[]]}
    },
    // Where one is kept who is on the floor or says so and may not: before the lift upstairs. null: may be where they are.
    bar:(p,{room,x,z},now)=>room===ROOM&&isBelow(x,z)&&!desk.may(p,now)?{room,...vipStep}:null,
    // An invitation ends when the VIP has left the casino. Whose page has to hear of it.
    tick(now){
      const out=[]
      for(const [host,g] of guests){look(host,g,now);if(now-g.here>AWAY){guests.delete(host);out.push(g.uid)}}
      return out
    }
  }
  return desk
}
