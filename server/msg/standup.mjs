// B1908: {standup:{say:[yesterday,today,obstacle]}}: a player in the morning ring in front of the office gives their own
// standup, three ids of public/standup-lines.js `own`. The server judges the place by its own copy of the player and the
// hour by its own clock (server/standup.mjs); everybody gets the day's list {standup:{day,guests}}. Who works at
// Industry62 (server/tookassa.mjs) gets the small bonus through the purse's caps, once a morning. The sender hears
// {standup:{…,did,paid}} or {standup:{error}}. A test or DEBUG server takes {test:{shift:ms}}.
import {tell} from './money.mjs'
import {centre,reach,pay} from '../../public/standup-rules.js'
import {home} from '../../public/tookassa-rules.js'

const slack=2,employed=(w,uid,now)=>w.tookassa?.view(uid,now)?.job===home
export const standupField={
  standup(m,{s,p,now,c,w}){
    const o=m.standup,{standup:ring}=w
    if(!o||typeof o!=='object'||!ring||!p.uid)return
    if(w.testState&&Number.isFinite(o.test?.shift)){ring.move(o.test.shift);return w.all({standup:ring.view(now)})}
    if(now<(c.nextStandup||0))return
    c.nextStandup=now+500
    const no=error=>w.send(s,{standup:{error}})
    if(p.room!=='city'||p.ride||Math.hypot(p.x-centre.x,p.z-centre.z)>reach+slack||Math.abs(p.y)>4)return no('Astu ringile lähemale')
    if(w.leaps?.calm(c.leap,now))return no('Oota hetk') // B1369: not straight after a jump
    const r=ring.speak(p,o.say,now)
    if(r.error)return no(r.error)
    const state=employed(w,p.uid,now)?w.money.earn(p.uid,pay,now,'standup'):null
    if(state)tell(w,p.uid,state)
    w.all({standup:ring.view(now)})
    w.send(s,{standup:{did:true,paid:state?pay:0}})
  }
}
// Every few seconds, while the ring stands: who has the job, has done work at the desks and is in the game.
export function standupTick(w,now){
  if(!w.standup.open(now))return w.standup.prune()
  for(const q of w.peers.values())if(q.uid&&employed(w,q.uid,now)&&w.work.state(q.uid,now).solved>0)w.standup.seen(q.uid,now)
}
