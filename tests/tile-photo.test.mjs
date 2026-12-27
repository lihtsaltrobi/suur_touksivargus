import test from 'node:test'
import assert from 'node:assert/strict'
import {city} from '../public/city.js'
import {T} from '../public/art.js'
import {groundLook} from '../public/ground-paint-rules.js'

// B1714: the photo is on the ground only for an A/B (localStorage.groundPhoto).
test('B1355 one photo survives a discarded build and rebuild, and expires with the visit',t=>{
  groundLook.photo=true;t.after(()=>{groundLook.photo=false})
  t.mock.method(globalThis,'fetch',async()=>({ok:false}))
  let ready=true,starts=0
  const town=city(new T.Group(),[],()=>{starts++;return ()=>ready})
  t.after(()=>{for(const tile of town.tiles.values())tile.controller.abort()})
  const step=(x=60000)=>town.update(x,60000,1)
  step()
  const tile=town.current(60000,60000)
  let freed=0,closed=0
  tile.img={close(){closed++}}
  tile.ready=tile.dirty=true
  // B1982: the tile underfoot is built over several pictures, not in one.
  const build=t=>{for(let i=0;i<2000&&!t.built;i++)step();assert.ok(t.built)}
  build(tile)
  const first=tile.ground,map=first.map
  assert.ok(map?.isTexture)
  map.addEventListener('dispose',()=>freed++)
  const version=map.version
  ready=false
  tile.dirty=true
  for(let i=0;i<2000&&starts<2;i++)step()
  assert.equal(starts,2)
  assert.equal(tile.ground,first)
  tile.dirty=true
  ready=true
  for(let i=0;i<2000&&first===tile.ground;i++)step()
  assert.notEqual(tile.ground,first)
  assert.equal(tile.ground.map,map)
  assert.equal(map.version,version)
  assert.equal(freed,0)
  step(90000)
  assert.equal(freed,1)
  assert.equal(closed,1)
  step()
  const next=town.current(60000,60000)
  next.img={close(){}}
  next.ready=next.dirty=true
  build(next)
  assert.ok(next.ground.map.isTexture)
  assert.notEqual(next.ground.map,map)
})
