// B2135: Laksu- ja Molliamet (server/tax.mjs). {laks:{view:true}} answers the sender with their tax; {laks:{declare:{week,n}}}
// hands in a week's declaration with n euros of earnings; {laks:{pay:{week,card?}}} pays what may be paid of it now.
// {laks:{caught:true,hit?}}: the officers reached the player (part 2); {laks:{plan:{week}}} puts a late bill off once.
// Answers go to the sender only, as {laks: view} (with error, filed and caught, paid, visit or planned).
import {tell} from './money.mjs'

export const laks={
  laks(m,{s,p,now,c,w}){
    const o=m.laks
    if(!o||typeof o!=='object'||!p?.uid||!w.tax)return
    // One look and one step in 300 ms each: the app's own look when it opens does not swallow the first press.
    const key=o.view===true||Number.isSafeInteger(o.shift)?'nextLaksView':'nextLaks'
    if(now<(c[key]||0))return
    c[key]=now+300
    const send=v=>w.send(s,{laks:v})
    // A DEBUG or test server only (dev/elaks-check.mjs): this connection's tax clock shifted by shift ms, and veteran: the
    // first week long ago, so that a browser sees a week end without waiting for it.
    if(w.testState&&Number.isSafeInteger(o.shift)){c.laksShift=o.shift;if(o.veteran===true)w.tax.veteran(p.uid);return send(w.tax.view(p.uid,now+o.shift))}
    if(w.testState&&c.laksShift)now+=c.laksShift
    if(o.view===true)return send(w.tax.view(p.uid,now))
    const d=o.declare
    if(d&&typeof d==='object')return send(w.tax.declare(p.uid,String(d.week||''),Number(d.n),now))
    // B2135 part 2: the officers reached the player (hit: after being struck); a late bill put off once.
    if(o.caught===true){
      const r=w.tax.caught(p.uid,now,o.hit===true)
      if(r?.visit?.took>0){const st=w.money?.state(p.uid,now);if(st)tell(w,p.uid,st)}
      return send(r||{...w.tax.view(p.uid,now),visit:null})
    }
    if(o.plan&&typeof o.plan==='object')return send(w.tax.plan(p.uid,String(o.plan.week||''),now))
    const q=o.pay
    if(q&&typeof q==='object'){
      const r=w.tax.pay(p.uid,String(q.week||''),q.card===true,now)
      if(r.paid){const st=w.money?.state(p.uid,now);if(st)tell(w,p.uid,st)} // the purse on every page of the player hears it
      return send(r)
    }
  }
}
