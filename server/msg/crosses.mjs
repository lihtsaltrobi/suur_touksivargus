// B2378: {rist:{o:'list'}}: the crosses on Ristimägi, asked once one comes near; {rist:{o:'set', at:[x,z], a, wood}}: one's own (server/crosses.mjs judges). Those
// near by hear {rist:{add, gone}}, who set it up {rist:{add, gone, mine}}.
import {hill} from '../../public/hiiu-cross-rules.js'

const near=400
export const crosses={
  rist(m,{s,p,now,c,w}){
    const o=m.rist
    if(!o||typeof o!=='object'||!w.crosses||!p.uid)return
    const next=Math.max(now,c.nextCross||0)+500
    if(next>now+2000)return
    c.nextCross=next
    if(o.o==='list')return w.send(s,{rist:w.crosses.view(p.uid)})
    if(o.o!=='set'||w.leaps?.calm(c.leap,now))return
    const r=w.crosses.set(p,o,now)
    w.send(s,{rist:r})
    if(r.add)for(const [t,q] of w.peers)if(t!==s&&q.room==='city'&&Math.hypot(q.x-hill.x,q.z-hill.z)<near)w.send(t,{rist:q.uid===p.uid?r:{add:r.add,gone:r.gone}})
  }
}
