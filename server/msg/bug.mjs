// B1455: a bug report from the game (public/bugs.js). One in 15 s from a connection; no names, a random
// letter group tells one visit from another, as in the smoothness reports (msg/pace.mjs).
import {randomBytes} from 'node:crypto'
import {clean,gap} from '../../public/bugs-rules.js'

export const bug={
  bug(m,{s,now,c,w}){
    const say=o=>w.send(s,{bugged:o})
    if(now<(c.nextBug||0))return say({ok:false,wait:Math.ceil((c.nextBug-now)/1000)})
    const report=clean(m.bug)
    if(!report)return say({ok:false})
    c.nextBug=now+gap;c.paceTag??=randomBytes(3).toString('hex')
    say({ok:true,n:w.bugs.add(report,c.paceTag,now)})
  }
}
