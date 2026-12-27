import test from 'node:test'
import assert from 'node:assert/strict'
import {inside} from '../public/city.js'
import {post,slab,grid,near,stops,toWorld,setExtras,extras} from '../public/props-rules.js'
import {drive} from '../public/physics.js'

test('the prop grid returns the props around a point and skips the far ones',()=>{
  const list=[post(0,0,.3,5),post(6,1,.12,5),post(30,0,.3,5),post(-200,40,.3,5)]
  const g=grid(list)
  const got=near(g,1,1,8)
  assert.ok(got.includes(list[0])&&got.includes(list[1]))
  assert.ok(!got.includes(list[3]))
  assert.equal(near(g,-200,40,2).length,1)
  // Thousands of props: a query still looks at a handful of cells.
  const many=Array.from({length:5000},(_,i)=>post(i%100*3,Math.floor(i/100)*3,.3,5))
  const few=near(grid(many),150,75,10);assert.ok(few.length>20&&few.length<150)
})

test('a walker stops at a trunk and a bench, may leave one it already overlaps, and passes low or far ones',()=>{
  const tree=post(0,0,.3,6),bench=slab(5,0,.62,1.9,.9,Math.PI/2)
  assert.equal(stops([tree],inside,-1,0,-.5,0,0),tree)
  assert.equal(stops([tree],inside,-1,1.2,-.5,1.2,0),undefined)
  // The bench is turned a quarter: 1.9 m along x, .62 m across.
  assert.equal(stops([bench],inside,5,-1.2,5,-.6,0),bench)
  assert.equal(stops([bench],inside,3.5,0,3.8,0,0),bench)
  // Already inside (spawned there): stepping away is allowed, deeper is not.
  assert.equal(stops([tree],inside,.2,0,.3,0,0),undefined)
  assert.equal(stops([tree],inside,.3,0,.2,0,0),tree)
  // Standing on a roof above it, or a flower bed lower than a kerb: no block.
  assert.equal(stops([tree],inside,-1,0,-.5,0,8),undefined)
  assert.equal(stops([post(0,0,.5,.2)],inside,-1,0,-.5,0,0),undefined)
})

test('a group point turns into world coordinates like three.js rotation.y',()=>{
  const q=toWorld(10,20,Math.PI/2,0,1)
  assert.ok(Math.abs(q.x-11)<1e-9&&Math.abs(q.z-20)<1e-9)
  const v=extras.version;setExtras('t',[post(0,0,.3,1)]);setExtras('t',[post(0,0,.3,1)])
  assert.equal(extras.lists.get('t').length,1);assert.equal(extras.version,v+2)
})

test('a car driven into a tree stops with crash impact, like into a wall',()=>{
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:14}
  let hit=0
  for(let i=0;i<60&&!hit;i++)hit=drive(car,1,.05,[post(0,-8,.3,6)],[])
  assert.ok(hit>5,'impact '+hit)
  assert.ok(car.z>-8,'stopped before the trunk at '+car.z)
  const bike={ride:'Bolt',x:0,y:0,z:0,a:0,speed:6}
  hit=0
  for(let i=0;i<60&&!hit;i++)hit=drive(bike,1,.05,[post(0,-4,.12,6)],[])
  assert.ok(hit>0&&bike.z>-4&&bike.hurl)
})

test('B1982 the things of a tile near a place: none missed, new ones and a tile made anew are seen',async()=>{
  const {thingsNear}=await import('../public/props-rules.js')
  let seed=3;const r=(a,b)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647)
  const t={things:Array.from({length:300},(_,i)=>({i,x:r(-160,160),z:r(-160,160)}))}
  for(let k=0;k<200;k++){
    const x=r(-150,150),z=r(-150,150),R=r(1,9),got=new Set(thingsNear(t,x,z,R))
    for(const q of t.things)if(Math.abs(q.x-x)<=R&&Math.abs(q.z-z)<=R)assert.ok(got.has(q))
    assert.ok(got.size<60)
  }
  const q={x:1,z:1};t.things.push(q);assert.ok(thingsNear(t,1,1,1).includes(q))
  const child=Object.create(t);child.things=[{x:1,z:1}];assert.deepEqual(thingsNear(child,1,1,1),child.things);assert.ok(thingsNear(t,1,1,1).includes(q))
  assert.deepEqual(thingsNear({},1,1,1),[]);assert.deepEqual(thingsNear({things:[]},1,1,1),[])
})
