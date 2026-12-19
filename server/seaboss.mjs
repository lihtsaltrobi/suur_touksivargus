import {boss,fresh,hit,damage,settle,targets,view,nextStart,runningSince,bossAt,byId} from '../public/seaboss-rules.js'

// B890: the shared sea-boss run. The server owns his HP, the hits, his cannon and the ending;
// tick() returns the messages for everyone. B1622: the hits are kept by identity (seaboss-rules.js hitter) and
// shares() gives each identity's share for its own tabs. Nothing is stored: a restart lets him go early.
export function seaBoss(now=Date.now()){
  let s=null,dirty=false,next=nextStart(now)
  // Started a run late (a server restart mid-run): join it with full HP.
  const since=runningSince(now);if(since!=null)next=since
  const start=t=>{s=fresh(t,t);s.shots=t+boss.shot.gap;dirty=false;return {start:view(s)}}
  return {
    get state(){return s},
    view:()=>view(s),
    next:()=>next,
    start,
    hit(q,kind,t){const r=hit(s,q,kind,t);if(typeof r==='number'&&r)dirty=true;return r},
    damage(q,n,t){const r=damage(s,q,n,t);if(r)dirty=true;return r},
    // The ended run's shares by identity: {uid: euros}.
    shares:()=>s?byId(s):{},
    timeout(t){if(s&&!s.result){s.end=t;dirty=true}},
    // Shots now at these players (all: the test hook, regardless of boats and range).
    fire(players,t,all=false){
      const at=bossAt(s.start,t)
      return targets(s,players,t,all).map(q=>({to:q.id,from:{x:at.x,z:at.z},x:q.x,z:q.z,at:t,land:t+boss.shot.flight}))
    },
    // Once a quarter second: start on schedule, end on time or HP, back to prison after the show.
    tick(t,players){
      const out=[]
      if(!s&&t>=next){out.push(start(Math.min(t,next)));next=nextStart(t+1)}
      if(!s)return out
      if(settle(s,t))dirty=true
      if(s.result){
        if(dirty){dirty=false;out.push({view:view(s)})}
        if(t-s.over>=boss.show){s=null;next=nextStart(t);out.push({idle:true,next})}
        return out
      }
      if(dirty){dirty=false;out.push({view:view(s)})}
      if(t>=s.shots){s.shots=t+boss.shot.gap;for(const shot of this.fire(players,t))out.push({shot})}
      return out
    }
  }
}
