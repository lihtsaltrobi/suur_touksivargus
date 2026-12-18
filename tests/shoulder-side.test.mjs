// B1123 (M041), B1124 (M042): the shoulder the on-foot camera looks over.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {solid} from '../public/city.js'
import {measureRoom,missDistance} from '../public/shoulder.js'
import {pick,swap,label,clear,open} from '../public/shoulder-side-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1124 the player swaps shoulders; the left one is measured to the left', () => {
  assert.equal(swap(1),-1);assert.equal(swap(-1),1)
  assert.match(label(1),/parema/);assert.match(label(-1),/vasaku/)
  const p={x:0,y:0,z:0},left=solid(-1,0,.2,10,3)
  const room=measureRoom(p,0,1.2,1.63,[left],-1)
  assert.ok(room>.5&&room<.8,'a wall on the left holds the left-shoulder camera in')
  assert.equal(measureRoom(p,0,1.2,1.63,[left],1),1.2)
  // a shot from the left shoulder: the miss is measured from a line to the left of the character
  assert.equal(missDistance(0,-10,0,-1,-.5),.5)
})

test('B1123 a wall on the chosen side sends the camera over the other shoulder while that one is open', () => {
  assert.equal(pick(1,1,1),1)
  assert.equal(pick(1,.2,1),-1,'wall on the right, open on the left')
  assert.equal(pick(1,.2,.5),1,'both tight: stays and is held in')
  assert.equal(pick(-1,1,.1),1,'left chosen, wall on the left')
  // once over, it stays until its own side is well open, so it does not flick at the edge of a wall
  assert.equal(pick(1,(clear+open)/2,1,-1),-1)
  assert.equal(pick(1,open,1,-1),1)
})

test('B1123 B1124 view.js picks the side, the keys and the panel know it', () => {
  const view=read('view.js')
  assert.ok(view.includes('side=G.shoulderUsed=pick(shoulderSide(),room(1),room(-1),G.shoulderUsed??shoulderSide())'))
  assert.ok(view.includes('shoulder+=(full*side+(!kind&&full?G.lookAhead?.pan||0:0)-shoulder)*(1-Math.exp(-dt*6))'),'the chosen side, plus the B1118 sidestep lead')
  const mod=read('shoulder-side.js')
  assert.ok(mod.includes("e.code==='Period'")&&mod.includes('e.button===1'))
  assert.ok(read('controls-data.js').includes("{keys:['Period'],short:'õlg'"))
  assert.match(read('features.js'),/import '\.\/shoulder-side\.js' \/\/ B1123, B1124\r?\n/)
})
