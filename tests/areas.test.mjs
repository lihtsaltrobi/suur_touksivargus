import test from 'node:test'
import assert from 'node:assert/strict'
import {areasAt} from '../server/areas.mjs'
import {labelsAt,crossings} from '../public/areas.js'
import {project} from '../public/projection.js'

const lookup=(x,z)=>labelsAt(areasAt(Math.round(x/300),Math.round(z/300)),x,z)
const start=lookup(0,0),north=lookup(630,-670)

test('county, settlement, district and neighbourhood use the same coordinates as the streets',()=>{
  assert.deepEqual(start,['Harju maakond','Tallinn','Põhja-Tallinna linnaosa','Kelmiküla asum'])
  assert.deepEqual(north,[...start.slice(0,3),'Kalamaja asum'])
  assert.deepEqual(lookup(...project([26.723,58.38])),['Tartu maakond','Tartu','Kesklinna linnaosa','Vanalinna asum'])
  assert.deepEqual(lookup(...project([27.2,59.36])),['Ida-Viru maakond','Kohtla-Nõmme alev','',''])
})

test('crossing a seam, waiting for data or briefly cutting a corner never repeats the sign',()=>{
  const move=crossings()
  assert.equal(move(start,0),undefined)
  assert.equal(move(start,.7).title,'Kelmiküla asum')
  assert.equal(move(north,.9),undefined)
  assert.equal(move(start,1),undefined)
  assert.equal(move(undefined,2),undefined)
  assert.equal(move(start,3),undefined)
  assert.equal(move(start,4),undefined)
  assert.equal(move(north,5),undefined)
  assert.equal(move(north,5.7).title,'Kalamaja asum')
  assert.equal(move(north,8),undefined)
})

test('an enclave excludes the surrounding area even with the left edges omitted',()=>{
  const areas=[[['outer'],[10,-10,10,10,4,-4,4,4]],[['inner'],[4,-4,4,4]]]
  assert.equal(labelsAt(areas,0,0)[0],'inner')
  assert.equal(labelsAt(areas,0,6)[0],'outer')
  assert.equal(labelsAt(areas,15,0)[0],'')
})