import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../public/island-place.js'
import * as R from '../public/island-work-rules.js'
import {caps} from '../public/earn-rules.js'
import {Sheet} from '../public/old-farm-kit.js'

test('B2031 every bigger island has a work, its pay within the cap',()=>{
  assert.deepEqual([...new Set(R.works.map(w=>w.island))].sort(),['Hiiumaa','Kihnu','Muhu','Saaremaa','Vormsi'])
  for(const w of R.works){assert.ok(w.pay>0&&w.pay<=caps[R.reason].each,w.id);assert.ok(R.total(w)>=2,w.id);assert.ok(w.ask&&w.done&&w.who&&w.title,w.id)}
  assert.equal(new Set(P.mills.map(m=>m.id)).size,P.mills.length)
})
test('B2031 the torches are lit in any order, each once',()=>{
  const w=R.byId.linnus,run=R.begin(w);assert.equal(R.act(run,{x:0,z:0}),'')
  for(const q of [...w.points].reverse()){assert.equal(R.act(run,q),'do');if(run.phase==='on')assert.equal(R.offer(run,q),null)}
  assert.equal(run.phase,'done')
  // None of them is in the castle's wall.
  const c=Math.cos(P.castle.a),s=Math.sin(P.castle.a);for(const q of [w.at,...w.points]){const x=q.x-P.castle.x,z=q.z-P.castle.z,u=x*c-z*s,v=x*s+z*c;assert.ok(Math.abs(u)>P.castle.l/2+1||Math.abs(v)>P.castle.d/2+1,u+','+v)}
})
test('B2031 stones and wood are carried one load at a time',()=>{
  for(const id of ['koguva','kopu']){const w=R.byId[id],run=R.begin(w);assert.equal(R.act(run,w.to),'');for(let i=0;i<w.n;i++){assert.equal(R.act(run,w.from),'take');assert.equal(R.act(run,w.from),'');assert.equal(R.target(run,w.from),w.to);assert.equal(R.act(run,w.to),'put')}assert.equal(run.phase,'done')}
})
test('B2031 the passenger wants a car that stops, the letters a bicycle and time',()=>{
  const k=R.begin(R.byId.kihnu),q=k.w.points[0];assert.equal(R.step(k,.1,q,'',0),'');assert.equal(R.step(k,.1,q,'Wagon',9),'');assert.equal(R.step(k,.1,q,'Wagon',0),'point')
  const v=R.begin(R.byId.vormsi);for(const o of v.w.points)assert.equal(R.step(v,1,o,'Bike',5),'point');assert.equal(v.phase,'done')
  const l=R.begin(R.byId.vormsi);assert.equal(R.step(l,l.w.time+1,{x:0,z:0},'Bike',5),'late')
})
test('B2031 a mapped house gives way only where ours stands',()=>{
  const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
  assert.ok(P.replaced(box(P.castle.x,P.castle.z,15)));assert.ok(P.replaced(box(-145374,57042,9)));assert.ok(!P.replaced(box(P.castle.x+60,P.castle.z,6)));assert.ok(!P.replaced(box(0,0,6)))
  assert.ok(P.near({x:Math.round(P.castle.x/300)*300,z:Math.round(P.castle.z/300)*300}));assert.ok(!P.near({x:0,z:0}))
})
