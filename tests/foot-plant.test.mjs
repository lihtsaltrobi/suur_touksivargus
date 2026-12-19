// B1098 (M013): each foot stands on its own ground.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {thigh,shin,hip,most,footAt,plant,upright} from '../public/foot-plant-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const leg=x=>({rotation:{x}}),lift=t=>(thigh+shin)*(1-Math.cos(t))

test('B1098 the sole lies under the hip, forward with the swing, out with the spread', () => {
  assert.deepEqual(footAt(-1,0,0),{x:-hip,z:-0});assert.ok(footAt(1,.4,0).z<-.3,'forward is -z');assert.ok(footAt(1,0,0,.067).x>hip+.05)
})

test('B1098 on a slope the lower foot reaches its ground and the higher leg bends by as much as its ground is higher', () => {
  const p=plant([-.07,.08]);assert.ok(Math.abs(p.drop-.07)<1e-9);assert.equal(p.bend[0],0);assert.ok(Math.abs(lift(p.bend[1])-.15)<1e-9)
  // B1101: both feet higher (a stair): lifted until the lower one stands, the other bent by the rest.
  const q=plant([.05,.02]);assert.ok(Math.abs(q.drop+.02)<1e-9);assert.ok(Math.abs(lift(q.bend[0])-.03)<1e-9);assert.equal(q.bend[1],0)
  assert.equal(plant([.004,-.006]),null,'level ground: nothing changes')
  const r=plant([-1,1]);assert.equal(r.drop,most);assert.ok(lift(r.bend[1])<=most+1e-9,'a step or a wall is not stood on')
})

test('B1098 only standing and walking legs are bent', () => {
  assert.ok(upright([leg(.3),leg(-.2)],[leg(-.5),leg(-.05)]));assert.ok(!upright([leg(1.53),leg(1.53)],[leg(-1.52),leg(-1.52)]),'sitting')
  assert.ok(!upright([leg(1.16),leg(1.16)],[leg(-1.52),leg(-1.52)]),'on a motorbike')
})

test('B1098 foot-plant.js bends the posed legs after sync.js and road-art.js, and sets the walker\'s height instead of adding to it', () => {
  const s=read('foot-plant.js');assert.ok(s.includes('onFrame(474,'));assert.ok(s.includes('if(r)o.position.y=r.ground+.08-r.drop'))
  assert.ok(s.includes('o.body.position.y!==0')&&s.includes('if(r){o.body.position.y=-r.drop'));assert.ok(read('features.js').includes("import './foot-plant.js' // B1098"))
})
