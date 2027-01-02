// B1459, B959: the standing cars (parked-cars.js) near the player get their wheels and lamps, and those beside him
// turn into real ones that can be driven off, shot and rammed. One that somebody has taken stays gone from its place
// for everybody. B1640: the shapes go by the camera: the body a driven car has close by, the wheels and lamps as far as
// a car is still big in the picture. The cars on a car park deck (landmark.js, t.decked) take the shapes too, but
// are never driven off. B1647: the shapes cross-fade into each other instead of swapping in one frame. B1773: for a
// quarter of a second once a car changes (parked-rules.js shapeShare), not over a band of distance.
import {G,net,town,p,w,camera,onFrame,onSetup,testApi} from './game.js'
import {drawnRows} from './quality.js' // B2447
import {show,share,closeUps,wholeShape} from './parked-cars.js'
import {swap,real,leave,fades,shapeShare} from './parked-rules.js'
import {range,SWAP} from './lod-rules.js'
import {parkedRow,keepBusy} from './parked-table.js'
import {counts} from './sport-model.js'
import {sharedKeys} from './shared-list.js'

// How many cars of a style the close meshes hold, and the whole ones.
const most=320,mostWhole=160
let close=null,whole=null,next=0,drawn=[],seenAt=null,over=new Set()
const looked=[],rows=[],places=[],fading=[]
const takenKeys=sharedKeys('ride:p');let taken=null,mine=null,came=0 // B1982: which of them somebody has, and which I ride
// B1732: used again at each look, up to a few thousand entries five times a second and more. Written by number and cut
// to length at the end: a list emptied first loses its room and is grown anew.
let all=[]
const list=[],closest=[]
const fresh=(v,i)=>v!==drawn[i]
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
// B1773: the cross-fades under way (q.was, from q.since on, ms), a frame each: only the shares of these cars change. One
// that has ended draws nothing in its old shape, which the next look below leaves out.
const part=(q,shape,now)=>shapeShare(shape,q.is,q.was,(now-q.since)/1000)
function runFades(now){
  for(let i=fading.length;i--;){
    const q=fading[i],old=q.was
    if(old&&now-q.since<SWAP*1000){draw(q,old,part(q,old,now));draw(q,q.is,part(q,q.is,now));continue}
    if(old){q.was=null;draw(q,old,1);draw(q,q.is,0)}
    fading[i]=fading.at(-1);fading.pop()
  }
}
function draw(q,shape,v){
  if(shape==='whole')whole.share(q,v)
  else if(shape==='near')close.share(q,v)
  else if(shape==='far'&&!q.off&&q.mesh){share(q,v);q.farV=v}
}
// Five times a second by the real clock (it also runs while the DEBUG freeze stops the game's), at once when the
// camera jumps (a cut, the free camera), and B1647 each metre it moves, so the cross-fades go with it.
onFrame(199.7,()=>{
  if(!town||w.game||p.room!=='city')return
  const now=performance.now(),cx=camera.position.x,cz=camera.position.z,moved=seenAt?Math.hypot(cx-seenAt.x,cz-seenAt.z):1e9
  if(fading.length)runFades(now)
  if(moved<1&&now<next)return
  next=now+200;seenAt={x:cx,z:cz}
  const tall=drawnRows(),upTo=range('parked',G.quality,tall,camera.fov),wholeTo=range('whole',G.quality,tall,camera.fov)
  const out=leave(upTo)
  // B1982: a car in its plain shape is left alone while it is out of reach: only its place is read (parked-table.js). When
  // somebody takes one or gives one back, all are asked.
  const keys=takenKeys(net.state),woken=keys!==taken||G.rideId!==mine,reach=(Math.max(upTo,wholeTo)+.01)**2,touch=(real[0]+.01)**2
  taken=keys;mine=G.rideId
  let n=0,near=0,nearest1=0
  for(const t of town.tiles.values()){
    if(!t.standing?.length&&!t.decked?.length)continue
    const by=Math.max(Math.abs(t.x-p.x),Math.abs(t.z-p.z))<150+real[1],seen=Math.max(Math.abs(t.x-cx),Math.abs(t.z-cz))<150+out
    const row=parkedRow(t),{cars,x,z,busy,ground}=row
    if(!woken&&!by&&!seen&&!row.awake)continue
    for(let i=0;i<cars.length;i++){
      const deck=i>=ground
      if(!woken&&!busy[i]&&(!seen||(x[i]-cx)**2+(z[i]-cz)**2>reach)&&(!by||deck||(x[i]-p.x)**2+(z[i]-p.z)**2>touch))continue
      const q=cars[i]
      const known=q.is // none in a tile just built: nothing to fade from
      q.is||='far'
      q.seen=seen?Math.hypot(q.x-cx,q.z-cz):1e9
      const to=swap(q.is,by&&!deck?Math.hypot(q.x-p.x,q.z-p.z):1e9,!deck&&(!!net.state[q.key??='ride:'+q.id]||G.rideId===q.id),q.seen,upTo,wholeTo)
      if(to!==q.is){
        turn(t,q,to)
        if(fades(known,to,moved)){if(!q.was)fading.push(q);q.was=known;q.since=now}else q.was=null
      }
      if(to==='whole'||q.was==='whole')closest[nearest1++]=q
      if(to==='near'||q.was==='near')list[near++]=q
      looked[n]=q;rows[n]=row;places[n++]=i
    }
  }
  looked.length=rows.length=places.length=n;list.length=near;closest.length=nearest1;all.length=nearest1+1+near
  for(let i=0;i<nearest1;i++)all[i]=closest[i]
  all[nearest1]=null
  for(let i=0;i<near;i++)all[nearest1+1+i]=list[i]
  if(came!==counts.came||all.length!==drawn.length||all.some(fresh)){
    came=counts.came // B2127: a style with a mesh now that had none
    // What the whole meshes have no room for takes the close shape, all of it; what those have none for the plain one.
    const more=new Set(whole.fill(nearest(closest,mostWhole),q=>part(q,'whole',now)))
    over=new Set(close.fill(nearest([...more,...list.filter(q=>!more.has(q))],most),q=>more.has(q)?0:part(q,'near',now)))
    // A car drawn in another shape than its own for want of room does not fade; one with its whole body needs no other.
    for(const q of more)q.was=null
    for(const q of over){if(q.is==='whole'&&!more.has(q)){whole.share(q,0);over.delete(q)}q.was=null}
    [drawn,all]=[all,drawn]
  }
  // The plain shape in the tile's mesh: where the layers say, or all of it for a car the close meshes have no room for.
  for(let i=0;i<n;i++){
    const q=looked[i],full=over.has(q),on=full||q.is==='far'||q.was==='far',v=on&&!full?part(q,'far',now)??0:0
    if((q.farOn??true)!==on||(q.farV??0)!==v){show(q,on,v);q.farOn=on;q.farV=v}
    keepBusy(rows[i],places[i],!(q.is==='far'&&!q.was&&on&&!v&&!full))
  }
},{turn:true})
testApi({standing:()=>[...town.tiles.values()].flatMap(t=>[...t.standing||[],...t.decked||[]]).map(({id,type,color,x,y,z,a,is})=>({id,type,color,x,y,z,a,is}))})
