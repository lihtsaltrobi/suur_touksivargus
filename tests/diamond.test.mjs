import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,finish,gates,live,target,stoneAt,deal,botAt,BOT,wait,pace,fine,prize,botPrize,runTime,stones} from '../public/plugins/diamond/rules.js'
import {world,leaveDiamond} from '../server/msg/world.mjs'

const player=(id,q)=>({id,room:'diamond',...q})
const join=(g,i,now=100)=>advance(g,player(1+i,gates[i]),'join'+i,now)

test('B1435 only two distinct players at their own stations can alternate',()=>{
  const solo=join({},0)
  assert.equal(advance(solo,player(1,gates[1]),'join1',200),null)
  assert.equal(advance(solo,player(3,gates[0]),'join0',200),null)
  assert.equal(advance(solo,player(1,target(0)),'stone0',200),null)
  const g=join(solo,1)
  assert.equal(advance(g,player(2,target(0,g.order)),'stone'+stoneAt(g,0),200),null)
  assert.equal(advance(g,player(1,gates[0]),'stone'+stoneAt(g,0),200),null)
  assert.equal(advance(g,player(1,target(0,g.order)),'stone'+stoneAt(g,2),200),null)
  assert.equal(advance(g,player(1,target(0,g.order)),'stone'+stoneAt(g,0),g.until),null)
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
    move(Object.assign(i%2?b:a,target(i,state.values.order)),'stone'+stoneAt(state.values))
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
test('B968: the order of the stones is dealt by the server, and a wrong stone costs time',()=>{
  const orders=new Set(Array.from({length:200},()=>deal().join()));assert.equal(orders.size,6)
  const g=join(join({},0),1),right=stoneAt(g),wrong=(right+1)%3
  assert.equal(g.until,100+runTime)
  const h=advance(g,player(1,{x:gates[0].x,z:stones[wrong].z}),'stone'+wrong,200)
  assert.deepEqual([h.step,h.until,h.wrong],[0,g.until-fine,1])
  assert.equal(advance(g,player(1,{x:gates[0].x,z:stones[wrong].z}),'stone'+right,200),null) // not standing there
  assert.equal(advance(g,player(1,target(0,g.order)),'stone'+right,200).step,1)
})
test('B968: after ten seconds alone the computer joins, takes its time, pays less and gives its place to a player',()=>{
  const a=player(1,gates[0]),state={rev:0,values:{}},paid=[],peers=new Map([[1,a]])
  const w={room:()=>state,inRoom:()=>{},peers,send:(id,m)=>{if(m.diamondWin)paid.push([id,m.diamondWin])}}
  const move=(p,action,now)=>world.change({change:{action},seq:1,rev:state.rev},{s:p.id,id:p.id,p,c:{credits:50},w,now})
  move(a,'join0',1000);move(a,'bot',1000+wait-1);assert.deepEqual(state.values.crew,[1,0])
  const b=player(2,gates[1]);peers.set(2,b);move(a,'bot',1000+wait);assert.deepEqual(state.values.crew,[1,0],'not while a player is in the room')
  peers.delete(2);let t=1000+wait;move(a,'bot',t);assert.deepEqual(state.values.crew,[1,BOT])
  const play=(until)=>{
    while(state.values.step<until){
      const {step,order}=state.values
      if(step%2){move(a,'bot',t+pace-1);assert.equal(state.values.step,step,'too early');t+=pace;move(a,'bot',t)}
      else{t+=500;move(Object.assign(a,target(step,order)),'stone'+stoneAt(state.values),t);if(step<until)move(a,'bot',t+1)}
      assert.equal(state.values.step,step+1)
      const q=botAt(state.values,t+pace);assert.ok(Number.isFinite(q.x+q.z))
    }
  }
  play(finish);Object.assign(a,gates[0]);move(a,'exit',t+1);assert.equal(state.values.won,undefined);move(a,'exit',t+pace)
  assert.deepEqual(paid,[[1,botPrize]]);assert.ok(botPrize<prize)
  // Again, and now a player comes in the middle and takes over the computer's half.
  t+=20000;state.values={};move(Object.assign(a,gates[0]),'join0',t);t+=wait;move(a,'bot',t);play(2)
  peers.set(2,b);move(b,'join1',t+10);assert.deepEqual([state.values.crew,state.values.step],[[1,2],2])
  move(a,'bot',t+9000);assert.equal(state.values.step,2)
})
