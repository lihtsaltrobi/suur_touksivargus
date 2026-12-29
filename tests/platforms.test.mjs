// B1813: the railway platforms: one even plane over the rails, ramps and stairs one walks up, the same height for all.
import test from 'node:test'
import assert from 'node:assert/strict'
import {platformTiles,stations} from '../server/platforms.mjs'
import {data,archiveWays,tracksAt} from '../server/geo.mjs'
import {prepare} from '../public/grades.js'
import {footing,terrain,railHeight,datum} from '../public/streets.js'
import {arrival} from '../public/rail.js'
import {platformMesh,platformSolids} from '../public/platform-art.js'
import {floor as trainFloor} from '../public/trainride-rules.js'
import {decksOf,toWorld,toLocal,topAt,groundAt,nearAt,farAt,standAt,walkOn,platforms as balti,jaam,RISE,HEAD,EDGE,RAMP} from '../public/platform-rules.js'

// Hilly ground made up here, so the test needs no elevation service: 1.5 m of rolling bumps and a slope (B2161: without a cliff every 5 km).
const bumpy=(i,j)=>Array.from({length:289},(_,n)=>{const x=i*300-150+n%17*18.75,z=j*300-150+Math.floor(n/17)*18.75;return +(30+.75*Math.sin(x/37)+.75*Math.cos(z/29)+5*Math.sin(x/2500)).toFixed(2)})
const make=platformTiles({grid:async(i,j)=>bumpy(i,j),rails:tracksAt,ways:archiveWays,blocks:async()=>[],graded:async()=>[],mapped:()=>({platform:90})})
const tiles=new Map(),tileOf=async(x,z)=>{
  const i=Math.round(x/300),j=Math.round(z/300),k=i+','+j
  if(!tiles.has(k)){const {decks,yards}=await make(i,j);tiles.set(k,{x:i*300,z:j*300,ways:[],rails:tracksAt(i,j),grid:bumpy(i,j),grades:prepare(yards,datum),decks:decksOf(decks,datum)})}
  return tiles.get(k)
}
const all=[...stations.map(s=>[s.name,s.x,s.z]),...balti.map(([a,b,c,d],i)=>['Balti '+(i+1),...toWorld(jaam,(a+b)/2,(c+d)/2)])]
const deckOf=async([name,x,z])=>(await tileOf(x,z)).decks.find(d=>d.id===name)

