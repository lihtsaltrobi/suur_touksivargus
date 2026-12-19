// B1160 (M092): doors and gates that open: the state machine, its timing, turning back mid-swing, who blocks and
// pushes, the locked rattle, the calm after a menu and the shared room state.
import test from 'node:test'
import assert from 'node:assert/strict'
import {kinds,shut,progress,phase,ease,angle,use,push,settle,inDoorway,pushing,pushes,rattle,rattleTime,calm,settled,
  budget,MOST,stale,keyOf,validDoor,entry,newer} from '../public/door-rules.js'
import {validState} from '../server/state.mjs'

test('every kind swings in about half a second and holds open a few seconds',()=>{
  for(const [k,q] of Object.entries(kinds)){
    assert.ok(q.time>=.4&&q.time<=.6,k)
    assert.ok(q.hold>=2&&q.hold<=8,k)
    assert.ok(q.swing>1&&q.swing<=Math.PI/2+1e-9,k)
  }
  assert.ok(kinds.door.name&&kinds.gate.name)
})
test('a shut door opens with E: opening, then open after its time; then E shuts it',()=>{
  let s=shut(10)
  assert.equal(phase(s,10,'door'),'closed')
  let r=use(s,10,'door');s=r.s
  assert.equal(r.did,'open')
  assert.equal(phase(s,10.2,'door'),'opening')
  assert.ok(Math.abs(progress(s,10.25,'door')-.5)<1e-9)
  assert.equal(phase(s,10.5,'door'),'open');assert.equal(progress(s,11,'door'),1)
  r=use(s,12,'door');s=r.s
  assert.equal(r.did,'close')
  assert.equal(phase(s,12.1,'door'),'closing')
  assert.equal(phase(s,12.6,'door'),'closed');assert.equal(progress(s,13,'door'),0)
})
test('E in the middle of the swing turns it back from where it is, and again',()=>{
  let s=use(shut(0),0,'door').s
  let r=use(s,.2,'door')
  assert.equal(r.did,'reverse');s=r.s
  assert.ok(Math.abs(s.f-.4)<1e-9)
  assert.equal(phase(s,.25,'door'),'closing')
  assert.ok(Math.abs(progress(s,.3,'door')-.2)<1e-9)
  assert.equal(phase(s,.4,'door'),'closed')
  // Turned back while closing: opens again from there.
  s=use(shut(0),0,'gate').s;s=use(s,1,'gate').s
  r=use(s,1.3,'gate');assert.equal(r.did,'reverse');s=r.s
  assert.equal(phase(s,1.35,'gate'),'opening')
  assert.equal(phase(s,1.3+.6,'gate'),'open')
  // Repeated: open, shut, open again, the same every time.
  s=shut(0)
  for(let i=0;i<4;i++){s=use(s,i*2,'door').s;assert.equal(phase(s,i*2+1,'door'),i%2?'closed':'open')}
})
test('the leaf eases into its stops and swings the kind\'s angle',()=>{
  assert.equal(ease(0),0);assert.equal(ease(1),1);assert.equal(ease(.5),.5)
  assert.ok(ease(.1)<.1&&ease(.9)>.9)
  assert.equal(angle(1,'door'),kinds.door.swing);assert.equal(angle(0,'gate'),0)
})
test('a locked door does not open: E and a push only rattle; one already open can still be shut',()=>{
  const s=shut(0)
  assert.equal(phase(s,1,'door',true),'locked')
  let r=use(s,1,'door',true);assert.equal(r.did,'rattle');assert.equal(r.s,s)
  r=push(s,1,'door',true);assert.equal(r.did,'rattle');assert.equal(r.s,s)
  // Open when the shop shut (somebody inside): it may still be shut and let out.
  const o=use(shut(0),0,'door').s
  r=use(o,5,'door',true);assert.equal(r.did,'close')
  assert.equal(rattle(0,0),0);assert.ok(Math.abs(rattle(0,.03))>0);assert.equal(rattle(0,rattleTime),0)
})
test('walking into a shut or closing door opens it; an open one is left alone',()=>{
  let r=push(shut(0),0,'door');assert.equal(r.did,'open')
  const o=r.s
  r=push(o,.2,'door');assert.equal(r.did,'');assert.equal(r.s,o)
  const c=use(use(shut(0),0,'door').s,2,'door').s
  r=push(c,2.2,'door');assert.equal(r.did,'reverse')
  assert.equal(phase(r.s,2.25,'door'),'opening')
})
test('it closes on its own hold seconds after it opened, but not while the doorway is taken',()=>{
  const s=use(shut(0),0,'door').s,q=kinds.door
  assert.equal(settle(s,q.time+q.hold-.1,'door'),s)
  const c=settle(s,q.time+q.hold,'door')
  assert.equal(c.o,0);assert.equal(c.f,1);assert.equal(phase(c,q.time+q.hold+.1,'door'),'closing')
  // Somebody stood in the doorway until 20: open until 20 + hold.
  assert.equal(settle(s,20+q.hold-.1,'door',20),s)
  assert.equal(settle(s,20+q.hold,'door',20).o,0)
  // Opened halfway from shut: counts from when it came fully open.
  const h={o:1,t:0,f:.5}
  assert.equal(settle(h,q.time/2+q.hold-.01,'door'),h)
  // A shut one stays shut.
  const z=shut(0);assert.equal(settle(z,100,'door'),z)
})
test('the doorway and pushing: in front of the opening, near the plane, going at it',()=>{
  assert.ok(inDoorway(0,.5,.8)&&inDoorway(.9,-.9,.8))
  assert.ok(!inDoorway(1.2,0,.8)&&!inDoorway(0,1.5,.8))
  // On foot from the street side (v>0) walking in (vv<0).
  assert.ok(pushing(0,.5,0,-1.2,.8))
  assert.ok(!pushing(0,.5,0,1.2,.8),'walking away')
  assert.ok(!pushing(0,.5,0,-.3,.8),'too slow')
  assert.ok(!pushing(1.5,.5,0,-1.2,.8),'beside the opening')
  assert.ok(!pushing(0,1.5,0,-1.2,.8),'too far for one on foot')
  // From the inside the other way.
  assert.ok(pushing(.2,-.4,0,1,.8))
  // A vehicle from further, a little faster.
  assert.ok(pushing(0,2,0,-3,2.5,false)&&!pushing(0,2,0,-.8,2.5,false))
})
test('who pushes what: one on foot anything, a light vehicle a gate or a barrier, never a house door',()=>{
  assert.ok(pushes('door')&&pushes('gate')&&pushes('garage'))
  assert.ok(!pushes('door',95)&&!pushes('door',1300))
  assert.ok(pushes('gate',95)&&pushes('gate',1300)&&!pushes('gate',8000))
  assert.ok(pushes('barrier',1300)&&!pushes('garage',1300))
})
test('after a menu closes nothing happens for a moment',()=>{
  assert.ok(!settled(10,10)&&!settled(10,10+calm-.01))
  assert.ok(settled(10,10+calm)&&settled(-Infinity,0))
  assert.ok(calm>=.2&&calm<=.6)
})
test('the live leaves are bounded to the doors within 40 m',()=>{
  assert.equal(budget.live,40);assert.ok(budget.most>0&&budget.most<=40)
})
test('the room state: a door\'s entry, its key and the check the server makes',()=>{
  const s=use(shut(0),1712.123456,'gate').s,e=entry(12.345,-7.66,'gate',s),key=keyOf(e.x,e.z)
  assert.equal(key,'door:123:-77')
  assert.ok(validDoor(key,e))
  assert.ok(!validDoor('door:1:1',e))
  assert.ok(!validDoor(key,{...e,o:2}))
  assert.ok(!validDoor(key,{...e,f:1.5}))
  assert.ok(!validDoor(key,{...e,k:'window'}))
  assert.ok(!validDoor(key,{...e,extra:1}))
  assert.ok(newer(null,e)&&!newer(e,e)&&newer(e,{...e,t:e.t+1}))
  assert.ok(MOST>=10&&MOST<=60&&stale>=30)
  assert.ok(validState('city',{[key]:e}))
  assert.ok(!validState('city',{[key]:{...e,o:3}}))
  const many={}
  for(let i=0;i<=MOST;i++){const q=entry(i*3,0,'door',s);many[keyOf(q.x,q.z)]=q}
  assert.ok(!validState('city',many),'no more than MOST doors')
})
