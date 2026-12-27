// B1751: streets under houses.
import test from 'node:test'
import assert from 'node:assert/strict'
import {survey,planOf,openings,pierced,lining,offset,clearance,PASS,halfOf,open} from '../public/underpass-rules.js'
import {facades} from '../public/facades.js'
import {solid} from '../public/roadway.js'
import {dropped} from '../public/city.js'

const box=(x0,z0,x1,z1,h,more={})=>({line:[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]],h,...more})
const way=(line,width=7,more={})=>({line,width,...more}),kinds=(h,w)=>survey(h,w).map(r=>r.kind)
const slab=box(0,0,60,16,17)

test('a street that comes out on the other side raises the house, whatever the map says of a passage',()=>{
  for(const passage of [undefined,true,false])assert.deepEqual(kinds([slab],[way([[30,-40],[30,60]],7,{passage})]),['pass'])
  const {over,out}=planOf([slab],[way([[30,-40],[30,60]])]),[g]=over.get(slab.line)
  assert.equal(out.size,0);assert.equal(g.high,4.5);assert.equal(g.half,7/2+PASS.walk)
  assert.ok(g.line[0][1]<-3&&g.line.at(-1)[1]>19,'past both walls')
})
test('not one that touches a corner, grazes a wall, crosses a bridge, or lies under or over the ground',()=>{
  assert.deepEqual(kinds([slab],[way([[-10,8],[8,-10]])]),[],'past the corner')
  assert.deepEqual(kinds([slab],[way([[-6,8],[8,-6]])]),['touch'])
  assert.deepEqual(kinds([slab],[way([[-20,.6],[80,.6]])]),['touch'])
  for(const more of [{bridge:true},{off:true}])assert.deepEqual(kinds([slab],[way([[30,-40],[30,60]],7,more)]),[])
  assert.deepEqual(kinds([slab],[way([[30,-40],[30,60]],2)]),[],'a footpath')
})
test('a street that stops inside ends there, one drawn up to the wall alone does not count',()=>{
  assert.deepEqual(kinds([slab],[way([[30,-40],[30,8]])]),['ends'])
  assert.deepEqual(kinds([slab],[way([[30,-40],[30,2]])]),['touch'])
  // On as another street past the wall, or from one to the next inside.
  assert.deepEqual(kinds([slab],[way([[30,-40],[30,8]]),way([[30,8],[30,50]],4)]),['pass','pass'])
  // A side street inside that leads nowhere, and a loop with one way in.
  assert.deepEqual(kinds([slab],[way([[30,-40],[30,8],[30,50]]),way([[30,8],[50,8]],4)]),['pass','pass','ends'])
  assert.deepEqual(new Set(kinds([slab],[way([[30,-40],[30,5]]),way([[30,5],[40,5],[40,12],[30,12],[30,5]],4)])),new Set(['ends']))
})
test('a shed or a house of unknown height gives way, a mapped passage is believed',()=>{
  const road=way([[30,-40],[30,60]])
  assert.deepEqual(kinds([box(0,0,60,9,6.4)],[road]),['low'])
  for(const o of [{passage:true},{under:true}])assert.deepEqual(kinds([box(0,0,60,9,6.4)],[{...road,...o}]),['pass'])
  assert.deepEqual(kinds([box(0,0,60,16,6.4)],[road]),['pass'],'a big hall is no shed')
  assert.equal(clearance(box(0,0,60,9,3),true),0)
  const shed=box(0,0,60,9,3),plan=planOf([shed],[road])
  assert.ok(plan.out.has(shed.line)&&!plan.over.size)
  const tile={x:3000,z:3000,under:plan}
  const far=(b,x=3000)=>({...b,line:b.line.map(([u,v])=>[u+x,v+x])}),moved=far(shed),tall=far(slab)
  assert.match(dropped({...tile,under:planOf([moved],[way([[3030,2960],[3030,3060]])])},moved,[]),/B1751/)
  // The road used to win over any house below 35 m (B951); a raised one stays.
  const street=way([[3030,2960],[3030,3060]],7,{passage:false})
  assert.match(dropped({x:3000,z:3000},tall,[street]),/B951/)
  assert.equal(dropped({x:3000,z:3000,under:planOf([tall],[street])},tall,[street]),'')
})
test('the steps of one house are raised together',()=>{
  const a=box(0,0,30,16,17,{step:1}),b=box(30,0,60,16,9,{step:1}),{over}=planOf([a,b],[way([[-20,8],[80,8]])])
  assert.ok(over.has(a.line)&&over.has(b.line));assert.equal(over.get(a.line)[0].high,over.get(b.line)[0].high)
})
test('two carriageways get two openings, close ones share one',()=>{
  const at=x=>way([[x,-40],[x,60]]),cuts=d=>openings([0,0],[60,0],planOf([slab],[at(20),at(20+d)]).over.get(slab.line))
  assert.equal(cuts(14).length,2);assert.equal(cuts(11).length,1)
  const [[u0,u1]]=openings([0,0],[60,0],planOf([slab],[at(20)]).over.get(slab.line)),half=halfOf({width:7})
  assert.ok(Math.abs(u0-20+half)<.1&&Math.abs(u1-20-half)<.1)
})
test('whole bays stay beside an opening and the pieces fill the wall',()=>{
  const p=pierced(33,10,[[8,14]])
  assert.ok(Math.abs(p.reduce((s,q)=>s+q.u1-q.u0,0)-33)<1e-9)
  assert.deepEqual(p.filter(q=>q.bays).map(q=>[q.from,q.bays]),[[0,2],[5,5]])
  assert.deepEqual(p.filter(q=>q.open).map(q=>[q.u0,q.u1]),[[8,14]])
})
test('side walls run through the house and pillars keep off the carriageway',()=>{
  const gaps=planOf([slab],[way([[30,-40],[30,60]])]).over.get(slab.line),{walls,pillars}=lining(slab,gaps)
  assert.equal(walls.length,2);assert.ok(walls.every(([p,q])=>Math.abs(Math.hypot(p[0]-q[0],p[1]-q[1])-16)<.2))
  assert.equal(pillars.length,0)
  const along=planOf([slab],[way([[-30,4.2],[90,4.2]])]).over.get(slab.line),open_=lining(slab,along)
  assert.ok(open_.pillars.length>=5&&open_.pillars.every(([,z])=>Math.abs(z-4.2)>3.5))
  assert.deepEqual(offset([[0,0],[10,0],[10,10]],1),[[0,1],[9,1],[9,10]])
})
test('no wall, window or awning stands in the opening, the floors above stay',()=>{
  const {over}=planOf([slab],[way([[30,-40],[30,60]])]),gaps=over.get(slab.line)
  const build=under=>{const f=facades();f.add(slab.line,0,17,[30,8,'Tänav','1','retail',''],[],undefined,undefined,undefined,under);let g;f.finish({add:m=>{g=m.geometry}});return g}
  globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})}),width:0,height:0})}
  const g=build({gaps,top:4.5}),p=g.attributes.position.array,idx=g.index.array
  let above=0
  for(let i=0;i<idx.length;i+=3){
    const q=[0,1,2].map(k=>[p[idx[i+k]*3],p[idx[i+k]*3+1],p[idx[i+k]*3+2]]),m=[0,1,2].map(k=>(q[0][k]+q[1][k]+q[2][k])/3)
    if(Math.abs(m[0]-30)<4.9&&m[1]<4.4&&m[1]>.1)assert.fail('something in the opening at '+m)
    if(Math.min(...q.map(v=>v[0]))<30&&Math.max(...q.map(v=>v[0]))>30&&m[1]>4.6)above++
    assert.ok(q.flat().every(Number.isFinite))
  }
  assert.ok(above>4)
  assert.ok(open(gaps,30,8)&&solid(slab,30,8))
  assert.ok(build().index.count<idx.length+400)
})
test('B1982 a street that ends in a house at the very middle of the map ends there as anywhere else',()=>{
  for(const [x,z] of [[0,0],[50,-30]]){
    const house={line:[[x-20,z-10],[x+20,z-10],[x+20,z+10],[x-20,z+10],[x-20,z-10]],h:20},street={width:7,line:[[x,z-60],[x,z]]}
    assert.deepEqual(survey([house],[street]).map(r=>[r.kind,Math.round(r.length)]),[['ends',10]])
  }
})
