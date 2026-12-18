// B1612: Tartu raudteejaam stands on its OSM outline instead of an empty square (tartu-jaam-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {outline,parts,partOf,hall,doors,aisle,canopy,posts,hallWalls,furniture,footprint,zone,doorAt,floorAt,depthAt,world,local,
  replaced,owner,rings,thick,clears} from '../public/tartu-jaam-rules.js'
import {within} from '../public/busstation-rules.js'
import {inside,solid} from '../public/shapes.js'
import {stops} from '../public/rail.js'
import {onRoad,around,carriageway,crossing} from '../public/roadway.js'
import {data} from '../server/geo.mjs'

const stations=JSON.parse(gunzipSync(readFileSync(new URL('../server/stations.json.gz',import.meta.url))))
const stop=stops.find(s=>s.name==='Tartu')
const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
const rect=r=>[[r.u0,r.v0],[r.u1,r.v0],[r.u1,r.v1],[r.u0,r.v1],[r.u0,r.v0]].map(([u,v])=>world(u,v))
const overlap=(a,b,m=0)=>a.u0<b.u1+m&&b.u0<a.u1+m&&a.v0<b.v1+m&&b.v0<a.v1+m
// The platform as rail.js lays it: L long along the stop's heading, 4.2 m deep (L at most 120).
const platform=solid(stop.x,stop.z,120,4.2,0,stop.a)

