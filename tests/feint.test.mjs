// B1091 (M006): a punch or a kick winding up can be called off into a dodge or the guard.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {feintable,canFeint,guardFeint} from '../public/feint-rules.js'
import {moves} from '../public/fists.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1091 punches and kicks can be feinted while they wind up; the spinning kick and the uppercut are committed', () => {
  assert.equal(feintable('punch'),true);assert.equal(feintable('kick'),true);assert.equal(feintable('spin'),false);assert.equal(feintable('upper'),false)
  const p={kind:'kick',at:10+moves.kick.windup/1000,guard:false}
  assert.equal(canFeint(p,10.1),true);assert.equal(canFeint(p,p.at),false,'too late once it lands');assert.equal(canFeint(null,10),false)
  assert.equal(canFeint({...p,kind:'spin'},10),false)
})

test('B1091 the guard calls a blow off only when pressed during the wind-up, not held from before', () => {
  const p={kind:'punch',at:5.11,guard:false}
  assert.equal(guardFeint(p,5.05,true),true);assert.equal(guardFeint(p,5.05,false),false);assert.equal(guardFeint({...p,guard:true},5.05,true),false)
})

test('B1091 melee.js lets the dodge and the guard call the pending blow off, and its cooldown stands', () => {
  const m=read('melee.js')
  for(const s of ["pending={kind,at:G.elapsed+m.windup/1000,guard:guarding()}","pending&&!canFeint(pending,G.elapsed)||G.push","if(pending){pending=null;feints++}",
    "if(guardFeint(pending,G.elapsed,guarding())){pending=null;feints++;p.act={k:'block'};net.update();return}"])assert.ok(m.includes(s),s)
  assert.ok(m.indexOf('if(guardFeint(')<m.indexOf('if(pending&&G.elapsed>=pending.at){land(pending.kind)'),'before the blow lands')
  assert.ok(!/lastStrike=-?\d|lastStrike=0/.test(m.slice(m.indexOf('export function evade'))),'a feint does not reset the cooldown')
})
