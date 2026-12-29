// B2141: what the controller's motors do.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lasting,shots,bang,left,beats,blow,NONE} from '../public/rumble-rules.js'
import {pad,pulse,feel,mix,setPower,rumble} from '../public/rumble.js'

const over=(o,n=200)=>{let sum=0;for(let i=0;i<n;i++)sum+=lasting({...o,d:i*.7,t:i/60})[0];return sum/n}
test('one feels cobbles, hardly asphalt, and nothing standing still',()=>{
  assert.ok(over({rough:.034,speed:14})>.15);assert.ok(over({rough:.003,speed:14})===0)
  assert.deepEqual(lasting({rough:0,speed:0,revs:.2}),NONE)
  const a=new Set();for(let i=0;i<30;i++)a.add(lasting({rough:.034,speed:14,d:i*1.1+.5})[0].toFixed(2));assert.ok(a.size>12,'uneven, stone by stone')
})
test('the engine hums only when it pulls, an electric one never',()=>{
  assert.equal(lasting({speed:20,revs:.9,gas:0})[1],0);assert.ok(lasting({speed:20,revs:.9,gas:1})[1]>.1)
  assert.equal(lasting({speed:20,revs:.9,gas:1,electric:true})[1],0)
})
test('a skid is in the trigger that causes it; hard braking beats in the brake',()=>{
  const spin=lasting({speed:9,skid:.8,gas:1}),lock=lasting({speed:9,skid:.8,brake:.5})
  assert.ok(spin[3]>.4&&!spin[2]);assert.ok(lock[2]>.4&&!lock[3])
  const v=new Set();for(let i=0;i<40;i++)v.add(lasting({speed:20,brake:1,stop:9,t:i/60})[2]);assert.deepEqual([...v].sort(),[.08,.5])
  assert.equal(lasting({speed:2,brake:1,stop:9})[2],0)
})
test('each gun feels its own; a bang is weaker farther off and none beyond 120 m',()=>{
  assert.equal(new Set(shots.map(String)).size,4);assert.ok(shots[2][0]>shots[0][0]&&shots[1][0]<shots[0][0])
  assert.ok(bang(5)[0]>bang(60)[0]&&bang(60)[0]>0);assert.equal(bang(130)[0],0)
  assert.equal(left([1,1,0,0,100],20),1);assert.ok(left([1,1,0,0,100],80)<.5);assert.equal(left([1,1,0,0,100],100),0)
})
test('the heart: two beats, only with little health, sooner the less there is',()=>{
  const n=h=>{let k=0;for(let i=1;i<=600;i++)if(beats(h,(i-1)/60,i/60))k++;return k}
  assert.equal(n(100),0);assert.equal(n(0),0);assert.equal(n(undefined),0);assert.ok(n(30)>=14&&n(30)<=18,String(n(30)));assert.ok(n(5)>n(30))
})
test('the mixer: the strongest is felt; one order in 45 ms at most; it stops; no controller, no orders',async()=>{
  const said=[],motor={effects:['dual-rumble','trigger-rumble'],playEffect:async(k,o)=>said.push([k,o]),reset:()=>said.push(['reset'])}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[{connected:true,mapping:'standard',vibrationActuator:motor}]}})
  let t=performance.now()+1e4
  pulse(blow(1,100));feel(NONE,t);assert.equal(said.length,0,'no controller in use')
  pad.on=true
  feel([.2,.1,0,.3],t);assert.equal(said.length,1);assert.equal(said[0][0],'trigger-rumble');assert.equal(said[0][1].rightTrigger,.3);assert.equal(said[0][1].strongMagnitude,.2)
  feel([.9,.1,0,0],t+20);assert.equal(said.length,1)
  feel([.21,.1,0,.3],t+50);assert.equal(said.length,1,'nearly the same is not said again')
  feel([.21,.1,0,.3],t+90);assert.equal(said.length,2,'but in time before the last one ends')
  feel(NONE,t+200);assert.deepEqual(said.at(-1),['reset']);feel(NONE,t+300);assert.equal(said.length,3)
  rumble(.8,200);const v=mix([.5,.6,0,0],performance.now());assert.ok(v[0]>.75&&v[1]===.6)
  setPower(0);const n=said.length;pulse(blow(1,100));assert.deepEqual(mix([.5,.5,0,0],performance.now()),[0,0,0,0]);assert.equal(said.length,n);setPower(1);pad.on=false
})

test('B2141: a tram going by is felt near it, a car is not; a kerb jolts and a slope does not',async()=>{
  const {shake,jolt}=await import('../public/rumble-rules.js')
  assert.ok(shake('Tram','tram',10,3)>shake('Tram','tram',10,10));assert.ok(shake('Train','train',10,3)>shake('Tram','tram',10,3))
  assert.equal(shake('Car','car',14,3),0);assert.equal(shake('Tram','tram',0,3),0);assert.equal(shake('Tram','tram',10,14),0);assert.equal(shake(undefined,undefined,10,3),0)
  assert.ok(shake('Train','train',99,0)<=.5)
  assert.equal(jolt(.02,.02,10),0);assert.equal(jolt(.05,.04,10),0);assert.ok(jolt(.12,0,8)>0);assert.equal(jolt(.12,0,0),0);assert.equal(jolt(5,0,10),0,'a jump to another place is no kerb')
})
