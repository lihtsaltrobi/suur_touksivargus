// B1629: a page's arrest (server/arrest.mjs, public/arrest.js). After its identity (who arrest:1, answered
// {arrest:{on:true}} with ARREST_SERVER=on) a tab sends
//   {arrest:{seq}}                      on: its police caught it; answered {arrest:{ack,ok,why?|bail,took,cash,have?}}
//   {arrest:{seq,bail,took,lv}}         shadow: what the page did itself; compared and logged, not answered
// and a test server tells its counters ({arrest:{test:'counts'}} -> {arrestTest:{counts}}, tests/arrest.test.mjs).
import {tell} from './money.mjs'

export const arrestField={
  arrest(m,{s,p,now,c,w}){
    const o=m.arrest
    if(!o||typeof o!=='object')return
    c.credits-=1
    if(o.test){
      if(w.testClock&&o.test==='counts')w.send(s,{arrestTest:{counts:w.arrests?.counts||null}})
      return
    }
    if(!w.arrests||!p.uid)return // who comes first
    const r=w.arrests.guard(()=>w.arrests.ask(c,p,o,now))
    if(!r)return
    w.send(s,{arrest:r.reply})
    if(r.state)tell(w,p.uid,r.state) // every tab of the identity, this one too: the bail is gone
  }
}
