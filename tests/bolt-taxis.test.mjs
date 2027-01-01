// B1616: most taxis are ride-hailing hatches and estates with the brand's wordmark on the front doors.
import test from 'node:test'
import assert from 'node:assert/strict'
import {brand,takso,share,fleet,taxiLook,taxiPaint,bodyOf,isBolt,cabPaint,cabName,isDark,plates,platesOf,screen,doorDecal} from '../public/bolt-rules.js'
import {hsl,GLASS,HEAD,TAIL,PAINT} from '../public/car-shine-rules.js'
import {T,vehicle,painted} from '../public/art.js'
import {decalGeometry,hailCar} from '../public/hatch-art.js'
import {statSync} from 'node:fs'
import {blender,looks,load} from '../public/sport-model.js'
import {liteShape} from '../public/car-lite.js'
import {standIn,stands} from '../public/far-cars-rules.js'
import {spots} from '../public/lamp-rules.js'
import {stickersOf} from '../public/stickers-rules.js'
import {doing} from '../public/players-rules.js'
import {validState} from '../server/state.mjs'
import {wheelSpots} from '../public/tyres.js'

// The marks are drawn on a canvas; here nothing of the picture itself is looked at.
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true})})}

// Traffic taxis are every fifth plain car of a stretch: ids "x,z,seed" with seed % 5 === 3 (road-art.js).
const ids=n=>Array.from({length:n},(_,i)=>[300*(i%37),-300*(i%23),5*i+3].join(','))

test('about four taxis in five are ride-hailing cars, picked from the id the same way every time',()=>{
  const all=ids(20000),bolt=all.filter(id=>taxiLook(id)).length/all.length
  assert.ok(bolt>.75&&bolt<.85,String(bolt))
  assert.equal(share,.8)
  for(const id of all.slice(0,500)){
    assert.deepEqual(taxiLook(id),taxiLook(id))
    assert.equal(taxiPaint(id),taxiLook(id)?.paint??takso)
  }
  // Neighbouring seeds do not all come out alike.
  assert.ok(new Set(all.slice(0,40).map(taxiPaint)).size>=4)
})

