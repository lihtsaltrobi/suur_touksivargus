// B1106 (M022) coyote time, B1092 (M007) a buffered jump.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coyote,buffer,lift,canJump,buffered} from '../public/jump-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1106 a moment after walking off an edge still jumps; not after a jump, not later', () => {
  assert.equal(canJump(true,0,0),true)
  assert.equal(canJump(false,coyote-.01,-2),true,'walked off, falling')
  assert.equal(canJump(false,coyote+.01,-2),false,'too late')
  assert.equal(canJump(false,.02,5),false,'still rising from a jump: no double jump')
  assert.ok(coyote>=.08&&coyote<=.2)
})

test('B1092 Space shortly before landing jumps on landing, not a press from long ago', () => {
  assert.equal(buffered(10,10.1),true)
  assert.equal(buffered(10,10+buffer+.01),false)
  assert.equal(buffered(null,10),false);assert.equal(buffered(10.2,10),false,'not from the future')
  assert.ok(buffer>=.1&&buffer<=.2&&lift>7&&lift<8.5)
})

test('B1092 B1106 wired into the Space key and the landing', () => {
  const m=read('movement.js')
  assert.ok(m.includes('if(canJump(G.grounded,G.air,G.vy))G.vy=lift'))
  assert.ok(m.includes('else{G.jumpAsked=G.elapsed;return}'))
  assert.ok(m.includes('if(buffered(G.jumpAsked,G.elapsed)&&!water&&!p.ride){G.jumpAsked=null;G.vy=lift'))
})
