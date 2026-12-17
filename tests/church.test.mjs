import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse,replaces,churchPlan,entry} from '../public/landmark-rules.js'
import {within} from '../public/roadway.js'
import {architecture} from '../public/facades.js'
import {data} from '../server/geo.mjs'

const json=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))
const line=[[0,0],[10,0],[10,20],[0,20],[0,0]]

test('B1456: church-tagged houses get stone walls with arched windows, never apartment balconies or shops',()=>{
  for(const kind of ['church','cathedral','chapel']){
    const look=architecture(line,26,[5,10,'Toompea','10',kind,'stone'])
    assert.equal(look.style,16,kind);assert.ok(look.church&&look.pitched&&!look.shop)
    assert.ok(![5,13].includes(look.style)) // the strips with balconies
  }
  assert.notEqual(architecture(line,26,[5,10,'Pikk','1','apartments','']).style,16)
})
test('B1456: Kaarli kirik on Tõnismägi is drawn as a church over its real footprint, its neighbours stand',async()=>{
  const list=parse(json),k=list.find(e=>e.id==='osm:way/26899910')
  assert.equal(k.name,'Kaarli kirik');assert.ok(k.church)
  // The nave runs east from the west front, the two towers stand on its corners inside the footprint.
  assert.ok(k.church.axis[0]>.9)
  const {towers,nave}=churchPlan(k.church)
  assert.equal(towers.length,2)
  for(const t of towers)assert.ok(within(k.outline,...t.middle)&&t.tip>t.shaft&&t.shaft>k.church.ridge)
  assert.ok(nave.slice(0,4).every(([x,z])=>Math.hypot(...[x-k.middle[0],z-k.middle[1]])<40))
  // The archived OSM block and every LoD2 step of the church give way; the houses across Kaarli pst stay.
  const tile=await data('tile',1,2),church=tile.blocks.filter(b=>replaces(list,b.line))
  assert.equal(church.length,1);assert.equal(church[0].h,26)
  const sq=(x,z)=>[[x-3,z-3],[x+3,z-3],[x+3,z+3],[x-3,z+3],[x-3,z-3]]
  for(const [x,z] of [[257,724],[263,737],[286,719],[307,712]])assert.ok(replaces(list,sq(x,z)),x+','+z)
  for(const [x,z] of [[244,669],[186,688],[372,748]])assert.ok(!replaces(list,sq(x,z)),x+','+z)
  assert.throws(()=>entry('ehr:1',{h:10,outline:line,church:{front:[[0,0],[1,0]],nave:[20,8,12],towers:[4,20,30]}}),/narrow/)
})
