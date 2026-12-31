// B2323: the waste stations: a yard one can walk and drive in, every kind to be reached, what there is to sort and what it pays.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/waste-station-rules.js'
import {caps} from '../public/earn-rules.js'

const box=q=>{const t=Math.abs(Math.sin(q.a||0))>.5;return [q.u-(t?q.d:q.w)/2,q.v-(t?q.w:q.d)/2,q.u+(t?q.d:q.w)/2,q.v+(t?q.w:q.d)/2]}
const apart=(a,b,g=0)=>a[2]+g<=b[0]||b[2]+g<=a[0]||a[3]+g<=b[1]||b[3]+g<=a[1]
test('every yard has the ten kinds, nothing stands in another thing or outside the fence',()=>{
  for(const size of Object.keys(R.sizes)){
    const P=R.plan(size);assert.deepEqual(Object.keys(P.spots).sort(),Object.keys(R.kinds).sort())
    const all=[...Object.entries(P.spots),['booth',P.booth],['trailer',{...P.trailer,a:0,w:2.7,d:1.6}],...size==='S'?[]:[['branches',{u:-P.w/2+3.2,v:P.d/2-6.6,w:4.4,d:5.9}]]].map(([k,q])=>[k,box(q)])
    for(const [k,b] of all)assert.ok(b[0]>=-P.w/2&&b[2]<=P.w/2&&b[1]>=-P.d/2&&b[3]<=P.d/2,size+' '+k+' is outside: '+b)
    for(let i=0;i<all.length;i++)for(let j=0;j<i;j++)assert.ok(apart(all[i][1],all[j][1],.15),size+': '+all[i][0]+' in '+all[j][0])
    // Where one stands is free, and so is the way in, as wide as the gate, to the middle of the yard.
    for(const [k,q] of Object.entries(P.spots))for(const [o,b] of all)assert.ok(apart([q.at.u-.4,q.at.v-.4,q.at.u+.4,q.at.v+.4],b),size+': '+o+' stands where '+k+' is thrown in')
    for(const [o,b] of all)assert.ok(apart([-1.8,P.scale.v-P.scale.d/2-1,1.8,P.d/2],b),size+': '+o+' stands in the way in')
  }
})
test('at each container one is told of that container',()=>{
  for(const size of Object.keys(R.sizes)){const s={id:'t',x:100,z:-50,a:.7,size};for(const [k,q] of Object.entries(R.plan(size).spots)){const w=R.at(s,q.at.u,q.at.v);assert.equal(R.spotAt(s,w.x,w.z),k)}}
})
test('each thing has its kind, each kind its thing, and a mix has several kinds',()=>{
  for(const t of R.things)assert.ok(R.kinds[t.k]&&t.name&&t.why&&t.kg>0,t.id)
  for(const k of Object.keys(R.kinds))assert.ok(R.things.some(t=>t.k===k),k)
  for(let n=1;n<400;n++){const l=R.mixed(n,R.trailerMany);assert.equal(l.length,8);assert.equal(new Set(l).size,8);assert.ok(new Set(l.map(i=>R.thingOf[i].k)).size>=5);assert.deepEqual(l,R.mixed(n,R.trailerMany))}
})
test('the pay: nothing for nothing, more for all right at once, never over its cap',()=>{
  assert.equal(R.payFor({}),0);assert.equal(R.payFor({own:1}),0)
  assert.ok(R.payFor({right:8})>R.payFor({right:8,wrong:1}))
  for(let r=0;r<40;r++)for(const own of [0,1])assert.ok(R.payFor({right:r,own,clean:3})<=caps.sorting.each)
})
test('the stations stand all over Estonia, none twice, the big towns among them',()=>{
  assert.ok(R.stations.length>=90,'only '+R.stations.length);assert.equal(new Set(R.stations.map(s=>s.id)).size,R.stations.length)
  for(const s of R.stations){assert.ok(R.sizes[s.size]&&s.name&&[s.x,s.z,s.a].every(Number.isFinite),s.name);for(const q of s.piles)assert.ok(Math.hypot(q.x-s.x,q.z-s.z)<1700);if(s.drive)assert.ok(Math.hypot(s.drive[0]-s.x,s.drive[1]-s.z)<80,s.name+': the drive ends '+s.drive)}
  for(const [t,x,z,most] of [['Tallinn',0,3000,6000],['Tartu',123000,117000,14000],['Pärnu',-4000,119000,14000],['Viljandi',60000,118500,14000],['Haapsalu',-62000,57000,14000]]){const s=R.nearest({x,z});assert.ok(Math.hypot(s.x-x,s.z-z)<most,t+': the nearest is '+s.name+', '+Math.round(Math.hypot(s.x-x,s.z-z))+' m')}
  for(const a of R.stations)for(const b of R.stations)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>60,a.name+' and '+b.name)
})
test('a pile is the same for all who come on the same day and another one later',()=>{
  const s=R.stations[0],seen=new Set();for(let d=0;d<40;d++){const l=R.pileOf(s,0,d);assert.deepEqual(l,R.pileOf(s,0,d));assert.ok(!l.length||l.length>=4&&l.length<=6);seen.add(l.join())}
  assert.ok(seen.size>8)
})