test('they come in white, silver, dark grey and black, mostly the estate, and the paint names the body',()=>{
  const family=hex=>{const [,s,l]=hsl(hex);return l>.85&&s<.3?'white':s<.2?l>.6?'silver':l>.17?'grey':'black':'colour'}
  assert.deepEqual(new Set(fleet.map(([paint])=>family(paint))),new Set(['white','silver','grey','black']))
  assert.equal(new Set(fleet.map(([paint])=>paint)).size,fleet.length)
  assert.ok(!fleet.some(([paint])=>paint===takso))
  const counts={Touring:0,Hatch:0},whites={white:0,other:0}
  for(const id of ids(20000)){const l=taxiLook(id);if(!l)continue;counts[l.body]++;whites[family(l.paint)==='white'?'white':'other']++}
  assert.ok(counts.Touring>counts.Hatch*2&&counts.Hatch>0,JSON.stringify(counts))
  assert.ok(whites.white>whites.other*.4,JSON.stringify(whites))
  for(const [paint,body] of fleet)assert.equal(bodyOf(paint),body)
  assert.equal(bodyOf(takso),null)
  // The brand: one constant names it and colours it.
  assert.equal(brand.name,'Bolt');assert.match(brand.green,/^#[0-9a-f]{6}$/i)
})

test('a ride-hailing taxi is still a taxi: flags, rides, labels, stickers and far stand-ins',()=>{
  const [paint]=fleet[0]
  assert.ok(isBolt(true,paint));assert.ok(!isBolt(false,paint));assert.ok(!isBolt(true,takso));assert.ok(!isBolt(true,undefined))
  assert.equal(cabPaint(paint),paint);assert.equal(cabPaint(0x1f5fd6),takso);assert.equal(cabPaint(undefined),takso)
  assert.equal(cabName(true,paint),brand.name);assert.equal(cabName(true,takso),'taxi')
  // A stolen one is a taxi ride in its own paint, which the server keeps.
  assert.ok(validState('city',{'ride:a':{id:'a',type:'Car',x:0,z:0,a:0,taxi:true,color:paint}}))
  // B1027: no bumper stickers on any taxi.
  for(const id of ids(300))assert.deepEqual(stickersOf(id,'Car',{taxi:true}),[])
  // The players list names the driver.
  const city={room:'city',ride:'Car',cab:true}
  assert.equal(doing({...city,color:paint}),brand.of+' juht');assert.equal(doing({...city,color:takso}),'Taksojuht');assert.equal(doing(city),'Taksojuht')
  // B1543: the green TAKSO keeps its roof light at any distance; the ride-hailing car has none and goes plain far off.
  const car={type:'Car',taxi:true}
  assert.ok(stands({...car,color:paint}));assert.ok(!stands({...car,color:takso}))
  assert.ok(!stands({...car,color:paint,stolen:true}))
})

test('the wordmark sits on both front doors and reads from outside; the sticker low in the windscreen',()=>{
  // acts.js doors.Hatch: the front door from z -.7 to .4, between the sill .27 and the waist .945.
  const doors=plates.filter(q=>q[3]===0),sticker=plates.filter(q=>q[3]===1)
  assert.equal(doors.length,2);assert.equal(sticker.length,1)
  for(const [c,u,v] of doors){
    assert.ok(Math.abs(c[0])>.868&&Math.abs(c[0])<.89,String(c))
    assert.ok(c[2]-Math.abs(u[2])>=-.7&&c[2]+Math.abs(u[2])<=.4,'within the front door')
    assert.ok(c[1]-v[1]>=.27&&c[1]+v[1]<=.8,'below the window')
    const n=new T.Vector3(...u).cross(new T.Vector3(...v))
    assert.ok(n.x*Math.sign(c[0])>0,'faces out')
    // Read from outside, the word runs from the front of the car to the back.
    const right=new T.Vector3(...u).normalize(),eye=new T.Vector3(-Math.sign(c[0]),0,0),screenRight=eye.clone().cross(new T.Vector3(0,1,0))
    assert.ok(right.dot(screenRight)>.99)
  }
  assert.deepEqual(doors[0][0].map((x,i)=>i?x:-x),doors[1][0],'mirrored')
  const [[c,u,v]]=sticker,n=new T.Vector3(...u).cross(new T.Vector3(...v)).normalize()
  // On the passenger's (right, +x) side, on the plane of the windscreen and just outside it, facing forward and up.
  assert.ok(c[0]>0&&c[0]+Math.abs(u[0])<.5)
  const [y0,z0]=screen.low,[y1,z1]=screen.high,off=((c[1]-y0)*(z1-z0)-(c[2]-z0)*(y1-y0))/Math.hypot(y1-y0,z1-z0)
  assert.ok(Math.abs(off)<.02,String(off))
  assert.ok(n.z<-.3&&n.y>.5,n.toArray().join())
  assert.ok(c[1]-y0<(y1-y0)/2,'low in the windscreen')
  // One geometry for all of them: two triangles a plate.
  const geo=decalGeometry();assert.equal(geo.attributes.position.count,plates.length*6);assert.equal(decalGeometry(),geo)
})

test('both bodies ride as a Car and keep glass, lamps and paint in their one baked mesh',()=>{
  for(const body of ['Touring','Hatch'])for(const [paint] of fleet){
    const o=vehicle(new T.Group(),'Car',paint,0,0,body),meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m)})
    assert.equal(meshes.length,1,body);assert.equal(meshes[0].material,painted)
    const c=meshes[0].geometry.attributes.color,kinds=new Set();for(let i=0;i<c.count;i++)kinds.add(Math.floor(c.getX(i)/2))
    for(const want of [GLASS,HEAD,TAIL,PAINT])assert.ok(kinds.has(want),body+' '+want)
    meshes[0].geometry.computeBoundingBox();const {min,max}=meshes[0].geometry.boundingBox
    // About the plain car's size (thing-rules.js hulls.Car 1.95 x 4.5, 1.45 high), the estate the longer.
    assert.ok(max.z-min.z>4.2&&max.z-min.z<4.7&&max.y<1.55,body+' '+(max.z-min.z)+' '+max.y)
  }
  assert.ok(wheelSpots.Car)
})

