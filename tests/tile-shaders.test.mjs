import test from 'node:test'
import assert from 'node:assert/strict'
import './page-stub.mjs'
import {city} from '../public/city.js'
import {T} from '../public/art.js'
import {warm} from '../public/unseen.js'
import {share,renderer,scene} from '../public/game.js'

// What a worker would make is waited for a while by the clock (road-mesh.js laid); there is none here, so the clock goes on by a picture each time. B2459.
const ticking=t=>{const now=performance.now.bind(performance);let more=0;t.mock.method(performance,'now',()=>now()+more);return ()=>{more+=16}}

test('B1356 even the tile underfoot yields a frame to pending shaders and compiles only once',t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:false}))
  let ready=false,polls=0,compiles=0
  const tick=ticking(t)
  const town=city(new T.Group(),[],()=>{
    compiles++
    return ()=>++polls>10||ready // bound the test if a busy loop returns
  })
  t.after(()=>{for(const tile of town.tiles.values())tile.controller.abort()})
  const step=()=>{tick();town.update(60000,60000,1)}
  step()
  const tile=town.current(60000,60000)
  tile.ready=tile.dirty=true
  // B1982: it is built over several pictures now, not in one; hidden all the while, and its shaders asked for once at the end.
  let pictures=0
  for(;pictures<4000&&!polls;pictures++){step();assert.ok(!tile.built);assert.ok(town.root.children.filter(o=>o.userData.building).every(o=>!o.visible))}
  assert.equal(compiles,1)
  assert.equal(polls,1,'one look at the shaders, then the picture is given back')
  assert.ok(!tile.built)
  assert.ok(town.root.children.filter(o=>o.userData.building).every(o=>!o.visible))
  step()
  assert.equal(polls,2)
  ready=true
  step()
  assert.equal(compiles,1)
  assert.equal(polls,3)
  assert.ok(tile.g.visible&&tile.dynamic.visible)
})

test('B1356 stop polling a shader whose underlying WebGL program has been deleted',t=>{
  const saved=renderer,city0=scene
  t.after(()=>share({renderer:saved??null,scene:city0??null}))
  let checks=0
  const currentProgram={program:{},isReady(){checks++;return false}}
  share({scene:new T.Scene(),renderer:{info:{render:{frame:1}},compile:()=>new Set([{}]),properties:{get:()=>({currentProgram})}}})
  const ready=warm(new T.Group().add(new T.Mesh()))
  assert.equal(ready(),false)
  currentProgram.program=undefined
  assert.ok(ready())
  assert.equal(checks,1)
})

test('B1356 leaving while shaders compile releases both hidden groups',t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:false}))
  let polls=0
  const tick=ticking(t)
  const town=city(new T.Group(),[],()=>()=>++polls>10)
  t.after(()=>{for(const tile of town.tiles.values())tile.controller.abort()})
  town.update(60000,60000,1)
  const tile=town.current(60000,60000)
  tile.ready=tile.dirty=true
  for(let i=0;i<4000&&!polls;i++){tick();town.update(60000,60000,2)} // B1982: over several pictures
  const pending=town.root.children.filter(o=>o.userData.building)
  assert.equal(pending.length,2)
  town.update(90000,60000,3)
  assert.ok(pending.every(o=>!o.parent))
  assert.equal(polls,1)
  assert.ok(!tile.built)
})
