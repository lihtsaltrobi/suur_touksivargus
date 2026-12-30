// B2034: the tournament ground (server/turniir.mjs). {turniir:{join:'knight'|'player'}}, {turniir:{cut:1}}, {turniir:{guard:0|1}},
// {turniir:{leave:1}}; {turniir:{look:1}} from a page that has come near. Those near hear {turniir:{bout,wait}} whenever what
// is seen there changes, who asked for something that cannot be {turniir:{error}}, and the winner {turniir:{paid}}: the
// prize goes through the purse's caps (public/earn-rules.js).
import {tell} from './money.mjs'
import {ring,near,prize} from '../../public/turniir-rules.js'

const close=(w,r)=>[...w.peers].filter(([,q])=>q.room==='city'&&Math.hypot(q.x-ring.x,q.z-ring.z)<r).map(([s])=>s)
const spread=w=>{if(w.turniir.fresh())w.some(close(w,near.drop+25),{turniir:w.turniir.view()})}
export const turniirField={
  turniir(m,{s,p,now,c,w}){
    const o=m.turniir,{turniir}=w
    if(!o||typeof o!=='object'||!turniir)return
    if(o.look){if(now>=(c.nextTurniir||0)){c.nextTurniir=now+300;w.send(s,{turniir:turniir.view()})}return}
    // Strokes and the shield have their own pace in the keeper; asking for a bout has one here.
    if(o.cut)turniir.strike(p,now)
    else if(o.guard!==undefined)turniir.guard(p,o.guard===1,now)
    else if(o.leave)turniir.leave(p,now)
    else if(o.join==='knight'||o.join==='player'){
      if(!p.uid||now<(c.nextTurniir||0))return
      c.nextTurniir=now+400
      const r=turniir.join(p,o.join,now)
      if(r.error)return w.send(s,{turniir:{error:r.error}})
    }
    spread(w)
  }
}
export function turniirTick(w,now){
  if(!w.turniir.busy())return
  const r=w.turniir.tick(now,p=>[...w.peers.values()].includes(p))
  spread(w)
  // Nobody is paid for an opponent who walked off in the first seconds.
  if(!r?.won?.uid||r.bout.why==='left'&&r.bout.f.every(f=>f.life===r.bout.f[0].life))return
  const s=[...w.peers].find(([,q])=>q===r.won.p)?.[0],state=w.money.earn(r.won.uid,prize,now,'turniir')
  if(state)tell(w,r.won.uid,state)
  if(s)w.send(s,{turniir:{paid:state?prize:0,won:1}})
}
