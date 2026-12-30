// B2104: {zoo:{o:'view'}} (one's ticket, boards and hunt), {o:'ticket'}, {o:'sign', id}, {o:'ask'}, {o:'swap', menu} and {o:'back'}; a test or
// DEBUG server takes {o:'wish', h, season, days}. server/zoo.mjs judges; every answer has the whole view with it.
import {tell} from './money.mjs'

export const zoo={
  zoo(m,{s,p,now,c,w}){
    const o=m.zoo
    if(!o||typeof o!=='object'||!w.zoo||!p.uid)return
    const next=Math.max(now,c.nextZoo||0)+250
    if(next>now+1500)return
    c.nextZoo=next
    if(o.o==='view')return w.send(s,{zoo:{view:w.zoo.view(p,now)}})
    if(o.o==='wish'){if(w.zoo.wish(o,now))for(const [t,u] of w.peers)if(u.uid)w.send(t,{zoo:{view:w.zoo.view(u,now)}});return}
    const r=w.zoo.act(p,o,now);if(!r)return
    const {state,...told}=r;if(state)tell(w,p.uid,state)
    w.send(s,{zoo:{...told,view:w.zoo.view(p,now)}})
  }
}
