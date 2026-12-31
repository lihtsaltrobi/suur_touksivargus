// B2108: {jaat:{firms:[{k, name, colour, sign, seed, open: looks for somebody to drive, ids: customers, full: those whose bins are, bids, rounds:[{i, m, type, n: the driver, ids, at, ts}]}], me: which of them is the listener's, now}}: what everybody in
// Lasnamäe sees of the players' waste firms: whose bins stand at which house, and where the staff's lorries are. The lorries go by the clock
// (ts, waste-firm-rules.js whereRound), so nothing is sent while they drive: only when something of it has become different, to whoever is
// near. The firm itself is {jaatmed:{…}} (business.mjs), a round somebody drives themselves {prygi:{…}} (waste.mjs).
import {yard} from '../../public/waste-firm-places.js'
import {dueOn,dayNumber} from '../../public/waste-firm-rules.js'

export const reach=4200,most=8
export function firmsNow(w,now){
  const f=w.firms.jaatmed,whos=new Set();for(const q of w.peers.values())if(q.uid&&f.rowOf(q.uid))whos.add(q.uid)
  for(const who of f.last())if(whos.size<most)whos.add(who)
  const out=[]
  for(const who of [...whos].slice(0,most)){
    const b=f.view(who,now);if(!b||b.rest)continue
    out.push({k:f.rowOf(who),name:b.name,colour:b.colour,sign:b.sign,seed:b.seed,...b.open&&{open:1},ids:b.deals.map(d=>d.p),full:dueOn(b,dayNumber(b.day)),bids:b.deals.filter(d=>d.bid).map(d=>d.p),
      rounds:b.rounds.filter(r=>r.who>=0).map(r=>({i:r.i,m:r.m,type:b.lorries.find(l=>l.i===r.m)?.type||'vana',n:r.who,ids:r.ids,at:r.at,ts:r.ts}))})
  }
  return out.sort((a,b)=>a.k-b.k)
}
export function wasteFirmTick(w,now){
  const near=[...w.peers].filter(([,q])=>q.room==='city'&&Math.hypot(q.x-yard.x-900,q.z-yard.z+900)<reach);if(!near.length)return
  const firms=firmsNow(w,now),all=JSON.stringify(firms)
  for(const [s,q] of near){const me=q.uid&&w.firms.jaatmed.rowOf(q.uid)||0,said=me+all;if(q.jaatSaid!==said&&(q.jaatSaid||firms.length)){q.jaatSaid=said;w.send(s,{jaat:{firms,me,now}})}}
}
