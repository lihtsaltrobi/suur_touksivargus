import test from 'node:test'
import assert from 'node:assert/strict'
import {forks,joinWays,edges,streetEdges,onIsland,inMedian,besides,nearest,pointAt,lengthOf,ALL,TOUCH} from '../public/road-joins.js'

// A 15 m two-way road coming down from z=100 that parts at the origin into two one-way carriageways
// (as Tulika at Endla). Driving on towards -z, the outgoing one keeps to the right (+x).
const stem={line:[[0,100],[0,0]],width:15,lanes:4}
const out={line:[[0,0],[6,-30],[12,-150]],width:8,oneway:true,lanes:2}
const back={line:[[-12,-150],[-6,-30],[0,0]],width:7,oneway:true,lanes:2}
const gapAt=(a,b,d)=>nearest(b.line,pointAt(a.line,d).p).g

test('a two-way road parting into carriageways that run on side by side is a dual fork',()=>{
  const [f]=forks([stem,out,back])
  assert.equal(f.type,'dual');assert.equal(f.stem.way,stem)
  assert.deepEqual(new Set([f.a.flow,f.b.flow]),new Set(['in','out']))
})
test('carriageways that go separate ways after the fork are a split',()=>{
  const turn={line:[[0,0],[8,-30],[60,-60]],width:8,oneway:true}
  assert.equal(forks([stem,turn,back])[0].type,'split')
})
test('lanes, slip and Y forks',()=>{
  const one={line:[[0,100],[0,0]],width:8,oneway:true}
  const left={line:[[0,0],[-6,-30],[-8,-60]],width:7,oneway:true},right={line:[[0,0],[6,-30],[30,-200]],width:7,oneway:true}
  const f=forks([one,left,right])[0]
  assert.equal(f.type,'lanes');assert.equal(f.kind,'turn')
  assert.equal(forks([stem,{...left,oneway:false},right])[0].type,'slip')
  assert.equal(forks([stem,{...left,oneway:false},{...right,oneway:false}])[0].type,'y')
  // Two roads meeting square on are no fork.
  assert.equal(forks([stem,{line:[[0,0],[50,0]],width:7},{line:[[0,0],[-50,0]],width:7}]).length,0)
})
test('the branches are pushed apart until their carriageways touch, the shared node stays',()=>{
  const {ways,forks:[f]}=joinWays([stem,out,back])
  const [s,a,b]=ways
  assert.deepEqual(a.line[0],[0,0]);assert.deepEqual(b.line.at(-1),[0,0]);assert.deepEqual(s.line,stem.line)
  assert.deepEqual(a.line.at(-1),[12,-150]);assert.deepEqual(b.line[0],[-12,-150])
  // Before: 1.6 m apart 8 m out. After: side by side past the entry, as far as they were closer than that.
  assert.ok(gapAt(out,back,10)<5)
  for(const d of [f.entry,16,20,30])assert.ok(gapAt(a,b,d)>7.5-.4,'at '+d+': '+gapAt(a,b,d))
  // The outgoing carriageway stays on the right of traffic coming down the stem.
  assert.ok(pointAt(a.line,15).p[0]>3)
  // The input is not changed.
  assert.deepEqual(out.line,[[0,0],[6,-30],[12,-150]])
})
test('edge bits: nothing in the entry, no inner kerb where they touch, no inner pavement on the island',()=>{
  const {ways:[,a,b],forks:[f]}=joinWays([stem,out,back])
  const j=a.joins[0]
  assert.equal(edges(a,1),ALL&~31)
  assert.ok(j.touch>=f.entry&&j.island>j.touch)
  const inner=j.side>0?2:1
  const mid=edges(a,(j.entry+j.touch)/2)
  if(j.touch>j.entry+1)assert.equal(mid&inner,0)
  assert.equal(edges(a,(j.touch+j.island)/2)&inner<<2,0)
  assert.ok(edges(a,(j.touch+j.island)/2)&inner)
  // Side by side all the way: a median to the end, with kerbs but no pavement on it.
  assert.equal(edges(a,lengthOf(a.line)-1)&(3|16),3|16)
  // The far end of the incoming way is its start, so its joins count from the end.
  assert.equal(edges(b,lengthOf(b.line)-1),0)
})
test('nobody walks on the island between the branches',()=>{
  const {forks:list}=joinWays([stem,out,back])
  assert.ok(onIsland(list,0,-60))
  assert.ok(!onIsland(list,20,-60));assert.ok(!onIsland(list,0,40))
})
test('a branch with a side street close to the fork is left alone',()=>{
  const side={line:[[2,-10],[40,-10]],width:5.5}
  const bent={...out,line:[[0,0],[2,-10],[6,-30],[12,-150]]}
  const {ways,forks:list}=joinWays([stem,bent,back,side])
  assert.equal(list.length,0);assert.deepEqual(ways[1].line,bent.line)
})
test('the patch reaches from the stem edges to both outer kerbs',()=>{
  const {forks:[f]}=joinWays([stem,out,back])
  const xs=f.patch.map(p=>p[0])
  assert.ok(Math.min(...xs)<-7&&Math.max(...xs)>7)
  assert.equal(f.solid,true);assert.ok(f.centre.length>=2)
})
// Two one-way carriageways drawn as separate ways, `apart` metres between centre lines.
const pair=apart=>[{line:[[0,0],[0,-100]],width:7,oneway:true},{line:[[apart,-100],[apart,0]],width:7,oneway:true}]
test('parallel carriageways a metre apart make one surface: no kerbs or pavement between, asphalt fills the gap',()=>{
  const [a,b]=pair(8),m=streetEdges([a,b],[],[0,-50])
  // a runs towards -z, so b (+x) is on its right (side -1 in streets.js); b has a on its right too.
  assert.equal(edges(a,50)&(1|4),0);assert.equal(edges(a,50)&(2|8),2|8)
  const filled=(x,z)=>m.islands.fill.some(({polys:p})=>{for(let i=0;i<p.length;i+=1+2*p[i]){let l=0,r=0;for(let k=0,n=p[i];k<n;k++){const q=(k+1)%n,s=(p[i+1+2*q]-p[i+1+2*k])*(z-p[i+2+2*k])-(p[i+2+2*q]-p[i+2+2*k])*(x-p[i+1+2*k]);if(s>1e-3)l=1;if(s<-1e-3)r=1}if(!(l&&r))return true}return false})
  for(let z=-10;z>=-90;z-=5)assert.ok(filled(4,z),'gap at '+z)
  assert.ok(m.islands.rings.every(r=>r.inner.every(([x,z])=>z>-5||z<-95)),'no kerb in the gap')
  // Nobody walks in the filled gap either.
  assert.ok(inMedian(m,4,-50))
})
test('parallel carriageways further apart have a median with kerbs that nobody walks on',()=>{
  const [a,b]=pair(19),m=streetEdges([a,b],[],[0,-50])
  assert.equal(edges(a,50)&(1|4),1);assert.ok(m.islands.rings.length)
  assert.ok(inMedian(m,9.5,-50));assert.ok(!inMedian(m,-6,-50))
})
test('streets 40 m apart or crossing are left alone',()=>{
  const [a,b]=pair(40);besides([a,b])
  assert.equal(edges(a,50),ALL)
  const c={line:[[-50,-50],[50,-50]],width:7};besides([a,c])
  assert.equal(edges(a,50),ALL)
})
