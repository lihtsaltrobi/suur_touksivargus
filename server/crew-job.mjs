// B1740: the crews' job "Kast tagasi" (rules: public/crew-job-rules.js): one run a crew at a time, in memory, so a restart
// lets it go. The server owns the guards' health, the crate, the time and the pay; tick() returns what to tell the crew.
import {J,begin,hit,targets,mayLift,holds,phase,pickSpot,spots,view} from '../public/crew-job-rules.js'
import {hideoutBy,roomOf} from '../public/crew-rules.js'

export function crewJobs(random=Math.random){
  const runs=new Map(),rest=new Map(),last=new Map() // crew id -> its run; when the next may start; the last spot
  let serial=0
  const took=(s,q)=>{if(q.uid&&!s.who.includes(q.uid)&&s.who.length<J.most)s.who.push(q.uid)}
  const over=(s,result,now)=>{s.result=result;s.over=now;s.by=0}
  return {
    runs,
    view:id=>view(runs.get(id))||null,
    wait:(id,now)=>Math.max(0,(rest.get(id)||0)-now),
    // near: how many of the crew stand at the hideout.
    start(id,place,near,now){
      const h=hideoutBy(place),s=runs.get(id)
      if(!h)return 'home'
      if(s&&!s.result)return 'on'
      if(this.wait(id,now))return 'wait'
      const spot=pickSpot(h,random(),last.get(id))
      const r=begin(++serial,Math.max(1,Math.min(J.most,near)),spot,now)
      r.home=place;last.set(id,spot);rest.set(id,now+J.wait);runs.set(id,r)
      return r
    },
    hit(id,q,i,kind,now){
      const s=runs.get(id),d=hit(s,q,i,kind,now)
      if(typeof d==='number'&&d)took(s,q)
      return d
    },
    lift(id,q){
      const s=runs.get(id)
      if(!s||s.result)return 'none'
      const why=mayLift(s,q)
      if(why==='ok'){s.by=q.id;took(s,q)}
      return why
    },
    drop(id,q){const s=runs.get(id);if(!s||s.by!==q.id)return false;s.by=0;s.crate={x:q.x,z:q.z};return true},
    // players: the crew's, by crew id. Out: [{id, view, shot, won: {who, d}}].
    tick(now,players){
      const out=[]
      for(const [id,s] of runs){
        if(s.result){if(now-s.over>J.show)runs.delete(id);continue}
        const mine=players.get(id)||[],h=hideoutBy(s.home)
        if(now>=s.end||!mine.length&&now-(s.alone??=now)>60e3){over(s,mine.length?'late':'gone',now);out.push({id,view:view(s)});continue}
        if(mine.length)delete s.alone
        if(s.by){
          const q=mine.find(q=>q.id===s.by)
          if(!holds(q,roomOf(s.home))){s.by=0;out.push({id,view:view(s),dropped:true});continue}
          if(q.room==='city')s.crate={x:q.x,z:q.z}
          if(q.room===roomOf(s.home)||Math.hypot(q.x-h.x,q.z-h.z)<=J.home){
            took(s,q)
            for(const m of mine)if(m.room===q.room&&Math.hypot(m.x-q.x,m.z-q.z)<=J.help)took(s,m)
            over(s,'won',now);out.push({id,run:s,won:{who:[...s.who],d:spots[s.spot].d}});continue
          }
        }else if(phase(s)==='guards'&&now>=s.fires){
          s.fires=now+J.fire.gap
          for(const shot of targets(s,mine,now))out.push({id,shot})
        }
      }
      return out
    },
    end(id){runs.delete(id)},
    rested:id=>rest.delete(id),
    prune(now){for(const [id,t] of rest)if(t<now)rest.delete(id)}
  }
}
