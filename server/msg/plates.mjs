// B2223: {plates:{o:'read', ids, soon}} (cars whose number the sender has read for the first time, and those near them not read yet), {o:'take', id, n}
// (a picture of one), {o:'tip'} (asked of a player of the game in the street), {o:'book'}; a test or DEBUG server takes {o:'wish', n}.
// server/plate-hunt.mjs judges. Answers: {plates:{give:[[car, number]|[yard, number, x, z]]}} to all in the city and at joining, the rest to the sender alone.
import {tell} from './money.mjs'

export const plates=function(m,{s,p,now,c,w}){
  const o=m.plates,desk=w.plates
  if(!o||typeof o!=='object'||!desk||!p.uid)return
  const next=Math.max(now,c.nextPlates||0)+400
  if(next>now+2000)return
  c.nextPlates=next
  const spread=news=>{if(news.length)w.inRoom('city',{plates:{give:news}},false)},book=()=>desk.view(p)
  if(o.o==='book')return w.send(s,{plates:{book:book(),give:desk.over(now)}})
  if(o.o==='wish'){desk.wish(p,o.n,now);return w.send(s,{plates:{book:book()}})}
  if(w.leaps?.calm(c.leap,now))return
  if(o.o==='read')return spread(desk.read(p,o.ids,o.soon,now).news)
  if(o.o==='tip'){const r=desk.tip(p,now);spread(r.news);return w.send(s,{plates:r.error?{error:r.error}:{tip:r.tip}})}
  if(o.o!=='take')return
  const r=desk.take(p,o.id,o.n,now);if(!r)return
  if(r.state)tell(w,p.uid,r.state)
  w.send(s,{plates:r.error?{error:r.error}:{got:r.got,book:book()}})
}
