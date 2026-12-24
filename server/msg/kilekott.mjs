// B913: {kilekott:{view:true}} answers with {step, choice}; {kilekott:{do:'leili'|'bag'|'give', choice}} takes the next part
// (server/kilekott.mjs). Members of the gang near by are told of the part they got along. Given to the paper, Tõuksi Tõde
// writes about it, with the name the server already shows.
import {tell} from './money.mjs'

export const kilekott={
  kilekott(m,{s,p,now,c,w}){
    const o=m.kilekott,story=w.kilekott
    if(!o||typeof o!=='object'||!story||!p.uid||now<(c.nextKilekott||0))return
    c.nextKilekott=now+300
    if(o.view===true)return w.send(s,{kilekott:story.view(p.uid)})
    if(typeof o.do!=='string')return
    const r=story.act(p,o.do,o.choice,p.crew?[...w.peers.values()].filter(q=>q.crew===p.crew):[],now)
    if(r.error)return w.send(s,{kilekott:{...story.view(p.uid),error:r.error}})
    if(r.money)tell(w,p.uid,r.money)
    if(r.choice==='paper')w.news?.('kilekott',{key:p.uid,by:p.name})
    w.send(s,{kilekott:{...r.view,did:o.do}})
    for(const q of r.along)for(const [t,k] of w.peers)if(k===q)w.send(t,{kilekott:{...story.view(q.uid),did:o.do,by:p.name}})
  }
}
