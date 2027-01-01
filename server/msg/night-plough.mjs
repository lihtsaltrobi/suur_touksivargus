// B2280: {tanav:{look: street | take: street | push: [poses], n, sum | back: true | quit: true}}: the snow plough's night round
// (server/night-plough.mjs). What the blade did goes to everybody near the street; the sender hears of their own round (you), and of the
// street itself when their copy came to something else. The pay is the server's.
import {tell} from './money.mjs'
import {put} from '../ride-put.mjs'
import {byId,reach} from '../../public/night-plough-rules.js'
import {far} from '../../public/plough-ground-rules.js'

const COLOUR=0xe2852a
function show(w,o,but){const s=byId[o.id];for(const [t,q] of w.peers)if(t!==but&&q.room==='city'&&far(s,q.x,q.z)<reach.hear)w.send(t,{tanav:o})}
const mine=(w,s,p,o)=>w.send(s,{tanav:{...o,you:w.night.you(p)}})
const values=w=>w.room('city').values
const ride=(id,at)=>({type:'Tractor',id,x:at.x,z:at.z,a:at.a,wear:0,tyres:0,color:COLOUR,turbo:false})
const driven=(w,v)=>v?.owner&&[...w.peers.values()].find(q=>q.id===v.owner)
function settle(w,o,now){
  if(o.pay&&w.fame)o.pay=w.fame.pay({uid:o.uid},o.pay,'nightplough',now)
  const state=o.pay?w.money.earn(o.uid,o.pay,now,'nightplough'):null;if(state)tell(w,o.uid,state)
  const v=values(w)['ride:'+o.ride],who=driven(w,v);if(v&&(!who||who.uid===o.uid))put(w,o.ride,null)
  for(const [t,q] of w.peers)if(q.uid===o.uid)mine(w,t,q,{over:{site:o.site,how:o.how,pay:state?o.pay:0,full:!o.pay||!!state,cars:o.cars,posts:o.posts,share:o.share}})
  show(w,w.night.view(o.site))
}
export const tanav={
  tanav(m,{s,p,now,c,w}){
    const o=m.tanav,d=w.night;if(!o||typeof o!=='object'||!d||!p.uid)return
    if(w.testState&&o.test&&typeof o.test==='object')return d.set(o.test,now)
    c.tanav=Math.min(14,(c.tanav??14)+(now-(c.tanavAt||now))/90);c.tanavAt=now;if(c.tanav<1)return;c.tanav--
    if(d.has(o.look)){
      const again=d.look(p,now);if(again&&!values(w)['ride:'+again.ride])put(w,again.ride,{...ride(again.ride,again.at),...p.ride==='Tractor'&&{owner:p.id}})
      w.send(s,{tanav:{...d.view(o.look),why:d.why(o.look,now)}});return mine(w,s,p,{})
    }
    if(d.has(o.ask))return w.send(s,{tanav:{id:o.ask,why:d.why(o.ask,now),talk:true}})
    if(w.leaps?.calm(c.leap,now))return // not straight after a jump
    if(d.has(o.take)){
      const r=d.take(p,o.take,now);if(r.did){put(w,r.ride,ride(r.ride,r.at));show(w,d.view(o.take))}
      return mine(w,s,p,{did:r.did,error:r.error})
    }
    if(o.back===true||o.quit===true){
      const r=o.back?d.back(p,now):d.quit(p,now);if(!r||r.error)return mine(w,s,p,{error:r?.error})
      return settle(w,r.over,now)
    }
    if(!Array.isArray(o.push))return
    const v=values(w)['ride:'+d.rideOf(p)];if(!v||v.owner!==p.id)return
    const r=d.push(p,o.push,now,o.n);if(r)show(w,r,s)
    const me=d.you(p);if(me&&(!r||Number.isInteger(o.sum)&&o.sum!==d.sum(p)))w.send(s,{tanav:d.view(me.id)})
    mine(w,s,p,{})
  }
}
export function nightTick(w,now){
  const {over,told}=w.night.tick(now,w.peers.values());for(const o of over)settle(w,o,now)
  for(const o of told)show(w,o)
  // A tractor that is nobody's round and that nobody drives any more is fetched.
  const ours=w.night.rides();for(const [key,v] of Object.entries(values(w)))if(key.startsWith('ride:oosahk-')&&!ours.has(v.id)&&!driven(w,v))put(w,v.id,null)
}
