import test from 'node:test'
import assert from 'node:assert/strict'
import {demand,wanted,mostFor,graphOf,graphSteps,nearest,route,ride,routing,riding,riderOffset,track,where,lengthOf,blocked,rideable} from '../public/couriers-rules.js'
import {laneOffset,network} from '../public/traffic.js'
import {laneAt} from '../public/cycle-ways-rules.js'
import {HALF} from '../public/half-parking-rules.js'

// A block of streets: two east-west streets joined by two north-south ones, the east one one-way southwards, and a
// footway that no courier rides.
const ways=[
  {line:[[0,0],[100,0],[200,0]],width:7,name:'Põhja'},
  {line:[[100,0],[100,100]],width:7,name:'Kesk'},
  {line:[[0,100],[100,100],[200,100]],width:7,name:'Lõuna'},
  {line:[[200,0],[200,100]],width:7,oneway:true,name:'Ühe'},
  {line:[[0,0],[0,100]],width:2,name:'Rada'},
]

test('B1615: more couriers at lunch and dinner and among the eateries, none at night or without any',()=>{
  const at=h=>demand(h*60)
  assert.ok(at(12.5)===1&&at(19)===1)
  assert.ok(at(15)<at(12.5)&&at(15)>0)
  assert.equal(at(4),0)
  assert.equal(wanted(12.5*60,20,0),mostFor(0))
  assert.ok(wanted(12.5*60,2,0)<wanted(12.5*60,20,0))
  assert.equal(wanted(12.5*60,0,0),0)
  assert.equal(wanted(4*60,20,0),0)
  assert.ok(wanted(12.5*60,20,4)<wanted(12.5*60,20,0)) // a lower sharpness tier, fewer
})

test('B1615: couriers ride the streets and cycle paths, not footways, and find the nearest street',()=>{
  assert.ok(rideable({width:7})&&rideable({width:2.2,bike:[1,1]}))
  assert.ok(!rideable({width:2})&&!rideable(null))
  const g=graphOf(ways)
  assert.equal(g.edges.length,6)
  const n=nearest(g,40,6)
  assert.deepEqual([n.x,n.z,n.d],[40,0,6])
  assert.equal(nearest(g,-30,50,20),null) // only the footway is near
})

test('B1731: the network made piece by piece is the same as one of all the ways at once',()=>{
  const many=[];for(let i=0;i<30;i++)many.push({line:[[0,i*50],[70,i*50],[140,i*50]],width:6},{line:[[70,i*50],[70,i*50+50]],width:6})
  let pauses=0;for(const _ of graphSteps(many))pauses++
  const g=graphOf(many),whole=network(many)
  assert.ok(pauses>=3)
  assert.deepEqual([...g.nodes],[...whole])
  assert.equal(g.edges.length,90)
})

test('B1615: the shortest way goes round a one-way street rather than against it, and keeps right',()=>{
  const g=graphOf(ways)
  // Southwards along the one-way Ühe, with its flow.
  const down=route(g,nearest(g,190,2),nearest(g,190,98))
  assert.ok(down.some(l=>l.from[0]===200&&l.to[0]===200)&&down.every(l=>!l.against))
  // Northwards from the middle: round by Kesk (200 m) rather than 100 m against Ühe (counted 2.5 times).
  const up=route(g,nearest(g,150,98),nearest(g,150,2))
  assert.ok(up.some(l=>l.from[0]===100&&l.to[0]===100)&&up.every(l=>!l.against))
  // Right beside Ühe the detour is too long: then against it, near its kerb.
  const back=route(g,nearest(g,199,98),nearest(g,199,2))
  assert.ok(back.some(l=>l.against))
  // A courier rides on the right of its way: heading east (+x) that is +z, heading south (+z) it is -x.
  const t=ride(g,[10,2],[190,102])
  const east=t.at(40),south=t.at(150)
  assert.ok(east.z>2&&east.z<3.5,'right edge of the east-bound lane, inside the kerb')
  assert.ok(Math.abs(east.heading-Math.PI/2)<1e-6)
  assert.ok(south.x<100&&south.x>96.5)
  assert.ok(Math.abs(t.at(t.length).x-190)<1e-6)
})

