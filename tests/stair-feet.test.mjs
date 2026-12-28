// B1101 (M016): on a stair each foot stands on its own tread.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {treadTop,stepAt,plant,easing} from '../public/foot-plant-rules.js'
import {treads} from '../public/patkuli-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// A straight flight of 10 steps up 1.5 m over 9 m along +x, 2 m wide, as grades.js prepares it ([x,z,h,s]).
const flight={steps:10,length:9,half:1,line:[[0,0,10,0],[9,0,11.5,9]]}

test('B1101 the tread under a point is the one patkuli.js draws there', () => {
  const drawn=treads(10,9,10,11.5)
  for(const q of drawn)assert.ok(Math.abs(treadTop(flight,q.s)-q.top)<1e-9)
  const down={...flight,line:[[0,0,11.5,0],[9,0,10,9]]},drawnDown=treads(10,9,11.5,10)
  for(const q of drawnDown)assert.ok(Math.abs(treadTop(down,q.s)-q.top)<1e-9)
  assert.equal(treadTop(flight,-1),treadTop(flight,0));assert.equal(treadTop(flight,99),11.5)
})

test('B1101 a foot finds its tread on the flight at its own level, not one over it, and none beside the stair', () => {
  assert.ok(Math.abs(stepAt([flight],4.2,.3,10.7)-10.75)<1e-9)
  const over={...flight,line:[[0,0,13,0],[9,0,14.5,9]]}
  assert.ok(Math.abs(stepAt([over,flight],4.2,.3,10.7)-10.75)<1e-9,'the switchback flight above is skipped')
  assert.equal(stepAt([flight],4.2,1.5,10.7),null);assert.equal(stepAt([{...flight,steps:0}],4.2,.3,10.7),null);assert.equal(stepAt(undefined,0,0,0),null)
})

test('B1101 standing on the walk line over the treads\' edges, the figure is lifted onto them', () => {
  const p=plant([.12,.12]);assert.ok(Math.abs(p.drop+.12)<1e-9);assert.deepEqual(p.bend,[0,0])
  const q=plant([.15,0]);assert.ok(Math.abs(q.drop)<1e-12);assert.ok(q.bend[0]>0&&q.bend[1]===0,'one foot a tread up bends')
})

test('B2078 the figure goes over to a new drop smoothly, on the stair and off it', () => {
  let was=0,most=0
  for(let k=0;k<60;k++){const p=plant(Math.floor(k/12)%2?[.15,.02]:[-.14,.02],was,easing(1000/60)),d=p?p.drop:0;most=Math.max(most,Math.abs(d-was));was=d}
  assert.ok(most<.03,'most in one picture '+most)
  assert.ok(Math.abs(plant([0,0],.1,easing(16)).drop)<.1,'on level ground it eases out');assert.equal(plant([0,0],.005,easing(16)),null)
  assert.ok(Math.abs(plant([-.1,0],.02,1).drop-.1)<1e-9,'at once when it was not there before')
})

test('B1101 foot-plant.js asks the flights of the tile first', () => {
  assert.ok(read('foot-plant.js').includes('const under=(u,v)=>stepAt(town.current(u,v)?.grades,u,v,g)??floor(u,v,y+.6)'))
})
