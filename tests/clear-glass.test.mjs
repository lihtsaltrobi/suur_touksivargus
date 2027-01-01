// B1245: glass: the bend of the look behind a window, the clear panes (shelters, halls) and the inside of the cars.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,batch,box,group} from '../public/art.js'
import {CLEAR,ORDER,hides,clearGlass} from '../public/clear-glass.js'
import {bendShift,roomOf,oldTownRooms,windowPixels,HOME,SHOP,NO_ROOM} from '../public/room-rules.js'
import {BEND} from '../public/mirror-rules.js'
import {row} from '../public/oldtown-rules.js'
import {HOME as HOMES,SHOP as SHOPS} from '../public/night-rules.js'
import {smoothPanes} from '../public/prims-art.js'
import {CABIN,GLASS,cabinBox,cabinCorners,cabinOn} from '../public/car-shine-rules.js'
import {shine,carLight} from '../public/car-shine.js'
import {place,model,paint} from '../public/street-model.js'
import {thing,stand} from '../public/thing-rules.js'
import {vehicle} from '../public/vehicles-art.js'
import '../public/trucks-art.js'
import {glowing} from '../public/lit-windows.js'
import {patchText,wgslOf,definesOf} from '../public/own/patches.js'

test('what stands behind the glass seems moved by nothing straight on and by more and more at a slant',()=>{
  assert.equal(bendShift(1),0)
  let last=0
  for(const a of [10,20,30,40,50,60,70]){const s=bendShift(Math.cos(a*Math.PI/180),5);assert.ok(s>last,a+'°');last=s}
  assert.ok(bendShift(Math.cos(Math.PI/6))<.12,'moderate at 30°');assert.ok(BEND>1.05&&BEND<1.3)
})
test('a clear pane hides little straight on, more at a slant, and never all, so two of them leave the middle readable',()=>{
  assert.ok(hides(1)<.2);assert.ok(1-(1-hides(1))**2<.35,'two layers')
  let last=0;for(const c of [1,.8,.6,.4,.2,0]){assert.ok(hides(c)>last);last=hides(c)}
  assert.ok(hides(.5)<.3);assert.ok(last<=CLEAR.edge+1e-9&&last<1)
  for(const both of [false,true]){
    const m=clearGlass(both);assert.equal(m,clearGlass(both),'one for all');assert.equal(m.depthWrite,false,'no layer wipes out another');assert.ok(m.transparent&&m.forceSinglePass)
  }
  assert.equal(clearGlass().customProgramCacheKey(),clearGlass(true).customProgramCacheKey())
})
test('the glass of a tile\'s shelters is one mesh of its own over the same corners, and goes with the shelter',()=>{
  const g=new T.Group(),a=group(g,3,0,5,.4),b=group(g,40,0,5);place(a,'shelter');place(b,'shelter');place(group(g,9,0,9),'lamp')
  const pane=box(group(g,20,0,20),0xa6c7d6,0,1,0,6,2,.05);pane.userData.glass=true
  const q=stand({things:[]},thing('shelter',3,0,5),[...a.children],{x:3,z:5,r:1,h:2})
  batch(g,0,()=>0)
  const solid=g.children.filter(o=>o.material===paint),clear=g.children.filter(o=>o.material===clearGlass())
  assert.equal(solid.length,1);assert.equal(clear.length,1)
  const [s,c]=[solid[0],clear[0]],m=model('shelter'),glass=m.index.length-m.castFaces
  assert.ok(glass>0);assert.equal(c.geometry.index.count,2*glass+36);assert.equal(c.renderOrder,ORDER);assert.equal(c.castShadow,false)
  assert.equal(c.geometry.attributes.position,s.geometry.attributes.position);assert.deepEqual(c.position.toArray(),s.position.toArray())
  assert.equal(s.geometry.drawRange.count+c.geometry.index.count,s.geometry.index.count,'the solid part leaves the glass out')
  s.onBeforeShadow?.();s.onAfterShadow?.();assert.equal(s.geometry.drawRange.count+c.geometry.index.count,s.geometry.index.count,'after the shadow pass too')
  const own=(q?.plates?q:a.children[0]?.userData.thing)?.plates||[]
  assert.ok(own.some(p=>p.mesh===s)&&own.some(p=>p.mesh===c),'the shelter knows its steel and its glass')
  for(const p of own){const ix=p.mesh.geometry.index.array.subarray(p.faces[0],p.faces[0]+p.faces[1]);assert.ok(ix.length&&ix.every(i=>i>=p.from&&i<p.from+p.count))}
})
test('the Old Town\'s windows have rooms where their picture has glass, a church and a bare wall none',()=>{
  const names=Object.keys(row),rooms=oldTownRooms(names,names.map(n=>n==='shop'?SHOPS:HOMES))
  for(const n of ['sash','hood','cross','shutter','door'])assert.equal(rooms[row[n]].room[0],HOME,n)
  assert.equal(rooms[row.shop].room[0],SHOP)
  for(const n of ['plain','loft','stone','slit','gothic','belfry','arcade'])assert.equal(rooms[row[n]],NO_ROOM,n)
  for(const r of rooms)assert.ok(r.glass[0]<r.glass[1]&&r.glass[2]<r.glass[3]&&r.glass.every(v=>v>=0&&v<=1))
  assert.deepEqual(roomOf(HOME,[32,64,0,128],{bay:4,storey:3,margin:0}),{room:[1,1,1.05,1.4],glass:[.25,.75,0,1],shift:0})
  assert.ok(windowPixels(1))
})
test('the townhouses\' walls give their rooms\' sizes as uniforms, so unlike windows share a program',()=>{
  const wall=w=>glowing(new T.MeshStandardMaterial(),null,[HOMES],[roomOf(HOME,[10,w,20,60])],-1,{live:true,margin:0})
  const run=m=>{const s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};m.onBeforeCompile(s);return s}
  const a=wall(40),b=wall(90),s=run(a),t=run(b)
  assert.equal(a.customProgramCacheKey(),b.customProgramCacheKey());assert.equal(s.fragmentShader,t.fragmentShader)
  assert.match(s.fragmentShader,/uniform vec4 uRoomA\[1\]/);assert.notDeepEqual(s.uniforms.uRoomB.value,t.uniforms.uRoomB.value)
})
test('a car\'s glass carries the box of its windows, a lorry\'s cab is shut behind, a motorbike has none',()=>{
  const boxOf=type=>{
    const g=new T.Group();vehicle(g,type);let a=null;g.traverse(m=>{if(m.isMesh&&m.geometry.attributes.color)a??=m.geometry.attributes})
    for(let i=0;i<a.color.count;i++)if(Math.floor(a.color.getX(i)/2)===GLASS){
      const [u,v]=[a.color.getY(i),a.color.getZ(i)].map(c=>Math.floor(c/2));assert.ok(a.color.getY(i)-2*u<1&&a.color.getZ(i)-2*v<1,'the colour stays')
      return u?{belt:u%64*CABIN.step,top:Math.floor(u/64)*CABIN.step,front:v%128*CABIN.along-CABIN.ahead,back:Math.floor(v/128)%128*CABIN.along-CABIN.ahead,open:v>=16384}:null
    }
    return null
  }
  for(const type of ['Car','SUV','Wagon','Tosla']){const b=boxOf(type);assert.ok(b.belt>.7&&b.belt<1.4&&b.top>b.belt+.25&&b.top<2,type+JSON.stringify(b));assert.ok(b.front<0&&b.back>.8&&b.open,type)}
  assert.equal(boxOf('Truck').open,false);assert.equal(boxOf('Bolt'),null)
  assert.equal(cabinBox([.1,1,0,.1,1.4,.2],[[0,2]]),null,'too narrow for a cabin')
  const colors=new Array(9).fill(.2);assert.equal(cabinCorners([0,1,0,0,1,0,0,1,0],colors,[]),false);assert.ok(colors.every(c=>c===.2))
  assert.deepEqual([0,1,2,3,4].map(cabinOn),[1,.5,.5,0,0]);assert.equal(carLight.carCabin.value,0,'off till night.js turns it on')
})
test('the inside of the cars and the clear panes go over the WebGPU bridge',()=>{
  const run=m=>{const s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};m.onBeforeCompile(s);return s.fragmentShader}
  const car=shine(new T.MeshStandardMaterial({vertexColors:true}))
  assert.match(run(car),/cabinSeats/);
  const flat=new T.BoxGeometry();flat.setAttribute('color',new T.BufferAttribute(new Float32Array(72),3))
  for(const m of [car,clearGlass(),clearGlass(true)]){const o=new T.Mesh(flat,m),w=wgslOf(patchText(m),definesOf(m,o));assert.ok(!/undefined|NaN/.test(w.fragment.code+w.fragment.parts),m.name)}
})
test('B2427: the facets of a bent pane share their normals, a windscreen and a side window do not',()=>{
  // Two faces 10° apart along an edge, and one at a right angle to them on the same corners.
  const a=Math.tan(10*Math.PI/180),at=new Float32Array([0,0,0,1,0,0,0,1,0, 1,0,0,1,1,-a*1,0,1,0, 0,0,0,0,1,0,0,0,-1])
  const n=new Float32Array(27),face=k=>{const p=[0,1,2].map(i=>at.slice((k*3+i)*3,(k*3+i)*3+3)),u=p[1].map((v,i)=>v-p[0][i]),v=p[2].map((w,i)=>w-p[0][i]),c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...c);for(let i=0;i<3;i++)n.set(c.map(x=>x/l),(k*3+i)*3)}
  for(let k=0;k<3;k++)face(k)
  const was=n.slice();smoothPanes(at,n,[[0,9]])
  const corner=i=>[...n.slice(i*3,i*3+3)]
  assert.deepEqual(corner(1),corner(3),'the shared corner has one normal');assert.notDeepEqual(corner(1),[...was.slice(3,6)])
  assert.deepEqual(corner(6),[...was.slice(18,21)],'the side window keeps its own')
  for(let i=0;i<9;i++)assert.ok(Math.abs(Math.hypot(...corner(i))-1)<1e-5)
})
