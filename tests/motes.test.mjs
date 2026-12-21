// B1266: dust motes in the air (motes-rules.js, motes.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {count,outdoors,inside,half,rise,seed,wrap,drift,glint,sunlit,lamplit,fade,shine,seedCone,inCone,sight,perLamp} from '../public/motes-rules.js'

test('more indoors, fewer on a slow device, none outside in rain or snow', () => {
  assert.equal(count({}),outdoors);assert.equal(count({indoors:true}),inside)
  assert.ok(count({level:4})<count({level:1})&&count({level:4})>0)
  assert.equal(count({rain:.3}),0);assert.equal(count({rain:.3,indoors:true}),inside)
})

test('they stay in the box around the camera, drift slowly and wrap round', () => {
  let r=0;const rand=()=>(r=(r*9301+49297)%233280)/233280
  const m=seed(rand,100,5,-40)
  assert.ok(Math.abs(m.x-100)<=half&&Math.abs(m.y-5)<=rise&&Math.abs(m.z+40)<=half)
  assert.equal(wrap(108,100,half),94);assert.equal(wrap(92,100,half),106);assert.equal(wrap(101,100,half),101)
  const x=m.x,z=m.z;for(let i=0;i<60;i++)drift(m,1/60,i/60,[0,0])
  assert.ok(Math.hypot(m.x-x,m.z-z)<.1,'a few centimetres a second')
  const w={...m};for(let i=0;i<60;i++)drift(w,1/60,i/60,[5,0])
  assert.ok(w.x-m.x>.5,'the wind takes them along')
})

test('by day they show looking towards the sun, hardly away from it; at night by a lamp', () => {
  assert.ok(sunlit(1,0,1)>10*sunlit(1,0,0));assert.equal(sunlit(0,0,1),0);assert.ok(sunlit(1,1,1)<.3*sunlit(1,0,1))
  // B1712: only in a low sun; in the high sun of the day none, not even towards it.
  assert.equal(sunlit(1,0,1,0),0);assert.ok(sunlit(1,0,1,.5)<sunlit(1,0,1,1)&&sunlit(1,0,1,.5)>0)
  assert.ok(lamplit(0,3,1)>.7,'right under the lamp');assert.ok(lamplit(2,3,1)>.1&&lamplit(2,3,1)<lamplit(0,3,1),'in the cone')
  assert.equal(lamplit(5,3,1),0,'outside the cone');assert.equal(lamplit(0,-1,1),0,'above the lamp');assert.equal(lamplit(0,3,0),0,'lamp off')
  const towards=shine(1,sunlit(1,0,.98),1),away=shine(1,sunlit(1,0,-.5),1)
  assert.ok(towards>.5&&away<.08,'towards '+towards+' away '+away)
  assert.ok(shine(1,10,1)<=.9);assert.ok(glint({spin:1,phase:0},0)>=.3)
})

test('under a lit lamp a few more float in its cone of light and show there', () => {
  let r=.3;const rand=()=>(r=(r*9301+49297)%233280/233280)
  const lamp=[10,5.6,-4];let bright=0
  for(let i=0;i<200;i++){const m=seedCone(rand,lamp);assert.ok(inCone(m,lamp),'seeded in the cone')
    if(shine(1,lamplit(Math.hypot(m.x-10,m.z+4),5.6-m.y,1),1)>.15)bright++}
  assert.ok(bright>150,'most of them catch the light '+bright);assert.ok(perLamp>=15)
  assert.ok(!inCone({x:10,y:6,z:-4},lamp)&&!inCone({x:16,y:3,z:-4},lamp))
  assert.equal(sight({x:0,y:0,z:5},0,0,0),1);assert.equal(sight({x:0,y:0,z:30},0,0,0),0);assert.equal(sight({x:0,y:0,z:.2},0,0,0),0)
})

test('faded at the edges of the box and right in front of the eye', () => {
  assert.equal(fade({x:3,y:1,z:2},0,0,0),1)
  assert.ok(fade({x:half-.2,y:0,z:1},0,0,0)<.2);assert.ok(fade({x:.1,y:0,z:.1},0,0,0)===0)
  assert.ok(fade({x:1,y:rise-.1,z:1},0,0,0)<.2)
})

test('wired in after the sparks', () => {
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/sparks\.js' \/\/ B1297\r?\nimport '\.\/motes\.js' \/\/ B1266/)
})
