// B1666: the arrest as a struggle (public/cuffs-rules.js, public/cuffs.js cuffPose).
import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,pinTime,cuffTime,tiedTime,pinnedMost,push,decay,kinds,figures} from '../public/cuffs-rules.js'
import {cuffPose} from '../public/cuffs-pose.js'
import {person} from '../public/art.js'

const dt=1/60
// Runs the struggle: officers holding, presses a second, up to seconds. Stops when the state changes kind, or
// the player is freed or done. Returns the state then and the time it took.
function run(s,officers,perSecond,seconds){
  const from=s.k
  let t=0,acc=0
  while(t<seconds){
    acc+=perSecond*dt;const n=Math.floor(acc);acc-=n
    s=advance(s,dt,officers,n);t+=dt
    if(s.freed||s.done||s.k!==from)break
  }
  return {s,t}
}

test('B1666: an officer in reach for the pin time pulls the player down, and out of reach the grab resets',()=>{
  let s=fresh()
  for(let t=0;t<pinTime-.1;t+=dt)s=advance(s,dt,1)
  assert.equal(s.k,'free')
  s=advance(s,dt,0);assert.equal(s.grab,0)
  for(let t=0;t<pinTime+.05;t+=dt)s=advance(s,dt,1)
  assert.equal(s.k,'pinned')
})

test('B1666: without a struggle one officer closes the cuffs in the cuff time, then the hogtie leads to the arrest',()=>{
  const pinned=run(fresh(),1,0,pinTime+.1).s
  assert.equal(pinned.k,'pinned')
  const {s:tied,t}=run(pinned,1,0,cuffTime+.2)
  assert.equal(tied.k,'tied')
  assert.ok(Math.abs(t-cuffTime)<.05,'tied after '+t)
  const {s:done,t:t2}=run(tied,1,0,tiedTime+.2)
  assert.ok(done.done&&done.k==='free'&&Math.abs(t2-tiedTime)<.05)
})

test('B1666: mashing Space against one officer throws him off, and a lone struggle never beats three',()=>{
  const pinned={...fresh(),k:'pinned'}
  const one=run(pinned,1,6,cuffTime)
  assert.ok(one.s.freed&&one.t<2.5,'freed after '+one.t)
  const three=run(pinned,3,6,cuffTime)
  assert.ok(!three.s.freed&&three.s.k==='tied'&&three.t<cuffTime,'three officers: '+three.s.k+' after '+three.t)
  // The pushes share out among the officers holding, and the resistance sinks on its own.
  const a=advance(pinned,dt,1,1),b=advance(pinned,dt,2,1)
  assert.ok(Math.abs(a.resist-(push-decay*dt))<1e-9&&Math.abs(b.resist-(push/2-decay*dt))<1e-9)
})

test('B1666: when nobody holds the pinned player for a second, they get up; a pin never outlasts its limit',()=>{
  const pinned={...fresh(),k:'pinned',progress:.5}
  const loose=run(pinned,0,0,1.5)
  assert.ok(loose.s.k==='free'&&!loose.s.freed&&loose.t>1&&loose.t<1.1)
  let s={...fresh(),k:'pinned'}
  for(let t=0;t<pinnedMost+.1;t+=dt){s=advance(s,dt,1,0);if(s.k!=='pinned')break}
  assert.equal(s.k,'tied')
})

test('B1666: the pinned and tied figures lie face down near the ground with every joint turned',()=>{
  const g={add(){},remove(){}},model=person(g,0)
  for(const k of kinds){
    assert.ok(cuffPose(model,k))
    const {body,legs,shins,arms}=model.userData.joints
    assert.ok(body.position.y<.5,k+': the hip is down at '+body.position.y)
    // The torso lies along the ground: its up axis has little height left.
    const q=body.quaternion,t=Math.abs(2*(q.w*q.w+q.y*q.y)-1)
    assert.ok(t<.45,k+': the torso still stands ('+t.toFixed(2)+')')
    for(const o of [...legs,...shins,...arms])assert.ok(Number.isFinite(o.quaternion.w))
    assert.ok(figures[k].head[2]<0&&figures[k].foot[2]>0,'face down, feet behind')
  }
  assert.equal(cuffPose(model,'punch'),false)
})
