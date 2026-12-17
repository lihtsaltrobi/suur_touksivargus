import test from 'node:test'
import assert from 'node:assert/strict'
import {hear,rides,roads,layers} from '../public/whoosh-rules.js'
import {steps} from '../public/surface-rules.js'
import {vehicles} from '../public/motion.js'

test('the wind grows with speed, more on two wheels than behind glass, and with the weather',()=>{
  const wind=o=>hear(o).wind.gain
  for(const ride of Object.keys(rides)){let was=-1;for(const speed of [0,5,15,30,50]){const g=wind({ride,speed});assert.ok(g>=was,ride);was=g}}
  assert.equal(wind({ride:'Car',speed:0}),0);assert.ok(wind({ride:'Moto',speed:25})>2*wind({ride:'Car',speed:25}))
  assert.ok(wind({blow:1.8})>wind({blow:.5})&&wind({blow:.5})>0);assert.ok(wind({ride:'Car',speed:-5})>0)
})
test('tyres sound by the road and only while they roll on it',()=>{
  const at=o=>hear({ride:'Car',speed:15,...o})
  assert.ok(at({kind:'slush'}).hiss.gain>0&&at({kind:'asphalt'}).hiss.gain===0);assert.notEqual(at({kind:'snow'}).tyre.hz,at({}).tyre.hz)
  for(const quiet of [{speed:0},{ground:false},{wreck:true},{ride:''}])assert.deepEqual([at(quiet).tyre.gain,at(quiet).hiss.gain],[0,0])
  assert.deepEqual(Object.keys(roads).sort(),Object.keys(steps).sort());assert.deepEqual(Object.keys(rides).sort(),Object.keys(vehicles).sort())
})
test('rain is heard under the open sky, snow falls silently, and nothing of it indoors',()=>{
  assert.ok(hear({rain:.8}).rain.gain>hear({rain:.2}).rain.gain);assert.equal(hear({rain:.8,snow:true}).rain.gain,0)
  assert.ok(hear({rain:.8,ride:'Car'}).rain.hz<hear({rain:.8}).rain.hz)
  const inside=hear({rain:1,blow:2,speed:20,outside:false});assert.deepEqual([inside.rain.gain,inside.wind.gain],[0,0])
})
test('every level is finite, never too loud, and has its layer',()=>{
  for(const ride of ['',...Object.keys(rides)])for(const kind of Object.keys(roads))for(const speed of [0,10,60,400]){
    const all=hear({ride,kind,speed,rain:1,blow:2.1});assert.deepEqual(Object.keys(all),Object.keys(layers))
    for(const {gain,hz} of Object.values(all))assert.ok(gain>=0&&gain<2&&hz>=100&&hz<6000,ride+kind+speed)
  }
})