test('B1612: the station house is the OSM building at Vaksali 6 and the parts follow its outline',()=>{
  assert.deepEqual(outline,stations.stations.Tartu.house.line)
  // Every corner of the outline lies on or within a metre of the parts; every part's middle inside the outline.
  for(const [x,z] of outline){
    const [u,v]=local(x,z)
    assert.ok(parts.some(p=>u>p.u0-1.1&&u<p.u1+1.1&&v>p.v0-1.1&&v<p.v1+1.1),u+','+v)
  }
  for(const p of parts)assert.ok(within(outline,...world((p.u0+p.u1)/2,(p.v0+p.v1)/2)),p.id)
  // Long and narrow, the square to -v (Vaksali), the platform and the stop to +v.
  const us=outline.map(p=>local(...p)[0]),vs=outline.map(p=>local(...p)[1])
  assert.ok(Math.max(...us)-Math.min(...us)>55&&Math.max(...vs)-Math.min(...vs)<21)
  assert.ok(local(stop.x,stop.z)[1]>8)
  // The middle part has two storeys and stands highest, the wings are the lowest; steep roofs.
  const C=partOf('centre')
  assert.equal(C.storeys,2)
  for(const p of parts)if(p!==C)assert.ok(p.eaves+p.rise<C.eaves+C.rise-2&&p.eaves<C.eaves/1.5,p.id+' rises over the middle part')
  // The wings' roofs end on the middle part's walls, under its eaves.
  for(const id of ['wingW','wingE'])assert.ok(partOf(id).eaves+partOf(id).rise<C.eaves)
  for(const p of parts)assert.ok(p.rise/((p.ridge==='u'?p.v1-p.v0:p.u1-p.u0)/2)>.55,p.id+' roof is not steep')
  assert.deepEqual(owner,[116700,115500])
})
test('B1612: it was dropped for the stop 4 m away; the generic blocks on it give way to the drawn house now',async()=>{
  // city.js dropped() used to drop every block within 9 m of a stop: the stop is that near the platform-side wall.
  const [,v]=local(stop.x,stop.z)
  assert.ok(v-partOf('centre').v1<9)
  const tile=await data('tile',owner[0]/300,owner[1]/300)
  const mine=tile.blocks.filter(b=>replaced(b.line))
  assert.ok(mine.length>=1&&mine.some(b=>b.line.length===44),'the mapped block of the station is found')
  // The neighbours stay.
  for(const b of tile.blocks.filter(b=>!mine.includes(b)))assert.ok(!within(outline,...b.line[0]))
  assert.ok(!replaced(box(116720,115660,5))&&!replaced(box(0,0,6))&&replaced(box(116666,115627,4)))
  assert.equal(tile.station.house.name,'Tartu')
})
test('B1612: the house, its canopy and posts keep off the streets, the platform, the tracks and the bus stops',async()=>{
  const ways=[],rails=[],bus=[]
  for(let i=owner[0]/300-1;i<=owner[0]/300+1;i++)for(let j=owner[1]/300-1;j<=owner[1]/300+1;j++){
    const t=await data('tile',i,j);ways.push(...t.ways);rails.push(...t.rails);bus.push(...t.stops)
  }
  for(const r of rings){
    assert.ok(!onRoad({line:r.line},ways),r.id+' is on a road')
    for(const w of around({line:r.line},ways).filter(carriageway))assert.ok(crossing({line:r.line},w,0)<.5,r.id+' has '+(w.name||'a street')+' through it')
  }
  const all=[...rings.map(r=>r.line),rect(partOf('centre'))]
  // Nothing of the house on the platform; the canopy's posts beside it, not on it.
  for(const line of all)for(const [x,z] of line)assert.ok(!inside(platform,x,z,.3))
  for(const [u,v] of posts){const [x,z]=world(u,v);assert.ok(!inside(platform,x,z,.15),'post at '+u);assert.ok(!all.some(l=>within(l,x,z)))}
  const gap=(line,x,z)=>Math.min(...line.slice(1).map(([u,v],k)=>{const [a,b]=line[k],dx=u-a,dz=v-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(a+f*dx-x,b+f*dz-z)}))
  for(const [u,v] of [...posts,[canopy.u0,canopy.v1],[canopy.u1,canopy.v1]]){const [x,z]=world(u,v);assert.ok(rails.every(r=>gap(r,x,z)>2.5),'the canopy reaches a track at '+u)}
  // The bus stops on Vaksali stand outside, clear of the square door's strip.
  const near=bus.filter(([x,z])=>Math.hypot(x-world(0,0)[0],z-world(0,0)[1])<40)
  assert.ok(near.length>=2)
  for(const [x,z] of near){
    assert.ok(!all.some(l=>within(l,x,z)))
    const [u,v]=local(x,z),d=doors[0]
    assert.ok(Math.hypot(u-d.u,v-(d.v-d.strip))>3,'a bus stop in front of the door')
  }
  // The square door opens onto the pavement, not a street; the platform door's strip ends before the platform.
  for(const d of doors){
    const [x,z]=world(d.u,d.v+d.n*d.strip)
    assert.ok(ways.filter(carriageway).every(w=>gap(w.line,x,z)>w.width/2+1),d.id)
    assert.ok(!inside(platform,x,z,0),d.id)
  }
})
test('B1612: the waiting room: doors in its walls, the way through clear, the furniture inside and apart',()=>{
  const C=partOf('centre'),W=hallWalls()
  assert.ok(hall.u1-hall.u0>8&&hall.v1-hall.v0>18&&hall.h>=4)
  // The walls close the room but for the doors: each door lies in a gap of its wall, every other point of the wall is wall.
  const covered=(u,v)=>W.some(w=>Math.abs(u-w.u)<=w.w/2+1e-6&&Math.abs(v-w.v)<=w.d/2+1e-6)
  for(let u=C.u0+.05;u<C.u1;u+=.1)for(const v of [C.v0+thick/2,C.v1-thick/2]){
    const door=doors.some(d=>Math.abs(v-(d.v-d.n*thick/2))<.01&&Math.abs(u-d.u)<d.w/2)
    assert.equal(covered(u,v),!door,u.toFixed(2)+','+v)
  }
  for(let v=C.v0+.05;v<C.v1;v+=.2)assert.ok(covered(C.u0+.1,v)&&covered(C.u1-.1,v))
  for(const d of doors)assert.ok(d.u-d.w/2>C.u0+.5&&d.u+d.w/2<C.u1-.5)
  // Furniture: inside the room, apart, off the way through between the doors and the strip inside each door.
  const fp=furniture.map(footprint)
  for(const [k,f] of fp.entries()){
    assert.ok(f.u0>=hall.u0-1e-9&&f.u1<=hall.u1+1e-9&&f.v0>=hall.v0&&f.v1<=hall.v1,furniture[k].kind)
    if(furniture[k].high)continue
    assert.ok(f.u1<=aisle.u0||f.u0>=aisle.u1,furniture[k].kind+' in the way through')
    for(const d of doors)assert.ok(!overlap(f,{u0:d.u-d.w/2-.5,u1:d.u+d.w/2+.5,v0:d.v-2,v1:d.v+2}),furniture[k].kind+' at a door')
    for(const [j,g] of fp.entries())if(j>k&&!furniture[j].high)assert.ok(!overlap(f,g,.25),furniture[k].kind+' meets '+furniture[j].kind)
  }
  for(const kind of ['ticket','board','cafe','bench'])assert.ok(furniture.some(f=>f.kind===kind),kind)
  assert.ok(furniture.filter(f=>f.kind==='bench').length>=4)
  // Benches face the way through.
  for(const b of furniture.filter(f=>f.kind==='bench'))assert.equal(Math.sign(aisle.u0-b.u),b.face)
})
test('B1612: walking in: the room, the door strips, the floor easing from the street up to the room',()=>{
  assert.equal(zone(.45,-2),'room')
  assert.equal(zone(-10,0),'') // in the west wing: no room there
  assert.equal(zone(.45,-30),'')
  for(const d of doors){
    const at=k=>[d.u,d.v+d.n*k]
    assert.equal(zone(...at(.5)),'door')
    assert.equal(zone(...at(d.strip+.2)),'')
    assert.equal(zone(d.u+d.w/2+.3,d.v+d.n*.5),'','beside the door is wall')
    const street=()=>10
    assert.equal(floorAt(...at(-.5),10.3,street),10.3)
    assert.ok(Math.abs(floorAt(...at(d.strip-.001),10.3,street)-10)<.01)
    const mid=floorAt(...at(d.strip/2),10.3,street);assert.ok(mid>10&&mid<10.3)
    assert.equal(depthAt(...at(-.5)),1)
    assert.ok(depthAt(...at(d.strip/2))>0&&depthAt(...at(d.strip/2))<1)
    assert.ok(doorAt(...at(.2)).d===d)
  }
  assert.equal(floorAt(-10,0,10.3,()=>10),undefined)
  // Round trip of the frame.
  const [x,z]=world(3,-4),[u,v]=local(x,z)
  assert.ok(Math.abs(u-3)<1e-9&&Math.abs(v+4)<1e-9)
  // The clear circles keep the city's trees off the house.
  for(const p of parts)assert.ok(clears.some(([x,z,r])=>Math.hypot(...world((p.u0+p.u1)/2,(p.v0+p.v1)/2).map((q,i)=>q-[x,z][i]))<r),p.id)
})
test('B1612: its tile builds the house; the way in from the square, through the room and out to the platform is open',async t=>{
  // Only the canvases of the textures and signs need a browser.
  const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const store=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){},removeItem(){}},configurable:true,writable:true})
  t.after(()=>{delete globalThis.document;delete globalThis.localStorage;if(store)Object.defineProperty(globalThis,'localStorage',store)})
  const {T}=await import('../public/art.js'),{tartuJaam,built}=await import('../public/tartu-jaam.js')
  const tile={x:owner[0],z:owner[1],g:new T.Group(),height:()=>30,keep:[],solids:[],props:[],covers:[],benches:[]}
  tartuJaam(tile)
  const g=tile.g.getObjectByName('Tartu raudteejaam')
  assert.ok(g)
  assert.equal(built.y0,30.15)
  assert.equal(tile.benches.length,furniture.filter(f=>f.kind==='bench').length)
  assert.ok(tile.covers.length===2&&tile.props.length>=posts.length)
  // Cheap: a handful of sheets, the rest boxes the tile batches into instanced meshes.
  let sheets=0,boxes=0
  g.traverse(o=>{if(o.isMesh)o.geometry.type==='BufferGeometry'?sheets++:boxes++})
  assert.ok(sheets<=4,'sheets '+sheets);assert.ok(boxes<1500,'boxes '+boxes)
  // Walk from 3 m out on the square through both doors to the platform's back edge: no solid of the house in the way.
  const [sq,pl]=doors
  for(let k=0;k<=1;k+=.01){
    const v=sq.v-3+(pl.v+.85-(sq.v-3))*k,[x,z]=world(sq.u,v)
    assert.ok(!tile.solids.some(b=>b.h>30.5&&inside(b,x,z,.3)),'blocked at v '+v.toFixed(2))
  }
  // But not through a wing or beside a door.
  for(const [u,v] of [[-10,0],[15,0],[sq.u+sq.w/2+.4,sq.v],[pl.u-pl.w/2-.4,pl.v]]){const [x,z]=world(u,v);assert.ok(tile.solids.some(b=>inside(b,x,z,.3)),u+','+v)}
  // Other tiles draw none of it.
  const other={...tile,x:owner[0]+300,g:new T.Group(),solids:[]};tartuJaam(other)
  assert.equal(other.g.children.length,0)
})
