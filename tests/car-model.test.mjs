// B1819: the ordinary car made in Blender (tools/blender/car.py, public/models/car.glb, sport-model.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,vehicle} from '../public/art.js'
import {painted} from '../public/prims-art.js'
import {blender,looks,load} from '../public/sport-model.js'
import {liteShape} from '../public/car-lite.js'
import {bodyShape,wholeShape,standing} from '../public/parked-cars.js'
import {hulls} from '../public/thing-rules.js'
import {vehicles} from '../public/motion.js'
import {body as solid,top} from '../public/car-bodies.js'
import {wheelSpots} from '../public/tyres.js'
import {spots} from '../public/lamp-rules.js'
import {GLASS,HEAD,TAIL,PAINT} from '../public/car-shine-rules.js'
import {cab} from '../public/taxi.js'
import {cabBody,shapeType} from '../public/cab-body.js'
import {takso} from '../public/bolt-rules.js'
import {fakeCanvas} from './helpers/canvas.mjs'

const boxOf=geo=>{geo.computeBoundingBox();return geo.boundingBox},tris=geo=>(geo.index?geo.index.count:geo.attributes.position.count)/3
const meshesOf=o=>{const list=[];o.traverse(m=>{if(m.isMesh)list.push(m)});return list}
const kinds=geo=>{const c=geo.attributes.color,s=new Set();for(let i=0;i<c.count;i++)s.add(c.getX(i)<0?PAINT:Math.floor(c.getX(i)/2));return s}
test('car.glb holds the body, a wheel and two plainer bodies in the proportions of a compact hatchback',()=>{
  const parts=blender.Car;assert.ok(parts,'models/car.glb loads')
  assert.ok(statSync(new URL('../public/models/car.glb',import.meta.url)).size<125e3)
  for(const name of ['paint','glass','head','tail','black','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod2_paint','lod2_glass','lod2_head','lod2_tail'])assert.ok(parts.has(name),name)
  for(const name of parts.keys())assert.ok(name.replace(/^(wheel|lod1|lod2)_/,'') in looks,name)
  const {min,max}=boxOf(parts.get('paint')),flank=boxOf(parts.get('well')).max.x*2,[w,l]=hulls.Car.size
  assert.ok(Math.abs(max.z-min.z-4.2)<.05,String(max.z-min.z));assert.ok(Math.abs(flank-1.78)<.03,String(flank))
  assert.ok(max.y>1.47&&max.y<1.52&&min.y>.14,min.y+' '+max.y);assert.ok(max.x<w/2+.08&&max.z<l/2&&min.z>-l/2)
  const [track,front,rear,size]=wheelSpots.Car,tyre=boxOf(parts.get('wheel_tyre'))
  assert.ok(Math.abs(tyre.max.y-size/2)<.006);assert.ok(track+tyre.max.x<flank/2+.01,'the wheels stand in the arches')
  assert.ok(-front===rear&&rear-front>2.55&&rear-front<2.75)
  // The front faces -z, and each lamp's glow (lamps.js) sits on its lens.
  const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front:f,rear:r}=spots.Car
  assert.ok(head.max.z<-1.5&&tail.min.z>1.3)
  assert.ok(f[0]<head.max.x&&f[1]>head.min.y&&f[1]<head.max.y&&f[2]>=head.min.z-.04&&f[2]<=head.max.z,f+' '+head.min.z)
  assert.ok(r[0]<tail.max.x&&r[1]>tail.min.y&&r[1]<tail.max.y&&r[2]>=tail.min.z&&r[2]<=tail.max.z+.03,r+' '+tail.max.z)
})
test('a driven car is one baked mesh with its glass, lamps, paint, four wheels and two wipers, no heavier than the taxi hatch',()=>{
  const o=vehicle(new T.Group(),'Car',0x1f5fd6),list=meshesOf(o);assert.equal(list.length,1);assert.equal(list[0].material,painted)
  const geo=list[0].geometry,k=kinds(geo);for(const want of [GLASS,HEAD,TAIL,PAINT])assert.ok(k.has(want),String(want))
  assert.ok(tris(geo)<=tris(meshesOf(vehicle(new T.Group(),'Car',0x1f5fd6,0,0,'Hatch'))[0].geometry),String(tris(geo)))
  const wheels=geo.userData.pieces.filter(p=>p.kind==='wheel'),[track,front,rear,size]=wheelSpots.Car
  assert.equal(wheels.length,4);assert.equal(wheels.filter(p=>p.front).length,2);assert.equal(geo.userData.pieces.filter(p=>p.kind==='wiper').length,2)
  for(const p of wheels){const at=new T.Vector3().setFromMatrixPosition(p.matrix);assert.ok(Math.abs(Math.abs(at.x)-track)<1e-6&&[front,rear].includes(+at.z.toFixed(2))&&p.radius===size/2)}
})
test('the far and the parked shapes are its own plainer bodies, light, in the same outline',()=>{
  const all=boxOf(blender.Car.get('paint')),g=new T.Group();standing(g,[{x:0,y:0,z:0,a:0,type:'Car',color:0xffffff}])
  const far=g.children[0].geometry
  // The hand-built ones had 828, 468 and 182 triangles.
  assert.ok(tris(liteShape('Car'))<650,String(tris(liteShape('Car'))));assert.ok(tris(bodyShape('Car'))<600,String(tris(bodyShape('Car'))));assert.ok(tris(far)<230,String(tris(far)))
  for(const [name,geo] of Object.entries({lite:liteShape('Car'),near:bodyShape('Car'),far})){
    const {min,max}=boxOf(geo),k=kinds(geo);for(const want of [GLASS,HEAD,TAIL,PAINT])assert.ok(k.has(want),name+' '+want)
    assert.ok(Math.abs(max.y-1.49)<.03&&Math.abs(max.z-all.max.z)<(name==='far'?.13:.08)&&Math.abs(min.z-all.min.z)<.08,name+' '+[max.y,min.z,max.z])
  }
  assert.equal(tris(wholeShape('Car')),tris(meshesOf(vehicle(new T.Group(),'Car',0x2f9e5b))[0].geometry))
})
test('one stands on the roof, the bonnet and the glass where the model has them',()=>{
  const b=solid(0,0,0,'Car',0),mesh=meshesOf(vehicle(new T.Group(),'Car',0x2f9e5b))[0],shown=new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
  for(let z=-1.95;z<=1.85;z+=.15){
    const hit=new T.Raycaster(new T.Vector3(.2,3,z),new T.Vector3(0,-1,0)).intersectObject(shown)[0].point.y,by=top(b,.2,z)-hit
    assert.ok(Math.abs(by)<.17,z.toFixed(2)+' '+by.toFixed(3))
  }
})
test('the TAKSO wears its checks and its roof light on the body, not in the air or in it',()=>{
  globalThis.document=fakeCanvas()
  // On the family saloon's body, and on the ordinary car's when saloon.glb is missing.
  const kept=blender.Saloon
  try{
    for(const [body,middle] of [['Saloon',.35],['Car',.1]]){
      if(body==='Car')blender.Saloon=null
      const o=cab(new T.Group()),list=meshesOf(o),paint=new T.Mesh(blender[body].get('paint'),new T.MeshBasicMaterial({side:T.DoubleSide})),trim=boxOf(list[1].geometry)
      assert.equal(list.length,3,'the body, the trim and the roof light\'s word');assert.equal(o.userData.shell,'Car');assert.equal(o.userData.body,body==='Car'?undefined:body)
      const wheels=list[0].geometry.userData.pieces.filter(p=>p.kind==='wheel').map(p=>new T.Vector3().setFromMatrixPosition(p.matrix))
      assert.ok(wheels.length===4&&wheels.every(q=>Math.abs(Math.abs(q.z)-wheelSpots[body][2])<1e-6),body)
      for(const z of [-.9,-.7,0,.7,.9])for(const y of [.55,.62,.7]){
        const flank=new T.Raycaster(new T.Vector3(3,y,z),new T.Vector3(-1,0,0)).intersectObject(paint)[0].point.x,gap=trim.max.x-flank
        assert.ok(gap>.005&&gap<.05,body+' '+[y,z,gap])
      }
      // The light's foot: from its lowest point up it stands in the roof under its middle, and its white part over it.
      const at=list[1].geometry.attributes.position,foot=Math.min(...Array.from({length:at.count},(_,i)=>at.getY(i)).filter(y=>y>1.2))
      const roof=(x,z)=>new T.Raycaster(new T.Vector3(x,3,z),new T.Vector3(0,-1,0)).intersectObject(paint)[0].point.y
      assert.ok(foot<roof(0,middle)+.001&&foot>roof(0,middle)-.05,body+' '+foot+' '+roof(0,middle))
      if(body==='Saloon')for(const x of [-.45,.45])for(const z of [.2,.5])assert.ok(foot<roof(x,z)+.002,'no gap at the corners '+[x,z,foot,roof(x,z)])
      assert.ok(Math.abs(list[2].position.z-middle)<1e-6&&list[2].position.y-.11>roof(0,middle))
    }
  }finally{blender.Saloon=kept}
})
test('a classic taxi has the measures of the saloon it is drawn as and rides as a Car',()=>{
  assert.equal(cabBody(takso),'Saloon');assert.equal(cabBody(0xf1f1ec),'Touring')
  assert.equal(shapeType('Car',true,takso),'Saloon');assert.equal(shapeType('Car',true,undefined),'Saloon')
  assert.equal(shapeType('Car',true,0xf1f1ec),'Car');assert.equal(shapeType('Car',false,takso),'Car');assert.equal(shapeType('Van',true,takso),'Van')
  assert.ok(solid(0,0,0,shapeType('Car',true,takso),0).stand)
  const kept=blender.Saloon
  try{blender.Saloon=null;assert.equal(cabBody(takso),null);assert.equal(shapeType('Car',true,takso),'Car')}finally{blender.Saloon=kept}
})
test('without the file the hand-built car stands in, as narrow',async()=>{
  const warn=console.warn;console.warn=()=>{}
  try{assert.deepEqual(await load('gone.glb',['Car']),{Car:null})}finally{console.warn=warn}
  const kept=blender.Car
  try{
    blender.Car=null
    const [m]=meshesOf(vehicle(new T.Group(),'Car',0x123457)),{min,max}=boxOf(m.geometry) // a paint no test above has baked
    assert.ok(tris(m.geometry)<2500);assert.equal(m.geometry.userData.pieces.filter(p=>p.kind==='wheel').length,4);assert.ok(max.x-min.x<2.05)
  }finally{blender.Car=kept}
})
// B1819: the family saloon and its estate (tools/blender/saloon.py, public/models/saloon.glb and wagon.glb).
const family={Saloon:4.77,Wagon:4.55}
test('saloon.glb and wagon.glb hold a body, a wheel and two plainer bodies each, inside their collision size',()=>{
  for(const [type,long] of Object.entries(family)){
    assert.ok(statSync(new URL('../public/models/'+type.toLowerCase()+'.glb',import.meta.url)).size<125e3,type)
    const parts=blender[type];assert.ok(parts,type)
    for(const name of ['paint','glass','head','tail','black','chrome','white','amber','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod2_paint','lod2_glass','lod2_head','lod2_tail'])assert.ok(parts.has(name),type+' '+name)
    for(const name of parts.keys())assert.ok(name.replace(/^(wheel|lod1|lod2)_/,'') in looks,name)
    const {min,max}=boxOf(parts.get('paint')),flank=boxOf(parts.get('well')).max.x*2,[w,l]=hulls[type].size
    assert.ok(Math.abs(max.z-min.z-long)<.05,type+' '+(max.z-min.z));assert.ok(flank>1.78&&flank<=w,type+' '+flank)
    assert.ok(max.z<=l/2&&min.z>=-l/2&&l<long+.1,type+' '+[min.z,max.z]);assert.ok(max.x<w/2+.14,'only the mirrors stand out')
    assert.ok(Math.abs(max.y-hulls[type].high)<.03,type+' '+max.y)
    const [track,front,rear,size]=wheelSpots[type],tyre=boxOf(parts.get('wheel_tyre'))
    assert.ok(Math.abs(tyre.max.y-size/2)<.006);assert.ok(track+tyre.max.x<flank/2+.01);assert.ok(-front===rear)
    const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front:f,rear:r}=spots[type]
    assert.ok(f[0]<head.max.x&&f[1]>head.min.y&&f[1]<head.max.y&&f[2]>=head.min.z-.04&&f[2]<=head.max.z,type+' '+f+' '+head.min.z)
    assert.ok(r[0]<tail.max.x&&r[1]>tail.min.y&&r[1]<tail.max.y&&r[2]>=tail.min.z&&r[2]<=tail.max.z+.03,type+' '+r+' '+tail.max.z)
  }
  // Told apart by the back: behind the rear axle the saloon has a low boot, the estate its roof.
  const over=(type,z)=>new T.Raycaster(new T.Vector3(.2,3,z),new T.Vector3(0,-1,0)).intersectObject(new T.Mesh(blender[type].get('paint'),new T.MeshBasicMaterial({side:T.DoubleSide})))[0].point.y
  assert.ok(over('Saloon',1.85)<1.1&&over('Wagon',1.85)>1.35)
  assert.ok(boxOf(blender.Saloon.get('glass')).max.z<1.9,'the window of the saloon ends ahead of the boot');assert.ok(boxOf(blender.Wagon.get('glass')).max.z>2.15)
})
// B1819: the estate and the tall SUV of the traffic (tools/blender/estate.py, public/models/estate.glb and suv.glb).
const tall={Estate:4.73,SUV:4.79},heights={Saloon:1.44,Wagon:1.43,Estate:1.42,SUV:1.69}
test('estate.glb and suv.glb hold a body, a wheel and two plainer bodies each, inside their collision size',()=>{
  for(const [type,long] of Object.entries(tall)){
    assert.ok(statSync(new URL('../public/models/'+type.toLowerCase()+'.glb',import.meta.url)).size<125e3,type)
    const parts=blender[type];assert.ok(parts,type)
    for(const name of ['paint','glass','head','tail','black','chrome','white','amber','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod2_paint','lod2_glass','lod2_head','lod2_tail'])assert.ok(parts.has(name),type+' '+name)
    for(const name of parts.keys())assert.ok(name.replace(/^(wheel|lod1|lod2)_/,'') in looks,name)
    const {min,max}=boxOf(parts.get('paint')),flank=boxOf(parts.get('well')).max.x*2,[w,l]=hulls[type].size
    assert.ok(Math.abs(max.z-min.z-long)<.05,type+' '+(max.z-min.z));assert.ok(flank>1.8&&flank<=w,type+' '+flank)
    assert.ok(max.z<=l/2&&min.z>=-l/2&&l<long+.12,type+' '+[min.z,max.z]);assert.ok(max.x<w/2+.14,'only the mirrors stand out')
    assert.ok(Math.abs(max.y-hulls[type].high)<.03,type+' '+max.y)
    const [track,front,rear,size,roof]=wheelSpots[type],tyre=boxOf(parts.get('wheel_tyre'))
    assert.ok(Math.abs(tyre.max.y-size/2)<.007);assert.ok(track+tyre.max.x<flank/2+.01);assert.ok(-front===rear);assert.ok(roof>=max.y)
    const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front:f,rear:r}=spots[type]
    assert.ok(f[0]<head.max.x&&f[1]>head.min.y&&f[1]<head.max.y&&f[2]>=head.min.z-.04&&f[2]<=head.max.z,type+' '+f+' '+head.min.z)
    assert.ok(r[0]<tail.max.x&&r[1]>tail.min.y&&r[1]<tail.max.y&&r[2]>=tail.min.z&&r[2]<=tail.max.z+.03,type+' '+r+' '+tail.max.z)
    // Their mark: the tail lamps run up the rear pillars beside the window.
    const glass=boxOf(parts.get('glass'));assert.ok(tail.max.y>glass.max.y-.08&&tail.min.y<glass.min.y-.15,type+' '+tail.max.y)
  }
  assert.ok(hulls.SUV.high-hulls.Estate.high>.25&&boxOf(blender.SUV.get('paint')).min.y-boxOf(blender.Estate.get('paint')).min.y>.1,'the SUV stands taller and higher off the road')
})
// B1883: the crossover and the rear-engined coupe of the make Põrsas (tools/blender/crossover.py, coupe.py).
const small={Crossover:4.59,Coupe:4.24}
test('crossover.glb and coupe.glb hold a body, a wheel and two plainer bodies each, inside their collision size',()=>{
  for(const [type,long] of Object.entries(small)){
    assert.ok(statSync(new URL('../public/models/'+type.toLowerCase()+'.glb',import.meta.url)).size<125e3,type)
    const parts=blender[type];assert.ok(parts,type)
    for(const name of ['paint','glass','head','tail','black','chrome','white','amber','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod2_paint','lod2_glass','lod2_head','lod2_tail'])assert.ok(parts.has(name),type+' '+name)
    for(const name of parts.keys())assert.ok(name.replace(/^(wheel|lod1|lod2)_/,'') in looks,name)
    const {min,max}=boxOf(parts.get('paint')),flank=boxOf(parts.get('well')).max.x*2,[w,l]=hulls[type].size
    assert.ok(Math.abs(max.z-min.z-long)<.05,type+' '+(max.z-min.z));assert.ok(flank<=w&&flank>w-.12,type+' '+flank)
    assert.ok(max.z<=l/2&&min.z>=-l/2&&l<long+.12,type+' '+[min.z,max.z]);assert.ok(max.x<w/2+.14,'only the mirrors stand out')
    assert.ok(Math.abs(max.y-hulls[type].high)<.03,type+' '+max.y)
    const [track,front,rear,size,roof]=wheelSpots[type],tyre=boxOf(parts.get('wheel_tyre'))
    assert.ok(Math.abs(tyre.max.y-size/2)<.007);assert.ok(track+tyre.max.x<flank/2+.01);assert.ok(-front===rear);assert.ok(roof>=max.y)
    const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front:f,rear:r}=spots[type]
    assert.ok(f[0]<head.max.x&&f[1]>head.min.y&&f[1]<head.max.y&&f[2]>=head.min.z-.04&&f[2]<=head.max.z,type+' '+f+' '+head.min.z)
    assert.ok(r[0]<tail.max.x&&r[1]>tail.min.y&&r[1]<tail.max.y&&r[2]>=tail.min.z&&r[2]<=tail.max.z+.03,type+' '+r+' '+tail.max.z)
  }
  // Told apart from the others: the crossover is lower and shorter than the SUV, the coupe the lowest but the Sport.
  assert.ok(hulls.SUV.high-hulls.Crossover.high>.08&&hulls.SUV.size[1]-hulls.Crossover.size[1]>.12)
  assert.ok(hulls.Coupe.high<hulls.Saloon.high&&hulls.Coupe.high>hulls.Sport.high)
  // The family's marks (B1883): a round lamp up in the end of each wing, the bonnet between them lower; the coupe has one
  // red band across the back, the crossover (B1904) a long lamp round each corner; the coupe's roof falls in one line to the tail, without a step for a boot.
  for(const type of Object.keys(small)){
    const shown=new T.Group();for(const k of ['paint','glass','head','tail','black'])shown.add(new T.Mesh(blender[type].get(k),new T.MeshBasicMaterial({side:T.DoubleSide})))
    const over=(x,z)=>new T.Raycaster(new T.Vector3(x,3,z),new T.Vector3(0,-1,0)).intersectObject(shown)[0].point.y
    const {front:f}=spots[type];assert.ok(over(f[0],f[2]+.25)>over(0,f[2]+.25)+(type==='Coupe'?.08:-.08),type+' wings by the bonnet')
    const band=blender[type].get('tail'),seen=new T.Mesh(band,new T.MeshBasicMaterial({side:T.DoubleSide})),y=type==='Coupe'?.55:.98
    for(let x=-.7;x<=.7;x+=.1)if(type==='Coupe'||Math.abs(x)>.45)assert.ok(new T.Raycaster(new T.Vector3(x,y,4),new T.Vector3(0,0,-1)).intersectObject(seen).length,type+' red at '+x.toFixed(1))
    if(type==='Coupe')for(let z=.4;z<1.35;z+=.1)assert.ok(over(.1,z+.1)<over(.1,z),'falls at '+z.toFixed(1))
  }
})
Object.assign(heights,{Crossover:1.61,Coupe:1.34})
// B1884: the big saloon, the square one of the eighties and the moped car (tools/blender/pemm.py, laada.py, aiksamm.py).
const seen={Pemm:{long:4.77,file:125e3,most:7000},Laada:{long:4.16,file:90e3,most:4800},Aiksamm:{long:2.85,file:75e3,most:3700},
  Aukude:{long:4.86,file:125e3,most:7000},Toidujota:{long:4.57,file:125e3,most:7000},Tosla:{long:4.62,file:125e3,most:7000}, // round 2
  Hiiluks:{long:5.08,file:125e3,most:7000},Fantoom:{long:5.33,file:125e3,most:7000}} // round 3
