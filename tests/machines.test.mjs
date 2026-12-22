// B1820: the tractor, its implements and the bulldozer made in Blender (tools/blender/machines.py).
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,vehicle,models} from '../public/art.js'
import '../public/trucks-art.js'
import {implement} from '../public/farm-machines-art.js'
import {tools} from '../public/farm-machines-rules.js'
import {blender,looks} from '../public/sport-model.js'
import {spots} from '../public/lamp-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {hulls} from '../public/thing-rules.js'
import {blade} from '../public/trucks-rules.js'
import {olive} from '../public/camps-rules.js'
import {GLASS,HEAD,TAIL,PAINT} from '../public/car-shine-rules.js'

const tris=g=>g.attributes.position.count/3,box=o=>new T.Box3().setFromObject(o)
const meshes=o=>{const out=[];o.traverse(m=>{if(m.isMesh)out.push(m)});return out}
test('machines.glb holds the two machines, the two implements and two wheels, every part with a known look',()=>{
  assert.ok(statSync(new URL('../public/models/machines.glb',import.meta.url)).size<220e3)
  const parts=blender.Machine;assert.ok(parts)
  for(const n of ['paint','glass','head','tail','dozer_paint','dozer_glass','haagis_paint','kult_paint','wheel_tyre','wheel_maize','sprocket_seam'])assert.ok(parts.has(n),n)
  for(const n of parts.keys())assert.ok(n.split('_').at(-1) in looks,n)
})
test('each machine is one mesh of its hull with its wheels in place and its lamps under the glow',()=>{
  for(const [type,color,most] of [['Tractor',0x3f8f3a,6500],['Dozer',0xffb21c,6500]]){
    const o=vehicle(new T.Group(),type,color),list=meshes(o);assert.equal(list.length,1,type)
    const geo=list[0].geometry,c=geo.attributes.color,at=geo.attributes.position,seen=new Set();assert.ok(tris(geo)<most,type+' '+tris(geo))
    const size=box(o).getSize(new T.Vector3()),[w,l]=hulls[type].size
    assert.ok(Math.abs(size.x-w)<.15&&Math.abs(size.z-l)<.45&&Math.abs(size.y-hulls[type].high)<.15,type+' '+size.toArray())
    assert.ok(box(o).min.y>-.05,type+' stands on the ground '+box(o).min.y)
    const wheels=geo.userData.pieces.filter(q=>q.kind==='wheel');assert.equal(wheels.length,4)
    for(const z of wheelSpots[type].slice(1,3))assert.ok(wheels.some(q=>Math.abs(q.matrix.elements[14]-z)<.06),type+' '+z)
    for(let i=0;i<c.count;i++)seen.add(Math.floor(c.getX(i)/2))
    for(const k of [GLASS,HEAD,TAIL,PAINT])assert.ok(seen.has(k),type+' '+k)
    for(const [k,[x,y,z]] of [[HEAD,spots[type].front],[TAIL,spots[type].rear]]){
      let near=9;for(let i=0;i<c.count;i++)if(Math.floor(c.getX(i)/2)===k)near=Math.min(near,Math.hypot(at.getX(i)-x,at.getY(i)-y,at.getZ(i)-z))
      assert.ok(near<.2,type+' lamp '+near)
    }
  }
  assert.ok(Math.abs(-box(vehicle(new T.Group(),'Dozer',0xffb21c)).min.z-blade.ahead)<.1,'the blade is where it pushes')
})
test('an implement fits its rules: the eye at its origin, its body and its axle behind',()=>{
  for(const [kind,{from,to,wide,high}] of Object.entries(tools)){
    const o=implement(new T.Group(),kind),b=box(o),[m]=meshes(o);assert.equal(meshes(o).length,1);assert.ok(tris(m.geometry)<3500,kind+' '+tris(m.geometry))
    assert.ok(b.min.z>-.2&&b.min.z<.05&&Math.abs(b.max.z-to)<.12,kind+' '+b.min.z+' '+b.max.z)
    assert.ok(Math.abs(b.max.x-b.min.x-wide)<.15&&Math.abs(b.max.y-high)<.12&&b.min.y>-.05,kind+' '+[b.max.x-b.min.x,b.max.y,b.min.y])
    assert.ok(from<to)
  }
})
test('the supply lorry of the camps is olive all over',()=>{
  const c=meshes(vehicle(new T.Group(),'Truck',olive))[0].geometry.attributes.color,box=new T.Color(0xf1f2ee).toArray()
  for(let i=0;i<c.count;i++)assert.ok(Math.abs(c.getX(i)-box[0])>1e-4||Math.abs(c.getY(i)-box[1])>1e-4)
})
test('without the file the hand-built machines stand in',()=>{
  const kept=blender.Machine
  try{
    blender.Machine=null
    for(const type of ['Tractor','Dozer'])assert.ok(tris(meshes(vehicle(new T.Group(),type,0x123462))[0].geometry)>1000,type)
    for(const kind of Object.keys(tools)){models.delete('farm-'+kind);assert.ok(tris(meshes(implement(new T.Group(),kind))[0].geometry)>300,kind)}
  }finally{blender.Machine=kept;for(const kind of Object.keys(tools))models.delete('farm-'+kind)}
})
