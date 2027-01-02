// B2238: buses, trolleybuses, trams and coaches that stop for somebody on the road (public/transit-late.js). The page of a player near
// by sees who is before one and says so; the server works out the stop itself from its own clock and timetable and tells
// everybody in the city, so all have the vehicle at one place and its lateness is never more than the cap. {late:{ask:1}} is
// answered with those late now. In memory only: a vehicle is on time again a few minutes after its last stop.
import {point,trip,parseId} from '../../public/transit.js'
import {lates,next,put,wire,tidy,ownTime,KEEP} from '../../public/transit-late.js'

export const NEAR=260,LAG=1500 // m from the sender to the vehicle at most; ms its word may be old
const RATE=6,BURST=12 // words a second from one page
const allow=(s,now)=>{s.left=Math.min(BURST,(s.left??BURST)+(now-(s.at??now))/1000*RATE);s.at=now;if(s.left<1)return false;s.left--;return true}
const share=v=>Number.isFinite(v)&&v>0?Math.min(.9,Math.round(v*10)/10):0 // B2388: behind a car that drives
const told=(id,e)=>[id,wire(e)]
export const late={
  late(m,{s,p,now,c,w}){
    const o=m.late
    if(!w.line||!o||typeof o!=='object'||p.room!=='city'||!allow(c.late??={},now))return
    tidy(now/1000)
    if(o.ask)return void w.send(s,{late:[...lates].map(([id,e])=>told(id,e))})
    const id=parseId(o.id),r=id&&Number.isSafeInteger(o.t)?w.line(id.index):null
    if(!r||w.room?.('city').values['bus:'+o.id]?.taken)return // B2443: somebody has driven off with it
    const t=Math.max(now-LAG,Math.min(now,o.t)),was=lates.get(o.id),q=trip(r,ownTime(r,id.k,t/1000))
    if(!q)return
    const at=point(r,q.d);if(Math.hypot(at.x-p.x,at.z-p.z)>NEAR)return
    // Who is still seen before it by one page keeps it there, whatever another says.
    if(!o.on&&was?.by!==p.id)return
    const rec=next(r,id.k,was||null,{t,on:!!o.on,until:o.on?t+KEEP*1000:t,hard:!!o.hard,to:share(o.to),car:o.car===2?2:o.car?1:0})
    if(!rec)return void(was&&w.send(s,{late:[told(o.id,was)]}))
    const e=put(r,id.k,rec);e.by=o.on?p.id:was.by
    w.some([...w.peers].filter(([,q])=>q.room==='city').map(([o])=>o),{late:[told(o.id,e)]})
  }
}
