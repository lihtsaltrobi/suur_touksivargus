// B1107 (M023): a sprint into a wall knocks the player off balance for a moment.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bonked,sprint,bounce,time} from '../public/stumble-rules.js'
import {stopped} from '../public/foot-momentum-rules.js'
import {fightPose,parry} from '../public/fists.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const joint=()=>({rotation:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}}})
const figure=()=>({body:joint(),legs:[joint(),joint()],shins:[joint(),joint()],arms:[joint(),joint()],forearms:[joint(),joint()]})

test('B1107 a sprint stopped dead by a wall is a bonk; a walk, a glancing slide or a slope is not', () => {
  assert.equal(bonked([8,0],stopped([8,0],[0,0])),true)
  assert.equal(bonked([4.7,0],stopped([4.7,0],[0,0])),false,'a walk')
  assert.equal(bonked([7,4],stopped([7,4],[0,4])),false,'sliding along the wall')
  assert.equal(bonked([8,0],stopped([8,0],[6,0])),false,'only slowed')
  assert.ok(sprint>4.7&&sprint<8&&bounce>.2&&bounce<.6&&time<parry.stagger/1000)
})

test('B1107 the stagger pose shows (it returned early before, as stagger is no strike): arms wide, torso back, a foot back', () => {
  const j=figure()
  assert.equal(fightPose(j,{k:'stagger',t:0},.2),true)
  assert.ok(Math.abs(j.arms[0].rotation.z)>.8&&j.body.rotation.x>.2&&j.legs[1].rotation.x<-.3)
  assert.equal(fightPose(figure(),{k:'stagger',t:0},parry.stagger/1000+.1),false,'and it ends')
})

test('B1107 movement.js staggers and bounces the player back, the keys waiting for the bounce', () => {
  const m=read('movement.js')
  assert.ok(m.includes("bonked(v,left)&&!(p.act&&net.now()-p.act.t<bonkAgain)")&&m.includes("p.act={k:'stagger',t:Math.round(net.now())}"))
  assert.ok(m.includes('G.push?.bonk?[0,0]:[ahead*speed,across*speed]')&&m.includes('bonk:true'))
})
