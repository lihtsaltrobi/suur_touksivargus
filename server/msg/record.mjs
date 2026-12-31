// B2124: the police file (server/record.mjs). {toimik:{view:true}} asks for one's own; {toimik:{pay:true}} pays the fine; {toimik:{court:{plea,
// lawyer}}} is the hearing. The answer is {toimik:{…view, did?}}. Every page of an identity hears it again when something in it changes.
import {tell} from './money.mjs'
import {looks} from '../../public/known-rules.js'
const look=(w,p)=>looks(p,w.around?.(p)||{})
const view=(w,p,now)=>w.records.view(p,now,look(w,p))
export const record={
  toimik(m,{s,p,now,c,w}){
    const o=m.toimik;if(!o||typeof o!=='object'||!p?.uid||!w.records||now<(c.nextRecord||0))return
    c.nextRecord=now+400
    let did=null
    if(o.pay===true||o.court&&typeof o.court==='object'){
      if(w.wanted?.level(p,now).lv>0)did={ok:false,why:'otsitav'} // first the chase, then the papers
      else did=o.pay===true?w.records.pay(p,now):w.records.court(p,{plea:o.court.plea===true,lawyer:o.court.lawyer===true},now)
      if(did.state)tell(w,p.uid,did.state)
      delete did.state
    }
    w.send(s,{toimik:{...view(w,p,now),...did&&{did}}})
  }
}
export const recordHello=(w,s,p,now)=>{if(w.records&&p.uid)w.send(s,{toimik:view(w,p,now)})}
export function recordTick(w,now){const l=w.records.tick();if(l.length)for(const [s,p] of w.peers)if(l.includes(p.uid))w.send(s,{toimik:view(w,p,now)})}
