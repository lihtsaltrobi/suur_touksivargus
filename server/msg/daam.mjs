// B1598: {daam:{catch:true}} close to Valge daam (server/daam.mjs). The server checks the catch against its own copy
// of the player's position and her path on the shared clock, pays €50 into the identity's purse itself (money.earn,
// with the earning caps), once per identity per city day, and tells everyone she is gone; an error goes only to the
// sender. A test server takes {daam:{catch:true,test:true}} wherever the player is.
import {tell} from './money.mjs'
import {storyDid} from './story.mjs'

export const daam={
  daam(m,{s,p,now,c,w}){
    const o=m.daam,{ladies}=w
    if(!o||typeof o!=='object'||!ladies||o.catch!==true)return
    if(now<(c.nextDaam||0))return
    c.nextDaam=now+1000
    const r=ladies.catch(p,now,!!w.testClock&&o.test===true)
    // B1585: a catch is the story's third chapter, also one with no pay because today's €50 is already had.
    if(r==='already'||typeof r!=='string')storyDid(w,s,p,'daam',now)
    if(typeof r==='string')return w.send(s,{daam:{...ladies.view(now),error:r}})
    const state=w.money.earn(p.uid,r.pay,now,'daam')
    if(state)tell(w,p.uid,state)
    for(const [t] of w.peers)if(t!==s)w.send(t,{daam:ladies.view(now)})
    w.send(s,{daam:{...ladies.view(now),paid:state?r.pay:0,mine:true}})
  }
}
