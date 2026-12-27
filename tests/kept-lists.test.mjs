// B1732: what is kept between frames gives the same answer as made anew: the lines of a stop's board, the places of the map, the market's bounds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {route,board} from '../public/transit.js'
import {spots} from '../public/spots.js'
import * as T from '../public/vendor/three.module.min.js'
import {sphere} from '../public/market-mesh-rules.js'
import {finish} from '../public/build-steps.js'

test("a stop's board asked for again is the one a fresh list of lines gives, also after a line is added",()=>{
  const lines=[route([1,'17','Kopli',[0,0,100,0,0,50],[40,120]]),route([2,'3','Tondi',[0,300,100,0],[50,90]]),route([3,'4','Ülemiste',[0,-5,100,0],[45,90]])]
  for(const [x,z] of [[40,0],[50,300],[900,900]])for(const now of [1e6,1e6+30,1e6+4000]){
    const kept=board(lines,x,z,now)
    assert.deepEqual(kept,board([...lines],x,z,now)) // another list: nothing kept for it yet
    assert.deepEqual(kept,board(lines,x,z,now))
  }
  assert.equal(board(lines,40,0,1e6).length,2)
  lines.push(route([4,'5','Kakumäe',[0,-2,100,0],[42,90]]))
  assert.equal(board(lines,40,0,1e6).length,3)
})
test('the places of the map are listed again with other games and when the market opens or shuts',()=>{
  const games=[],winter=Date.parse('2026-12-17T10:00Z'),summer=Date.parse('2026-07-01T10:00Z')
  const open=spots(games,winter),shut=spots(games,summer)
  assert.ok(open.length>shut.length)
  assert.equal(spots(games,summer+1000),shut)
  assert.deepEqual(spots(games,winter),open)
  assert.deepEqual(spots([],winter),open)
})
test("the market's bounds made in steps are three.js's own",()=>{
  const p=new Float32Array(9000).map((_,i)=>Math.sin(i*12.9)*(i%3?40:7)+i%5),geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3));geo.computeBoundingSphere()
  const own=finish(sphere(p))
  assert.ok(new T.Vector3(...own).distanceTo(geo.boundingSphere.center)<1e-9)
  assert.ok(Math.abs(own[3]-geo.boundingSphere.radius)<1e-9)
})
