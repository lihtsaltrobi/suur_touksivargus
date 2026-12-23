// B1917: the bags of dead players (server/bags.mjs, public/bags.js). A page that knows them says who bag:1 and is told
//   {bag:{list}}                       those lying about, after who (a late page, a reconnect)
//   {bag:{add}} {bag:{gone,how,by}}    one more, one less: how 'loot' (by whom), 'own' or 'old'
//   {bag:{left}} {bag:{got}} {bag:{lost}} {bag:{home}}  to the owner and the taker: what left and what came, {n, things}
//   {bag:{error,id}}                   why not
// and sends {bag:{take:id}} with its position. A page from before leaves no bag and hears nothing of them.
import {tell} from './money.mjs'
import {log} from '../log.mjs'

const seen=(b,uid)=>({id:b.id,x:b.x,y:b.y,z:b.z,name:b.name,until:b.until,...b.owner===uid&&{mine:true}})
const everyone=(w,make)=>{for(const [s,q] of w.peers)if(s.bags)w.send(s,{bag:make(q)})}
const ownerOf=(w,uid)=>{for(const [s,q] of w.peers)if(q.uid===uid&&s.bags)return s}
const connOf=w=>uid=>{const s=ownerOf(w,uid);return s?w.connOf(w.peers.get(s)):null}
const purses=(w,states)=>{for(const [uid,st] of states)tell(w,uid,st)}
const guard=fn=>{try{return fn()}catch(e){log('error','bag-error',{error:String(e?.message||e).slice(0,160)});return null}}

export function hello(m,{s,p,w}){
  if(!w.bags||m.bag!==1)return
  s.bags=true
  w.send(s,{bag:{list:w.bags.list().map(b=>({...seen(b,p.uid),...b.owner===p.uid&&{things:b.things}}))}})
}
// From the position handler: p was up and is down now.
export function fell(p,{s,c,w,now}){
  if(!w.bags||!s.bags||!s.money)return
  const r=guard(()=>w.bags.fall(p,c,now))
  if(!r)return
  w.send(s,{bag:{left:{id:r.bag.id,n:r.bag.n,things:r.bag.things}}})
  purses(w,r.states)
  everyone(w,q=>({add:seen(r.bag,q.uid)}))
}
function home(w,list){
  for(const r of list){
    purses(w,r.states)
    const s=ownerOf(w,r.bag.owner)
    if(s)w.send(s,{bag:{home:{n:r.n,things:r.things}}})
    everyone(w,()=>({gone:r.bag.id,how:'old'}))
  }
}
export const bagsTick=(w,now)=>w.bags&&home(w,guard(()=>w.bags.tick(now,connOf(w)))||[])
export const bagsClose=(w,now)=>w.bags&&home(w,guard(()=>w.bags.close(now,connOf(w)))||[])

export const bagField={
  bag(m,{s,p,now,c,w}){
    const o=m.bag
    if(!o||typeof o!=='object'||!w.bags||!s.bags)return
    c.credits-=1
    // A test server lets the bags' time run out and forgets the last deaths (tests/bags.test.mjs, dev/bags-check.mjs).
    if(w.testClock&&o.test==='old'){for(const b of w.bags.list())b.until=now;return bagsTick(w,now)}
    if(w.testClock&&o.test==='rest')return w.bags.rested()
    if(typeof o.take!=='string'||o.take.length>24)return
    const refuse=error=>w.send(s,{bag:{error,id:o.take}})
    if(!s.money)return refuse('purse')
    if(w.leaps.calm(c.leap,now))return refuse('wait') // B1369: not straight after a jump
    const r=guard(()=>w.bags.take(p,c,o.take,now,connOf(w)))||{error:'wait'}
    if(r.error)return refuse(r.error)
    purses(w,r.states)
    w.send(s,{bag:{got:{n:r.n,things:r.things,name:r.bag.name,own:r.own||undefined}}})
    if(!r.own){
      const t=ownerOf(w,r.bag.owner)
      if(t)w.send(t,{bag:{lost:{n:r.n,things:r.things,by:p.id,name:p.name},...r.back&&{again:r.back}}})
    }
    everyone(w,()=>({gone:r.bag.id,how:r.own?'own':'loot',by:p.id}))
  }
}
