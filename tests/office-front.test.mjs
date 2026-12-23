// B1758: the front of Toompuiestee 35 is calm again: what stood there and does not belong has a place of its own. The
// places are checked against the bundled map (server/geo.mjs): off the carriageways, out of the houses, apart.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {office} from '../public/office-lot.js'
import {columns} from '../public/office-shell.js'
import {bay,stall,stripes,carPark,outline,under,door,front,grounds} from '../public/office-rules.js'
import {spot,along} from '../public/venues.js'
import {home} from '../public/bosscar-rules.js'
import {start,course,length,reach,gather} from '../public/run-rules.js'
import {crates,shop} from '../public/errand-rules.js'
import {yards} from '../public/trucks-rules.js'
import {hulls} from '../public/thing-rules.js'
import {main,nearestStation} from '../public/police.js'
import {project} from '../public/projection.js'
import {centres} from '../public/throng-rules.js'
import {spots} from '../public/spots.js'
import {inside,distance} from '../public/shapes.js'
import {fakeCanvas} from './helpers/canvas.mjs'
import {data} from '../server/geo.mjs'

function lot(){
  globalThis.document=fakeCanvas(()=>{})
  try{
    const t={g:new T.Group(),dynamic:new T.Group(),addresses:[],blocks:[],solids:[],rides:[],lamps:[],traffic:[],props:[],things:[],height:()=>0}
    office(t,[]);return t
  }finally{delete globalThis.document}
}
const tiles=new Map(),tileAt=async(x,z)=>{const k=[Math.round(x/300),Math.round(z/300)],id=k.join();if(!tiles.has(id))tiles.set(id,await data('tile',...k));return tiles.get(id)}
const poly=line=>{const xs=line.map(q=>q[0]),zs=line.map(q=>q[1]);return {line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}}
const doorAt=spot([door.u,door.v]),far=q=>Math.hypot(q.x-doorAt.x,q.z-doorAt.z)
const wheels=new Set(['Car','Van','Sport','Crossover','Moto','Truck','Rig','Dozer'])
// The corners of a parked ride.
const corners=v=>{const [w,l]=hulls[v.type].size,s=Math.sin(v.a),c=Math.cos(v.a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[v.x+c*i*w/2+s*j*l/2,v.z-s*i*w/2+c*j*l/2])}

