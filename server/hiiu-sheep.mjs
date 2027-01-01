// B2417: the strays of Sääretirp, one flock for everybody (public/hiiu-sheep-rules.js moves them). Five times a second while somebody is near, otherwise they stand still and
// nothing is worked out. In memory: after a restart they are out on the spit again. Who moved them for `share` seconds has helped and is paid once the gate is shut.
import * as R from '../public/hiiu-sheep-rules.js'

// players(): of the city; near(r, o): said to all within r of the spit; done(helpers, ms, now): the gate is shut.
export function sheepFold({players,near=()=>{},done=()=>{},random=Math.random}){
  let sheep=R.flock(random),began=0,shut=0,last=0,seen=0,n=0,sent='',held=null
  const paces=new Map(),helped=new Map(),people=[]
  const r=v=>Math.round(v*100)/100
  const view=()=>({s:sheep.map(s=>[r(s.x),r(s.z),r(s.a%(2*Math.PI)),r(s.v),s.in?1:0]),shut:!!shut,began})
  function lay(){sheep=R.flock(random);began=shut=0;helped.clear()}
  const far=(p,d)=>Math.hypot(p.x-R.middle[0],p.z-R.middle[1])>d
  function tick(now){
    let any=false;people.length=0
    for(const p of players()){
      if(far(p,R.hear))continue
      any=true;if(p.y>40)continue
      let q=paces.get(p.id);if(!q)paces.set(p.id,q={id:p.id,x:p.x,z:p.z,v:0,ride:false,at:now,p})
      const dt=(now-q.at)/1000;if(dt>.1){const v=Math.hypot(p.x-q.x,p.z-q.z)/dt;q.v=v>60?0:q.v+(v-q.v)*.7;q.x=p.x;q.z=p.z;q.at=now}
      q.p=p;q.ride=!!p.ride;people.push(q)
    }
    if(!any){
      if(paces.size)paces.clear()
      // Left alone they wander back out; shut in, the gate is found open again.
      if(shut?now-shut>R.rest:began&&now-seen>R.left_)lay()
      last=0;return false
    }
    seen=now
    if(shut&&now-shut>R.rest&&!people.some(q=>sheep.some(s=>Math.hypot(s.x-q.x,s.z-q.z)<110))){lay();near(R.hear,{lambad:{...view(),again:true}})}
    const dt=last?Math.min(.4,(now-last)/1000):.2;last=now
    const was=R.inside(sheep),moved=R.step(sheep,held||people,dt,random)
    if(!shut&&moved.size){
      if(!began){began=now;near(R.hear,{lambad:{...view(),start:true}})}
      for(const [id] of moved){const q=paces.get(id);if(!q)continue;const h=helped.get(q.p.uid||id)||{t:0};h.t+=dt;h.p=q.p;helped.set(q.p.uid||id,h)}
    }
    const is=R.inside(sheep);if(is>was&&is<R.many)near(R.hear,{lambad:{in:is}})
    if(is===R.many&&!shut){shut=now;const ms=now-began,who=[...helped.values()].filter(h=>h.t>=R.share&&!far(h.p,R.hear)).map(h=>h.p);near(R.hear,{lambad:{...view(),done:{ms,who:who.map(p=>String(p.name||'Mängija').slice(0,24))}}});done(who,ms,now)}
    // Every second step to the pages, and one now and then when nothing moves.
    if(++n%2===0){const v=view(),s=JSON.stringify(v.s);if(s!==sent||n%20===0){sent=s;near(R.hear,{lambad:v})}}
    return true
  }
  return {tick,view,lay,
    get state(){return {sheep,began,shut,helped}},
    // For a check: each sheep to [x, z], or the whole flock as it was found.
    wish(o){if(o.lay)lay();if(Array.isArray(o.at))o.at.forEach(([x,z],i)=>{const s=sheep[i];if(s&&Number.isFinite(x)&&Number.isFinite(z)){s.x=x;s.z=z;s.in=false;s.panic=s.hurry=0}})}}
}
