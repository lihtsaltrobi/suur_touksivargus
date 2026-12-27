// B1467, B1468: the Patkuli stairs, the ground round them and the passage on to Rahukohtu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare,patched,walks} from '../public/grades.js'
import {terrain,footing,datum} from '../public/streets.js'
import {inside} from '../public/shapes.js'
import {along,treads,crossings,reach} from '../public/patkuli-rules.js'
import {patkuliGrades,patkuliGates,source} from '../server/patkuli.mjs'
import {project} from '../public/projection.js'

const data=JSON.parse(readFileSync(new URL('../server/patkuli.json',import.meta.url)))
const y=h=>h-datum,near=(a,b,eps=.05)=>Math.abs(a-b)<eps
const tile=()=>({x:300,z:0,grid:Array(289).fill(47),ways:[],grades:prepare(patkuliGrades(1,0),datum)})

test('the stairs climb some 15 cm a step from Toompark to the viewing platform, as the map counts them',()=>{
  assert.match(source,/Maa- ja Ruumiamet.*dtm-1.*\d{4}-\d\d-\d\d.*OpenStreetMap/)
  const flights=data.ways.filter(w=>w.steps)
  assert.equal(flights.reduce((s,w)=>s+w.steps,0),185);assert.equal(flights.length,7)
  for(const w of flights){const rise=Math.abs(w.line.at(-1)[2]-w.line[0][2])/w.steps;assert.ok(rise>.12&&rise<.18,w.id+' '+rise)}
  const hs=data.ways.flatMap(w=>w.line.map(p=>p[2]));assert.ok(Math.min(...hs)<22&&Math.max(...hs)>46)
  // The foot of the lowest flight by Toompark, the platform on the bank.
  const [x,z]=project([24.741016,59.438581]),platform=data.ways.flatMap(w=>w.line).find(p=>Math.hypot(p[0]-x,p[1]-z)<1)
  assert.ok(platform[2]>42&&platform[2]<46,'platform '+platform[2])
})
test('only the tile under the stairs gets them, with the passage',()=>{
  assert.deepEqual(patkuliGrades(0,0),[]);assert.deepEqual(patkuliGates(2,0),[])
  const g=patkuliGrades(1,0);assert.equal(g[0].kind,'patch');assert.equal(g.filter(l=>l.walk).length,17)
  assert.equal(patkuliGates(1,0).length,2)
})
test('the ground round the stairs is the measured one, eased into the elevation model at the edge',()=>{
  const [patch]=prepare(patkuliGrades(1,0),datum),{x,z,step,cols}=patch
  assert.equal(patched(patch,x-1,z,5),5);assert.equal(patched(patch,x,z+10,5),5,'nothing at the very edge')
  const mid=[x+30*step,z+20*step];assert.ok(near(patched(patch,...mid,0),patch.h[20*cols+30]))
  // In the old model the whole bank was the plateau at 47 m; at the foot of the 48 steps it is now 21 m.
  const t=tile(),foot=data.ways.find(w=>w.steps===48).line[0]
  assert.ok(terrain(t,foot[0],foot[1])<y(23),'foot '+terrain(t,foot[0],foot[1]))
})
test('B1982: the stairs under a point are the same with far lines passed over by their boxes',()=>{
  const t=tile(),bare=t.grades.map(({box,...g})=>g);let on=0,n=0
  for(const g of bare)if(g.walk)for(const [u,v] of g.line)for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
    const x=u+i*.31,z=v+j*.29,a=walks(t.grades,x,z);n++;on+=a.length>0;assert.deepEqual(a,walks(bare,x,z))
  }
  assert.ok(on>50&&on<n,on+' of '+n)
})
test('feet keep to the flight they are on where two of a switchback lie close',()=>{
  const t=tile(),upper=data.ways.find(w=>w.steps===24),[a,b]=upper.line,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],h=y((a[2]+b[2])/2)
  assert.ok(walks(t.grades,...mid).some(v=>near(v,h)))
  assert.ok(near(footing(t,...mid,h),h),'on the flight')
  // Every landing and flight is 2.6 m clear of any other more than 1.5 m above or below it.
  const pts=data.ways.flatMap(w=>w.line)
  for(const w of data.ways)for(let k=1;k<w.line.length;k++)for(const p of pts){
    const [u,v,hu]=w.line[k-1],[s,r,hs]=w.line[k],dx=s-u,dz=r-v,f=Math.max(0,Math.min(1,((p[0]-u)*dx+(p[1]-v)*dz)/(dx*dx+dz*dz)))
    if(f>0&&f<1&&Math.abs(p[2]-(hu+(hs-hu)*f))>1.5)assert.ok(Math.hypot(p[0]-u-dx*f,p[1]-v-dz*f)>2.4,w.id+' '+p)
  }
})
test('a flight has a tread for every step, each top a step over the last',()=>{
  const list=treads(4,2,10,10.6)
  assert.deepEqual(list.map(q=>+q.top.toFixed(2)),[10.15,10.3,10.45,10.6]);assert.equal(list[0].depth,.5);assert.equal(list[3].s,1.75)
  assert.deepEqual(treads(2,1,10,9.7).map(q=>+q.top.toFixed(2)),[10,9.85],'a line that runs down its steps')
  const line=[[0,0,1,0],[3,4,2,5],[3,10,2,11]];assert.deepEqual(along(line,2.5),{x:1.5,z:2,h:1.5,dx:.6,dz:.8});assert.equal(along(line,8).z,7)
})
test('the passage is open through the house it runs under, its walls still stand',()=>{
  const house=[[0,0],[10,0],[10,8],[0,8],[0,0]],gate={line:[[5,1],[5,7]],half:1.3},long=reach(gate.line)
  assert.deepEqual(long,[[5,-2],[5,10]]);assert.equal(crossings(long,house).length,2)
  const b={line:house,minX:0,maxX:10,minZ:0,maxZ:8,h:12,gaps:[{line:long,half:gate.half,gate}]}
  assert.ok(!inside(b,5,4,.32)&&!inside(b,5.9,-.1,.32),'in the passage and at its door')
  assert.ok(inside(b,7,4,.32)&&inside(b,2,4))
  assert.ok(inside({...b,gaps:undefined},5,4))
})
