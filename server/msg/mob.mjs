// B880: {mob:{hit:{i,k}}} on a lad (0..5) or Don Kilu (6), judged from this player's own snapshot (server/mob.mjs);
// an error goes only to the sender and a refused "too soon" not at all. A test server also takes
// {mob:{test:'start'|'down'|'timeout'}} and {mob:{test:{hit:n,i}}}.
export const mobField={
  mob(m,{s,p,now,w}){
    const o=m.mob,{gang,testClock}=w
    if(!o||typeof o!=='object'||!gang||p.room!=='city')return
    if(o.hit&&typeof o.hit==='object'){
      const r=gang.hit(p,o.hit.i,o.hit.k,now)
      if(typeof r==='string'&&r!=='Too soon')w.send(s,{mob:{error:r}})
    }else if(testClock&&o.test==='start')w.all({mob:gang.start(now)})
    else if(testClock&&o.test==='down')gang.down(p,now)
    else if(testClock&&o.test==='timeout')gang.timeout(now)
    else if(testClock&&Number.isFinite(o.test?.hit)&&Number.isInteger(o.test.i))gang.damage(p,o.test.i,Math.min(5000,o.test.hit),now)
  }
}
