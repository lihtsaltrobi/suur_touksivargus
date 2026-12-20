// B1459, B959: the standing cars (parked-cars.js) near the player get their wheels and lamps, and those beside him
// turn into real ones that can be driven off, shot and rammed. One that somebody has taken stays gone from its place
// for everybody. B1640: the wheels and lamps go by the camera, as far as a car is still big in the picture.
import {G,net,town,p,w,camera,renderer,onFrame,onSetup,testApi} from './game.js'
import {show,closeUps} from './parked-cars.js'
import {swap,real,leave} from './parked-rules.js'
import {range} from './lod-rules.js'

// How many cars of a style the close meshes hold.
const most=320
let close=null,next=0,drawn=[],seenAt=null
onSetup(()=>{close=closeUps(town.root,most)})
const drop=(list,v)=>{const i=list.indexOf(v);if(i>=0)list.splice(i,1)}
function turn(t,q,to){
  const solid=s=>s==='far'||s==='near'
  if((q.is==='far')!==(to==='far'))show(q,to==='far')
  if(solid(q.is)!==solid(to)){if(solid(to))t.props.push(q.slab);else drop(t.props,q.slab);t.props.version=(t.props.version||0)+1}
  if(q.ride){drop(t.rides,q.ride);q.ride=null}
  if(to==='real')t.rides.push(q.ride={id:q.id,type:q.type,color:q.color,x:q.x,z:q.z,a:q.a})
  q.is=to
}
// Five times a second, and at once when the camera jumps (a cut, the free camera; also while the clock is stopped).
onFrame(199.7,()=>{
  if(!town||w.game||p.room!=='city')return
  const cx=camera.position.x,cz=camera.position.z,jumped=!seenAt||Math.hypot(cx-seenAt.x,cz-seenAt.z)>8
  if(!jumped&&G.elapsed<next&&next-G.elapsed<1)return
  next=G.elapsed+.2;seenAt={x:cx,z:cz}
  const upTo=range('parked',G.quality,renderer.domElement.height,camera.fov),out=leave(upTo),list=[]
  for(const t of town.tiles.values()){
    if(!t.standing?.length)continue
    const by=Math.max(Math.abs(t.x-p.x),Math.abs(t.z-p.z))<150+real[1],seen=Math.max(Math.abs(t.x-cx),Math.abs(t.z-cz))<150+out
    for(const q of t.standing){
      q.is||='far'
      q.seen=seen?Math.hypot(q.x-cx,q.z-cz):1e9
      const to=swap(q.is,by?Math.hypot(q.x-p.x,q.z-p.z):1e9,!!net.state['ride:'+q.id]||G.rideId===q.id,q.seen,upTo)
      if(to!==q.is)turn(t,q,to)
      if(to==='near')list.push(q)
    }
  }
  // More of a style than the close meshes hold: the nearest get them.
  const counts={}
  for(const q of list)counts[q.type]=(counts[q.type]||0)+1
  if(Object.values(counts).some(n=>n>most))list.sort((a,b)=>a.seen-b.seen)
  if(list.length!==drawn.length||list.some((q,i)=>q!==drawn[i])){
    // What the close meshes have no room for stays a plain shape; one they hold again leaves it.
    const over=new Set(close.fill(list))
    for(const q of list)show(q,over.has(q))
    drawn=list
  }
})
testApi({standing:()=>[...town.tiles.values()].flatMap(t=>t.standing||[]).map(({id,type,color,x,y,z,a,is})=>({id,type,color,x,y,z,a,is}))})