test('an opened front door takes its wordmark with it and the opening hides the body\'s copy',()=>{
  // acts.js doors.Hatch; the leaf is a .06 thick panel swinging about y at its hinge.
  const d={half:.875,hinge:-.7,length:1.1,sill:.27,waist:.945}
  for(const side of [-1,1]){
    const {opening:[x,y,z,w,h,l],plate:[c,u,v],leaf}=doorDecal(d,side),[body]=plates.filter(([m,,,k])=>k===0&&Math.sign(m[0])===side)
    // Shut (swing 0) the leaf's wordmark lies over the body's, just outside the leaf's skin, reading the same way.
    const shut=c.map((n,i)=>n+leaf[i])
    assert.ok(Math.abs(shut[1]-body[0][1])<1e-9&&Math.abs(shut[2]-body[0][2])<1e-9)
    assert.ok(side*shut[0]>side*leaf[0]+.03&&side*shut[0]<side*leaf[0]+.04)
    assert.deepEqual(u,body[1]);assert.deepEqual(v,body[2])
    // Swung open (acts.js leaf.rotation.y = side * 1.15) its centre moves away from the car with the door.
    const a=side*1.15,open=[leaf[0]+c[0]*Math.cos(a)+c[2]*Math.sin(a),c[1],leaf[2]-c[0]*Math.sin(a)+c[2]*Math.cos(a)]
    assert.ok(side*open[0]>side*body[0][0]+.3,String(open))
    // The body's wordmark is inside the dark opening, so nothing of it hangs in the air while the door is open.
    assert.ok(Math.abs(x)-w/2<Math.abs(body[0][0])-.005&&Math.abs(x)+w/2>Math.abs(body[0][0])+.01)
    assert.ok(y-h/2<=body[0][1]-body[2][1]&&y+h/2>=body[0][1]+body[2][1])
    assert.ok(z-l/2<=body[0][2]-Math.abs(body[1][2])&&z+l/2>=body[0][2]+Math.abs(body[1][2]))
  }
})

