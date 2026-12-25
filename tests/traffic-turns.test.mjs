import test from 'node:test'
import assert from 'node:assert/strict'
import {turns,onMap,RESTS} from '../public/traffic-turns.js'
import {trafficObstacles} from '../public/spacing.js'

const tile=n=>{const asked=Array(n).fill(0),out=Array(n).fill(true);return {asked,out,traffic:asked.map((_,i)=>()=>{asked[i]++;return out[i]?undefined:true})}}
test('B1674: who is off the map is asked every few frames, who is on it in every frame',()=>{
  const t=tile(20),run=turns(assert.fail)
  for(let i=0;i<20;i+=2)t.out[i]=false
  for(let f=0;f<RESTS*10;f++){run.next();run.run(t)}
  for(let i=0;i<20;i++)if(i%2)assert.equal(t.asked[i],RESTS*10);else assert.ok(t.asked[i]>=10&&t.asked[i]<=11,i+': '+t.asked[i])
  // Sent out: on the road again within RESTS frames, then in every one.
  t.out.fill(true);const was=[...t.asked]
  for(let f=0;f<RESTS*2;f++){run.next();run.run(t)}
  for(let i=0;i<20;i++)assert.ok(t.asked[i]-was[i]>=RESTS+1,i+': '+(t.asked[i]-was[i]))
})
test('B1674: when somebody joins or leaves a tile everybody is asked, and a step that throws is told of once',()=>{
  const told=[],t=tile(6),run=turns((_,e)=>told.push(e.message))
  t.out.fill(false);run.next();run.run(t)
  t.traffic.splice(0,1);run.next();run.run(t)
  assert.deepEqual(t.asked,[1,2,2,2,2,2])
  let calls=0;t.traffic.push(()=>{calls++;throw Error('katki')})
  for(let f=0;f<9;f++){run.next();run.run(t)}
  assert.equal(calls,1);assert.deepEqual(told,['katki'])
})
const man=(x,y)=>({actor:{position:{x,y,z:0}}}),car=(x,y,o)=>({actor:{position:{x,y,z:0},rotation:{y:0}},...o})
test('B1674: the list of the map and the obstacles leave out who waits far away below the ground, in the same order',()=>{
  const a=man(1,0),b=man(5e5,-60),c=car(3,0),d=car(5e5,-60,{off:true}),e=car(4,-2),tiles=[{walkers:[a,b],cars:[c,d]},{walkers:[man(2,1)],cars:[e]}]
  const list=onMap(tiles,{walkers:[],cars:[]})
  assert.deepEqual(list.walkers,[a,tiles[1].walkers[0]]);assert.deepEqual(list.cars,[c,e])
  const out=[];trafficObstacles(out,[],[],tiles)
  assert.deepEqual(out.map(q=>q.x),[1,3,2,4])
})
