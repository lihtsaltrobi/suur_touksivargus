// B1647: a car's far stand-in made from its own model (vehicles-art.js rawModel), so the swap shows the same car: the
// same body, cabin and glass band, bonnet and boot, the lamps where they are, the wheels as dark drums with light rims,
// in a fraction of the triangles (car-lite-rules.js says what stays). Its paint takes each car's own colour (red below
// 0, as parked-cars.js reads it). Made once a type.
import {T,ink,formShape,bakedGeometry} from './prims-art.js'
import {rawModel} from './vehicles-art.js'
import {wheelSpots} from './tyres.js'
import {lenses} from './car-shine.js'
import {blender,addParts} from './sport-model.js'
import {liteLorry} from './trucks-art.js'
import {keeps,section,tube,wheel} from './car-lite-rules.js'

// Stands for the car's own paint, as in parked-cars.js; markPaint turns it into the instance's colour.
export const paint=0x010203
const code=new T.Color(paint).toArray()
// The paint (kind 4, red + 8, or plain) gets red -1.
export function markPaint(geo){
  const c=geo.attributes.color
  for(let i=0;i<c.count;i++){
    const r=c.getX(i),base=r-2*Math.floor(r*.5)
    if(Math.abs(base-code[0])<1e-4&&Math.abs(c.getY(i)-code[1])<1e-4&&Math.abs(c.getZ(i)-code[2])<1e-4)c.setX(i,-1)
  }
  return geo
}
const drum=new T.CylinderGeometry(.5,.5,1,wheel.sides),pipe=new T.CylinderGeometry(.5,.5,1,tube),colours=new Map()
function piece(o,geo,color,x,y,z,w,h,d){
  if(!colours.has(color))colours.set(color,new T.MeshBasicMaterial({color}))
  const m=new T.Mesh(geo,colours.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=1.57;o.add(m);return m
}
// A wheel's hub group (vehicles-art.js wheel) keeps its place; its tyre, rims, hub and spokes become a drum and a disc.
function plainWheel(hub,size){
  hub.clear()
  piece(hub,drum,ink,0,0,0,size,wheel.width,size)
  piece(hub,drum,0xc3ced8,0,0,0,size*wheel.rim,wheel.width+2*wheel.proud,size*wheel.rim)
}
const scale=new T.Vector3(),box=new T.Vector3()
function thin(o){
  o.updateMatrixWorld(true)
  const out=[]
  const walk=g=>{
    for(const m of g.children){
      const part=m.userData.part?.kind
      if(part==='wheel'){plainWheel(m,2*m.userData.part.radius);continue}
      if(part){out.push(m);continue} // wipers
      if(m.isMesh){
        const geo=m.geometry
        if(!geo.boundingBox)geo.computeBoundingBox()
        geo.boundingBox.getSize(box).multiply(scale.setFromMatrixScale(m.matrixWorld))
        if(!keeps(box.toArray(),m.userData.shine||0)){out.push(m);continue}
        const f=geo.userData.form
        if(f&&section(f[1])!==f[1])m.geometry=formShape(f[0],section(f[1]),f[2])
        else if(geo.type==='CylinderGeometry'&&geo.parameters.radialSegments>tube)m.geometry=pipe
      }
      walk(m)
    }
  }
  walk(o)
  for(const m of out)m.removeFromParent()
  return o
}
// B1619: a Blender body (the sports car, B1616 the hatch and the estate) has a plainer level of its own (sport-model.js
// lod1_).
function plainer(type,dress){
  const o=new T.Group(),[track,front,rear,size]=wheelSpots[type]
  addParts(o,blender[type],'lod1_',paint);if(dress)addParts(o,blender[type],'lod1'+dress+'_',paint)
  for(const d of [-1,1])for(const z of [front,rear]){const hub=new T.Group();hub.position.set(d*track,size/2,z);o.add(hub);plainWheel(hub,size)}
  return lenses(o)
}
const lorryOf={Truck:'Truck',TruckTeal:'Truck',Rig:'Rig',Timber:'Timber'},made=new Map()
export const forgetLite=type=>made.delete(type) // B2127
export function liteShape(type){
  if(!made.has(type)){
    const o=type in lorryOf&&blender.Lorry?lenses(liteLorry(new T.Group(),type,paint),null,false,type):blender[type]?plainer(type,type==='Patrol'?'police':''):type==='PatrolVan'&&blender.Van?plainer('Van','police'):type==='Mupo'&&blender.Patrol?plainer('Patrol','mupo'):thin(rawModel(lorryOf[type]||type,paint)) // B1820
    const geo=markPaint(bakedGeometry([o]))
    delete geo.userData.pieces
    geo.computeBoundingBox();geo.computeBoundingSphere()
    made.set(type,geo)
  }
  return made.get(type)
}
