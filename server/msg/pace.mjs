// B1385: how smoothly the game runs in the players' browsers (server/pace.mjs, served at /pace). No names: a
// random letter group tells one visit from another.
import {randomBytes} from 'node:crypto'
import {clean} from '../../public/pace-rules.js'

export const pace={
  pace(m,{now,c,w}){
    if(now<(c.nextPace||0))return
    const report=clean(m.pace)
    if(!report)return
    c.nextPace=now+20000;c.paceTag??=randomBytes(3).toString('hex')
    w.paces.add(report,c.paceTag,now)
  }
}