const boxOf=geo=>{geo.computeBoundingBox();return geo.boundingBox},tris=geo=>(geo.index?geo.index.count:geo.attributes.position.count)/3
test('hatch.glb holds both bodies with a wheel and two plainer bodies each, in the proportions of a compact car',()=>{
  assert.ok(statSync(new URL('../public/models/hatch.glb',import.meta.url)).size<250e3)
  for(const [body,length] of [['Hatch',4.33],['Touring',4.6]]){
    const parts=blender[body];assert.ok(parts,body)
    for(const name of ['paint','glass','head','tail','black','wheel_tyre','wheel_rim','lod1_paint','lod1_glass','lod1_head','lod1_tail','lod2_paint','lod2_head','lod2_tail'])assert.ok(parts.has(name),body+' '+name)
    for(const name of parts.keys())assert.ok(name.replace(/^(wheel|lod1|lod2)_/,'') in looks,name)
    const {min,max}=boxOf(parts.get('paint')),side=boxOf(parts.get('well')) // the mirrors stand out past the flanks
    assert.ok(Math.abs(max.z-min.z-length)<.04,body+' '+(max.z-min.z));assert.ok(Math.abs(side.max.x*2-1.76)<.02,String(side.max.x))
    assert.ok(max.y>1.46&&max.y<1.49&&min.y>.14,String(max.y))
    // The front faces -z, and each lamp's glow (lamps.js) sits on its lens.
    const head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail')),{front,rear}=spots[body]
    assert.ok(head.max.z<-1.5&&tail.min.z>1.3)
    assert.ok(front[0]<head.max.x&&front[1]>head.min.y&&front[1]<head.max.y&&front[2]>=head.min.z-.03&&front[2]<=head.max.z,String(front))
    assert.ok(rear[0]<tail.max.x&&rear[1]>tail.min.y&&rear[1]<tail.max.y&&rear[2]>=tail.min.z&&rear[2]<=tail.max.z+.03,rear+' '+tail.max.z)
    const tyre=boxOf(parts.get('wheel_tyre'));assert.ok(Math.abs(tyre.max.y-wheelSpots[body][3]/2)<.006)
  }
})
test('such a car is two draws (body, marks), at most as heavy as the sports car class, and has its own far shape',()=>{
  for(const [paint,body] of [[0xf1f1ec,'Touring'],[0xe8e6df,'Hatch']]){
    const o=hailCar(new T.Group(),paint),meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m)})
    assert.equal(meshes.length,2);assert.equal(o.userData.body,body);assert.equal(o.userData.shell,'Car')
    const geo=meshes.find(m=>m.material===painted).geometry;assert.ok(tris(geo)<8000,String(tris(geo)))
    const wheels=geo.userData.pieces.filter(p=>p.kind==='wheel');assert.equal(wheels.length,4)
    for(const p of wheels)assert.ok(Math.abs(Math.abs(new T.Vector3().setFromMatrixPosition(p.matrix).x)-wheelSpots[body][0])<1e-6)
    assert.equal(standIn({type:'Car',taxi:true,color:paint}),body);assert.equal(standIn({type:'Car',color:paint}),'Car');assert.equal(standIn({type:'Car',taxi:true,color:takso}),'Saloon')
    assert.ok(tris(liteShape(body))<900,String(tris(liteShape(body))))
    // The wordmark lies just outside the door's surface all over, not in it and not far off it.
    const mesh=new T.Mesh(blender[body].get('paint'),new T.MeshBasicMaterial({side:T.DoubleSide}))
    for(const [c,u,v] of plates.filter(q=>q[3]===0))for(const s of [-1,0,1])for(const t of [-1,0,1]){
      const x=Math.sign(c[0]),hit=new T.Raycaster(new T.Vector3(x*3,c[1]+t*v[1],c[2]+s*u[2]),new T.Vector3(-x,0,0)).intersectObject(mesh)[0],gap=x*(c[0]-hit.point.x)
      assert.ok(gap>.002&&gap<.026,body+' '+gap)
    }
    const [m,,,]=plates.find(q=>q[3]===1),glass=new T.Mesh(blender[body].get('glass'),new T.MeshBasicMaterial({side:T.DoubleSide}))
    const hit=new T.Raycaster(new T.Vector3(m[0],m[1],-5),new T.Vector3(0,0,1)).intersectObject(glass)[0];assert.ok(hit.point.z-m[2]>0&&hit.point.z-m[2]<.05,'sticker '+(hit.point.z-m[2]))
  }
})
test('without the file the hand-built bodies stand in',async()=>{
  const warn=console.warn;console.warn=()=>{}
  try{assert.deepEqual(await load('gone.glb',['Hatch','Touring']),{Hatch:null,Touring:null})}finally{console.warn=warn}
  const kept={...blender}
  try{
    blender.Hatch=blender.Touring=null
    // A paint no test above has baked.
    for(const body of ['Hatch','Touring']){
      const o=vehicle(new T.Group(),'Car',0x123456,0,0,body),meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m)})
      assert.equal(meshes.length,1);const geo=meshes.find(m=>m.material===painted).geometry
      assert.ok(tris(geo)<2500,String(tris(geo)));assert.equal(geo.userData.pieces.filter(p=>p.kind==='wheel').length,4)
    }
  }finally{Object.assign(blender,kept)}
})

test('B1616 the wordmark is white on the dark cars, green on the light ones, also on a door that swings open',()=>{
  assert.deepEqual(fleet.filter(([paint])=>!isDark(paint)).map(([paint])=>paint),[0xf1f1ec,0xc3c9cf,0xe8e6df])
  assert.equal(platesOf(false),plates)
  assert.deepEqual(platesOf(true).map(p=>p[3]),[2,2,1])
  assert.deepEqual(platesOf(true).map(p=>p.slice(0,3)),plates.map(p=>p.slice(0,3)))
  const d={half:.875,hinge:-.7,length:1.1,sill:.27,waist:.945}
  for(const side of [-1,1]){assert.equal(doorDecal(d,side).plate[3],0);assert.equal(doorDecal(d,side,true).plate[3],2)}
  const [light,dark]=[decalGeometry(false),decalGeometry(true)]
  assert.equal(decalGeometry(true),dark);assert.deepEqual([...dark.attributes.position.array],[...light.attributes.position.array])
  // Each word has its own strip of the picture: the white one below, the green one on top, none in the sticker's.
  const strip=(geo,i)=>[...geo.attributes.uv.array].filter((_,k)=>k%2&&Math.floor(k/12)===i),top=strip(light,0),low=strip(dark,0),tag=strip(light,2)
  assert.ok(Math.min(...top)>=Math.max(...tag)&&Math.min(...tag)>=Math.max(...low));assert.equal(Math.min(...low),0);assert.equal(Math.max(...top),1)
})
