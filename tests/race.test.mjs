import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,track,lapLength,gates,grid,at,fresh,progress,lapsDone,finished,gateCount,reach,
  radii,rivals,pace,distanceAt,rivalPassed,clock} from '../public/plugins/race/laps.js'

// A car that drives along the centre line, sampled every few metres.
const drive=(t,state,from,to,step=2)=>{for(let d=from;d<=to;d+=step)state=progress(t,state,at(t,d));return state}

test('every track: a car that follows it completes its laps and finishes (B1047)',()=>{
  for(const t of tracks){
    const len=lapLength(t)
    let s=drive(t,fresh(),-8,len*.5)
    assert.equal(lapsDone(s),0,t.name)
    s=drive(t,s,len*.5+2,len*t.laps+1)
    assert.ok(finished(t,s),t.name+' not finished: '+JSON.stringify(s))
    assert.equal(s.passed,t.laps*gateCount+1)
  }
})
test('a lap counts at the start line, not before it',()=>{
  const t=tracks[0],len=lapLength(t)
  assert.equal(lapsDone(drive(t,fresh(),-8,len-15)),0)
  assert.equal(lapsDone(drive(t,fresh(),-8,len+1)),1)
})
test('driving backwards or cutting across never counts a lap',()=>{
  for(const t of tracks){
    const len=lapLength(t)
    let s=fresh()
    for(let d=len*3;d>=-8;d-=2){const c=at(t,d);s=progress(t,s,{...c,a:c.a+Math.PI})}
    assert.ok(s.passed<=1,t.name+' backwards: '+s.passed)
    // Hopping between the start line and the opposite gate.
    s=fresh();const g=gates(t)
    for(let i=0;i<10;i++)for(const k of [0,4]){const [x,z]=g[k];s=progress(t,s,{x,z})}
    assert.equal(lapsDone(s),0,t.name+' cut')
  }
})
test('tracks are drivable: no bend tighter than 15 m, no two parts of a track closer than the barriers allow',()=>{
  for(const t of tracks){
    assert.ok(Math.min(...radii(t))>15,t.name+' bend')
    const len=lapLength(t),n=t.line.length
    for(let i=0;i<n;i+=2)for(let j=0;j<n;j+=2){
      const along=Math.min(Math.abs(i-j),n-Math.abs(i-j))*len/n
      if(along<60)continue
      const gap=Math.hypot(t.line[i][0]-t.line[j][0],t.line[i][1]-t.line[j][1])
      assert.ok(gap>t.width+2*reach(t)-4,t.name+' parts too close: '+gap.toFixed(1))
    }
  }
})
test('grid slots are on the track behind the start line and apart',()=>{
  for(const t of tracks){
    const spots=Array.from({length:6},(_,i)=>grid(t,i))
    spots.forEach((s,i)=>{
      const near=Math.min(...t.line.map(([x,z])=>Math.hypot(x-s.x,z-s.z)))
      assert.ok(near<t.width/2-1,t.name+' slot '+i+' off the asphalt')
      spots.slice(0,i).forEach(o=>assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>4,t.name+' slots overlap'))
    })
  }
})
test('rivals: the same start gives the same place everywhere, races last about a minute or two',()=>{
  for(const t of tracks){
    const times=rivals.map((r,i)=>pace(t,r.skill,-8-Math.floor((i+1)/2)*7).finish)
    times.forEach(s=>assert.ok(s>40&&s<120,t.name+' race of '+s.toFixed(0)+' s'))
    // A better driver finishes first.
    for(let i=1;i<times.length;i++)assert.ok(times[i]>times[i-1],t.name)
    const p=pace(t,rivals[0].skill,-15)
    assert.equal(distanceAt(p,0),-15)
    let last=-Infinity
    for(let s=0;s<p.finish;s+=.5){const d=distanceAt(p,s);assert.ok(d>=last);last=d}
    assert.ok(Math.abs(distanceAt(p,p.finish)-(t.laps*lapLength(t)))<1e-6)
    assert.equal(rivalPassed(t,t.laps*lapLength(t)),t.laps*gateCount+1)
    assert.equal(rivalPassed(t,-1),0)
  }
})
test('track numbers wrap, lap times read as m:ss.s',()=>{
  assert.equal(track(3),tracks[0])
  assert.equal(track(-1),tracks[tracks.length-1])
  assert.equal(track(undefined),tracks[0])
  assert.equal(clock(65300),'1:05.3')
  assert.equal(clock(9000),'0:09.0')
})
