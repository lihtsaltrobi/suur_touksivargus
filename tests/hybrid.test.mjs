// B1661: the start chooser's hybrid map (public/hybrid-rules.js, public/start-map.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roadsOf,roadsIn,namesIn,townPeople,viewOf,ink,roadZoom} from '../public/hybrid-rules.js'

const data={roads:[[0,0,1,2,0,0,1000,0],[3,0,3,4,500,500,0,100],[4,0,5,6,-5000,0,0,2000]],
  towns:[['Suurlinn',0,0,60000],['Väikelinn',900,900,800]],places:[['Raamatukogu',100,100],['Pood',120,120,1]]}
test('B1661: the roads in view by class and zoom, local roads only close up and drawn under the main ones', () => {
  const roads=roadsOf(data)
  assert.deepEqual(roads[0].box,[0,0,1000,0])
  const far=roadsIn(roads,viewOf(500,0,.001,300,180),.001).map(r=>r.c)
  assert.deepEqual(far,[0],'from far out the main road, no local road or ferry')
  const close=roadsIn(roads,viewOf(500,300,.05,300,180),.05).map(r=>r.c)
  assert.deepEqual(close,[3,0],'close up the local road too, under the main one')
  assert.equal(roadsIn(roads,[5000,5000,6000,6000],.05).length,0,'nothing outside the view')
  assert.equal(ink.length,5);assert.equal(roadZoom.length,5)
})
test('B1661: names by size: cities from far out, small towns and places close up, never shops', () => {
  const all=[-10000,-10000,10000,10000]
  assert.deepEqual(namesIn(data,all,.0005).map(n=>n.name),['Suurlinn'])
  assert.deepEqual(namesIn(data,all,.01).map(n=>n.name),['Suurlinn','Väikelinn','Raamatukogu'])
  assert.ok(townPeople(.0001)>townPeople(.002)&&townPeople(.01)===0)
})
test('B1661: the start map draws them over the photos and says the nearest town, the rules loaded as the others', () => {
  const src=readFileSync(new URL('../public/start-map.js',import.meta.url),'utf8')
  assert.ok(src.includes("import('./hybrid-rules.js')")&&!/^import .*hybrid-rules/m.test(src),'a dynamic import, the module order stays')
  assert.ok(src.includes("'Lähim linn: '"))
})
test('B1665: the server serves Maa-amet\'s Eesti kaart, põhikaart and hybrid layer as 1.5 km images, and the start map offers them', async () => {
  const {basemaps}=await import('../server/geo.mjs')
  assert.deepEqual(Object.keys(basemaps),['alus','pohi','hybrid'])
  assert.equal(basemaps.alus.layer,'MA-ALUS');assert.equal(basemaps.pohi.layer,'pohi_vr2');assert.equal(basemaps.hybrid.format,'png')
  const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8')
  assert.ok(server.includes('|(?:alus|pohi|hybrid)[0-4]?)')&&server.includes("type.startsWith('hybrid')?'image/png'"))
  const src=readFileSync(new URL('../public/start-map.js',import.meta.url),'utf8')
  for(const name of ['Hübriid','Foto','Eesti kaart','Põhikaart'])assert.ok(src.includes("'"+name+"'"),name)
  assert.ok(src.includes("store.get('startBase')")&&src.includes("['hybrid'+(level||''),span]"))
})
test('B1665: base map levels: four times as wide a tile per level, the URL type carries the level', async () => {
  const {baseOf}=await import('../server/geo.mjs')
  assert.equal(baseOf('alus').span,1500);assert.equal(baseOf('pohi2').span,24000);assert.equal(baseOf('hybrid4').span,384000)
  assert.equal(baseOf('alus5'),null);assert.equal(baseOf('atlas'),null)
})
