// B1459, B959: the standing cars (parked-cars.js) near the player get their wheels and lamps, and those beside him
// turn into real ones that can be driven off, shot and rammed. One that somebody has taken stays gone from its place
// for everybody.
import {G,net,town,p,w,onFrame,onSetup,testApi} from './game.js'
import {show,closeUps} from './parked-cars.js'
import {swap,near} from './parked-rules.js'

let close=null,next=0,drawn=[]
onSetup(()=>{close=closeUps(town.root)})
const drop=(list,v)=>{const i=list.indexOf(v);if(i>=0)list.splice(i,1)}
function turn(t,q,to){
  const solid=s=>s==='far'||s==='near'
  if((q.is==='far')!==(to==='far'))show(q,to==='far')
  if(solid(q.is)!==solid(to)){if(solid(to))t.props.push(q.slab);else drop(t.props,q.slab);t.props.version=(t.props.version||0)+1}
  if(q.ride){drop(t.rides,q.ride);q.ride=null}
  if(to==='real')t.rides.push(q.ride={id:q.id,type:q.type,color:q.color,x:q.x,z:q.z,a:q.a})
  q.is=to
}
onFrame(199.7,()=>{
  if(!town||w.game||p.room!=='city'||G.elapsed<next&&next-G.elapsed<1)return
  next=G.elapsed+.2
  const list=[]
  for(const t of town.tiles.values()){
    if(!t.standing?.length)continue
    const by=Math.max(Math.abs(t.x-p.x),Math.abs(t.z-p.z))<150+near[1]
    for(const q of t.standing){
      q.is||='far'
      const to=swap(q.is,by?Math.hypot(q.x-p.x,q.z-p.z):1e9,!!net.state['ride:'+q.id]||G.rideId===q.id)
      if(to!==q.is)turn(t,q,to)
      if(to==='near')list.push(q)
    }
  }
  if(list.length!==drawn.length||list.some((q,i)=>q!==drawn[i])){
    // What the close meshes have no room for stays a plain shape.
    for(const q of close.fill(list))show(q)
    drawn=list
  }
})
testApi({standing:()=>[...town.tiles.values()].flatMap(t=>t.standing||[]).map(({id,type,color,x,y,z,a,is})=>({id,type,color,x,y,z,a,is}))})
