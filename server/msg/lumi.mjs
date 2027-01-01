// B2099: {lumi:{look|take: path's id | push: [cells] | toss: 0|1 | chop: cell | sand: true | back: true | quit: true}} at the
// snow-shoveller's paths (server/lumi.mjs, public/lumi-rules.js). What changes goes to everybody near the path; the sender
// also hears of their own work (you). The pay is the server's.
import {tell} from './money.mjs'
import {reach,all} from '../../public/lumi-rules.js'
import {mayFound} from '../../public/plough-rules.js'

function show(w,id,o){
  const s=w.lumi.site(id)
  for(const [t,q] of w.peers)if(q.room==='city'&&Math.hypot(q.x-s.x,q.z-s.z)<reach.hear)w.send(t,{lumi:o})
}
const mine=(w,s,p,o)=>w.send(s,{lumi:{...o,you:w.lumi.you(p)}})
function settle(w,o,now,happy){
  if(o.pay&&w.fame)o.pay=w.fame.pay({uid:o.uid},o.pay,'lumi',now) // B2119
  const state=o.pay?w.money.earn(o.uid,o.pay,now,'lumi'):null
  if(state)tell(w,o.uid,state)
  // B2106: enough of it, and one may have a firm; opens: with this very path.
  const skill=o.how==='done'&&w.firms&&!w.lumi.site(o.site).car?w.lumi.skill(o.uid):null,own=skill&&w.firms.sahk.has(o.uid)
  const opens=skill&&!own&&mayFound(skill)&&!w.lumi.told(o.uid)
  for(const [t,q] of w.peers)if(q.uid===o.uid)mine(w,t,q,{over:{...skill&&!own&&{skill,...opens&&{opens:true}},site:o.site,how:o.how,pay:state?o.pay:0,...happy&&{happy:true}}})
}
export const lumi={
  lumi(m,{s,p,now,c,w}){
    const o=m.lumi,d=w.lumi
    if(!o||typeof o!=='object'||!d||!p.uid)return
    if(w.testState&&o.test&&typeof o.test==='object'){d.set(o.test,now,p.uid);for(const {id} of all)show(w,id,d.view(id));return}
    // A bucket of its own: the shovel speaks some five times a second.
    c.lumi=Math.min(12,(c.lumi??12)+(now-(c.lumiAt||now))/90);c.lumiAt=now
    if(c.lumi<1)return
    c.lumi--
    if(typeof o.look==='string'){
      if(!d.has(o.look))return
      const again=d.look(p);if(again&&again!==o.look)show(w,again,d.view(again))
      if(again===o.look)show(w,again,d.view(again));else w.send(s,{lumi:d.view(o.look)})
      return mine(w,s,p,{})
    }
    if(w.leaps?.calm(c.leap,now))return // not straight after a jump
    if(typeof o.take==='string'){
      const r=d.take(p,o.take,now);if(r.did)show(w,r.id,d.view(r.id));return mine(w,s,p,r)
    }
    if(o.back===true||o.quit===true){
      const r=o.back?d.back(p,now):d.quit(p);if(!r)return mine(w,s,p,{})
      if(r.error)return mine(w,s,p,r)
      settle(w,r.over,now,r.happy);return show(w,r.over.site,{id:r.over.site,p:d.view(r.over.site).p})
    }
    const r=o.push?d.push(p,o.push,now):'toss' in o?d.toss(p,o.toss,now):'chop' in o?d.chop(p,o.chop,now):o.sand===true?d.strew(p,now):null
    if(r)show(w,r.id,r)
    mine(w,s,p,{})
  }
}
export function lumiTick(w,now){
  const {over,shown}=w.lumi.tick(now,w.peers.values())
  for(const o of over)settle(w,o,now)
  for(const id of shown)show(w,id,w.lumi.view(id))
}
export function lumiGone(w,p){const id=w.lumi.gone(p.id);if(id)show(w,id,{id,p:w.lumi.view(id).p})}
