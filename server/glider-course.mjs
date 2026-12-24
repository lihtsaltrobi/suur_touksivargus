// B1944: the points flight's judge (public/glider-course-rules.js). The page asks for a flight and puts its pilot into the
// air; everything after that is the server's, from the positions the leap guard let through: the gates in order, the time,
// where and how the flight ended. What no wing can do voids the flight. One flight a player at a time.
import * as R from '../public/glider-course-rules.js'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// tell(p,o) sends to one player; put(p,score,now) puts a score on the shared board and returns its view; pay(p,euros,now)
// returns the euros paid.
export function flightKeeper({tell,put=()=>({}),pay=()=>0}){
  const flights=new Map(),last=new WeakMap()
  const free=p=>p.room==='city'&&!p.ride&&!p.seat&&!p.bus&&!p.heli&&!p.boat&&!p.dead
  // A voided flight too lets the next one start from where it ended.
  const drop=(p,why,now)=>{if(flights.get(p)?.was)last.set(p,{x:p.x,y:p.y,z:p.z,at:now});flights.delete(p);tell(p,{out:why})}
  // How fast it came down and along in the last moments of the flight.
  function ending(f){
    const b=f.trail.at(-1),a=f.trail.find(q=>b.t-q.t<=350)||f.trail[0],dt=(b.t-a.t)/1000
    return dt>=.05?{down:(a.y-b.y)/dt,speed:gap(a,b)/dt}:{down:R.soft.hard,speed:0}
  }
  function end(p,f,now){
    const at={x:p.x,y:p.y,z:p.z},land={at,...ending(f),water:!!p.swimming}
    flights.delete(p);last.set(p,{...at,at:now})
    const r=R.result(f.run,land)
    if(now-f.at<R.can.least&&r.kind==='mark')return tell(p,{out:'Lend ei loe: nii kiiresti märgini ei jõua'})
    const board=r.score>0&&p.uid?put(p,r.score,now):{}
    const paid=p.uid?pay(p,R.payFor(r.score),now):0
    tell(p,{done:{...r,time:now-f.at,paid,best:board.mine?.value??null,rank:board.mine?.rank??null,record:!!board.record,first:!!board.first,
      top:(board.top||[]).slice(0,3)}})
  }
  return {
    flights,
    of:p=>flights.get(p)||null,
    // Whether p may start: by the box, or where the last flight ended, a short while.
    may(p,now){
      if(!free(p)||p.swimming&&!last.has(p))return false
      const l=last.get(p)
      return flights.has(p)||gap(p,R.box)<=R.box.reach||!!l&&now-l.at<=R.again.ms&&gap(p,l)<=R.again.reach
    },
    // The start; lift(spot) lets the leap guard pass the jump into the air.
    go(p,now,lift=()=>{}){
      if(!this.may(p,now))return tell(p,{error:'Tule paraplaani kapi juurde'})
      lift({x:R.start.x,z:R.start.z,until:now+8000})
      flights.set(p,{at:now,asked:now,run:R.fresh(),was:null,trail:[],along:0,up:0,rise:0})
      tell(p,{go:true})
    },
    leave:p=>flights.delete(p),
    // Every position of p.
    pos(p,now){
      const f=flights.get(p)
      if(!f)return
      const flying=Number.isFinite(p.glide),at={x:p.x,y:p.y,z:p.z,t:Number.isFinite(p.t)&&Math.abs(now-p.t)<2000?p.t:now}
      if(!f.was){
        // Positions from before the jump up still come in.
        if(flying&&gap(at,R.start)<R.can.spare&&Math.abs(at.y-R.start.y)<4){f.at=now;f.was=at;f.trail.push(at)}
        else if(now-f.asked>8000)drop(p,'Punktilend ei alanud',now)
        return
      }
      if(!free(p))return drop(p,'Punktilend jäi pooleli',now)
      if(now-f.at>R.can.longest)return drop(p,'Punktilennu aeg sai läbi',now)
      const was=f.was,up=at.y-was.y
      f.along+=gap(was,at)
      if(up>0){if(gap(at,R.column)<R.column.r+2)f.up+=up;else f.rise+=up}
      if(f.along>R.can.along*(now-f.at)/1000+R.can.spare||f.rise>R.can.rise||f.up>R.can.lift||at.y>R.start.y+R.can.rise)return drop(p,'Lend ei loe: ühendus hüppas',now)
      R.advance(f.run,was,at)
      if(!flying)return end(p,f,now)
      f.was=at
      if(at.t>f.trail.at(-1).t){f.trail.push(at);if(f.trail.length>20)f.trail.shift()}
    },
    tick(now){for(const [p,f] of flights)if(now-(f.was?f.at:f.asked)>R.can.longest+5000)flights.delete(p)}
  }
}
