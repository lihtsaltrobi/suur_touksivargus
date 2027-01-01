// B1820: the police estate made in Blender (tools/blender/patrol.py): the patrol car and the MUPO car.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,vehicle,painted} from '../public/art.js'
import {blender,looks} from '../public/sport-model.js'
import {plates,bar,officialBody,officialSizes} from '../public/patrol-rules.js'
import {patrolCar,flash} from '../public/patrol.js'
import {mupoCar} from '../public/mupo.js'
import {liteShape} from '../public/car-lite.js'
import {stands,standIn} from '../public/far-cars-rules.js'
import {spots} from '../public/lamp-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {hulls} from '../public/thing-rules.js'
import {vehicles} from '../public/motion.js'
import {GLASS,HEAD,TAIL,PAINT} from '../public/car-shine-rules.js'

globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true})})}
const boxOf=g=>{g.computeBoundingBox();return g.boundingBox},tris=g=>(g.index?g.index.count:g.attributes.position.count)/3
const meshesOf=o=>{const out=[];o.traverse(m=>{if(m.isMesh)out.push(m)});return out}

test('patrol.glb holds the body, the police colours, a wheel and a plainer body, inside the hull of the Car',()=>{
  assert.ok(statSync(new URL('../public/models/patrol.glb',import.meta.url)).size<140e3)
  const parts=blender.Patrol;assert.ok(parts)
  for(const n of ['paint','glass','head','tail','black','beacon','wheel_tyre','wheel_rim','police_blue','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod1police_blue','lod1mupo_navy','lod1mupo_sky'])assert.ok(parts.has(n),n)
  for(const n of parts.keys())assert.ok(n.replace(/^(wheel|lod1police|lod1mupo|lod1|police)_/,'') in looks,n)
  const {min,max}=boxOf(parts.get('lod1_paint')),[w,l]=hulls.Car.size
  assert.ok(max.z-min.z>l-.1&&max.z-min.z<l+.2,String(max.z-min.z))
  const glass=boxOf(parts.get('police_blue'));assert.ok(glass.max.x*2<w&&glass.max.x*2>1.78)
  const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front,rear}=spots.Patrol
  assert.ok(front[0]<head.max.x&&front[1]>head.min.y&&front[1]<head.max.y&&front[2]>=head.min.z-.03&&front[2]<=head.max.z)
  assert.ok(rear[0]<tail.max.x&&rear[1]>tail.min.y&&rear[1]<tail.max.y&&rear[2]>=tail.min.z&&rear[2]<=tail.max.z+.03)
  const [track,z0,z1,size]=wheelSpots.Patrol,tyre=boxOf(parts.get('wheel_tyre'))
  assert.ok(Math.abs(z1-z0-vehicles.Car.wheelbase)<.05);assert.ok(Math.abs(tyre.max.y-size/2)<.006)
  assert.ok(track+tyre.max.x<=officialSizes.Patrol[0]/2+.01,'the tyres stay under the arches')
})
test('each is one mesh and one of lettering, and has a light stand-in in its colours',()=>{
  for(const o of [patrolCar(new T.Group()),mupoCar(new T.Group())]){
    const list=meshesOf(o);assert.equal(list.length,2)
    const geo=list.find(m=>m.material===painted).geometry,c=geo.attributes.color,kinds=new Set()
    for(let i=0;i<c.count;i++)kinds.add(Math.floor(c.getX(i)/2))
    for(const k of [GLASS,HEAD,TAIL,PAINT])assert.ok(kinds.has(k),String(k))
    assert.ok(tris(geo)<8000,String(tris(geo)));assert.equal(geo.userData.pieces.filter(p=>p.kind==='wheel').length,4)
  }
  for(const body of ['Patrol','Mupo'])assert.ok(tris(liteShape(body))<1000,body)
  assert.equal(standIn({type:'Car',police:true}),'Patrol');assert.equal(standIn({type:'Car',mupo:true}),'Mupo');assert.equal(standIn({type:'Car'}),'Car')
  assert.ok(!stands({type:'Car',police:true,pursuit:true}))
  assert.equal(officialBody({ride:'Car',patrol:true}),'Patrol');assert.equal(officialBody({ride:'Van',patrol:true}),null);assert.equal(officialBody({ride:'Car'}),null)
})
test('the lettering lies just off the body all over and faces out, the lamps flash on the bar',()=>{
  const solid=['paint','police_blue'].map(n=>new T.Mesh(blender.Patrol.get(n),new T.MeshBasicMaterial({side:T.DoubleSide})))
  for(const [c,u,v] of plates){
    const n=new T.Vector3(...u).cross(new T.Vector3(...v)).normalize();assert.ok(n.dot(new T.Vector3(...c).setY(0))>0||n.y>.7,c.join())
    for(const s of [-1,-.5,0,.5,1])for(const t of [-1,0,1]){
      const hit=new T.Raycaster(new T.Vector3(...c.map((q,i)=>q+s*u[i]+t*v[i])).add(n),n.clone().negate()).intersectObjects(solid)[0]
      assert.ok(hit&&hit.distance-1>.003&&hit.distance-1<.06,c+' '+(hit?.distance-1))
    }
  }
  const {min,max}=boxOf(blender.Patrol.get('beacon'));assert.ok(bar[1]>min.y&&bar[1]<max.y&&bar[2]>min.z&&bar[2]<max.z&&bar[0]<max.x)
  const o=patrolCar(new T.Group()),on=new Set()
  for(let t=0;t<1;t+=.02){flash(o,'Car',t);on.add(o.userData.lamps.children.map(m=>+m.visible).join(''))}
  assert.ok(on.has('10')&&on.has('01'))
})
test('without the file the hand-built estate stands in',()=>{
  const kept=blender.Patrol
  try{
    blender.Patrol=null
    for(const body of ['Patrol','Mupo']){
      const [m]=meshesOf(vehicle(new T.Group(),'Car',0x123459,0,0,body));assert.ok(tris(m.geometry)<2500)
      assert.equal(m.geometry.userData.pieces.filter(p=>p.kind==='wheel').length,4)
    }
  }finally{blender.Patrol=kept}
})
