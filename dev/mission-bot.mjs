// B2011: somebody who plays a mission by the server's own words only: for the tests (tests/mission-world.mjs), the load
// (dev/mission-load.mjs) and the socket players of dev/mission.mjs. No knowledge of a mission beyond its definition.
import {missionOf} from '../public/missions.js'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const turn=(l,m)=>l.length?l[(m-1)%l.length]:null
// v: the mission's view, m: my number, me: {x,z}, mates: Map m -> {x,z}. Out: {to?: {x,z}, near?: metres that will do, act?}
export function next(v,m,me,mates,now){
  const mine=v?.who.find(q=>q.m===m)
  if(!v||v.result||!v.s||!mine?.in||mine.down)return {}
  const d=missionOf(v.id).steps[v.step].do[v.part],s=v.s,say=(o,i)=>({run:v.run,step:v.step,part:v.part,...o,...i===undefined?{}:{i}})
  const lies=v.who.find(q=>q.down&&(!q.help||q.help.by===m)&&mates.get(q.m))
  if(lies&&d.kind!=='escape'){const o=mates.get(lies.m);return {to:o,near:1.5,...gap(me,o)<2&&!lies.help&&{act:say({help:lies.m})}}}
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
  if(d.kind==='escape'){
    const f=s.foes.map(([x,z])=>({x,z})).sort((a,b)=>gap(a,me)-gap(b,me))[0],l=gap(f,me)||1
    return go({x:me.x+(me.x-f.x)/l*20,z:me.z+(me.z-f.z)/l*20})
  }
  return {}
}
