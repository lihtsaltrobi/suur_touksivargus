// B2417: what one can do on Hiiumaa. A page says {hiiu:{o:…}}: 'near' (asks for the day's throws and the flock), 'take' {kind}, 'wind', 'go' {t}, 'drop' of Kivivise
// (server/hiiu-throw.mjs), 'stamp' {id}, 'stamps', 'wear' {on} of the lighthouses (server/hiiu-stamps.mjs). It hears {hiiu:{held|error|best}}, with everybody near the
// throw itself {hiiu:{throw, best}}; {lambad:{s, shut, began, …}} of the flock (server/hiiu-sheep.mjs); {templid:{got, worn, new, whole}}.
import {tell} from './money.mjs'
import {line} from '../../public/hiiu-throw-rules.js'
import {pay} from '../../public/hiiu-sheep-rules.js'
import {sheepFold} from '../hiiu-sheep.mjs'
import {explorerHello} from './explorer.mjs'

const byThrow=(w,r,o)=>{for(const [s,p] of w.peers)if(p.room==='city'&&Math.hypot(p.x-line.x,p.z-line.z)<r)w.send(s,o)}
const first=(w,r)=>{if(r?.first)w.all({scores:{firsts:w.scores.firsts()}})}
export const lambad=(w,middle)=>sheepFold({
  players:function*(){for(const p of w.peers.values())if(p.room==='city')yield p},
  near:(r,o)=>{for(const [s,p] of w.peers)if(p.room==='city'&&Math.hypot(p.x-middle[0],p.z-middle[1])<r)w.send(s,o)},
  done:(who,ms,now)=>{for(const p of who)if(p.uid){
    const state=w.money?.earn(p.uid,pay,now,'island');if(state)tell(w,p.uid,state)
    first(w,w.scores?.put('lambad',p.uid,p.name,ms,now))
    for(const [s,q] of w.peers)if(q===p)w.send(s,{lambad:{paid:state?pay:0,ms}})
  }}
})
export const hiiuField=free=>({
  hiiu(m,{s,p,now,c,w}){
    const o=m.hiiu,book=w.kivivise
    if(!o||typeof o!=='object'||!book||!p.uid)return
    const next=Math.max(now,c.nextHiiu||0)+120
    if(next>now+1500)return
    c.nextHiiu=next
    if(o.o==='near'){w.send(s,{hiiu:book.view(now)});return w.send(s,{lambad:w.lambad.view()})}
    if(o.o==='stamps')return w.send(s,{templid:w.stamps.view(p.uid)})
    if(o.o==='wear'){if(w.stamps.wear(p.uid,o.on===true)){explorerHello(w,s,p);w.send(s,{templid:w.stamps.view(p.uid)})}return}
    if(free&&o.o==='wish'){if(o.lambad)w.lambad.wish(o.lambad);return}
    if(w.leaps?.calm(c.leap,now))return
    if(o.o==='stamp'){
      const r=w.stamps.stamp(p,o.id,now);if(r.whole){explorerHello(w,s,p);w.fame?.act(p.uid,'majakad',now)}
      return w.send(s,{templid:r.error?r:{...w.stamps.view(p.uid),...r}})
    }
    if(o.o==='take')return w.send(s,{hiiu:book.take(p,o.kind,now)})
    if(o.o==='drop')return book.drop(p)
    if(o.o==='wind'){const r=book.wind(p,now);if(r.error)w.send(s,{hiiu:r});else byThrow(w,book.far,{hiiu:{wound:p.id,kind:r.kind}});return}
    if(o.o!=='go')return
    const r=book.go(p,o.t,now);if(r.error)return w.send(s,{hiiu:r})
    byThrow(w,book.far,{hiiu:{throw:r,...book.view(now)}})
    if(r.m)first(w,w.scores?.put('kivivise',p.uid,p.name,r.m,now))
  }
})
