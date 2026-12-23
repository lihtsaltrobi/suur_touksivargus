import test from 'node:test'
import assert from 'node:assert/strict'
import {jump,rider,ride,trick,floor,tricks,turns,tally,land as worth,rest,times,goal,pause} from '../public/plugins/skate/run.js'

function land(s,dt=1/60){
  for(let i=0;i<120;i++){
    const result=ride(s,dt,0,0)
    if(result)return result
  }
  assert.fail('did not land')
}

test('two distinct tricks double the score once on landing',()=>{
  const s=rider(0)
  assert.equal(trick(s.flight,'KeyF'),false)
  jump(s)
  assert.ok(trick(s.flight,'KeyQ'))
  assert.equal(trick(s.flight,'KeyQ'),false)
  assert.ok(trick(s.flight,'KeyF'))
  assert.equal(land(s).points,500)
  assert.equal(ride(s,.05,0,0),undefined)
  assert.equal(s.y,floor(s.z))
})

test('a late flip or a collision loses the combo',()=>{
  const s=rider(0)
  jump(s)
  for(let i=0;i<10;i++)ride(s,.07,0,0)
  jump(s)
  trick(s.flight,'KeyQ')
  assert.equal(land(s).points,0)
  s.z=-21;s.speed=8
  jump(s)
  assert.equal(land(s).points,0)
  assert.equal(s.z,-21.4)
})

test('the ramp launches in either direction at speed, including on slow frames',()=>{
  for(const d of [1,-1]){
    const s=rider(2)
    s.z*=d
    for(let i=0;i<50&&!s.flight;i++)ride(s,.075,d===1?0:Math.PI,1)
    assert.ok(s.flight?.ramp)
    assert.ok(s.y>floor(0))
    trick(s.flight,'KeyF')
    trick(s.flight,'KeyQ')
    assert.equal(land(s,.075).points,600)
  }
})

test('B968: the same trick again brings half each time, another one on the move restores it',()=>{
  const t=tally(),q={points:150,moves:['KeyQ'],speed:8},f={points:150,moves:['KeyF'],speed:8}
  assert.deepEqual([q,q,q].map(x=>worth(t,x).points),[150,75,38])
  worth(t,f);assert.equal(worth(t,q).again,0)
  assert.equal(worth(tally(),{points:500,moves:['KeyF','KeyQ'],speed:8}).points,500)
})
test('B968: different tricks in a row build a streak up to double; a fall or standing still ends it',()=>{
  const t=tally(),row=['KeyQ','KeyF','KeyE','KeyR','KeyQ','KeyF'].map(k=>worth(t,{points:100,moves:[k],speed:8}).points)
  assert.deepEqual(row,[100,125,150,175,200,200]);assert.equal(times(9),2)
  assert.equal(worth(t,{points:0}).points,0);assert.equal(t.streak,0)
  worth(t,{points:100,moves:['KeyQ'],speed:8})
  assert.equal(rest(t,{speed:0,flight:null},pause-.1),false);assert.equal(rest(t,{speed:0,flight:null},.2),true);assert.equal(t.streak,0)
  worth(t,{points:100,moves:['KeyF'],speed:8});rest(t,{speed:0},pause-.1);assert.equal(rest(t,{speed:5},1),false);assert.equal(t.still,0)
})
test('B968: hopping by the wall can never win a round, riding the ramp can',()=>{
  const all=Object.keys(tricks),combos=all.flatMap((a,i)=>[[a],...all.slice(i+1).map(b=>[a,b])]),t=tally()
  let sum=0
  for(let i=0;i<600;i++){const moves=combos[i%combos.length];sum+=worth(t,{points:(50+moves.length*100)*moves.length,moves,speed:0}).points}
  assert.ok(sum<goal/2,'all tricks in turn from a standstill bring '+sum)
  const r=tally();let n=0;sum=0
  while(sum<goal){const moves=combos.filter(c=>c.length===2)[n++%6];sum+=worth(r,{points:600,moves,speed:11}).points}
  assert.ok(n>=5&&n<=8,n+' good ramp jumps')
  assert.deepEqual(Object.keys(turns),all)
})
