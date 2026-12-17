import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,crate,dispose} from '../public/art.js'
import {arrivalFade} from '../public/arrival-fade.js'

test('B1347 parked cars reuse the fade without changing driven cars or their geometry',()=>{
  const root=new T.Group(),parking=arrivalFade(120,6)
  const car=()=>vehicle(root,'Car').children[0]
  const driven=car(),a=parking.apply(car()),b=parking.apply(car())
  assert.equal(a.geometry,driven.geometry)
  assert.equal(a.material,b.material)
  assert.notEqual(a.material,driven.material)
  assert.equal(a.material.transparent,false)
  dispose(root)
})

test('B1347 the two fade bands follow the player independently, including instanced crates',()=>{
  const root=new T.Group(),parking=arrivalFade(120,6),cargo=arrivalFade(150,1)
  const box=cargo.apply(crate(root)).children[0]
  assert.ok(box.isInstancedMesh)
  function uniform(o){
    const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
    o.material.onBeforeCompile(s)
    assert.match(s.vertexShader,/vCoverage=1.-smoothstep/)
    assert.match(s.fragmentShader,/noise>=vCoverage/)
    return s.uniforms.uArrival.value
  }
  const car=uniform(parking.apply(vehicle(root,'Car')).children[0]),goods=uniform(box)
  parking.follow({x:180,z:-88})
  cargo.follow({x:10,z:510})
  assert.deepEqual(car.toArray(),[180,-88,114])
  assert.deepEqual(goods.toArray(),[10,510,149])
  dispose(root)
})
