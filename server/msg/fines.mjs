// B1695: a page's speeding fine for its own purse ({fine:{seq,kind,kmh,limit,cam}}, server/fines.mjs), answered
// {fine:{ack,ok,why?|took,fine,over}}; every tab of the identity gets the purse.
import {tell} from './money.mjs'

export const fineField={
  fine(m,{s,p,now,c,w}){
    if(!m.fine||typeof m.fine!=='object')return
    c.credits-=1
    const r=w.fines?.ask(p,m.fine,now)
    if(!r)return
    w.send(s,{fine:r.reply})
    if(r.state)tell(w,p.uid,r.state)
  }
}
