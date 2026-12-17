import test from 'node:test'
import assert from 'node:assert/strict'
import {midi,score,tune,due,waltz,dance} from '../public/tunes.js'
import {arms,along,walls,half,leaving,stairs,stepHeight,heading,outside,nearestArm,onStage,turn,playing,players,collected,loudness,crowd,run,course,onCourse,progress,judge,prize,park,jaam} from '../public/plugins/tunnel/rules.js'

test('scores turn into notes with pitch, start and length',()=>{
  assert.equal(midi('a4'),69);assert.equal(midi('c4'),60);assert.equal(midi('g#4'),68)
  assert.deepEqual(score('a4:2 -:1 | c4+e4:.5'),{notes:[{at:0,len:2,n:69},{at:3,len:.5,n:60},{at:3,len:.5,n:64}],beats:3.5})
  assert.equal(waltz.beats,48);assert.equal(dance.beats,32)
})
test('a looping tune gives every note once, however the time is cut up',()=>{
  const t=tune(120,[['keys',1,'c4:1 d4:1 e4:2']]),all=due(t,0,8),parts=[]
  for(let i=0;i<80;i++)parts.push(...due(t,i/10,(i+1)/10))
  assert.equal(all.length,12);assert.deepEqual(parts.map(n=>+n.when.toFixed(6)),all.map(n=>+n.when.toFixed(6)));assert.equal(all[3].when,2)
})
test('the arms have their real lengths and lead to three different ends',()=>{
  assert.deepEqual(arms.map(a=>Math.round(a.length)),[36,38,33])
  for(const a of arms){
    assert.equal(leaving(along(a,a.length-1)),a);assert.equal(leaving(along(a,a.length-5)),undefined)
    assert.equal(nearestArm(outside(a)),a)
    // Forward is (-sin a, -cos a).
    const h=heading(a);assert.ok(Math.abs(-Math.sin(h)-a.u)<1e-9&&Math.abs(-Math.cos(h)-a.v)<1e-9)
  }
  assert.equal(leaving({x:0,z:0}),undefined)
})
test('all tunnel exits climb every tread and only leave on the landing',()=>{
  const {count,rise,depth,start,exit}=stairs
  assert.ok(start-count*depth>exit)
  for(const a of arms)for(const off of [-2,0,2]){
    const bottom=a.length-start
    const height=d=>{const p=along(a,d,off);return stepHeight(a,p.x,p.z)}
    assert.equal(height(bottom-.01),0)
    for(let k=0;k<count;k++){
      const d=bottom+(k+.5)*depth
      assert.equal(height(d),(k+1)*rise)
      assert.equal(leaving(along(a,d,off)),undefined)
    }
    assert.equal(height(a.length-exit),count*rise)
    assert.equal(leaving(along(a,a.length-exit+.01,off)),a)
    assert.equal(leaving(along(a,a.length-exit+.01,half+.1)),undefined)
  }
})
test('the walls leave every arm open along its whole length',()=>{
  const runs=walls();assert.equal(runs.length,6)
  const clear=q=>Math.min(...runs.map(([p,r])=>{const dx=r.x-p.x,dz=r.z-p.z,f=Math.max(0,Math.min(1,((q.x-p.x)*dx+(q.z-p.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(q.x-p.x-f*dx,q.z-p.z-f*dz)}))
  for(const a of arms)for(let d=0;d<a.length;d+=.5)assert.ok(clear(along(a,d))>=half-.01,a.id+' '+d)
})
test('musicians take turns and a collection starts again when its goal is reached',()=>{
  assert.equal(onStage(1).i,0);assert.equal(onStage(playing+1).i,-1);assert.equal(onStage(turn+1).i,1);assert.equal(onStage(turn*players.length+1).i,0)
  assert.deepEqual(collected(106,100),{now:6,times:1});assert.deepEqual(collected(undefined,40),{now:0,times:0})
  assert.equal(loudness(50),0);assert.ok(loudness(2)>.9)
})
test('the course runs from the park to the station and progress only grows along it',()=>{
  for(let s=0;s<=course;s+=1){const q=onCourse(s);assert.ok(Math.abs(progress(q)-s)<1.2,s+' '+progress(q))}
  assert.equal(nearestArm({x:onCourse(0).x+270.5,z:onCourse(0).z-171.4}),park);assert.ok(Math.hypot(onCourse(course).x-along(jaam,run.to).x,onCourse(course).z-along(jaam,run.to).z)<.01)
  // Nobody is let out to the street before the finish.
  for(const off of run.lanes)for(let s=0;s<=course;s+=.5)assert.equal(leaving(onCourse(s,off)),undefined)
  for(const off of run.lanes)for(let s=0;s<=course;s++)assert.ok(Math.abs(off)<=half-.9)
})
test('the crowd is the same for everyone and always leaves a way through',()=>{
  for(const seed of [1,77,123456])for(let t=0;t<20;t+=.25){
    const now=crowd(seed,t);assert.deepEqual(now,crowd(seed,t))
    for(const o of now)assert.ok(run.lanes.some(lane=>now.every(q=>Math.abs(q.s-o.s)>1||Math.abs(q.off-lane)>1)),seed+' '+t)
  }
})
test('three knocks end a run, a dodger gets through and a clean run pays more',()=>{
  // Standing still in one lane is hit in the end.
  const still={start:0,seed:5,hits:new Set()};let end=''
  for(let t=0;t<run.limit+1&&end!=='lost';t+=.05)end=judge(still,onCourse(8,run.lanes[1]),t)
  assert.equal(end,'lost')
  // A runner who picks the freest lane ahead.
  let won=0
  for(let seed=1;seed<=20;seed++){
    const r={start:0,seed,hits:new Set()};let s=0,off=.6,result=''
    for(let t=0;t<run.limit&&result!=='done'&&result!=='lost';t+=.05){
      const ahead=crowd(seed,t).filter(o=>o.s>s-1&&o.s<s+14),danger=l=>ahead.reduce((m,o)=>m+(Math.abs(o.off-l)<1?20/(o.s-s+2):0),Math.abs(l-off)*.3)
      const want=run.lanes.reduce((a,b)=>danger(b)<danger(a)?b:a)
      off+=Math.max(-.25,Math.min(.25,want-off));s+=.05*5;result=judge(r,onCourse(s,off),t)
    }
    won+=result==='done'
  }
  assert.ok(won>=17,won+' of 20');assert.ok(prize({hits:new Set()})>prize({hits:new Set([1])}))
})
