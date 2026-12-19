// B1511: a balloon popped from the top of Pikk Hermann (public/sniper-rules.js). {sniper:{pop:n}} with n points
// (1–3 by distance) pays n*perPoint euros through the purse's earning (money.earn, with its own caps), at most dayCap
// euros per identity and game day, and no faster than the rifle shoots. The server checks its own copy of the player:
// in the city, not peaceful, standing inside the tower's footprint, which only its top can be. The answer goes to the
// sender only: {sniper:{paid, left}}; the purse goes to the identity's tabs.
import {tell} from './money.mjs'
import {payFor,dayCap,gameDay,inTower,popGap} from '../../public/sniper-rules.js'

export const sniper={
  sniper(m,{s,p,now,c,w}){
    const o=m.sniper
    if(!o||typeof o!=='object'||!p.uid||!w.money)return
    if(now<(c.nextSniper||0))return
    c.nextSniper=now+popGap
    if(p.room!=='city'||p.chill||!inTower(p.x,p.z))return
    const book=w.snipers||(w.snipers=new Map()),day=gameDay(now)
    if(book.size>1e4)for(const [k,v] of book)if(v.day!==day)book.delete(k)
    let r=book.get(p.uid)
    if(!r||r.day!==day)book.set(p.uid,r={day,paid:0})
    const euros=payFor(o.pop,r.paid)
    if(!euros)return w.send(s,{sniper:{paid:0,left:Math.max(0,dayCap-r.paid)}})
    const state=w.money.earn(p.uid,euros,now,'sniper')
    if(!state)return w.send(s,{sniper:{paid:0,left:Math.max(0,dayCap-r.paid)}})
    r.paid+=euros
    tell(w,p.uid,state)
    w.send(s,{sniper:{paid:euros,left:dayCap-r.paid}})
  }
}
