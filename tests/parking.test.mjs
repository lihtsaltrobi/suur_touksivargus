import test from 'node:test'
import assert from 'node:assert/strict'
import {rings,parkable} from '../public/parking.js'
import {mitre} from '../public/streets.js'

// The Tulika roundabout as the city archive has it: six arcs between the
// streets that join it, plus two of those streets.
const at=([x,z])=>[x-640,z+1482]
const tulika=[
  [[-2.5,10.1],[2,10.1],[5.4,8.9],[8.8,6.6],[9.9,4.4],[10.4,2.2],[11,-1.2]],
  [[11,-1.2],[9.8,-5.6],[6.9,-8.9]],
  [[6.9,-8.9],[2.9,-11.1],[-1.6,-11.1],[-6.2,-9.9],[-8.4,-7.7]],
  [[-8.4,-7.7],[-9.5,-6.5]],
  [[-9.5,-6.5],[-10.6,-4.3],[-11.2,-0.9],[-11.1,1.3],[-10,4.6],[-8.2,6.8]],
  [[-8.2,6.8],[-5.9,9],[-4.2,9],[-2.5,10.1]],
  [[-9.5,-6.5],[-24.8,-6.4],[-33.9,-4]],
  [[-2.5,10.1],[7.8,16.7],[14.6,21.1],[32.4,36.5],[47.9,51.9]]
].map(line=>({line:line.map(at),width:7}))

test('a roundabout split into arcs and a closed turning loop are both rings',()=>{
  const [ring]=rings(tulika)
  assert.equal(rings(tulika).length,1)
  assert.ok(Math.hypot(ring.x+640,ring.z-1482)<1.5&&Math.abs(ring.r-10.5)<1.5,JSON.stringify(ring))
  const loop=Array.from({length:13},(_,i)=>[100+9*Math.cos(i*Math.PI/6),9*Math.sin(i*Math.PI/6)])
  assert.equal(rings([{line:loop,width:4}]).length,1)
})

test('straight streets, bends and a single curve are not rings',()=>{
  const curve=Array.from({length:7},(_,i)=>[30*Math.cos(i*Math.PI/12),30*Math.sin(i*Math.PI/12)])
  assert.deepEqual(rings([
    {line:[[0,0],[50,0],[100,0]],width:7},
    {line:[[0,0],[0,40],[40,40]],width:7},
    {line:curve,width:7},
    {line:[[0,0],[0.01,10],[0,20]],width:7}
  ]),[])
})

test('scooters stay off the roundabout, its island and every carriageway',()=>{
  const loops=rings(tulika),ok=(x,z,nx=0,nz=1,rides=[])=>parkable(x,z,nx,nz,{ways:tulika,loops,rides})
  // Island centre, the inner pavement and the ring road itself.
  for(const [x,z] of [[0,0],[0,4.5],[4,-3],[0,-11],[11.5,0]])assert.ok(!ok(...at([x,z])),'at '+[x,z])
  // The pavement of a street leaving the roundabout, well clear of it.
  const [x,z]=at([30,30]),n=[Math.SQRT1_2,-Math.SQRT1_2],[px,pz]=[x+n[0]*5.1,z+n[1]*5.1]
  assert.ok(ok(px,pz,...n))
  assert.ok(!ok(x,z,...n),'on the carriageway')
})

test('no scooter on a strip between two roads, and no crowding',()=>{
  const ways=[{line:[[0,0],[200,0]],width:7},{line:[[0,12],[200,12]],width:7},{line:[[0,40],[200,40]],width:7}]
  const ok=(x,z,nz,rides=[])=>parkable(x,z,0,nz,{ways,loops:[],rides})
  assert.ok(!ok(50,5.1,1),'median between parallel roads')
  assert.ok(ok(50,-5.1,-1))
  assert.ok(ok(50,17.1,1))
  const rides=[]
  for(let x=0;x<=200;x+=2)if(ok(x,-5.1,-1,rides))rides.push({x,z:-5.1,type:'Bolt'})
  for(const a of rides)assert.ok(rides.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<25).length<=3)
  assert.ok(rides.length>=8)
})

test('a bend closes the outer wedge between two straight pieces and nothing more',()=>{
  const turn=.6,from=[1,0],to=[Math.cos(turn),Math.sin(turn)]
  // Going +x and turning towards +z opens the gap on the -z side.
  const pieces=mitre([0,0],from,to,0,3.5)
  assert.equal(pieces.length,1)
  const inside=(poly,[x,z])=>poly.every((p,i)=>{
    const q=poly[(i+1)%poly.length]
    return (q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0])<=1e-9
  })||poly.every((p,i)=>{
    const q=poly[(i+1)%poly.length]
    return (q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0])>=-1e-9
  })
  assert.ok(inside(pieces[0],[Math.sin(turn/2)*3,-Math.cos(turn/2)*3]))
  assert.ok(!inside(pieces[0],[Math.sin(turn/2)*3,Math.cos(turn/2)*3]))
  for(const poly of pieces)for(const [x,z] of poly)assert.ok(Math.hypot(x,z)<=3.5/Math.cos(turn/2)+1e-9&&z<=1e-9)
  // The pavement ring is two convex pieces outside the carriageway.
  const ring=mitre([0,0],from,to,3.5,5.5)
  assert.equal(ring.length,2)
  for(const poly of ring)for(const [x,z] of poly)assert.ok(Math.hypot(x,z)>=3.5-1e-9&&Math.hypot(x,z)<=5.5/Math.cos(turn/2)+1e-9)
  assert.deepEqual(mitre([0,0],from,from,0,3.5),[])
})
