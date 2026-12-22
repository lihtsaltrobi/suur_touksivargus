// B1619, B1884: the supercar made in Blender (tools/blender/orkaan.py, public/models/sportcar.glb, sport-model.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,vehicle} from '../public/art.js'
import {blender,looks} from '../public/sport-model.js'
import {hulls} from '../public/thing-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {spots} from '../public/lamp-rules.js'
import {GLASS,HEAD,TAIL,PAINT} from '../public/car-shine-rules.js'

const box=geo=>{geo.computeBoundingBox();return geo.boundingBox}
const tris=geo=>(geo.index?geo.index.count:geo.attributes.position.count)/3
test('the model loads with its body, wheel and two plainer bodies, small and within the hull',()=>{
  const parts=blender.Sport
  assert.ok(parts,'models/sportcar.glb loads')
  for(const name of ['paint','glass','head','tail','black','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod2_paint','lod2_head'])assert.ok(parts.has(name),name)
  for(const name of parts.keys())assert.ok(name.replace(/^(wheel|lod1|lod2)_/,'') in looks,name)
  assert.ok(statSync(new URL('../public/models/sportcar.glb',import.meta.url)).size<200e3)
  const [w,l]=hulls.Sport.size,all=new T.Box3()
  for(const [name,geo] of parts)if(!name.startsWith('wheel_'))all.union(box(geo))
  // The mirrors may stand a few centimetres past the hull, nothing else.
  assert.ok(all.max.x<w/2+.08&&all.min.x>-w/2-.08,String(all.max.x))
  assert.ok(Math.abs(all.min.z+l/2)<.05&&Math.abs(all.max.z-l/2)<.05,`${all.min.z} ${all.max.z}`)
  assert.ok(all.min.y>.1&&all.max.y<1.26,`${all.min.y} ${all.max.y}`)
  // The front faces -z: the head lamps at the front, the tail lamps at the back.
  assert.ok(box(parts.get('head')).max.z<-1.5&&box(parts.get('tail')).min.z>2)
  // The wheel is the size the tyres are (tyres.js) and turns about x.
  const wb=box(parts.get('wheel_tyre')),size=wheelSpots.Sport[3]
  assert.ok(Math.abs(wb.max.y-size/2)<.006&&Math.abs(wb.max.z-size/2)<.006&&wb.max.x<.15)
})
test('a driven sports car is one baked mesh with glass, lamps, paint and four wheels that roll and steer',()=>{
  const o=vehicle(new T.Group(),'Sport',0xe01f26),meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m)})
  assert.equal(meshes.length,1)
  const geo=meshes[0].geometry,c=geo.attributes.color,kinds=new Set()
  for(let i=0;i<c.count;i++)kinds.add(Math.floor(c.getX(i)/2))
  for(const k of [GLASS,HEAD,TAIL,PAINT])assert.ok(kinds.has(k),String(k))
  assert.ok(tris(geo)<8000,String(tris(geo)))
  const wheels=geo.userData.pieces.filter(p=>p.kind==='wheel'),[track,front,rear,size]=wheelSpots.Sport
  assert.equal(wheels.length,4);assert.equal(wheels.filter(p=>p.front).length,2)
  assert.equal(geo.userData.pieces.filter(p=>p.kind==='wiper').length,2)
  for(const p of wheels){
    const at=new T.Vector3().setFromMatrixPosition(p.matrix)
    assert.ok(Math.abs(Math.abs(at.x)-track)<1e-6&&[front,rear].includes(+at.z.toFixed(2))&&Math.abs(at.y-size/2)<1e-6&&p.radius===size/2)
  }
})
test('the lamps light up where the model has them',()=>{
  const g=blender.Sport.get('head').toNonIndexed().attributes.position,s=[0,0,0];let n=0
  for(let i=0;i<g.count;i++)if(g.getY(i)>.55&&g.getX(i)>0){s[0]+=g.getX(i);s[1]+=g.getY(i);s[2]+=g.getZ(i);n++}
  const lens=s.map(v=>v/n),{front,rear}=spots.Sport
  assert.ok(Math.abs(lens[0]-front[0])<.05&&Math.abs(lens[1]-front[1])<.05&&front[2]<lens[2]&&front[2]>lens[2]-.1,lens.join(' '))
  const t=box(blender.Sport.get('tail'))
  assert.ok(rear[0]<t.max.x&&rear[1]>t.min.y&&rear[1]<t.max.y&&rear[2]>=t.max.z)
})
