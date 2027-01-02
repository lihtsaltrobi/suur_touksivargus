// B2100: {nature:{o:'see', book, kind, at}} (a bird held in the binoculars at place at), {o:'book', book} (what one has) and {o:'desk',
// book, what:'book'|'hint'|'prize'} at the seller's; a test or DEBUG server takes {o:'wish', h, season}. server/nature.mjs judges; who stands within 15 m on foot has seen it as well.
import {tell} from './money.mjs'
import {badge} from './explorer.mjs'

const beside=15
export const nature={
  nature(m,{s,p,now,c,w}){
    const o=m.nature
    if(!o||typeof o!=='object'||!w.nature||!p.uid)return
    const next=Math.max(now,c.nextNature||0)+300
    if(next>now+1500)return
    c.nextNature=next
    const answer=(to,q,r)=>{const {state,...told}=r;if(state)tell(w,q.uid,state);w.send(to,{nature:told})}
    if(o.o==='book'){const v=w.nature.view(p,o.book);return v&&w.send(s,{nature:{view:v}})}
    if(o.o==='wish')return w.nature.wish(o)
    if(o.o==='desk'){const r=w.nature.desk(p,o,now);return r&&answer(s,p,{...r,view:w.nature.view(p,o.book)})}
    // B2411: {o:'sights'} what one has of the known places, {o:'wear', county} the title of a whole county, {o:'snap', ids} a picture (server/sights.mjs).
    if(w.sights&&o.o==='sights')return w.send(s,{nature:{sights:w.sights.view(p.uid)}})
    if(w.sights&&o.o==='wear'){if(typeof o.county==='string'&&w.sights.wear(p.uid,o.county)){if(o.county)w.explorer?.wear(p.uid,-1);badge(w,p.uid);w.send(s,{nature:{sights:w.sights.view(p.uid)}})}return}
    if(w.sights&&o.o==='snap'){if(!w.leaps?.calm(c.leap,now)){const r=w.sights.snap(p,o.ids,now);if(r)answer(s,p,{snap:r,sights:w.sights.view(p.uid),state:r.state})}return}
    if(o.o!=='see'||w.leaps?.calm(c.leap,now))return
    const by=new Map(),near=[]
    for(const [t,u] of w.peers)if(t!==s&&u.uid&&u.uid!==p.uid&&u.room==='city'&&!u.ride&&Math.hypot(u.x-p.x,u.z-p.z)<beside&&!by.has(u)){by.set(u,t);near.push(u)}
    for(const [q,r] of w.nature.see(p,o,now,near))answer(q===p?s:by.get(q),q,{saw:r,state:r.state})
  }
}
