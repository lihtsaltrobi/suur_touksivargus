// B1908: the morning ring in front of the office, what the server keeps of it (public/standup-rules.js has the rest): the
// players' own standups of the day, in the order they came, and who of those with a job at the desks was missed. In
// memory: a restart forgets the morning.
import {moment,place,validSay,length,remarks,seatFor} from '../public/standup-rules.js'

export function standupKeeper(){
  let day=-1,guests=[],who=new Set(),shift=0 // shift: a test server's clock
  const came=new Map(),missed=new Map() // identity -> the last morning they spoke / were in the game and did not
  const at=now=>{const m=moment(now+shift);if(m.day!==day){day=m.day;guests=[];who=new Set()}return m}
  return {
    at,
    move(ms){shift=ms},
    view(now){at(now);return {day,guests:guests.map(({id,k,at,say,seat})=>({id,k,at,say,seat})),...shift&&{shift}}},
    // A player's three choices. Returns {error} or {ok, first}: first of the identity today.
    speak(p,say,now){
      const m=at(now)
      if(!validSay(say))return {error:'Vali vastus'}
      if(who.has(p.uid))return {error:'Sa juba rääkisid täna'}
      const q=place(day,guests,m.t)
      if(q.error)return q
      guests.push({id:p.id,...q,say:[...say],seat:seatFor(p,guests.map(g=>g.seat))});who.add(p.uid);came.set(p.uid,day)
      return {ok:true}
    },
    // Somebody with desk work behind them is in the game while the ring stands.
    seen(uid,now){const m=at(now);if(m.t>length*.5&&m.t<length+10&&came.get(uid)!==day)missed.set(uid,day)},
    open(now){const {t}=at(now);return t>length*.5&&t<length+10},
    // The boss's word at the desk on a later day, once for a morning missed.
    remark(uid,now){
      const m=at(now),d=missed.get(uid)
      if(d===undefined||d>=m.day)return ''
      missed.delete(uid)
      return came.get(uid)>=d?'':remarks[d%remarks.length]
    },
    prune(){for(const map of [came,missed])for(const [uid,d] of map)if(d<day-32)map.delete(uid)}
  }
}
