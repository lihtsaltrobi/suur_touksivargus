// B1180 (M112): passers-by run from a shot or a blast nearby, stop and look further off, and watch a fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heed,kinds,rate,over,onward,facing,runFor,ease,runSpeed} from '../public/startle-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1180 near a shot one runs, further off one looks, far off nothing; a blast carries further; a fight is only watched', () => {
  assert.equal(heed('shot',10),'run');assert.equal(heed('shot',40),'look');assert.equal(heed('shot',90),null)
  assert.equal(heed('blast',40),'run');assert.equal(heed('blast',100),'look')
  assert.equal(heed('fight',5),'look');assert.equal(heed('fight',20),null);assert.equal(heed('song',1),null);assert.equal(heed('shot',NaN),null)
  assert.ok(kinds.blast.run>kinds.shot.run&&kinds.fight.run===0)
})

test('B1180 a run goes at running pace on the walker\'s own clock and eases back to its walk, then it is over', () => {
  assert.equal(rate(0,1.25),runSpeed/1.25);assert.equal(rate(runFor+ease+1,1.25),1)
  const mid=rate(runFor+ease/2,1.25);assert.ok(mid>1&&mid<runSpeed/1.25)
  assert.equal(rate(0,6),1.5,'a cyclist still hurries')
  assert.ok(!over({},runFor)&&over({},runFor+ease)&&over({look:2.5},2.5)&&!over({look:2.5},1))
})

test('B1180 one runs on along its way when that leads away, else turns back on it; a looker faces the sound', () => {
  assert.equal(onward(10,0,1,0,0,0),true);assert.equal(onward(10,0,-1,0,0,0),false)
  const a=facing(0,0,0,-5);assert.ok(Math.abs(-Math.sin(a))<1e-9&&-Math.cos(a)<0,'forward (-sin, -cos) points at it')
  const b=facing(0,0,5,0);assert.ok(Math.abs(-Math.sin(b)-1)<1e-9)
})

test('B1180 every shot, blast and blow frightens the walkers; road-art.js moves them on their own clock', () => {
  const r=read('road-art.js'),wp=read('weapons-play.js')
  assert.ok(r.includes('held+=(fright.back?(1+r)*gap:(1-r)*gap)-restLeft;restLeft=0')&&r.includes('else if(fright.look){held+=gap-restLeft;restLeft=0}'),'B1176: a habit\'s stop is used up first')
  assert.ok(r.includes('actor.rotation.y=fright.look?facing(X,Z,fright.x,fright.z):fright.back?heading:actor.rotation.y'))
  assert.ok(wp.includes("startle(rays[0][0],rays[0][2],'shot',mine)")&&wp.includes("startle(x,z,'blast',by===net.id)"),'B1181 tells whose shot it was')
  assert.ok(read('melee.js').includes("startle(s.x,s.z,'fight')"))
  const s=read('startle.js');assert.ok(s.includes('o.talking')&&s.includes('G.reactions.has(o.id)'))
  assert.match(read('features.js'),/import '\.\/startle\.js' \/\/ B1180\r?\n/)
})
