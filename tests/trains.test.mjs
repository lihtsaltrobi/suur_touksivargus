// B1391: the trains at Balti jaam.
import test from 'node:test'
import assert from 'node:assert/strict'
import {trains,cars,closed,crossings,cycle,dwell,order,ownTrack,kinds,kindAt,out,running,halt,reach,away} from '../public/trains-rules.js'
import {between,frames,local} from '../public/balta.js'

const t0=1e6*cycle
test('several trains stand at the platforms at any time and every second one is a Škoda',()=>{
  let standing=0,skoda=0,all=0,alike=0
  assert.ok(3600%cycle===0&&!order.includes(ownTrack)) // B1875: comes round every hour, clear of the Vikerrong track
  for(let t=0;t<7200;t+=5){
    const list=trains(t0+t),here=list.filter(q=>q.standing);standing+=here.length
    assert.ok(here.length>=3&&here.length<=5,here.length+' at '+t);assert.equal(new Set(list.map(q=>q.id)).size,list.length)
    if(!here.some(q=>q.kind==='skoda')||!here.some(q=>q.kind!=='skoda'))alike++
    skoda+=here.filter(q=>q.kind==='skoda').length;all+=here.length
  }
  assert.ok(Math.abs(skoda/all-.5)<.1)
  assert.ok(alike<30,'one kind only in the station '+alike*5+' s of two hours')
  for(const track of order)assert.notEqual(kindAt(track,7)==='skoda',kindAt(track,8)==='skoda')
})
test('no two trains touch, on the points or on the open line',()=>{
  for(let t=0;t<3600;t+=3){
    const spines=trains(t0+t).map(q=>cars(q).flatMap(c=>[-.5,-.25,0,.25,.5].map(k=>[c.x+Math.cos(c.a)*k*c.length,c.z-Math.sin(c.a)*k*c.length])))
    for(let i=0;i<spines.length;i++)for(let j=0;j<i;j++)for(const [x,z] of spines[i])for(const [u,v] of spines[j])
      if(Math.hypot(x-u,z-v)<3.1)assert.fail('trains '+i+' and '+j+' meet at '+t)
  }
})
test('a train runs in, stands and runs out without a jump',()=>{
  // One that waits for a Vikerrong to pass stands for whole cycles more (B1875).
  const {id,since,leaves}=trains(t0).find(q=>q.standing),stay=since+leaves,find=t=>trains(t).find(q=>q.id===id);let last,seen=0,stood=0
  assert.ok(Math.abs((stay-dwell)%cycle)<1e-6)
  for(let t=t0-since-cycle;t<t0+leaves+cycle;t+=.5){
    const q=find(t);if(!q){last=null;continue}
    const [c]=cars(q);seen++;if(q.standing)stood+=.5
    assert.ok(q.d>=halt-1e-9&&q.d+q.length<=reach&&Number.isFinite(c.x+c.z+c.a))
    if(last)assert.ok(Math.hypot(c.x-last.x,c.z-last.z)<11.5)
    last=c
  }
  assert.ok(seen>600&&Math.abs(stood-stay)<=1);assert.ok(out(0)===halt&&out(running)>reach)
})
test('a standing train fits along its platform with room on both sides',()=>{
  for(const q of trains(t0).filter(q=>q.standing))for(const c of cars(q)){
    const [u,v]=local(frames.jaam,c.x,c.z);assert.ok(u<47&&u>-110)
    for(const [a,b,v0,v1] of [[-110,40,-27.5,-21.1],[-110,40,-37.6,-31],[-110,40,-47.1,-40.4],[-110,40,-57,-48.6],[-110,46,-66.2,-58.2]]){
      const edges=u>a+7&&u<b-7&&between(u-6,u+6,v0,v1);if(edges)assert.ok(v<=edges[0]-1.5||v>=edges[1]+1.5,[q.track,u,v,edges].join())
    }
  }
  assert.ok(between(0,12,-57,-48.6)&&between(0,12,-37.6,-31))
})
test('a level crossing closes before the train is there and opens behind it',()=>{
  const times=crossings.map(()=>0)
  for(let t=0;t<cycle;t++)for(const c of closed(trains(t0+t)))times[crossings.indexOf(c)]++
  for(const n of times)assert.ok(n>30&&n<cycle*.6,'closed for '+n+' s')
  for(const k of Object.values(kinds))assert.ok(k.length>50&&k.length<85)
})

test('B1982: a train is only left out when every car of it is out of reach',()=>{
  let out=0,near=0
  for(let t=0;t<cycle*2;t+=7)for(const train of trains(t))for(const [x,z] of [[frames.jaam.x,frames.jaam.z],[frames.jaam.x+500,frames.jaam.z],[frames.jaam.x-900,frames.jaam.z+300]]){
    const least=Math.min(...cars(train).map(c=>Math.hypot(c.x-x,c.z-z)))
    if(away(train,x,z,360)){out++;assert.ok(least>360,train.id+' '+least)}else near++
  }
  assert.ok(out>50&&near>50,out+' '+near)
})
