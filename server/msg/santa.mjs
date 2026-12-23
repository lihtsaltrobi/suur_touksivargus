// B1937: {santa:{gift:true}}: the player asks Santa for the gift (server/santa.mjs judges by its own copy of the player and
// its own clock); the euros come from the server's purse. The sender hears {gift, n, next} or {error, wait}, everybody else
// whom he gave to, so all see the present fly. A test or DEBUG server takes {test:{mode:'on'|'off'|'', lag:ms}}.
import {tell} from './money.mjs'
import {gift,every} from '../../public/santa-rules.js'

export const santa={
  santa(m,{s,p,now,c,w}){
    const o=m.santa,{sleigh}=w
    if(!o||typeof o!=='object'||!sleigh||!p.uid)return
    if(sleigh.open&&o.test&&typeof o.test==='object'){sleigh.test(o.test);return w.all({santa:sleigh.view(now)})}
    if(o.gift!==true||now<(c.nextSanta||0))return
    c.nextSanta=now+1000
    if(w.leaps?.calm(c.leap,now))return w.send(s,{santa:{error:'Oota hetk',wait:2000}}) // B1369: not straight after a jump
    let state=null
    const r=sleigh.give(p,now,()=>!!(state=w.money.earn(p.uid,gift,now,'santa')))
    if(r.error)return w.send(s,{santa:r})
    tell(w,p.uid,state)
    w.send(s,{santa:{gift,n:r.n,next:every}})
    w.all({santa:{gave:p.id,n:r.n}})
  }
}
export function santaTick(w,now){if(w.sleigh.tick(now,w.peers.values()))w.all({santa:w.sleigh.view(now)})}
