// B2127: every car of car-types.js fits its model (tools/check-cars.mjs), and the check finds what it is there for.
import test from 'node:test'
import assert from 'node:assert/strict'
import {check,checkRows,measure} from '../tools/check-cars.mjs'
import {cars,rows,complete} from '../public/car-types.js'
import {blender} from '../public/sport-model.js'
import {fakeCanvas} from './helpers/canvas.mjs'
globalThis.document??=fakeCanvas()

test('every car fits its model: the size, the wheels, the lamps, the people, the door, the weight and the top',()=>{
  assert.deepEqual(checkRows(),[])
  for(const c of cars)assert.deepEqual(check(c),[],c.type)
})
test('what does not fit is named with the number that would',()=>{
  const c=cars.find(c=>c.type==='Pemm'),says=(q,re)=>{const f=check({...c,...q});assert.ok(f.some(t=>re.test(t)),re+' in '+f.join(' | '))}
  says({hull:{...c.hull,size:[1.86,4.5]}},/length 4\.5/);says({hull:{...c.hull,size:[1.7,4.9]}},/wide/);says({hull:{...c.hull,high:1.6}},/high/)
  says({wheels:[.795,-1.42,1.42,.72,1.46]},/float or sink/);says({wheels:[.9,-1.42,1.42,.67,1.46]},/out of the arches/);says({wheels:[.795,-1.3,1.42,.67,1.46]},/front arch is at -1\.42/)
  says({lamps:{...c.lamps,front:[.66,.5,-2.2]}},/lamps\.front .* is not on the lens.*would be/);says({seats:{...c.seats,y:.2}},/head/);says({door:{...c.door,half:.7}},/door\.half/)
  says({file:'gone.glb'},/is missing/)
  const kept=blender.Pemm
  try{
    blender.Pemm=new Map([...kept].filter(([n])=>n!=='tail'));says({},/no part tail/)
    blender.Pemm=new Map([...kept,['lace',kept.get('head')]]);says({},/no colour is known for the part "lace"/)
    blender.Pemm=new Map([...kept].map(([n,g])=>[n,n.startsWith('wheel')?g:g.clone().rotateY(Math.PI)]));says({},/wrong way round/)
  }finally{blender.Pemm=kept}
  assert.ok(checkRows([...rows,rows[0],{type:'two words',drive:{},paints:[1,1]}]).length>=6)
})
test('the numbers --measure prints would pass themselves',()=>{
  for(const c of cars){const m=measure(c).row;assert.deepEqual(check(complete({...rows.find(r=>r.type===c.type),lamps:m.lamps,wheels:[...m.wheels,c.wheels[4]]})),[],c.type)}
})
