// B1922: the people the players near a place share (public/shared-people-rules.js): who is busy with whom, where they were
// taken, what happened to them. {people:{o:'near'}} is answered with the notes round the sender, any other word changes
// one note if its rules allow it, and the note goes whole to those near by. No money, no room state, nobody is moved:
// the pay is the page's own earning as before (purse limits). At most MOST notes, each a few numbers, thrown away
// a few minutes after they are over; nothing is written to disk.
import {book,clean,allow,TELL} from '../../public/shared-people-rules.js'

const near=(w,r,also)=>[...w.peers].filter(([o,q])=>o===also||q.room==='city'&&Math.hypot(q.x-r.x,q.z-r.z)<TELL).map(([o])=>o)
export const people={
  people(m,{s,p,now,c,w}){
    if(!w.folk||!allow(c.people??={},now))return
    const op=clean(m.people)
    if(!op)return
    if(op.o==='near')return void w.send(s,{people:{list:w.folk.near(p)}})
    const r=w.folk.do(op,p,now)
    if(r)w.some(near(w,r,s),{people:r})
    else if(r===null)w.send(s,{people:w.folk.get(op.k)||{k:op.k,none:true}}) // refused: how it really is
  }
}
export const crowd=book
// Every second: those whose helper is gone or silent are free again.
export function peopleTick(w,now){
  const here=new Set()
  for(const q of w.peers.values())if(q.room==='city')here.add(q.id)
  for(const r of w.folk.tick(now,id=>here.has(id)))w.some(near(w,r),{people:r})
}
