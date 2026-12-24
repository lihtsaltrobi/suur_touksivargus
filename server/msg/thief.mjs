// B1521: the shoplifter at the Pelgulinn corner shop (server/thief.mjs). {thief:{catch:true}} near him takes
// him, {thief:{handover:true}} at a police station hands him over: the server checks both against its own copy
// of the player's position and pays the reward into the identity's purse itself (money.earn, with the earning
// caps), once per thief. Every change goes to everyone; an error only to the sender.
import {tell} from './money.mjs'
import {crewDeed} from './crew.mjs'
import {lines} from '../../public/thief-rules.js'

export const thief={
  thief(m,{s,p,now,c,w}){
    const o=m.thief,{thieves}=w
    if(!o||typeof o!=='object'||!thieves)return
    if(now<(c.nextThief||0))return
    c.nextThief=now+400
    if(o.catch===true){
      const error=thieves.catch(p,now)
      if(error)return w.send(s,{thief:{...thieves.view(),error}})
      return w.all({thief:thieves.view()})
    }
    if(o.handover===true){
      const r=thieves.handover(p,now)
      if(typeof r==='string')return w.send(s,{thief:{...thieves.view(),error:r}})
      const state=w.money.earn(p.uid,r.reward,now,'thief')
      if(state)tell(w,p.uid,state)
      crewDeed(w,p,'thief',now) // B1740
      w.send(s,{thief:{...thieves.view(),done:{paid:state?r.reward:0,station:r.station,round:r.round,text:lines.done}}})
      w.news?.('thief',{key:p.uid,by:p.name}) // B1520: the server's own name for the catcher, never one in the packet
      for(const [t] of w.peers)if(t!==s)w.send(t,{thief:thieves.view()})
      return
    }
    if(w.testClock&&o.test==='back'&&thieves.back(now))w.all({thief:thieves.view()})
  }
}
