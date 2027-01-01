// B1997: what stands or lies about and may tumble when something hits it: the things of the street (things.js) and the parked
// scooters and bicycles (rides.js). Each of them tells here what it has near a place; settle() of topple-rules.js works
// out the tumble once, on the page that saw the hit: `begin` of each body that starts to move plays its way while it is worked
// out (B1982: topple-steps.js), and `done`, a moment later, shares it.
import {settle,limits,body,strike,forms} from './topple-rules.js'
import {tumbles} from './topple-steps.js'
import {inside} from './city.js'
import {normalAt} from './crash.js'
import {load} from './phys.js'
import {falls} from './fall-core.js'
import {surfaceAt} from './surface.js'
import {air} from './wind-rules.js'
import {G,town,onFrame,onUi,testApi,seldom} from './game.js'

const sources=[],most=24
// B2327: the compiled physics works the falls out as soon as it is here (some seconds into the game); ?phys=0 keeps the rules of topple-rules.js.
let phys=null,asked=new URLSearchParams(location.search).get('phys')==='0'
// B2357: the ground a thing falls on is the bottom of the water, and the water carries it (the core's own; an older one has none: then the water is ground).
const floorAt=(x,z,y)=>{const h=town.height(x,z,y),w=town.waterUnder(x,z);return w&&h<w.level+.05?Math.min(h,w.bed):h},waterAt=(x,z)=>town.waterUnder(x,z)
// Where a thing that lies with its middle at `at`, `low` over its lowest point, floats: the height of the surface there, else null.
export const floats=(at,low)=>{const w=town.waterUnder(at.x,at.z);return w&&at.y-low>w.bed+.05&&at.y-low<w.level&&at.y+low>w.level-.3?w.level:null}
// Whether it lies on the bottom, out of reach.
export const drowned=(x,y,z)=>{const w=town.waterUnder(x,z);return !!w&&y<w.level-.4}
// How much the ground there holds what slides on it (surface-rules.js under()).
const holding={ice:.08,snow:.3,slush:.42,wet:.45,gravel:.55,dirt:.6},rubAt=(x,z)=>holding[surfaceAt(x,town.height(x,z),z)]??1
export const ready=()=>!!phys,swims=()=>!!phys?.swims
// fill(list,x,z,far): puts the bodies within far metres of x,z that can be met into list; each has begin(way,at), done() and ref:
// whatever its solids among the walls stand for.
export const meetable=fill=>sources.push(fill)
export const last={ms:0,first:0,longest:0,steps:0,moved:0,time:0}
const all=tumbles(),heights=new Map();let heightsTill=0 // the ground of the places where something fell lately
const go=onFrame(205.5,()=>{if(!all.jobs.length)return seldom;last.longest=Math.max(last.longest,all.run(G.elapsed,Math.max(1.5,Math.min(5,13-(G.worked??13)))))})
// Sends the moving bodies off; not: the thing or ride they come from, whose own solids are gone. others: whether what they
// push moves too on this page. Calls then() with every body moved when all is known.
export function tumble(moving,not,then,{keys,others=true,far=limits.reach+2}={}){
  if(!moving.length)return then([])
  const began=performance.now(),[x,,z]=moving[0].p,met=[]
  for(const fill of sources)fill(met,x,z,far)
  const near=met.filter(b=>b.ref!==not&&!moving.some(o=>o===b||o.own&&o.own===b.own||o.ref?.ride&&o.ref.ride===b.ref?.ride))
  if(near.length>most){near.sort((a,b)=>Math.hypot(a.p[0]-x,a.p[2]-z)-Math.hypot(b.p[0]-x,b.p[2]-z));near.length=most}
  const own=new Set([not,...near.map(b=>b.ref)]),low=moving[0].p[1]-6
  const walls=[],lists=[G.walls]
  for(const t of town.tiles.values())if(t.props&&Math.abs(t.x-x)<150+far&&Math.abs(t.z-z)<150+far)lists.push(t.props)
  for(const list of lists)for(const b of list){
    if(b.h<low||b.thing&&own.has(b.thing))continue
    if(b.line?b.minX<x+far&&b.maxX>x-far&&b.minZ<z+far&&b.maxZ>z-far:Math.abs(b.x-x)<far+b.w+b.d&&Math.abs(b.z-z)<far+b.w+b.d)walls.push(b)
  }
  last.longest=0;const wind=.25*Math.min(1.5,G.wind||0)
  if(G.elapsed>heightsTill)heights.clear();heightsTill=G.elapsed+15
  all.start([...moving,...near],{height:phys?.swims?floorAt:(x,z,y)=>town.height(x,z,y),water:phys?.swims?waterAt:null,drift:[air.x*wind,air.z*wind],walls,inside,normalAt,keys,phys,rubAt,cache:heights},G.elapsed,{not,
    begin(b,at){if(others||moving.includes(b))b.begin(b.live,at)},
    end(moved,job){Object.assign(last,{ms:job.ms,steps:job.n,moved:moved.length,time:job.t});then(others?moved:moved.filter(b=>moving.includes(b)))}
  })
  last.first=performance.now()-began;go()
}
// The first tumbles of a page would take ten times as long as later ones, until the browser has compiled them, in the very
// moment of the hit: so a few that nobody sees are worked out, one a frame behind the loading screen (B1674: in play each
// of them made one picture up to 17 ms longer), and what is left of them soon after.
let warm=8,next=8
onUi(142,()=>{
  if(!asked&&G.begun&&G.elapsed>6){asked=true;load().then(l=>{if(l){phys=falls.phys=l;warm=3;next=0}})}
  if(!warm||G.begun&&G.elapsed<next||!town.tiles.size)return
  warm--;next=G.elapsed+.5
  const at=i=>[0,forms.cone.com,-i*.4],cones=[0,1,2,3].map(i=>body({kind:'cone',form:forms.cone,at:at(i)}))
  strike(cones[0],warm*.1,6,.3,0,warm/8)
  const env={height:()=>0,inside,normalAt,phys}
  if(G.begun){all.start(cones,env,G.elapsed);go()}else settle(cones,env)
})
testApi({topple:{last,get phys(){return phys?.kind??null},jobs:all.jobs,get warm(){return warm}}})
