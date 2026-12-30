// B2249: {tales:{view:true} | {begin: id} | {quit: id} | {end:{id, run}}}: the long stories' pay (server/tales.mjs, public/tale-rules.js).
// A page hears {tales:{view:{open:{id: run}, had:{id:{first, today}}}, end?:{id, run, euros, first, next}, wait?: ms, error?, id?, run?}}.
import {tell} from './money.mjs'

const all=(w,uid,m)=>{for(const [t,q] of w.peers)if(q.uid===uid&&!q.stale)w.send(t,{tales:m})}
export const talesField={
  tales(m,{s,p,now,c,w}){
    const o=m.tales,d=w.tales;if(!o||typeof o!=='object'||!d||!p.uid||p.stale)return
    c.talesLeft=Math.min(10,(c.talesLeft??10)+(now-(c.talesAt||now))/500);c.talesAt=now;if(c.talesLeft<1)return;c.talesLeft--
    if(o.view===true)return w.send(s,{tales:{view:d.view(p.uid,now)}})
    if(typeof o.begin==='string'){const r=d.begin(p.uid,p,o.begin,now);return r?all(w,p.uid,{view:d.view(p.uid,now)}):w.send(s,{tales:{error:'start',id:o.begin.slice(0,20)}})}
    if(typeof o.quit==='string'){if(d.quit(p.uid,o.quit))all(w,p.uid,{view:d.view(p.uid,now)});return}
    if(!o.end||typeof o.end!=='object')return
    const r=d.end(p.uid,p,o.end,now);if(!r)return
    const {state,...told}=r;if(state)tell(w,p.uid,state)
    if(told.end&&state)all(w,p.uid,{view:d.view(p.uid,now)})
    w.send(s,{tales:{...told,view:d.view(p.uid,now)}})
  }
}
export function talesTick(w,now){
  const seen=new Set()
  for(const p of w.peers.values())if(p.uid&&!p.stale){seen.add(p.uid);w.tales.look(p.uid,p)}
  if((w.talesRound=(w.talesRound||0)+1)%60===0)w.tales.forget(seen)
}
export function talesGone(w,p){if(p.uid&&![...w.peers.values()].some(q=>q!==p&&q.uid===p.uid&&!q.stale))w.tales?.gone(p.uid)}
