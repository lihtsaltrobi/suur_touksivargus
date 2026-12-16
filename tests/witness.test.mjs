import test from 'node:test'
import assert from 'node:assert/strict'
import {call,callers,advance,report} from '../public/witness.js'
import {crimes} from '../public/chase.js'
import {solid} from '../public/city.js'

const at={x:0,y:0,z:0},ids=list=>list.map(q=>q.id)
const walkers=[{id:'far',x:40,y:0,z:0},{id:'b',x:0,y:0,z:20},{id:'a',x:10,y:0,z:0},{id:'c',x:-25,y:0,z:0}]

test('the two nearest pedestrians in range who see the crime make the call',()=>{
  assert.deepEqual(ids(callers(at,walkers,[])),['a','b'])
  const wall=solid(5,0,1,6,9)
  assert.deepEqual(ids(callers(at,walkers,[wall])),['b','c'])
  assert.deepEqual(ids(callers(at,walkers,[],new Set(['a']))),['b'])
  assert.deepEqual(callers(at,walkers,[],new Set(['a','b'])),[])
  assert.deepEqual(callers(at,[walkers[0]],[]),[])
})
const run=(state,seconds)=>{
  const c={left:call.seconds[0],blind:0};let t=0,result=''
  while(!result&&t<seconds){t+=.1;result=advance(c,.1,typeof state==='function'?state(t):state)}
  return [result,Math.round(t*10)/10]
}
test('an undisturbed call reaches the police after some seconds',()=>{
  const [result,t]=run({up:true,seen:true,distance:10},20)
  assert.equal(result,'done');assert.ok(Math.abs(t-call.seconds[0])<.2,String(t))
})
test('a caller who is knocked down or loses the player does not get through',()=>{
  assert.deepEqual(run(t=>({up:t<3,seen:true,distance:10}),20),['down',3])
  assert.equal(run({up:true,seen:true,distance:call.lose+1},20)[0],'lost')
  const [result,t]=run({up:true,seen:false,distance:10},20)
  assert.equal(result,'lost');assert.ok(Math.abs(t-call.unseen)<.2,String(t))
  // Ducking behind a corner for a moment is not enough.
  assert.equal(run(t=>({up:true,seen:t<1||t>2.5,distance:10}),20)[0],'done')
})
test('the police hear of each kind of crime once',()=>{
  assert.deepEqual(report(0,'',[crimes.shooting]),{wanted:10,crime:crimes.shooting})
  assert.deepEqual(report(0,'',[crimes.shooting,crimes.theft]),{wanted:17,crime:crimes.theft})
})