test('B1813: every platform is one plane .55 m over the rail heads, on any ground and over tile seams',async()=>{
  assert.equal(all.length,24+33+20+69+4+2) // B1875: Tapa has two. B2160: 33 halts, 20 of them with a platform by each track. B2161: 69 more, 4 with two; Türi and Keila too
  for(const at of all){
    const d=await deckOf(at);assert.ok(d,at[0]);assert.ok(d.u1-d.u0>=16,at[0]+' '+(d.u1-d.u0));let last=null
    for(let u=d.u0+.01;u<d.u1;u+=1){
      const v=nearAt(d,u),mid=toWorld(d,u,(v+farAt(d,u))/2),h=footing(await tileOf(...mid),...mid)
      assert.ok(Math.abs(h-topAt(d,u))<1e-6,at[0]+' at '+u);if(last!==null)assert.ok(Math.abs(h-last)<.03);last=h
      const [x,z]=toWorld(d,u,v-EDGE),t=await tileOf(x,z),rail=(railHeight(t,x,z)??terrain(t,x,z))+HEAD
      assert.ok(Math.abs(h-rail-RISE)<.06,at[0]+' '+(h-rail).toFixed(3)+' at '+u)
    }
  }
  // The train's floor is one small step up at most (its bed is 6 cm over the track's: buses.js place()).
  assert.ok(Math.abs(trainFloor+.06-RISE-HEAD)<.08)
})
test('B1813: the ramps and stairs are walked up without a step higher than a stair, from the ground to the top',async()=>{
  let ramps=0,flights=0
  for(const at of all){
    const d=await deckOf(at)
    for(const r of d.ramps){
      ramps++;const v=(r.v0+r.v1)/2,out=r.s<0?r.u0-.02:r.u1+.02,top=r.s<0?r.u1+.1:r.u0-.1;let last=groundAt(d,out)
      for(let k=0;k<=80;k++){const u=out+(top-out)*k/80,h=standAt(d,...toWorld(d,u,v));if(h===null){assert.equal(k,0);continue}assert.ok(Math.abs(h-last)<.05,at[0]);last=h}
      assert.ok(Math.abs(last-topAt(d,top))<1e-6);assert.ok(Math.abs(r.u1-r.u0)>=5)
    }
    for(const q of d.stairs){
      flights++;let last=null,most=0
      for(let k=0;k<=40;k++){
        const f=k/40,[u,v]=q.sv?[(q.u0+q.u1)/2,q.v1+.1+(q.v0-.2-q.v1-.1)*f]:[(q.su>0?q.u1+.1:q.u0-.1)+(q.su>0?-1:1)*(q.u1-q.u0+.3)*f,(q.v0+q.v1)/2]
        const h=standAt(d,...toWorld(d,u,v))??groundAt(d,u);if(last!==null)most=Math.max(most,Math.abs(h-last));last=h
      }
      assert.ok(most<.2,at[0]+' '+most);assert.ok(Math.abs(last-topAt(d,0)-d.k*q.u0)<.1)
    }
    assert.ok(d.ramps.length+d.stairs.length>0,at[0]+' has a way up')
  }
  assert.ok(ramps>20&&flights>4,ramps+' '+flights)
})
test('B1813: who arrives stands on the platform, and people of the trains keep to it',async()=>{
  for(const s of stations){
    const t=await tileOf(s.x,s.z),d=t.decks.find(d=>d.id===s.name)
    for(let id=0;id<5;id++){const p=arrival(s,id);assert.ok(Math.abs((standAt(d,p.x,p.z)??-99)-topAt(d,toLocal(d,p.x,p.z)[0]))<1e-6,s.name)}
    const mid=(d.u0+d.u1)/2,door=toWorld(d,mid,nearAt(d,mid)-.8),off=toWorld(d,mid,farAt(d,mid)+2)
    assert.ok(Math.abs(walkOn([d],...door,true).y-topAt(d,mid))<1e-6,'in the door')
    const q=walkOn([d],...off,true);assert.ok(standAt(d,q.x,q.z)!==null,'not off the back')
    assert.equal(walkOn([d],...toWorld(d,d.u1+30,0),true),null)
    // B1840: off a train at the far edge of an island: kept from the near edge, and in its door let be.
    const [x,z]=toWorld(d,mid,farAt(d,mid)+.8),e=walkOn([d],...toWorld(d,mid,nearAt(d,mid)-3),{x,z}),f=walkOn([d],x,z,{x,z})
    assert.ok(standAt(d,e.x,e.z)!==null&&Math.hypot(f.x-x,f.z-z)<1e-6,s.name)
  }
})
test('B1813: the edge blocks whoever walks beside it, its top is stood on; the mesh faces the sky and is one draw',async()=>{
  const d=await deckOf(all[0]),t={solids:[]};platformSolids(t,d)
  for(const b of t.solids){assert.ok(b.platform&&b.roofAt);assert.ok(b.h>groundAt(d,0)-1)}
  const {inside}=await import('../public/shapes.js'),[x,z]=toWorld(d,5,0),b=t.solids.find(b=>inside(b,x,z,0))
  assert.ok(Math.abs(b.roofAt(x,z)-topAt(d,5))<1e-6);assert.ok(b.h>groundAt(d,5)+.5)
  const {T}=await import('../public/art.js'),mesh=platformMesh([d],d.x,d.y,d.z),ray=new T.Raycaster(new T.Vector3(x-d.x,5,z-d.z),new T.Vector3(0,-1,0)),hit=ray.intersectObject(mesh)[0]
  assert.ok(Math.abs(hit.point.y-(topAt(d,5)-d.y))<1e-4);assert.ok(mesh.geometry.attributes.position.count/3<6000)
  // Its front is seen from the track.
  const [fx,fz]=toWorld(d,5,-6),n=toWorld({...d,x:0,z:0},0,1);ray.set(new T.Vector3(fx-d.x,topAt(d,5)-d.y-.2,fz-d.z),new T.Vector3(n[0],0,n[1]))
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].distance-(6+nearAt(d,5)))<.05)
})
