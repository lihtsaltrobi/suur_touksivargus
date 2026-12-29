// B1815: a bus, tram, coach or train with its doors open has a hole there, and the saloon behind it.
import test from 'node:test'
import assert from 'node:assert/strict'
const ctx=new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
const {T}=await import('../public/art.js')
const {coach}=await import('../public/buses.js'),{build}=await import('../public/coach-art.js'),{coach:car}=await import('../public/trains-art.js')
const {cut,busDoors,coachDoor}=await import('../public/doorway-rules.js'),{kinds}=await import('../public/trains-rules.js')
globalThis.document??={createElement:()=>({getContext:()=>ctx,style:{}}),createElementNS:()=>({style:{}}),addEventListener(){}} // the signs want a canvas

const ray=new T.Raycaster(),mat=new T.MeshBasicMaterial()
// How far in from the side a look goes at (y, along) before it meets something: from 4 m out, straight across.
function look(geo,y,along,side=1,axis='x'){
  const from=axis==='x'?new T.Vector3(4*side,y,along):new T.Vector3(along,y,4*side),to=axis==='x'?new T.Vector3(-side,0,0):new T.Vector3(0,0,-side)
  ray.set(from,to);const hit=ray.intersectObject(new T.Mesh(geo,mat))[0];return hit?4-hit.distance:-9
}
const {models}=await import('../public/transit-model.js'),{shapes}=await import('../public/transit-kinds-rules.js')
const sections=[1,2,'long',4,'old'].flatMap(kind=>shapes[kind].doors.map((_,i)=>[kind,i,i===0,i===shapes[kind].sections-1]))
for(const made of [true,false])test('through the open doors of a bus, trolleybus and tram one sees in, and shut they are shut: '+(made?'from Blender':'the hand-built one'),()=>{
  if(!made)for(const f of ['bus','tram'])models.drop(f)
  for(const [kind,i,first,last] of sections){
    const g=coach(new T.Group(),kind,'1','Kopli',first,last,i),mesh=g.children[0].children[0],shut=mesh.geometry,n=()=>{let k=0;g.traverse(o=>{if(o.isMesh)k++});return k},draws=n()
    const doors=shapes[kind].doors[i],side=doors.at(-1)-1.4
    for(const z of doors)assert.ok(look(shut,1.6,z+.2)>1.2,'shut')
    g.userData.doors(true);assert.notEqual(mesh.geometry,shut);assert.equal(n(),draws,'no draw more')
    for(const z of doors){
      // Free from hip to head across the doorway's width, but for a pole; the floor is there to step on.
      const free=[-.35,-.2,.2,.35].flatMap(u=>[1.1,1.6,2.2].map(y=>look(mesh.geometry,y,z+u)))
      assert.ok(free.filter(x=>x<1.05).length>=9,kind+' '+z+': '+free.map(v=>v.toFixed(2)))
      ray.set(new T.Vector3(.8,1.2,z+.2),new T.Vector3(0,-1,0));assert.ok(Math.abs(1.2-ray.intersectObject(new T.Mesh(mesh.geometry,mat))[0].distance-.35)<.04)
    }
    assert.ok(look(mesh.geometry,1.1,side)>1.2,'the side between the doors is whole')
    for(let y=.29;y<2.4;y+=.04)assert.ok(Math.abs(look(mesh.geometry,y,side)-look(shut,y,side))<.01,'the skin beside the doors stays: '+y)
    const size=mesh.geometry.attributes.position.count/3;assert.ok(size<14000,size+' triangles')
    g.userData.doors(false);assert.equal(mesh.geometry,shut)
  }
})
test('B1982: what turns or wipes on a bus or a tram is a mesh with joints and corners, or none at all',async()=>{
  const {split,turnedOn}=await import('../public/pieces.js'),{readFileSync}=await import('node:fs'),none=[]
  for(const [kind,i,first,last] of sections)for(const dry of [false,true]){
    const mesh=coach(new T.Group(),kind,'1','Kopli',first,last,i).children[0].children[0];if(!mesh.geometry.userData.pieces)continue
    const cut=split(mesh.geometry,dry),one=turnedOn(cut,cut.pieces.map(q=>({...q,m:new T.Object3D(),fast:false})),mesh.material)
    if(!one){assert.equal(cut.pieces.length,0);none.push(kind+(dry?' dry':' wet'));continue}
    // A program asks for a list of joints by its length, and a buffer of none cannot be bound: the picture it was in was lost.
    assert.ok(one.skeleton.bones.length>0);assert.ok(one.skeleton.boneMatrices.length>0);assert.ok(one.geometry.attributes.position.count>0)
    assert.equal(one.castShadow,one.geometry.userData.casts>0,'the wipers alone cast no shadow')
  }
  assert.ok(none.includes('4 dry'),'a tram in dry weather has nothing that turns: '+none);assert.ok(!none.includes('4 wet'))
  const parts=readFileSync(new URL('../public/parts.js',import.meta.url),'utf8');assert.ok(!parts.includes('new Turned('));assert.ok(parts.includes('if(!s.hold)return'))
})
test('the coach door opens on its steps, a train car on its vestibules, on the platform side only',()=>{
  for(const made of [true,false]){
  if(!made)models.drop('coach')
  const g=build(new T.Group(),'KT','Tartu'),mesh=g.userData.shell.children[0].children[0]
  assert.ok(look(mesh.geometry,1.8,coachDoor.z)>1.2);g.userData.doors(true);assert.ok(look(mesh.geometry,2,coachDoor.z)<.9)
  }
  for(const [kind,length] of [['skoda',26.4],['flirt',18.6],['flirt',17.6]])for(const cab of [true,false])for(const side of [-1,1]){
    const {skin,open}=car(kind,length,cab),geo=open(side)
    for(const x of kinds[kind].doors){
      assert.ok(look(skin,1.7,x+.3,side,'z')>1.4);assert.ok(look(geo,1.7,x+.3,side,'z')<1.1);assert.ok(look(geo,1.7,x+.3,-side,'z')>1.4)
    }
    assert.ok(geo.attributes.position.count/3<9000)
  }
})
test('cutting a box out of a wall keeps the area outside it',()=>{
  const wall=[1,0,0,1,2,0,1,2,4,1,0,0,1,2,4,1,0,4],area=t=>{let s=0;for(let i=0;i<t.length;i+=9)s+=new T.Triangle(...[0,3,6].map(k=>new T.Vector3(...t.slice(i+k,i+k+3)))).getArea();return s}
  const {at,tint}=cut(wall,Array(18).fill(.5),[{low:[.5,.5,1],high:[1.5,1.5,3]}])
  assert.ok(Math.abs(area(at)-6)<1e-9);assert.equal(at.length,tint.length)
  assert.equal(cut(wall,Array(18).fill(.5),[{low:[2,0,0],high:[3,1,1]}]).at.length,18)
})
test('B1982: the open shape made ahead in steps is the one made when it is asked for',async()=>{
  const T=await import('../public/vendor/three.module.min.js'),{opened,doorsOn,ahead}=await import('../public/doorway.js'),{busDoors}=await import('../public/doorway-rules.js')
  const body=()=>{const g=new T.BoxGeometry(2.5,3,12,6,12,60).toNonIndexed();g.translate(0,1.6,0);g.setAttribute('color',new T.Float32BufferAttribute(g.attributes.position.array.map((v,i)=>i%7/7),3));return g}
  const plan=()=>busDoors(1,0),atOnce=opened('test-at-once',body(),plan)
  const mesh=new T.Mesh(body()),shut=mesh.geometry,doors=doorsOn(mesh,'test-ahead',plan)
  for(let i=0;i<2000;i++)ahead()
  assert.equal(mesh.geometry,shut,'made, not shown')
  doors(true);const steps=mesh.geometry
  for(const k of ['position','color','normal'])assert.deepEqual(steps.attributes[k].array,atOnce.attributes[k].array)
  doors(false);assert.equal(mesh.geometry,shut)
  // Asked for in the middle of its making: the rest at once.
  const other=new T.Mesh(body()),late=doorsOn(other,'test-middle',plan);ahead();late(true)
  assert.deepEqual(other.geometry.attributes.position.array,atOnce.attributes.position.array)
  // A bus of the timetable waits for it, shut, and is the next one made; one that has shut its doors meanwhile stays shut.
  doorsOn(new T.Mesh(body()),'test-another',plan)
  const bus=new T.Mesh(body()),own=bus.geometry,open=doorsOn(bus,'test-patient',plan),gone=new T.Mesh(body()),gonesOwn=gone.geometry,shuts=doorsOn(gone,'test-patient',plan)
  open(true,true);shuts(true,true);shuts(false,true);assert.equal(bus.geometry,own,'not at once')
  let pictures=0;while(bus.geometry===own&&pictures<2000){ahead();pictures++}
  assert.ok(pictures>1&&pictures<2000,'it comes by itself: '+pictures);assert.equal(bus.geometry,opened('test-patient'));assert.equal(gone.geometry,gonesOwn)
  open(false,true);assert.equal(bus.geometry,own);open(true,true);assert.notEqual(bus.geometry,own,'made: at once')
})
