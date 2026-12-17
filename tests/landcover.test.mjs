import test from 'node:test'
import assert from 'node:assert/strict'
import {rasterize,osmClass} from '../server/landcover.mjs'
import {plantings,classAt,roadside,ground,SIDE,FOREST,FIELD,MEADOW,SCRUB,WETLAND} from '../public/landcover-rules.js'

const ring=(x0,z0,x1,z1)=>[x0,z0,x1,z0, x1,z0,x1,z1, x1,z1,x0,z1, x0,z1,x0,z0]
test('B1401: land cover polygons fill the 10 m cells whose middle they hold, holes and later layers included',()=>{
  // A wood over the west half with a clearing, a field reaching far past the east edge drawn first.
  const grid=rasterize([
    {cls:FIELD,edges:ring(140,-2000,2000,2000)},
    {cls:FOREST,edges:[...ring(-200,-200,0,200),...ring(-100,-100,-50,-50)]},
  ],-150,-150)
  assert.equal(grid.length,SIDE*SIDE)
  assert.equal(classAt(grid,-150,-150,-140,0),FOREST)
  assert.equal(classAt(grid,-150,-150,-75,-75),0) // the clearing
  assert.equal(classAt(grid,-150,-150,60,0),0)
  assert.equal(classAt(grid,-150,-150,145,140),FIELD) // a field whose west edge lies 140 m east still counts
  assert.equal(classAt(grid,-150,-150,400,0),0) // outside the tile
  assert.equal(osmClass({natural:'wood'}),FOREST)
  assert.equal(osmClass({landuse:'farmland'}),FIELD)
  assert.equal(osmClass({landuse:'residential'}),0)
})
test('B1401: woods are dense, fields bare, verges sparse, and the same cell grows the same tree on every tile load',()=>{
  const fill=c=>String(c).repeat(SIDE*SIDE)
  const forest=plantings(fill(FOREST),-150,-150),field=plantings(fill(FIELD),-150,-150),meadow=plantings(fill(MEADOW),-150,-150)
  assert.ok(forest.filter(p=>p[2]!=='bush').length>700)
  assert.ok(forest.some(p=>p[2]==='spruce')&&forest.some(p=>p[2]==='birch')&&forest.some(p=>p[2]==='broadleaf'))
  assert.equal(field.length,0)
  assert.ok(meadow.length>10&&meadow.length<120)
  assert.ok(plantings(fill(SCRUB),-150,-150).filter(p=>p[2]==='bush').length>300)
  assert.ok(forest.every(([x,z])=>x>=-150&&x<150&&z>=-150&&z<150))
  assert.deepEqual(plantings(fill(WETLAND),150,-150),plantings(fill(WETLAND),150,-150))
  // Forest floor darker than meadow, field browner (more red than green relative to meadow).
  const rgb=h=>[h>>16,h>>8&255,h&255]
  assert.ok(rgb(ground[FOREST])[1]<rgb(ground[MEADOW])[1])
  assert.ok(rgb(ground[FIELD])[0]>rgb(ground[FIELD])[2]&&rgb(ground[FIELD])[0]>rgb(ground[MEADOW])[0])
  // Trees keep off a road's shoulder, bushes nearer, a footpath only a step.
  assert.ok(roadside('spruce',7)>roadside('bush',7)&&roadside('bush',7)>roadside('birch',2))
})
