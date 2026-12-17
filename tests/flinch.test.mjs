import test from 'node:test'
import assert from 'node:assert/strict'
import {hitPart,strength,pose,apply,pace,awayFrom,FLINCH,LIMP} from '../public/flinch-rules.js'

test('a bullet lands on the head, the body or a leg by its height (B1046)',()=>{
  assert.equal(hitPart(1.7),'head')
  assert.equal(hitPart(1.2),'body')
  assert.equal(hitPart(.5),'leg')
})
test('a flinch snaps in at once, eases back and is over in time',()=>{
  assert.equal(strength(0),0)
  assert.ok(strength(.07)>.99)
  assert.ok(strength(.3)<strength(.1))
  assert.equal(strength(FLINCH),0)
  assert.equal(strength(-1),0)
  assert.equal(strength(NaN),0)
})
test('each part looks different: head snaps back, body doubles over, a leg buckles on the hit side',()=>{
  const head=pose('head',.1),body=pose('body',.1),leg=pose('leg',.1,-1)
  assert.ok(head.lean>0&&head.arms.every(a=>a>1),'hands to the head')
  assert.ok(body.lean<0&&body.forearms[1]>0,'clutches the wound')
  assert.ok(leg.drop>0&&leg.leg.i===0&&leg.leg.shin<0,'knee gives')
  assert.notEqual(pose('leg',.1,1).leg.i,leg.leg.i)
  const after=pose('body',FLINCH+.1)
  assert.equal(after.lean,0);assert.deepEqual(after.arms,[null,null])
})
test('the pose goes onto the joints on top of the walk cycle',()=>{
  const j=()=>({rotation:{x:0,y:0,z:0}})
  const actor={userData:{joints:{body:{rotation:{x:0,y:0,z:0},position:{y:0}},arms:[j(),j()],forearms:[j(),j()],legs:[j(),j()],shins:[j(),j()]}}}
  apply(actor,pose('leg',.1,1))
  const J=actor.userData.joints
  assert.ok(J.body.position.y<0&&J.legs[1].rotation.x>0&&J.shins[1].rotation.x<0&&J.legs[0].rotation.x===0)
  apply({userData:{}},pose('head',.1))
})
test('a flinch stops them for a moment, a leg hit slows them for longer',()=>{
  assert.ok(pace('body',.1)<.5)
  assert.equal(pace('body',1),1)
  assert.ok(pace('leg',1)<1)
  assert.equal(pace('leg',LIMP+.1),1)
  assert.equal(pace(null,.1),1)
})
test('a body falls away from the shooter',()=>{
  // People face local -Z: the yaw a points them along (-sin a, -cos a).
  for(const [fx,fz] of [[0,0],[5,-3],[-2,7]]){
    const at={x:1,z:2},a=awayFrom({x:fx,z:fz},at),ux=at.x-fx,uz=at.z-fz,l=Math.hypot(ux,uz)
    assert.ok(Math.abs(-Math.sin(a)-ux/l)<1e-9&&Math.abs(-Math.cos(a)-uz/l)<1e-9)
  }
})
