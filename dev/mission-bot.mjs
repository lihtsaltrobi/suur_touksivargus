// B2011: somebody who plays a mission by the server's own words only: for the tests (tests/mission-world.mjs), the load
// (dev/mission-load.mjs) and the socket players of dev/mission.mjs. No knowledge of a mission beyond its definition.
import {missionOf} from '../public/missions.js'
import {states} from '../public/mind-rules.js'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const turn=(l,m)=>l.length?l[(m-1)%l.length]:null
// v: the mission's view, m: my number, me: {x,z}, mates: Map m -> {x,z}. Out: {to?: {x,z}, near?: metres that will do, act?}
// B2012: foes: Map number -> {x,z,st} from the server's word about the opponents (hear); route(a,b): the next corner round a
// house on the way from a to b. ride in the answer: they go by car.
export function hear(foes,o){if(o.all||foes.k!==o.k)foes.clear();foes.k=o.k;for(const [i,st,x,z,a,,,more] of o.c)foes.set(i,{x,z,a,st:states[st],more})}
// The next corner on the way from a to b over the server's own ground (mind-ground.mjs): along the streets when it is far.
export function router(g,refill){
  let plan=null
  return (a,b)=>{
    refill()
    if(gap(a,b)>90){
      if(!plan||gap(plan.b,b)>2||!plan.l.length)plan={b:{...b},l:g.drive(a,b)?.slice(1)||[]}
      while(plan.l.length&&gap(a,{x:plan.l[0][0],z:plan.l[0][1]})<1)plan.l.shift()
      if(plan.l.length)b={x:plan.l[0][0],z:plan.l[0][1]}
    }
    const w=g.way(a,b);return w?{x:w[0][0],z:w[0][1]}:b
  }
}
export function next(v,m,me,mates,now,foes=new Map(),route=(a,b)=>b){
  const n=play(v,m,me,mates,now,foes)
  if(n.to&&gap(n.to,me)>(n.near||.5)){const c=route(me,n.to);if(c&&gap(c,n.to)>.3)return {...n,to:c,near:.3}}
  return n
}
function play(v,m,me,mates,now,foes){
  const mine=v?.who.find(q=>q.m===m)
  if(!v||v.result||!v.s||!mine?.in||mine.down)return {}
  const d=missionOf(v.id).steps[v.step].do[v.part],s=v.s,say=(o,i)=>({run:v.run,step:v.step,part:v.part,...o,...i===undefined?{}:{i}})
  const lies=v.who.find(q=>q.down&&(!q.help||q.help.by===m)&&mates.get(q.m))
  if(lies&&d.kind!=='escape'&&d.kind!=='chase'){const o=mates.get(lies.m);return {to:o,near:1.5,...gap(me,o)<2&&!lies.help&&{act:say({help:lies.m})}}}
  const go=(o,near=.5)=>({to:o,near})
  if(d.kind==='reach')return go(d.at,d.r*.5)
  if(d.kind==='choose')return s.votes[m]===undefined?{act:say({do:'choose'},m%d.options.length)}:{}
  if(d.kind==='carry'){
    if(s.items.some(t=>t[2]===m))return go(d.to,1)
    const t=turn(s.items.map(([x,z,by,home],i)=>by||home?null:{x,z,i}).filter(Boolean),m)
    return t?{...go(t),...gap(me,t)<2.5&&{act:say({do:'take'},t.i)}}:{}
  }
  if(d.kind==='use'){
    const own=s.spots.findIndex(t=>t[0]===m)
    if(own>=0)return go(d.spots[own])
    const t=turn(s.spots.map(([by,,done],i)=>by||done?null:{...d.spots[i],i}).filter(Boolean),m)
    return t?{...go(t),...gap(me,t)<2&&{act:say({do:'use'},t.i)}}:{}
  }
  if(d.kind==='hold')return go(turn(s.ms.map((ms,i)=>ms<s.full&&d.spots[i]).filter(Boolean),m)||me,1)
  if(d.kind==='wave'){
    const i=turn(s.hp.map((h,i)=>h>0?i:-1).filter(i=>i>=0),m)
    return i==null?{}:{...go(d.at,20),...gap(me,d.at)<40&&{act:say({do:'hit',k:'shot'},i)}}
  }
  if(d.kind==='fight'){ // at the nearest one, a shot from where they stand or the fists
    const l=[...foes].filter(([i])=>i<100&&s.hp[i]>0).map(([i,f])=>({...f,i})).sort((a,b)=>gap(a,me)-gap(b,me)),f=l[m%2&&l[1]&&gap(l[1],me)<20?1:0]
    if(!f)return go(d.at,10)
    return {...go(f,m%2?14:1.6),...gap(f,me)<(m%2?25:3)&&{act:say({do:'hit',k:m%2?'shot':'blow'},f.i)}}
  }
  if(d.kind==='sneak'){ // to the place, wide of who looks this way; from one who chases until they give up
    let x=0,z=0
    const l=gap(d.to,me)||1;x=(d.to.x-me.x)/l;z=(d.to.z-me.z)/l
    const f=[...foes].filter(([i])=>i<100).map(q=>q[1]).sort((a,b)=>gap(a,me)-gap(b,me))[0],k=f?gap(f,me)||1:99
    if(f&&(f.st==='chase'||f.st==='swing')&&k<30)return go({x:me.x+(me.x-f.x)/k*12,z:me.z+(me.z-f.z)/k*12})
    if(k<20&&l>d.to.r){x+=(me.x-f.x)/k*1.1;z+=(me.z-f.z)/k*1.1;const u=Math.hypot(x,z)||1;return go({x:me.x+x/u*4+z/u*1.5,z:me.z+z/u*4-x/u*1.5})}
    return go(d.to,1)
  }
  if(d.kind==='chase')return {...go(d.to||{x:me.x+40,z:me.z}),ride:true}
  if(d.kind==='escape'){
    const f=s.foes.map(([x,z])=>({x,z})).sort((a,b)=>gap(a,me)-gap(b,me))[0],l=gap(f,me)||1
    return go({x:me.x+(me.x-f.x)/l*20,z:me.z+(me.z-f.z)/l*20})
  }
  return {}
}
