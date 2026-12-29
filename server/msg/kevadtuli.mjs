// B883: {kevadtuli:{take|buy|bring|light:true}} and {kevadtuli:{dance:true|false}} at the bonfire festival
// (server/kevadtuli.mjs, public/kevadtuli-rules.js); {look:true} asks for the player's own part. The sender hears the
// result with their own part (you) or an error; the shared view goes to everyone from kevadtuliTick. The pallets are
// charged and the reward is paid here, by the server's purse. A test server takes {test:{shift:ms}}.
import {tell} from './money.mjs'

export const kevadtuli={
  kevadtuli(m,{s,p,now,c,w}){
    const o=m.kevadtuli,{fires}=w
    if(!o||typeof o!=='object'||!fires||!p.uid)return
    if(w.testClock&&Number.isFinite(o.test?.shift)){fires.move(o.test.shift);return kevadtuliTick(w,now)}
    if(now<(c.nextFire||0))return
    c.nextFire=now+250
    let r=null
    if(o.look===true)r=fires.look(p,now)
    else if(o.dance===false)r=fires.dance(p,now,false)
    else if(w.leaps?.calm(c.leap,now))r={error:'Oota hetk'} // B1369: not straight after a jump
    else if(o.take===true)r=fires.take(p,now)
    else if(o.bring===true)r=fires.bring(p,now)
    else if(o.light===true)r=fires.light(p,now)
    else if(o.dance===true)r=fires.dance(p,now,true)
    else if(o.buy===true)r=fires.buy(p,now,n=>{const st=w.money.adjust(p.uid,-n,now,'cash','bourse','sausage');if(st)tell(w,p.uid,st);return !!st})
    if(r)w.send(s,{kevadtuli:{...fires.view(now),you:fires.you(p,now),...r}})
  }
}
export function kevadtuliTick(w,now){
  const {view,paid}=w.fires.tick(now,w.peers.values())
  for(const q of paid){
    const state=q.pay?w.money.earn(q.uid,q.pay,now,'kevadtuli'):null
    if(state)tell(w,q.uid,state)
    for(const [t,o] of w.peers)if(o.uid===q.uid)w.send(t,{kevadtuli:{...w.fires.view(now),you:w.fires.you(o,now),paid:{...q,uid:undefined,pay:state?q.pay:0}}})
  }
  if(view)w.all({kevadtuli:view})
}
