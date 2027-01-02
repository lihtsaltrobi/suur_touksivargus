// B1381, B1302: wheels roll and steer and wipers wipe: cars, vans, motorbikes and buses, the player's own, other
// players' and the traffic's. Far away a vehicle is one mesh; close by its moving pieces (marked with
// userData.part where the model is built, cut apart in split()) hang beside it. Rules: parts-rules.js.
import {T} from './art.js'
import {split,parted,turnedOn} from './pieces.js'
import {detailRange,start,follow,steered,roll,blurred,wipe,wipes,sweep} from './parts-rules.js'
import {driven,drivenNear,drivenFar} from './lamps.js'
import {vehicles,lockAngle} from './motion.js'
import {today} from './weather.js'
import {G,onFrame,testApi,p,w,net,camera,floor,town} from './game.js'
import {drawnRows} from './quality.js' // B2447
import {thin,cycleParts} from './vehicles-art.js'
import {travels,follow as spring} from './wheel-travel-rules.js'
import {wheelSpots} from './tyres.js'
import {bending} from './dents.js'
import {sharer} from './picture-share.js'
import {dressed,dress} from './tyre-wheels.js' // B2291

// B1822: riders that are not in driven() (the couriers, Maestro): functions giving [{id, type, o, pos, a, base}, …].
export const riders=[]
const states=new Map(),base=new T.Quaternion(),own=new T.Quaternion(),e=new T.Euler(),spot=new T.Vector3()
const body=o=>{let mesh=null;o.traverse(m=>{if(!mesh&&m.isMesh&&(m.userData.whole||m.geometry.userData.pieces))mesh=m});return mesh}
function open(s,wet){
  const mesh=body(s.o);s.mesh=mesh;s.wet=wet;s.bent=s.o.userData.bent
  if(!mesh)return
  const cut=split(mesh.geometry,!wet);mesh.userData.whole=mesh.geometry;mesh.userData.dry=!wet;mesh.geometry=cut.rest
  s.pieces=cut.pieces.map(piece=>{
    const m=new T.Object3D() // B1982: its place only; they are drawn together (pieces.js Turned)
    piece.matrix.decompose(m.position,m.quaternion,m.scale)
    return {...piece,m,rest:m.quaternion.clone(),home:m.position.clone(),angle:0,travel:0,fast:false}
  })
  s.bar=s.pieces.some(q=>q.kind==='steer')
  s.hold=turnedOn(cut,s.pieces,mesh.material)
  if(!s.hold)return
  s.hold.onBeforeRender=mesh.onBeforeRender // B1822: the headlamp on a handlebar is lit as those of the body are (B1772)
  // Beside the body, so a leaning or dented car keeps them in place.
  mesh.parent.add(s.hold)
}
// B1982: the first of a model to come near is cut into its parts, some 5 ms on a slow computer: one model a picture, the player's
// own at once. The others wait a picture with their wheels on.
let cutNow=false,cutAt=0
const mine=sharer(3)
function crowded(o,wet){
  const mesh=body(o)
  if(!mesh||parted(mesh.userData.whole||mesh.geometry,!wet))return false
  if(cutNow||!mine.may())return true
  cutNow=true;cutAt=performance.now();return false
}
function close(s){
  delete s.o.userData.turned;delete s.o.userData.steered
  if(!s.mesh)return
  s.mesh.geometry=s.mesh.userData.whole;delete s.mesh.userData.whole;s.tread?.g.removeFromParent();s.tread=null;s.hold?.removeFromParent();s.hold?.dispose();s.hold=s.mesh=null
}
const raining=()=>today.rain||0
function move(id,v,o,dt,range,steer=true){
  const pos=o===v.o?v.pos:o.position,d=pos.distanceTo(camera.position);let s=states.get(id)
  // Keep the eight metre gap, so small changes of view cannot toggle a wheel every frame.
  if(!s&&v.type in cycleParts)thin(o,v.me?0:d)
  if(d>(v.me?Math.max(48,range):range)+(s?8:0))return
  // B1704: two draws a car less while the wipers rest: they come off the body when it starts to rain.
  // B1822: what banks (sync.js o.bike) hangs in the figure that turns: read there, or its wheels stood still on the way
  // east and rolled backwards on the way south.
  const a=v.a??(pos===o.position?o:o.parent).rotation.y,wet=v.wear>=3?0:raining()
  if(s&&s.o===o&&s.mesh&&(!s.wet&&wipes(wet)||s.bent!==o.userData.bent)){const was=s.wet;close(s);open(s,was||wipes(wet))} // B1783: or it was dented meanwhile (dents.js)
  if((!s||s.o!==o)&&!v.me&&crowded(o,wipes(wet)))return
  if(!s||s.o!==o){const old=s;if(old)close(old);s=Object.assign(start(pos.x,pos.z,a),old&&{turn:old.turn,v:old.v,pace:old.pace,wipe:old.wipe},{o,own:.9+Math.abs(Math.sin(String(id).length*7+pos.x))*.2});states.set(id,s);thin(o,0);open(s,wipes(wet)||s.wipe>0);if(cutAt){mine.done(performance.now()-cutAt);cutAt=0}}
  s.frame=G.elapsed
  if(!s.mesh)return
  const spec=vehicles[v.type]
  follow(s,pos.x,pos.z,a,dt,spec?.wheelbase||v.base||6.6)
  // B1822: a scooter, a bicycle or a motorbike under way turns its bar as little as the bend asks for, the rest is its lean.
  if(v.me&&spec&&!(v.type in cycleParts&&v.type!=='Quad'&&Math.abs(p.speed||0)>1))s.turn=steered(p.steer||0,Math.abs(p.speed||0),lockAngle(spec))
  s.wipe=wipe(s.wipe,wet,dt,s.own)
  if(o.userData.unseen||!s.hold)return // B1674: nobody sees its wheels nor their shadow (unseen.js); how it goes is followed all the same
  const arm=sweep(s.wipe)
  const most=v.type==='Moto'?.3:.4,bar=s.bar?Math.max(-most,Math.min(most,s.turn)):s.turn // as far as the arms reach
  if(s.bar)o.userData.steered=bar // the rider's hands go with it (hand-place.js)
  for(const q of s.pieces){
    if(q.kind==='wiper')own.setFromEuler(e.set(0,0,arm*q.way))
    else if(q.kind==='steer')own.setFromEuler(e.set(0,bar,0))
    else{
      // Forwards (-z) the top of the wheel goes forwards: a negative turn about x.
      q.angle=(q.angle-roll(s.moved,q.radius,q.gap))%(2*Math.PI)
      if(q.tell)o.userData.turned=q.angle // B1393: the rider's feet go with the cranks
      q.fast=blurred(s.pace,q.radius,q.gap,q.fast)
      own.setFromEuler(e.set(q.angle,steer&&q.front?bar:0,0,'YXZ'));e.order='XYZ'
    }
    q.m.quaternion.multiplyQuaternions(base.copy(q.rest),own)
  }
  if(wheelSpots[v.type])springs(s,dt,id)
}
// B1674: the ground under a wheel that stands (at a red light, parked) is asked for once, till the wheel or the ground moves.
function groundOf(q,{x,y,z}){
  if(G.indoor||q.sx!==x||q.sy!==y||q.sz!==z||q.of!==town.ground){q.under=floor(x,z,y+1);q.sx=x;q.sy=y;q.sz=z;q.of=town.ground}
  return q.under
}
// B1140: each wheel up or down on its own spring, to its own ground under the leaning body (wheel-travel-rules.js).
function springs(s,dt,id){
  const shown=s.hold.parent,still=shown.userData.shell?shown:shown.parent,wheels=s.pieces.filter(q=>q.kind==='wheel')
  if(!still||!wheels.length)return
  shown.updateWorldMatrix(true,false)
  const at=q=>spot.set(q.home.x,q.home.y-q.radius,q.home.z),a=[],b=[],g=[]
  for(const q of wheels){
    at(q).applyMatrix4(still.matrixWorld);a.push(spot.y);g.push(groundOf(q,spot))
    at(q).applyMatrix4(shown.matrixWorld);b.push(spot.y)
  }
  const want=travels(a,b,g)
  wheels.forEach((q,i)=>{q.travel=spring(q.travel,Number.isFinite(want[i])?want[i]:0,dt);q.m.position.copy(q.home);q.m.position.y+=q.travel})
  if(s.tread||dressed.has(id))dress(s,id,wheels,net.now()) // B2291: other tyres than it came with
  // For the tests: how far each wheel is off its ground (+ above, - into it) beyond the average ride height, without and with its spring.
  const ride=a.reduce((t,y,i)=>t+y-g[i],0)/a.length
  s.gaps={without:b.map((y,i)=>y-g[i]-ride),with:b.map((y,i)=>y+wheels[i].travel-g[i]-ride)}
}
// After the traffic and the players (470) have moved and the bodies lean (472), before the camera (500).
// B1982: of the others in every second picture where the computer is slow (game.js onFrame), the player's own in each.
let turn=0
let had=0 // of the dt, what the player's own has had already
const whole=(v,dt,range)=>{
  move(v.id,v,v.o,dt,range)
  if(v.back&&v.back!==v.o)move(v.id+':back',v,v.back,dt,range,false)
}
onFrame(473,dt=>{
  const own=dt-had;had=0;cutNow=false
  bending(4) // B1732: the dented shapes in the making; a car met with new dents took 45 ms in one frame
  const range=detailRange(drawnRows(),camera.fov)
  if(!w.game&&p.room==='city'&&dt>0){
    for(const v of drivenNear())if(v.o)whole(v,v.me?own:dt,range)
    // B1982: of those further off only the cycles have something to do, to be plain ones; an eighth of them each time.
    const far=drivenFar();for(let i=turn=(turn+1)%8;i<far.length;i+=8)if(far[i].o)whole(far[i],dt,range)
  }
  if(!w.game&&p.room==='city'&&dt>0)for(const list of riders)for(const v of list())move(v.id,v,v.o,dt,range)
  for(const [id,s] of states)if(s.frame!==G.elapsed){close(s);states.delete(id)}
},{turn:true,between(dt){
  if(w.game||p.room!=='city'||!(dt>0)||!p.ride)return
  const v=driven().find(v=>v.me)
  if(!v?.o)return
  had+=dt;whole(v,dt,detailRange(drawnRows(),camera.fov))
}})
testApi({parts:{of:id=>{const s=states.get(id);return s?.mesh&&{v:s.v,turn:s.turn,wipe:s.wipe,arm:sweep(s.wipe),gaps:s.gaps,wheels:s.pieces.filter(q=>q.kind==='wheel').map(q=>({travel:q.travel,angle:q.angle,fast:!!q.fast,front:!!q.front})),wipers:s.pieces.filter(q=>q.kind==='wiper').length}},get count(){return states.size},ids:()=>[...states.keys()]}})