test('B1615: across the street: a cycle lane, else the right of the right lane, clear of parked cars',()=>{
  const leg={from:[0,0],to:[50,0],len:50,width:9,oneway:false,lanes:0}
  // Right of the moving lane's middle but within its car's half width plus the room kept to the parked cars (B964).
  const o=riderOffset(leg),lane=laneOffset(leg,0)
  assert.ok(o>lane&&o<=lane+1.05+1e-9&&o<=leg.width/2-.6)
  // A painted cycle lane on the right: its middle.
  assert.equal(riderOffset({...leg,width:12,cycle:[2,0]}),laneAt(12,1))
  // B1618: cars half on the right pavement push the lane over, the courier with it.
  const half={...leg,width:7.5,park:[HALF.half-HALF.onto+HALF.clear,0]}
  assert.ok(riderOffset(half)<riderOffset({...leg,width:7.5}))
  assert.ok(riderOffset(half)+.3<=half.width/2-(HALF.half-HALF.onto),'the rider keeps off the parked car')
  // A cycle path: right of its middle. Against a one-way street: near its kerb.
  assert.equal(riderOffset({...leg,width:2.9}),.5)
  assert.equal(riderOffset({...leg,oneway:true,against:true}),9/2-.8)
})

test('B1615: a round by the clock: wait at the eatery, ride, wait at the door, done; cars ahead hold it',()=>{
  const t=track([[0,0],[30,0],[30,40]])
  assert.equal(t.length,70)
  const steps=[{stop:5},{ride:t,speed:5},{stop:8}]
  assert.equal(lengthOf(steps),27)
  assert.deepEqual([where(steps,2).x,where(steps,2).moving],[0,false])
  const q=where(steps,5+4)
  assert.deepEqual([q.x,q.z,q.moving],[20,0,true])
  assert.deepEqual([where(steps,20).z,where(steps,20).moving,where(steps,20).done],[40,false,false])
  assert.equal(where(steps,30).done,true)
  // A heading eased into the corner.
  assert.ok(t.at(29.5).heading<Math.PI/2&&t.at(29.5).heading>0)
  // Something within 4 m ahead and near its line stops it; one beside or behind does not.
  assert.ok(blocked(0,0,Math.PI/2,[{x:3,z:.5}]))
  assert.ok(!blocked(0,0,Math.PI/2,[{x:3,z:2}]))
  assert.ok(!blocked(0,0,Math.PI/2,[{x:-3,z:0}]))
})

test('B1982: the way searched in steps is the very same one, and no step looks at more than a few dozen corners',()=>{
  const ways=[],along=f=>Array.from({length:31},(_,k)=>f(k*30));for(let i=0;i<=30;i++)ways.push({line:along(k=>[k,i*30]),width:6,oneway:i%5===0},{line:along(k=>[i*30,k]),width:6})
  const g=graphOf(ways);let looked=0;const get=g.nodes.get.bind(g.nodes);g.nodes.get=k=>{looked++;return get(k)}
  for(const [from,to] of [[[12,3],[880,871]],[[450,455],[15,880]],[[31,2],[31.5,2]],[[10,10],[5e3,5e3]]]){
    const steps=routing(g,nearest(g,...from),nearest(g,...to),2500);let most=0,n=0,r
    do{looked=0;r=steps.next();most=Math.max(most,looked);n++}while(!r.done)
    assert.deepEqual(r.value,route(g,nearest(g,...from),nearest(g,...to),2500));assert.ok(most<=48,most+' in one step')
    if(from[0]===12)assert.ok(n>5&&r.value.length>20,n+' steps')
    const whole=ride(g,from,to,2500),j=riding(g,from,to,2500);let k;do k=j.next();while(!k.done)
    assert.deepEqual(k.value?.points,whole?.points)
  }
})