test('B1758: in front of the office stand two scooters and a bicycle, and no motor vehicle outside the car park',async()=>{
  const t=lot(),ways=(await tileAt(0,0)).ways,ring=poly(carPark.map(q=>{const {x,z}=spot(q);return [x,z]}))
  assert.deepEqual(t.rides.filter(v=>!wheels.has(v.type)).map(v=>v.type).sort(),['Bike','Bolt','Bolt'])
  assert.ok(t.rides.some(v=>v.type==='Bolt'&&far(v)<10),'the first scooter is by the door')
  for(const v of t.rides){
    for(const w of ways.filter(w=>w.name==='Toompuiestee'))assert.ok(distance(w.line,v.x,v.z)>w.width/2+1,v.id+' is on Toompuiestee')
    if(wheels.has(v.type))for(const [x,z] of corners(v))assert.ok(inside(ring,x,z,0),v.id+' stands out of the car park')
  }
  assert.equal(new Set(t.rides.map(v=>v.id)).size,t.rides.length)
})
test('B1758: the car park is under the house, joins the service road, and every car in it can drive out',async()=>{
  const t=lot(),head=poly(outline().map(([u,v])=>[u,v])),ways=(await tileAt(0,0)).ways
  for(let k=0;k<bay.n;k++){const s=stall(k);assert.ok(inside(head,s.u,s.v,0)&&grounds(s.u,s.v))}
  assert.equal(stripes.length,bay.n+1)
  // The way in: its outer edge lies on a mapped road that is no part of Toompuiestee.
  const {x,z}=spot([0,39.2]);assert.ok(ways.some(w=>!w.name&&w.width>=4&&distance(w.line,x,z)<w.width/2))
  const cars=t.rides.filter(v=>wheels.has(v.type)),solids=t.solids.filter(b=>!(b.base>2))
  for(const v of cars){
    for(const [cx,cz] of corners(v))assert.ok(!solids.some(b=>inside(b,cx,cz,0)),v.id+' touches a wall')
    for(const o of cars)if(o!==v)assert.ok(!corners(v).some(([cx,cz])=>inside(poly([...corners(o),corners(o)[0]]),cx,cz,.3)),v.id+' touches '+o.id)
    if(v.type==='Moto')continue
    // Straight ahead into the lane, then between the columns onto the road, a disc wider than any of them.
    const [u,w]=along(v.x,v.z),path=[[u+1.2,w],[.3,w],[.3,38.5]]
    for(let i=1;i<path.length;i++)for(let f=0;f<=1;f+=.02){
      const q=spot([path[i-1][0]+(path[i][0]-path[i-1][0])*f,path[i-1][1]+(path[i][1]-path[i-1][1])*f]),r=i>1?1.3:1
      assert.ok(!solids.some(b=>inside(b,q.x,q.z,r)),v.id+' is blocked at '+along(q.x,q.z))
      for(const o of cars)if(o!==v)assert.ok(!inside(poly([...corners(o),corners(o)[0]]),q.x,q.z,i>1?1:.8),v.id+' meets '+o.id)
    }
  }
  assert.ok(columns.length&&under>3.5)
  // No lamp post stands on the way out to the street.
  for(const h of t.things.filter(h=>h.kind==='lamp'))assert.ok(!ways.some(w=>w.width>=4&&distance(w.line,h.x,h.z)<w.width/2),'lamp on a road at '+along(h.x,h.z))
})
test('B1758: the city run is in Kadriorg, on the paths of the park, as long as it was',async()=>{
  assert.equal(length,560);assert.equal(course.length,10)
  assert.ok(far(start)>1000);assert.ok(spots([]).some(q=>q.name.startsWith('Linnajooks')&&q.x===start.x&&q.z===start.z))
  const palace=project([24.7908,59.4384]);assert.ok(course.some(q=>Math.hypot(q.x-palace[0],q.z-palace[1])<45),'it passes the palace')
  let from=start
  for(const q of course){
    const n=Math.ceil(Math.hypot(q.x-from.x,q.z-from.z))
    for(let i=0;i<=n;i++){
      const x=from.x+(q.x-from.x)*i/n,z=from.z+(q.z-from.z)*i/n,t=await tileAt(x,z)
      assert.ok(!t.blocks.some(b=>inside(poly(b.line),x,z,1.5)),'a house at '+[x,z])
      assert.ok(!t.ways.some(w=>w.width>=5&&distance(w.line,x,z)<w.width/2+1),'a street at '+[x,z])
      assert.ok(!(t.ponds||[]).some(p=>inside(poly(p.line||p),x,z,1)),'water at '+[x,z])
      // A tree mapped on a path itself is not planted.
      assert.ok(!(t.details||[]).some(d=>d[0]==='tree'&&Math.hypot(d[1]-x,d[2]-z)<1&&!t.ways.some(w=>distance(w.line,d[1],d[2])<w.width/2)),'a tree at '+[x,z])
    }
    const t=await tileAt(q.x,q.z);assert.ok(t.ways.some(w=>distance(w.line,q.x,q.z)<2),'a gate off the paths '+[q.x,q.z])
    from=q
  }
  // Room for everyone who waits, and nothing of the game's there.
  for(const q of [...centres,...spots([]).filter(q=>!q.name.startsWith('Linnajooks'))])assert.ok(Math.hypot(q.x-start.x,q.z-start.z)>gather+reach,q.name)
})
test('B1758: the police have no station at the office; until the list is in, the real one on Kolde pst serves',()=>{
  const list=JSON.parse(readFileSync(new URL('../server/police.json',import.meta.url))).map(([lon,lat,name])=>{const [x,z]=project([lon,lat]);return {x,z,name}})
  const real=list.find(s=>s.name===main.name);assert.ok(Math.hypot(real.x-main.x,real.z-main.z)<.5)
  assert.ok(list.every(s=>far(s)>500))
  assert.equal(nearestStation([],0,0,main),main);assert.notEqual(nearestStation(list,0,0,main).name,'')
  assert.ok(!lot().solids.some(b=>{const [u,v]=along(b.x??1e4,b.z??1e4);return Math.abs(u-9)<4&&Math.abs(v+36)<5}),'the blue house is gone')
})
test('B1758: the crates, the lorries and the boards have places of their own, off the streets and apart',async()=>{
  const all=[...Object.values(crates).map(q=>({...q,r:.75,kind:'crate'})),...yards.filter(y=>y[1]<1e4&&y[2]<1e4).map(([kind,x,z,a])=>({kind,x,z,a,r:hulls[kind].size[0]/2}))]
  assert.equal(Object.keys(crates).join(),'crate0,crate1,crate2,crate3,crate4')
  for(const q of Object.values(crates))assert.ok(Math.hypot(q.x-shop.x,q.z-shop.z)<10)
  for(const [i,q] of all.entries()){
    const t=await tileAt(q.x,q.z);assert.ok(far(q)>150,q.kind)
    assert.ok(!t.blocks.some(b=>inside(poly(b.line),q.x,q.z,q.r)),q.kind+' in a house')
    for(const w of t.ways)assert.ok(distance(w.line,q.x,q.z)>w.width/2+q.r-.2,q.kind+' on a road '+[q.x,q.z])
    for(const o of all.slice(i+1))assert.ok(Math.hypot(o.x-q.x,o.z-q.z)>(q.kind==='crate'?1.2:5.9),q.kind+' by '+o.kind)
  }
})
test('B1758: the story scene and the office talk stay in front of the door',()=>{
  const at=spot([front.u,front.v]);assert.ok(far(at)<12);assert.ok(Math.hypot(at.x-home.x,at.z-home.z)>15)
})
