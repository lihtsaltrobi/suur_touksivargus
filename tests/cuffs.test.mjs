// B1666: the arrest as a struggle (public/cuffs-rules.js, public/cuffs.js cuffPose).
import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,pinTime,cuffTime,tiedTime,pinnedMost,push,decay,kinds,figures,grace,chase,runPace} from '../public/cuffs-rules.js'
import {response,maxWanted} from '../public/chase.js'
import {SPRINT} from '../public/boost.js'
import {raise,cool,none} from '../public/wanted-rules.js'
import {drain} from '../public/police-sight-rules.js'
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

// B1689: after struggling free the player can get away, is pinned again once the officers are back, and the
// wanted seconds run down.
test('B1689: freed and done are set on their frame only, so the shove and resisting arrest happen once',()=>{
  let s=run({...fresh(),k:'pinned'},1,8,cuffTime).s
  assert.ok(s.freed)
  let freedFrames=1,raised={...none(),lv:30,crime:'Car theft'}
  raised=raise(raised,'resist','seen')
  for(let t=0;t<10;t+=dt){s=advance(s,dt,0);if(s.freed){freedFrames++;raised=raise(raised,'resist','seen')}}
  assert.equal(freedFrames,1);assert.equal(raised.lv,37,"resisting arrest counted once")
  let done={...fresh(),k:'tied'}
  for(let t=0;t<tiedTime+.1&&!done.done;t+=dt)done=advance(done,dt,1)
  assert.ok(done.done)
  assert.ok(!advance(done,dt,1).done,'done is gone the next frame')
  // B1195: out of the ring the level then runs down 2.5 a second (README drain lost).
  const lv=raised.lv,after=cool(raised,10,'lost')
  assert.ok(Math.abs(lv-after.lv-10*drain.lost)<1e-9,lv+' -> '+after.lv)
})

test('B1689: after the grace an officer in reach pins the player again',()=>{
  const freed=run({...fresh(),k:'pinned'},1,8,cuffTime).s
  assert.ok(freed.freed&&freed.calm===grace)
  let s=freed,t=0
  while(s.k==='free'&&t<10){s=advance(s,dt,1);t+=dt}
  assert.equal(s.k,'pinned')
  assert.ok(Math.abs(t-(grace+pinTime))<.05,'pinned again after '+t.toFixed(2)+' s')
  // Out of reach the grace still runs down, so an officer who arrives later needs only the pin time.
  s=freed
  for(let t=0;t<grace+1;t+=dt)s=advance(s,dt,0)
  t=0
  while(s.k==='free'&&t<10){s=advance(s,dt,1);t+=dt}
  assert.ok(Math.abs(t-pinTime)<.05,'late officer pins after '+t.toFixed(2))
})

test('B1689: after a struggle every unit runs slower than a sprint, so the sprinting player gains; later the old speeds',()=>{
  for(let lv=1;lv<=maxWanted;lv++){
    const {speed}=response(lv),full=speed+lv*.05 // police-play.js: an officer's run
    for(const since of [0,1.6,5,chase-.01])assert.ok(runPace(full,since)<SPRINT,lv+' at '+since)
    assert.equal(runPace(full,chase),full);assert.equal(runPace(full),full)
    assert.ok(runPace(full,0)<=full)
  }
  // Five stars: the fastest officers. Shoved 2.4 m and down 1.6 s, then the run; the player sprints all along.
  const v=runPace(response(maxWanted).speed+maxWanted*.05,0)
  let gap=2.4,t=0
  for(;t<10;t+=dt)gap+=SPRINT*dt-(t<1.6?0:v*dt)
  assert.ok(gap>2.4+15,'gap after 10 s of sprinting: '+gap.toFixed(1))
  // The ordinary chase is untouched: a patrol officer at one star is well under a sprint already.
  assert.equal(runPace(response(10).speed+.5),4.5)
})
