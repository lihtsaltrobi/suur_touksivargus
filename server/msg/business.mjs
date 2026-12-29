// B2086: a business of one's own (server/business.mjs). {firm:{view:true}} answers with {firm:{view, firms}}: the state (null: none)
// and a few names for the board at the hall. {firm:{op, key, …}}: buy {name,colour,sign,price,card} · look {name,colour,sign} ·
// go {place} · end · pick {i} · van · fix {how} · more · wake · hire {n,less} · fire, free, bonus,
// praise {n} · kit, sell {id} · meet {id,way} · put {n} · take {n} · close {least}; key: the page's own mark of the
// act. {firm:{ready:true}}: the page's player has their hands free: somebody may turn up. The answer goes to the sender with did or error, the new state also to the identity's other tabs and the purse to every tab.
// B2091: {yard:{…}} is the same for the submarine yard: its own word, so that a page from before it never takes a yard for its rental. Its acts:
// order {n} · buy {what,from,price} · next · pace {pace} · weld · check · launch {party} · trial · mend · hand · drop · found (the
// purchase of the yard itself; 'buy' is steel and engines). A launch or a trial is told to everybody as {yard:{show}}, one at a time.
import {tell} from './money.mjs'
import {hall} from '../../public/business-rules.js'
import {yard as place,room,showLong} from '../../public/yard-rules.js'

const kinds={
  firm:{of:w=>w.firms,look:'nextFirmLook',act:'nextFirm',found:'buy',near:q=>q.room==='city'&&Math.hypot(q.x-hall.x,q.z-hall.z)<60},
  yard:{of:w=>w.firms.yard,look:'nextYardLook',act:'nextYard',found:'found',near:q=>q.room===room||q.room==='city'&&Math.hypot(q.x-place.x,q.z-place.z)<60}
}
// Whoever has no firm sees another's at the hall: that of an owner standing there, else the one looked after last.
function front(w,k,now){
  const there=[],{of,near}=kinds[k];for(const q of w.peers.values())if(q.uid&&near(q)&&!there.includes(q.uid))there.push(q.uid)
  return of(w).front([...there,...of(w).last()],now)
}
const running=(w,now)=>w.yardShow&&now<w.yardShow.at+showLong[w.yardShow.kind]*1000?w.yardShow:null
function show(w,k,p,now,more){
  const f=kinds[k].of(w),view=f.view(p.uid,now)
  return {[k]:{view,firms:f.list(),now,...view?{}:{front:front(w,k,now)},...k==='yard'&&running(w,now)?{show:running(w,now)}:{},...more}}
}
function handle(k,m,{s,p,now,c,w}){
  const o=m[k],{firms}=w,q=kinds[k]
  if(!o||typeof o!=='object'||!firms||!p.uid)return
  const f=q.of(w),slot=o.view===true||o.ready===true?q.look:q.act
  if(now<(c[slot]||0))return o.op&&w.send(s,{[k]:{error:'Oota hetk'}})
  c[slot]=now+100
  if(o.view===true)return w.send(s,show(w,k,p,now))
  if(o.hurry&&w.testState&&Number.isFinite(o.hurry)){f.hurry(p.uid,Math.min(4e8,Math.max(0,o.hurry)));return w.send(s,show(w,k,p,now))}
  if(o.ready===true)return void(f.ready(p.uid,now)&&w.send(s,show(w,k,p,now,{news:'chance'})))
  if(typeof o.op!=='string')return
  const public_=k==='yard'&&(o.op==='launch'||o.op==='trial')
  if(public_&&running(w,now))return w.send(s,show(w,k,p,now,{error:'Kail on praegu teise laeva kord. Proovi minuti pärast.'}))
  const r=o.op===q.found?f.buy(p.uid,p,o,o.key,now):o.op==='look'?f.look(p.uid,o,now):f.act(p.uid,p,o.op,o,o.key,now)
  if(r.money)tell(w,p.uid,r.money)
  if(r.did&&public_){
    const v=f.view(p.uid,now),b=v?.ship
    if(b){w.yardShow={kind:o.op,at:now,by:p.id,name:v.name,colour:v.colour,sign:v.sign,model:b.model,client:b.client,party:!!r.party,leaks:r.leaks||0,motor:r.motor||0};w.all({yard:{show:w.yardShow}})}
  }
  w.send(s,show(w,k,p,now,{did:r.did&&o.op,error:r.error,left:r.left,got:r.got,n:r.n,no:r.no,way:r.way,found:r.found,leaks:r.leaks,motor:r.motor}))
  if(r.did)for(const [t,q] of w.peers)if(t!==s&&q.uid===p.uid)w.send(t,show(w,k,q,now))
}
export const business={firm:(m,o)=>handle('firm',m,o),yard:(m,o)=>handle('yard',m,o)}
// The owners in the game hear of it when something has happened that wants them.
export function businessTick(w,now){
  for(const k of Object.keys(kinds)){
    const seen=new Map(),f=kinds[k].of(w)
    for(const [s,p] of w.peers){
      if(!p.uid)continue
      if(!seen.has(p.uid))seen.set(p.uid,f.news(p.uid,now))
      const news=seen.get(p.uid);if(news)w.send(s,show(w,k,p,now,{news}))
    }
  }
}
