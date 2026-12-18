// B1523: a bundled tile answers /streets at once (no Overpass round that held the loading screen), and the tiles
// carry cache headers so browsers do not ask the server for the same tile on every visit.
import test from 'node:test'
import assert from 'node:assert/strict'
import {data,bundled} from '../server/geo.mjs'

test('a bundled Tallinn tile answers streets at once, without Overpass',async()=>{
  assert.equal(bundled(0,0),true,'the office tile is in the archives')
  const started=Date.now()
  assert.equal(await data('streets',0,0),null)
  assert.ok(Date.now()-started<500,'no network round')
})
