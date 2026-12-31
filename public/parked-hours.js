// B1693: the cars of the car parks come and go with the hour (parked-hours-rules.js). A tile is built with the cars of
// the hour; when the clock turns, each car that should have come or gone does so once it is behind the camera's back
// (unseen()), so nothing pops in the picture. A tile built again keeps the cars it had.
import {G,net,town,p,w,camera,onFrame,testApi,seldom,inTime} from './game.js'
import {T} from './prims-art.js'
import {cityMinutes} from './clock.js'
import {weekday} from './piro-rules.js'
import {weekendDay} from './daypart-rules.js'
import {there,unseen,hourOf} from './parked-hours-rules.js'
import {seat,shift} from './parked-cars.js'

// G.minutes is 0 until the first frame has run.
const now=()=>hourOf((G.clock??G.minutes)||(net?cityMinutes(net.now(),net.epoch):720),!!net&&weekendDay(weekday(net.now(),net.epoch)))
const key=q=>q.x+','+q.z
// Which cars of a tile are away, for the build that takes its place.
export const stood=t=>t.bays&&new Map(t.bays.map(q=>[key(q),q.off]))
// Whether a car belongs in its bay at this hour. One that is away does not come where somebody has left another.
function wanted(t){
  const at=now(),left=Object.entries(net?.state||{}).filter(([k,v])=>k.startsWith('ride:')&&v&&!v.owner&&Math.abs(v.x-t.x)<155&&Math.abs(v.z-t.z)<155).map(([,v])=>v)
  return q=>q.held||there(q,at)&&!(q.off!==false&&left.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<2.6))
}
// Marks the cars of a tile being built that are away (off), before they are drawn (parked-cars.js standing()).
export function settle(t,list){
  const want=wanted(t)
  for(const q of list)if(q.use){q.off=t.stood?.get(key(q))??!want(q);t.bays.push(q)}
  return list
}
// Twice a second: when the hour has turned, who should come or go, and then those of them nobody is looking at.
let next=0
const way=new T.Vector3()
onFrame(199.6,()=>{
  if(!town||w.game||p.room!=='city')return seldom
  if(performance.now()<next)return inTime((next-performance.now())/1000)
  next=performance.now()+500
  const at=now();camera.getWorldDirection(way)
  for(const t of town.tiles.values()){
    if(!t.built||!t.bays?.length)continue
    if(t.baysAt!==at){const want=wanted(t);t.due=t.bays.filter(q=>q.off===want(q));t.baysAt=at}
    if(!t.due.length)continue
    const meshes=new Set()
    t.due=t.due.filter(q=>{
      if(q.ride||!unseen(q,camera.position,way,p))return true
      shift(t,q);meshes.add(q.mesh)
    })
    meshes.forEach(seat)
  }
})
testApi({bays:()=>[...town.tiles.values()].flatMap(t=>(t.bays||[]).map(({x,z,type,color,use,rank,off})=>({x,z,type,color,use,rank,off})))})
