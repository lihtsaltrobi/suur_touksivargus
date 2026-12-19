import {mob,fresh,hit,damage,settle,targets,view,nextStart,runningSince,lads,who} from '../public/mob-rules.js'

// B880: the shared run of the masked gang. The server owns the HP, the hits, their shots and the ending; tick()
// returns the messages for everyone. It also remembers whose identity each name that hit belongs to (never sent),
// so the shares can be paid into the right purses. Nothing is stored: a restart lets them go early.
export function mobRun(now=Date.now()){
  let s=null,dirty=false,next=nextStart(now),owners=new Map()
  const since=runningSince(now);if(since!=null)next=since
  const start=t=>{s=fresh(t,t);owners=new Map();dirty=false;return {start:view(s)}}
  const mark=(q,r)=>{if(typeof r==='number'&&r){dirty=true;if(q.uid)owners.set(who(q.name),q.uid)}return r}
  return {
    get state(){return s},
    view:()=>view(s),
    next:()=>next,
    start,
    hit(q,i,kind,t){return mark(q,hit(s,q,i,kind,t))},
    // Test hooks: damage without the checks, all lads down, out of time.
    damage(q,i,n,t){return mark(q,damage(s,q.name,i,n,t))},
    down(q,t){if(s)for(let i=0;i<lads.length;i++)if(s.lads[i]>0)this.damage(q,i,s.lads[i],t)},
    timeout(t){if(s&&!s.result){s.end=t;dirty=true}},
    // The identity each share goes to: {uid: euros}.
    payouts(){const out={};for(const [k,n] of Object.entries(s?.rewards||{})){const uid=owners.get(k);if(uid&&n>0)out[uid]=(out[uid]||0)+n}return out},
    // Twice a second: start on schedule, shoot, end on time or HP, gone after the show.
    tick(t,players){
      const out=[]
      if(!s&&t>=next){out.push(start(Math.min(t,next)));next=nextStart(t+1)}
      if(!s)return out
      if(settle(s,t))dirty=true
      if(s.result){
        if(dirty){dirty=false;out.push({view:view(s),ended:true})}
        if(t-s.over>=mob.show){s=null;next=nextStart(t);out.push({idle:true,next})}
        return out
      }
      if(dirty){dirty=false;out.push({view:view(s)})}
      if(t>=s.fires){s.fires=t+mob.fire.gap;for(const shot of targets(s,players,t))out.push({shot})}
      return out
    }
  }
}