Object.assign(heights,{Pemm:1.447,Laada:1.446,Aiksamm:1.529,Aukude:1.421,Toidujota:1.658,Tosla:1.424,Hiiluks:1.79,Fantoom:1.56})
test('pemm.glb, laada.glb, aiksamm.glb, aukude.glb, toidujota.glb, tosla.glb, hiiluks.glb and fantoom.glb hold a body, a wheel and two plainer bodies each, inside their collision size',()=>{
  for(const [type,{long,file,most}] of Object.entries(seen)){
    assert.ok(statSync(new URL('../public/models/'+type.toLowerCase()+'.glb',import.meta.url)).size<file,type)
    const parts=blender[type];assert.ok(parts,type)
    for(const name of ['paint','glass','head','tail','black','chrome','white','amber','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod2_paint','lod2_glass','lod2_head','lod2_tail'])assert.ok(parts.has(name),type+' '+name)
    for(const name of parts.keys())assert.ok(name.replace(/^(wheel|lod1|lod2)_/,'') in looks,name)
    // The bumpers of the square one are bright and black, not paint.
    const ends=['paint','chrome','black'].map(k=>boxOf(parts.get(k))),front=Math.min(...ends.map(b=>b.min.z)),back=Math.max(...ends.map(b=>b.max.z))
    const max=boxOf(parts.get(type==='Toidujota'?'lod1_black':'paint')).max,flank=boxOf(parts.get('well')).max.x*2,[w,l]=hulls[type].size
    assert.ok(Math.abs(back-front-long)<.06,type+' '+(back-front));assert.ok(flank<=w&&flank>w-.12,type+' '+flank)
    assert.ok(back<=l/2+.02&&front>=-l/2-.02,type+' '+[front,back])
    assert.ok(Math.abs(max.y-hulls[type].high)<.03,type+' '+max.y)
    const [track,ahead,rear,size,roof]=wheelSpots[type],tyre=boxOf(parts.get('wheel_tyre'))
    assert.ok(Math.abs(tyre.max.y-size/2)<.007);assert.ok(track+tyre.max.x<flank/2+.01,type);assert.ok(-ahead===rear&&Math.abs(rear*2-vehicles[type].wheelbase)<.01);assert.ok(roof>=max.y)
    const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front:f,rear:r}=spots[type]
    assert.ok(f[0]<head.max.x&&f[1]>head.min.y&&f[1]<head.max.y&&f[2]>=head.min.z-.04&&f[2]<=head.max.z,type+' '+f+' '+head.min.z)
    assert.ok(r[0]<tail.max.x&&r[1]>tail.min.y&&r[1]<tail.max.y&&r[2]>=tail.min.z&&r[2]<=tail.max.z+.03,type+' '+r+' '+tail.max.z)
    assert.ok(tris(meshesOf(vehicle(new T.Group(),type,0x1f5fd6))[0].geometry)<most,type)
  }
  // Told apart by their size: the moped car is the shortest and yet as tall as the ordinary one.
  assert.ok(hulls.Aiksamm.size[1]<3&&hulls.Aiksamm.high>hulls.Car.high&&hulls.Laada.size[0]<hulls.Car.size[0]-.2&&hulls.Pemm.size[1]>hulls.Saloon.size[1])
  assert.ok(hulls.Aukude.size[1]>hulls.Tosla.size[1]-.01&&hulls.Aukude.high<hulls.Estate.high&&hulls.Toidujota.high>hulls.Crossover.high&&hulls.Toidujota.high<hulls.SUV.high)
  assert.ok(hulls.Hiiluks.high>hulls.SUV.high&&Object.values(seen).every(q=>q.long<=seen.Fantoom.long))
})
const every=[...Object.keys(family),...Object.keys(tall),...Object.keys(small),...Object.keys(seen)]
test('each is one baked mesh with four wheels and two wipers; the plainer bodies are light and keep the outline',()=>{
  for(const type of every){
    const list=meshesOf(vehicle(new T.Group(),type,0x1f5fd6));assert.equal(list.length,1);assert.equal(list[0].material,painted)
    const geo=list[0].geometry,k=kinds(geo);for(const want of [GLASS,HEAD,TAIL,PAINT])assert.ok(k.has(want),type+' '+want)
    assert.ok(tris(geo)<7000,type+' '+tris(geo))
    assert.equal(geo.userData.pieces.filter(p=>p.kind==='wheel').length,4);assert.equal(geo.userData.pieces.filter(p=>p.kind==='wiper').length,2)
    const all=boxOf(blender[type].get('paint'))
    for(const [name,q,most] of [['lite',liteShape(type),700],['near',bodyShape(type),700]]){
      const {min,max}=boxOf(q),k=kinds(q);for(const want of [GLASS,HEAD,TAIL,PAINT])assert.ok(k.has(want),type+' '+name+' '+want)
      assert.ok(tris(q)<most,type+' '+name+' '+tris(q))
      assert.ok(Math.abs(max.y-heights[type])<.06&&Math.abs(max.z-all.max.z)<.08&&Math.abs(min.z-all.min.z)<.08,type+' '+name+' '+[max.y,min.z,max.z])
    }
  }
})
test('one stands on the roof, the bonnet, the glass and the boot of each where the model has them',()=>{
  for(const type of every){
    const b=solid(0,0,0,type,0),shown=new T.Mesh(meshesOf(vehicle(new T.Group(),type,0x2f9e5b))[0].geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
    const [from,to]={Coupe:[-1.7,2.1],Laada:[-1.85,1.95],Aiksamm:[-1.15,1.3],Tosla:[-1.9,2.2],Fantoom:[-2.3,2.3]}[type]||[-2.05,2.2]
    for(let z=from;z<=to;z+=.15){
      if(type==='Hiiluks'&&z>1.02&&z<1.2)continue // under its roll bar
      const hit=new T.Raycaster(new T.Vector3(.2,3,z),new T.Vector3(0,-1,0)).intersectObject(shown)[0].point.y,by=top(b,.2,z)-hit
      assert.ok(Math.abs(by)<.17,type+' '+z.toFixed(2)+' '+by.toFixed(3))
    }
  }
})
test('without the files the hand-built cars stand in, on the same wheels',()=>{
  const kept=Object.fromEntries(every.map(type=>[type,blender[type]]))
  try{
    for(const type of every)blender[type]=null
    for(const type of every){
      const [m]=meshesOf(vehicle(new T.Group(),type,0x123458)),wheels=m.geometry.userData.pieces.filter(p=>p.kind==='wheel'),[track,front,rear]=wheelSpots[type]
      assert.ok(tris(m.geometry)<2500);assert.equal(wheels.length,4)
      for(const p of wheels){const at=new T.Vector3().setFromMatrixPosition(p.matrix);assert.ok(Math.abs(Math.abs(at.x)-track)<1e-6&&[front,rear].includes(+at.z.toFixed(2)),type)}
    }
  }finally{Object.assign(blender,kept)}
})
