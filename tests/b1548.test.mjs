// B1548: Tartu centre to Tallinn's level: LoD2 houses for any municipality, and a church shape for every mapped church.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {churchFromFootprint,churchLook,frame} from '../public/church-plan.js'
import {entry,churchPlan,replaces} from '../public/landmark-rules.js'
import {within} from '../public/roadway.js'
import {areasAt,mergeAreas,inRing,lod2Elsewhere} from '../server/lod2.mjs'
import {churchEntry,churchesNear} from '../server/churches.mjs'
import {data} from '../server/geo.mjs'

const {churches}=JSON.parse(gunzipSync(readFileSync(new URL('../server/churches.json.gz',import.meta.url))))
const peetri=churches.find(c=>c.id==='osm:way/30229210')

test('B1548: Peetri kirik gets one front tower towards Narva mnt, a nave and the apse at its rounded end',()=>{
  const p=churchFromFootprint(peetri.line,{h:56})
  assert.ok(p.single&&p.porch>0&&p.apse>0)
  assert.equal(p.towers[2],56)
  assert.ok(p.nave[2]>p.nave[1]&&p.towers[1]>p.nave[2])
  const e=entry(peetri.id,{h:p.nave[2],outline:peetri.line,church:p}),{towers}=churchPlan(e.church)
  assert.equal(towers.length,1)
  // The LoD2 model has its 59 m tower at 117862,113752: the drawn one stands there, inside the outline.
  assert.ok(Math.hypot(towers[0].middle[0]-117862,towers[0].middle[1]-113752)<6,String(towers[0].middle))
  assert.ok(within(peetri.line,...towers[0].middle))
})
test('B1548: a plain rectangle faces west, a low mapped height is the roof and the tower rises above it',()=>{
  const box=[[0,0],[30,0],[30,12],[0,12],[0,0]],p=churchFromFootprint(box,{h:14})
  assert.ok(p.front.every(([x])=>Math.abs(x)<.01),JSON.stringify(p.front))
  assert.ok(p.nave[2]<=14&&p.towers[2]>p.nave[2]+5&&p.porch===0)
  assert.equal(churchFromFootprint([[0,0],[5,0],[5,5],[0,5],[0,0]]),null)
  const f=frame([[0,0],[4,4],[2,6],[-2,2],[0,0]]);assert.ok(Math.abs(Math.abs(f.ax[0])-Math.SQRT1_2)<1e-6)
})
test('B1548: church colours come from the map, brick reads red, and Peetri kirik is red brick',()=>{
  assert.equal(churchLook({material:'brick'}).wall,'#9a4b3a')
  assert.equal(churchLook({colour:'#123456'}).wall,'#123456')
  assert.equal(churchLook({}).wall,'#ddd5c2')
  assert.equal(churchEntry(peetri).wall,'#9a4b3a')
  // Nearly every mapped church makes a plan the browser can draw.
  const ok=churches.filter(c=>churchEntry(c)).length
  assert.ok(ok>=churches.length*.95,ok+'/'+churches.length)
})
test('B1548: the Peetri tile carries the church, its 56 m OSM block gives way, hand-made Kaarli and the old town stay',async()=>{
  const tile=await data('tile',393,379),e=tile.landmarks['osm:way/30229210']
  assert.ok(e?.church?.single)
  const list=[entry('osm:way/30229210',e)],tall=tile.blocks.filter(b=>b.h===56)
  assert.ok(tall.length&&tall.every(b=>replaces(list,b.line)))
  const kaarli=(await data('tile',1,2)).landmarks['osm:way/26899910']
  assert.ok(kaarli.church&&!kaarli.church.single)
  // Toomkirik and Niguliste are old-town houses (oldtown.js).
  for(const [i,j] of [[1,0],[2,0],[2,-1],[3,-1]])assert.ok(!Object.values(churchesNear(i,j)).length,i+','+j)
})
test('B1548: a tile finds its municipality LoD2 zip, a border tile both, without numbering two houses the same',async()=>{
  for(const [i,j] of [[393,379],[392,383]])assert.deepEqual(areasAt(i,j),['Tartu_linn'])
  assert.deepEqual(areasAt(0,0).slice(-1),['Tallinn'])
  assert.deepEqual(areasAt(-2000,2000),[])
  assert.ok(inRing([0,0,10,0,10,10,0,10],5,5)&&!inRing([0,0,10,0,10,10,0,10],15,5))
  const m=mergeAreas([[{step:1,h:3},{h:4}],[{step:1,h:5}]])
  assert.deepEqual(m.map(b=>b.step),[1,undefined,100001])
  const get=async()=>{throw Error('offline')}
  assert.equal(await lod2Elsewhere(393,379,0,0,get),null)
})
