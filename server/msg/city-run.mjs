// B1942: {cityrun:{join|leave:true}}: the city run (server/city-run.mjs). The answers: {cityrun:{heat|ghost,best|round|out|
// error|done}}. A page sends no time and no place: both are the server's.
import {GAME} from '../city-run.mjs'

export const cityrun={
  cityrun(m,{p,now,c,w}){
    const o=m.cityrun
    if(!o||typeof o!=='object'||!w.runs||now<(c.nextRun||0))return
    c.nextRun=now+300
    if(o.join===true)w.runs.join(p,now,p.uid?w.scores.view(GAME,p.uid).mine?.value??null:null)
    else if(o.leave===true)w.runs.leave(p)
  }
}
