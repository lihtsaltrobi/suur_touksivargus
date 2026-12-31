// B2112: the bin lorries of the street traffic: where they stop, what their helpers do and how many there are.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/bin-lorries-rules.js'
import {load} from '../public/trucks-rules.js'
import {LONG} from '../public/waste-bin-rules.js'

const straight={seconds:400,pace:7,at:s=>({x:0,z:s*7,heading:0})}
test('some of the traffic of a town collects the bins, none in the country',()=>{
  let n=0,c=0;for(let i=0;i<6000;i++){const id=i%50+','+(i>>5)+','+i%18;if(load(id,8,false).type==='BinLorry')n++;if(load(id,8,true).type==='BinLorry')c++;assert.notEqual(load(id,8,false,true).type,'BinLorry')}
  assert.equal(c,0);assert.ok(n>1500&&n<2300,'of 6000: '+n)
})
test('they work in the morning',()=>{assert.ok(R.works(7*60)&&R.works(14*60)&&!R.works(16*60)&&!R.works(2*60))})
test('it stops at most once a cell, in the same place for all, the bins behind it over the right-hand kerb',()=>{
  let stops=0
  for(let c=0;c<20;c++){
    const o=R.placeIn(straight,c,'5,6,2',()=>3);if(!o)continue
    stops++;assert.deepEqual(o,R.placeIn(straight,c,'5,6,2',()=>3));assert.ok(o.u>c*R.CELL&&o.u<(c+1)*R.CELL)
    // It goes to +z: its right is -x, behind it is -z; the handles look to the road.
    for(const b of o.bins){assert.ok(b.x<-3.5&&b.x>-4,'x '+b.x);assert.ok(b.z<o.z-R.TAIL-2);assert.ok(b.x-Math.sin(b.a)*LONG>b.x+.6)}
  }
  assert.ok(stops>=18);assert.equal(R.placeIn(straight,3,'5,6,2',()=>0),null)
  assert.equal(R.placeIn({seconds:400,at:s=>({x:0,z:0,heading:s*.1})},3,'5,6,2',()=>3),null,'not in a bend')
})
test('the helpers go without a leap, each empties a bin, one at a time, and all is as before at the end',()=>{
  for(let c=0;c<20;c++){
    const o=R.placeIn(straight,c,'5,6,2',()=>3),v={x:o.x,z:o.z,a:o.a},plan=R.planOf(v,o.bins),s=[{},{}],was=[null,null]
    assert.ok(plan.end>12&&plan.end<42,'takes '+plan.end)
    for(let t=0;t<plan.end;t+=.05){
      let lifting=0
      for(const k of [0,1]){
        const l={y:0,fell:-1};R.helper(plan,k,t,s[k],l);if(l.y>0)lifting++
        const q=s[k];if(was[k])assert.ok(Math.hypot(q.x-was[k].x,q.z-was[k].z)<.42,'helper '+k+' at '+t.toFixed(2));was[k]={x:q.x,z:q.z}
        if(q.bin&&plan.jobs[k]){const b=q.bin,w=was['b'+k];if(w)assert.ok(Math.hypot(b.x-w.x,b.z-w.z,b.y-w.y)<.3,'bin '+k+' at '+t.toFixed(2));was['b'+k]={x:b.x,z:b.z,y:b.y}}
      }
      assert.ok(lifting<=1,'two bins on the lift at '+t.toFixed(2))
    }
    plan.jobs.forEach((j,k)=>{assert.ok(s[k].bin.out);assert.ok(Math.hypot(s[k].bin.x-j.b.x,s[k].bin.z-j.b.z)<.01);assert.equal(s[k].up,1)})
  }
})
test('it brakes gently to a stand',()=>{
  let v=7,d=14,t=0;while(d>.12&&t<20){v=Math.min(v,R.pace(d));d-=v*.02;t+=.02;assert.ok(v>=0)}
  assert.ok(t<8);assert.equal(R.pace(.1),0)
})
