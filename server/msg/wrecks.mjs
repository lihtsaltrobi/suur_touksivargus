// B2212: {wreck:{o:'light', id}} when a crew has held its lamp on what lies in a wreck, {o:'take', id} when its grab has closed round it,
// {o:'call', b, r} what the one at the sonar tells the captain. Whoever is aboard may do any of it; here the captain's own position and
// depth are looked at, and everybody aboard who has not had this find yet gets it: in the book (server/nature.mjs), with its euros, once.
import {mayLight,mayTake} from '../../public/wreck-rules.js'
import {validCall} from '../../public/sonar-rules.js'
import {tell} from './money.mjs'

// Who is aboard with p: {boat: the captain, all: [[socket, player]]}, or null.
export function crewOf(w,p){
  const id=p.seat?.with||(p.sub?p.id:0);if(!id||p.room!=='city')return null
  let boat=null;const all=[]
  for(const [s,q] of w.peers){if(q.room!=='city')continue;if(q.id===id&&q.sub){boat=q;all.unshift([s,q])}else if(q.seat?.with===id)all.push([s,q])}
  return boat&&{boat,all}
}
const litBy=new WeakMap() // captain -> {id, t}: the wreck their crew has in the light
export const wrecksField={
  wreck(m,{s,p,now,c,w}){
    const o=m.wreck
    if(!o||typeof o!=='object'||!p.uid)return
    const next=Math.max(now,c.nextWreck||0)+400
    if(next>now+1600)return
    c.nextWreck=next
    const crew=crewOf(w,p),no=error=>w.send(s,{wreck:{error}})
    if(o.o==='call'){
      const q=validCall(o);if(!q||!crew||crew.boat===p)return
      for(const [t,u] of crew.all)if(u!==p)w.send(t,{wreck:{call:q,by:p.id}})
      return
    }
    if(o.o!=='light'&&o.o!=='take')return
    if(w.leaps?.calm(c.leap,now))return // B1369: not straight after a jump
    const boat=crew?.boat,was=boat&&litBy.get(boat),lit=was?.id===o.id?was.t:0
    if(o.o==='light'){
      const why=mayLight(boat,o.id);if(why)return no(why)
      if(!lit)litBy.set(boat,{id:o.id,t:now})
      for(const [t] of crew.all)w.send(t,{wreck:{lit:o.id}})
      return
    }
    const why=mayTake(boat,o.id,lit,now);if(why)return no(why)
    let any=false
    for(const [t,u] of crew.all){
      if(!u.uid||w.nature.view(u,'wreck')?.seen[o.id])continue
      const saw=w.nature.note(u,'wreck',o.id,now);if(!saw)continue
      const {state,...told}=saw;any=true
      if(state)tell(w,u.uid,state)
      w.send(t,{nature:{saw:told}});w.send(t,{wreck:{got:o.id,by:p.id,pay:told.pay||0,many:told.many,of:told.of}})
    }
    if(!any)return no('See leid on teil kõigil juba käes')
    litBy.delete(boat)
    for(const [t,u] of crew.all)if(u!==p)w.send(t,{wreck:{up:o.id,by:p.id}})
  }
}
