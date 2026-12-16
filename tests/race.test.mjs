import test from 'node:test'
import assert from 'node:assert/strict'
import {gates,grid,progress,centreLine,lapsToWin,R,L,width} from '../public/plugins/race/laps.js'

function drive(points){
  let state={next:0,lap:0,crossed:null}
  for(const [x,z] of points)state=progress(state,{x,z})
  return state
}

test('a car that follows the track completes a lap and the gates count in order',()=>{
  const lap=centreLine(3)
  const once=drive(lap)
  assert.equal(once.lap,1)
  assert.equal(once.next,0)
  assert.equal(drive([...lap,...lap,...lap]).lap,lapsToWin)
})

test('driving the track backwards never completes a lap',()=>{
  const backwards=drive([...centreLine(3)].reverse())
  assert.equal(backwards.lap,0)
})

test('the grid staggers cars down the right-hand straight, inside the track',()=>{
  for(let i=0;i<6;i++){
    const spot=grid(i)
    assert.ok(Math.abs(spot.x-R)<width/2&&spot.z<0&&spot.z>-L,'spot '+i+' off the track')
    if(i)assert.ok(spot.z<=grid(i-1).z)
  }
})

test('the gates sit on the centre line',()=>{
  for(const [x,z] of gates){
    const onStraight=Math.abs(Math.abs(x)-R)<1e-9&&Math.abs(z)<=L
    const onBend=Math.abs(Math.hypot(x,Math.abs(z)-L)-R)<1e-9
    assert.ok(onStraight||onBend,'gate off the line: '+x+','+z)
  }
})
