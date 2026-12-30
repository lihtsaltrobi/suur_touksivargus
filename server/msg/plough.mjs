// B2106: {pind:{look: place | push: [poses], id, n, sum | hand: place}}: the ground of the clearing firms' places (server/plough.mjs). The first
// push at a place takes it over; what the blade did goes to everybody near, the sender hears {pind:{id, sum}} when their own copy came to
// something else. {pind:{crews:[…]}}: where the staff of the firms work now, for those who can see it: {p, f: the share done at `at`, rate a
// second, type, n and seed of the driver, k, a, colour, name}; done: a customer's place that is clear. The firm itself is {sahk:{…}} (business.mjs).
import {reach,byId,isPlace,places,far} from '../../public/plough-ground-rules.js'
import {doneOf,machineSpot,yard,whereIs,R} from '../../public/plough-rules.js'
import {headingOf} from '../../public/facing.js'
import {colours} from '../../public/crew-rules.js'
import {ofRide,rideOf} from '../plough.mjs'

function show(w,id,o,but){const s=byId[id];for(const [t,q] of w.peers)if(t!==but&&q.room==='city'&&Math.hypot(q.x-s.x,q.z-s.z)<reach.see)w.send(t,{pind:o})}
const cityRides=w=>w.room('city').values
// The firm's machine the player drives: {k, m} or null.
export function driving(w,p){
  if(!p.ride||p.room!=='city')return null
  for(const [key,v] of Object.entries(cityRides(w)))if(v?.owner===p.id&&key.startsWith('ride:sahk-')){const q=ofRide(v.id);if(q&&w.firms.sahk.ownerOf(q.k)===p.uid)return q}
  return null
}
export const pind={
  pind(m,{s,p,now,c,w}){
    const o=m.pind,d=w.plough;if(!o||typeof o!=='object'||!d||!p.uid)return
    c.pind=Math.min(14,(c.pind??14)+(now-(c.pindAt||now))/90);c.pindAt=now;if(c.pind<1)return;c.pind--
    if(isPlace(o.look))return w.send(s,{pind:d.view(o.look)})
    if(isPlace(o.hand)){
      const mine=driving(w,p);if(!mine||far(byId[o.hand],p.x,p.z)>reach.hand)return w.send(s,{pind:{id:o.hand,error:'Tule masinaga lähemale'}})
      const r=d.hand(p,o.hand,now);w.send(s,{pind:{id:o.hand,...r.error?{error:r.error}:{over:r}}})
      if(!r.error){show(w,o.hand,d.view(o.hand),s);w.refresh?.('sahk',p.uid,now)}
      return
    }
    if(!isPlace(o.id)||!Array.isArray(o.push))return
    const mine=driving(w,p);if(!mine||w.leaps?.calm(c.leap,now))return
    const got=d.open(p,o.id,mine,now);if(got.error)return w.send(s,{pind:{id:o.id,error:got.error}})
    if(got.fresh){show(w,o.id,d.view(o.id));w.refresh?.('sahk',p.uid,now)}
    const r=d.push(p,o.id,o.push,now,o.n);if(r)show(w,o.id,r,s)
    if(!r||Number.isInteger(o.sum)&&o.sum!==d.sum(o.id))w.send(s,{pind:d.view(o.id)})
  }
}
// A machine for the owner to drive, before the gate of the yard; and away again.
function put(w,id,v){
  const state=w.room('city'),values={...state.values},key='ride:'+id
  if(values[key])w.rides?.gone(id)
  if(v)values[key]=v;else if(!values[key])return
  if(!v)delete values[key]
  state.values=values;state.rev++;w.inRoom('city',{key:'city',state})
}
export function rideOut(w,p,m,type){
  const k=w.firms.sahk.rowOf(p.uid),b=w.firms.sahk.view(p.uid,Date.now());if(!k||!b)return null
  const id=rideOf(k,m),was=cityRides(w)['ride:'+id];if(was?.owner&&[...w.peers.values()].some(q=>q.id===was.owner))return null
  for(const q of b.machines)if(q.i!==m)put(w,rideOf(k,q.i),null)
  const at=machineSpot(Math.max(0,b.machines.findIndex(q=>q.i===m))),n=yard.a;put(w,id,{type:R.machines[type]&&rideTypes[type],id,x:at.x,z:at.z,a:headingOf(-Math.sin(n),Math.cos(n)),wear:0,tyres:0,color:parseInt((colours[b.colour]||colours[0]).slice(1),16),turbo:false})
  return id
}
export const rideTypes={traktor:'Tractor',kastiauto:'Hiiluks'}
export function ridesIn(w,uid){const k=w.firms.sahk.rowOf(uid);if(k)for(const key of Object.keys(cityRides(w)))if(key.startsWith('ride:sahk-'+k+'-'))put(w,key.slice(5),null)}
// Where the staff work, for the owners in the game and those looked after last; asked only when somebody is near enough to see it.
export function crewsNow(w,now){
  const f=w.firms.sahk,whos=new Set();for(const q of w.peers.values())if(q.uid)whos.add(q.uid)
  for(const who of f.last().slice(0,8))whos.add(who)
  const out=[],taken=new Set()
  for(const who of whos){
    const b=f.view(who,now);if(!b||b.rest)continue
    for(const q of b.people){
      const at=whereIs(b,q,now);if(!at||at.at==='yard')continue
      if(at.at==='kebab'){if(out.filter(o=>o.kebab).length<2)out.push({kebab:true,n:q.n,seed:b.seed,type:b.machines.find(m=>b.jobs.some(j=>j.who===q.n&&j.m===m.i))?.type||'',colour:b.colour});continue}
      const j=b.jobs.find(j=>j.who===q.n),m=b.machines.find(m=>m.i===j.m);if(taken.has(at.p)||!m)continue
      taken.add(at.p);const fast=R.machines[m.type].speed[j.a]*R.pace[b.pace].speed
      out.push({p:at.p,f:Math.round(doneOf(j)*1e4)/1e4,at:now,rate:fast*1000/j.all,type:m.type,n:q.n,seed:b.seed,k:j.k,a:j.a,colour:b.colour,name:b.name})
    }
    for(const d of b.deals)if(d.done&&!taken.has(d.p)&&!b.jobs.some(j=>j.p===d.p)){taken.add(d.p);out.push({p:d.p,done:true})}
  }
  return out
}
export function ploughTick(w,now){
  for(const id of w.plough.tick(now))show(w,id,{id})
  // A machine that nobody drives any more is back in the yard.
  for(const [key,v] of Object.entries(cityRides(w))){
    if(!key.startsWith('ride:sahk-'))continue
    const q=ofRide(v.id),who=q&&w.firms.sahk.ownerOf(q.k),b=who&&w.firms.sahk.view(who,now)
    if((!b||b.mine?.m!==q.m)&&!(v.owner&&[...w.peers.values()].some(x=>x.id===v.owner)))put(w,v.id,null)
  }
  const near=[...w.peers].filter(([,q])=>q.room==='city'&&(places.some(s=>Math.hypot(q.x-s.x,q.z-s.z)<reach.see+60)||Math.hypot(q.x-yard.x,q.z-yard.z)<reach.see))
  if(!near.length)return
  const crews=crewsNow(w,now);for(const [s] of near)w.send(s,{pind:{crews,now}})
}
