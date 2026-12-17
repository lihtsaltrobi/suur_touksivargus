import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,finish,gates,live,target} from '../public/plugins/diamond/rules.js'
import {world,leaveDiamond} from '../server/msg/world.mjs'

const player=(id,q)=>({id,room:'diamond',...q})
const join=(g,i,now=100)=>advance(g,player(1+i,gates[i]),'join'+i,now)

test('B1435 only two distinct players at their own stations can alternate',()=>{
  const solo=join({},0)
  assert.equal(advance(solo,player(1,gates[1]),'join1',200),null)
  assert.equal(advance(solo,player(3,gates[0]),'join0',200),null)
  assert.equal(advance(solo,player(1,target(0)),'pad0',200),null)
  const g=join(solo,1)
  assert.equal(advance(g,player(2,target(0)),'pad0',200),null)
  assert.equal(advance(g,player(1,gates[0]),'pad0',200),null)
  assert.equal(advance(g,player(1,target(0)),'pad2',200),null)
  assert.equal(advance(g,player(1,target(0)),'pad0',g.until),null)
  assert.deepEqual(live(g,g.until),{})
  assert.deepEqual(join(g,1,g.until).crew,[0,2])
})

test('B1435 the server checks the other exit and pays both once, even with simultaneous requests',()=>{
  const a=player(1,gates[0]),b=player(2,gates[1]),audience=player(3,gates[0])
  const state={rev:0,values:{}},paid=[]
  const w={room:()=>state,inRoom:()=>{},peers:new Map([[1,a],[2,b],[3,audience]]),
    send:(id,m)=>{if(m.diamondWin)paid.push(id)}}
  const move=(p,action,rev=state.rev)=>world.change({change:{action,won:true,crew:[3,3]},seq:7,rev},
    {s:p.id,id:p.id,p,c:{credits:50},w,now:300})
  move(a,'join0');move(b,'join1',0)
  assert.equal(state.rev,1)
  assert.deepEqual(state.values.crew,[1,0])
  move(b,'join1');leaveDiamond(w,audience)
  for(let i=0;i<finish;i++){
    move(Object.assign(i%2?b:a,target(i)),'pad'+i)
    assert.equal(state.values.step,i+1)
  }
  Object.assign(a,gates[0]);move(a,'exit')
  assert.deepEqual(paid,[])
  Object.assign(b,gates[1]);move(audience,'exit')
  assert.deepEqual(paid,[])
  const rev=state.rev
  move(a,'exit');move(b,'exit',rev);move(a,'exit')
  assert.deepEqual(paid,[1,2])
  assert.equal(state.values.won,true)
  assert.equal(state.rev,rev+1)
})

test('B1435 leaving or disconnecting resets a live run exactly once and allows a new team',()=>{
  const state={rev:5,values:join(join({},1),0)},updates=[]
  const w={room:()=>state,inRoom:(k,m)=>updates.push(m.key)}
  for(const id of [1,2])leaveDiamond(w,player(id,gates[0]))
  assert.deepEqual(updates,['diamond'])
  assert.deepEqual(state,{rev:6,values:{}})
  assert.deepEqual(join(state.values,0).crew,[1,0])
})
