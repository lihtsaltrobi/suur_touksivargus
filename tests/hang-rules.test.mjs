import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hang,catches,hangY,hold,safeDrop,hangPose} from '../public/hang-rules.js'
import {mantle} from '../public/climb-rules.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')

test('B1104: an edge is caught from the air only within the hands\' reach and not on the way up fast', () => {
  assert.equal(catches(1.8,0),true)
  assert.equal(catches(1.2,0),false,'low enough to pull up onto or to step')
  assert.equal(catches(2.6,0),false,'out of reach')
  assert.equal(catches(1.8,5.6),false,'still climbing hand over hand')
  assert.equal(catches(1.8,-6),true,'falling past it')
  assert.ok(hang.low<=mantle.high&&hang.reach>mantle.high,'the hang goes on where the one-pull climb ends')
})

test('B1104: the hands stay on the edge: the feet hang reach metres below it', () => {
  assert.equal(hangY(6),6-hang.reach)
  assert.ok(hang.reach>1.9&&hang.reach<2.2)
})

test('B1104: up needs a new press of Space, S lets go', () => {
  let s=hold({ready:false},true,false);assert.equal(s.act,null,'the Space that brought him up does not pull')
  s=hold(s,false,false);assert.equal(s.ready,true);assert.equal(s.act,null)
  assert.equal(hold(s,true,false).act,'up')
  assert.equal(hold(s,false,true).act,'drop')
  assert.equal(hold({ready:false},false,true).act,'drop','S works at once')
  assert.equal(hold(s,true,true).act,'up')
})

test('B1104: letting go from a roof edge lands safely', () => {
  assert.ok(safeDrop(4)&&safeDrop(hang.safe)&&!safeDrop(8))
})

test('B1104: the hanging figure has its arms up to the edge', () => {
  const j=()=>({rotation:{x:0}}),joints={body:j(),legs:[j(),j()],shins:[j(),j()],arms:[j(),j()],forearms:[j(),j()]}
  hangPose(joints,0)
  assert.ok(joints.arms.every(a=>a.rotation.x>2.9))
  assert.ok(joints.legs.every(l=>Math.abs(l.rotation.x)<.6),'legs hang down')
})

test('B1104: movement.js hangs, pulls up and lets go; others see it', () => {
  const src=read('public/movement.js')
  assert.match(src,/if\(hanging\)return holdOn\(walls,jump,ahead<0,sin,cos\)/)
  assert.match(src,/return grab\(top,'full'\)/)
  assert.match(src,/return grab\(roof\(G\.wall,x,z\),'air'\)/)
  assert.match(src,/&&!dropped\)\{/)
  assert.match(read('server/msg/position.mjs'),/hang:!ride&&m\.pos\.hang===true\|\|undefined/)
  assert.match(read('public/sync.js'),/if\(q\.hang&&!q\.mantle&&!o\.act\)hangPose/)
})
