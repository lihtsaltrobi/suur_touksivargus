// B1654: the rap battle. {rap:{vote:'k'|'t'}} the player's hands for one of the two, {rap:{step:1}} onto the free stage,
// {rap:{pick:0..3,round:0..2}} an answer there, {rap:{cheer:1}} arms up for all to see. The server judges the place by its own copy
// of the player and the time by its own clock (server/rap.mjs). Everybody gets the show's state {rap:{show,votes,stage,end}}
// when it changes; the one on the stage hears {rap:{up:1}} and at the end {rap:{done:{won,hands,wins,paid}}}, the money
// through the purse's caps, once a show; a won one is counted on the board. A test or DEBUG server takes {test:{shift:ms}}.
import {tell} from './money.mjs'
import {site,middle,pay} from '../../public/rap-rules.js'

export const GAME='rap'
const slack=2,far=p=>Math.hypot(p.x-middle.x,p.z-middle.z)
const about=(p,r)=>p.room==='city'&&!p.ride&&far(p)<r+slack&&Math.abs(p.y-(-8.5))<8
const onStage=p=>p.room==='city'&&!p.ride&&Math.hypot(p.x-site.x,p.z-site.z)<7
export const rapField={
  rap(m,{s,p,now,c,w}){
    const o=m.rap,{rap}=w
    if(!o||typeof o!=='object'||!rap||!p.uid)return
    if(w.testState&&Number.isFinite(o.test?.shift)){rap.move(o.test.shift);return w.all({rap:{shift:0,...rap.view(now)}})}
    if(o.cheer){
      if(now<(c.nextRapCheer||0)||!about(p,12)||!rap.at(now))return
      c.nextRapCheer=now+1000;return w.all({rap:{cheer:p.id}})
    }
    if(now<(c.nextRap||0))return
    c.nextRap=now+300
    const no=error=>w.send(s,{rap:{error}})
    if(o.pick===undefined&&!about(p,12))return no('Astu lavale lähemale')
    if(o.step&&w.leaps?.calm(c.leap,now))return no('Oota hetk') // B1369: not straight after a jump
    const r=o.vote!==undefined?rap.vote(p,o.vote,now):o.step?rap.step(p,now):o.pick!==undefined?rap.pick(p,o.round,o.pick,now):null
    if(!r)return
    if(r.error)return no(r.error)
    w.all({rap:rap.view(now)})
    if(o.step)w.send(s,{rap:{up:1}})
  }
}
export function rapTick(w,now){
  const r=w.rap.tick(now,p=>onStage(p)&&[...w.peers.values()].includes(p))
  if(!r)return
  if(r.gone)return w.all({rap:w.rap.view(now)})
  const {p,won,hands,answered}=r.done,s=[...w.peers].find(([,q])=>q===p)?.[0]
  if(!s)return
  const sum=!answered?0:won?pay.win:pay.part,state=sum?w.money.earn(p.uid,sum,now,'rap'):null
  if(state)tell(w,p.uid,state)
  let wins=w.scores.view(GAME,p.uid).mine?.value||0
  if(won){wins++;const b=w.scores.put(GAME,p.uid,p.name,wins,now);if(b.first)w.all({scores:{firsts:w.scores.firsts()}})}
  w.send(s,{rap:{done:{won,hands,wins,paid:state?sum:0}}})
}
