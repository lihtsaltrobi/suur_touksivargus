// B1669: the city is loaded and built round a point ahead of a fast player too (public/tile-ahead.js, city.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {leadPoint,velocity,lead} from '../public/tile-ahead.js'

test('B1669: the lead point lies some seconds of travel ahead, at most lead.most, none when slow', () => {
  assert.equal(leadPoint(0,0,3,0),null,'walking: no lead')
  assert.deepEqual(leadPoint(0,0,20,0),[80,0],'72 km/h: four seconds, 80 m')
  const [x,z]=leadPoint(100,50,0,-80);assert.equal(x,100);assert.equal(z,50-lead.most,'fast: capped')
  assert.equal(leadPoint(0,0,500,0),null,'a teleport is no speed')
})
test('B1669: the velocity eases in from positions and forgets a long pause', () => {
  const v=velocity()
  v(0,0,0);let s
  for(let t=100;t<=3000;t+=100)s=v(t/100*2,0,t) // 20 m/s
  assert.ok(Math.abs(s[0]-20)<1&&Math.abs(s[1])<1e-9)
  assert.deepEqual(v(60,0,5000),[0,0],'two seconds without a frame: no speed')
})
test('B1669: city.js keeps the tiles round the player and round the lead, and loads both', () => {
  const src=readFileSync(new URL('../public/city.js',import.meta.url),'utf8')
  assert.ok(src.includes('if(!near(t,i,j)&&!near(t,li,lj))'),'a tile goes only when it is near neither')
  assert.ok(src.includes('[[i,j],[li,lj]]'))
})
test('B1669: the graphics setting fixes the tier the features use; Automaatne keeps the measured one', async () => {
  const {presets,presetNames,readPreset,tierOf,pixelTier,last}=await import('../public/quality-rules.js')
  assert.deepEqual(Object.values(presetNames),['Automaatne','Madal','Keskmine','Kõrge'])
  assert.equal(readPreset('low'),'low');assert.equal(readPreset('ultra'),'auto');assert.equal(readPreset(null),'auto')
  assert.equal(tierOf('auto',3),3);assert.equal(tierOf('high',3),0);assert.equal(tierOf('low',0),4);assert.equal(tierOf('medium',0),2)
  assert.equal(pixelTier('low',0,1),last(1),'as few pixels as this screen allows');assert.equal(pixelTier('auto',2,1),2)
  assert.equal(presets.high,0)
})
