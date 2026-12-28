// B2139: the one rule for where nothing of the street may stand: in the way of a tram or a train (track-way-rules.js), on a
// pedestrian crossing, and on the platform between a stop's pole and what one gets on. Whoever puts something by a street
// asks inTheWay() here; kept() and clearVerge() (clearings.js) do so for all that ask them. All of it is worked out from the
// tile's own map, so it is the same for every player, on the page and in a tile worker.
import {laying,nearest} from './track-way-rules.js'
import {railHeight,terrain,tramHeight} from './streets.js'
import {finish} from './build-steps.js'
import {stopSpot,pole,glass} from './stop-spots.js'
import {toWorld} from './props-rules.js'
import {distance} from './shapes.js'
import {stub} from './loco-stub.js'

const none=[],known=new WeakMap(),OVER=2.5,UNDER=6.5 // metres a street passes over a track, and one under it, where a lamp's head stays below its cars
const fresh=(q,t)=>q&&q.trams===t.trams&&q.driven===t.driven
// The strips of a tile's tracks, once; the tile's build does it in steps beforehand (city.js).
export function* prepareTracks(t){
  const {rails=none,trams=none,driven=null}=t
  if(!rails.length&&!trams.length&&!driven||fresh(known.get(rails),t))return
  known.set(rails,{trams:t.trams,driven:t.driven,way:yield* laying({x:t.x||0,z:t.z||0,rails:rails.filter(l=>!stub(l)),trams,driven})})
}
function wayOf(t){
  const {rails=none,trams=none}=t
  if(!rails.length&&!trams.length&&!t.driven)return null
  let q=known.get(rails)
  if(!fresh(q,t)){finish(prepareTracks(t));q=known.get(rails)}
  return q.way
}
// The track whose strip x, z is in, or less than r metres from: {gap, piece, nx, nz}, or null. y: the height it stands at,
// where that is not the ground's: a post on a viaduct over a railway is in nobody's way, nor one on the street under a
// railway bridge.
export function trackAt(t,x,z,r=.1,y){
  const way=wayOf(t)
  if(!way)return null
  if(!t.grid||!t.grades?.length)return nearest(way,x,z,r)
  let at=y
  return nearest(way,x,z,r,({kind})=>{
    at??=t.height?t.height(x,z):terrain(t,x,z)
    const up=(kind==='tram'?tramHeight(t,x,z):railHeight(t,x,z)??terrain(t,x,z))-at
    return up>-OVER&&up<UNDER
  })
}
export const onTrack=(t,x,z,r,y)=>!!trackAt(t,x,z,r,y)
// A crossing with the step at each kerb where people wait (crossings-rules.js walkOf).
const STEP=1.4
export function onCrossing(t,x,z,r=.1){
  const list=t.crossWalks
  if(list)for(let i=0;i<list.length;i++){
    const w=list[i],dx=x-w.x,dz=z-w.z
    if(Math.abs(dx*w.dx+dz*w.dz)<w.half+r&&Math.abs(dz*w.dx-dx*w.dz)<w.hw+STEP+r)return true
  }
  return false
}
// Where the pole of a stop stands ({x, z, a, …, shelter}, stop-spots.js stopSpot): where that is in the way of a tram or a
// train, some metres along the street, else beside the track, facing it, else as it is and without a pole (buses.js). A
// shelter only where all of it is clear. By the map's streets and tracks alone, whatever of the tile stands already.
const stops=new WeakMap()
const roof=[...glass,[-1.65,-.3],[1.65,-.3],[1.65,-1.82],[-1.65,-1.1],[1.65,-1.1]]
const clearOf=(t,q,points)=>points.every(([u,v])=>{const p=toWorld(q.x,q.z,q.a,u,v);return !onTrack(t,p.x,p.z,.25)})
function placed(t,stop){
  const q=stopSpot(t,stop),mapped=!!stop[4],post=[...pole,[-.8,.2],[.8,.2]],all=[...post,...roof],street=(x,z)=>t.ways.some(w=>w.width>=4&&distance(w.line,x,z,w.width/2+1)<w.width/2+.5)
  if(clearOf(t,q,mapped?all:post))return {...q,shelter:mapped}
  const tries=[],{dir}=q
  if(dir)for(const on of [0,3,-3,6,-6,9,-9,12,-12])for(const out of [Math.max(dir.d,dir.width/2+1.3),dir.width/2+1.3])tries.push({...q,x:dir.px+dir.dx*on+q.nx*out,z:dir.pz+dir.dz*on+q.nz*out})
  const by=trackAt(t,q.x,q.z,1)
  if(by)for(const [s,far] of [[1,.6-by.gap],[-1,2*(by.gap+by.piece.r)+.6-by.gap]]){
    const x=q.x+by.nx*far*s,z=q.z+by.nz*far*s
    tries.push({x,z,a:Math.atan2(-by.nx*s,-by.nz*s)})
  }
  for(const points of mapped?[all,post]:[post])for(const p of [q,...tries])if(clearOf(t,p,points)&&(p===q||!street(p.x,p.z)))return {...p,shelter:points===all}
  return {...q,shelter:false}
}
export function stopPlace(t,stop){
  let list=stops.get(t.stops)
  if(!list)stops.set(t.stops,list=new Map())
  if(!list.has(stop))list.set(stop,placed(t,stop))
  return list.get(stop)
}
// The platform of a stop: from its pole to the kerb or the track, as long as a bus.
export const PLATFORM={half:6,from:.4,to:3}
const platforms=new WeakMap()
export function onPlatform(t,x,z,r=.1){
  if(!t.stops?.length||!t.ways)return false
  let list=platforms.get(t.stops)
  if(!list)platforms.set(t.stops,list=t.stops.map(s=>{const {x,z,a}=stopPlace(t,s);return {x,z,c:Math.cos(a),s:Math.sin(a)}}))
  for(let i=0;i<list.length;i++){
    const q=list[i],dx=x-q.x,dz=z-q.z
    if(Math.abs(dx*q.c-dz*q.s)>=PLATFORM.half+r)continue
    const v=dz*q.c+dx*q.s
    if(v>PLATFORM.from-r&&v<PLATFORM.to+r)return true
  }
  return false
}
export const inTheWay=(t,x,z,r=.1,y)=>onCrossing(t,x,z,r)||onPlatform(t,x,z,r)||onTrack(t,x,z,r,y)
