// B1982: what a built tile keeps, in few things: the collections of the young last as long as there are things that outlive them.
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {Cells,Pile}=await import('../public/cells.js')
const {sampler,onWay}=await import('../public/traffic.js')
const {T,pedestrian,figure,person}=await import('../public/art.js')
const {load,use}=await import('../public/person-model.js')
const {wardrobe}=await import('../public/crowd.js')
const {walkerWays}=await import('../public/walker-ways-rules.js')

let s=5
const random=()=>(s=Math.imul(s,48271)>>>1)/2147483648
const rowOf=(c,k)=>{const out=[];for(let n=c.first(k);n>=0;n=c.next(n))out.push(c.of(n));return out}
test('a grid of squares answers as a map of lists does, in the order things were put',()=>{
  for(const size of [0,1,7,3000]){
    const cells=new Cells(),lists=new Map()
    for(let i=0;i<size;i++)for(let n=0;n<4;n++){
      const k=(Math.floor(random()*60)-30)*65536+Math.floor(random()*60)-30,l=lists.get(k)
      cells.put(k,i);if(!l)lists.set(k,[i]);else if(l.at(-1)!==i)l.push(i)
    }
    cells.seal()
    for(let i=-32;i<32;i++)for(let j=-32;j<32;j++)assert.deepEqual(rowOf(cells,i*65536+j),lists.get(i*65536+j)||[])
  }
})
test('the walkers\' roads answer by the nearest things of their square: along, over and beside a road, on its bridge and off it',()=>{
  const main={line:[[0,-100],[0,100]],width:12,lanes:4,name:'Pärnu mnt'},side={line:[[0,0],[300,0]],width:7},over={line:[[50,-60],[50,60]],width:8,bridge:true}
  const {asphalt}=walkerWays({ways:[main,side],reach:[over]})
  assert.deepEqual([asphalt(0,50,false,0,1),asphalt(0,50,false,1,0),asphalt(0,50,false),asphalt(9,50,false)],[3,2,3,0])
  assert.deepEqual([asphalt(200,1,false,0,1),asphalt(200,1,false,1,0),asphalt(200,5,false,0,1)],[1,3,0])
  assert.deepEqual([asphalt(50,30,true,1,0),asphalt(50,30,false,1,0)],[1,0])
})
test('a way of points and one of numbers go the same, and who asks in every picture gets the same object back',()=>{
  const points=[[0,0],[40,0,.5],[40,0],[40,30,.7],[-20,35]],flat=Float64Array.from(points.flatMap(p=>[p[0],p[1],p[2]||0]))
  for(const closed of [true,false]){
    const a=onWay({line:points,closed},3),b=onWay({line:flat,closed},3)
    assert.equal(a.seconds,b.seconds)
    for(let t=-5;t<2*a.seconds;t+=.7){const p=a.at(t),q=b.now(t);assert.deepEqual({...q},p);assert.equal(a.phase,b.phase);assert.deepEqual(b.peek(t+9),a.peek(t+9));assert.equal(a.phase,b.phase)}
    assert.equal(b.now(1),b.now(2));assert.notEqual(b.at(1),b.at(2))
  }
  assert.throws(()=>sampler([[1,1],[1,1]],2))
})
test('street walkers keep nothing they share: marks, matrices and the ball are one, what they do is told once, and their shoulders wait to be drawn',async()=>{
  const old=use(await load())
  try{
    const g=new T.Group(),two=[4,9].map(i=>pedestrian(g,i%4,wardrobe(i),true)),[a,b]=two.map(o=>o.userData),skin=o=>o.children.find(m=>m.isSkinnedMesh)
    const [x,y]=two.map(skin)
    assert.equal(x.boundingSphere,y.boundingSphere);assert.equal(x.bindMatrix,y.bindMatrix);assert.notEqual(x.bindMatrixInverse,y.bindMatrixInverse)
    assert.equal(a.shoulders.marks,b.shoulders.marks);assert.equal(a.animate,b.animate);assert.equal(a.eyes.blink,b.eyes.blink)
    assert.deepEqual([a.eyes.look,a.eyes.pupils,a.sewn,a.face.now,a.shoulders.made],[null,null,null,null,null])
    const i=a.shoulders.first,{bones}=x.skeleton;assert.deepEqual([bones[i],bones[i+1]],a.joints.arms)
    g.updateMatrixWorld(true);x.skeleton.update()
    assert.deepEqual([bones[i],bones[i+1]],a.shoulders.joints);assert.equal(b.shoulders.made,null)
    a.outline() // dressing one anew leaves it as it is
    assert.equal(two[0].children.filter(m=>m.isSkinnedMesh).length,1)
    // One who is no walker still turns its eyes, and is made one piece when it is asked.
    const p=person(g,1,wardrobe(4));p.userData.eyes.look(1,0);p.userData.outline();assert.equal(p.children.filter(m=>m.isSkinnedMesh).length,2)
  }finally{use(old)}
})
test('the long lists numbers are gathered in are used again, and what was gathered is its own',()=>{
  const a=new Pile(),long=a.list;for(let i=0;i<9000;i++)a.push(i/3) // more than it began with
  const x=a.done();assert.deepEqual([x.length,x[8999],x.constructor],[9000,8999/3,Float64Array])
  const b=new Pile(),c=new Pile();assert.notEqual(b.list,c.list,'two at once have a list each');assert.notEqual(b.list,long)
  b.push(7);assert.deepEqual([...b.done(Int32Array)],[7],'nothing of the last is left');assert.equal(x[0],0,'and the last is not written into')
})
test('the asphalt by its squares answers as going through all of the ways does',async()=>{
  const {asphalt}=await import('../public/streets.js')
  let s=7;const R=()=>(s=Math.imul(s,48271)%2147483647,Math.abs(s)/2147483647)
  const ways=Array.from({length:60},(_,i)=>{let x=R()*300,z=R()*300;return {line:Array.from({length:4},()=>[x+=R()*60-30,z+=R()*60-30]),width:3+R()*9,...(i%9===0&&{bridge:true})}})
  const covers=asphalt(ways);let hits=0
  for(let i=0;i<4000;i++){
    const x=R()*300,z=R()*300,self=i%3?ways[i%60]:undefined
    const want=ways.filter(w=>w.width>=5&&w!==self&&!(self&&!!w.bridge!==!!self.bridge)&&w.line.some((q,k)=>{
      if(!k)return false
      const [a,b]=w.line[k-1],dx=q[0]-a,dz=q[1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a-dx*f,z-b-dz*f)<w.width/2-.35
    }))
    const got=covers(x,z,self);if(want.length)hits++
    assert.equal(!!got,want.length>0);if(got)assert.ok(want.includes(got))
  }
  assert.ok(hits>300,hits)
})
test('squares where nothing stands share one empty list',async()=>{
  const {solidsBy}=await import('../public/squares-rules.js')
  const list=Array.from({length:40},(_,i)=>({x:i*9,z:0,w:2,d:2,h:3}))
  assert.equal(solidsBy(list,500,500),solidsBy(list,-500,700));assert.equal(solidsBy(list,500,500).length,0)
  const near=solidsBy(list,90,1);assert.ok(near.length>0);assert.equal(solidsBy(list,90,1),near)
})
