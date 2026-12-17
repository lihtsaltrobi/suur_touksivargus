import test from 'node:test'
import assert from 'node:assert/strict'
import {onFrame,onUi,afterUi,runFrame,runUi} from '../public/game.js'

test('B1339 one map pass between HUD ticks, even after a stalled frame',()=>{
  let frame=0,angle=0
  const maps=[],hud=[]
  onFrame(10,dt=>{angle+=dt})
  onUi(10,()=>hud.push(frame))
  afterUi(10,()=>maps.push(frame))
  for(const hz of [30,60,90,120,144]){
    let elapsed=0,next=0
    angle=frame=maps.length=hud.length=0
    for(;frame<hz*3;frame++){
      const dt=1/hz
      elapsed+=dt
      runFrame(dt)
      if(elapsed>=next){runUi();next=elapsed+.09}
    }
    assert.ok(Math.abs(angle-3)<1e-10)
    runFrame(.075)
    assert.deepEqual(maps,hud.map(i=>i+1))
    assert.ok(!maps.some(i=>hud.includes(i)))
    assert.ok(maps.length>=29&&maps.length<=34)
  }
  maps.length=0
  runUi();runUi()
  runFrame(.075);runFrame(.075)
  assert.equal(maps.length,1)
})
