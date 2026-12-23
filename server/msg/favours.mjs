// B1795: {favour:{o:'begin',k,kind,at,spots}}, {favour:{o:'step',n,…}} and {favour:{o:'drop'}}: a small favour for a
// passer-by (server/favours.mjs judges it). The sender alone hears the answer; the pay comes from the server's purse.
// A test or DEBUG server takes {test:{free, last}}.
import {tell} from './money.mjs'

export const favours={
  favour(m,{s,p,now,c,w}){
    const o=m.favour
    if(!o||typeof o!=='object'||!w.favours||!p.uid)return
    if(o.test&&typeof o.test==='object')return w.favours.test(p.uid,o.test)
    if(now<(c.nextFavour||0))return w.send(s,{favour:{error:'Oota hetk',n:o.n}})
    c.nextFavour=now+250
    if(o.o!=='drop'&&w.leaps?.calm(c.leap,now))return w.send(s,{favour:{error:'Oota hetk',n:o.n}}) // B1369: not straight after a jump
    const r=w.favours.ask(o,p,now,n=>w.money.earn(p.uid,n,now,'favour'))
    if(!r)return
    const {state,...told}=r
    if(state)tell(w,p.uid,state)
    w.send(s,{favour:told})
  }
}
