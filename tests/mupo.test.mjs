// B1463: MUPO patrols spread over Tallinn and stay apart from the state police.
import test from 'node:test'
import assert from 'node:assert/strict'
import {carTile,footTile,patrols,uniform,square,centre} from '../public/mupo-rules.js'
import {fitOf,hats} from '../public/appearance.js'
import {wardrobe} from '../public/crowd.js'
import {validState} from '../server/state.mjs'
import {doing} from '../public/players-rules.js'

const tiles=f=>{const out=[];for(let i=-35;i<=37;i++)for(let j=-23;j<=33;j++)if(f(i*300,j*300))out.push([i*300,j*300]);return out}
const near=([x,z])=>Math.hypot(x-square[0],z-square[1])<centre

test('one patrol car and one officer a tile at most, never a police car or a walker with a pet', () => {
  const next=patrols(...square)
  assert.equal(next.car(3,true),false) // the state police car stays one
  assert.equal(next.foot(4),false) // an even seed walks a pet
  assert.equal(next.foot(5),true)
  assert.equal(next.foot(7),false)
  const cars=[4,6,7,9].map(s=>next.car(s,false))
  assert.deepEqual(cars.filter(Boolean).length,carTile(...square)?1:0)
  // A rebuilt tile picks the same ones again.
  const again=patrols(...square);assert.equal(again.foot(1),true)
})

test('MUPO patrols only Tallinn', () => {
  // Tartu, Jõgeva and Paldiski are far outside the city.
  for(const [x,z] of [[121000,165000],[80000,95000],[-40000,8000]]){
    assert.equal(carTile(x,z)||footTile(x,z),false)
    const next=patrols(x,z);assert.equal(next.car(1,false)||next.foot(1),false)
  }
})

test('an officer in every tile of the centre, fewer further out, and the cars spread', () => {
  const centreTiles=tiles((x,z)=>near([x,z]))
  assert.equal(tiles(footTile).filter(near).length,centreTiles.length)
  const out=tiles(footTile).filter(t=>!near(t)).length/tiles((x,z)=>!near([x,z])).length
  assert.ok(out>.2&&out<.3,out)
  const share=tiles(carTile).filter(near).length/centreTiles.length
  assert.ok(share>.4&&share<.6,share)
})

test('the uniform is a valid outfit: navy jacket and trousers, a cap, no bag', () => {
  const look=uniform(wardrobe(9))
  assert.deepEqual(fitOf(look),[6,3,1,3,2,2])
  assert.ok(hats.includes(look.gear))
  assert.equal(look.bag,3)
  assert.equal(look.model,wardrobe(9).model)
})

test('a MUPO car keeps its look when parked and shows in the players list', () => {
  const ride=o=>({['ride:m1']:{type:'Car',id:'m1',x:1,z:2,a:0,...o}})
  assert.ok(validState('city',ride({mupo:true})))
  assert.ok(!validState('city',ride({mupo:false})))
  assert.equal(doing({room:'city',ride:'Car',mupo:true}),'MUPO autos')
  assert.equal(doing({room:'city',ride:'Car',patrol:true,mupo:true}),'Politseiautos')
})
