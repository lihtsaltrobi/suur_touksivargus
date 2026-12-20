// B1459, B959: the standing cars (parked-cars.js) near the player get their wheels and lamps, and those beside him
// turn into real ones that can be driven off, shot and rammed. One that somebody has taken stays gone from its place
// for everybody. B1640: the shapes go by the camera: the body a driven car has close by, the wheels and lamps as far as
// a car is still big in the picture. The cars on a car park deck (landmark.js, t.decked) take the shapes too, but
// are never driven off. B1647: the shapes cross-fade into each other over a band (parked-rules.js layers) as the camera
// moves, instead of swapping in one frame.
import {G,net,town,p,w,camera,renderer,onFrame,onSetup,testApi} from './game.js'
import {show,closeUps,wholeShape} from './parked-cars.js'
import {swap,real,leave,layers} from './parked-rules.js'
import {range,SPECS} from './lod-rules.js'

// How many cars of a style the close meshes hold, and the whole ones.
const most=320,mostWhole=160
let close=null,whole=null,next=0,drawn=[],seenAt=null,over=new Set()
const every=[]
onSetup(()=>{close=closeUps(town.root,most);whole=closeUps(town.root,mostWhole,wholeShape,'Pargitud autod terved')})
const drop=(list,v)=>{const i=list.indexOf(v);if(i>=0)list.splice(i,1)}
function turn(t,q,to){
  const solid=s=>s==='far'||s==='near'||s==='whole'
  if(q.slab&&solid(q.is)!==solid(to)){if(solid(to))t.props.push(q.slab);else drop(t.props,q.slab);t.props.version=(t.props.version||0)+1}
  if(q.ride){drop(t.rides,q.ride);q.ride=null}
  if(to==='real')t.rides.push(q.ride={id:q.id,type:q.type,color:q.color,x:q.x,z:q.z,a:q.a})
  q.is=to
}
// The nearest first when a style has more than the meshes hold.
function nearest(list,room){
  const counts={}
  for(const q of list)counts[q.type]=(counts[q.type]||0)+1
  if(Object.values(counts).some(n=>n>room))list.sort((a,b)=>a.seen-b.seen)
  return list
}
// Five times a second by the real clock (it also runs while the DEBUG freeze stops the game's), at once when the
// camera jumps (a cut, the free camera), and B1647 each metre it moves, so the cross-fades go with it.
onFrame(199.7,()=>{
  if(!town||w.game||p.room!=='city')return
  const now=performance.now(),cx=camera.position.x,cz=camera.position.z,moved=seenAt?Math.hypot(cx-seenAt.x,cz-seenAt.z):1e9
  if(moved<1&&now<next)return
  next=now+200;seenAt={x:cx,z:cz}
  const tall=renderer.domElement.height,upTo=range('parked',G.quality,tall,camera.fov),wholeTo=range('whole',G.quality,tall,camera.fov)
  const out=Math.max(leave(upTo),upTo+SPECS.parked.band/2),list=[],closest=[]
  every.length=0
  for(const t of town.tiles.values()){
    if(!t.standing?.length&&!t.decked?.length)continue
    const by=Math.max(Math.abs(t.x-p.x),Math.abs(t.z-p.z))<150+real[1],seen=Math.max(Math.abs(t.x-cx),Math.abs(t.z-cz))<150+out
    for(const set of [t.standing,t.decked])if(set)for(const q of set){
      q.is||='far'
      q.seen=seen?Math.hypot(q.x-cx,q.z-cz):1e9
      const deck=set===t.decked
      const to=swap(q.is,by&&!deck?Math.hypot(q.x-p.x,q.z-p.z):1e9,!deck&&(!!net.state['ride:'+q.id]||G.rideId===q.id),q.seen,upTo,wholeTo)
      if(to!==q.is)turn(t,q,to)
      const L=q.layers=to==='real'||to==='taken'?null:layers(q.seen,upTo,wholeTo)
      if(L?.whole!==undefined)closest.push(q)
      if(L?.near!==undefined)list.push(q)
      every.push(q)
    }
  }
  const all=[]
  for(const q of closest)all.push(q,q.layers.whole,q.layers.near)
  for(const q of list)if(q.layers.whole===undefined)all.push(q,undefined,q.layers.near)
  if(all.length!==drawn.length||all.some((v,i)=>v!==drawn[i])){
    // What the whole meshes have no room for takes the close shape, all of it; what those have none for the plain one.
    const more=new Set(whole.fill(nearest(closest,mostWhole),q=>q.layers.whole))
    over=new Set(close.fill(nearest([...more,...list.filter(q=>!more.has(q))],most),q=>more.has(q)?0:q.layers.near))
    drawn=all
  }
  // The plain shape in the tile's mesh: where the layers say, or all of it for a car the close meshes have no room for.
  for(const q of every){
    const on=!!q.layers&&(q.layers.far!==undefined||over.has(q)),v=on&&!over.has(q)?q.layers.far:0
    if((q.farOn??true)!==on||(q.farV??0)!==v){show(q,on,v);q.farOn=on;q.farV=v}
  }
})
testApi({standing:()=>[...town.tiles.values()].flatMap(t=>[...t.standing||[],...t.decked||[]]).map(({id,type,color,x,y,z,a,is})=>({id,type,color,x,y,z,a,is}))})
