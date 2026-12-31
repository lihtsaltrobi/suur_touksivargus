// B1048: after a violent crime the police come armed and shoot from a stand-off distance; lighter crimes stay a chase.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crimes,violent,fire,shoots,closeIn} from '../public/chase.js'

test('B1048 violent crimes arm the police; theft, speeding and shoplifting do not',()=>{
  for(const c of [crimes.shooting,crimes.assault,crimes.explosion,crimes.robbery,crimes.arson])assert.ok(violent.has(c),c)
  for(const c of [crimes.theft,crimes.speeding,crimes.shoplifting,crimes.pedestrian,crimes.cropTheft])assert.ok(!violent.has(c),c)
})

test('B1048 an armed officer fires only seeing the player within range, and stops at the stand-off distance',()=>{
  assert.ok(shoots(true,10,true));assert.ok(!shoots(false,10,true),'unarmed');assert.ok(!shoots(true,10,false),'unseen')
  assert.ok(!shoots(true,fire.range+1,true),'too far');assert.ok(!shoots(true,1,true),'close enough to grab')
  assert.equal(closeIn(true,fire.standoff-1,true,.5),0);assert.equal(closeIn(true,fire.standoff+1,true,.5),.5)
  assert.equal(closeIn(true,3,false,.5),.5,'searching, they come on');assert.equal(closeIn(false,3,true,.5),.5,'unarmed, they come to grab')
  assert.ok(fire.dmg.KAPO>fire.dmg['K-KOMANDO']&&fire.dmg['K-KOMANDO']>fire.dmg.POLITSEI)
})

test('B1048 the chase arms on a violent crime and disarms when it ends or with an arrest',()=>{
  const src=readFileSync(new URL('../public/police-play.js',import.meta.url),'utf8')
  assert.ok(src.includes('if(violent.has(crime)&&!w.armed){w.armed=true;'))
  assert.ok(src.includes('retire();releasePatrol();robbed=null;w.armed=false;return'));assert.ok(src.includes("w.crime='';w.armed=false;"))
  assert.ok(src.includes('if(w.armed&&!gave())armed(o,d,seen)'));assert.ok(src.includes('!p.chill&&!cover.on)damage('))
})
