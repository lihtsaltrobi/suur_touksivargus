// B2429: "See tekst on seal üleliigne, võiks näidata ikooniga kuhu ja kui kaugel on lihtsalt".
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bearing,notch} from '../public/way-chip-rules.js'
import {things,grant} from '../public/screen-rules.js'
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
test('the arrow points from where the camera looks to the place',()=>{
  assert.equal(notch(bearing(0,-1,0,-50)),0)   // north, looking north
  assert.equal(notch(bearing(0,-1,50,0)),90)   // east is to the right
  assert.equal(notch(bearing(0,-1,-50,0)),-90)
  assert.equal(notch(bearing(1,0,0,50)),90)    // looking east, south is to the right
  assert.equal(Math.abs(notch(bearing(0,-1,0,50))),180)
})
test('a place on the map is no sentence, and gives way to any task',()=>{
  for(const f of ['trip.js','city-trip.js','goal-rules.js'])assert.ok(!/Mine kaardil valitud|G\.goal\('trip'/.test(read(f)),f)
  const out=[];grant([{name:'way',rank:things.way[0],family:'task',want:true},{name:'goal',rank:things.goal[0],family:'task',want:true}],out)
  assert.deepEqual(out.map(t=>t.name),['goal'])
})
