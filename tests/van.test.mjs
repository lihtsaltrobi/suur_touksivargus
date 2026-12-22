// B1820: the panel van made in Blender (tools/blender/van.py): the courier's, the plain one, the ambulance, the police van.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,vehicle,painted} from '../public/art.js'
import {blender,looks,load} from '../public/sport-model.js'
import {vanPaint,vanGold,vanPaints,plates,bar,unpainted} from '../public/van-rules.js'
import {ambulanceCar} from '../public/van-art.js'
import {patrolCar,flash} from '../public/patrol.js'
import {defaultPaint} from '../public/vehicles-art.js'
import {liteShape} from '../public/car-lite.js'
import {stands,standIn} from '../public/far-cars-rules.js'
import {load as lorry} from '../public/trucks-rules.js'
import {spots} from '../public/lamp-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {hulls} from '../public/thing-rules.js'
import {vehicles} from '../public/motion.js'
import {GLASS,HEAD,TAIL,PAINT} from '../public/car-shine-rules.js'

globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true})})}
const boxOf=g=>{g.computeBoundingBox();return g.boundingBox},tris=g=>(g.index?g.index.count:g.attributes.position.count)/3
const meshesOf=o=>{const out=[];o.traverse(m=>{if(m.isMesh)out.push(m)});return out}

test('van.glb holds the body, what each van wears, a wheel and a plainer body, in the size of the hull',()=>{
  assert.ok(statSync(new URL('../public/models/van.glb',import.meta.url)).size<170e3)
  const parts=blender.Van;assert.ok(parts)
  for(const n of ['paint','glass','head','tail','black','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','courier_white','ambulance_red','ambulance_beacon','police_blue','police_glass','police_beacon'])assert.ok(parts.has(n),n)
  for(const n of parts.keys())assert.ok(n.replace(/^(wheel|lod1police|lod1|courier|ambulance|police)_/,'') in looks,n)
  const {min,max}=boxOf(parts.get('paint')),[w,l]=hulls.Van.size
  assert.ok(max.x*2<=w+.02&&max.x*2>w-.06&&max.z<=l/2&&-min.z<=l/2&&max.z-min.z>l-.12,[max.x,min.z,max.z].join())
  assert.ok(max.y>2.3&&max.y<2.4)
  // The lamps' glow (lamps.js) sits on the lenses, the wheels in the arches at the wheelbase of motion.js.
  const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front,rear}=spots.Van
  assert.ok(front[0]<head.max.x&&front[1]>head.min.y&&front[1]<head.max.y&&front[2]>=head.min.z-.03&&front[2]<head.min.z+.15)
  assert.ok(rear[0]<tail.max.x&&rear[1]>tail.min.y&&rear[1]<tail.max.y&&Math.abs(rear[2]-tail.max.z)<.08)
  const [track,z0,z1,size]=wheelSpots.Van,tyre=boxOf(parts.get('wheel_tyre'))
  assert.ok(Math.abs(z1-z0-vehicles.Van.wheelbase)<.05);assert.ok(Math.abs(tyre.max.y-size/2)<.006)
  assert.ok(track+tyre.max.x<=max.x,'the tyres stay under the arches')
})
test('every van is one mesh, the lettered ones two, no heavier than the ride-hailing cars\' class',()=>{
  for(const [o,n] of [[vehicle(new T.Group(),'Van'),1],[vehicle(new T.Group(),'Van',0xf1f1ec),1],[patrolCar(new T.Group(),0,0,'Van'),2],[ambulanceCar(new T.Group()),2]]){
    const list=meshesOf(o);assert.equal(list.length,n)
    const geo=list.find(m=>m.material===painted).geometry,c=geo.attributes.color,kinds=new Set()
    for(let i=0;i<c.count;i++)kinds.add(Math.floor(c.getX(i)/2))
    for(const k of [GLASS,HEAD,TAIL,PAINT])assert.ok(kinds.has(k),String(k))
    assert.ok(tris(geo)<8000,String(tris(geo)));assert.equal(geo.userData.pieces.filter(p=>p.kind==='wheel').length,4)
  }
  assert.ok(tris(liteShape('Van'))<900);assert.ok(tris(liteShape('PatrolVan'))<1000)
  const van={type:'Van',police:true};assert.ok(stands(van));assert.equal(standIn(van),'PatrolVan');assert.equal(standIn({type:'Van'}),'Van')
  assert.ok(!stands({...van,pursuit:true})&&!stands({type:'Car',police:true}))
})
test('the paint names the van: gold is the courier\'s, one nobody painted too',()=>{
  assert.equal(unpainted,defaultPaint);assert.equal(vanPaint(undefined),vanGold);assert.equal(vanPaint(defaultPaint),vanGold);assert.equal(vanPaint(0x15171c),0x15171c)
  const size=c=>tris(meshesOf(vehicle(new T.Group(),'Van',c))[0].geometry)
  assert.equal(size(undefined),size(vanGold));assert.ok(size(vanGold)>size(0xc3c9cf))
  const seen=new Set();for(let i=0;i<3000;i++){const q=lorry([i*300,0,i%18].join(','),7,false);if(q.type==='Van')seen.add(q.color)}
  assert.deepEqual(seen,new Set(vanPaints))
})
test('the lettering lies just off the body all over and faces out',()=>{
  for(const [name,over] of [['PatrolVan','police_blue'],['Ambulance','ambulance_red']]){
    const solid=['paint','tail',over].map(n=>new T.Mesh(blender.Van.get(n),new T.MeshBasicMaterial({side:T.DoubleSide})))
    for(const [c,u,v] of plates[name]){
      const n=new T.Vector3(...u).cross(new T.Vector3(...v)).normalize();assert.ok(n.dot(new T.Vector3(...c).setY(0))>0||n.y>.7,c.join())
      for(const s of [-1,0,1])for(const t of [-1,0,1]){
        const hit=new T.Raycaster(new T.Vector3(...c.map((q,i)=>q+s*u[i]+t*v[i])).add(n),n.clone().negate()).intersectObjects(solid)[0]
        assert.ok(hit&&hit.distance-1>.003&&hit.distance-1<.06,name+' '+c+' '+(hit?.distance-1))
      }
    }
  }
})
test('the lamps flash on the bar',()=>{
  const {min,max}=boxOf(blender.Van.get('police_beacon'));assert.ok(bar[1]>min.y&&bar[1]<max.y&&bar[2]>min.z&&bar[2]<max.z&&bar[0]<max.x)
  const o=ambulanceCar(new T.Group()),on=new Set()
  for(let t=0;t<1;t+=.02){flash(o,'Van',t);on.add(o.userData.lamps.children.map(m=>+m.visible).join(''))}
  assert.ok(on.has('10')&&on.has('01'));flash(o,'Van',null);assert.equal(o.userData.lamps,null)
})
test('without the file the hand-built vans stand in',async()=>{
  const warn=console.warn;console.warn=()=>{}
  try{assert.deepEqual(await load('gone.glb',['Van']),{Van:null})}finally{console.warn=warn}
  const kept=blender.Van
  try{
    blender.Van=null
    for(const o of [vehicle(new T.Group(),'Van',0x123457),vehicle(new T.Group(),'Van',0x123458,0,0,'PatrolVan')]){
      const [m]=meshesOf(o);assert.ok(tris(m.geometry)<2500);assert.equal(m.geometry.userData.pieces.filter(p=>p.kind==='wheel').length,4)
    }
  }finally{blender.Van=kept}
})
