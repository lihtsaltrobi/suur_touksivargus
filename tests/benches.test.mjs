import test from 'node:test'
import assert from 'node:assert/strict'
import {rectangle} from '../public/roadway.js'
import {benches,place as arch,square,archLot} from '../public/song-arch.js'
import {way,seat,place,nearest,ahead,heading,validBench,occupied,freeEnd,apart} from '../public/bench-rules.js'

test('the festival audience faces the stage and leaves the dance floor and central aisle clear',()=>{
  assert.equal(new Set(benches.map(b=>b.row)).size,11)
  for(const b of benches){
    const q=arch.local(b.x,b.z)
    assert.ok(q.z-b.w/2>square.to)
    assert.ok(Math.abs(q.x)-b.w/2>2)
    assert.ok((arch.x-b.x)*-Math.sin(b.a)+(arch.z-b.z)*-Math.cos(b.a)>0)
  }
})
test('the arch, dance square and fire tower replace overlapping buildings from any tile',()=>{
  const block=(x,z,w,d)=>{
    const q=arch.world(x,z)
    return {line:rectangle(q.x,q.z,arch.a,w,d)}
  }
  assert.equal(archLot(block(0,0,10,5)),true)
  assert.equal(archLot(block(0,20,5,5)),true)
  assert.equal(archLot(block(-45,4,1,1)),true)
  // All corners outside, but the wall crosses the full width of the stand.
  assert.equal(archLot(block(0,-2,100,2)),true)
  assert.equal(archLot(block(0,0,120,120)),true)
  assert.equal(archLot({...block(0,0,120,120),holes:[block(0,0,100,100).line]}),false)
  assert.equal(archLot(block(-44,-9,6,6)),false)
  assert.equal(archLot(block(0,30,8,7)),false)
})
// B1077
const near=(a,b)=>Math.abs(a-b)<1e-6
test('a seat in a turned group keeps its place and looks the way the bench does',()=>{
  // A bench whose back is at the group's +x: the sitter looks along -x, turned with the group.
  const b=seat(10,20,Math.PI/2,0,0,1,1.82,Math.PI/2)
  assert.ok(near(b.x,10)&&near(b.z,20))
  // The group's -x points to +z after a quarter turn.
  assert.ok(near(-Math.sin(b.a),0)&&near(-Math.cos(b.a),1))
  const c=seat(0,0,0,0,-1.5,1,2.2,Math.PI)
  assert.ok(near(c.z,-1.5)&&near(-Math.cos(c.a),1))
})
test('sitting down takes the nearest free place and keeps off the ends and the neighbours',()=>{
  const b=seat(0,0,0,0,0,.5,2.2,0)
  assert.ok(near(place(b,{x:9,z:0}).x,2.2/2-.31))
  const q={x:.1,z:.9,y:.09}
  assert.ok(near(nearest([b],q).x,.1))
  assert.ok(near(nearest([b],q,[{x:.2,z:0,y:.5}]).x,-(2.2/2-.31)))
  assert.equal(nearest([b],q,[{x:.7,z:0,y:.5},{x:-.5,z:0,y:.5}]),undefined)
  assert.equal(nearest([b],{x:0,z:1.5,y:.09}),undefined)
  assert.equal(nearest([b],{...q,y:4}),undefined)
  assert.equal(nearest([{...b,r:.8}],q),undefined)
})
test('standing up steps ahead, or beside what blocks the way',()=>{
  const s={x:0,z:0,y:.5,a:0}
  assert.ok(ahead(s,()=>false).z<-.6)
  const side=ahead(s,(x,z)=>z<-.5)
  assert.ok(side&&side.z>=-.5)
  assert.equal(ahead(s,()=>true),null)
})
test('the seat yaw sent to the others is always above zero and means the same direction',()=>{
  for(const a of [0,-.557,Math.PI,-9,12.4]){
    const h=heading(a)
    assert.ok(validBench(h),a+' '+h)
    assert.ok(Math.abs(Math.sin(h)-Math.sin(a))<1e-9&&Math.abs(Math.cos(h)-Math.cos(a))<1e-9)
  }
  for(const v of [true,0,-1,7,'1',NaN,undefined])assert.equal(validBench(v),false)
})

test('B1157 from whatever side one comes, one sits in the same place looking the same way; not through a wall',()=>{
  const b={x:10,z:20,y:.5,a:.6,w:.7},seen=new Set() // a seat for one
  for(let i=0;i<12;i++){
    const u=i*Math.PI/6,at=nearest([b],{x:10+Math.sin(u)*1.1,z:20+Math.cos(u)*1.1,y:0});assert.ok(at)
    seen.add([at.x,at.z,at.a].map(v=>v.toFixed(1)).join())
  }
  assert.equal(seen.size,1)
  const wall=(x,z)=>x>10.4&&x<10.5
  const from=x=>nearest([b],{x,z:20,y:0},[],at=>way({x,z:20},at,wall))
  assert.equal(from(11.1),undefined,'behind the wall');assert.ok(from(9),'this side of it')
  assert.ok(way({x:9,z:20},{x:10,z:20},x=>x>9.8),'a bench against a wall is fine')
})
test('nobody sits down in somebody: the free end is taken, also from before the sitter, and a full bench offers nothing (B1806)',()=>{
  const b=seat(0,0,0,0,0,.5,1.82,0),left=place(b,b,-1),right=place(b,b,1)
  // Standing right in front of the one at the left end.
  const q={x:left.x,z:left.z-.8,y:.1},got=nearest([b],q,[left])
  assert.ok(got&&Math.hypot(got.x-left.x,got.z-left.z)>=apart&&near(got.x,right.x))
  assert.equal(nearest([b],q,[left,right]),undefined)
  assert.ok(!occupied(right,[left])&&occupied(left,[left]))
  // A passer-by keeps the end it wants, takes the other from a player, and stays away from a full bench.
  assert.equal(freeEnd(b,-1,[]),-1)
  assert.equal(freeEnd(b,-1,[left]),1)
  assert.equal(freeEnd(b,1,[right]),-1)
  assert.equal(freeEnd(b,1,[left,right]),0)
})
