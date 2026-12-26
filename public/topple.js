// B1997: what stands or lies about and may tumble when something hits it: the things of the street (things.js) and the parked
// scooters and bicycles (rides.js). Each of them tells here what it has near a place; settle() of topple-rules.js works
// out the tumble once, on the page that saw the hit, and `done` of each body that moved plays and shares its way.
import {settle,limits,body,strike,forms} from './topple-rules.js'
import {inside} from './city.js'
import {normalAt} from './crash.js'
import {G,town,onUi,testApi} from './game.js'

const sources=[],most=24
// fill(list,x,z,far): puts the bodies within far metres of x,z that can be met into list; each has done(code,way) and skips:
// the solids that stand for it among the walls.
export const meetable=fill=>sources.push(fill)
export const last={ms:0,steps:0,moved:0,time:0}
// Sends the moving bodies off; not: the thing or ride they come from, whose own solids are gone. Calls done() of every body moved.
export function tumble(moving,not=null,keys){
  if(!moving.length)return []
  const began=performance.now(),[x,,z]=moving[0].p,far=limits.reach+2,met=[]
  for(const fill of sources)fill(met,x,z,far)
  const near=met.filter(b=>b.ref!==not&&!moving.some(o=>o===b||o.ref?.ride&&o.ref.ride===b.ref?.ride))
  if(near.length>most){near.sort((a,b)=>Math.hypot(a.p[0]-x,a.p[2]-z)-Math.hypot(b.p[0]-x,b.p[2]-z));near.length=most}
  const own=new Set([not,...near.map(b=>b.ref)]),low=moving[0].p[1]-6
  const walls=[],lists=[G.walls]
  for(const t of town.tiles.values())if(t.props&&Math.abs(t.x-x)<150+far&&Math.abs(t.z-z)<150+far)lists.push(t.props)
  for(const list of lists)for(const b of list){
    if(b.h<low||b.thing&&own.has(b.thing))continue
    if(b.line?b.minX<x+far&&b.maxX>x-far&&b.minZ<z+far&&b.maxZ>z-far:Math.abs(b.x-x)<far+b.w+b.d&&Math.abs(b.z-z)<far+b.w+b.d)walls.push(b)
  }
  const r=settle([...moving,...near],{height:(x,z,y)=>town.height(x,z,y),walls,inside,normalAt,keys})
  Object.assign(last,{ms:performance.now()-began,steps:r.steps,moved:r.moved.length,time:r.time})
  return r.moved
}
// The first tumbles of a page would take ten times as long as later ones, until the browser has compiled them, in the very
// moment of the hit: so a few that nobody sees are worked out, one a frame behind the loading screen (B1674: in play each
// of them made one picture up to 17 ms longer), and what is left of them soon after.
let warm=8,next=8
onUi(142,()=>{
  if(!warm||G.begun&&G.elapsed<next||!town.tiles.size)return
  warm--;next=G.elapsed+.5
  const at=i=>[0,forms.cone.com,-i*.4],all=[0,1,2,3].map(i=>body({kind:'cone',form:forms.cone,at:at(i)}))
  strike(all[0],warm*.1,6,.3,0,warm/8);settle(all,{height:()=>0,inside,normalAt})
})
testApi({topple:{last,get warm(){return warm}}})
