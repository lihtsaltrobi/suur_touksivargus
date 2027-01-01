// B2223: the cars about the camera, of every sort: the traffic's, those in the car parks, the rides that stand and those somebody drives. For what is put
// on their bodies: the stickers (stickers.js) and the number plates (plates.js). Looked for four times a second.
import {G,p,w,net,town,scene,camera,everybody} from './game.js'
import {T,models} from './art.js'
import {bodyShape,wholeShape} from './parked-cars.js'
import {isIn} from './sport-model.js'
import {sharedList} from './shared-list.js' // B1732
import {parkedRow} from './parked-table.js' // B1982

// Metres: how far a standing car is taken in, a driven one 30 more (it may come); through the binoculars a number is read from afar.
export const reach=()=>G.bino?150:42
// B2362: what has a number plate and is none of the above, as a lorry's trailer, is added by whoever draws it: fn(list, near(x, z, m more), owners).
const more=[],plated=new Set([1,2,8]) // the buses, trolleybuses and coaches of the timetable; no trams, no trains
export const alsoNear=fn=>{more.push(fn)}
const list=[],owners=new Map(),sharedRides=sharedList('ride:')
let next=0,wide=0,stamp=0
// Counts the lists made: another number, another list.
export const listed=()=>stamp
// Each: {car} of the traffic, {q} standing in a tile, or {o, type, id, v, q: who drives} for an object of rides.js or sync.js.
// B2362: long: how far an end of it may be from its middle (m), for what is no car; no stickers go on that.
export function nearCars(){
  const far=reach()
  if(G.elapsed<next&&G.elapsed>=next-1&&far===wide)return list
  next=G.elapsed+.25;wide=far;stamp++;list.length=0
  const e=camera.matrixWorld.elements,cx=e[12],cz=e[14],by=(x,z,r)=>Math.abs(x-cx)<r&&Math.abs(z-cz)<r
  for(const t of town.tiles.values()){
    // A tile's cars drive on well past its edge; only its standing ones keep to it.
    for(const car of t.cars)if(!car.stolen&&by(car.actor.position.x,car.actor.position.z,far+30))list.push({car})
    if(!by(t.x,t.z,150+far+5))continue
    const row=parkedRow(t)
    for(let i=0;i<row.ground;i++)if(by(row.x[i],row.z[i],far+5))list.push({q:row.cars[i]})
  }
  for(const v of G.rides){const o=G.parked.get(v.id);if(o&&by(v.x,v.z,far+5))list.push({o,type:v.type,id:v.id,v,wear:v.wear||0})}
  owners.clear();for(const v of sharedRides(net.state))if(v.owner)owners.set(v.owner,v.id)
  for(const q of everybody()){
    const id=q===p?G.rideId:owners.get(q.id);if(!q.ride||!id||!by(q.x,q.z,far+30))continue
    const o=G.actors.get(q===p?'me':q.id);if(o)list.push({o,type:q.ride,id,v:q,wear:q.wear||0})
  }
  // The nose of a bus is on its first section, its tail on the last.
  for(const v of town.transit?.live||[])if(plated.has(v.kind)&&by(v.x,v.z,far+45)){const {parts}=v;for(let i=0;i<parts.length;i+=parts.length-1||1)list.push({o:parts[i],type:'bus'+v.body,id:'bus:'+v.id,long:9})}
  for(const fn of more)fn(list,(x,z,r=5)=>by(x,z,far+r),owners)
  return list
}
export const untilNext=()=>next-G.elapsed

// The baked body of a vehicle model (prims-art.js bake): the mesh whose shape is one of the models. Close by, parts.js
// cuts the wheels and wipers out of it and keeps the whole shape in userData.whole.
let known=new WeakSet(),size=0,learnt=0
const learn=()=>{size=models.size;learnt=G.elapsed;known=new WeakSet(models.values())}
export function bodyOf(o){
  const had=o.userData.b1027body
  if(had)return had
  if(models.size!==size)learn()
  let found=null
  const look=m=>{if(!found&&m.isMesh&&(known.has(m.geometry)||known.has(m.userData.whole)||known.has(m.userData.dent?.base)))found=m}
  o.traverse(look)
  // B2362: as many shapes as before may be others: one let go as another came.
  if(!found&&Math.abs(G.elapsed-learnt)>1){learn();o.traverse(look)}
  if(found)o.userData.b1027body=found
  return found
}
// B1783: the whole body, also of one that is dented (dents.js). bent(body)[0]: its nose is, [1]: its tail.
export const shapeOf=body=>body.userData.dent?.base||(body.userData.whole?.isBufferGeometry?body.userData.whole:body.geometry)
export const bent=body=>body.userData.dent?.crush
// B2127: a body whose file is not in stands in (its key in prims-art.js models ends in ~).
export const real=geo=>geo.userData.key?.endsWith('~')?'~':'',there=type=>isIn(type)?'':'~'
// Drawn now: visible all the way up to the scene.
export function shown(o){
  for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true}
  return false
}
// How a standing car is drawn now: B1640: one close to the camera has the driven body (parked-cars.js wholeShape); B1647: over the cross-fade
// (parked-rules.js layers) whichever shape has most of its pixels. null: it is not there, or is a real one (parked-real.js), which is in the list too.
export const standsAs=q=>q.is==='real'||q.is==='taken'||!q.mesh||!shown(q.mesh)?null:(q.layers?q.layers.whole!==undefined&&!(q.layers.whole>.5):q.is==='whole')?'whole':'plain'
export const standingShape=(q,as)=>as==='whole'?wholeShape(q.type):bodyShape(q.type)
const at=new T.Matrix4(),place=new T.Vector3(),turn=new T.Quaternion(),lean=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3(1,1,1)
export const standingPlace=q=>at.compose(place.set(q.x,q.y,q.z),turn.setFromEuler(lean.set(q.tilt||0,q.a,q.roll||0)),one)
export const nowhere=()=>w.game||p.room!=='city'||!town
