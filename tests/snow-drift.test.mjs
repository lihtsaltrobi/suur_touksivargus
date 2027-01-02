// B2432: the snow drifting low over open roads, the whirl behind a car.
import test from 'node:test'
import assert from 'node:assert/strict'
import {CELL,SIDE,LASTS,cellOf,turnOf,wisp,drifts,pace,band} from '../public/snow-drift-rules.js'
import {strength} from '../public/wind-rules.js'
import {wheels,kinds,step} from '../public/puffs-rules.js'

test('each slot holds the cell nearest to the eye, and two who stand apart see the same wisps',()=>{
  for(const at of [-913.4,-3,0,7.9,64000.2])for(let k=0;k<SIDE;k++){
    const i=cellOf(k,at);assert.equal(((i%SIDE)+SIDE)%SIDE,k);assert.ok(Math.abs((i+.5)*CELL-at)<=SIDE*CELL/2+1e-6)
  }
  const seen=x=>new Set(Array.from({length:SIDE},(_,k)=>cellOf(k,x))),a=seen(100),b=seen(116)
  assert.equal([...a].filter(i=>b.has(i)).length,SIDE-2)
  for(const s of [0,12.3,7777.7]){const t=turnOf(12,-5,s);assert.ok(t.from<=s&&s<t.from+LASTS);const q=wisp(12,-5,t.n);assert.deepEqual(q,wisp(12,-5,turnOf(12,-5,t.from+.01).n));assert.ok(Math.floor(q.x/CELL)===12&&Math.floor(q.z/CELL)===-5)}
})
test('it drifts in a storm, a little in a plain snowfall, never in summer or still air',()=>{
  const storm=drifts(strength({cloud:1,rain:1,name:'Tuisk'},720),1),fall=drifts(strength({cloud:.88,rain:.57,name:'Lumesadu'},720),.57),still=drifts(strength({},0),0)
  assert.ok(storm>.9&&fall<storm*.8&&fall>.1,storm+' '+fall);assert.ok(still<.05,still);assert.equal(drifts(2,1,false),0);assert.ok(pace(1.5)>pace(.5))
})
test('the snow runs from one end of the strip to the other and is gone at both ends of its time',()=>{
  const middle=t=>{let m=0,at=0;for(let a=0;a<=1;a+=.02){const v=band(a,t);if(v>m){m=v;at=a}}return [m,at]}
  assert.ok(middle(0)[0]<.02&&middle(1)[0]<.35);assert.ok(middle(.3)[1]<middle(.5)[1]&&middle(.5)[1]<middle(.7)[1]);assert.ok(middle(.5)[0]>.9)
})
test('a fast car whirls up fine snow, a slow one does not',()=>{
  const of=speed=>wheels({speed,road:true,snow:true}).find(q=>q[0]==='powder')?.[1]??0
  assert.equal(of(5),0);assert.ok(of(20)>of(10)&&of(10)>.5);assert.ok(!wheels({speed:20,road:true}).some(q=>q[0]==='powder'))
  const q={kind:'powder',x:0,y:1,z:0,vx:2,vy:0,vz:0,wx:0,wz:0,turn:1,age:0,life:kinds.powder.life,floor:0};step(q,.1);step(q,.1)
  assert.ok(Math.abs(q.vz)>.2,'its way turns')
})
