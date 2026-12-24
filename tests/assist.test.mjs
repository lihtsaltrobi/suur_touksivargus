// B1163 (M095): aim assist for a finger or a gamepad stick (assist-rules.js), and where the game uses it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {levels,known,reach,bearing,closeness,assist} from '../public/assist-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const unit=.005

test('B1163 bearing: ahead is 0, to the right is plus, behind is about pi', () => {
  assert.ok(Math.abs(bearing(0,0,-10))<1e-12)
  assert.ok(bearing(0,1,-10)>0&&bearing(0,-1,-10)<0)
  assert.ok(Math.abs(Math.abs(bearing(0,0,10))-Math.PI)<1e-12)
  // turned a quarter to the left (p.a + pi/2 looks along -x): a point at -x is ahead.
  assert.ok(Math.abs(bearing(Math.PI/2,-10,0))<1e-12)
})

test('B1163 a target pulls most at its middle, less at its edge, none past it, behind or out of range', () => {
  assert.equal(closeness(0,20,68),1)
  assert.ok(closeness(reach(20)/2,20,68)>.4&&closeness(reach(20)/2,20,68)<.6)
  assert.equal(closeness(reach(20)*1.1,20,68),0)
  assert.equal(closeness(0,70,68),0)
  assert.ok(closeness(0,60,68)<1&&closeness(0,60,68)>0,'fades towards the range')
  assert.equal(closeness(3,5,68),0,'behind')
  assert.ok(reach(5)>reach(40)&&reach(500)>=.035)
})

test('B1163 friction slows the turn over a target, magnetism leans it towards the target but never past it', () => {
  assert.equal(assist('off',10,.02,1,unit),10)
  assert.equal(assist('strong',0,.02,1,unit),0,'no turn, no pull')
  assert.equal(assist('weak',10,.02,0,unit),10,'no target')
  // a target dead ahead: the turn is only slowed
  assert.equal(assist('strong',10,0,1,unit),5)
  assert.ok(assist('weak',10,0,1,unit)>assist('strong',10,0,1,unit))
  // turning right with the target a little to the right: slowed but pulled on towards it
  const right=assist('strong',10,.01,1,unit);assert.ok(right>5&&right<10)
  // turning left away from a target on the right: slowed more
  assert.ok(assist('strong',-10,.01,1,unit)>-5)
  // the pull stops on the target: off .001 rad is at most .2 input units
  assert.ok(assist('strong',10,.001,1,unit)-5<=.001/unit+1e-9)
  assert.equal(known('loud'),'weak');assert.deepEqual(levels,['off','weak','strong'])
})

test('B1163 only a finger or a stick gets it, the mouse never; the shot and the assist see the same targets', () => {
  const input=read('input.js'),pad=read('gamepad.js'),play=read('weapons-play.js'),help=read('assist.js')
  assert.ok(input.includes("export function look(dx,dy,source='mouse')")&&input.includes("if(source!=='mouse'){const k=lookAssist(dx,.005)"))
  assert.ok(input.includes("look(dx,dy,e.pointerType==='mouse'?'mouse':'touch')"))
  assert.ok(/locked\(\)&&!ui\.still\)look\(e\.movementX,e\.movementY\)/.test(input),'pointer lock stays plain mouse')
  assert.ok(pad.includes("look(swing[0]*dt,swing[1]*dt,'pad')"),'the stick, eased by B1127')
  assert.ok(play.includes('const targets=targetsNow(g.range)')&&help.includes('targetsNow(range)'))
  assert.ok(help.includes('G.aimHeld||G.elapsed-G.lastShot<2'))
})
